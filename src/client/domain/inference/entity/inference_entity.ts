import type { AllowedImgsz } from "@/core/constants/detector-defaults";

export interface DetectionEntity {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly confidence: number;
  readonly classId: number;
  readonly className: string;
  readonly trackId: number | null;
}

export interface FrameDetectionRequestEntity {
  readonly imageBlob: Blob;
  readonly modelId: string;
  readonly conf: number;
  readonly iou: number;
  readonly imgsz: AllowedImgsz;
  readonly trackerEnabled: boolean;
  readonly streamSessionId: string;
}

export interface FrameDetectionResultEntity {
  readonly modelId: string;
  readonly count: number;
  readonly inferenceMs: number;
  readonly imageWidth: number;
  readonly imageHeight: number;
  readonly trackerEnabled: boolean;
  readonly detections: ReadonlyArray<DetectionEntity>;
}
