export function inr(v: number | null | undefined): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "–";
  const x = Number(v);
  if (Math.abs(x) >= 1e7) return `₹${(x / 1e7).toFixed(2)}Cr`;
  if (Math.abs(x) >= 1e5) return `₹${(x / 1e5).toFixed(2).replace(/\.?0+$/, "")}L`;
  if (Math.abs(x) >= 1e3) return `₹${(x / 1e3).toFixed(1).replace(/\.0$/, "")}k`;
  return `₹${x}`;
}
export function pct(v: number | null | undefined, digits = 0): string {
  if (v === null || v === undefined || Number.isNaN(v)) return "–";
  return `${(Number(v) * 100).toFixed(digits)}%`;
}
export function dateIST(v: string | Date | null | undefined): string {
  if (!v) return "–";
  return new Date(v).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
}
export const STAGE_LABEL: Record<string, string> = {
  prospecting: "Prospecting", contacted: "Contacted", proposal_sent: "Proposal sent", negotiating: "Negotiating",
  partner_confirmed: "Confirmed", lost: "Lost", withdrawn: "Withdrawn",
};
export const VERDICT_STYLE: Record<string, string> = {
  scale: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  change: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  stop: "bg-rose-100 text-rose-800 dark:bg-rose-900/40 dark:text-rose-300",
  watch: "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  insufficient_data: "bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400",
};
