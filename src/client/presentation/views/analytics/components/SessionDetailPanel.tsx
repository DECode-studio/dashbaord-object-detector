"use client";

import { Download, Trash2 } from "lucide-react";
import { API_ROUTES } from "@/core/constants/api-routes";
import type { TranslationDictionary } from "@/core/translator";
import {
  formatFixed,
  formatMs,
  formatPercent,
  formatSignedNumber,
  formatTimestamp,
} from "@/core/utils/formatters";
import type { AnalysisSessionDetailEntity } from "@/client/domain/session/entity/session_entity";
import { CrowdTimelineSvgChart } from "@/client/presentation/components/CrowdTimelineSvgChart";
import { ANALYTICS_TEXT_CONSTANTS } from "../constants/TextConstant";

interface SessionDetailPanelProps {
  readonly t: TranslationDictionary["analytics"];
  readonly detectorT: TranslationDictionary["detector"];
  readonly detail: AnalysisSessionDetailEntity;
  readonly onDelete: (id: string) => Promise<void>;
}

export function SessionDetailPanel({
  t,
  detectorT,
  detail,
  onDelete,
}: SessionDetailPanelProps) {
  const biasLabel =
    detail.countBias === null
      ? null
      : detail.countBias > ANALYTICS_TEXT_CONSTANTS.biasNeutralThreshold
        ? t.biasOverCount
        : detail.countBias < -ANALYTICS_TEXT_CONSTANTS.biasNeutralThreshold
          ? t.biasUnderCount
          : t.biasBalanced;

  const handleDelete = async (): Promise<void> => {
    if (window.confirm(t.confirmDelete)) {
      await onDelete(detail.id);
    }
  };

  return (
    <section className="space-y-5 rounded-xl border border-slate-800 bg-slate-900/70 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-base font-semibold text-slate-100">
            {detail.title}
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            {detail.modelName} • {detail.videoName} ({detail.videoWidth}×
            {detail.videoHeight}) • conf {detail.confThreshold} • iou{" "}
            {detail.iouThreshold} • imgsz {detail.imgsz}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={API_ROUTES.sessionExport(detail.id, "csv")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600/20 px-3 py-1.5 text-xs font-medium text-emerald-300 ring-1 ring-emerald-500/40 hover:bg-emerald-600/30"
          >
            <Download className="h-3.5 w-3.5" />
            {t.exportCsv}
          </a>
          <a
            href={API_ROUTES.sessionExport(detail.id, "json")}
            className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600/20 px-3 py-1.5 text-xs font-medium text-sky-300 ring-1 ring-sky-500/40 hover:bg-sky-600/30"
          >
            <Download className="h-3.5 w-3.5" />
            {t.exportJson}
          </a>
          <button
            type="button"
            onClick={() => void handleDelete()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-rose-950/60 px-3 py-1.5 text-xs font-medium text-rose-300 ring-1 ring-rose-500/40 hover:bg-rose-900/60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t.deleteSession}
          </button>
        </div>
      </div>

      {/* Crowd Counting KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-8">
        <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
          <div className="text-[11px] text-slate-400">{t.kpiSampledFrames}</div>
          <div className="mt-1 font-mono text-lg font-bold text-slate-100">
            {detail.sampledFrames}
          </div>
        </div>
        <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
          <div className="text-[11px] text-slate-400">{t.kpiPeakCount}</div>
          <div className="mt-1 font-mono text-lg font-bold text-amber-400">
            {detail.peakCount}
            <span className="ml-1 text-[10px] font-normal text-slate-400">
              @{formatTimestamp(detail.peakCountTimestampSec)}
            </span>
          </div>
        </div>
        <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
          <div className="text-[11px] text-slate-400">{t.kpiAvgCount}</div>
          <div className="mt-1 font-mono text-lg font-bold text-sky-400">
            {formatFixed(detail.avgCount, 2)}
          </div>
        </div>
        <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
          <div className="text-[11px] text-slate-400">{t.kpiRoiPeakAvg}</div>
          <div className="mt-1 font-mono text-lg font-bold text-emerald-400">
            {detail.peakRoiCount !== null
              ? `${detail.peakRoiCount} / ${formatFixed(detail.avgRoiCount, 1)}`
              : "—"}
          </div>
        </div>
        <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
          <div className="text-[11px] text-slate-400">{t.kpiUniqueTracks}</div>
          <div className="mt-1 font-mono text-lg font-bold text-violet-400">
            {detail.uniqueTrackCount}
          </div>
        </div>
        <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
          <div className="text-[11px] text-slate-400">{t.kpiAvgConfidence}</div>
          <div className="mt-1 font-mono text-lg font-bold text-slate-100">
            {formatPercent(detail.avgConfidence)}
          </div>
        </div>
        <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
          <div className="text-[11px] text-slate-400">{t.kpiLowConfRate}</div>
          <div className="mt-1 font-mono text-lg font-bold text-amber-300">
            {formatPercent(detail.lowConfidenceRate)}
          </div>
        </div>
        <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
          <div className="text-[11px] text-slate-400">{t.kpiLatencyAvgP95}</div>
          <div className="mt-1 font-mono text-sm font-bold text-slate-100">
            {formatMs(detail.avgInferenceMs)} / {formatMs(detail.p95InferenceMs)}
          </div>
        </div>
      </div>

      {/* Stored Timeline */}
      <div>
        <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-300">
          {t.timelineTitle}
        </h3>
        <CrowdTimelineSvgChart
          points={detail.samples.map((s) => ({
            timestampSec: s.videoTimestampSec,
            totalCount: s.totalCount,
            roiCount: s.roiCount,
          }))}
          primaryLabel={detectorT.timelineTotal}
          roiLabel={detectorT.timelineRoi}
        />
      </div>

      {/* Accuracy Spot-Check Evaluation */}
      <div className="space-y-3 border-t border-slate-800 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-300">
            {t.accuracySectionTitle} ({detail.auditedFramesCount})
          </h3>
          {biasLabel ? (
            <span className="rounded-full bg-slate-800 px-2.5 py-0.5 text-[11px] text-slate-300">
              {biasLabel}
            </span>
          ) : null}
        </div>

        {detail.auditedFramesCount === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-800 p-4 text-xs text-slate-500">
            {t.accuracyNoAudits}
          </p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
                <div className="text-[11px] text-slate-400">{t.kpiCountMae}</div>
                <div className="mt-1 font-mono text-lg font-bold text-emerald-400">
                  {formatFixed(detail.countMae, 2)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
                <div className="text-[11px] text-slate-400">{t.kpiCountBias}</div>
                <div className="mt-1 font-mono text-lg font-bold text-amber-300">
                  {formatSignedNumber(detail.countBias, 2)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
                <div className="text-[11px] text-slate-400">{t.kpiPrecision}</div>
                <div className="mt-1 font-mono text-lg font-bold text-sky-400">
                  {formatPercent(detail.estimatedPrecision)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
                <div className="text-[11px] text-slate-400">{t.kpiRecall}</div>
                <div className="mt-1 font-mono text-lg font-bold text-sky-400">
                  {formatPercent(detail.estimatedRecall)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/70 p-3 ring-1 ring-slate-800">
                <div className="text-[11px] text-slate-400">{t.kpiF1}</div>
                <div className="mt-1 font-mono text-lg font-bold text-emerald-300">
                  {formatPercent(detail.estimatedF1)}
                </div>
              </div>
            </div>

            {/* Audit Snapshots Gallery */}
            <div>
              <h4 className="mb-2 text-xs font-medium text-slate-400">
                {t.auditGalleryTitle}
              </h4>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
                {detail.audits.map((audit) => (
                  <div
                    key={audit.id}
                    className="overflow-hidden rounded-xl border border-slate-800 bg-slate-950/70"
                  >
                    {audit.snapshotUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={audit.snapshotUrl}
                        alt={`Audit frame ${audit.frameIndex}`}
                        className="h-40 w-full bg-black object-contain"
                      />
                    ) : null}
                    <div className="space-y-1.5 p-3 text-xs">
                      <div className="flex items-center justify-between font-mono">
                        <span className="text-slate-300">
                          {formatTimestamp(audit.videoTimestampSec)} (#{audit.frameIndex})
                        </span>
                        <span className="text-sky-300">
                          Pred {audit.predictedCount} / Act {audit.actualCount}
                        </span>
                      </div>
                      <div className="flex gap-2 font-mono text-[11px]">
                        <span className="text-emerald-400">TP {audit.truePositives}</span>
                        <span className="text-rose-400">FP {audit.falsePositives}</span>
                        <span className="text-amber-400">FN {audit.falseNegatives}</span>
                      </div>
                      {audit.issueTags.length > 0 ? (
                        <div className="flex flex-wrap gap-1 pt-1">
                          {audit.issueTags.map((tag) => (
                            <span
                              key={tag}
                              className="rounded bg-amber-950/70 px-1.5 py-0.5 text-[10px] text-amber-200 ring-1 ring-amber-500/30"
                            >
                              {detectorT.issueTags[tag]}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      {audit.note ? (
                        <p className="text-[11px] text-slate-400">{audit.note}</p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
