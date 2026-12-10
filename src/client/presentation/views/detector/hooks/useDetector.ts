"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  DETECTOR_DEFAULTS,
  type AllowedImgsz,
  type AuditIssueTag,
} from "@/core/constants/detector-defaults";
import { DI_TOKENS, getService } from "@/core/di/container";
import {
  computeMovingAverage,
  getBoxCenter,
  isBoxInsideRoi,
  type NormalizedPoint,
} from "@/core/utils/geometry";
import type {
  DetectionEntity,
  FrameDetectionResultEntity,
} from "@/client/domain/inference/entity/inference_entity";
import type {
  ModelCheckpointEntity,
  WorkerHealthEntity,
} from "@/client/domain/model/entity/model_entity";
import type { RoiPresetEntity } from "@/client/domain/roi/entity/roi_entity";
import type {
  AnalysisSessionSummaryEntity,
  AppendFrameSampleParams,
  VideoSourceKind,
} from "@/client/domain/session/entity/session_entity";
import type { PresetVideoEntity } from "@/client/domain/video/entity/video_entity";
import type { TimelinePoint } from "@/client/presentation/components/CrowdTimelineSvgChart";
import { DETECTOR_TEXT_CONSTANTS } from "../constants/TextConstant";

export interface ActiveVideoSource {
  readonly name: string;
  readonly url: string;
  readonly sourceType: VideoSourceKind;
  readonly isObjectUrl: boolean;
}

export interface LiveMetricsState {
  readonly currentCount: number;
  readonly smoothedCount: number;
  readonly roiCount: number | null;
  readonly peakCount: number;
  readonly uniqueTrackCount: number;
  readonly avgConfidence: number;
  readonly lastInferenceMs: number;
  readonly effectiveFps: number;
  readonly sampledFrames: number;
}

export interface AuditSubmissionPayload {
  readonly truePositives: number;
  readonly falsePositives: number;
  readonly falseNegatives: number;
  readonly issueTags: ReadonlyArray<AuditIssueTag>;
  readonly note: string;
}

export interface AuditDraftContext {
  readonly frameIndex: number;
  readonly videoTimestampSec: number;
  readonly predictedCount: number;
  readonly predictedRoiCount: number | null;
  readonly snapshotBase64: string | null;
}

