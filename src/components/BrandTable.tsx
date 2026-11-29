"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
import { dateIST } from "@/lib/format";
import { th, td, input, Badge } from "./ui";

type B = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const QUAL = ["unreviewed", "engaged", "qualified", "unqualified", "dormant"];
const QSTYLE: Record<string, string> = {
  qualified: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300", engaged: "bg-sky-100 text-sky-800 dark:bg-sky-900/40 dark:text-sky-300",
  dormant: "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400", unqualified: "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300", unreviewed: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
};

export default function BrandTable({ brands, readOnly }: { brands: B[]; readOnly: boolean }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [industry, setIndustry] = useState("");
  const [msg, setMsg] = useState("");
  const industries = [...new Set(brands.map((b) => b.industry))].sort();
  const rows = useMemo(() => brands.filter((b) => (!q || b.brand_name.toLowerCase().includes(q.toLowerCase())) && (!status || b.qualification_status === status) && (!industry || b.industry === industry)), [brands, q, status, industry]);
  async function change(b: B, s: string) {
    try { await api("/api/brands", "PATCH", { brand_id: b.brand_id, qualification_status: s }); setMsg(`${b.brand_name} → ${s}`); router.refresh(); } catch (e) { setMsg((e as Error).message); }
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-sm">
        <input className={input} placeholder="Search brand" value={q} onChange={(e) => setQ(e.target.value)} />
        <select className={input} value={status} onChange={(e) => setStatus(e.target.value)}><option value="">All statuses</option>{QUAL.map((s) => <option key={s}>{s}</option>)}</select>
        <select className={input} value={industry} onChange={(e) => setIndustry(e.target.value)}><option value="">All industries</option>{industries.map((s) => <option key={s}>{s}</option>)}</select>
        <span className="text-slate-500">{rows.length} brands</span>{msg && <span className="text-emerald-600">{msg}</span>}
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full">
          <thead className="bg-slate-50 dark:bg-slate-800/50"><tr>{["Brand", "Industry", "Owner", "Qualification", "Reason", "Source campaign", "Attempts", "Positive reply", "Contacts", "Last touch"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
          <tbody>
            {rows.map((b) => (
              <tr key={b.brand_id} className="border-t border-slate-100 dark:border-slate-800">
                <td className={td}><div className="font-medium">{b.brand_name}</div><div className="text-xs text-slate-500">{b.brand_id}</div></td>
                <td className={td}>{b.industry}</td><td className={td}>{b.owner_name}</td>
                <td className={td}>{readOnly ? <Badge className={QSTYLE[b.qualification_status] ?? ""}>{b.qualification_status ?? "–"}</Badge> :
                  <select className={`${input} text-xs`} value={b.qualification_status ?? ""} onChange={(e) => change(b, e.target.value)}>{QUAL.map((s) => <option key={s}>{s}</option>)}</select>}</td>
                <td className={`${td} text-xs text-slate-500`} title={b.reason ?? undefined}><div className="w-64 truncate">{b.reason}</div></td>
                <td className={td}>{b.campaign_name}</td><td className={td}>{b.attempts}</td><td className={td}>{b.positive_reply ? "Yes" : "–"}</td>
                <td className={td}>{b.contacts}</td><td className={td}>{dateIST(b.last_touch)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
