"use client";

import { AlertTriangle, CheckCircle2, RefreshCw } from "lucide-react";
import type { Locale } from "@/core/constants/page-routes";
import { getTranslator } from "@/core/translator";
import { AppHeader } from "@/client/presentation/components/AppHeader";
import { CrowdTimelineSvgChart } from "@/client/presentation/components/CrowdTimelineSvgChart";
import {
  AccuracyAuditModal,
  ControlPanel,
  MetricsSummary,
  VideoSourcePicker,
  VideoStage,
} from "./components";
import { DETECTOR_SEMANTIC_IDS } from "./constants/SemanticIdConstant";
import { useDetector } from "./hooks/useDetector";

interface DetectorViewProps {
  readonly locale: Locale;
}

export function DetectorView({ locale }: DetectorViewProps) {
  const t = getTranslator(locale);
  const vm = useDetector();

  return (
    <div id={DETECTOR_SEMANTIC_IDS.root} className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader
        locale={locale}
        workerHealth={vm.workerHealth}
        workerError={vm.workerError}
        isCheckingWorker={vm.isCheckingWorker}
      />

      <main className="mx-auto max-w-[1600px] space-y-4 px-4 py-5 sm:px-6">
        {vm.workerError ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 text-rose-400" />
              <span>{t.detector.errorWorkerDown}</span>
            </div>
            <button
              type="button"
              onClick={() => void vm.refreshEnvironment()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-rose-500/20 px-3 py-1 font-medium text-rose-100 ring-1 ring-rose-500/40 hover:bg-rose-500/30"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        ) : null}

        {vm.inferenceError && !vm.workerError ? (
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-950/40 px-4 py-2.5 text-xs text-amber-200">
            <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
            <span>{vm.inferenceError}</span>
          </div>
        ) : null}

        {vm.toastMessage ? (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 px-4 py-2.5 text-xs text-emerald-200">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <span>{vm.toastMessage}</span>
          </div>
        ) : null}

        <MetricsSummary t={t.detector} metrics={vm.metrics} />

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-8 xl:col-span-9">
            <VideoSourcePicker
              t={t.detector}
              activeVideo={vm.activeVideo}
              presetVideos={vm.presetVideos}
              onSelectLocalFile={vm.selectLocalFile}
              onSelectPresetVideo={vm.selectPresetVideo}
            />

            <VideoStage
              t={t.detector}
              videoRef={vm.videoRef}
              activeVideo={vm.activeVideo}
              videoResolution={vm.videoResolution}
              currentTimeSec={vm.currentTimeSec}
              videoDurationSec={vm.videoDurationSec}
              playbackRate={vm.playbackRate}
              detections={vm.detections}
              motionTrails={vm.motionTrails}
              showMotionTrails={vm.showMotionTrails}
              showLabels={vm.showLabels}
              isDrawingRoi={vm.isDrawingRoi}
              draftRoiPoints={vm.draftRoiPoints}
              activeRoiPolygon={vm.activeRoiPolygon}
              onLoadedMetadata={vm.handleLoadedMetadata}
              onTimeUpdate={vm.handleTimeUpdate}
              onPlay={vm.handlePlay}
              onPause={vm.handlePause}
              onSeeked={vm.handleSeeked}
              onStepFrame={vm.stepFrame}
              onDetectCurrentFrame={() => void vm.runSingleDetection()}
              onChangePlaybackRate={vm.changePlaybackRate}
              onAddDraftRoiPoint={vm.addDraftRoiPoint}
              onFinishDrawingRoi={vm.finishDrawingRoi}
            />

            <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-100">
                  {t.detector.timelineTitle}
                </h2>
                <span className="text-[11px] text-slate-400">
                  {t.detector.timelineHint}
                </span>
              </div>
              <CrowdTimelineSvgChart
                points={vm.timeline}
                primaryLabel={t.detector.timelineTotal}
                roiLabel={t.detector.timelineRoi}
                currentTimestampSec={vm.currentTimeSec}
                onSeekTimestamp={vm.seekToTimestamp}
                emptyMessage={t.detector.noVideoSelected}
              />
            </section>
          </div>

          <div className="lg:col-span-4 xl:col-span-3">
            <ControlPanel
              t={t.detector}
              models={vm.models}
              selectedModelId={vm.selectedModelId}
              selectedModel={vm.selectedModel}
              confThreshold={vm.confThreshold}
              iouThreshold={vm.iouThreshold}
              imgsz={vm.imgsz}
              targetFps={vm.targetFps}
              trackerEnabled={vm.trackerEnabled}
              showMotionTrails={vm.showMotionTrails}
              showLabels={vm.showLabels}
              hasVideo={Boolean(vm.activeVideo)}
              isDrawingRoi={vm.isDrawingRoi}
              draftRoiPointsCount={vm.draftRoiPoints.length}
              activeRoiPolygon={vm.activeRoiPolygon}
              roiPresets={vm.roiPresets}
              activeRoiPresetId={vm.activeRoiPresetId}
              activeSession={vm.activeSession}
              sessionTitleInput={vm.sessionTitleInput}
              isSavingSession={vm.isSavingSession}
              onSelectModel={vm.handleSelectModel}
              onChangeConf={vm.setConfThreshold}
              onChangeIou={vm.setIouThreshold}
              onChangeImgsz={vm.setImgsz}
              onChangeTargetFps={vm.setTargetFps}
              onToggleTracker={vm.setTrackerEnabled}
              onToggleMotionTrails={vm.setShowMotionTrails}
              onToggleLabels={vm.setShowLabels}
              onResetTracker={() => void vm.resetTrackingState(true)}
              onStartDrawingRoi={vm.startDrawingRoi}
              onFinishDrawingRoi={vm.finishDrawingRoi}
              onCancelDrawingRoi={vm.cancelDrawingRoi}
              onClearRoi={vm.clearRoi}
              onSaveRoiPreset={vm.saveRoiPreset}
              onLoadRoiPreset={vm.loadRoiPreset}
              onDeleteRoiPreset={vm.deleteRoiPreset}
              onChangeSessionTitle={vm.setSessionTitleInput}
              onStartRecording={() => void vm.startRecordingSession()}
              onStopRecording={() => void vm.stopRecordingSession()}
              onOpenAuditModal={vm.openAuditModal}
            />
          </div>
        </div>
      </main>

      {vm.auditDraft ? (
        <AccuracyAuditModal
          t={t.detector}
          draft={vm.auditDraft}
          isSaving={vm.isSavingAudit}
          onClose={vm.closeAuditModal}
          onSubmit={(payload) => vm.submitAudit(payload, t.detector.auditSavedToast)}
        />
      ) : null}
    </div>
  );
}
