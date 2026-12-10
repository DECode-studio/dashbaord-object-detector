import type {
  AllowedImgsz,
  AuditIssueTag,
} from "@/core/constants/detector-defaults";
import type { NormalizedPoint } from "@/core/utils/geometry";
import type { DetectionApiModel } from "@/client/data/inference/model/inference_model";
import type {
  AnalysisSessionStatus,
  VideoSourceKind,
} from "@/client/domain/session/entity/session_entity";

export interface FrameSampleApiModel {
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
  readonly detections: ReadonlyArray<DetectionApiModel>;
  readonly createdAt: string;
}

export interface AccuracyAuditApiModel {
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
  readonly createdAt: string;
}

export interface AnalysisSessionSummaryApiModel {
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

export interface AnalysisSessionDetailApiModel extends AnalysisSessionSummaryApiModel {
  readonly samples: ReadonlyArray<FrameSampleApiModel>;
  readonly audits: ReadonlyArray<AccuracyAuditApiModel>;
}

export interface SessionsListApiModel {
  readonly sessions: ReadonlyArray<AnalysisSessionSummaryApiModel>;
}

export interface SessionSummarySingleApiModel {
  readonly session: AnalysisSessionSummaryApiModel;
}

export interface SessionDetailSingleApiModel {
  readonly session: AnalysisSessionDetailApiModel;
}

export interface AuditCreatedApiModel {
  readonly audit: AccuracyAuditApiModel;
  readonly session: AnalysisSessionSummaryApiModel;
}
