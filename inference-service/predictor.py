"""Warm YOLO26n + ByteTrack predictor running on AMD ROCm / CUDA or CPU."""

from __future__ import annotations

import threading
import time
from dataclasses import dataclass
from typing import Any

import cv2
import numpy as np
import torch
from ultralytics import YOLO

from model_registry import ModelMetadata, ModelRegistry


@dataclass(frozen=True)
class DetectionItem:
    x1: float
    y1: float
    x2: float
    y2: float
    confidence: float
    class_id: int
    class_name: str
    track_id: int | None

    def to_dict(self) -> dict[str, Any]:
        return {
            "x1": self.x1,
            "y1": self.y1,
            "x2": self.x2,
            "y2": self.y2,
            "confidence": self.confidence,
            "classId": self.class_id,
            "className": self.class_name,
            "trackId": self.track_id,
        }


@dataclass(frozen=True)
class PredictionOutput:
    model_id: str
    count: int
    inference_ms: float
    image_width: int
    image_height: int
    tracker_enabled: bool
    detections: list[DetectionItem]

    def to_dict(self) -> dict[str, Any]:
        return {
            "modelId": self.model_id,
            "count": self.count,
            "inferenceMs": self.inference_ms,
            "imageWidth": self.image_width,
            "imageHeight": self.image_height,
            "trackerEnabled": self.tracker_enabled,
            "detections": [item.to_dict() for item in self.detections],
        }


class WarmYoloPredictor:
    """Keeps YOLO checkpoints loaded in GPU VRAM and manages stateful ByteTrack per stream."""

    def __init__(self, registry: ModelRegistry) -> None:
        self._registry = registry
        self._lock = threading.Lock()
        self._models: dict[str, YOLO] = {}
        self._active_stream_by_model: dict[str, str] = {}
        self._gpu_available = bool(torch.cuda.is_available())
        self._device: str = "0" if self._gpu_available else "cpu"
        self._gpu_name: str | None = (
            torch.cuda.get_device_name(0) if self._gpu_available else None
        )

    @property
    def device(self) -> str:
        return self._device

    @property
    def gpu_available(self) -> bool:
        return self._gpu_available

    @property
    def gpu_name(self) -> str | None:
        return self._gpu_name

    @property
    def loaded_model_ids(self) -> list[str]:
        with self._lock:
            return list(self._models.keys())

    def _get_or_load_unlocked(self, meta: ModelMetadata) -> YOLO:
        cached = self._models.get(meta.id)
        if cached is not None:
            return cached
        model = YOLO(meta.weights_path)
        # Warm up weights on accelerator for both square and 5:4 thermal aspect ratio
        for height, width in ((meta.trained_imgsz, meta.trained_imgsz), (512, 640)):
            dummy = np.zeros((height, width, 3), dtype=np.uint8)
            model.predict(
                source=dummy,
                imgsz=meta.trained_imgsz,
                conf=meta.recommended_conf,
                device=self._device,
                verbose=False,
            )
        self._models[meta.id] = model
        return model

    def warmup_default(self) -> None:
        default_meta = self._registry.get_default()
        if default_meta is None:
            return
        with self._lock:
            self._get_or_load_unlocked(default_meta)

    def _reset_tracker_unlocked(self, model_id: str) -> None:
        model = self._models.get(model_id)
        if model is None:
            return
        predictor = getattr(model, "predictor", None)
        if predictor is not None:
            trackers = getattr(predictor, "trackers", None)
            if trackers:
                for tracker in trackers:
                    if hasattr(tracker, "reset"):
                        tracker.reset()
            model.predictor = None
        self._active_stream_by_model.pop(model_id, None)

    def reset_tracker(self, model_id: str | None = None) -> list[str]:
        with self._lock:
            target_ids = [model_id] if model_id else list(self._models.keys())
            reset_ids: list[str] = []
            for mid in target_ids:
                if mid in self._models:
                    self._reset_tracker_unlocked(mid)
                    reset_ids.append(mid)
            return reset_ids

    def predict_bytes(
        self,
        image_bytes: bytes,
        model_id: str,
        conf: float,
        iou: float,
        imgsz: int,
        tracker_enabled: bool,
        stream_session_id: str,
    ) -> PredictionOutput:
        meta = self._registry.get_by_id(model_id)
        if meta is None:
            raise KeyError(f"Model not found: {model_id}")

        buf = np.frombuffer(image_bytes, dtype=np.uint8)
        frame = cv2.imdecode(buf, cv2.IMREAD_COLOR)
        if frame is None or frame.size == 0:
            raise ValueError("Unable to decode image frame")

        height, width = int(frame.shape[0]), int(frame.shape[1])

        with self._lock:
            model = self._get_or_load_unlocked(meta)

            if tracker_enabled:
                prev_stream = self._active_stream_by_model.get(meta.id)
                if prev_stream is not None and prev_stream != stream_session_id:
                    self._reset_tracker_unlocked(meta.id)
                self._active_stream_by_model[meta.id] = stream_session_id

            t0 = time.perf_counter()
            if tracker_enabled:
                results = model.track(
                    source=frame,
                    conf=conf,
                    iou=iou,
                    imgsz=imgsz,
                    classes=[0],
                    device=self._device,
                    persist=True,
                    tracker="bytetrack.yaml",
                    verbose=False,
                )
            else:
                results = model.predict(
                    source=frame,
                    conf=conf,
                    iou=iou,
                    imgsz=imgsz,
                    classes=[0],
                    device=self._device,
                    verbose=False,
                )
            elapsed_ms = (time.perf_counter() - t0) * 1000.0

        detections: list[DetectionItem] = []
        if results and results[0].boxes is not None:
            boxes = results[0].boxes
            xyxy = boxes.xyxy.cpu().numpy()
            confs = boxes.conf.cpu().numpy()
            clss = boxes.cls.cpu().numpy()
            ids = boxes.id.cpu().numpy() if boxes.id is not None else None
            names = results[0].names or {0: "person"}

            for idx in range(len(xyxy)):
                x1_px, y1_px, x2_px, y2_px = xyxy[idx]
                cls_id = int(clss[idx])
                track_id = int(ids[idx]) if ids is not None else None
                detections.append(
                    DetectionItem(
                        x1=max(0.0, min(1.0, float(x1_px) / width)),
                        y1=max(0.0, min(1.0, float(y1_px) / height)),
                        x2=max(0.0, min(1.0, float(x2_px) / width)),
                        y2=max(0.0, min(1.0, float(y2_px) / height)),
                        confidence=round(float(confs[idx]), 4),
                        class_id=cls_id,
                        class_name=str(names.get(cls_id, "person")),
                        track_id=track_id,
                    )
                )

        return PredictionOutput(
            model_id=meta.id,
            count=len(detections),
            inference_ms=round(elapsed_ms, 2),
            image_width=width,
            image_height=height,
            tracker_enabled=tracker_enabled,
            detections=detections,
        )
