"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type {
  LabelingSuggestionEntity,
  LabelingDatasetEntity,
  LabelingFrameEntity,
  YoloBoxEntity,
} from "@/client/domain/labeling/entity/labeling_entity";
import type { ModelCheckpointEntity } from "@/client/domain/model/entity/model_entity";
import { ALLOWED_IMGSZ_OPTIONS } from "@/core/constants/detector-defaults";
import { DI_TOKENS, getService } from "@/core/di/container";

export interface LabelingViewModel {
  readonly datasets: ReadonlyArray<LabelingDatasetEntity>;
  readonly activeDataset: LabelingDatasetEntity | null;
  readonly activeGroupId: string;
  readonly frames: ReadonlyArray<LabelingFrameEntity>;
  readonly activeFrame: LabelingFrameEntity | null;
  readonly activeFrameIndex: number;
  readonly annotations: ReadonlyArray<YoloBoxEntity>;
  readonly suggestions: ReadonlyArray<LabelingSuggestionEntity>;
  readonly assistModels: ReadonlyArray<ModelCheckpointEntity>;
  readonly selectedAssistModelIds: ReadonlyArray<string>;
  readonly assistCurrentModelName: string;
  readonly assistLoading: boolean;
  readonly assistError: string;
  readonly assistInferenceMs: number | null;
  readonly selectedBoxIndex: number;
  readonly isLoading: boolean;
  readonly isSaving: boolean;
  readonly isDirty: boolean;
  readonly notice: string;
  readonly error: string;
  readonly setDatasetId: (id: string) => void;
  readonly setGroupId: (id: string) => void;
  readonly setFrameIndex: (index: number) => void;
  readonly setSelectedBoxIndex: (index: number) => void;
  readonly setAnnotations: (boxes: ReadonlyArray<YoloBoxEntity>) => void;
  readonly toggleAssistModel: (modelId: string) => void;
  readonly deleteSelectedBox: () => void;
  readonly runAssist: (confidence: number) => Promise<void>;
  readonly acceptSuggestion: (index: number) => void;
  readonly acceptAllSuggestions: () => void;
  readonly clearSuggestions: () => void;
  readonly saveFrame: () => Promise<void>;
}

