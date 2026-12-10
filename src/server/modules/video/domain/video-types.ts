export interface PresetVideoDto {
  readonly filename: string;
  readonly sizeBytes: number;
  readonly modifiedAt: string;
  readonly mimeType: string;
}

export interface VideoFileHandle {
  readonly absolutePath: string;
  readonly filename: string;
  readonly sizeBytes: number;
  readonly mimeType: string;
}

export interface VideoRepository {
  listPresets(): Promise<ReadonlyArray<PresetVideoDto>>;
  resolveFile(filename: string): Promise<VideoFileHandle>;
}
