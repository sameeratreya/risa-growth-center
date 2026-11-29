"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";
export default function ResetButton() {
  const [state, setState] = useState<"idle" | "confirm" | "busy" | "done">("idle");
  const router = useRouter();
  if (state === "confirm")
    return <span className="flex gap-2"><button className="rounded-md bg-rose-600 px-3 py-1.5 text-sm text-white" onClick={async () => { setState("busy"); await api("/api/reset", "POST"); setState("done"); router.refresh(); }}>Yes, discard all edits</button><button className="text-sm" onClick={() => setState("idle")}>Cancel</button></span>;
  return <button className="rounded-md border border-rose-300 px-3 py-1.5 text-sm text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950" disabled={state === "busy"} onClick={() => setState("confirm")}>{state === "busy" ? "Resetting…" : state === "done" ? "Reset done ✓" : "Reset to original dataset"}</button>;
}
