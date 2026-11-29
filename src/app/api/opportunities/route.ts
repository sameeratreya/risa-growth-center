import { handle } from "@/lib/api";
import { updateOpportunityStage } from "@/lib/mutations";
import { getPipeline } from "@/lib/metrics";
export const dynamic = "force-dynamic";
export const GET = (req: Request) => handle(() => getPipeline(new URL(req.url).searchParams.get("asOf")));
export const PATCH = async (req: Request) => handle(async () => { const b = await req.json(); return updateOpportunityStage(String(b.opportunity_id), b); });