function createStreamSessionId(): string {
  return `stream_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function useDetector() {
  // Resolve UseCases via @needle-di/core container
  const getWorkerHealthUseCase = useMemo(
    () => getService(DI_TOKENS.GetWorkerHealthUseCase),
    [],
  );
  const getModelsUseCase = useMemo(
    () => getService(DI_TOKENS.GetModelsUseCase),
    [],
  );
  const detectFrameUseCase = useMemo(
    () => getService(DI_TOKENS.DetectFrameUseCase),
    [],
  );
  const resetTrackerUseCase = useMemo(
    () => getService(DI_TOKENS.ResetTrackerUseCase),
    [],
  );
  const getPresetVideosUseCase = useMemo(
    () => getService(DI_TOKENS.GetPresetVideosUseCase),
    [],
  );
  const getRoiPresetsUseCase = useMemo(
    () => getService(DI_TOKENS.GetRoiPresetsUseCase),
    [],
  );
  const createRoiPresetUseCase = useMemo(
    () => getService(DI_TOKENS.CreateRoiPresetUseCase),
    [],
  );
  const deleteRoiPresetUseCase = useMemo(
    () => getService(DI_TOKENS.DeleteRoiPresetUseCase),
    [],
  );
  const createSessionUseCase = useMemo(
    () => getService(DI_TOKENS.CreateSessionUseCase),
    [],
  );
  const updateSessionUseCase = useMemo(
    () => getService(DI_TOKENS.UpdateSessionUseCase),
    [],
  );
  const appendSamplesUseCase = useMemo(
    () => getService(DI_TOKENS.AppendSamplesUseCase),
    [],
  );
  const addAccuracyAuditUseCase = useMemo(
    () => getService(DI_TOKENS.AddAccuracyAuditUseCase),
    [],
  );

  // Refs for video, canvases, and backpressure loop
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const captureCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const inFlightRef = useRef<boolean>(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamSessionIdRef = useRef<string>(createStreamSessionId());
  const lastVideoTimeRef = useRef<number>(0);
  const countWindowRef = useRef<number[]>([]);
  const uniqueTracksRef = useRef<Set<number>>(new Set());
  const sampleBufferRef = useRef<AppendFrameSampleParams[]>([]);
  const flushingBufferRef = useRef<boolean>(false);
  const frameCounterRef = useRef<number>(0);
  const lastDetectTimestampRef = useRef<number>(0);
  const trailsMapRef = useRef<Map<number, NormalizedPoint[]>>(new Map());

  // Worker & bootstrap state
  const [isCheckingWorker, setIsCheckingWorker] = useState<boolean>(true);
  const [workerHealth, setWorkerHealth] = useState<WorkerHealthEntity | null>(null);
  const [workerError, setWorkerError] = useState<string | null>(null);
  const [models, setModels] = useState<ReadonlyArray<ModelCheckpointEntity>>([]);
  const [presetVideos, setPresetVideos] = useState<ReadonlyArray<PresetVideoEntity>>([]);
  const [roiPresets, setRoiPresets] = useState<ReadonlyArray<RoiPresetEntity>>([]);

  // Model & inference controls
  const [selectedModelId, setSelectedModelId] = useState<string>("");
  const [confThreshold, setConfThreshold] = useState<number>(
    DETECTOR_DEFAULTS.confThreshold,
  );
  const [iouThreshold, setIouThreshold] = useState<number>(
    DETECTOR_DEFAULTS.iouThreshold,
  );
  const [imgsz, setImgsz] = useState<AllowedImgsz>(DETECTOR_DEFAULTS.imgsz);
  const [targetFps, setTargetFps] = useState<number>(DETECTOR_DEFAULTS.targetFps);
  const [trackerEnabled, setTrackerEnabled] = useState<boolean>(
    DETECTOR_DEFAULTS.trackerEnabled,
  );
  const [showMotionTrails, setShowMotionTrails] = useState<boolean>(
    DETECTOR_DEFAULTS.showMotionTrails,
  );
  const [showLabels, setShowLabels] = useState<boolean>(true);

  // Video state
  const [activeVideo, setActiveVideo] = useState<ActiveVideoSource | null>(null);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [currentTimeSec, setCurrentTimeSec] = useState<number>(0);
  const [videoDurationSec, setVideoDurationSec] = useState<number>(0);
  const [videoResolution, setVideoResolution] = useState<{
    readonly width: number;
    readonly height: number;
  }>({ width: 0, height: 0 });
  const [playbackRate, setPlaybackRate] = useState<number>(1);

  // Live detection & timeline state
  const [detections, setDetections] = useState<ReadonlyArray<DetectionEntity>>([]);
  const [motionTrails, setMotionTrails] = useState<
    ReadonlyMap<number, ReadonlyArray<NormalizedPoint>>
  >(new Map());
  const [timeline, setTimeline] = useState<ReadonlyArray<TimelinePoint>>([]);
  const [inferenceError, setInferenceError] = useState<string | null>(null);
  const [metrics, setMetrics] = useState<LiveMetricsState>({
    currentCount: 0,
    smoothedCount: 0,
    roiCount: null,
    peakCount: 0,
    uniqueTrackCount: 0,
    avgConfidence: 0,
    lastInferenceMs: 0,
    effectiveFps: 0,
    sampledFrames: 0,
  });

  // ROI polygon state
  const [isDrawingRoi, setIsDrawingRoi] = useState<boolean>(false);
  const [draftRoiPoints, setDraftRoiPoints] = useState<ReadonlyArray<NormalizedPoint>>(
    [],
  );
  const [activeRoiPolygon, setActiveRoiPolygon] =
    useState<ReadonlyArray<NormalizedPoint> | null>(null);
  const [activeRoiPresetId, setActiveRoiPresetId] = useState<string | null>(null);

  // Session recording & accuracy audit state
  const [activeSession, setActiveSession] =
    useState<AnalysisSessionSummaryEntity | null>(null);
  const [sessionTitleInput, setSessionTitleInput] = useState<string>("");
  const [isSavingSession, setIsSavingSession] = useState<boolean>(false);
  const [auditDraft, setAuditDraft] = useState<AuditDraftContext | null>(null);
  const [isSavingAudit, setIsSavingAudit] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const activeSessionRef = useRef<AnalysisSessionSummaryEntity | null>(null);
  const activeRoiRef = useRef<ReadonlyArray<NormalizedPoint> | null>(null);

  useEffect(() => {
    activeSessionRef.current = activeSession;
  }, [activeSession]);

  useEffect(() => {
    activeRoiRef.current = activeRoiPolygon;
  }, [activeRoiPolygon]);

  const selectedModel = useMemo(
    () => models.find((m) => m.id === selectedModelId) ?? null,
    [models, selectedModelId],
  );

  // Bootstrap worker health, models, preset videos, and ROI presets
  const refreshEnvironment = useCallback(async () => {
    setIsCheckingWorker(true);
    try {
      const [videosList, presetsList] = await Promise.all([
        getPresetVideosUseCase.execute().catch(() => []),
        getRoiPresetsUseCase.execute().catch(() => []),
      ]);
      setPresetVideos(videosList);
      setRoiPresets(presetsList);

      const health = await getWorkerHealthUseCase.execute();
      setWorkerHealth(health);
      setWorkerError(null);

      const discoveredModels = await getModelsUseCase.execute();
      setModels(discoveredModels);
      const preferred =
        discoveredModels.find((m) => m.isDefault) ?? discoveredModels[0] ?? null;
      if (preferred) {
        setSelectedModelId((prev) => prev || preferred.id);
        setConfThreshold((prev) =>
          prev === DETECTOR_DEFAULTS.confThreshold
            ? preferred.recommendedConf
            : prev,
        );
        setIouThreshold(preferred.recommendedIou);
      }
    } catch (error) {
      setWorkerHealth(null);
      setWorkerError(
        error instanceof Error ? error.message : "Inference worker unavailable",
      );
    } finally {
      setIsCheckingWorker(false);
    }
  }, [
    getModelsUseCase,
    getPresetVideosUseCase,
    getRoiPresetsUseCase,
    getWorkerHealthUseCase,
  ]);

  useEffect(() => {
    let cancelled = false;
    const loadInitial = async (): Promise<void> => {
      try {
        const [videosList, presetsList] = await Promise.all([
          getPresetVideosUseCase.execute().catch(() => []),
          getRoiPresetsUseCase.execute().catch(() => []),
        ]);
        if (cancelled) return;
        setPresetVideos(videosList);
        setRoiPresets(presetsList);

        const health = await getWorkerHealthUseCase.execute();
        if (cancelled) return;
        setWorkerHealth(health);
        setWorkerError(null);

        const discoveredModels = await getModelsUseCase.execute();
        if (cancelled) return;
        setModels(discoveredModels);
        const preferred =
          discoveredModels.find((m) => m.isDefault) ?? discoveredModels[0] ?? null;
        if (preferred) {
          setSelectedModelId((prev) => prev || preferred.id);
          setConfThreshold((prev) =>
            prev === DETECTOR_DEFAULTS.confThreshold
              ? preferred.recommendedConf
              : prev,
          );
          setIouThreshold(preferred.recommendedIou);
        }
      } catch (error) {
        if (cancelled) return;
        setWorkerHealth(null);
        setWorkerError(
          error instanceof Error ? error.message : "Inference worker unavailable",
        );
      } finally {
        if (!cancelled) {
          setIsCheckingWorker(false);
        }
      }
    };
    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [
    getModelsUseCase,
    getPresetVideosUseCase,
    getRoiPresetsUseCase,
    getWorkerHealthUseCase,
  ]);

  // Cleanup ObjectURL on unmount
  useEffect(() => {
    return () => {
      if (activeVideo?.isObjectUrl) {
        URL.revokeObjectURL(activeVideo.url);
      }
    };
  }, [activeVideo]);

  // Auto-hide toast
  useEffect(() => {
    if (!toastMessage) {
      return;
    }
    const timer = window.setTimeout(() => setToastMessage(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toastMessage]);

  const flushSampleBuffer = useCallback(async () => {
    const session = activeSessionRef.current;
    if (!session || flushingBufferRef.current || sampleBufferRef.current.length === 0) {
      return;
    }
    flushingBufferRef.current = true;
    const batch = sampleBufferRef.current.splice(0, sampleBufferRef.current.length);
    try {
      const updated = await appendSamplesUseCase.execute(session.id, batch);
      setActiveSession(updated);
    } catch (error) {
      // Put back on failure only if session is still active
      if (activeSessionRef.current?.id === session.id) {
        sampleBufferRef.current.unshift(...batch);
      }
      setInferenceError(
        error instanceof Error ? error.message : "Failed to persist analytics samples",
      );
    } finally {
      flushingBufferRef.current = false;
    }
  }, [appendSamplesUseCase]);

  const resetTrackingState = useCallback(
    async (notifyWorker = true) => {
      streamSessionIdRef.current = createStreamSessionId();
      trailsMapRef.current.clear();
      setMotionTrails(new Map());
      if (notifyWorker && selectedModelId) {
        await resetTrackerUseCase.execute(selectedModelId).catch(() => undefined);
      }
    },
    [resetTrackerUseCase, selectedModelId],
  );

  const resetLiveCounters = useCallback(() => {
    countWindowRef.current = [];
    uniqueTracksRef.current.clear();
    trailsMapRef.current.clear();
    frameCounterRef.current = 0;
    lastDetectTimestampRef.current = 0;
    setDetections([]);
    setMotionTrails(new Map());
    setTimeline([]);
    setMetrics({
      currentCount: 0,
      smoothedCount: 0,
      roiCount: null,
      peakCount: 0,
      uniqueTrackCount: 0,
      avgConfidence: 0,
      lastInferenceMs: 0,
      effectiveFps: 0,
      sampledFrames: 0,
    });
  }, []);

  const selectLocalFile = useCallback(
    (file: File) => {
      if (activeVideo?.isObjectUrl) {
        URL.revokeObjectURL(activeVideo.url);
      }
      const objectUrl = URL.createObjectURL(file);
      setActiveVideo({
        name: file.name,
        url: objectUrl,
        sourceType: "LOCAL_FILE",
        isObjectUrl: true,
      });
      setIsPlaying(false);
      setCurrentTimeSec(0);
      setInferenceError(null);
      resetLiveCounters();
      void resetTrackingState(true);
    },
    [activeVideo, resetLiveCounters, resetTrackingState],
  );

  const selectPresetVideo = useCallback(
    (preset: PresetVideoEntity) => {
      if (activeVideo?.isObjectUrl) {
        URL.revokeObjectURL(activeVideo.url);
      }
      setActiveVideo({
        name: preset.filename,
        url: preset.streamUrl,
        sourceType: "SERVER_PRESET",
        isObjectUrl: false,
      });
      setIsPlaying(false);
      setCurrentTimeSec(0);
      setInferenceError(null);
      resetLiveCounters();
      void resetTrackingState(true);
    },
    [activeVideo, resetLiveCounters, resetTrackingState],
  );

  const handleSelectModel = useCallback(
    (modelId: string) => {
      setSelectedModelId(modelId);
      const found = models.find((m) => m.id === modelId);
      if (found) {
        setConfThreshold(found.recommendedConf);
        setIouThreshold(found.recommendedIou);
      }
      void resetTrackingState(true);
    },
    [models, resetTrackingState],
  );

  const captureCurrentVideoBlob = useCallback(async (): Promise<Blob | null> => {
    const video = videoRef.current;
    if (!video || video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }

    let canvas = captureCanvasRef.current;
    if (!canvas) {
      canvas = document.createElement("canvas");
      captureCanvasRef.current = canvas;
    }

    const maxDim = Math.max(DETECTOR_DEFAULTS.maxCaptureWidth, imgsz);
    const scale = Math.min(
      1,
      maxDim / Math.max(video.videoWidth, video.videoHeight),
    );
    const targetWidth = Math.max(2, Math.round(video.videoWidth * scale));
    const targetHeight = Math.max(2, Math.round(video.videoHeight * scale));
    if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
      canvas.width = targetWidth;
      canvas.height = targetHeight;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }
    ctx.drawImage(video, 0, 0, targetWidth, targetHeight);

    return new Promise<Blob | null>((resolveBlob) => {
      canvas?.toBlob(
        (blob) => resolveBlob(blob),
        "image/jpeg",
        DETECTOR_DEFAULTS.jpegQuality,
      );
    });
  }, [imgsz]);

  const processPredictionResult = useCallback(
    (result: FrameDetectionResultEntity, videoTimestampSec: number) => {
      setDetections(result.detections);
      setInferenceError(null);

      const roi = activeRoiRef.current;
      const roiCount =
        roi && roi.length >= 3
          ? result.detections.filter((box) => isBoxInsideRoi(box, roi)).length
          : null;

      countWindowRef.current.push(result.count);
      if (countWindowRef.current.length > 30) {
        countWindowRef.current.shift();
      }
      const smoothed = computeMovingAverage(
        countWindowRef.current,
        DETECTOR_DEFAULTS.smoothingWindow,
      );

      const activeTrackIds: number[] = [];
      let confSum = 0;
      let minConf = 1;
      let maxConf = 0;
      let lowConfCount = 0;
      const lowConfCutoff = confThreshold + DETECTOR_DEFAULTS.lowConfidenceMargin;

      for (const box of result.detections) {
        confSum += box.confidence;
        if (box.confidence < minConf) minConf = box.confidence;
        if (box.confidence > maxConf) maxConf = box.confidence;
        if (box.confidence <= lowConfCutoff) lowConfCount += 1;

        if (box.trackId !== null) {
          activeTrackIds.push(box.trackId);
          uniqueTracksRef.current.add(box.trackId);
          const center = getBoxCenter(box);
          const history = trailsMapRef.current.get(box.trackId) ?? [];
          history.push(center);
          if (history.length > DETECTOR_DEFAULTS.trailMaxPoints) {
            history.shift();
          }
          trailsMapRef.current.set(box.trackId, history);
        }
      }

      // Prune stale tracks not seen recently if map grows large
      if (trailsMapRef.current.size > 150) {
        const activeSet = new Set(activeTrackIds);
        for (const key of trailsMapRef.current.keys()) {
          if (!activeSet.has(key)) {
            trailsMapRef.current.delete(key);
          }
        }
      }
      setMotionTrails(new Map(trailsMapRef.current));

      const avgConf =
        result.detections.length > 0 ? confSum / result.detections.length : 0;
      const nowMs = performance.now();
      const deltaSec =
        lastDetectTimestampRef.current > 0
          ? (nowMs - lastDetectTimestampRef.current) / 1000
          : 0;
      lastDetectTimestampRef.current = nowMs;
      const effFps = deltaSec > 0 ? Math.min(60, 1 / deltaSec) : 0;

      frameCounterRef.current += 1;
      const currentFrameIdx = Math.round(videoTimestampSec * 30);

      setMetrics((prev) => ({
        currentCount: result.count,
        smoothedCount: smoothed,
        roiCount,
        peakCount: Math.max(prev.peakCount, result.count),
        uniqueTrackCount: uniqueTracksRef.current.size,
        avgConfidence: avgConf,
        lastInferenceMs: result.inferenceMs,
        effectiveFps: effFps,
        sampledFrames: frameCounterRef.current,
      }));

      setTimeline((prev) => {
        const next: TimelinePoint = {
          timestampSec: videoTimestampSec,
          totalCount: result.count,
          roiCount,
        };
        const updated = [...prev, next];
        return updated.length > 600 ? updated.slice(updated.length - 600) : updated;
      });

      if (activeSessionRef.current) {
        sampleBufferRef.current.push({
          frameIndex: currentFrameIdx,
          videoTimestampSec,
          totalCount: result.count,
          roiCount,
          smoothedCount: smoothed,
          activeTrackIds,
          avgConfidence: Math.round(avgConf * 10000) / 10000,
          minConfidence: result.detections.length > 0 ? minConf : 0,
          maxConfidence: result.detections.length > 0 ? maxConf : 0,
          lowConfidenceCount: lowConfCount,
          inferenceMs: result.inferenceMs,
          detections: result.detections,
        });
        if (sampleBufferRef.current.length >= DETECTOR_DEFAULTS.sampleBatchFlushSize) {
          void flushSampleBuffer();
        }
      }
    },
    [confThreshold, flushSampleBuffer],
  );

  const runSingleDetection = useCallback(async () => {
    if (inFlightRef.current || !selectedModelId || !videoRef.current) {
      return;
    }
    const video = videoRef.current;
    if (video.readyState < 2) {
      return;
    }

    const capturedTimestamp = video.currentTime;
    const blob = await captureCurrentVideoBlob();
    if (!blob) {
      return;
    }

    inFlightRef.current = true;
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await detectFrameUseCase.execute(
        {
          imageBlob: blob,
          modelId: selectedModelId,
          conf: confThreshold,
          iou: iouThreshold,
          imgsz,
          trackerEnabled,
          streamSessionId: streamSessionIdRef.current,
        },
        controller.signal,
      );
      processPredictionResult(result, capturedTimestamp);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
      setInferenceError(
        error instanceof Error ? error.message : "Frame inference failed",
      );
    } finally {
      inFlightRef.current = false;
    }
  }, [
    captureCurrentVideoBlob,
    confThreshold,
    detectFrameUseCase,
    imgsz,
    iouThreshold,
    processPredictionResult,
    selectedModelId,
    trackerEnabled,
  ]);

  // Continuous backpressure-safe loop while video is playing
  useEffect(() => {
    if (!isPlaying || !activeVideo || !selectedModelId) {
      return;
    }
    const intervalMs = Math.max(50, Math.round(1000 / targetFps));
    const timer = window.setInterval(() => {
      if (!inFlightRef.current) {
        void runSingleDetection();
      }
    }, intervalMs);

    return () => {
      window.clearInterval(timer);
    };
  }, [activeVideo, isPlaying, runSingleDetection, selectedModelId, targetFps]);

  // Video event handlers
  const handleLoadedMetadata = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    setVideoDurationSec(Number.isFinite(video.duration) ? video.duration : 0);
    setVideoResolution({
      width: video.videoWidth,
      height: video.videoHeight,
    });
    video.playbackRate = playbackRate;
    // Trigger initial frame preview detection
    window.setTimeout(() => {
      void runSingleDetection();
    }, 150);
  }, [playbackRate, runSingleDetection]);

  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    setCurrentTimeSec(video.currentTime);
    lastVideoTimeRef.current = video.currentTime;
  }, []);

  const handlePlay = useCallback(() => {
    setIsPlaying(true);
  }, []);

  const handlePause = useCallback(() => {
    setIsPlaying(false);
    void flushSampleBuffer();
  }, [flushSampleBuffer]);

  const handleSeeked = useCallback(() => {
    const video = videoRef.current;
    if (!video) {
      return;
    }
    const jump = Math.abs(video.currentTime - lastVideoTimeRef.current);
    lastVideoTimeRef.current = video.currentTime;
    setCurrentTimeSec(video.currentTime);
    if (jump > 0.5) {
      void resetTrackingState(true);
    }
    if (video.paused) {
      void runSingleDetection();
    }
  }, [resetTrackingState, runSingleDetection]);

  const seekToTimestamp = useCallback(
    (timestampSec: number) => {
      const video = videoRef.current;
      if (!video) {
        return;
      }
      const clamped = Math.max(0, Math.min(video.duration || timestampSec, timestampSec));
      video.currentTime = clamped;
      setCurrentTimeSec(clamped);
    },
    [],
  );

  const stepFrame = useCallback(
    (direction: -1 | 1) => {
      const video = videoRef.current;
      if (!video) {
        return;
      }
      video.pause();
      const nextTime = Math.max(
        0,
        Math.min(
          video.duration || 0,
          video.currentTime + direction * DETECTOR_TEXT_CONSTANTS.frameStepSeconds,
        ),
      );
      video.currentTime = nextTime;
    },
    [],
  );

  const changePlaybackRate = useCallback((rate: number) => {
    setPlaybackRate(rate);
    if (videoRef.current) {
      videoRef.current.playbackRate = rate;
    }
  }, []);

  // ROI polygon controls
  const startDrawingRoi = useCallback(() => {
    setIsDrawingRoi(true);
    setDraftRoiPoints([]);
  }, []);

  const addDraftRoiPoint = useCallback((point: NormalizedPoint) => {
    setDraftRoiPoints((prev) => [...prev, point]);
  }, []);

  const finishDrawingRoi = useCallback(() => {
    if (draftRoiPoints.length >= 3) {
      setActiveRoiPolygon(draftRoiPoints);
      setActiveRoiPresetId(null);
      setIsDrawingRoi(false);
      setDraftRoiPoints([]);
      if (activeSessionRef.current) {
        void updateSessionUseCase.execute(activeSessionRef.current.id, {
          roiPolygon: draftRoiPoints,
          roiPresetId: null,
        });
      }
    }
  }, [draftRoiPoints, updateSessionUseCase]);

  const cancelDrawingRoi = useCallback(() => {
    setIsDrawingRoi(false);
    setDraftRoiPoints([]);
  }, []);

  const clearRoi = useCallback(() => {
    setActiveRoiPolygon(null);
    setActiveRoiPresetId(null);
    setIsDrawingRoi(false);
    setDraftRoiPoints([]);
  }, []);

  const saveRoiPreset = useCallback(
    async (name: string) => {
      if (!activeRoiPolygon || activeRoiPolygon.length < 3 || !name.trim()) {
        return;
      }
      const created = await createRoiPresetUseCase.execute({
        name: name.trim(),
        videoName: activeVideo?.name ?? null,
        polygon: activeRoiPolygon,
      });
      setRoiPresets((prev) => [created, ...prev]);
      setActiveRoiPresetId(created.id);
    },
    [activeRoiPolygon, activeVideo, createRoiPresetUseCase],
  );

  const loadRoiPreset = useCallback(
    (presetId: string) => {
      const preset = roiPresets.find((p) => p.id === presetId);
      if (!preset) {
        return;
      }
      setActiveRoiPolygon(preset.polygon);
      setActiveRoiPresetId(preset.id);
      setIsDrawingRoi(false);
      setDraftRoiPoints([]);
    },
    [roiPresets],
  );

  const deleteRoiPreset = useCallback(
    async (presetId: string) => {
      await deleteRoiPresetUseCase.execute(presetId);
      setRoiPresets((prev) => prev.filter((p) => p.id !== presetId));
      if (activeRoiPresetId === presetId) {
        setActiveRoiPresetId(null);
      }
    },
    [activeRoiPresetId, deleteRoiPresetUseCase],
  );

  // Session recording controls
  const startRecordingSession = useCallback(async () => {
    if (!activeVideo || !selectedModel) {
      return;
    }
    setIsSavingSession(true);
    try {
      const defaultTitle = `${DETECTOR_TEXT_CONSTANTS.defaultSessionPrefix} — ${selectedModel.runDir}`;
      const created = await createSessionUseCase.execute({
        title: sessionTitleInput.trim() || defaultTitle,
        modelId: selectedModel.id,
        modelName: selectedModel.name,
        videoName: activeVideo.name,
        videoSourceType: activeVideo.sourceType,
        videoDurationSec,
        videoWidth: videoResolution.width,
        videoHeight: videoResolution.height,
        confThreshold,
        iouThreshold,
        imgsz,
        targetFps,
        trackerEnabled,
        roiPresetId: activeRoiPresetId,
        roiPolygon: activeRoiPolygon,
        notes: null,
      });
      sampleBufferRef.current = [];
      setActiveSession(created);
      setInferenceError(null);
    } catch (error) {
      setInferenceError(
        error instanceof Error ? error.message : "Failed to start recording session",
      );
    } finally {
      setIsSavingSession(false);
    }
  }, [
    activeRoiPolygon,
    activeRoiPresetId,
    activeVideo,
    confThreshold,
    createSessionUseCase,
    imgsz,
    iouThreshold,
    selectedModel,
    sessionTitleInput,
    targetFps,
    trackerEnabled,
    videoDurationSec,
    videoResolution.height,
    videoResolution.width,
  ]);

  const stopRecordingSession = useCallback(async () => {
    const session = activeSessionRef.current;
    if (!session) {
      return;
    }
    setIsSavingSession(true);
    try {
      await flushSampleBuffer();
      await updateSessionUseCase.execute(session.id, { status: "COMPLETED" });
      setActiveSession(null);
    } catch (error) {
      setInferenceError(
        error instanceof Error ? error.message : "Failed to stop session",
      );
    } finally {
      setIsSavingSession(false);
    }
  }, [flushSampleBuffer, updateSessionUseCase]);

  // Accuracy audit spot-check with annotated snapshot
  const captureAnnotatedSnapshot = useCallback((): string | null => {
    const video = videoRef.current;
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      return null;
    }
    const maxW = 720;
    const scale = Math.min(1, maxW / video.videoWidth);
    const w = Math.round(video.videoWidth * scale);
    const h = Math.round(video.videoHeight * scale);
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return null;
    }

    ctx.drawImage(video, 0, 0, w, h);

    // Draw ROI polygon
    const roi = activeRoiRef.current;
    if (roi && roi.length >= 3) {
      ctx.save();
      ctx.beginPath();
      roi.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(pt.x * w, pt.y * h);
        else ctx.lineTo(pt.x * w, pt.y * h);
      });
      ctx.closePath();
      ctx.fillStyle = "rgba(16, 185, 129, 0.14)";
      ctx.fill();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Draw bounding boxes
    ctx.font = "11px monospace";
    for (const det of detections) {
      const inRoi = roi && roi.length >= 3 ? isBoxInsideRoi(det, roi) : true;
      const x = det.x1 * w;
      const y = det.y1 * h;
      const bw = (det.x2 - det.x1) * w;
      const bh = (det.y2 - det.y1) * h;
      ctx.strokeStyle = inRoi ? "#34d399" : "#94a3b8";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y, bw, bh);
      const label =
        det.trackId !== null
          ? `#${det.trackId} ${(det.confidence * 100).toFixed(0)}%`
          : `${(det.confidence * 100).toFixed(0)}%`;
      ctx.fillStyle = inRoi ? "rgba(6, 78, 59, 0.85)" : "rgba(30, 41, 59, 0.85)";
      const textWidth = ctx.measureText(label).width;
      ctx.fillRect(x, Math.max(0, y - 14), textWidth + 6, 14);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(label, x + 3, Math.max(11, y - 3));
    }

    return canvas.toDataURL("image/jpeg", 0.78);
  }, [detections]);

  const openAuditModal = useCallback(() => {
    if (!activeSessionRef.current || !videoRef.current) {
      return;
    }
    videoRef.current.pause();
    const roi = activeRoiRef.current;
    const roiCount =
      roi && roi.length >= 3
        ? detections.filter((box) => isBoxInsideRoi(box, roi)).length
        : null;
    const ts = videoRef.current.currentTime;
    setAuditDraft({
      frameIndex: Math.round(ts * 30),
      videoTimestampSec: ts,
      predictedCount: detections.length,
      predictedRoiCount: roiCount,
      snapshotBase64: captureAnnotatedSnapshot(),
    });
  }, [captureAnnotatedSnapshot, detections]);

  const closeAuditModal = useCallback(() => {
    setAuditDraft(null);
  }, []);

  const submitAudit = useCallback(
    async (payload: AuditSubmissionPayload, savedMessage: string) => {
      const session = activeSessionRef.current;
      if (!session || !auditDraft) {
        return;
      }
      setIsSavingAudit(true);
      try {
        const result = await addAccuracyAuditUseCase.execute(session.id, {
          frameIndex: auditDraft.frameIndex,
          videoTimestampSec: auditDraft.videoTimestampSec,
          predictedCount: auditDraft.predictedCount,
          predictedRoiCount: auditDraft.predictedRoiCount,
          truePositives: payload.truePositives,
          falsePositives: payload.falsePositives,
          falseNegatives: payload.falseNegatives,
          issueTags: payload.issueTags,
          note: payload.note.trim() || null,
          snapshotBase64: auditDraft.snapshotBase64,
        });
        setActiveSession(result.session);
        setAuditDraft(null);
        setToastMessage(savedMessage);
      } catch (error) {
        setInferenceError(
          error instanceof Error ? error.message : "Failed to save accuracy audit",
        );
      } finally {
        setIsSavingAudit(false);
      }
    },
    [addAccuracyAuditUseCase, auditDraft],
  );

  return {
    videoRef,
    isCheckingWorker,
    workerHealth,
    workerError,
    models,
    selectedModelId,
    selectedModel,
    presetVideos,
    roiPresets,
    confThreshold,
    setConfThreshold,
    iouThreshold,
    setIouThreshold,
    imgsz,
    setImgsz,
    targetFps,
    setTargetFps,
    trackerEnabled,
    setTrackerEnabled: (enabled: boolean) => {
      setTrackerEnabled(enabled);
      void resetTrackingState(true);
    },
    showMotionTrails,
    setShowMotionTrails,
    showLabels,
    setShowLabels,
    activeVideo,
    isPlaying,
    currentTimeSec,
    videoDurationSec,
    videoResolution,
    playbackRate,
    detections,
    motionTrails,
    timeline,
    metrics,
    inferenceError,
    isDrawingRoi,
    draftRoiPoints,
    activeRoiPolygon,
    activeRoiPresetId,
    activeSession,
    sessionTitleInput,
    setSessionTitleInput,
    isSavingSession,
    auditDraft,
    isSavingAudit,
    toastMessage,
    refreshEnvironment,
    selectLocalFile,
    selectPresetVideo,
    handleSelectModel,
    handleLoadedMetadata,
    handleTimeUpdate,
    handlePlay,
    handlePause,
    handleSeeked,
    seekToTimestamp,
    stepFrame,
    changePlaybackRate,
    runSingleDetection,
    resetTrackingState,
    startDrawingRoi,
    addDraftRoiPoint,
    finishDrawingRoi,
    cancelDrawingRoi,
    clearRoi,
    saveRoiPreset,
    loadRoiPreset,
    deleteRoiPreset,
    startRecordingSession,
    stopRecordingSession,
    openAuditModal,
    closeAuditModal,
    submitAudit,
  };
}
