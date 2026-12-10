import type {
  AllowedImgsz,
  AuditIssueTag,
} from "@/core/constants/detector-defaults";
import type { NormalizedPoint } from "@/core/utils/geometry";
import type { DetectionEntity } from "@/client/domain/inference/entity/inference_entity";

export type VideoSourceKind = "LOCAL_FILE" | "SERVER_PRESET";
export type AnalysisSessionStatus = "RUNNING" | "COMPLETED" | "STOPPED";

export interface FrameSampleEntity {
  readonly id: string;
  readonly sessionId: string;
  readonly frameIndex: number;
  readonly videoTimestampSec: number;
  readonly totalCount: number;
  readonly roiCount: number | null;
  readonly smoothedCount: number;
  readonly activeTrackCount: number;
  readonly activeTrackIds: ReadonlyArray<number>;
  readonly avgConfidence: number;
  readonly minConfidence: number;
  readonly maxConfidence: number;
  readonly lowConfidenceCount: number;
  readonly inferenceMs: number;
  readonly detections: ReadonlyArray<DetectionEntity>;
  readonly createdAt: string;
}

export interface AccuracyAuditEntity {
  readonly id: string;
  readonly sessionId: string;
  readonly frameIndex: number;
  readonly videoTimestampSec: number;
  readonly predictedCount: number;
  readonly predictedRoiCount: number | null;
  readonly actualCount: number;
  readonly truePositives: number;
  readonly falsePositives: number;
  readonly falseNegatives: number;
  readonly absCountError: number;
  readonly signedCountBias: number;
  readonly issueTags: ReadonlyArray<AuditIssueTag>;
  readonly note: string | null;
  readonly snapshotFilename: string | null;
  readonly snapshotUrl: string | null;
  readonly createdAt: string;
}

export interface AnalysisSessionSummaryEntity {
  readonly id: string;
  readonly title: string;
  readonly modelId: string;
  readonly modelName: string;
  readonly videoName: string;
  readonly videoSourceType: VideoSourceKind;
  readonly videoDurationSec: number;
  readonly videoWidth: number;
  readonly videoHeight: number;
  readonly confThreshold: number;
  readonly iouThreshold: number;
  readonly imgsz: AllowedImgsz;
  readonly targetFps: number;
  readonly trackerEnabled: boolean;
  readonly roiPresetId: string | null;
  readonly roiPolygon: ReadonlyArray<NormalizedPoint> | null;
  readonly status: AnalysisSessionStatus;
  readonly notes: string | null;
  readonly sampledFrames: number;
  readonly peakCount: number;
  readonly peakCountTimestampSec: number;
  readonly avgCount: number;
  readonly minCount: number;
  readonly peakRoiCount: number | null;
  readonly avgRoiCount: number | null;
  readonly uniqueTrackCount: number;
  readonly avgConfidence: number;
  readonly lowConfidenceRate: number;
  readonly avgInferenceMs: number;
  readonly p95InferenceMs: number;
  readonly auditedFramesCount: number;
  readonly totalTruePositives: number;
  readonly totalFalsePositives: number;
  readonly totalFalseNegatives: number;
  readonly countMae: number | null;
  readonly countBias: number | null;
  readonly estimatedPrecision: number | null;
  readonly estimatedRecall: number | null;
  readonly estimatedF1: number | null;
  readonly startedAt: string;
  readonly endedAt: string | null;
}

export interface AnalysisSessionDetailEntity extends AnalysisSessionSummaryEntity {
  readonly samples: ReadonlyArray<FrameSampleEntity>;
  readonly audits: ReadonlyArray<AccuracyAuditEntity>;
}

export interface CreateAnalysisSessionParams {
  readonly title: string;
  readonly modelId: string;
  readonly modelName: string;
  readonly videoName: string;
  readonly videoSourceType: VideoSourceKind;
  readonly videoDurationSec: number;
  readonly videoWidth: number;
  readonly videoHeight: number;
  readonly confThreshold: number;
  readonly iouThreshold: number;
  readonly imgsz: AllowedImgsz;
  readonly targetFps: number;
  readonly trackerEnabled: boolean;
  readonly roiPresetId: string | null;
  readonly roiPolygon: ReadonlyArray<NormalizedPoint> | null;
  readonly notes: string | null;
}

export interface UpdateAnalysisSessionParams {
  readonly title?: string;
  readonly status?: AnalysisSessionStatus;
  readonly notes?: string | null;
  readonly roiPresetId?: string | null;
  readonly roiPolygon?: ReadonlyArray<NormalizedPoint> | null;
}

export interface AppendFrameSampleParams {
  readonly frameIndex: number;
  readonly videoTimestampSec: number;
  readonly totalCount: number;
  readonly roiCount: number | null;
  readonly smoothedCount: number;
  readonly activeTrackIds: ReadonlyArray<number>;
  readonly avgConfidence: number;
  readonly minConfidence: number;
  readonly maxConfidence: number;
  readonly lowConfidenceCount: number;
  readonly inferenceMs: number;
  readonly detections: ReadonlyArray<DetectionEntity>;
}

export interface CreateAccuracyAuditParams {
  readonly frameIndex: number;
  readonly videoTimestampSec: number;
  readonly predictedCount: number;
  readonly predictedRoiCount: number | null;
  readonly truePositives: number;
  readonly falsePositives: number;
  readonly falseNegatives: number;
  readonly issueTags: ReadonlyArray<AuditIssueTag>;
  readonly note: string | null;
  readonly snapshotBase64: string | null;
}
