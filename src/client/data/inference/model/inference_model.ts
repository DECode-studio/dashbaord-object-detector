export interface DetectionApiModel {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly confidence: number;
  readonly classId: number;
  readonly className: string;
  readonly trackId: number | null;
}

export interface FrameDetectionApiModel {
  readonly modelId: string;
  readonly count: number;
  readonly inferenceMs: number;
  readonly imageWidth: number;
  readonly imageHeight: number;
  readonly trackerEnabled: boolean;
  readonly detections: ReadonlyArray<DetectionApiModel>;
}

export interface ResetTrackerApiModel {
  readonly resetModelIds: ReadonlyArray<string>;
}
