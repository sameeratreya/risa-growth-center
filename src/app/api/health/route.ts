import { NextResponse } from "next/server";
import { sql, ensureDb } from "@/lib/db";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const out: Record<string, unknown> = {
    has_DATABASE_URL: !!process.env.DATABASE_URL,
    database_host: process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL.replace(/^postgres(ql)?:/, "http:")).host : null,
    has_GEMINI_API_KEY: !!process.env.GEMINI_API_KEY,
    GEMINI_MODEL: process.env.GEMINI_MODEL ?? "(default gemini-3.8-flash)",
  };
  const t0 = Date.now();
  try {
    await sql`select 1`;
    out.db_connect = "ok";
    await ensureDb();
    const [r] = await sql`select (select count(*) from brands) as brands, (select count(*) from opportunity_history) as opp_versions, (select count(*) from tasks) as tasks`;
    out.db_data = r;
  } catch (e) {
    out.db_error = e instanceof Error ? e.message : String(e);
  }
  out.ms = Date.now() - t0;
  return NextResponse.json(out, { headers: { "cache-control": "no-store" } });
}
