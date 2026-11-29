import { handle } from "@/lib/api";
import { resetDatabase } from "@/lib/db";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export const POST = () => handle(async () => { await resetDatabase(); return { ok: true }; });
