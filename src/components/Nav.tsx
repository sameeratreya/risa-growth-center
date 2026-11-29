"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Tip } from "./Sidebar";
import { LayoutDashboard, Megaphone, GitBranch, Building2, ListChecks, Settings, Bot } from "lucide-react";

const LINKS = [
  { href: "/", label: "Overview", icon: LayoutDashboard, hint: "Funnel, targets and what needs attention" },
  { href: "/campaigns", label: "Campaigns", icon: Megaphone, hint: "Campaign KPIs, verdicts and budgets" },
  { href: "/pipeline", label: "Pipeline", icon: GitBranch, hint: "Deals by stage; update stages" },
  { href: "/brands", label: "Brands", icon: Building2, hint: "Brand list and qualification" },
  { href: "/tasks", label: "Tasks", icon: ListChecks, hint: "Action items, owners and deadlines" },
  { href: "/copilot", label: "AI Analyst", icon: Bot, hint: "Ask questions about the data" },
  { href: "/settings", label: "Data & rules", icon: Settings, hint: "Data quality, metric rules, audit log" },
];

export default function Nav({ mobile = false, collapsed = false }: { mobile?: boolean; collapsed?: boolean }) {
  const path = usePathname();
  const sp = useSearchParams();
  const asOf = sp.get("asOf");
  const q = asOf ? `?asOf=${asOf}` : "";
  if (mobile)
    return (
      <select className="rounded-md border px-2 py-1 text-sm dark:bg-slate-900" value={path} onChange={(e) => (window.location.href = e.target.value + q)}>
        {LINKS.map((l) => <option key={l.href} value={l.href}>{l.label}</option>)}
      </select>
    );
  return (
    <nav className="flex flex-col gap-1">
      {LINKS.map(({ href, label, icon: Icon, hint }) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href + q} aria-label={label} title={collapsed ? undefined : hint}
            className={`group relative flex items-center gap-2 rounded-md px-2 py-1.5 text-sm ${collapsed ? "justify-center py-2" : ""} ${active ? "bg-indigo-50 font-medium text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300" : "text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800"}`}>
            <Icon size={collapsed ? 18 : 16} className="shrink-0" />
            {!collapsed && <span className="truncate">{label}</span>}
            {collapsed && <Tip><span className="block">{label}</span><span className="block font-normal text-slate-300">{hint}</span></Tip>}
          </Link>
        );
      })}
    </nav>
  );
}
