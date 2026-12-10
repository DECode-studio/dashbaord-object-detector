import type {
  FrameDetectionRequestEntity,
  FrameDetectionResultEntity,
} from "../entity/inference_entity";
import type { InferenceRepository } from "../repository/inference_repository";

export class DetectFrameUseCase {
  constructor(private readonly repository: InferenceRepository) {}

  execute(
    request: FrameDetectionRequestEntity,
    signal?: AbortSignal,
  ): Promise<FrameDetectionResultEntity> {
    return this.repository.detectFrame(request, signal);
  }
}

export class ResetTrackerUseCase {
  constructor(private readonly repository: InferenceRepository) {}

  execute(modelId: string | null): Promise<ReadonlyArray<string>> {
    return this.repository.resetTracker(modelId);
  }
}
