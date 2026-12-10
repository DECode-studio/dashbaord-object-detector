import { API_ROUTES } from "@/core/constants/api-routes";
import { apiClient } from "@/core/http-client/api-client";
import type { PresetVideosListApiModel } from "../model/video_model";

export class VideoRemoteDataSource {
  listPresetVideos(): Promise<PresetVideosListApiModel> {
    return apiClient.get<PresetVideosListApiModel>(API_ROUTES.videos);
  }
}
