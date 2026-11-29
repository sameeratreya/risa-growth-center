import { sql, ensureDb, logActivity } from "./db";
import { STAGE_ORDER } from "./metrics";

const TASK_STATUS = ["todo", "in_progress", "blocked", "done"];
const PRIORITY = ["high", "medium", "low"];
const CAMPAIGN_STATUS = ["planned", "active", "paused", "stopped", "completed"];
const QUAL = ["unreviewed", "engaged", "qualified", "unqualified", "dormant"];

function oneOf(v: unknown, allowed: string[], field: string) {
  if (v === undefined || v === null || v === "") return undefined;
  if (!allowed.includes(String(v))) throw new Error(`${field} must be one of ${allowed.join(", ")}`);
  return String(v);
}
const blank = (v: unknown) => (v === "" || v === undefined ? null : v);

export type TaskInput = {
  title?: string; description?: string; status?: string; priority?: string; owner_id?: string | null; due_date?: string | null;
  sponsor_campaign_id?: string | null; brand_id?: string | null; opportunity_id?: string | null; created_by?: string;
};

export async function createTask(t: TaskInput, actor = "team") {
  await ensureDb();
  if (!t.title?.trim()) throw new Error("title is required");
  const [row] = await sql`
    insert into tasks (title, description, status, priority, owner_id, due_date, sponsor_campaign_id, brand_id, opportunity_id, created_by)
    values (${t.title.trim()}, ${blank(t.description) as string}, ${oneOf(t.status, TASK_STATUS, "status") ?? "todo"},
            ${oneOf(t.priority, PRIORITY, "priority") ?? "medium"}, ${blank(t.owner_id) as string}, ${blank(t.due_date) as string},
            ${blank(t.sponsor_campaign_id) as string}, ${blank(t.brand_id) as string}, ${blank(t.opportunity_id) as string},
            ${t.created_by === "ai_copilot" ? "ai_copilot" : "team"})
    returning *, due_date::text as due_date`;
  await logActivity(actor, "create", "task", String(row.task_id), row);
  return row;
}

export async function updateTask(id: number, t: TaskInput, actor = "team") {
  await ensureDb();
  const [cur] = await sql`select * from tasks where task_id = ${id}`;
  if (!cur) throw new Error(`task ${id} not found`);
  const next = {
    title: t.title ?? cur.title, description: t.description ?? cur.description,
    status: oneOf(t.status, TASK_STATUS, "status") ?? cur.status, priority: oneOf(t.priority, PRIORITY, "priority") ?? cur.priority,
    owner_id: t.owner_id === undefined ? cur.owner_id : blank(t.owner_id),
    due_date: t.due_date === undefined ? cur.due_date : blank(t.due_date),
    sponsor_campaign_id: t.sponsor_campaign_id === undefined ? cur.sponsor_campaign_id : blank(t.sponsor_campaign_id),
  };
  const [row] = await sql`update tasks set title=${next.title}, description=${next.description}, status=${next.status},
      priority=${next.priority}, owner_id=${next.owner_id as string}, due_date=${next.due_date as string},
      sponsor_campaign_id=${next.sponsor_campaign_id as string}, updated_at=now()
    where task_id=${id} returning *, due_date::text as due_date`;
  await logActivity(actor, "update", "task", String(id), t);
  return row;
}

export async function deleteTask(id: number, actor = "team") {
  await ensureDb();
  await sql`delete from tasks where task_id=${id}`;
  await logActivity(actor, "delete", "task", String(id), {});
}

export type CampaignInput = {
  campaign_name?: string; channel?: string; objective?: string; audience?: string; owner_id?: string | null;
  planned_start_at?: string | null; planned_end_at?: string | null; status?: string; budget_inr?: number; spend_inr?: number;
};

export async function createCampaign(c: CampaignInput, actor = "team") {
  await ensureDb();
  if (!c.campaign_name?.trim()) throw new Error("campaign_name is required");
  if (!c.channel) throw new Error("channel is required");
  const [{ next }] = await sql`select 'SC' || lpad((coalesce(max(substring(sponsor_campaign_id from 3)::int),0)+1)::text, 2, '0') as next from campaigns`;
  const [row] = await sql`insert into campaigns (sponsor_campaign_id, campaign_name, channel, objective, audience, owner_id,
      planned_start_at, planned_end_at, status, budget_inr, spend_inr, budget_is_simulated, source)
    values (${next}, ${c.campaign_name.trim()}, ${c.channel}, ${blank(c.objective) as string}, ${blank(c.audience) as string},
      ${blank(c.owner_id) as string}, ${blank(c.planned_start_at) as string}, ${blank(c.planned_end_at) as string},
      ${oneOf(c.status, CAMPAIGN_STATUS, "status") ?? "planned"}, ${Number(c.budget_inr ?? 0)}, ${Number(c.spend_inr ?? 0)}, false, 'app')
    returning *`;
  await logActivity(actor, "create", "campaign", next, row);
  return row;
}

