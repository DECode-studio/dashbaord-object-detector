import type {
  PresetVideoDto,
  VideoFileHandle,
  VideoRepository,
} from "../domain/video-types";
import { LocalVideoRepository } from "../infrastructure/local-video-repository";

export class VideoApplicationService {
  constructor(private readonly repository: VideoRepository) {}

  async listPresetVideos(): Promise<ReadonlyArray<PresetVideoDto>> {
    return this.repository.listPresets();
  }

  async resolveVideoFile(filename: string): Promise<VideoFileHandle> {
    return this.repository.resolveFile(filename);
  }
}

export const videoApplicationService = new VideoApplicationService(
  new LocalVideoRepository(),
);
