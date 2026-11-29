import Link from "next/link";
import { getOverview, getCampaignPerformance, getPipeline, getTrend } from "@/lib/metrics";
import { buildInsights } from "@/lib/insights";
import { Card, Kpi, Progress, PageHeader, Badge, th, td, SimTag } from "@/components/ui";
import { FunnelChart, TrendChart, CampaignBars } from "@/components/Charts";
import { inr, pct, VERDICT_STYLE } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Overview({ searchParams }: { searchParams: Promise<{ asOf?: string }> }) {
  const { asOf } = await searchParams;
  const [o, camps, pipe, trend] = await Promise.all([getOverview(asOf), getCampaignPerformance(asOf), getPipeline(asOf), getTrend()]);
  const f = o.funnel;
  const funnel = [
    ["Prospect brands", f.prospects], ["Reached", f.reached], ["Responded", f.responded], ["Positive reply", f.positive],
    ["Meeting held", f.meetings], ["Qualified", f.qualified], ["Opportunity", f.opportunities], ["Proposal or later", f.proposal_or_later], ["Confirmed", f.confirmed],
  ].map(([stage, value], i, arr) => ({ stage: String(stage), value: Number(value), conv: i === 0 ? String(value) : `${value} · ${pct(Number(value) / Number(arr[i - 1][1]))}` }));
  const insights = buildInsights(o, camps, pipe);
  const t = o.target;
  const trendData = asOf ? trend.filter((r) => r.day <= asOf) : trend;
  return (
    <div className="space-y-4">
      <PageHeader title="Sponsorship overview">
        <span className="text-xs text-slate-500">{t ? `Targets: ${t.target_version}` : "No target in effect"}{t && !t.in_effect ? " (not yet in effect)" : ""}</span>
      </PageHeader>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Kpi label="Qualified brands" value={<>{f.qualified}<span className="text-sm text-slate-400"> / {t?.qualified_brands_goal ?? "–"}</span></>}
          tone={t && f.qualified >= t.qualified_brands_goal ? "good" : "warn"} sub={<Progress value={f.qualified} goal={t?.qualified_brands_goal ?? 0} />} />
        <Kpi label="Confirmed partners" value={<>{f.confirmed}<span className="text-sm text-slate-400"> / {t?.confirmed_partnerships_goal ?? "–"}</span></>}
          tone={t && f.confirmed >= t.confirmed_partnerships_goal ? "good" : "bad"} sub={<Progress value={f.confirmed} goal={t?.confirmed_partnerships_goal ?? 0} />} />
        <Kpi label="Confirmed value" value={inr(o.value.confirmed_inr)} sub={`${inr(o.value.confirmed_cash_inr)} cash · ${inr(o.value.confirmed_in_kind_inr)} in-kind`} />
        <Kpi label="Open pipeline" value={inr(o.value.open_pipeline_inr)} sub={`${pipe.filter((p) => ["prospecting", "contacted", "proposal_sent", "negotiating"].includes(p.stage)).length} open deals`} />
        <Kpi label="Projected partners" value={o.projection.projected_confirmed} sub={`${inr(o.projection.projected_value_inr)} projected value`} tone={t && o.projection.projected_confirmed >= t.confirmed_partnerships_goal ? "good" : "warn"} />
        <Kpi label={o.timing.event_started ? "Event" : "Days to event"} value={o.timing.event_started ? "Started" : o.timing.days_to_event} sub="12–13 Apr 2025" />
      </div>

      <Card title="What needs attention" subtitle="Rule-based diagnostics on live data">
        <ul className="grid gap-2 md:grid-cols-2">
          {insights.map((i, k) => (
            <li key={k} className={`rounded-lg border-l-4 bg-slate-50 p-2 text-sm dark:bg-slate-800/50 ${i.tone === "good" ? "border-emerald-500" : i.tone === "bad" ? "border-rose-500" : "border-amber-500"}`}>
              <div className="font-medium">{i.title}</div><div className="text-xs text-slate-500">{i.detail}</div>
            </li>
          ))}
        </ul>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Sponsor funnel" subtitle="Unique brands until Qualified, then opportunities. Label shows step conversion.">
          <FunnelChart data={funnel} />
        </Card>
        <Card title="Progress vs target" subtitle="Weekly snapshots, latest version per brand/opportunity">
          <TrendChart data={trendData.map((r) => ({ ...r, qualified: Number(r.qualified), confirmed: Number(r.confirmed) }))} />
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        <Card title="Effort vs outcome by campaign" className="lg:col-span-2">
          <CampaignBars data={camps.map((c) => ({ name: c.campaign_name.replace(/ (Email|Introductions|LinkedIn|Form|Referrals|Revival)$/, ""), attempts: c.root_attempts, qualified: c.qualified, confirmed: c.confirmed }))} />
        </Card>
        <Card title="Campaign scoreboard" subtitle={<>Verdicts from explicit thresholds (see Data & rules). Spend is simulated<SimTag /></>} className="lg:col-span-3"
          right={<Link href={`/campaigns${asOf ? `?asOf=${asOf}` : ""}`} className="text-xs text-indigo-600">Manage →</Link>}>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead><tr><th className={th}>Campaign</th><th className={th}>Reached</th><th className={th}>Qualified</th><th className={th}>Confirmed</th><th className={th}>Win rate</th><th className={th}>Value</th><th className={th}>Verdict</th></tr></thead>
              <tbody>
                {camps.map((c) => (
                  <tr key={c.sponsor_campaign_id} className="border-t border-slate-100 dark:border-slate-800">
                    <td className={td}>{c.campaign_name}</td><td className={td}>{c.brands_reached}</td><td className={td}>{c.qualified}</td>
                    <td className={td}>{c.confirmed}</td><td className={td}>{pct(c.rates.win_rate_of_qualified)}</td><td className={td}>{inr(c.confirmed_value_inr)}</td>
                    <td className={td} title={c.verdict.reason}><Badge className={VERDICT_STYLE[c.verdict.action]}>{c.verdict.action.replace("_", " ")}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
