import type {
  CreateRoiPresetParams,
  RoiPresetEntity,
} from "../entity/roi_entity";
import type { RoiRepository } from "../repository/roi_repository";

export class GetRoiPresetsUseCase {
  constructor(private readonly repository: RoiRepository) {}

  execute(videoName?: string): Promise<ReadonlyArray<RoiPresetEntity>> {
    return this.repository.listPresets(videoName);
  }
}

export class CreateRoiPresetUseCase {
  constructor(private readonly repository: RoiRepository) {}

  execute(params: CreateRoiPresetParams): Promise<RoiPresetEntity> {
    return this.repository.createPreset(params);
  }
}

export class DeleteRoiPresetUseCase {
  constructor(private readonly repository: RoiRepository) {}

  execute(id: string): Promise<void> {
    return this.repository.deletePreset(id);
  }
}
