import type { AllowedImgsz } from "@/core/constants/detector-defaults";

export interface DetectionDto {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly confidence: number;
  readonly classId: number;
  readonly className: string;
  readonly trackId: number | null;
}

export interface DetectFrameInput {
  readonly imageBuffer: Buffer;
  readonly mimeType: string;
  readonly modelId: string;
  readonly conf: number;
  readonly iou: number;
  readonly imgsz: AllowedImgsz;
  readonly trackerEnabled: boolean;
  readonly streamSessionId: string;
}

export interface FrameDetectionResultDto {
  readonly modelId: string;
  readonly count: number;
  readonly inferenceMs: number;
  readonly imageWidth: number;
  readonly imageHeight: number;
  readonly trackerEnabled: boolean;
  readonly detections: ReadonlyArray<DetectionDto>;
}

export interface ResetTrackerResultDto {
  readonly resetModelIds: ReadonlyArray<string>;
}

export interface InferenceGateway {
  predictFrame(input: DetectFrameInput): Promise<FrameDetectionResultDto>;
  resetTracker(modelId: string | null): Promise<ResetTrackerResultDto>;
}
