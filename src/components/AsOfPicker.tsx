"use client";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import DatePicker from "./DatePicker";

const MARKS = { "2025-03-15": "Revised plan takes effect", "2025-04-12": "Fest day 1", "2025-04-13": "Fest day 2" };

const PRESETS = [
  { label: "Latest", value: "" },
  { label: "15 Feb", value: "2025-02-15" },
  { label: "15 Mar (re-plan)", value: "2025-03-15" },
  { label: "1 Apr", value: "2025-04-01" },
  { label: "Eve of fest (11 Apr)", value: "2025-04-11" },
];

export default function AsOfPicker() {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const asOf = sp.get("asOf") ?? "";
  const go = (v: string) => router.push(v ? `${path}?asOf=${v}` : path);
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-slate-500">Data as of</span>
      <DatePicker value={asOf} onChange={go} min="2025-01-15" max="2025-04-20" placeholder="Latest" marks={MARKS} />
      <div className="flex flex-wrap gap-1">
        {PRESETS.map((p) => (
          <button key={p.label} onClick={() => go(p.value)}
            className={`rounded-full px-2 py-0.5 text-xs ${asOf === p.value ? "bg-indigo-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"}`}>
            {p.label}
          </button>
        ))}
      </div>
      <span className="text-xs text-slate-400">{asOf ? "End of day IST; later records are hidden." : "All records, including in-app edits."}</span>
    </div>
  );
}
