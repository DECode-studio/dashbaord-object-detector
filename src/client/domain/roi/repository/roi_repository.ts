import type {
  CreateRoiPresetParams,
  RoiPresetEntity,
} from "../entity/roi_entity";

export interface RoiRepository {
  listPresets(videoName?: string): Promise<ReadonlyArray<RoiPresetEntity>>;
  createPreset(params: CreateRoiPresetParams): Promise<RoiPresetEntity>;
  deletePreset(id: string): Promise<void>;
}
