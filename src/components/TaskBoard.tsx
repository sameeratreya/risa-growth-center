"use client";
import DatePicker from "./DatePicker";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { input, btn, btnGhost, Badge } from "./ui";
import { Bot, Trash2 } from "lucide-react";

type T = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type L = { team: T[]; campaigns: T[]; opportunities: T[] };
const COLS = [["todo", "To do"], ["in_progress", "In progress"], ["blocked", "Blocked"], ["done", "Done"]];
const PRI: Record<string, string> = { high: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300", medium: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300", low: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300" };

export default function TaskBoard({ tasks, lookups }: { tasks: T[]; lookups: L }) {
  const router = useRouter();
  const [nt, setNt] = useState<T>({ priority: "medium", status: "todo" });
  const [err, setErr] = useState("");
  const [owner, setOwner] = useState("");
  async function run(p: Promise<unknown>) { try { await p; setErr(""); router.refresh(); } catch (e) { setErr((e as Error).message); } }
  const shown = tasks.filter((t) => !owner || t.owner_id === owner);
  return (
    <div className="space-y-3">
      <div className="grid gap-2 rounded-xl border border-slate-200 bg-white p-3 md:grid-cols-6 dark:border-slate-800 dark:bg-slate-900">
        <input className={`${input} md:col-span-2`} placeholder="New task title" value={nt.title ?? ""} onChange={(e) => setNt({ ...nt, title: e.target.value })} />
        <select className={input} value={nt.owner_id ?? ""} onChange={(e) => setNt({ ...nt, owner_id: e.target.value })}><option value="">Owner…</option>{lookups.team.map((t) => <option key={t.owner_id} value={t.owner_id}>{t.owner_name}</option>)}</select>
        <select className={input} value={nt.sponsor_campaign_id ?? ""} onChange={(e) => setNt({ ...nt, sponsor_campaign_id: e.target.value })}><option value="">Campaign…</option>{lookups.campaigns.map((t) => <option key={t.sponsor_campaign_id} value={t.sponsor_campaign_id}>{t.campaign_name}</option>)}</select>
        <DatePicker value={nt.due_date ?? ""} onChange={(v) => setNt({ ...nt, due_date: v })} min="2025-01-15" max="2026-12-31" initial="2025-04-01" placeholder="Due date" />
        <div className="flex gap-2">
          <select className={input} value={nt.priority} onChange={(e) => setNt({ ...nt, priority: e.target.value })}>{["high", "medium", "low"].map((p) => <option key={p}>{p}</option>)}</select>
          <button className={btn} onClick={() => run(api("/api/tasks", "POST", nt).then(() => setNt({ priority: "medium", status: "todo" })))}>Add</button>
        </div>
        <input className={`${input} md:col-span-6`} placeholder="Description (optional)" value={nt.description ?? ""} onChange={(e) => setNt({ ...nt, description: e.target.value })} />
      </div>
      <div className="flex items-center gap-2 text-sm">
        <select className={input} value={owner} onChange={(e) => setOwner(e.target.value)}><option value="">Everyone</option>{lookups.team.map((t) => <option key={t.owner_id} value={t.owner_id}>{t.owner_name}</option>)}</select>
        {err && <span className="text-rose-600">{err}</span>}
      </div>
      <div className="grid gap-3 md:grid-cols-4">
        {COLS.map(([k, label]) => (
          <div key={k} className="rounded-xl bg-slate-100 p-2 dark:bg-slate-900/60">
            <div className="mb-2 px-1 text-xs font-semibold uppercase text-slate-500">{label} · {shown.filter((t) => t.status === k).length}</div>
            <div className="space-y-2">
              {shown.filter((t) => t.status === k).map((t) => (
                <div key={t.task_id} className="rounded-lg border border-slate-200 bg-white p-2 text-sm shadow-sm dark:border-slate-800 dark:bg-slate-900">
                  <div className="flex items-start justify-between gap-1">
                    <div className="font-medium">{t.title}</div>
                    <button title="Delete" className="text-slate-400 hover:text-rose-600" onClick={() => run(api("/api/tasks", "DELETE", { task_id: t.task_id }))}><Trash2 size={14} /></button>
                  </div>
                  {t.description && <div className="mt-1 text-xs text-slate-500">{t.description}</div>}
                  <div className="mt-2 flex flex-wrap items-center gap-1 text-xs">
                    <Badge className={PRI[t.priority]}>{t.priority}</Badge>
                    {t.created_by === "ai_copilot" && <Badge className="bg-indigo-100 text-indigo-700 dark:bg-indigo-900/40 dark:text-indigo-300"><Bot size={11} className="mr-0.5" /> AI</Badge>}
                    {t.created_by === "seed_simulated" && <Badge className="bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300">sim</Badge>}
                    {t.campaign_name && <span className="text-slate-500">{t.campaign_name}</span>}
                    {t.opportunity_name && <span className="text-slate-500">· {t.opportunity_name}</span>}
                  </div>
                  <div className="mt-2 flex items-center gap-1">
                    <select className={`${input} text-xs`} value={t.owner_id ?? ""} onChange={(e) => run(api("/api/tasks", "PATCH", { task_id: t.task_id, owner_id: e.target.value }))}>
                      <option value="">Unassigned</option>{lookups.team.map((m) => <option key={m.owner_id} value={m.owner_id}>{m.owner_name}</option>)}
                    </select>
                    <DatePicker value={t.due_date ?? ""} placeholder="Due date" min="2025-01-15" max="2026-12-31" initial="2025-04-01" onChange={(v) => run(api("/api/tasks", "PATCH", { task_id: t.task_id, due_date: v || null }))} />
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1">
                    {COLS.filter(([c]) => c !== k).map(([c, l]) => <button key={c} className={`${btnGhost} px-2 py-0.5 text-xs`} onClick={() => run(api("/api/tasks", "PATCH", { task_id: t.task_id, status: c }))}>→ {l}</button>)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
