"use client";

import { useEffect, useRef } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Crosshair,
  Film,
  ScanSearch,
} from "lucide-react";
import type { TranslationDictionary } from "@/core/translator";
import { formatTimestamp } from "@/core/utils/formatters";
import { isBoxInsideRoi, type NormalizedPoint } from "@/core/utils/geometry";
import type { DetectionEntity } from "@/client/domain/inference/entity/inference_entity";
import { DETECTOR_SEMANTIC_IDS } from "../constants/SemanticIdConstant";
import { DETECTOR_TEXT_CONSTANTS } from "../constants/TextConstant";
import type { ActiveVideoSource } from "../hooks/useDetector";

interface FittedRect {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly width: number;
  readonly height: number;
}

function computeFittedVideoRect(
  containerW: number,
  containerH: number,
  videoW: number,
  videoH: number,
): FittedRect {
  if (videoW <= 0 || videoH <= 0 || containerW <= 0 || containerH <= 0) {
    return { offsetX: 0, offsetY: 0, width: containerW, height: containerH };
  }
  const containerAspect = containerW / containerH;
  const videoAspect = videoW / videoH;
  if (videoAspect > containerAspect) {
    const width = containerW;
    const height = containerW / videoAspect;
    return { offsetX: 0, offsetY: (containerH - height) / 2, width, height };
  }
  const height = containerH;
  const width = containerH * videoAspect;
  return { offsetX: (containerW - width) / 2, offsetY: 0, width, height };
}

interface VideoStageProps {
  readonly t: TranslationDictionary["detector"];
  readonly videoRef: React.RefObject<HTMLVideoElement | null>;
  readonly activeVideo: ActiveVideoSource | null;
  readonly videoResolution: { readonly width: number; readonly height: number };
  readonly currentTimeSec: number;
  readonly videoDurationSec: number;
  readonly playbackRate: number;
  readonly detections: ReadonlyArray<DetectionEntity>;
  readonly motionTrails: ReadonlyMap<number, ReadonlyArray<NormalizedPoint>>;
  readonly showMotionTrails: boolean;
  readonly showLabels: boolean;
  readonly isDrawingRoi: boolean;
  readonly draftRoiPoints: ReadonlyArray<NormalizedPoint>;
  readonly activeRoiPolygon: ReadonlyArray<NormalizedPoint> | null;
  readonly onLoadedMetadata: () => void;
  readonly onTimeUpdate: () => void;
  readonly onPlay: () => void;
  readonly onPause: () => void;
  readonly onSeeked: () => void;
  readonly onStepFrame: (direction: -1 | 1) => void;
  readonly onDetectCurrentFrame: () => void;
  readonly onChangePlaybackRate: (rate: number) => void;
  readonly onAddDraftRoiPoint: (point: NormalizedPoint) => void;
  readonly onFinishDrawingRoi: () => void;
}