export async function updateCampaign(id: string, c: CampaignInput, actor = "team") {
  await ensureDb();
  const [cur] = await sql`select * from campaigns where sponsor_campaign_id=${id}`;
  if (!cur) throw new Error(`campaign ${id} not found`);
  const budgetChanged = (c.budget_inr !== undefined && Number(c.budget_inr) !== Number(cur.budget_inr)) || (c.spend_inr !== undefined && Number(c.spend_inr) !== Number(cur.spend_inr));
  if (c.campaign_name !== undefined && !c.campaign_name.trim()) throw new Error("Campaign name can't be empty");
  const [row] = await sql`update campaigns set
      campaign_name=${c.campaign_name?.trim() || cur.campaign_name}, status=${oneOf(c.status, CAMPAIGN_STATUS, "status") ?? cur.status},
      owner_id=${c.owner_id === undefined ? cur.owner_id : (blank(c.owner_id) as string)},
      budget_inr=${c.budget_inr === undefined ? cur.budget_inr : Number(c.budget_inr)},
      spend_inr=${c.spend_inr === undefined ? cur.spend_inr : Number(c.spend_inr)},
      budget_is_simulated=${budgetChanged ? false : cur.budget_is_simulated},
      objective=${c.objective === undefined ? cur.objective : (blank(c.objective) as string)},
      audience=${c.audience === undefined ? cur.audience : (blank(c.audience) as string)},
      channel=${c.channel?.trim() || cur.channel},
      planned_start_at=${c.planned_start_at === undefined ? cur.planned_start_at : (blank(c.planned_start_at) as string)},
      planned_end_at=${c.planned_end_at === undefined ? cur.planned_end_at : (blank(c.planned_end_at) as string)}
    where sponsor_campaign_id=${id} returning *`;
  await logActivity(actor, "update", "campaign", id, c);
  return row;
}

/** Deletes a campaign. Refused if outreach, qualification or opportunity records point to it (stop it instead), so analytics never lose history. Linked tasks are kept and unlinked. */
export async function deleteCampaign(id: string, actor = "team") {
  await ensureDb();
  const [cur] = await sql`select * from campaigns where sponsor_campaign_id=${id}`;
  if (!cur) throw new Error(`campaign ${id} not found`);
  const [n] = await sql`select (select count(*) from interactions where sponsor_campaign_id=${id}) as interactions,
    (select count(*) from brand_qualification where sponsor_campaign_id=${id}) as qualifications,
    (select count(*) from opportunities where sponsor_campaign_id=${id}) as opportunities`;
  const linked = Number(n.interactions) + Number(n.qualifications) + Number(n.opportunities);
  if (linked > 0) throw new Error(`${cur.campaign_name} has ${n.interactions} outreach, ${n.qualifications} qualification and ${n.opportunities} opportunity records from the dataset, so deleting it would rewrite history. Set its status to stopped instead.`);
  const [{ count }] = await sql`with u as (update tasks set sponsor_campaign_id=null where sponsor_campaign_id=${id} returning 1) select count(*) from u`;
  await sql`delete from campaigns where sponsor_campaign_id=${id}`;
  await logActivity(actor, "delete", "campaign", id, { campaign_name: cur.campaign_name, unlinked_tasks: Number(count) });
  return { deleted: id };
}

/** Records a new full-state opportunity version effective now; history is preserved. */
export async function updateOpportunityStage(id: string, p: { stage?: string; proposed_value_inr?: number; confirmed_value_inr?: number; owner_id?: string; note?: string }, actor = "team") {
  await ensureDb();
  const [cur] = await sql`select * from opportunity_history where opportunity_id=${id} order by effective_at desc, history_id desc limit 1`;
  if (!cur) throw new Error(`opportunity ${id} not found`);
  const stage = oneOf(p.stage, STAGE_ORDER, "stage") ?? cur.stage;
  const proposed = p.proposed_value_inr ?? Number(cur.proposed_value_inr);
  const confirmed = stage === "partner_confirmed" ? (p.confirmed_value_inr ?? (Number(cur.confirmed_value_inr) || proposed)) : 0;
  const [{ hid }] = await sql`select 'OHAPP' || lpad((count(*)+1)::text, 4, '0') || '-' || floor(extract(epoch from now()))::text as hid from opportunity_history where source='app'`;
  const [row] = await sql`insert into opportunity_history (history_id, opportunity_id, brand_id, stage, proposed_value_inr, confirmed_value_inr, owner_id, effective_at, note, source)
    values (${hid}, ${id}, ${cur.brand_id}, ${stage}, ${proposed}, ${confirmed}, ${p.owner_id ?? cur.owner_id}, now(), ${blank(p.note) as string}, 'app') returning *`;
  await logActivity(actor, "update_stage", "opportunity", id, { from: cur.stage, to: stage, proposed, confirmed });
  return row;
}

export async function updateBrandQualification(id: string, p: { qualification_status: string; reason?: string }, actor = "team") {
  await ensureDb();
  const status = oneOf(p.qualification_status, QUAL, "qualification_status");
  if (!status) throw new Error("qualification_status is required");
  const [cur] = await sql`select * from brand_qualification where brand_id=${id} order by effective_at desc, history_id desc limit 1`;
  const [{ hid }] = await sql`select 'BQAPP' || lpad((count(*)+1)::text, 4, '0') || '-' || floor(extract(epoch from now()))::text as hid from brand_qualification where source='app'`;
  const [row] = await sql`insert into brand_qualification (history_id, brand_id, qualification_status, reason, sponsor_campaign_id, effective_at, source)
    values (${hid}, ${id}, ${status}, ${p.reason || "Updated in Growth Center"}, ${cur?.sponsor_campaign_id ?? null}, now(), 'app') returning *`;
  await logActivity(actor, "update_qualification", "brand", id, { from: cur?.qualification_status, to: status });
  return row;
}
