import { sql, ensureDb } from "./db";

/** Cutoff = end of the selected day in IST. null = latest (everything, including in-app edits). */
export function cutoffFor(asOf?: string | null): string {
  if (!asOf) return "infinity";
  if (!/^\d{4}-\d{2}-\d{2}$/.test(asOf)) throw new Error(`as_of must be YYYY-MM-DD, got "${asOf}"`);
  return `${asOf}T23:59:59.999+05:30`;
}

const OPEN_STAGES = ["prospecting", "contacted", "proposal_sent", "negotiating"];
export const STAGE_ORDER = ["prospecting", "contacted", "proposal_sent", "negotiating", "partner_confirmed", "lost", "withdrawn"];

/** Decision rules used for scale / change / stop flags. Shown in the UI so they are explicit. */
export const RULES = {
  minBrandsForVerdict: 5,
  scale: { minWinRate: 0.5, minValuePerRupee: 10 },
  stop: { maxPositiveRate: 0.2, minBudgetUsed: 0.5 },
  change: { minQualified: 5, maxWinRate: 0.2 },
};

const n = (v: unknown) => (v === null || v === undefined ? 0 : Number(v));
const ratio = (a: number, b: number) => (b > 0 ? a / b : null);

export async function eventInfo() {
  await ensureDb();
  const [e] = await sql`select event_name, history_start::text, history_end::text, event_starts_at, event_ends_at from event_info limit 1`;
  return e;
}

export type Target = { target_id: number; effective_at: Date; qualified_brands_goal: number; confirmed_partnerships_goal: number; target_version: string; in_effect: boolean };
export type OppRow = {
  opportunity_id: string; opportunity_name: string; brand_id: string; brand_name: string; industry: string; support_type: string;
  sponsor_campaign_id: string; campaign_name: string; channel: string; stage: string; proposed_value_inr: number; confirmed_value_inr: number;
  owner_id: string; owner_name: string; stage_since: Date; created_at: Date;
};

export async function targetsAt(cutoff: string): Promise<Target | null> {
  const rows = await sql<Target[]>`select * from targets where effective_at <= ${cutoff}::timestamptz order by effective_at desc limit 1`;
  if (rows[0]) return { ...rows[0], in_effect: true };
  const [first] = await sql<Target[]>`select * from targets order by effective_at asc limit 1`;
  return first ? { ...first, in_effect: false } : null;
}

/** Latest opportunity version per opportunity at cutoff, joined with static fields. */
async function latestOpps(cutoff: string) {
  return sql<OppRow[]>`
    with latest as (
      select distinct on (h.opportunity_id) h.*
      from opportunity_history h where h.effective_at <= ${cutoff}::timestamptz
      order by h.opportunity_id, h.effective_at desc, h.history_id desc)
    select o.opportunity_id, o.opportunity_name, o.brand_id, b.brand_name, b.industry, o.support_type,
           o.sponsor_campaign_id, c.campaign_name, c.channel, l.stage, l.proposed_value_inr, l.confirmed_value_inr,
           l.owner_id, t.owner_name, l.effective_at as stage_since, o.created_at
    from opportunities o
    join latest l on l.opportunity_id = o.opportunity_id
    join brands b on b.brand_id = o.brand_id
    left join campaigns c on c.sponsor_campaign_id = o.sponsor_campaign_id
    left join team t on t.owner_id = l.owner_id
    where o.created_at <= ${cutoff}::timestamptz`;
}

async function latestQualification(cutoff: string) {
  return sql`
    select distinct on (q.brand_id) q.brand_id, q.qualification_status, q.reason, q.sponsor_campaign_id, q.effective_at
    from brand_qualification q where q.effective_at <= ${cutoff}::timestamptz
    order by q.brand_id, q.effective_at desc, q.history_id desc`;
}

/** Historical probability that an opportunity which reached a stage ends confirmed.
 *  Only resolved opportunities count: confirmed, lost, withdrawn, or still open after the event ended (deadline missed). */
