import type { NormalizedPoint } from "@/core/utils/geometry";

export interface RoiPresetEntity {
  readonly id: string;
  readonly name: string;
  readonly videoName: string | null;
  readonly polygon: ReadonlyArray<NormalizedPoint>;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateRoiPresetParams {
  readonly name: string;
  readonly videoName: string | null;
  readonly polygon: ReadonlyArray<NormalizedPoint>;
}
