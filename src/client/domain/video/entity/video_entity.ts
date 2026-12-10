export interface PresetVideoEntity {
  readonly filename: string;
  readonly sizeBytes: number;
  readonly modifiedAt: string;
  readonly mimeType: string;
  readonly streamUrl: string;
}
