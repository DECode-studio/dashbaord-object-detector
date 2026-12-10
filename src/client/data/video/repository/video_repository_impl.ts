import { API_ROUTES } from "@/core/constants/api-routes";
import type { PresetVideoEntity } from "@/client/domain/video/entity/video_entity";
import type { VideoRepository } from "@/client/domain/video/repository/video_repository";
import type { VideoRemoteDataSource } from "../data_source/video_data_source";

export class VideoRepositoryImpl implements VideoRepository {
  constructor(private readonly dataSource: VideoRemoteDataSource) {}

  async listPresetVideos(): Promise<ReadonlyArray<PresetVideoEntity>> {
    const response = await this.dataSource.listPresetVideos();
    return response.videos.map((item) => ({
      filename: item.filename,
      sizeBytes: item.sizeBytes,
      modifiedAt: item.modifiedAt,
      mimeType: item.mimeType,
      streamUrl: API_ROUTES.videoStream(item.filename),
    }));
  }
}