export function VideoStage({
  t,
  videoRef,
  activeVideo,
  videoResolution,
  currentTimeSec,
  videoDurationSec,
  playbackRate,
  detections,
  motionTrails,
  showMotionTrails,
  showLabels,
  isDrawingRoi,
  draftRoiPoints,
  activeRoiPolygon,
  onLoadedMetadata,
  onTimeUpdate,
  onPlay,
  onPause,
  onSeeked,
  onStepFrame,
  onDetectCurrentFrame,
  onChangePlaybackRate,
  onAddDraftRoiPoint,
  onFinishDrawingRoi,
}: VideoStageProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sync canvas dimensions and render overlay
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) {
      return;
    }

    const drawOverlay = (): void => {
      const rect = container.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      const targetW = Math.max(1, Math.round(rect.width * dpr));
      const targetH = Math.max(1, Math.round(rect.height * dpr));
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        return;
      }
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, rect.width, rect.height);

      const fitted = computeFittedVideoRect(
        rect.width,
        rect.height,
        videoResolution.width,
        videoResolution.height,
      );

      const toPx = (pt: NormalizedPoint): { x: number; y: number } => ({
        x: fitted.offsetX + pt.x * fitted.width,
        y: fitted.offsetY + pt.y * fitted.height,
      });

      // 1. Active ROI Polygon
      if (activeRoiPolygon && activeRoiPolygon.length >= 3) {
        ctx.save();
        ctx.beginPath();
        activeRoiPolygon.forEach((pt, idx) => {
          const p = toPx(pt);
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.closePath();
        ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
        ctx.fill();
        ctx.strokeStyle = "#10b981";
        ctx.lineWidth = 2;
        ctx.stroke();

        // Corner markers
        ctx.fillStyle = "#34d399";
        for (const pt of activeRoiPolygon) {
          const p = toPx(pt);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Draft ROI Polygon while drawing
      if (isDrawingRoi && draftRoiPoints.length > 0) {
        ctx.save();
        ctx.beginPath();
        draftRoiPoints.forEach((pt, idx) => {
          const p = toPx(pt);
          if (idx === 0) ctx.moveTo(p.x, p.y);
          else ctx.lineTo(p.x, p.y);
        });
        ctx.strokeStyle = "#f59e0b";
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#fbbf24";
        for (const pt of draftRoiPoints) {
          const p = toPx(pt);
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      // 3. ByteTrack Motion Trails
      if (showMotionTrails && motionTrails.size > 0) {
        ctx.save();
        for (const [, trail] of motionTrails) {
          if (trail.length < 2) {
            continue;
          }
          ctx.beginPath();
          trail.forEach((pt, idx) => {
            const p = toPx(pt);
            if (idx === 0) ctx.moveTo(p.x, p.y);
            else ctx.lineTo(p.x, p.y);
          });
          ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        ctx.restore();
      }

      // 4. Bounding Boxes & Labels
      const hasRoi = Boolean(activeRoiPolygon && activeRoiPolygon.length >= 3);
      ctx.font = "600 11px ui-monospace, SFMono-Regular, Menlo, monospace";

      for (const det of detections) {
        const insideRoi = hasRoi ? isBoxInsideRoi(det, activeRoiPolygon) : true;
        const x = fitted.offsetX + det.x1 * fitted.width;
        const y = fitted.offsetY + det.y1 * fitted.height;
        const bw = (det.x2 - det.x1) * fitted.width;
        const bh = (det.y2 - det.y1) * fitted.height;

        ctx.strokeStyle = insideRoi ? "#34d399" : "rgba(148, 163, 184, 0.65)";
        ctx.lineWidth = insideRoi ? 2 : 1.25;
        ctx.strokeRect(x, y, bw, bh);

        if (showLabels) {
          const idPart = det.trackId !== null ? `#${det.trackId} ` : "";
          const label = `${idPart}${(det.confidence * 100).toFixed(0)}%`;
          const textW = ctx.measureText(label).width;
          const badgeY = Math.max(fitted.offsetY, y - 16);
          ctx.fillStyle = insideRoi
            ? "rgba(6, 78, 59, 0.88)"
            : "rgba(30, 41, 59, 0.78)";
          ctx.fillRect(x, badgeY, textW + 8, 15);
          ctx.fillStyle = insideRoi ? "#ecfdf5" : "#cbd5e1";
          ctx.fillText(label, x + 4, badgeY + 11);
        }
      }

      ctx.restore();
    };

    drawOverlay();
    const observer = new ResizeObserver(drawOverlay);
    observer.observe(container);
    return () => observer.disconnect();
  }, [
    activeRoiPolygon,
    detections,
    draftRoiPoints,
    isDrawingRoi,
    motionTrails,
    showLabels,
    showMotionTrails,
    videoResolution.height,
    videoResolution.width,
  ]);

  const handleCanvasClick = (event: React.MouseEvent<HTMLCanvasElement>): void => {
    if (!isDrawingRoi || !containerRef.current) {
      return;
    }
    const rect = containerRef.current.getBoundingClientRect();
    const fitted = computeFittedVideoRect(
      rect.width,
      rect.height,
      videoResolution.width,
      videoResolution.height,
    );
    const localX = event.clientX - rect.left;
    const localY = event.clientY - rect.top;
    const nx = Math.max(0, Math.min(1, (localX - fitted.offsetX) / fitted.width));
    const ny = Math.max(0, Math.min(1, (localY - fitted.offsetY) / fitted.height));
    onAddDraftRoiPoint({ x: nx, y: ny });
  };

  return (
    <section className="overflow-hidden rounded-xl border border-slate-800 bg-slate-900/70">
      <div
        ref={containerRef}
        className="relative aspect-[5/4] max-h-[62vh] w-full bg-black"
      >
        {activeVideo ? (
          <>
            <video
              id={DETECTOR_SEMANTIC_IDS.videoPlayer}
              ref={videoRef}
              src={activeVideo.url}
              controls={!isDrawingRoi}
              playsInline
              onLoadedMetadata={onLoadedMetadata}
              onTimeUpdate={onTimeUpdate}
              onPlay={onPlay}
              onPause={onPause}
              onSeeked={onSeeked}
              className="h-full w-full object-contain"
            />
            <canvas
              id={DETECTOR_SEMANTIC_IDS.overlayCanvas}
              ref={canvasRef}
              onClick={handleCanvasClick}
              onDoubleClick={() => {
                if (isDrawingRoi) {
                  onFinishDrawingRoi();
                }
              }}
              className={`absolute inset-0 h-full w-full ${
                isDrawingRoi
                  ? "pointer-events-auto cursor-crosshair"
                  : "pointer-events-none"
              }`}
            />
            {isDrawingRoi ? (
              <div className="pointer-events-none absolute left-3 top-3 rounded-lg bg-amber-950/90 px-3 py-1.5 text-xs font-medium text-amber-200 ring-1 ring-amber-500/50">
                <span className="inline-flex items-center gap-1.5">
                  <Crosshair className="h-3.5 w-3.5" />
                  {t.roiDrawHint} ({draftRoiPoints.length})
                </span>
              </div>
            ) : null}
          </>
        ) : (
          <div className="flex h-full flex-col items-center justify-center p-8 text-center">
            <Film className="mb-3 h-10 w-10 text-slate-700" />
            <p className="max-w-md text-sm text-slate-400">
              {t.noVideoSelected}
            </p>
          </div>
        )}
      </div>

      {/* Sub-toolbar for frame stepping, speed, legend */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/70 px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!activeVideo}
            onClick={() => onStepFrame(-1)}
            className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            {t.stepBackFrame}
          </button>
          <button
            type="button"
            disabled={!activeVideo}
            onClick={() => onStepFrame(1)}
            className="inline-flex items-center gap-1 rounded-md bg-slate-800 px-2.5 py-1 text-slate-200 transition hover:bg-slate-700 disabled:opacity-40"
          >
            {t.stepForwardFrame}
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            disabled={!activeVideo}
            onClick={onDetectCurrentFrame}
            className="inline-flex items-center gap-1 rounded-md bg-sky-500/20 px-2.5 py-1 font-medium text-sky-300 ring-1 ring-sky-500/40 transition hover:bg-sky-500/30 disabled:opacity-40"
          >
            <ScanSearch className="h-3.5 w-3.5" />
            {t.detectCurrentFrame}
          </button>

          <label className="ml-1 inline-flex items-center gap-1.5 text-slate-400">
            <span>{t.playbackRate}:</span>
            <select
              value={playbackRate}
              onChange={(e) => onChangePlaybackRate(Number(e.target.value))}
              className="rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
            >
              {DETECTOR_TEXT_CONSTANTS.playbackRates.map((rate) => (
                <option key={rate} value={rate}>
                  {rate}x
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-slate-400">
          {activeRoiPolygon ? (
            <>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                {t.legendInsideRoi}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-slate-400" />
                {t.legendOutsideRoi}
              </span>
            </>
          ) : null}
          <span className="font-mono text-slate-300">
            {formatTimestamp(currentTimeSec)} / {formatTimestamp(videoDurationSec)}
          </span>
          {videoResolution.width > 0 ? (
            <span className="font-mono text-[11px] text-slate-500">
              {videoResolution.width}×{videoResolution.height}
            </span>
          ) : null}
        </div>
      </div>
    </section>
  );
}
