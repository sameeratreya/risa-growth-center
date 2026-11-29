"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { inr, STAGE_LABEL, dateIST } from "@/lib/format";
import { th, td, input, btn } from "./ui";

type Opp = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const STAGES = ["prospecting", "contacted", "proposal_sent", "negotiating", "partner_confirmed", "lost", "withdrawn"];
const OPEN = STAGES.slice(0, 4);

export default function PipelineBoard({ opps, stallDays, readOnly }: { opps: Opp[]; stallDays: number; readOnly: boolean }) {
  const router = useRouter();
  const [stage, setStage] = useState("");
  const [camp, setCamp] = useState("");
  const [owner, setOwner] = useState("");
  const [onlyStalled, setOnlyStalled] = useState(false);
  const [pending, setPending] = useState<Record<string, { stage: string; value: number }>>({});
  const [msg, setMsg] = useState("");
  const camps = [...new Set(opps.map((o) => o.campaign_name))].sort();
  const owners = [...new Set(opps.map((o) => o.owner_name))].sort();
  const rows = useMemo(() => opps.filter((o) => (!stage || o.stage === stage) && (!camp || o.campaign_name === camp) && (!owner || o.owner_name === owner) && (!onlyStalled || (OPEN.includes(o.stage) && o.days_in_stage >= stallDays))), [opps, stage, camp, owner, onlyStalled, stallDays]);
  async function save(o: Opp) {
    const p = pending[o.opportunity_id];
    try {
      await api("/api/opportunities", "PATCH", { opportunity_id: o.opportunity_id, stage: p.stage, proposed_value_inr: p.value, confirmed_value_inr: p.stage === "partner_confirmed" ? p.value : 0 });
      setPending((s) => { const n = { ...s }; delete n[o.opportunity_id]; return n; });
      setMsg(`Saved ${o.opportunity_name}: now ${STAGE_LABEL[p.stage]}. Analytics updated.`); router.refresh();
    } catch (e) { setMsg((e as Error).message); }
  }
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2 md:grid-cols-7">
        {STAGES.map((s) => {
          const list = opps.filter((o) => o.stage === s);
          return (
            <button key={s} onClick={() => setStage(stage === s ? "" : s)} className={`rounded-lg border p-2 text-left ${stage === s ? "border-indigo-500 ring-1 ring-indigo-500" : "border-slate-200 dark:border-slate-800"} bg-white dark:bg-slate-900`}>
              <div className="text-xs text-slate-500">{STAGE_LABEL[s]}</div>
              <div className="text-lg font-semibold">{list.length}</div>
              <div className="text-xs text-slate-500">{inr(list.reduce((a, o) => a + (s === "partner_confirmed" ? o.confirmed_value_inr : o.proposed_value_inr), 0))}</div>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select className={input} value={camp} onChange={(e) => setCamp(e.target.value)}><option value="">All campaigns</option>{camps.map((c) => <option key={c}>{c}</option>)}</select>
        <select className={input} value={owner} onChange={(e) => setOwner(e.target.value)}><option value="">All owners</option>{owners.map((c) => <option key={c}>{c}</option>)}</select>
        <label className="flex items-center gap-1"><input type="checkbox" checked={onlyStalled} onChange={(e) => setOnlyStalled(e.target.checked)} /> Stalled ≥ {stallDays} days</label>
        <span className="text-slate-500">{rows.length} shown</span>
        {msg && <span className="text-emerald-600">{msg}</span>}
      </div>
      {readOnly && <p className="text-xs text-amber-600">Viewing a past snapshot: editing is turned off. Switch to Latest to change stages.</p>}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full">
          <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>{["Opportunity", "Campaign", "Owner", "Type", "Stage", "Value", "In stage", "Since", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((o) => {
              const p = pending[o.opportunity_id];
              const stalled = OPEN.includes(o.stage) && o.days_in_stage >= stallDays;
              return (
                <tr key={o.opportunity_id} className="border-t border-slate-100 dark:border-slate-800">
                  <td className={td}><div className="font-medium">{o.brand_name}</div><div className="text-xs text-slate-500">{o.opportunity_id} · {o.industry}</div></td>
                  <td className={td}>{o.campaign_name}</td><td className={td}>{o.owner_name}</td><td className={td}>{o.support_type}</td>
                  <td className={td}>
                    {readOnly ? STAGE_LABEL[o.stage] : (
                      <select className={input} value={p?.stage ?? o.stage} onChange={(e) => setPending({ ...pending, [o.opportunity_id]: { stage: e.target.value, value: p?.value ?? o.proposed_value_inr } })}>
                        {STAGES.map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
                      </select>)}
                  </td>
                  <td className={td}>{readOnly ? inr(o.proposed_value_inr) : <input type="number" className={`${input} w-28`} value={p?.value ?? o.proposed_value_inr} onChange={(e) => setPending({ ...pending, [o.opportunity_id]: { stage: p?.stage ?? o.stage, value: Number(e.target.value) } })} />}</td>
                  <td className={`${td} ${stalled ? "font-semibold text-rose-600" : ""}`}>{o.days_in_stage}d</td>
                  <td className={td}>{dateIST(o.stage_since)}</td>
                  <td className={td}>{p && <button className={btn} onClick={() => save(o)}>Save</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
