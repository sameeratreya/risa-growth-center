"use client";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { Bot, X } from "lucide-react";
import ChatPanel from "./ChatPanel";

export default function Copilot() {
  const [open, setOpen] = useState(false);
  const path = usePathname();
  if (path.startsWith("/copilot")) return null;
  return (
    <>
      {open && (
        <div className="fixed inset-x-2 bottom-20 top-16 z-40 flex flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl sm:inset-x-auto sm:right-4 sm:w-[440px] dark:border-slate-800 dark:bg-slate-900">
          <ChatPanel compact />
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-full bg-indigo-600 px-4 py-3 text-sm font-medium text-white shadow-lg hover:bg-indigo-500">
        {open ? <X size={16} /> : <Bot size={16} />} {open ? "Close" : "Ask the AI analyst"}
      </button>
    </>
  );
}
