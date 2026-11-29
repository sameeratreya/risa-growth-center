import { handle } from "@/lib/api";
import { updateBrandQualification } from "@/lib/mutations";
export const dynamic = "force-dynamic";
export const PATCH = async (req: Request) => handle(async () => { const b = await req.json(); return updateBrandQualification(String(b.brand_id), b); });
