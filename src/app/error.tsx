"use client";
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto max-w-xl rounded-xl border border-rose-200 bg-white p-6 text-sm dark:border-rose-900 dark:bg-slate-900">
      <h2 className="text-base font-semibold text-rose-700">Something went wrong loading this page</h2>
      <p className="mt-2 text-slate-600 dark:text-slate-300">{error.message || "Server error"}{error.digest ? ` (ref ${error.digest})` : ""}</p>
      <p className="mt-2 text-slate-500">Check <a className="text-indigo-600 underline" href="/api/health">/api/health</a> for database and API key status.</p>
      <button onClick={reset} className="mt-4 rounded-md bg-indigo-600 px-3 py-1.5 text-white">Try again</button>
    </div>
  );
}
