import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Nav from "@/components/Nav";
import AsOfPicker from "@/components/AsOfPicker";
import Copilot from "@/components/Copilot";

export const metadata: Metadata = {
  title: "Sponsor Growth Center · CampusFest 2025",
  description: "Sponsorship growth analytics, campaign management and AI copilot",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">
        <div className="flex min-h-screen">
          <aside className="hidden w-56 shrink-0 border-r border-slate-200 bg-white p-4 md:block dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-6">
              <div className="text-sm font-bold text-indigo-600">Sponsor Growth Center</div>
              <div className="text-xs text-slate-500">CampusFest 2025 · Sponsorship</div>
            </div>
            <Suspense><Nav /></Suspense>
          </aside>
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/90 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
              <div className="md:hidden"><Suspense><Nav mobile /></Suspense></div>
              <Suspense><AsOfPicker /></Suspense>
            </header>
            <main className="flex-1 p-4 md:p-6">{children}</main>
          </div>
        </div>
        <Suspense><Copilot /></Suspense>
      </body>
    </html>
  );
}
