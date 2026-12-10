"use client";

import type { TranslationDictionary } from "@/core/translator";
import {
  formatFixed,
  formatMs,
  formatPercent,
  formatSignedNumber,
} from "@/core/utils/formatters";
import type { AnalysisSessionSummaryEntity } from "@/client/domain/session/entity/session_entity";
import { ANALYTICS_SEMANTIC_IDS } from "../constants/SemanticIdConstant";

interface SessionTableProps {
  readonly t: TranslationDictionary["analytics"];
  readonly sessions: ReadonlyArray<AnalysisSessionSummaryEntity>;
  readonly selectedId: string | null;
  readonly onSelect: (id: string) => void;
}

export function SessionTable({
  t,
  sessions,
  selectedId,
  onSelect,
}: SessionTableProps) {
  return (
    <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-900/70">
      <table
        id={ANALYTICS_SEMANTIC_IDS.sessionsTable}
        className="min-w-full divide-y divide-slate-800 text-left text-xs"
      >
        <thead className="bg-slate-950/80 text-[11px] uppercase text-slate-400">
          <tr>
            <th className="px-4 py-3">{t.colSession}</th>
            <th className="px-4 py-3">{t.colModel}</th>
            <th className="px-4 py-3">{t.colVideo}</th>
            <th className="px-4 py-3">{t.colPeakAvg}</th>
            <th className="px-4 py-3">{t.colUniqueTracks}</th>
            <th className="px-4 py-3">{t.colConfidence}</th>
            <th className="px-4 py-3">{t.colAccuracy}</th>
            <th className="px-4 py-3">{t.colLatency}</th>
            <th className="px-4 py-3">{t.colStatus}</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/80">
          {sessions.map((session) => {
            const isSelected = session.id === selectedId;
            return (
              <tr
                key={session.id}
                onClick={() => onSelect(session.id)}
                className={`cursor-pointer transition ${
                  isSelected
                    ? "bg-emerald-950/40"
                    : "hover:bg-slate-800/40"
                }`}
              >
                <td className="px-4 py-3">
                  <div className="font-semibold text-slate-100">
                    {session.title}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {new Date(session.startedAt).toLocaleString()} •{" "}
                    {session.sampledFrames} frames
                  </div>
                </td>
                <td className="px-4 py-3">
                  <div className="font-medium text-sky-300">
                    {session.modelName}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    conf {session.confThreshold} • imgsz {session.imgsz} •{" "}
                    {session.trackerEnabled ? "ByteTrack" : "Detect"}
                  </div>
                </td>
                <td className="max-w-[180px] truncate px-4 py-3 text-slate-300">
                  {session.videoName}
                </td>
                <td className="px-4 py-3 font-mono">
                  <span className="font-semibold text-amber-300">
                    {session.peakCount}
                  </span>{" "}
                  / {formatFixed(session.avgCount, 1)}
                  {session.peakRoiCount !== null ? (
                    <div className="text-[10px] text-emerald-400">
                      ROI {session.peakRoiCount} /{" "}
                      {formatFixed(session.avgRoiCount, 1)}
                    </div>
                  ) : null}
                </td>
                <td className="px-4 py-3 font-mono text-violet-300">
                  {session.uniqueTrackCount}
                </td>
                <td className="px-4 py-3 font-mono text-slate-200">
                  {formatPercent(session.avgConfidence)}
                  <div className="text-[10px] text-slate-400">
                    {formatPercent(session.lowConfidenceRate)} low
                  </div>
                </td>
                <td className="px-4 py-3 font-mono">
                  {session.auditedFramesCount > 0 ? (
                    <div>
                      <span className="text-emerald-300">
                        MAE {formatFixed(session.countMae, 2)}
                      </span>
                      <div className="text-[10px] text-slate-400">
                        Bias {formatSignedNumber(session.countBias, 2)} • F1{" "}
                        {formatPercent(session.estimatedF1)}
                      </div>
                    </div>
                  ) : (
                    <span className="text-slate-500">—</span>
                  )}
                </td>
                <td className="px-4 py-3 font-mono text-slate-300">
                  {formatMs(session.avgInferenceMs)}
                </td>
                <td className="px-4 py-3">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      session.status === "COMPLETED"
                        ? "bg-emerald-950/70 text-emerald-300 ring-1 ring-emerald-500/40"
                        : "bg-amber-950/70 text-amber-300 ring-1 ring-amber-500/40"
                    }`}
                  >
                    {session.status}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
