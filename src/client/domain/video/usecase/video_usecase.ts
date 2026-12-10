import type { PresetVideoEntity } from "../entity/video_entity";
import type { VideoRepository } from "../repository/video_repository";

export class GetPresetVideosUseCase {
  constructor(private readonly repository: VideoRepository) {}

  execute(): Promise<ReadonlyArray<PresetVideoEntity>> {
    return this.repository.listPresetVideos();
  }
}
