import { handle } from "@/lib/api";
import { createCampaign, updateCampaign } from "@/lib/mutations";
import { getCampaignPerformance } from "@/lib/metrics";
export const dynamic = "force-dynamic";
export const GET = (req: Request) => handle(() => getCampaignPerformance(new URL(req.url).searchParams.get("asOf")));
export const POST = async (req: Request) => handle(async () => createCampaign(await req.json()));
export const PATCH = async (req: Request) => handle(async () => { const b = await req.json(); return updateCampaign(String(b.sponsor_campaign_id), b); });
