"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Crosshair,
  Database,
  Pentagon,
  RotateCcw,
  Save,
  Sliders,
  Square,
  Trash2,
} from "lucide-react";
import {
  ALLOWED_IMGSZ_OPTIONS,
  type AllowedImgsz,
} from "@/core/constants/detector-defaults";
import type { TranslationDictionary } from "@/core/translator";
import { formatPercent } from "@/core/utils/formatters";
import type { NormalizedPoint } from "@/core/utils/geometry";
import type { ModelCheckpointEntity } from "@/client/domain/model/entity/model_entity";
import type { RoiPresetEntity } from "@/client/domain/roi/entity/roi_entity";
import type { AnalysisSessionSummaryEntity } from "@/client/domain/session/entity/session_entity";
import { DETECTOR_SEMANTIC_IDS } from "../constants/SemanticIdConstant";
import { DETECTOR_TEXT_CONSTANTS } from "../constants/TextConstant";

interface ControlPanelProps {
  readonly t: TranslationDictionary["detector"];
  readonly models: ReadonlyArray<ModelCheckpointEntity>;
  readonly selectedModelId: string;
  readonly selectedModel: ModelCheckpointEntity | null;
  readonly confThreshold: number;
  readonly iouThreshold: number;
  readonly imgsz: AllowedImgsz;
  readonly targetFps: number;
  readonly trackerEnabled: boolean;
  readonly showMotionTrails: boolean;
  readonly showLabels: boolean;
  readonly hasVideo: boolean;
  readonly isDrawingRoi: boolean;
  readonly draftRoiPointsCount: number;
  readonly activeRoiPolygon: ReadonlyArray<NormalizedPoint> | null;
  readonly roiPresets: ReadonlyArray<RoiPresetEntity>;
  readonly activeRoiPresetId: string | null;
  readonly activeSession: AnalysisSessionSummaryEntity | null;
  readonly sessionTitleInput: string;
  readonly isSavingSession: boolean;
  readonly onSelectModel: (modelId: string) => void;
  readonly onChangeConf: (value: number) => void;
  readonly onChangeIou: (value: number) => void;
  readonly onChangeImgsz: (value: AllowedImgsz) => void;
  readonly onChangeTargetFps: (value: number) => void;
  readonly onToggleTracker: (enabled: boolean) => void;
  readonly onToggleMotionTrails: (enabled: boolean) => void;
  readonly onToggleLabels: (enabled: boolean) => void;
  readonly onResetTracker: () => void;
  readonly onStartDrawingRoi: () => void;
  readonly onFinishDrawingRoi: () => void;
  readonly onCancelDrawingRoi: () => void;
  readonly onClearRoi: () => void;
  readonly onSaveRoiPreset: (name: string) => Promise<void>;
  readonly onLoadRoiPreset: (id: string) => void;
  readonly onDeleteRoiPreset: (id: string) => Promise<void>;
  readonly onChangeSessionTitle: (value: string) => void;
  readonly onStartRecording: () => void;
  readonly onStopRecording: () => void;
  readonly onOpenAuditModal: () => void;
}

