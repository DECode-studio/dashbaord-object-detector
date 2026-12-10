export interface PresetVideoApiModel {
  readonly filename: string;
  readonly sizeBytes: number;
  readonly modifiedAt: string;
  readonly mimeType: string;
}

export interface PresetVideosListApiModel {
  readonly videos: ReadonlyArray<PresetVideoApiModel>;
}
