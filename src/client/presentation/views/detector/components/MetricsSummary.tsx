"use client";

import type { TranslationDictionary } from "@/core/translator";
import { formatMs, formatPercent } from "@/core/utils/formatters";
import type { LiveMetricsState } from "../hooks/useDetector";

interface MetricsSummaryProps {
  readonly t: TranslationDictionary["detector"];
  readonly metrics: LiveMetricsState;
}

export function MetricsSummary({ t, metrics }: MetricsSummaryProps) {
  return (
    <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="text-[11px] text-slate-400">{t.metricCurrentCount}</div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-2xl font-bold text-sky-400">
            {metrics.currentCount}
          </span>
          <span className="text-[11px] text-slate-400">
            {t.metricSmoothed}: {metrics.smoothedCount.toFixed(1)}
          </span>
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="text-[11px] text-slate-400">{t.metricRoiCount}</div>
        <div className="mt-1 text-2xl font-bold text-emerald-400">
          {metrics.roiCount !== null ? metrics.roiCount : "—"}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="text-[11px] text-slate-400">{t.metricPeakCount}</div>
        <div className="mt-1 text-2xl font-bold text-amber-400">
          {metrics.peakCount}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="text-[11px] text-slate-400">{t.metricUniqueTracks}</div>
        <div className="mt-1 text-2xl font-bold text-violet-400">
          {metrics.uniqueTrackCount}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="text-[11px] text-slate-400">{t.metricAvgConfidence}</div>
        <div className="mt-1 text-2xl font-bold text-slate-100">
          {metrics.currentCount > 0 ? formatPercent(metrics.avgConfidence) : "—"}
        </div>
      </div>

      <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-3">
        <div className="text-[11px] text-slate-400">{t.metricLatency}</div>
        <div className="mt-1 flex items-baseline gap-2">
          <span className="text-xl font-bold text-slate-100">
            {metrics.lastInferenceMs > 0 ? formatMs(metrics.lastInferenceMs) : "—"}
          </span>
          {metrics.effectiveFps > 0 ? (
            <span className="text-[11px] text-emerald-400">
              {metrics.effectiveFps.toFixed(1)} FPS
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}
