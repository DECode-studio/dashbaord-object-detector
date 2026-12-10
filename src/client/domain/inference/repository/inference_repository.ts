import type {
  FrameDetectionRequestEntity,
  FrameDetectionResultEntity,
} from "../entity/inference_entity";

export interface InferenceRepository {
  detectFrame(
    request: FrameDetectionRequestEntity,
    signal?: AbortSignal,
  ): Promise<FrameDetectionResultEntity>;
  resetTracker(modelId: string | null): Promise<ReadonlyArray<string>>;
}
