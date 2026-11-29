import { sql, ensureDb } from "@/lib/db";
import { RULES } from "@/lib/metrics";
import { STALL_DAYS } from "@/lib/insights";
import { Card, PageHeader, th, td } from "@/components/ui";
import ResetButton from "@/components/ResetButton";
import { dateIST } from "@/lib/format";
export const dynamic = "force-dynamic";

export default async function Settings() {
  await ensureDb();
  const [imp, log] = await Promise.all([sql`select * from import_log order by table_name`, sql`select * from activity_log order by at desc limit 30`]);
  return (
    <div className="space-y-4">
      <PageHeader title="Data, rules & assumptions"><ResetButton /></PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Source data quality" subtitle="Sponsor Dataset.xlsx · duplicates are import retries with the same stable ID">
          <div className="overflow-x-auto"><table className="w-full"><thead><tr>{["Table", "Source rows", "Unique", "Duplicates removed"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>{imp.map((r) => <tr key={r.table_name} className="border-t border-slate-100 dark:border-slate-800"><td className={td}>{r.table_name}</td><td className={td}>{r.source_rows}</td><td className={td}>{r.unique_rows}</td><td className={td}>{r.duplicates_removed}</td></tr>)}</tbody></table></div>
        </Card>
        <Card title="Metric rules">
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li>Snapshots use the latest version per brand/opportunity with effective time ≤ end of the selected day (IST). History states are never summed.</li>
            <li>Funnel counts unique brands; repeat outreach is not a new brand. Root attempts = touches with no origin interaction.</li>
            <li>Qualified = latest qualification status is &quot;qualified&quot; (a positive reply alone is not). Confirmed = latest opportunity stage is partner_confirmed.</li>
            <li>Opportunities are credited to the originating campaign recorded at creation.</li>
            <li>Confirmed value is reported partnership value (cash + in-kind), not proof of cash received.</li>
            <li>Projection weights open deals by the historical win rate of resolved deals from the same stage; zero once the event has started.</li>
            <li>Verdicts: scale if win rate ≥ {RULES.scale.minWinRate * 100}% and value/₹ ≥ {RULES.scale.minValuePerRupee}; stop if 0 confirmed, positive rate &lt; {RULES.stop.maxPositiveRate * 100}% and budget used ≥ {RULES.stop.minBudgetUsed * 100}%; change if ≥ {RULES.change.minQualified} qualified and win rate &lt; {RULES.change.maxWinRate * 100}%; fewer than {RULES.minBrandsForVerdict} brands = insufficient data.</li>
            <li>Stalled deal: open and unchanged for ≥ {STALL_DAYS} days.</li>
          </ul>
        </Card>
        <Card title="Assumptions (not in source data)">
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-600 dark:text-slate-300">
            <li>Campaign budgets and spend are simulated (marked SIM) until edited by the team.</li>
            <li>Starter tasks are simulated examples; tasks created in the app or by the AI analyst are real app data.</li>
            <li>Sponsor activations record an association with attendee campaigns, not causal uplift.</li>
          </ul>
        </Card>
        <Card title="Recent changes" subtitle="Audit trail of edits made in the app and by the AI analyst">
          <ul className="max-h-72 space-y-1 overflow-y-auto text-xs">
            {log.map((l) => <li key={l.log_id} className="border-b border-slate-100 py-1 dark:border-slate-800"><span className="text-slate-400">{dateIST(l.at)}</span> · <b>{l.actor}</b> {l.action} {l.entity} {l.entity_id ?? ""}</li>)}
          </ul>
        </Card>
      </div>
    </div>
  );
}
