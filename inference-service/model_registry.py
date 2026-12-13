"""Auto-discover trained YOLO checkpoints and their evaluation metadata."""

from __future__ import annotations

import csv
import json
import os
import re
from dataclasses import asdict, dataclass
from pathlib import Path
from typing import Any

import yaml

PROJECT_ROOT = Path(__file__).resolve().parents[1]
DEFAULT_RUNS_ROOT = Path(
    os.environ.get("MODEL_RUNS_ROOT", str(PROJECT_ROOT / "crowd-models"))
)
# DEFAULT_PREFERRED_RUN = os.environ.get("DEFAULT_MODEL_RUN", "baseline.rZDHHr")
# DEFAULT_PREFERRED_RUN = os.environ.get("DEFAULT_MODEL_RUN", "combined.ijggcB")
# DEFAULT_PREFERRED_RUN = os.environ.get("DEFAULT_MODEL_RUN", "narada.yolo11.i")
DEFAULT_PREFERRED_RUN = os.environ.get("DEFAULT_MODEL_RUN", "narada.yolo11.ii")

@dataclass(frozen=True)
class ModelMetadata:
    id: str
    name: str
    run_dir: str
    relative_path: str
    weights_path: str
    architecture: str
    dataset_name: str
    trained_imgsz: int
    epochs: int
    recommended_conf: float
    recommended_iou: float
    map50: float | None
    precision: float | None
    recall: float | None
    map50_95: float | None
    is_default: bool

    def to_public_dict(self) -> dict[str, Any]:
        payload = asdict(self)
        payload.pop("weights_path", None)
        return payload


def _slugify(value: str) -> str:
    return re.sub(r"[^a-zA-Z0-9_-]+", "-", value).strip("-")


def _read_yaml_safe(path: Path) -> dict[str, Any]:
    if not path.is_file():
        return {}
    try:
        data = yaml.safe_load(path.read_text(encoding="utf-8"))
        return data if isinstance(data, dict) else {}
    except Exception:
        return {}


def _read_threshold_audit(run_dir: Path) -> tuple[float, float]:
    default_conf = 0.3033
    default_iou = 0.5
    candidates = sorted(run_dir.glob("confidence-audit*/thresholds.json"))
    if not candidates:
        return default_conf, default_iou
    try:
        data = json.loads(candidates[-1].read_text(encoding="utf-8"))
        conf = float(data.get("selected_confidence", default_conf))
        iou = float(data.get("iou", default_iou))
        return conf, iou
    except Exception:
        return default_conf, default_iou


def _read_metrics(run_dir: Path) -> tuple[float | None, float | None, float | None, float | None]:
    # Prefer held-out zenodo-test.log if present, fallback to last row of train/results.csv
    test_log = run_dir / "zenodo-test.log"
    if test_log.is_file():
        try:
            text = test_log.read_text(encoding="utf-8", errors="ignore")
            match = re.search(
                r"\{'metrics/precision\(B\)':\s*([0-9.eE+-]+).*?'metrics/recall\(B\)':\s*([0-9.eE+-]+).*?'metrics/mAP50\(B\)':\s*([0-9.eE+-]+).*?'metrics/mAP50-95\(B\)':\s*([0-9.eE+-]+)",
                text,
                flags=re.DOTALL,
            )
            if match:
                return (
                    round(float(match.group(3)), 4),
                    round(float(match.group(1)), 4),
                    round(float(match.group(2)), 4),
                    round(float(match.group(4)), 4),
                )
        except Exception:
            pass

    results_csv = run_dir / "train" / "results.csv"
    if results_csv.is_file():
        try:
            with results_csv.open("r", encoding="utf-8") as fh:
                rows = list(csv.DictReader(fh))
            if rows:
                best_row = max(
                    rows,
                    key=lambda r: float(r.get("metrics/mAP50(B)", r.get("   metrics/mAP50(B)", 0)) or 0),
                )
                normalized = {k.strip(): v.strip() for k, v in best_row.items() if k}
                map50 = float(normalized["metrics/mAP50(B)"]) if "metrics/mAP50(B)" in normalized else None
                prec = float(normalized["metrics/precision(B)"]) if "metrics/precision(B)" in normalized else None
                rec = float(normalized["metrics/recall(B)"]) if "metrics/recall(B)" in normalized else None
                map5095 = float(normalized["metrics/mAP50-95(B)"]) if "metrics/mAP50-95(B)" in normalized else None
                return (
                    round(map50, 4) if map50 is not None else None,
                    round(prec, 4) if prec is not None else None,
                    round(rec, 4) if rec is not None else None,
                    round(map5095, 4) if map5095 is not None else None,
                )
        except Exception:
            pass

    return None, None, None, None


class ModelRegistry:
    """Discovers and resolves trained YOLO checkpoints under runs_root."""

    def __init__(self, runs_root: Path = DEFAULT_RUNS_ROOT) -> None:
        self._runs_root = runs_root.resolve()

    def discover(self) -> list[ModelMetadata]:
        if not self._runs_root.is_dir():
            return []

        discovered: list[ModelMetadata] = []
        weight_files = sorted(self._runs_root.glob("**/weights/best.pt"))

        for weight_path in weight_files:
            if not weight_path.is_file() or weight_path.stat().st_size == 0:
                continue
            # Expected layout: <runs_root>/<run_name>/train/weights/best.pt
            train_dir = weight_path.parent.parent
            run_dir = train_dir.parent if train_dir.name == "train" else train_dir
            run_name = run_dir.name
            if run_name.startswith("smoke."):
                # Skip tiny 1-epoch smoke tests unless no other models exist
                continue

            args = _read_yaml_safe(train_dir / "args.yaml")
            arch = Path(str(args.get("model", "yolo26n.pt"))).stem
            data_path = str(args.get("data", ""))
            dataset_name = Path(data_path).parent.name if data_path else "thermal"
            trained_imgsz = int(args.get("imgsz", 640) or 640)
            epochs = int(args.get("epochs", 40) or 40)
            rec_conf, rec_iou = _read_threshold_audit(run_dir)
            map50, precision, recall, map50_95 = _read_metrics(run_dir)
            model_id = _slugify(run_name)
            rel_path = str(weight_path.relative_to(self._runs_root))

            discovered.append(
                ModelMetadata(
                    id=model_id,
                    name=f"{run_name} ({arch.upper()})",
                    run_dir=run_name,
                    relative_path=rel_path,
                    weights_path=str(weight_path.resolve()),
                    architecture=arch,
                    dataset_name=dataset_name,
                    trained_imgsz=trained_imgsz,
                    epochs=epochs,
                    recommended_conf=rec_conf,
                    recommended_iou=rec_iou,
                    map50=map50,
                    precision=precision,
                    recall=recall,
                    map50_95=map50_95,
                    is_default=run_name == DEFAULT_PREFERRED_RUN,
                )
            )

        # Ensure preferred default model is first; mark first as default if preferred not found
        discovered.sort(key=lambda m: (not m.is_default, m.run_dir))
        if discovered and not any(m.is_default for m in discovered):
            first = discovered[0]
            discovered[0] = ModelMetadata(**{**asdict(first), "is_default": True})
        return discovered

    def get_by_id(self, model_id: str) -> ModelMetadata | None:
        for model in self.discover():
            if model.id == model_id:
                return model
        return None

    def get_default(self) -> ModelMetadata | None:
        models = self.discover()
        return models[0] if models else None
