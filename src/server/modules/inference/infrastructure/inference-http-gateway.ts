import { z } from "zod";
import { getServerEnv } from "@/server/shared/config/env";
import {
  BadRequestError,
  NotFoundError,
  UpstreamUnavailableError,
} from "@/server/shared/errors/app-error";
import { detectionBoxSchema } from "@/server/shared/validation/common-schemas";
import type {
  DetectFrameInput,
  FrameDetectionResultDto,
  InferenceGateway,
  ResetTrackerResultDto,
} from "../domain/inference-types";

const predictResponseSchema = z.object({
  modelId: z.string().min(1),
  count: z.number().int().min(0),
  inferenceMs: z.number().min(0),
  imageWidth: z.number().int().positive(),
  imageHeight: z.number().int().positive(),
  trackerEnabled: z.boolean(),
  detections: z.array(detectionBoxSchema),
});

const resetResponseSchema = z.object({
  resetModelIds: z.array(z.string()),
});

export class HttpInferenceGateway implements InferenceGateway {
  async predictFrame(input: DetectFrameInput): Promise<FrameDetectionResultDto> {
    const { INFERENCE_SERVICE_URL } = getServerEnv();
    const formData = new FormData();
    const bytes = new Uint8Array(input.imageBuffer);
    const blob = new Blob([bytes], { type: input.mimeType || "image/jpeg" });
    formData.append("image", blob, "frame.jpg");
    formData.append("model_id", input.modelId);
    formData.append("conf", String(input.conf));
    formData.append("iou", String(input.iou));
    formData.append("imgsz", String(input.imgsz));
    formData.append("tracker_enabled", String(input.trackerEnabled));
    formData.append("stream_session_id", input.streamSessionId);

    try {
      const response = await fetch(`${INFERENCE_SERVICE_URL}/predict`, {
        method: "POST",
        body: formData,
        cache: "no-store",
        signal: AbortSignal.timeout(30000),
      });

      if (response.status === 404) {
        throw new NotFoundError(`Model '${input.modelId}' not found on inference worker`);
      }
      if (response.status === 400 || response.status === 422) {
        const detail = await response.text();
        throw new BadRequestError(`Inference worker rejected frame: ${detail}`);
      }
      if (!response.ok) {
        const detail = await response.text();
        throw new UpstreamUnavailableError(
          `Inference worker failed (${response.status}): ${detail}`,
        );
      }

      const payload: unknown = await response.json();
      return predictResponseSchema.parse(payload);
    } catch (error) {
      if (
        error instanceof NotFoundError ||
        error instanceof BadRequestError ||
        error instanceof UpstreamUnavailableError
      ) {
        throw error;
      }
      throw new UpstreamUnavailableError(
        "Failed to reach Python ROCm inference worker",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async resetTracker(modelId: string | null): Promise<ResetTrackerResultDto> {
    const { INFERENCE_SERVICE_URL } = getServerEnv();
    try {
      const response = await fetch(`${INFERENCE_SERVICE_URL}/tracker/reset`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model_id: modelId }),
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        throw new UpstreamUnavailableError(
          `Tracker reset failed with status ${response.status}`,
        );
      }
      const payload: unknown = await response.json();
      return resetResponseSchema.parse(payload);
    } catch (error) {
      if (error instanceof UpstreamUnavailableError) {
        throw error;
      }
      throw new UpstreamUnavailableError(
        "Failed to reset tracker on Python ROCm inference worker",
        error instanceof Error ? error.message : String(error),
      );
    }
  }
}
