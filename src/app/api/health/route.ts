import { NextResponse } from "next/server";
import { sql, ensureDb } from "@/lib/db";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return Promise.race([p, new Promise<T>((_, rej) => setTimeout(() => rej(new Error(`timed out after ${ms}ms`)), ms))]);
}

export async function GET(req: Request) {
  const deep = new URL(req.url).searchParams.has("deep");
  const out: Record<string, unknown> = {
    has_DATABASE_URL: !!process.env.DATABASE_URL,
    database_host: process.env.DATABASE_URL ? new URL(process.env.DATABASE_URL.replace(/^postgres(ql)?:/, "http:")).host : null,
    has_ANTHROPIC_API_KEY: !!process.env.ANTHROPIC_API_KEY,
    CLAUDE_MODEL: process.env.CLAUDE_MODEL ?? "(default claude-sonnet-5-5)",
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
  if (deep && !out.db_error) {
    const m = await import("@/lib/metrics");
    const steps: Record<string, string> = {};
    for (const [name, fn] of [["overview", () => m.getOverview(null)], ["campaigns", () => m.getCampaignPerformance(null)], ["pipeline", () => m.getPipeline(null)], ["trend", () => m.getTrend()]] as const) {
      const s = Date.now();
      try { await withTimeout((fn as () => Promise<unknown>)(), 8000); steps[name] = `${Date.now() - s}ms`; }
      catch (e) { steps[name] = `ERROR ${e instanceof Error ? e.message : e}`; }
    }
    out.steps = steps;
  }
  if (new URL(req.url).searchParams.has("models") && process.env.GEMINI_API_KEY) {
    try {
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const names: string[] = [];
      const pager = await ai.models.list({ config: { pageSize: 100 } });
      for await (const m of pager) {
        if ((m.supportedActions ?? []).includes("generateContent") && /flash|pro/.test(m.name ?? "")) names.push(String(m.name).replace("models/", ""));
      }
      out.gemini_models = names;
    } catch (e) { out.gemini_models_error = e instanceof Error ? e.message.slice(0, 300) : String(e); }
  }
  const ping = new URL(req.url).searchParams.get("ping");
  if (ping && process.env.GEMINI_API_KEY) {
    const { GoogleGenAI } = await import("@google/genai");
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY, httpOptions: { timeout: 30000 } });
    const res: Record<string, string> = {};
    for (const m of ping.split(",")) {
      const s = Date.now();
      try { const r = await ai.models.generateContent({ model: m, contents: "Reply with the word OK." }); res[m] = `${Date.now() - s}ms ${String(r.text).slice(0, 20)}`; }
      catch (e) { res[m] = `${Date.now() - s}ms ERROR ${e instanceof Error ? e.message.slice(0, 150) : e}`; }
    }
    out.ping = res;
  }
  if (new URL(req.url).searchParams.has("claude") && process.env.ANTHROPIC_API_KEY) {
    const { default: Anthropic } = await import("@anthropic-ai/sdk");
    const s = Date.now();
    try {
      const r = await new Anthropic({ timeout: 60_000 }).messages.create({
        model: process.env.CLAUDE_MODEL || "claude-sonnet-5-5", max_tokens: 200,
        output_config: { effort: "low" }, messages: [{ role: "user", content: "Reply with the word OK." }],
      });
      const t = r.content.find((b) => b.type === "text");
      out.claude_ping = `${Date.now() - s}ms ${r.model} ${t && t.type === "text" ? t.text.slice(0, 20) : r.stop_reason}`;
    } catch (e) { out.claude_ping = `${Date.now() - s}ms ERROR ${e instanceof Error ? e.message.slice(0, 200) : e}`; }
  }
  out.ms = Date.now() - t0;
  return NextResponse.json(out, { headers: { "cache-control": "no-store" } });
}
