"""FastAPI ROCm inference sidecar for YOLO26n thermal crowd counting."""

from __future__ import annotations

from contextlib import asynccontextmanager
from typing import Any

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from pydantic import BaseModel

from model_registry import ModelRegistry
from predictor import WarmYoloPredictor

registry = ModelRegistry()
predictor = WarmYoloPredictor(registry)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    predictor.warmup_default()
    yield


app = FastAPI(
    title="Thermal Crowd Counting ROCm Inference Sidecar",
    version="1.0.0",
    lifespan=lifespan,
)


class ResetTrackerRequest(BaseModel):
    model_id: str | None = None


@app.get("/health")
def health() -> dict[str, Any]:
    default_model = registry.get_default()
    return {
        "status": "ok",
        "device": predictor.device,
        "gpuAvailable": predictor.gpu_available,
        "gpuName": predictor.gpu_name,
        "loadedModels": predictor.loaded_model_ids,
        "defaultModelId": default_model.id if default_model else None,
    }


@app.get("/models")
def list_models() -> dict[str, Any]:
    models = registry.discover()
    return {
        "models": [
            {
                "id": m.id,
                "name": m.name,
                "runDir": m.run_dir,
                "relativePath": m.relative_path,
                "architecture": m.architecture,
                "datasetName": m.dataset_name,
                "trainedImgsz": m.trained_imgsz,
                "epochs": m.epochs,
                "recommendedConf": m.recommended_conf,
                "recommendedIou": m.recommended_iou,
                "map50": m.map50,
                "precision": m.precision,
                "recall": m.recall,
                "map50_95": m.map50_95,
                "isDefault": m.is_default,
            }
            for m in models
        ]
    }


@app.post("/predict")
async def predict_frame(
    image: UploadFile = File(...),
    model_id: str = Form(...),
    conf: float = Form(0.3033),
    iou: float = Form(0.5),
    imgsz: int = Form(640),
    tracker_enabled: bool = Form(True),
    stream_session_id: str = Form("default"),
) -> dict[str, Any]:
    if not (0.01 <= conf <= 1.0):
        raise HTTPException(status_code=422, detail="conf must be between 0.01 and 1.0")
    if not (0.05 <= iou <= 1.0):
        raise HTTPException(status_code=422, detail="iou must be between 0.05 and 1.0")
    if imgsz not in (320, 480, 640, 960, 1280):
        raise HTTPException(status_code=422, detail="imgsz must be one of 320, 480, 640, 960, 1280")

    raw = await image.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Empty image payload")

    try:
        output = predictor.predict_bytes(
            image_bytes=raw,
            model_id=model_id,
            conf=conf,
            iou=iou,
            imgsz=imgsz,
            tracker_enabled=tracker_enabled,
            stream_session_id=stream_session_id,
        )
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Inference failed: {exc}") from exc

    return output.to_dict()


@app.post("/tracker/reset")
def reset_tracker(body: ResetTrackerRequest) -> dict[str, Any]:
    reset_ids = predictor.reset_tracker(body.model_id)
    return {"resetModelIds": reset_ids}
