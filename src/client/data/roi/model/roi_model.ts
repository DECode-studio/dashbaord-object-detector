import type { NormalizedPoint } from "@/core/utils/geometry";

export interface RoiPresetApiModel {
  readonly id: string;
  readonly name: string;
  readonly videoName: string | null;
  readonly polygon: ReadonlyArray<NormalizedPoint>;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface RoiPresetListApiModel {
  readonly presets: ReadonlyArray<RoiPresetApiModel>;
}

export interface RoiPresetSingleApiModel {
  readonly preset: RoiPresetApiModel;
}