async function stageWinRates(cutoff: string) {
  const rows = await sql`
    with ev as (select event_ends_at from event_info limit 1),
    reached as (
      select distinct opportunity_id, stage from opportunity_history where effective_at <= ${cutoff}::timestamptz),
    final as (
      select distinct on (opportunity_id) opportunity_id, stage as final_stage from opportunity_history
      where effective_at <= ${cutoff}::timestamptz order by opportunity_id, effective_at desc, history_id desc)
    select r.stage,
      count(*) filter (where f.final_stage in ('partner_confirmed','lost','withdrawn')
                          or (${cutoff}::timestamptz > (select event_ends_at from ev))) as resolved,
      count(*) filter (where f.final_stage = 'partner_confirmed') as won
    from reached r join final f using (opportunity_id) group by r.stage`;
  const out: Record<string, { won: number; resolved: number; rate: number | null }> = {};
  for (const r of rows) out[r.stage] = { won: n(r.won), resolved: n(r.resolved), rate: ratio(n(r.won), n(r.resolved)) };
  return out;
}

export async function getOverview(asOf?: string | null) {
  await ensureDb();
  const cutoff = cutoffFor(asOf);
  const [target, opps, quals, winRates, [f]] = await Promise.all([
    targetsAt(cutoff),
    latestOpps(cutoff),
    latestQualification(cutoff),
    stageWinRates(cutoff),
    sql`
      select
        (select count(*) from brands where created_at <= ${cutoff}::timestamptz) as prospects,
        (select count(distinct brand_id) from interactions where occurred_at <= ${cutoff}::timestamptz
           and event_type in ('outreach_sent','introduction_received','web_inbound')) as reached,
        (select count(distinct brand_id) from interactions where occurred_at <= ${cutoff}::timestamptz and event_type='replied') as responded,
        (select count(distinct brand_id) from interactions where occurred_at <= ${cutoff}::timestamptz and outcome='positive') as positive,
        (select count(distinct brand_id) from interactions where occurred_at <= ${cutoff}::timestamptz and event_type='meeting_held') as meetings,
        (select count(*) from interactions where occurred_at <= ${cutoff}::timestamptz and origin_interaction_id is null) as root_attempts,
        (select count(*) from interactions where occurred_at <= ${cutoff}::timestamptz) as interaction_events,
        (select count(distinct contact_id) from interactions where occurred_at <= ${cutoff}::timestamptz and event_type='opt_out') as opted_out_contacts`,
  ]);
  const qualStatus: Record<string, number> = {};
  for (const q of quals) qualStatus[q.qualification_status] = (qualStatus[q.qualification_status] ?? 0) + 1;
  const stageCounts: Record<string, { count: number; proposed_value_inr: number; confirmed_value_inr: number }> = {};
  for (const s of STAGE_ORDER) stageCounts[s] = { count: 0, proposed_value_inr: 0, confirmed_value_inr: 0 };
  for (const o of opps) {
    const s = (stageCounts[o.stage] ??= { count: 0, proposed_value_inr: 0, confirmed_value_inr: 0 });
    s.count++; s.proposed_value_inr += n(o.proposed_value_inr); s.confirmed_value_inr += n(o.confirmed_value_inr);
  }
  const confirmed = opps.filter((o) => o.stage === "partner_confirmed");
  const open = opps.filter((o) => OPEN_STAGES.includes(o.stage));
  const confirmedValue = confirmed.reduce((a, o) => a + n(o.confirmed_value_inr), 0);
  const confirmedCash = confirmed.filter((o) => o.support_type === "cash").reduce((a, o) => a + n(o.confirmed_value_inr), 0);
  const [ev] = await sql`select event_starts_at, event_ends_at from event_info limit 1`;
  const cutoffDate = cutoff === "infinity" ? await referenceNow() : new Date(cutoff);
  const eventOver = cutoffDate.getTime() > new Date(ev.event_starts_at).getTime();
  const daysToEvent = Math.ceil((new Date(ev.event_starts_at).getTime() - cutoffDate.getTime()) / 86400000);
  const expectedAdds = eventOver ? 0 : open.reduce((a, o) => a + (winRates[o.stage]?.rate ?? 0), 0);
  const expectedAddValue = eventOver ? 0 : open.reduce((a, o) => a + (winRates[o.stage]?.rate ?? 0) * n(o.proposed_value_inr), 0);
  const qualified = qualStatus["qualified"] ?? 0;
  return {
    as_of: asOf ?? "latest",
    cutoff,
    target,
    funnel: {
      prospects: n(f.prospects), reached: n(f.reached), responded: n(f.responded), positive: n(f.positive),
      meetings: n(f.meetings), qualified, opportunities: opps.length,
      proposal_or_later: opps.filter((o) => ["proposal_sent", "negotiating", "partner_confirmed"].includes(o.stage)).length,
      confirmed: confirmed.length,
    },
    activity: { root_attempts: n(f.root_attempts), interaction_events: n(f.interaction_events), opted_out_contacts: n(f.opted_out_contacts) },
    qualification_status: qualStatus,
    stages: stageCounts,
    value: {
      confirmed_inr: confirmedValue, confirmed_cash_inr: confirmedCash, confirmed_in_kind_inr: confirmedValue - confirmedCash,
      open_pipeline_inr: open.reduce((a, o) => a + n(o.proposed_value_inr), 0),
      open_deal_count: open.length,
      lost_or_withdrawn_inr: opps.filter((o) => ["lost", "withdrawn"].includes(o.stage)).reduce((a, o) => a + n(o.proposed_value_inr), 0),
    },
    vs_target: target && {
      qualified_gap: qualified - target.qualified_brands_goal,
      confirmed_gap: confirmed.length - target.confirmed_partnerships_goal,
      qualified_pct: ratio(qualified, target.qualified_brands_goal),
      confirmed_pct: ratio(confirmed.length, target.confirmed_partnerships_goal),
    },
    timing: {
      event_starts_at: ev.event_starts_at, days_to_event: daysToEvent, event_started: eventOver,
      note: eventOver
        ? `Snapshot is ${-daysToEvent} days after the event started (12–13 Apr 2025). The campaign is over: open deals did not close in time and cannot count toward the goal.`
        : `${daysToEvent} days remain before the event starts on 12 Apr 2025.`,
    },
    projection: {
      method: eventOver
        ? "The event has started, so open opportunities can no longer close before it: projection equals confirmed."
        : "Each open opportunity is weighted by the historical share of resolved opportunities that reached its stage and ended confirmed. Small samples early in the campaign make this uncertain.",
      stage_win_rates: winRates,
      projected_confirmed: Math.round((confirmed.length + expectedAdds) * 10) / 10,
      projected_value_inr: Math.round(confirmedValue + expectedAddValue),
      note: "Confirmed value is reported partnership value, not cash received in the bank.",
    },
  };
}

