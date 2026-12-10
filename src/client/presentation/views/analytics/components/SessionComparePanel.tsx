"use client";

import { GitCompare } from "lucide-react";
import type { TranslationDictionary } from "@/core/translator";
import {
  formatFixed,
  formatMs,
  formatPercent,
  formatSignedNumber,
} from "@/core/utils/formatters";
import type {
  AnalysisSessionDetailEntity,
  AnalysisSessionSummaryEntity,
} from "@/client/domain/session/entity/session_entity";
import { CrowdTimelineSvgChart } from "@/client/presentation/components/CrowdTimelineSvgChart";
import { ANALYTICS_SEMANTIC_IDS } from "../constants/SemanticIdConstant";

interface SessionComparePanelProps {
  readonly t: TranslationDictionary["analytics"];
  readonly sessions: ReadonlyArray<AnalysisSessionSummaryEntity>;
  readonly compareIdA: string;
  readonly compareIdB: string;
  readonly detailA: AnalysisSessionDetailEntity | null;
  readonly detailB: AnalysisSessionDetailEntity | null;
  readonly onChangeCompareA: (id: string) => void;
  readonly onChangeCompareB: (id: string) => void;
}

export function SessionComparePanel({
  t,
  sessions,
  compareIdA,
  compareIdB,
  detailA,
  detailB,
  onChangeCompareA,
  onChangeCompareB,
}: SessionComparePanelProps) {
  return (
    <section className="space-y-4 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <GitCompare className="h-4 w-4 text-amber-400" />
          {t.compareTitle}
        </h2>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select
            id={ANALYTICS_SEMANTIC_IDS.compareSelectA}
            value={compareIdA}
            onChange={(e) => onChangeCompareA(e.target.value)}
            className="rounded-lg border border-sky-500/40 bg-slate-950 px-3 py-1.5 text-slate-100"
          >
            <option value="">{t.compareSelectA}</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.modelId})
              </option>
            ))}
          </select>

          <select
            id={ANALYTICS_SEMANTIC_IDS.compareSelectB}
            value={compareIdB}
            onChange={(e) => onChangeCompareB(e.target.value)}
            className="rounded-lg border border-amber-500/40 bg-slate-950 px-3 py-1.5 text-slate-100"
          >
            <option value="">{t.compareSelectB}</option>
            {sessions.map((s) => (
              <option key={s.id} value={s.id}>
                {s.title} ({s.modelId})
              </option>
            ))}
          </select>
        </div>
      </div>

      {!detailA || !detailB ? (
        <p className="rounded-lg border border-dashed border-slate-800 p-4 text-xs text-slate-500">
          {t.comparePlaceholder}
        </p>
      ) : (
        <div className="space-y-4">
          <CrowdTimelineSvgChart
            points={detailA.samples.map((s) => ({
              timestampSec: s.videoTimestampSec,
              totalCount: s.totalCount,
              roiCount: null,
            }))}
            primaryLabel={`A: ${detailA.title} (${detailA.modelId})`}
            secondarySeries={{
              label: `B: ${detailB.title} (${detailB.modelId})`,
              points: detailB.samples.map((s) => ({
                timestampSec: s.videoTimestampSec,
                count: s.totalCount,
              })),
            }}
          />

          <div className="overflow-x-auto rounded-lg border border-slate-800">
            <table className="min-w-full divide-y divide-slate-800 text-left text-xs">
              <thead className="bg-slate-950 text-[11px] uppercase text-slate-400">
                <tr>
                  <th className="px-4 py-2.5">Metric</th>
                  <th className="px-4 py-2.5 text-sky-300">A: {detailA.title}</th>
                  <th className="px-4 py-2.5 text-amber-300">B: {detailB.title}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80 font-mono">
                <tr>
                  <td className="px-4 py-2 font-sans text-slate-400">Model & Config</td>
                  <td className="px-4 py-2 text-slate-200">
                    {detailA.modelId} (conf {detailA.confThreshold}, imgsz {detailA.imgsz})
                  </td>
                  <td className="px-4 py-2 text-slate-200">
                    {detailB.modelId} (conf {detailB.confThreshold}, imgsz {detailB.imgsz})
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans text-slate-400">{t.kpiPeakCount} / {t.kpiAvgCount}</td>
                  <td className="px-4 py-2 text-slate-100">
                    {detailA.peakCount} / {formatFixed(detailA.avgCount, 2)}
                  </td>
                  <td className="px-4 py-2 text-slate-100">
                    {detailB.peakCount} / {formatFixed(detailB.avgCount, 2)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans text-slate-400">{t.kpiUniqueTracks}</td>
                  <td className="px-4 py-2 text-violet-300">{detailA.uniqueTrackCount}</td>
                  <td className="px-4 py-2 text-violet-300">{detailB.uniqueTrackCount}</td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans text-slate-400">{t.kpiAvgConfidence} / {t.kpiLowConfRate}</td>
                  <td className="px-4 py-2 text-slate-200">
                    {formatPercent(detailA.avgConfidence)} / {formatPercent(detailA.lowConfidenceRate)}
                  </td>
                  <td className="px-4 py-2 text-slate-200">
                    {formatPercent(detailB.avgConfidence)} / {formatPercent(detailB.lowConfidenceRate)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans text-slate-400">{t.kpiCountMae} / {t.kpiCountBias}</td>
                  <td className="px-4 py-2 text-emerald-300">
                    {formatFixed(detailA.countMae, 2)} / {formatSignedNumber(detailA.countBias, 2)}
                  </td>
                  <td className="px-4 py-2 text-emerald-300">
                    {formatFixed(detailB.countMae, 2)} / {formatSignedNumber(detailB.countBias, 2)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans text-slate-400">{t.kpiPrecision} / {t.kpiRecall} / {t.kpiF1}</td>
                  <td className="px-4 py-2 text-sky-300">
                    {formatPercent(detailA.estimatedPrecision)} / {formatPercent(detailA.estimatedRecall)} / {formatPercent(detailA.estimatedF1)}
                  </td>
                  <td className="px-4 py-2 text-sky-300">
                    {formatPercent(detailB.estimatedPrecision)} / {formatPercent(detailB.estimatedRecall)} / {formatPercent(detailB.estimatedF1)}
                  </td>
                </tr>
                <tr>
                  <td className="px-4 py-2 font-sans text-slate-400">{t.kpiLatencyAvgP95}</td>
                  <td className="px-4 py-2 text-slate-200">
                    {formatMs(detailA.avgInferenceMs)} / {formatMs(detailA.p95InferenceMs)}
                  </td>
                  <td className="px-4 py-2 text-slate-200">
                    {formatMs(detailB.avgInferenceMs)} / {formatMs(detailB.p95InferenceMs)}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
