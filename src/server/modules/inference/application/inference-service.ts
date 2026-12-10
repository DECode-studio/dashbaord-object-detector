import { BadRequestError } from "@/server/shared/errors/app-error";
import type {
  DetectFrameInput,
  FrameDetectionResultDto,
  InferenceGateway,
  ResetTrackerResultDto,
} from "../domain/inference-types";
import { HttpInferenceGateway } from "../infrastructure/inference-http-gateway";

const MAX_FRAME_BYTES = 8 * 1024 * 1024; // 8 MB safety limit

export class InferenceApplicationService {
  constructor(private readonly gateway: InferenceGateway) {}

  async detectFrame(input: DetectFrameInput): Promise<FrameDetectionResultDto> {
    if (input.imageBuffer.byteLength === 0) {
      throw new BadRequestError("Uploaded image frame is empty");
    }
    if (input.imageBuffer.byteLength > MAX_FRAME_BYTES) {
      throw new BadRequestError("Uploaded image frame exceeds 8 MB limit");
    }
    return this.gateway.predictFrame(input);
  }

  async resetTracker(modelId: string | null): Promise<ResetTrackerResultDto> {
    return this.gateway.resetTracker(modelId);
  }
}

export const inferenceApplicationService = new InferenceApplicationService(
  new HttpInferenceGateway(),
);
