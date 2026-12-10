import type {
  FrameDetectionRequestEntity,
  FrameDetectionResultEntity,
} from "@/client/domain/inference/entity/inference_entity";
import type { InferenceRepository } from "@/client/domain/inference/repository/inference_repository";
import type { InferenceRemoteDataSource } from "../data_source/inference_data_source";

export class InferenceRepositoryImpl implements InferenceRepository {
  constructor(private readonly dataSource: InferenceRemoteDataSource) {}

  async detectFrame(
    request: FrameDetectionRequestEntity,
    signal?: AbortSignal,
  ): Promise<FrameDetectionResultEntity> {
    const model = await this.dataSource.detectFrame(request, signal);
    return {
      modelId: model.modelId,
      count: model.count,
      inferenceMs: model.inferenceMs,
      imageWidth: model.imageWidth,
      imageHeight: model.imageHeight,
      trackerEnabled: model.trackerEnabled,
      detections: model.detections.map((item) => ({
        x1: item.x1,
        y1: item.y1,
        x2: item.x2,
        y2: item.y2,
        confidence: item.confidence,
        classId: item.classId,
        className: item.className,
        trackId: item.trackId,
      })),
    };
  }

  async resetTracker(modelId: string | null): Promise<ReadonlyArray<string>> {
    const response = await this.dataSource.resetTracker(modelId);
    return response.resetModelIds;
  }
}
