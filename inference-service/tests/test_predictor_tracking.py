from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

import cv2
import numpy as np
import torch
from ultralytics.engine.results import Results

from predictor import WarmYoloPredictor


class FrameModel:
    def __init__(self, frames: list[list[list[float]]]) -> None:
        self.frames = iter(frames)
        self.confidences: list[float] = []

    def predict(self, *, source: np.ndarray, conf: float, **kwargs) -> list[Results]:
        self.confidences.append(conf)
        boxes = torch.tensor(next(self.frames), dtype=torch.float32).reshape(-1, 6)
        boxes = boxes[boxes[:, 4] >= conf]
        return [Results(source, path="frame.png", names={0: "person"}, boxes=boxes)]


class PredictorTrackingTests(TestCase):
    def make_predictor(self, frames: list[list[list[float]]]) -> WarmYoloPredictor:
        meta = SimpleNamespace(id="test")
        registry = SimpleNamespace(get_by_id=lambda model_id: meta)
        with patch("predictor.torch.cuda.is_available", return_value=False):
            predictor = WarmYoloPredictor(registry)
        self.model = FrameModel(frames)
        predictor._models["test"] = self.model
        ok, image = cv2.imencode(".png", np.zeros((128, 128, 3), dtype=np.uint8))
        self.assertTrue(ok)
        self.image = image.tobytes()
        return predictor

    def predict(self, predictor: WarmYoloPredictor, tracking: bool = True):
        return predictor.predict_bytes(self.image, "test", 0.30, 0.50, 640, tracking, "stream")

    def test_visible_yolo_detection_does_not_require_a_confirmed_track(self):
        predictor = self.make_predictor([
            [[10, 10, 30, 35, 0.85, 0]],
            [[90, 90, 110, 115, 0.80, 0]],
        ])
        self.assertIsNotNone(self.predict(predictor).detections[0].track_id)

        output = self.predict(predictor)
        self.assertEqual(output.count, 1)
        self.assertIsNone(output.detections[0].track_id)
        self.assertEqual(output.detections[0].x1, 90 / 128)

    def test_low_confidence_updates_tracking_without_appearing_in_count(self):
        predictor = self.make_predictor([
            [[10, 10, 30, 35, 0.85, 0]],
            [[11, 10, 31, 35, 0.18, 0]],
            [[12, 10, 32, 35, 0.80, 0]],
            [[13, 10, 33, 35, 0.80, 0]],
        ])
        track_id = self.predict(predictor).detections[0].track_id
        self.assertIsNotNone(track_id)
        self.assertEqual(self.predict(predictor).count, 0)
        self.assertEqual(self.predict(predictor).detections[0].track_id, track_id)
        self.assertIsNone(self.predict(predictor, tracking=False).detections[0].track_id)
        self.assertEqual(self.model.confidences, [0.10, 0.10, 0.10, 0.30])
