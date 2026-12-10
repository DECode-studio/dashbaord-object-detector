import type { NormalizedPoint } from "@/core/utils/geometry";

export interface RoiPresetDto {
  readonly id: string;
  readonly name: string;
  readonly videoName: string | null;
  readonly polygon: ReadonlyArray<NormalizedPoint>;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateRoiPresetInput {
  readonly name: string;
  readonly videoName: string | null;
  readonly polygon: ReadonlyArray<NormalizedPoint>;
}

export interface RoiPresetRepository {
  list(videoName?: string): Promise<ReadonlyArray<RoiPresetDto>>;
  create(input: CreateRoiPresetInput): Promise<RoiPresetDto>;
  delete(id: string): Promise<void>;
}