export function ControlPanel({
  t,
  models,
  selectedModelId,
  selectedModel,
  confThreshold,
  iouThreshold,
  imgsz,
  targetFps,
  trackerEnabled,
  showMotionTrails,
  showLabels,
  hasVideo,
  isDrawingRoi,
  draftRoiPointsCount,
  activeRoiPolygon,
  roiPresets,
  activeRoiPresetId,
  activeSession,
  sessionTitleInput,
  isSavingSession,
  onSelectModel,
  onChangeConf,
  onChangeIou,
  onChangeImgsz,
  onChangeTargetFps,
  onToggleTracker,
  onToggleMotionTrails,
  onToggleLabels,
  onResetTracker,
  onStartDrawingRoi,
  onFinishDrawingRoi,
  onCancelDrawingRoi,
  onClearRoi,
  onSaveRoiPreset,
  onLoadRoiPreset,
  onDeleteRoiPreset,
  onChangeSessionTitle,
  onStartRecording,
  onStopRecording,
  onOpenAuditModal,
}: ControlPanelProps) {
  const [presetNameInput, setPresetNameInput] = useState<string>("");
  const [isSavingPreset, setIsSavingPreset] = useState<boolean>(false);

  const handleSavePreset = async (): Promise<void> => {
    if (!presetNameInput.trim()) {
      return;
    }
    setIsSavingPreset(true);
    try {
      await onSaveRoiPreset(presetNameInput);
      setPresetNameInput("");
    } finally {
      setIsSavingPreset(false);
    }
  };

  return (
    <aside className="space-y-4">
      {/* Recording & Accuracy Spot-Check Card */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Database className="h-4 w-4 text-emerald-400" />
            SQLite Analytics
          </h2>
          {activeSession ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-0.5 text-[11px] font-medium text-rose-300 ring-1 ring-rose-500/40">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
              {t.sessionRecordingActive}
            </span>
          ) : null}
        </div>

        {!activeSession ? (
          <div className="space-y-2.5">
            <input
              type="text"
              value={sessionTitleInput}
              onChange={(e) => onChangeSessionTitle(e.target.value)}
              placeholder={t.sessionTitlePlaceholder}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
            <button
              id={DETECTOR_SEMANTIC_IDS.recordSessionBtn}
              type="button"
              disabled={!hasVideo || !selectedModel || isSavingSession}
              onClick={onStartRecording}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-40"
            >
              <Database className="h-3.5 w-3.5" />
              {t.sessionRecordStart}
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="rounded-lg bg-slate-950/70 p-2.5 text-xs text-slate-300 ring-1 ring-slate-800">
              <div className="font-medium text-slate-100">{activeSession.title}</div>
              <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-slate-400">
                <span>Frames: {activeSession.sampledFrames}</span>
                <span>Audits: {activeSession.auditedFramesCount}</span>
                {activeSession.countMae !== null ? (
                  <span>MAE: {activeSession.countMae.toFixed(2)}</span>
                ) : null}
              </div>
            </div>

            <button
              id={DETECTOR_SEMANTIC_IDS.auditFrameBtn}
              type="button"
              onClick={onOpenAuditModal}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-amber-500/20 px-3 py-2 text-xs font-semibold text-amber-200 ring-1 ring-amber-500/50 transition hover:bg-amber-500/30"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              {t.auditFrameButton}
            </button>

            <button
              id={DETECTOR_SEMANTIC_IDS.recordSessionBtn}
              type="button"
              disabled={isSavingSession}
              onClick={onStopRecording}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 disabled:opacity-40"
            >
              <Square className="h-3.5 w-3.5" />
              {t.sessionRecordStop}
            </button>
          </div>
        )}

        {!activeSession ? (
          <p className="mt-2 text-[11px] text-slate-500">
            {t.auditRequiresSession}
          </p>
        ) : null}
      </section>

      {/* Model & Inference Parameters */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Sliders className="h-4 w-4 text-sky-400" />
          {t.modelConfigTitle}
        </h2>

        <div className="space-y-3.5 text-xs">
          <div>
            <label
              htmlFor={DETECTOR_SEMANTIC_IDS.modelSelect}
              className="mb-1 block font-medium text-slate-300"
            >
              {t.modelLabel}
            </label>
            <select
              id={DETECTOR_SEMANTIC_IDS.modelSelect}
              value={selectedModelId}
              onChange={(e) => onSelectModel(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
            >
              {models.map((model) => (
                <option key={model.id} value={model.id}>
                  {model.name}
                </option>
              ))}
            </select>

            {selectedModel ? (
              <div className="mt-2 flex flex-wrap gap-1.5 text-[10px]">
                <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                  {selectedModel.datasetName}
                </span>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-slate-300">
                  train imgsz {selectedModel.trainedImgsz}
                </span>
                {selectedModel.map50 !== null ? (
                  <span className="rounded bg-emerald-950/70 px-2 py-0.5 text-emerald-300 ring-1 ring-emerald-500/30">
                    mAP50 {formatPercent(selectedModel.map50)}
                  </span>
                ) : null}
                {selectedModel.recall !== null ? (
                  <span className="rounded bg-sky-950/70 px-2 py-0.5 text-sky-300 ring-1 ring-sky-500/30">
                    R {formatPercent(selectedModel.recall)}
                  </span>
                ) : null}
              </div>
            ) : null}
          </div>

          {/* Confidence slider */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor={DETECTOR_SEMANTIC_IDS.confSlider}
                className="font-medium text-slate-300"
              >
                {t.confidenceLabel}
              </label>
              <div className="flex items-center gap-1.5">
                {selectedModel ? (
                  <button
                    type="button"
                    onClick={() => onChangeConf(selectedModel.recommendedConf)}
                    className="rounded bg-emerald-950/70 px-1.5 py-0.5 text-[10px] text-emerald-300 ring-1 ring-emerald-500/30 hover:bg-emerald-900/70"
                  >
                    {t.recommendedBadge}: {selectedModel.recommendedConf}
                  </button>
                ) : null}
                <span className="font-mono font-semibold text-slate-100">
                  {confThreshold.toFixed(2)}
                </span>
              </div>
            </div>
            <input
              id={DETECTOR_SEMANTIC_IDS.confSlider}
              type="range"
              min={DETECTOR_TEXT_CONSTANTS.minConf}
              max={DETECTOR_TEXT_CONSTANTS.maxConf}
              step={DETECTOR_TEXT_CONSTANTS.confStep}
              value={confThreshold}
              onChange={(e) => onChangeConf(Number(e.target.value))}
              className="w-full accent-emerald-500"
            />
          </div>

          {/* IoU slider */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor={DETECTOR_SEMANTIC_IDS.iouSlider}
                className="font-medium text-slate-300"
              >
                {t.iouLabel}
              </label>
              <span className="font-mono font-semibold text-slate-100">
                {iouThreshold.toFixed(2)}
              </span>
            </div>
            <input
              id={DETECTOR_SEMANTIC_IDS.iouSlider}
              type="range"
              min={DETECTOR_TEXT_CONSTANTS.minIou}
              max={DETECTOR_TEXT_CONSTANTS.maxIou}
              step={DETECTOR_TEXT_CONSTANTS.iouStep}
              value={iouThreshold}
              onChange={(e) => onChangeIou(Number(e.target.value))}
              className="w-full accent-sky-500"
            />
          </div>

          {/* imgsz & Target FPS */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={DETECTOR_SEMANTIC_IDS.imgszSelect}
                className="mb-1 block font-medium text-slate-300"
              >
                {t.imgszLabel}
              </label>
              <select
                id={DETECTOR_SEMANTIC_IDS.imgszSelect}
                value={imgsz}
                onChange={(e) =>
                  onChangeImgsz(Number(e.target.value) as AllowedImgsz)
                }
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100"
              >
                {ALLOWED_IMGSZ_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size}px
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label
                  htmlFor={DETECTOR_SEMANTIC_IDS.targetFpsSlider}
                  className="font-medium text-slate-300"
                >
                  {t.targetFpsLabel}
                </label>
                <span className="font-mono text-slate-100">{targetFps}</span>
              </div>
              <input
                id={DETECTOR_SEMANTIC_IDS.targetFpsSlider}
                type="range"
                min={DETECTOR_TEXT_CONSTANTS.minFps}
                max={DETECTOR_TEXT_CONSTANTS.maxFps}
                step={1}
                value={targetFps}
                onChange={(e) => onChangeTargetFps(Number(e.target.value))}
                className="mt-1.5 w-full accent-sky-500"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-2 border-t border-slate-800 pt-3">
            <label className="flex cursor-pointer items-center justify-between">
              <span className="text-slate-300">{t.byteTrackLabel}</span>
              <input
                type="checkbox"
                checked={trackerEnabled}
                onChange={(e) => onToggleTracker(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span className="text-slate-300">{t.motionTrailLabel}</span>
              <input
                type="checkbox"
                checked={showMotionTrails}
                onChange={(e) => onToggleMotionTrails(e.target.checked)}
                className="h-4 w-4 accent-sky-500"
              />
            </label>
            <label className="flex cursor-pointer items-center justify-between">
              <span className="text-slate-300">{t.showLabelsLabel}</span>
              <input
                type="checkbox"
                checked={showLabels}
                onChange={(e) => onToggleLabels(e.target.checked)}
                className="h-4 w-4 accent-sky-500"
              />
            </label>

            <button
              type="button"
              onClick={onResetTracker}
              className="mt-1 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs text-slate-300 transition hover:bg-slate-700 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {t.resetTracker}
            </button>
          </div>
        </div>
      </section>

      {/* ROI Polygon & Presets */}
      <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
            <Pentagon className="h-4 w-4 text-emerald-400" />
            {t.roiTitle}
          </h2>
          {activeRoiPolygon ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-950/70 px-2 py-0.5 text-[10px] font-medium text-emerald-300 ring-1 ring-emerald-500/40">
              <CheckCircle2 className="h-3 w-3" />
              {t.roiActiveBadge}
            </span>
          ) : null}
        </div>

        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap gap-2">
            {!isDrawingRoi ? (
              <button
                id={DETECTOR_SEMANTIC_IDS.roiDrawBtn}
                type="button"
                disabled={!hasVideo}
                onClick={onStartDrawingRoi}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500/20 px-3 py-1.5 font-medium text-emerald-300 ring-1 ring-emerald-500/40 transition hover:bg-emerald-500/30 disabled:opacity-40"
              >
                <Crosshair className="h-3.5 w-3.5" />
                {t.roiStartDraw}
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={draftRoiPointsCount < 3}
                  onClick={onFinishDrawingRoi}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
                >
                  {t.roiFinishDraw} ({draftRoiPointsCount})
                </button>
                <button
                  type="button"
                  onClick={onCancelDrawingRoi}
                  className="rounded-lg bg-slate-800 px-3 py-1.5 text-slate-300 hover:bg-slate-700"
                >
                  {t.roiCancelDraw}
                </button>
              </>
            )}

            {activeRoiPolygon && !isDrawingRoi ? (
              <button
                type="button"
                onClick={onClearRoi}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-slate-300 hover:bg-rose-950/70 hover:text-rose-300"
              >
                {t.roiClear}
              </button>
            ) : null}
          </div>

          {activeRoiPolygon ? (
            <div className="flex gap-1.5">
              <input
                type="text"
                value={presetNameInput}
                onChange={(e) => setPresetNameInput(e.target.value)}
                placeholder={t.roiPresetNamePlaceholder}
                className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-100 placeholder:text-slate-500"
              />
              <button
                type="button"
                disabled={!presetNameInput.trim() || isSavingPreset}
                onClick={() => void handleSavePreset()}
                className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2.5 py-1.5 font-medium text-emerald-300 hover:bg-slate-700 disabled:opacity-40"
              >
                <Save className="h-3.5 w-3.5" />
                {t.roiSavePreset}
              </button>
            </div>
          ) : null}

          {roiPresets.length > 0 ? (
            <div className="space-y-1.5">
              <div className="text-[11px] text-slate-400">{t.roiLoadPreset}</div>
              <div className="flex flex-wrap gap-1.5">
                {roiPresets.map((preset) => (
                  <div
                    key={preset.id}
                    className={`inline-flex items-center overflow-hidden rounded-lg ring-1 ${
                      activeRoiPresetId === preset.id
                        ? "bg-emerald-950/60 text-emerald-300 ring-emerald-500/50"
                        : "bg-slate-950/70 text-slate-300 ring-slate-800"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onLoadRoiPreset(preset.id)}
                      className="px-2.5 py-1 text-[11px] font-medium hover:text-white"
                    >
                      {preset.name}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onDeleteRoiPreset(preset.id)}
                      className="border-l border-slate-800 px-1.5 py-1 text-slate-500 hover:text-rose-400"
                      aria-label={`Delete ${preset.name}`}
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-[11px] text-slate-500">{t.roiNoPresets}</p>
          )}
        </div>
      </section>
    </aside>
  );
}