export async function getCampaignPerformance(asOf?: string | null) {
  await ensureDb();
  const cutoff = cutoffFor(asOf);
  const [camps, inter, quals, opps] = await Promise.all([
    sql`select c.*, t.owner_name from campaigns c left join team t using (owner_id) order by sponsor_campaign_id`,
    sql`
      select sponsor_campaign_id,
        count(*) filter (where origin_interaction_id is null) as root_attempts,
        count(distinct brand_id) as brands_reached,
        count(distinct brand_id) filter (where event_type='replied') as responded,
        count(distinct brand_id) filter (where outcome='positive') as positive,
        count(distinct brand_id) filter (where event_type='meeting_held') as meetings,
        count(distinct contact_id) filter (where event_type='opt_out') as opt_outs,
        max(occurred_at) as last_activity
      from interactions where occurred_at <= ${cutoff}::timestamptz group by sponsor_campaign_id`,
    latestQualification(cutoff),
    latestOpps(cutoff),
  ]);
  return camps.map((c) => {
    const i = inter.find((r) => r.sponsor_campaign_id === c.sponsor_campaign_id) ?? {};
    const q = quals.filter((r) => r.sponsor_campaign_id === c.sponsor_campaign_id);
    const o = opps.filter((r) => r.sponsor_campaign_id === c.sponsor_campaign_id);
    const conf = o.filter((r) => r.stage === "partner_confirmed");
    const closedLost = o.filter((r) => ["lost", "withdrawn"].includes(r.stage)).length;
    const qualified = q.filter((r) => r.qualification_status === "qualified").length;
    const reached = n(i.brands_reached);
    const confirmedValue = conf.reduce((a, r) => a + n(r.confirmed_value_inr), 0);
    const spend = n(c.spend_inr);
    const m = {
      sponsor_campaign_id: c.sponsor_campaign_id, campaign_name: c.campaign_name, channel: c.channel, status: c.status,
      owner_id: c.owner_id, owner_name: c.owner_name, objective: c.objective, audience: c.audience,
      planned_start_at: c.planned_start_at, planned_end_at: c.planned_end_at,
      budget_inr: n(c.budget_inr), spend_inr: spend, budget_is_simulated: c.budget_is_simulated, source: c.source,
      root_attempts: n(i.root_attempts), brands_reached: reached, responded: n(i.responded), positive: n(i.positive),
      meetings: n(i.meetings), opt_outs: n(i.opt_outs), qualified, opportunities: o.length, confirmed: conf.length,
      lost_or_withdrawn: closedLost,
      open_opportunities: o.filter((r) => OPEN_STAGES.includes(r.stage)).length,
      confirmed_value_inr: confirmedValue,
      open_pipeline_inr: o.filter((r) => OPEN_STAGES.includes(r.stage)).reduce((a, r) => a + n(r.proposed_value_inr), 0),
      last_activity: i.last_activity ?? null,
      rates: {
        response_rate: ratio(n(i.responded), reached), positive_rate: ratio(n(i.positive), reached),
        qualification_rate: ratio(qualified, reached), win_rate_of_qualified: ratio(conf.length, qualified),
        attempts_per_brand: ratio(n(i.root_attempts), reached),
      },
      unit_economics_simulated: {
        cost_per_qualified_inr: qualified ? Math.round(spend / qualified) : null,
        cost_per_confirmed_inr: conf.length ? Math.round(spend / conf.length) : null,
        value_per_rupee_spent: spend ? Math.round((confirmedValue / spend) * 10) / 10 : null,
        budget_used_pct: ratio(spend, n(c.budget_inr)),
      },
    };
    return { ...m, verdict: verdictFor(m) };
  });
}

