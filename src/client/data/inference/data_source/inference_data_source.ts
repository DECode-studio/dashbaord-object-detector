import { API_ROUTES } from "@/core/constants/api-routes";
import { apiClient } from "@/core/http-client/api-client";
import type { FrameDetectionRequestEntity } from "@/client/domain/inference/entity/inference_entity";
import type {
  FrameDetectionApiModel,
  ResetTrackerApiModel,
} from "../model/inference_model";

export class InferenceRemoteDataSource {
  detectFrame(
    request: FrameDetectionRequestEntity,
    signal?: AbortSignal,
  ): Promise<FrameDetectionApiModel> {
    const formData = new FormData();
    formData.append("image", request.imageBlob, "frame.jpg");
    formData.append("modelId", request.modelId);
    formData.append("conf", String(request.conf));
    formData.append("iou", String(request.iou));
    formData.append("imgsz", String(request.imgsz));
    formData.append("trackerEnabled", String(request.trackerEnabled));
    formData.append("streamSessionId", request.streamSessionId);

    return apiClient.postFormData<FrameDetectionApiModel>(
      API_ROUTES.inferenceFrame,
      formData,
      { signal },
    );
  }

  resetTracker(modelId: string | null): Promise<ResetTrackerApiModel> {
    return apiClient.postJson<ResetTrackerApiModel, { readonly modelId: string | null }>(
      API_ROUTES.inferenceResetTracker,
      { modelId },
    );
  }
}
