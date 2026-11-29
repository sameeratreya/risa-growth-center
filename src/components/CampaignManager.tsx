"use client";
import DatePicker from "./DatePicker";
import { Fragment, useState } from "react";
import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { inr, pct, VERDICT_STYLE, dateIST } from "@/lib/format";
import { Badge, th, td, input, btn, btnGhost, SimTag } from "./ui";

type Camp = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Team = { owner_id: string; owner_name: string }[];
const CHANNELS = ["email", "linkedin", "introduction", "web_inbound", "event", "other"];
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block space-y-1 text-xs text-slate-500"><span>{label}</span>{children}</label>;
}

export default function CampaignManager({ camps, team }: { camps: Camp[]; team: Team }) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState<Camp>({});
  const [err, setErr] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [nc, setNc] = useState<Camp>({ channel: "introduction", status: "planned" });

  const [confirmDel, setConfirmDel] = useState<string | null>(null);
  const day = (v: unknown) => (v ? new Date(String(v)).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }) : "");
  function open(c: Camp) {
    setConfirmDel(null); setErr("");
    setEditing(c.sponsor_campaign_id);
    setDraft({ sponsor_campaign_id: c.sponsor_campaign_id, campaign_name: c.campaign_name, channel: c.channel, status: c.status, owner_id: c.owner_id ?? "",
      objective: c.objective ?? "", audience: c.audience ?? "", planned_start_at: day(c.planned_start_at), planned_end_at: day(c.planned_end_at),
      budget_inr: c.budget_inr, spend_inr: c.spend_inr });
  }
  function close() { setEditing(null); setConfirmDel(null); }
  async function remove(id: string) {
    try { await api("/api/campaigns", "DELETE", { sponsor_campaign_id: id }); close(); setErr(""); router.refresh(); } catch (e) { setErr(String((e as Error).message)); setConfirmDel(null); }
  }
  async function save() {
    try { await api("/api/campaigns", "PATCH", draft); setEditing(null); setErr(""); router.refresh(); } catch (e) { setErr(String((e as Error).message)); }
  }
  async function create() {
    try { await api("/api/campaigns", "POST", nc); setShowNew(false); setNc({ channel: "introduction", status: "planned" }); setErr(""); router.refresh(); } catch (e) { setErr(String((e as Error).message)); }
  }
  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2">
        <button className={btn} onClick={() => setShowNew((s) => !s)}>{showNew ? "Cancel" : "+ New campaign"}</button>
        {err && <span className="text-sm text-rose-600">{err}</span>}
      </div>
      {showNew && (
        <div className="grid gap-2 rounded-lg border border-dashed border-slate-300 p-3 md:grid-cols-4 dark:border-slate-700">
          <input className={input} placeholder="Campaign name" value={nc.campaign_name ?? ""} onChange={(e) => setNc({ ...nc, campaign_name: e.target.value })} />
          <select className={input} value={nc.channel} onChange={(e) => setNc({ ...nc, channel: e.target.value })}>
            {["email", "linkedin", "introduction", "web_inbound", "event", "other"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <select className={input} value={nc.owner_id ?? ""} onChange={(e) => setNc({ ...nc, owner_id: e.target.value })}>
            <option value="">Owner…</option>{team.map((t) => <option key={t.owner_id} value={t.owner_id}>{t.owner_name}</option>)}
          </select>
          <select className={input} value={nc.status} onChange={(e) => setNc({ ...nc, status: e.target.value })}>
            {["planned", "active", "paused"].map((c) => <option key={c}>{c}</option>)}
          </select>
          <input className={`${input} md:col-span-2`} placeholder="Objective" value={nc.objective ?? ""} onChange={(e) => setNc({ ...nc, objective: e.target.value })} />
          <input className={input} type="number" placeholder="Budget ₹" value={nc.budget_inr ?? ""} onChange={(e) => setNc({ ...nc, budget_inr: Number(e.target.value) })} />
          <div className="flex gap-2"><DatePicker value={nc.planned_end_at ?? ""} onChange={(v) => setNc({ ...nc, planned_end_at: v })} min="2025-01-15" max="2026-12-31" initial="2025-04-01" placeholder="End date" /><button className={btn} onClick={create}>Create</button></div>
        </div>
      )}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full">
          <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>
            {["Campaign", "Status", "Owner", "Attempts", "Brands", "Positive", "Meetings", "Qualified", "Opps", "Confirmed", "Value", "Open pipe", "Budget", "Spend", "₹/qualified", "Value/₹", "Verdict", ""].map((h, i) => <th key={h} className={`${th} ${i === 0 ? "sticky left-0 z-10 bg-slate-50 dark:bg-slate-800" : ""}`}>{h}</th>)}
          </tr></thead>
          <tbody>
            {camps.map((c) => {
              const ed = editing === c.sponsor_campaign_id;
              return (
                <Fragment key={c.sponsor_campaign_id}>
                <tr className="border-t border-slate-100 align-top dark:border-slate-800">
                  <td className={`${td} sticky left-0 z-10 border-r border-slate-100 bg-white dark:border-slate-800 dark:bg-slate-900`}><div className="font-medium">{c.campaign_name}</div><div className="text-xs text-slate-500">{c.sponsor_campaign_id} · {c.channel}{c.source === "app" ? " · new" : ""}</div></td>
                  <td className={td}>{c.status}</td>
                  <td className={td}>{c.owner_name ?? "–"}</td>
                  <td className={td}>{c.root_attempts}</td><td className={td}>{c.brands_reached}</td>
                  <td className={td}>{c.positive} <span className="text-xs text-slate-400">{pct(c.rates.positive_rate)}</span></td>
                  <td className={td}>{c.meetings}</td><td className={td}>{c.qualified}</td><td className={td}>{c.opportunities}</td>
                  <td className={td}>{c.confirmed} <span className="text-xs text-slate-400">{pct(c.rates.win_rate_of_qualified)}</span></td>
                  <td className={td}>{inr(c.confirmed_value_inr)}</td><td className={td}>{inr(c.open_pipeline_inr)}</td>
                  <td className={td}>{inr(c.budget_inr)}{c.budget_is_simulated && <SimTag />}</td>
                  <td className={td}>{inr(c.spend_inr)}<div className="text-xs text-slate-400">{pct(c.unit_economics_simulated.budget_used_pct)} used</div></td>
                  <td className={td}>{inr(c.unit_economics_simulated.cost_per_qualified_inr)}</td>
                  <td className={td}>{c.unit_economics_simulated.value_per_rupee_spent ?? "–"}</td>
                  <td className={td}><div className="w-64 whitespace-normal"><Badge className={VERDICT_STYLE[c.verdict.action]}>{c.verdict.action.replace("_", " ")}</Badge><div className="mt-1 text-xs leading-snug text-slate-500">{c.verdict.reason}</div></div></td>
                  <td className={`${td} w-32`}>
                    <div className="flex flex-col items-start gap-1">
                    <button className={btnGhost} onClick={() => (ed ? close() : open(c))}>{ed ? "Close" : "Edit"}</button>
                    {c.last_activity && <div className="text-[11px] leading-tight text-slate-400">last touch<br />{dateIST(c.last_activity)}</div>}
                    </div>
                  </td>
                </tr>
                {ed && (
                  <tr className="border-t border-indigo-200 bg-indigo-50/40 dark:border-indigo-900 dark:bg-indigo-950/20">
                    <td colSpan={18} className="p-0">
                      <div className="sticky left-0 w-[min(100vw-6rem,64rem)] space-y-3 p-4">
                        <div className="text-sm font-semibold">Edit {c.sponsor_campaign_id}</div>
                        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                          <Field label="Campaign name"><input className={`${input} w-full`} value={draft.campaign_name ?? ""} onChange={(e) => setDraft({ ...draft, campaign_name: e.target.value })} /></Field>
                          <Field label="Channel"><select className={`${input} w-full`} value={draft.channel ?? ""} onChange={(e) => setDraft({ ...draft, channel: e.target.value })}>{CHANNELS.map((x) => <option key={x}>{x}</option>)}</select></Field>
                          <Field label="Owner"><select className={`${input} w-full`} value={draft.owner_id ?? ""} onChange={(e) => setDraft({ ...draft, owner_id: e.target.value })}><option value="">Unassigned</option>{team.map((t) => <option key={t.owner_id} value={t.owner_id}>{t.owner_name}</option>)}</select></Field>
                          <Field label="Status"><select className={`${input} w-full`} value={draft.status} onChange={(e) => setDraft({ ...draft, status: e.target.value })}>{["planned", "active", "paused", "stopped", "completed"].map((x) => <option key={x}>{x}</option>)}</select></Field>
                          <Field label="Objective"><input className={`${input} w-full`} value={draft.objective ?? ""} onChange={(e) => setDraft({ ...draft, objective: e.target.value })} /></Field>
                          <Field label="Audience"><input className={`${input} w-full`} value={draft.audience ?? ""} onChange={(e) => setDraft({ ...draft, audience: e.target.value })} /></Field>
                          <Field label="Start date"><DatePicker value={draft.planned_start_at ?? ""} onChange={(v) => setDraft({ ...draft, planned_start_at: v })} min="2025-01-01" max="2026-12-31" initial="2025-03-01" placeholder="Start date" /></Field>
                          <Field label="End date"><DatePicker value={draft.planned_end_at ?? ""} onChange={(v) => setDraft({ ...draft, planned_end_at: v })} min="2025-01-01" max="2026-12-31" initial="2025-04-01" placeholder="End date" /></Field>
                          <Field label="Budget ₹"><input className={`${input} w-full`} type="number" min={0} value={draft.budget_inr ?? 0} onChange={(e) => setDraft({ ...draft, budget_inr: Number(e.target.value) })} /></Field>
                          <Field label="Spend to date ₹"><input className={`${input} w-full`} type="number" min={0} value={draft.spend_inr ?? 0} onChange={(e) => setDraft({ ...draft, spend_inr: Number(e.target.value) })} /></Field>
                        </div>
                        <p className="whitespace-normal text-xs text-slate-500">Attempts, brands, replies, meetings, qualified, opportunities, confirmed, value, open pipeline and the verdict are calculated from the underlying records, so they can&apos;t be typed in. They change when you move deals on Pipeline or update brands on Brands. Editing budget or spend removes the SIM label.</p>
                        <div className="flex flex-wrap items-center gap-2">
                          <button className={btn} onClick={save}>Save changes</button>
                          <button className={btnGhost} onClick={close}>Cancel</button>
                          <span className="flex-1" />
                          {confirmDel === c.sponsor_campaign_id ? (
                            <span className="flex items-center gap-2 text-sm">
                              <span className="text-rose-600">Delete {c.campaign_name}? This can&apos;t be undone.</span>
                              <button className="rounded-md bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-500" onClick={() => remove(c.sponsor_campaign_id)}>Yes, delete</button>
                              <button className={btnGhost} onClick={() => setConfirmDel(null)}>Keep</button>
                            </span>
                          ) : (
                            <button className="flex items-center gap-1 rounded-md border border-rose-300 px-3 py-1.5 text-sm text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:hover:bg-rose-950" onClick={() => setConfirmDel(c.sponsor_campaign_id)}><Trash2 size={14} /> Delete campaign</button>
                          )}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