type CampMetrics = {
  brands_reached: number; positive: number; qualified: number; confirmed: number; spend_inr: number; budget_inr: number;
  confirmed_value_inr: number; rates: { positive_rate: number | null; win_rate_of_qualified: number | null };
};

export function verdictFor(m: CampMetrics): { action: "scale" | "change" | "stop" | "watch" | "insufficient_data"; reason: string } {
  if (m.brands_reached < RULES.minBrandsForVerdict)
    return { action: "insufficient_data", reason: `Only ${m.brands_reached} brands reached; need at least ${RULES.minBrandsForVerdict} for a verdict.` };
  const win = m.rates.win_rate_of_qualified ?? 0;
  const vpr = m.spend_inr ? m.confirmed_value_inr / m.spend_inr : 0;
  const pos = m.rates.positive_rate ?? 0;
  const used = m.budget_inr ? m.spend_inr / m.budget_inr : 0;
  if (win >= RULES.scale.minWinRate && vpr >= RULES.scale.minValuePerRupee)
    return { action: "scale", reason: `${Math.round(win * 100)}% of qualified brands confirmed and ₹${vpr.toFixed(1)} confirmed value per ₹1 spent (simulated spend).` };
  if (m.confirmed === 0 && pos < RULES.stop.maxPositiveRate && used >= RULES.stop.minBudgetUsed)
    return { action: "stop", reason: `No confirmed partners, only ${Math.round(pos * 100)}% of reached brands replied positively, and ${Math.round(used * 100)}% of budget is used.` };
  if (m.qualified >= RULES.change.minQualified && win < RULES.change.maxWinRate)
    return { action: "change", reason: `${m.qualified} qualified brands but only ${m.confirmed} confirmed (${Math.round(win * 100)}%): the closing step is the bottleneck, not lead generation.` };
  return { action: "watch", reason: "No threshold crossed yet; keep monitoring." };
}

