"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { api } from "@/lib/client";
import { Bot, Send, Check, X, Wrench, RotateCcw } from "lucide-react";

type Proposal = { kind: "task" | "campaign_update" | "opportunity_update"; payload: Record<string, unknown>; summary: string; state?: "pending" | "done" | "dismissed" | "error"; result?: string };
type Trace = { tool: string; args: Record<string, unknown>; ok: boolean; error?: string };
type Msg = { role: "user" | "assistant"; content: string; proposals?: Proposal[]; trace?: Trace[] };

const STARTERS = [
  "Are we on track for our sponsorship targets?",
  "Which campaigns should we scale, change or stop, and why?",
  "Where is the biggest bottleneck in the funnel?",
  "Which open deals are stalled and who owns them?",
  "How much cash have we actually collected?",
  "Compare LinkedIn and warm introductions as of 15 March.",
];
const KEY = "growth-copilot-chat-v1";

export default function ChatPanel({ compact = false }: { compact?: boolean }) {
  const router = useRouter();
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => { try { const s = localStorage.getItem(KEY); if (s) setMsgs(JSON.parse(s)); } catch {} }, []);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(msgs.slice(-40))); } catch {} end.current?.scrollIntoView({ behavior: "smooth" }); }, [msgs]);

  async function send(q: string) {
    if (!q.trim() || busy) return;
    const next: Msg[] = [...msgs, { role: "user", content: q.trim() }];
    setMsgs(next); setText(""); setBusy(true);
    try {
      const r = await api("/api/chat", "POST", { messages: next.map(({ role, content }) => ({ role, content })) });
      setMsgs([...next, { role: "assistant", content: r.reply, proposals: (r.proposals ?? []).map((p: Proposal) => ({ ...p, state: "pending" })), trace: r.trace }]);
    } catch (e) {
      setMsgs([...next, { role: "assistant", content: `⚠️ ${(e as Error).message}` }]);
    } finally { setBusy(false); }
  }

  async function act(mi: number, pi: number, confirm: boolean) {
    const m = msgs[mi]; const p = m.proposals![pi];
    let state: Proposal["state"] = "dismissed"; let result = "Dismissed";
    if (confirm) {
      try {
        if (p.kind === "task") { const t = await api("/api/tasks", "POST", p.payload); result = `Created task #${t.task_id}: ${t.title}`; }
        if (p.kind === "campaign_update") { const c = await api("/api/campaigns", "PATCH", p.payload); result = `Updated campaign ${c.campaign_name} (status ${c.status})`; }
        if (p.kind === "opportunity_update") { const o = await api("/api/opportunities", "PATCH", p.payload); result = `Opportunity ${o.opportunity_id} moved to ${o.stage}`; }
        state = "done"; router.refresh();
      } catch (e) { state = "error"; result = (e as Error).message; }
    }
    const copy = [...msgs];
    copy[mi] = { ...m, proposals: m.proposals!.map((x, i) => (i === pi ? { ...x, state, result } : x)) };
    // Tell the model what happened so follow-up questions have context.
    copy.push({ role: "user", content: `[System note: user ${confirm ? "confirmed" : "dismissed"} proposal "${p.summary}". Result: ${result}]` });
    copy.push({ role: "assistant", content: confirm && state === "done" ? `Done: ${result}. The dashboard and task board are updated.` : state === "error" ? `That failed: ${result}` : "OK, I won't make that change." });
    setMsgs(copy);
  }

  return (
    <div className={`flex h-full flex-col ${compact ? "" : "rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"}`}>
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2 dark:border-slate-800">
        <div className="flex items-center gap-2 text-sm font-semibold"><Bot size={16} className="text-indigo-600" /> AI Growth Analyst</div>
        <button title="New conversation" className="text-slate-400 hover:text-slate-700" onClick={() => setMsgs([])}><RotateCcw size={14} /></button>
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {!msgs.length && (
          <div className="space-y-2">
            <p className="text-sm text-slate-500">I answer from the live campaign database (funnel, campaigns, pipeline, tasks), show which data I used, and can draft tasks or changes for you to confirm.</p>
            <div className="flex flex-wrap gap-1.5">{STARTERS.map((s) => <button key={s} onClick={() => send(s)} className="rounded-full border border-slate-200 px-2.5 py-1 text-left text-xs hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">{s}</button>)}</div>
          </div>
        )}
        {msgs.map((m, mi) => m.content.startsWith("[System note:") ? null : (
          <div key={mi} className={m.role === "user" ? "flex justify-end" : ""}>
            <div className={`max-w-[95%] rounded-lg px-3 py-2 text-sm ${m.role === "user" ? "bg-indigo-600 text-white" : "bg-slate-50 dark:bg-slate-800/60"}`}>
              {m.role === "assistant" ? <div className="prose-chat"><ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown></div> : m.content}
              {m.trace && m.trace.length > 0 && (
                <details className="mt-2 text-xs text-slate-500">
                  <summary className="flex cursor-pointer items-center gap-1"><Wrench size={11} /> {m.trace.length} data look-ups</summary>
                  <ul className="mt-1 space-y-0.5">{m.trace.map((t, i) => <li key={i} className={t.ok ? "" : "text-rose-600"}><code>{t.tool}</code> {Object.keys(t.args).length ? <span className="break-all">{JSON.stringify(t.args)}</span> : ""}{t.error ? ` · ${t.error}` : ""}</li>)}</ul>
                </details>
              )}
              {m.proposals?.map((p, pi) => (
                <div key={pi} className="mt-2 rounded-md border border-indigo-200 bg-white p-2 text-xs dark:border-indigo-900 dark:bg-slate-900">
                  <div className="font-medium text-indigo-700 dark:text-indigo-300">Proposed action</div>
                  <div className="mt-0.5">{p.summary}</div>
                  {p.kind === "task" && <div className="mt-1 text-slate-500">{String(p.payload.description ?? "")}<br />Owner {String(p.payload.owner_id ?? "–")} · due {String(p.payload.due_date ?? "–")} · {String(p.payload.priority)}</div>}
                  {p.state === "pending" ? (
                    <div className="mt-2 flex gap-2">
                      <button onClick={() => act(mi, pi, true)} className="flex items-center gap-1 rounded bg-indigo-600 px-2 py-1 text-white"><Check size={12} /> Confirm</button>
                      <button onClick={() => act(mi, pi, false)} className="flex items-center gap-1 rounded border px-2 py-1"><X size={12} /> Dismiss</button>
                    </div>
                  ) : <div className={`mt-1 ${p.state === "done" ? "text-emerald-600" : p.state === "error" ? "text-rose-600" : "text-slate-500"}`}>{p.result}</div>}
                </div>
              ))}
            </div>
          </div>
        ))}
        {busy && <div className="text-xs text-slate-500">Analysing live data…</div>}
        <div ref={end} />
      </div>
      <form className="flex gap-2 border-t border-slate-200 p-2 dark:border-slate-800" onSubmit={(e) => { e.preventDefault(); send(text); }}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Ask about performance, bottlenecks, what to do next…" className="flex-1 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm dark:border-slate-700 dark:bg-slate-950" />
        <button disabled={busy} className="rounded-md bg-indigo-600 px-3 text-white disabled:opacity-50"><Send size={14} /></button>
      </form>
    </div>
  );
}
