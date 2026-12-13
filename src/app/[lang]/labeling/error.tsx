"use client";

interface LabelingErrorProps {
  readonly error: Error & { readonly digest?: string };
  readonly reset: () => void;
}

export default function LabelingError({ error, reset }: LabelingErrorProps) {
  return (
    <main className="min-h-screen bg-slate-950 p-8 text-center text-slate-100">
      <h1 className="text-lg font-semibold">Dataset labeling failed</h1>
      <p className="mt-2 text-sm text-slate-400">{error.message}</p>
      <button type="button" onClick={reset} className="mt-4 rounded-lg bg-emerald-500 px-4 py-2 text-sm font-semibold text-slate-950">
        Try again
      </button>
    </main>
  );
}