export async function getPipeline(asOf?: string | null) {
  await ensureDb();
  const cutoff = cutoffFor(asOf);
  const opps = await latestOpps(cutoff);
  const ref = asOf ? new Date(cutoff) : await referenceNow();
  return opps
    .map((o) => ({
      ...o,
      proposed_value_inr: n(o.proposed_value_inr), confirmed_value_inr: n(o.confirmed_value_inr),
      days_in_stage: Math.max(0, Math.floor((ref.getTime() - new Date(o.stage_since).getTime()) / 86400000)),
    }))
    .sort((a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) || b.proposed_value_inr - a.proposed_value_inr);
}

/** "Now" for the dataset: the later of history end and the latest recorded change. */
export async function referenceNow(): Promise<Date> {
  const [r] = await sql`select greatest(
      (select (history_end + interval '1 day' - interval '1 second')::timestamp at time zone 'Asia/Kolkata' from event_info limit 1),
      (select max(effective_at) from opportunity_history), (select max(effective_at) from brand_qualification),
      (select max(occurred_at) from interactions)) as ref`;
  return new Date(r.ref);
}

export async function getTrend() {
  await ensureDb();
  // Three small reads, then weekly snapshots computed in memory (latest version per entity at each cutoff).
  const [ev] = await sql`select history_start::text as hs, history_end::text as he from event_info limit 1`;
  const quals = await sql<{ brand_id: string; qualification_status: string; t: number; hid: string }[]>`
    select brand_id, qualification_status, extract(epoch from effective_at)::float8 as t, history_id as hid from brand_qualification`;
  const opps = await sql<{ opportunity_id: string; stage: string; t: number; hid: string }[]>`
    select opportunity_id, stage, extract(epoch from effective_at)::float8 as t, history_id as hid from opportunity_history`;
  const reach = await sql<{ brand_id: string; t: number }[]>`
    select brand_id, min(extract(epoch from occurred_at))::float8 as t from interactions
    where event_type in ('outreach_sent','introduction_received','web_inbound') group by brand_id`;
  const targets = await sql<{ t: number; q: number; c: number }[]>`
    select extract(epoch from effective_at)::float8 as t, qualified_brands_goal as q, confirmed_partnerships_goal as c from targets order by effective_at`;
  const latestCount = <R extends { t: number; hid: string }>(rows: R[], key: (r: R) => string, val: (r: R) => string, want: string, cut: number) => {
    const best = new Map<string, R>();
    for (const r of rows) {
      if (r.t > cut) continue;
      const k = key(r); const cur = best.get(k);
      if (!cur || r.t > cur.t || (r.t === cur.t && r.hid > cur.hid)) best.set(k, r);
    }
    let n = 0; for (const r of best.values()) if (val(r) === want) n++;
    return n;
  };
  const days: string[] = [];
  for (let d = new Date(ev.hs + "T00:00:00Z"); d.toISOString().slice(0, 10) <= ev.he; d.setUTCDate(d.getUTCDate() + 7)) days.push(d.toISOString().slice(0, 10));
  if (days[days.length - 1] !== ev.he) days.push(ev.he);
  return days.map((day) => {
    const cut = new Date(`${day}T23:59:59.999+05:30`).getTime() / 1000;
    const tg = [...targets].reverse().find((t) => t.t <= cut);
    return {
      day,
      qualified: latestCount(quals, (r) => r.brand_id, (r) => r.qualification_status, "qualified", cut),
      confirmed: latestCount(opps, (r) => r.opportunity_id, (r) => r.stage, "partner_confirmed", cut),
      reached: reach.filter((r) => r.t <= cut).length,
      qualified_goal: tg?.q ?? null,
      confirmed_goal: tg?.c ?? null,
    };
  });
}

