import { inr, pct } from "./format";

type Overview = Awaited<ReturnType<typeof import("./metrics").getOverview>>;
type Camp = Awaited<ReturnType<typeof import("./metrics").getCampaignPerformance>>[number];
type Opp = Awaited<ReturnType<typeof import("./metrics").getPipeline>>[number];

export const STALL_DAYS = 14;

/** Rule-based diagnostics computed from live data (no AI). */
export function buildInsights(o: Overview, camps: Camp[], pipe: Opp[]) {
  const out: { tone: "good" | "bad" | "warn"; title: string; detail: string }[] = [];
  const f = o.funnel;
  if (o.target && o.vs_target) {
    const g = o.vs_target.confirmed_gap;
    out.push(g >= 0
      ? { tone: "good", title: `Partnership goal met (${f.confirmed}/${o.target.confirmed_partnerships_goal})`, detail: `${o.target.target_version} in effect.` }
      : { tone: "bad", title: `${-g} partnerships short of goal (${f.confirmed}/${o.target.confirmed_partnerships_goal})`, detail: `Projected: ${o.projection.projected_confirmed}. ${o.timing.event_started ? "The event has started; open deals can no longer close in time." : `${o.timing.days_to_event} days to the event.`}` });
  }
  const steps: [string, number, number][] = [
    ["Reached → positive reply", f.reached, f.positive], ["Positive → meeting", f.positive, f.meetings],
    ["Meeting → qualified", f.meetings, f.qualified], ["Qualified → confirmed", f.qualified, f.confirmed],
  ];
  const worst = steps.filter((s) => s[1] > 0).sort((a, b) => a[2] / a[1] - b[2] / b[1])[0];
  if (worst) out.push({ tone: "warn", title: `Biggest funnel drop: ${worst[0]} (${pct(worst[2] / worst[1])})`, detail: `${worst[1] - worst[2]} brands lost at this step.` });
  const noClose = camps.filter((c) => c.qualified >= 5 && c.confirmed === 0);
  if (noClose.length) out.push({ tone: "bad", title: `${noClose.length} campaigns qualify brands but close none`, detail: `${noClose.map((c) => `${c.campaign_name} (${c.qualified} qualified, ${inr(c.open_pipeline_inr)} open)`).join("; ")}.` });
  const winners = camps.filter((c) => c.verdict.action === "scale");
  if (winners.length) out.push({ tone: "good", title: `Scale: ${winners.map((c) => c.campaign_name).join(", ")}`, detail: `Together ${winners.reduce((a, c) => a + c.confirmed, 0)} of ${f.confirmed} confirmed partners.` });
  const stalled = pipe.filter((p) => ["prospecting", "contacted", "proposal_sent", "negotiating"].includes(p.stage) && p.days_in_stage >= STALL_DAYS);
  if (stalled.length) out.push({ tone: "warn", title: `${stalled.length} open deals stalled ${STALL_DAYS}+ days`, detail: `${inr(stalled.reduce((a, p) => a + p.proposed_value_inr, 0))} of proposed value at risk.` });
  return out;
}
