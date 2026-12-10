import type { PresetVideoEntity } from "../entity/video_entity";

export interface VideoRepository {
  listPresetVideos(): Promise<ReadonlyArray<PresetVideoEntity>>;
}