export async function getOwners(asOf?: string | null) {
  await ensureDb();
  const cutoff = cutoffFor(asOf);
  const opps = await latestOpps(cutoff);
  const team = await sql`select t.owner_id, t.owner_name,
      (select count(*) from tasks k where k.owner_id=t.owner_id and k.status<>'done') as open_tasks,
      (select count(*) from tasks k where k.owner_id=t.owner_id and k.status<>'done' and k.due_date < current_date) as overdue_tasks
    from team t order by owner_id`;
  return team.map((t) => {
    const mine = opps.filter((o) => o.owner_id === t.owner_id);
    const conf = mine.filter((o) => o.stage === "partner_confirmed");
    return {
      owner_id: t.owner_id, owner_name: t.owner_name, opportunities: mine.length, confirmed: conf.length,
      open: mine.filter((o) => OPEN_STAGES.includes(o.stage)).length,
      confirmed_value_inr: conf.reduce((a, o) => a + n(o.confirmed_value_inr), 0),
      open_pipeline_inr: mine.filter((o) => OPEN_STAGES.includes(o.stage)).reduce((a, o) => a + n(o.proposed_value_inr), 0),
      open_tasks: n(t.open_tasks), overdue_tasks: n(t.overdue_tasks),
    };
  });
}

export async function getTasks(filter: { status?: string | null; owner_id?: string | null; sponsor_campaign_id?: string | null } = {}) {
  await ensureDb();
  return sql`
    select k.*, k.due_date::text as due_date, t.owner_name, c.campaign_name, b.brand_name, o.opportunity_name
    from tasks k left join team t using (owner_id) left join campaigns c using (sponsor_campaign_id)
    left join brands b on b.brand_id = k.brand_id left join opportunities o on o.opportunity_id = k.opportunity_id
    where (${filter.status ?? null}::text is null or k.status = ${filter.status ?? null})
      and (${filter.owner_id ?? null}::text is null or k.owner_id = ${filter.owner_id ?? null})
      and (${filter.sponsor_campaign_id ?? null}::text is null or k.sponsor_campaign_id = ${filter.sponsor_campaign_id ?? null})
    order by case k.status when 'blocked' then 0 when 'in_progress' then 1 when 'todo' then 2 else 3 end,
             case k.priority when 'high' then 0 when 'medium' then 1 else 2 end, k.due_date nulls last`;
}

export async function getBrands(asOf?: string | null) {
  await ensureDb();
  const cutoff = cutoffFor(asOf);
  return sql`
    with q as (select distinct on (brand_id) brand_id, qualification_status, reason, sponsor_campaign_id, effective_at
               from brand_qualification where effective_at <= ${cutoff}::timestamptz order by brand_id, effective_at desc, history_id desc),
    i as (select brand_id, count(*) filter (where origin_interaction_id is null) as attempts, max(occurred_at) as last_touch,
                 bool_or(outcome='positive') as positive_reply
          from interactions where occurred_at <= ${cutoff}::timestamptz group by brand_id)
    select b.brand_id, b.brand_name, b.industry, t.owner_name, q.qualification_status, q.reason, c.campaign_name,
           coalesce(i.attempts,0) as attempts, i.last_touch, coalesce(i.positive_reply,false) as positive_reply,
           (select count(*) from contacts x where x.brand_id=b.brand_id) as contacts
    from brands b left join q using (brand_id) left join i using (brand_id) left join team t on t.owner_id=b.owner_id
    left join campaigns c on c.sponsor_campaign_id = q.sponsor_campaign_id
    where b.created_at <= ${cutoff}::timestamptz order by b.brand_name`;
}

export async function getLookups() {
  await ensureDb();
  const [team, campaigns, opportunities, brands] = await Promise.all([
    sql`select owner_id, owner_name from team order by owner_name`,
    sql`select sponsor_campaign_id, campaign_name from campaigns order by sponsor_campaign_id`,
    sql`select opportunity_id, opportunity_name from opportunities order by opportunity_name`,
    sql`select brand_id, brand_name from brands order by brand_name`,
  ]);
  return { team, campaigns, opportunities, brands };
}
