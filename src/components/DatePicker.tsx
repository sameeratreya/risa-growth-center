"use client";
import { useEffect, useRef, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;
const pretty = (v: string) => { const [y, m, d] = v.split("-").map(Number); return `${d} ${MONTHS[m - 1].slice(0, 3)} ${y}`; };

/** Calendar popover. value/min/max are YYYY-MM-DD; "" means no date. */
export default function DatePicker({ value, onChange, min, max, placeholder = "Pick a date", marks = {}, initial }: {
  value: string; onChange: (v: string) => void; min?: string; max?: string; placeholder?: string; marks?: Record<string, string>; initial?: string;
}) {
  const [open, setOpen] = useState(false);
  const start = value || initial || max || iso(new Date().getFullYear(), new Date().getMonth(), 1);
  const [view, setView] = useState({ y: +start.slice(0, 4), m: +start.slice(5, 7) - 1 });
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { if (open) { const s = value || initial || max || start; setView({ y: +s.slice(0, 4), m: +s.slice(5, 7) - 1 }); } }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("mousedown", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("mousedown", close); document.removeEventListener("keydown", esc); };
  }, [open]);

  const first = new Date(view.y, view.m, 1).getDay(); // 0 = Sunday
  const offset = (first + 6) % 7; // Monday-first grid
  const days = new Date(view.y, view.m + 1, 0).getDate();
  const cells: (number | null)[] = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  const shift = (d: number) => setView(({ y, m }) => { const t = new Date(y, m + d, 1); return { y: t.getFullYear(), m: t.getMonth() }; });
  const prevOk = !min || min.slice(0, 7) < iso(view.y, view.m, 1).slice(0, 7);
  const nextOk = !max || max.slice(0, 7) > iso(view.y, view.m, 1).slice(0, 7);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-md border border-slate-300 bg-white px-2 py-1 text-sm hover:border-indigo-400 dark:border-slate-700 dark:bg-slate-950">
        <CalendarDays size={15} className="text-indigo-600" />
        <span className={value ? "" : "text-slate-500"}>{value ? pretty(value) : placeholder}</span>
      </button>
      {open && (
        <div className="absolute left-0 top-full z-50 mt-1 w-72 rounded-xl border border-slate-200 bg-white p-3 shadow-xl dark:border-slate-700 dark:bg-slate-900">
          <div className="mb-2 flex items-center justify-between">
            <button type="button" disabled={!prevOk} onClick={() => shift(-1)} aria-label="Previous month" className="rounded p-1 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"><ChevronLeft size={16} /></button>
            <div className="text-sm font-semibold">{MONTHS[view.m]} {view.y}</div>
            <button type="button" disabled={!nextOk} onClick={() => shift(1)} aria-label="Next month" className="rounded p-1 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-800"><ChevronRight size={16} /></button>
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-[11px] text-slate-400">
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <div key={d} className="py-1">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-0.5 text-center text-sm">
            {cells.map((d, i) => {
              if (!d) return <div key={i} />;
              const v = iso(view.y, view.m, d);
              const disabled = (min && v < min) || (max && v > max);
              const sel = v === value;
              return (
                <button type="button" key={i} disabled={!!disabled} title={marks[v]}
                  onClick={() => { onChange(v); setOpen(false); }}
                  className={`relative rounded-md py-1 ${sel ? "bg-indigo-600 font-semibold text-white" : disabled ? "text-slate-300 dark:text-slate-700" : "hover:bg-indigo-50 dark:hover:bg-slate-800"}`}>
                  {d}
                  {marks[v] && !sel && <span className="absolute bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-amber-500" />}
                </button>
              );
            })}
          </div>
          <div className="mt-2 flex items-center justify-between border-t border-slate-100 pt-2 text-xs dark:border-slate-800">
            <span className="text-slate-400">{min && max ? `${pretty(min)} – ${pretty(max)}` : ""}</span>
            {value && <button type="button" onClick={() => { onChange(""); setOpen(false); }} className="flex items-center gap-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"><X size={12} /> Clear</button>}
          </div>
        </div>
      )}
    </div>
  );
}
