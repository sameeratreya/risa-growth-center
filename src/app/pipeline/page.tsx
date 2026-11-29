import { getPipeline, getOwners } from "@/lib/metrics";
import { STALL_DAYS } from "@/lib/insights";
import PipelineBoard from "@/components/PipelineBoard";
import { PageHeader, Card, th, td } from "@/components/ui";
import { inr } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Pipeline({ searchParams }: { searchParams: Promise<{ asOf?: string }> }) {
  const { asOf } = await searchParams;
  const [opps, owners] = await Promise.all([getPipeline(asOf), getOwners(asOf)]);
  return (
    <div className="space-y-4">
      <PageHeader title="Partner pipeline" />
      <p className="text-sm text-slate-500">Latest stage version per opportunity. Changing a stage adds a new dated version, so the history is kept and past snapshots stay correct. Confirmed value is reported partnership value, not cash received.</p>
      <PipelineBoard opps={opps as never} stallDays={STALL_DAYS} readOnly={!!asOf} />
      <Card title="By owner">
        <div className="overflow-x-auto"><table className="w-full"><thead><tr>{["Owner", "Opps", "Open", "Confirmed", "Confirmed value", "Open pipeline", "Open tasks", "Overdue tasks"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>{owners.map((o) => <tr key={o.owner_id} className="border-t border-slate-100 dark:border-slate-800"><td className={td}>{o.owner_name}</td><td className={td}>{o.opportunities}</td><td className={td}>{o.open}</td><td className={td}>{o.confirmed}</td><td className={td}>{inr(o.confirmed_value_inr)}</td><td className={td}>{inr(o.open_pipeline_inr)}</td><td className={td}>{o.open_tasks}</td><td className={td}>{o.overdue_tasks}</td></tr>)}</tbody>
        </table></div>
      </Card>
    </div>
  );
}
