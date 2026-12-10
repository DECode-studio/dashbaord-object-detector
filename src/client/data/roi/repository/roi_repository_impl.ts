import type {
  CreateRoiPresetParams,
  RoiPresetEntity,
} from "@/client/domain/roi/entity/roi_entity";
import type { RoiRepository } from "@/client/domain/roi/repository/roi_repository";
import type { RoiRemoteDataSource } from "../data_source/roi_data_source";

export class RoiRepositoryImpl implements RoiRepository {
  constructor(private readonly dataSource: RoiRemoteDataSource) {}

  async listPresets(videoName?: string): Promise<ReadonlyArray<RoiPresetEntity>> {
    const response = await this.dataSource.listPresets(videoName);
    return response.presets.map((preset) => ({
      id: preset.id,
      name: preset.name,
      videoName: preset.videoName,
      polygon: preset.polygon,
      createdAt: preset.createdAt,
      updatedAt: preset.updatedAt,
    }));
  }

  async createPreset(params: CreateRoiPresetParams): Promise<RoiPresetEntity> {
    const response = await this.dataSource.createPreset(params);
    return response.preset;
  }

  deletePreset(id: string): Promise<void> {
    return this.dataSource.deletePreset(id);
  }
}
