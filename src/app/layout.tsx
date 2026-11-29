import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import Nav from "@/components/Nav";
import Sidebar from "@/components/Sidebar";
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
          <Suspense><Sidebar /></Suspense>
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white/90 px-4 py-2 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
              <div className="md:hidden"><Suspense><Nav mobile /></Suspense></div>
              <Suspense><AsOfPicker /></Suspense>
            </header>
            <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
          </div>
        </div>
        <Suspense><Copilot /></Suspense>
      </body>
    </html>
  );
}