export function useLabeling(): LabelingViewModel {
  const useCase = getService(DI_TOKENS.LabelingUseCase);
  const getModelsUseCase = getService(DI_TOKENS.GetModelsUseCase);
  const detectFrameUseCase = getService(DI_TOKENS.DetectFrameUseCase);
  const [datasets, setDatasets] = useState<ReadonlyArray<LabelingDatasetEntity>>([]);
  const [datasetId, setDatasetIdState] = useState("");
  const [groupId, setGroupIdState] = useState("");
  const [frames, setFrames] = useState<ReadonlyArray<LabelingFrameEntity>>([]);
  const [frameIndex, setFrameIndexState] = useState(0);
  const [annotations, setAnnotationsState] = useState<ReadonlyArray<YoloBoxEntity>>([]);
  const [suggestions, setSuggestions] = useState<ReadonlyArray<LabelingSuggestionEntity>>([]);
  const [suggestionFrameKey, setSuggestionFrameKey] = useState("");
  const [assistModels, setAssistModels] = useState<ReadonlyArray<ModelCheckpointEntity>>([]);
  const [selectedAssistModelIds, setSelectedAssistModelIds] = useState<ReadonlyArray<string>>([]);
  const [assistCurrentModelName, setAssistCurrentModelName] = useState("");
  const [assistLoading, setAssistLoading] = useState(false);
  const [assistLoadingFrameKey, setAssistLoadingFrameKey] = useState("");
  const [assistError, setAssistError] = useState("");
  const [assistInferenceMs, setAssistInferenceMs] = useState<number | null>(null);
  const assistRequestRef = useRef<AbortController | null>(null);
  const [selectedBoxIndex, setSelectedBoxIndex] = useState(-1);
  const [datasetsLoaded, setDatasetsLoaded] = useState(false);
  const [framesLoadedKey, setFramesLoadedKey] = useState("");
  const [detailLoadedKey, setDetailLoadedKey] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const activeDataset = datasets.find((item) => item.id === datasetId) ?? null;
  const activeFrame = frames[frameIndex] ?? null;
  const groupKey = datasetId && groupId ? `${datasetId}/${groupId}` : "";
  const frameKey = activeFrame ? `${groupKey}/${activeFrame.id}` : "";
  const isLoading = !datasetsLoaded || (!!groupKey && framesLoadedKey !== groupKey) || (!!frameKey && detailLoadedKey !== frameKey);
  const visibleSuggestions = useMemo(() => suggestionFrameKey === frameKey ? suggestions : [], [frameKey, suggestionFrameKey, suggestions]);
  const visibleAssistInferenceMs = suggestionFrameKey === frameKey ? assistInferenceMs : null;
  const visibleAssistLoading = assistLoading && assistLoadingFrameKey === frameKey;
  const selectedAssistModels = useMemo(
    () => assistModels.filter((model) => selectedAssistModelIds.includes(model.id)),
    [assistModels, selectedAssistModelIds],
  );

  useEffect(() => {
    let active = true;
    void getModelsUseCase.execute().then((models) => {
      if (!active) return;
      setAssistModels(models);
      const preferredModel = models.find((item) => item.isDefault) ?? models[0];
      setSelectedAssistModelIds(preferredModel ? [preferredModel.id] : []);
      if (models.length === 0) setAssistError("Tidak ada checkpoint YOLO yang ditemukan di crowd-models.");
    }).catch((cause: unknown) => {
      if (!active) return;
      setAssistError(cause instanceof Error ? cause.message : "Gagal memuat model bantuan.");
    });
    return () => { active = false; };
  }, [getModelsUseCase]);

  useEffect(() => {
    assistRequestRef.current?.abort();
    return () => assistRequestRef.current?.abort();
  }, [frameKey]);

  useEffect(() => {
    let active = true;
    void useCase.listDatasets().then((items) => {
      if (!active) return;
      const query = typeof window === "undefined" ? null : new URLSearchParams(window.location.search);
      const requestedDataset = items.find((item) => item.id === query?.get("dataset")) ?? items[0];
      const requestedGroup = requestedDataset?.groups.find((item) => item.id === query?.get("group")) ?? requestedDataset?.groups[0];
      setDatasets(items);
      setDatasetIdState(requestedDataset?.id ?? "");
      setGroupIdState(requestedGroup?.id ?? "");
      setDatasetsLoaded(true);
      setError("");
    }).catch((cause: unknown) => {
      if (!active) return;
      setError(cause instanceof Error ? cause.message : "Could not load datasets");
      setDatasetsLoaded(true);
    });
    return () => { active = false; };
  }, [useCase]);

  useEffect(() => {
    let active = true;
    if (!groupKey) return () => { active = false; };
    void useCase.listFrames(datasetId, groupId).then((items) => {
      if (!active) return;
      setFrames(items);
      const requestedFrameId = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("frame");
      const requestedFrameIndex = items.findIndex((item) => item.id === requestedFrameId);
      setFrameIndexState((current) => requestedFrameIndex >= 0 ? requestedFrameIndex : Math.min(current, Math.max(items.length - 1, 0)));
      setFramesLoadedKey(groupKey);
      setError("");
    }).catch((cause: unknown) => {
      if (!active) return;
      setFrames([]);
      setFrameIndexState(0);
      setFramesLoadedKey(groupKey);
      setError(cause instanceof Error ? cause.message : "Could not load frames");
    });
    return () => { active = false; };
  }, [datasetId, groupId, groupKey, useCase]);

  useEffect(() => {
    let active = true;
    if (!activeFrame || !frameKey) return () => { active = false; };
    void useCase.getFrame(datasetId, groupId, activeFrame.id).then((detail) => {
      if (!active) return;
      setAnnotationsState(detail.annotations);
      setSelectedBoxIndex(-1);
      setIsDirty(false);
      setDetailLoadedKey(frameKey);
      setError("");
    }).catch((cause: unknown) => {
      if (!active) return;
      setAnnotationsState([]);
      setSelectedBoxIndex(-1);
      setIsDirty(false);
      setDetailLoadedKey(frameKey);
      setError(cause instanceof Error ? cause.message : "Could not load frame labels");
    });
    return () => { active = false; };
  }, [activeFrame, datasetId, frameKey, groupId, useCase]);

  const setDatasetId = useCallback((nextId: string) => {
    const nextDataset = datasets.find((item) => item.id === nextId);
    setDatasetIdState(nextId);
    setGroupIdState(nextDataset?.groups[0]?.id ?? "");
    setFrameIndexState(0);
    setFrames([]); setFramesLoadedKey(""); setDetailLoadedKey("");
    setAnnotationsState([]);
    setSelectedBoxIndex(-1);
    setIsDirty(false);
    setNotice("");
  }, [datasets]);

  const setGroupId = useCallback((nextId: string) => {
    setGroupIdState(nextId);
    setFrameIndexState(0);
    setFrames([]); setFramesLoadedKey(""); setDetailLoadedKey("");
    setAnnotationsState([]);
    setSelectedBoxIndex(-1);
    setIsDirty(false);
    setNotice("");
  }, []);

  const setFrameIndex = useCallback((nextIndex: number) => {
    if (frameIndex !== nextIndex) {
      setAnnotationsState([]);
      setSelectedBoxIndex(-1);
      setIsDirty(false);
      setNotice("");
    }
    setFrameIndexState(Math.max(0, Math.min(nextIndex, Math.max(frames.length - 1, 0))));
  }, [frameIndex, frames.length]);

  const setAnnotations = useCallback((boxes: ReadonlyArray<YoloBoxEntity>) => {
    setAnnotationsState(boxes);
    setIsDirty(true);
    setNotice("");
  }, []);

  const deleteSelectedBox = useCallback(() => {
    if (selectedBoxIndex < 0) return;
    setAnnotations(annotations.filter((_, index) => index !== selectedBoxIndex));
    setSelectedBoxIndex(-1);
  }, [annotations, selectedBoxIndex, setAnnotations]);

  const toggleAssistModel = useCallback((modelId: string) => {
    assistRequestRef.current?.abort();
    setSelectedAssistModelIds((current) => current.includes(modelId)
      ? current.filter((id) => id !== modelId)
      : [...current, modelId]);
    setSuggestions([]);
    setSuggestionFrameKey("");
    setAssistInferenceMs(null);
  }, []);

  const runAssist = useCallback(async (confidence: number) => {
    if (!activeFrame) return;
    if (selectedAssistModels.length === 0) {
      setAssistError("Pilih minimal satu model untuk dibandingkan.");
      return;
    }
    const controller = new AbortController();
    assistRequestRef.current?.abort();
    assistRequestRef.current = controller;
    setAssistLoading(true);
    setAssistLoadingFrameKey(frameKey);
    setAssistError("");
    setSuggestions([]);
    setSuggestionFrameKey(frameKey);
    setAssistInferenceMs(null);
    try {
      const imageResponse = await fetch(activeFrame.imageUrl, { signal: controller.signal, cache: "no-store" });
      if (!imageResponse.ok) throw new Error(`Gagal memuat frame untuk deteksi (${imageResponse.status}).`);
      const imageBlob = await imageResponse.blob();
      const suggestionsByModel: LabelingSuggestionEntity[] = [];
      let totalInferenceMs = 0;
      for (const [modelIndex, model] of selectedAssistModels.entries()) {
        if (controller.signal.aborted) return;
        setAssistCurrentModelName(model.name);
        const imgsz = ALLOWED_IMGSZ_OPTIONS.find((value) => value === model.trainedImgsz) ?? ALLOWED_IMGSZ_OPTIONS[0];
        const result = await detectFrameUseCase.execute({
          imageBlob,
          modelId: model.id,
          conf: confidence,
          iou: model.recommendedIou,
          imgsz,
          trackerEnabled: false,
          streamSessionId: "labeling-assistance",
        }, controller.signal);
        if (controller.signal.aborted) return;
        totalInferenceMs += result.inferenceMs;
        suggestionsByModel.push(...result.detections.map((detection) => ({
          classId: detection.classId,
          confidence: detection.confidence,
          cx: (detection.x1 + detection.x2) / 2,
          cy: (detection.y1 + detection.y2) / 2,
          width: detection.x2 - detection.x1,
          height: detection.y2 - detection.y1,
          modelId: model.id,
          modelName: model.name,
          modelIndex,
        })));
      }
      if (controller.signal.aborted) return;
      setSuggestions(suggestionsByModel);
      setAssistInferenceMs(totalInferenceMs);
    } catch (cause: unknown) {
      if (!controller.signal.aborted) setAssistError(cause instanceof Error ? cause.message : "Deteksi bantuan gagal.");
    } finally {
      if (assistRequestRef.current === controller) {
        setAssistLoading(false);
        setAssistCurrentModelName("");
        assistRequestRef.current = null;
      }
    }
  }, [activeFrame, detectFrameUseCase, frameKey, selectedAssistModels]);

  const acceptSuggestions = useCallback((indices: ReadonlyArray<number>) => {
    const accepted = indices.map((index) => visibleSuggestions[index]).filter((item): item is LabelingSuggestionEntity => item !== undefined);
    if (accepted.length === 0) return;
    const additions: ReadonlyArray<YoloBoxEntity> = accepted.map((box) => ({
      classId: box.classId, cx: box.cx, cy: box.cy, width: box.width, height: box.height,
    }));
    setAnnotationsState((current) => [...current, ...additions]);
    setSelectedBoxIndex(annotations.length);
    setIsDirty(true);
    setNotice("");
    const acceptedIndexes = new Set(indices);
    setSuggestions((current) => current.filter((_, index) => !acceptedIndexes.has(index)));
  }, [annotations.length, visibleSuggestions]);

  const acceptSuggestion = useCallback((index: number) => acceptSuggestions([index]), [acceptSuggestions]);
  const acceptAllSuggestions = useCallback(() => acceptSuggestions(visibleSuggestions.map((_, index) => index)), [acceptSuggestions, visibleSuggestions]);
  const clearSuggestions = useCallback(() => setSuggestions([]), []);

  const saveFrame = useCallback(async () => {
    if (!activeFrame || !datasetId || !groupId) return;
    setIsSaving(true); setError(""); setNotice("");
    try {
      await useCase.saveFrame(datasetId, groupId, activeFrame.id, annotations, true);
      setIsDirty(false);
      setNotice("saved");
      const refreshedFrames = await useCase.listFrames(datasetId, groupId);
      setFrames(refreshedFrames);
      setFramesLoadedKey(groupKey);
      setDetailLoadedKey(frameKey);
    } catch (cause: unknown) {
      setError(cause instanceof Error ? cause.message : "Could not save labels");
    } finally {
      setIsSaving(false);
    }
  }, [activeFrame, annotations, datasetId, frameKey, groupId, groupKey, useCase]);

  return useMemo(() => ({
    datasets, activeDataset, activeGroupId: groupId, frames, activeFrame,
    activeFrameIndex: frameIndex, annotations, suggestions: visibleSuggestions, assistModels,
    selectedAssistModelIds, assistCurrentModelName, assistLoading: visibleAssistLoading,
    assistError, assistInferenceMs: visibleAssistInferenceMs, selectedBoxIndex, isLoading, isSaving,
    isDirty, notice, error, setDatasetId, setGroupId, setFrameIndex,
    setSelectedBoxIndex, setAnnotations, deleteSelectedBox, toggleAssistModel, runAssist,
    acceptSuggestion, acceptAllSuggestions, clearSuggestions, saveFrame,
  }), [datasets, activeDataset, groupId, frames, activeFrame, frameIndex, annotations,
    visibleSuggestions, visibleAssistInferenceMs, assistModels, selectedAssistModelIds,
    assistCurrentModelName, visibleAssistLoading, assistError,
    selectedBoxIndex, isLoading, isSaving, isDirty, notice, error, setDatasetId,
    setGroupId, setFrameIndex, setAnnotations, deleteSelectedBox, toggleAssistModel, runAssist,
    acceptSuggestion, acceptAllSuggestions, clearSuggestions, saveFrame]);
}
