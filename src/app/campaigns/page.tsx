import { getCampaignPerformance, getLookups, RULES } from "@/lib/metrics";
import CampaignManager from "@/components/CampaignManager";
import { PageHeader } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Campaigns({ searchParams }: { searchParams: Promise<{ asOf?: string }> }) {
  const { asOf } = await searchParams;
  const [camps, lk] = await Promise.all([getCampaignPerformance(asOf), getLookups()]);
  return (
    <div>
      <PageHeader title="Campaigns" />
      <p className="mb-3 text-sm text-slate-500">
        Brand counts are unique brands (repeat outreach is not a new brand). Opportunities are credited to the campaign recorded at creation.
        Scale if win rate ≥ {RULES.scale.minWinRate * 100}% and ≥ ₹{RULES.scale.minValuePerRupee} value per ₹ spent. Stop if no confirmed partner, positive-reply rate &lt; {RULES.stop.maxPositiveRate * 100}% and ≥ {RULES.stop.minBudgetUsed * 100}% of budget used. Change if ≥ {RULES.change.minQualified} qualified but win rate &lt; {RULES.change.maxWinRate * 100}%.
      </p>
      <CampaignManager camps={camps} team={lk.team as never} />
    </div>
  );
}
