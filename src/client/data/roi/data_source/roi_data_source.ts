import { API_ROUTES } from "@/core/constants/api-routes";
import { apiClient } from "@/core/http-client/api-client";
import type { CreateRoiPresetParams } from "@/client/domain/roi/entity/roi_entity";
import type {
  RoiPresetListApiModel,
  RoiPresetSingleApiModel,
} from "../model/roi_model";

export class RoiRemoteDataSource {
  listPresets(videoName?: string): Promise<RoiPresetListApiModel> {
    const query = videoName ? `?videoName=${encodeURIComponent(videoName)}` : "";
    return apiClient.get<RoiPresetListApiModel>(`${API_ROUTES.roiPresets}${query}`);
  }

  createPreset(params: CreateRoiPresetParams): Promise<RoiPresetSingleApiModel> {
    return apiClient.postJson<RoiPresetSingleApiModel, CreateRoiPresetParams>(
      API_ROUTES.roiPresets,
      params,
    );
  }

  async deletePreset(id: string): Promise<void> {
    await apiClient.delete<{ readonly deleted: boolean }>(
      API_ROUTES.roiPresetById(id),
    );
  }
}
