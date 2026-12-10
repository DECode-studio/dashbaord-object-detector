import { z } from "zod";
import { getServerEnv } from "@/server/shared/config/env";
import { UpstreamUnavailableError } from "@/server/shared/errors/app-error";
import type {
  InferenceModelDto,
  ModelGateway,
  WorkerHealthDto,
} from "../domain/model-types";

const workerHealthResponseSchema = z.object({
  status: z.literal("ok"),
  device: z.string(),
  gpuAvailable: z.boolean(),
  gpuName: z.string().nullable(),
  loadedModels: z.array(z.string()),
  defaultModelId: z.string().nullable(),
});

const modelItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  runDir: z.string().min(1),
  relativePath: z.string().min(1),
  architecture: z.string().min(1),
  datasetName: z.string().min(1),
  trainedImgsz: z.number().int().positive(),
  epochs: z.number().int().positive(),
  recommendedConf: z.number().min(0).max(1),
  recommendedIou: z.number().min(0).max(1),
  map50: z.number().nullable(),
  precision: z.number().nullable(),
  recall: z.number().nullable(),
  map50_95: z.number().nullable(),
  isDefault: z.boolean(),
});

const modelsResponseSchema = z.object({
  models: z.array(modelItemSchema),
});

export class HttpModelGateway implements ModelGateway {
  async getHealth(): Promise<WorkerHealthDto> {
    const { INFERENCE_SERVICE_URL } = getServerEnv();
    try {
      const response = await fetch(`${INFERENCE_SERVICE_URL}/health`, {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(4000),
      });
      if (!response.ok) {
        throw new UpstreamUnavailableError(
          `Inference service health check failed with status ${response.status}`,
        );
      }
      const payload: unknown = await response.json();
      return workerHealthResponseSchema.parse(payload);
    } catch (error) {
      if (error instanceof UpstreamUnavailableError) {
        throw error;
      }
      throw new UpstreamUnavailableError(
        "Python ROCm inference service is unavailable",
        error instanceof Error ? error.message : String(error),
      );
    }
  }

  async listModels(): Promise<ReadonlyArray<InferenceModelDto>> {
    const { INFERENCE_SERVICE_URL } = getServerEnv();
    try {
      const response = await fetch(`${INFERENCE_SERVICE_URL}/models`, {
        method: "GET",
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        throw new UpstreamUnavailableError(
          `Inference service model listing failed with status ${response.status}`,
        );
      }
      const payload: unknown = await response.json();
      const parsed = modelsResponseSchema.parse(payload);
      return parsed.models;
    } catch (error) {
      if (error instanceof UpstreamUnavailableError) {
        throw error;
      }
      throw new UpstreamUnavailableError(
        "Unable to fetch models from Python ROCm inference service",
        error instanceof Error ? error.message : String(error),
      );
    }
  }
}
