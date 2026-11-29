"use client";
import { useEffect, useState } from "react";
import { PanelLeftClose, PanelLeftOpen, Rocket } from "lucide-react";
import Nav from "./Nav";

const KEY = "growth-sidebar-collapsed";

export default function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  useEffect(() => { try { setCollapsed(localStorage.getItem(KEY) === "1"); } catch {} }, []);
  const toggle = () => setCollapsed((c) => { try { localStorage.setItem(KEY, c ? "0" : "1"); } catch {} return !c; });
  return (
    <aside className={`sticky top-0 hidden h-screen shrink-0 flex-col border-r border-slate-200 bg-white py-4 transition-[width] duration-200 md:flex dark:border-slate-800 dark:bg-slate-900 ${collapsed ? "w-16 px-2" : "w-56 px-4"}`}>
      <div className={`mb-6 flex items-center gap-2 ${collapsed ? "justify-center" : ""}`}>
        <Rocket size={20} className="shrink-0 text-indigo-600" />
        {!collapsed && (
          <div className="min-w-0">
            <div className="truncate text-sm font-bold text-indigo-600">Sponsor Growth Center</div>
            <div className="truncate text-xs text-slate-500">CampusFest 2025 · Sponsorship</div>
          </div>
        )}
      </div>
      <Nav collapsed={collapsed} />
      <button onClick={toggle} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        className={`group relative mt-auto flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-slate-500 hover:bg-slate-50 hover:text-slate-700 dark:hover:bg-slate-800 ${collapsed ? "justify-center" : ""}`}>
        {collapsed ? <PanelLeftOpen size={16} /> : <><PanelLeftClose size={16} /> Collapse</>}
        {collapsed && <Tip>Expand sidebar</Tip>}
      </button>
    </aside>
  );
}

export function Tip({ children }: { children: React.ReactNode }) {
  return (
    <span className="pointer-events-none absolute left-full top-1/2 z-50 ml-3 -translate-y-1/2 whitespace-nowrap rounded-md bg-slate-900 px-2 py-1 text-xs font-medium text-white opacity-0 shadow-lg transition-opacity group-hover:opacity-100 dark:bg-slate-700">
      {children}
    </span>
  );
}
