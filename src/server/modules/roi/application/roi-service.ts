import type {
  CreateRoiPresetInput,
  RoiPresetDto,
  RoiPresetRepository,
} from "../domain/roi-types";
import { PrismaRoiPresetRepository } from "../infrastructure/prisma-roi-repository";

export class RoiPresetApplicationService {
  constructor(private readonly repository: RoiPresetRepository) {}

  async listPresets(videoName?: string): Promise<ReadonlyArray<RoiPresetDto>> {
    return this.repository.list(videoName);
  }

  async createPreset(input: CreateRoiPresetInput): Promise<RoiPresetDto> {
    return this.repository.create(input);
  }

  async deletePreset(id: string): Promise<void> {
    return this.repository.delete(id);
  }
}

export const roiPresetApplicationService = new RoiPresetApplicationService(
  new PrismaRoiPresetRepository(),
);
