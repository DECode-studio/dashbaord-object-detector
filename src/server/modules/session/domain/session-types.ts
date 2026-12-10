import type {
  AllowedImgsz,
  AuditIssueTag,
} from "@/core/constants/detector-defaults";
import type { NormalizedPoint } from "@/core/utils/geometry";
import type { DetectionDto } from "@/server/modules/inference/domain/inference-types";

export type VideoSourceType = "LOCAL_FILE" | "SERVER_PRESET";
export type SessionStatus = "RUNNING" | "COMPLETED" | "STOPPED";

export interface FrameSampleDto {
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
  readonly detections: ReadonlyArray<DetectionDto>;
  readonly createdAt: string;
}

export interface AccuracyAuditDto {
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

export interface AnalysisSessionSummaryDto {
  readonly id: string;
  readonly title: string;
  readonly modelId: string;
  readonly modelName: string;
  readonly videoName: string;
  readonly videoSourceType: VideoSourceType;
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
  readonly status: SessionStatus;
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

export interface AnalysisSessionDetailDto extends AnalysisSessionSummaryDto {
  readonly samples: ReadonlyArray<FrameSampleDto>;
  readonly audits: ReadonlyArray<AccuracyAuditDto>;
}

export interface CreateSessionInput {
  readonly title: string;
  readonly modelId: string;
  readonly modelName: string;
  readonly videoName: string;
  readonly videoSourceType: VideoSourceType;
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

export interface UpdateSessionInput {
  readonly title?: string;
  readonly status?: SessionStatus;
  readonly notes?: string | null;
  readonly roiPolygon?: ReadonlyArray<NormalizedPoint> | null;
  readonly roiPresetId?: string | null;
}

export interface RecordFrameSampleInput {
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
  readonly detections: ReadonlyArray<DetectionDto>;
}

export interface RecordAccuracyAuditInput {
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

export interface SessionRepository {
  list(modelId?: string): Promise<ReadonlyArray<AnalysisSessionSummaryDto>>;
  getById(id: string): Promise<AnalysisSessionDetailDto>;
  create(input: CreateSessionInput): Promise<AnalysisSessionSummaryDto>;
  update(id: string, input: UpdateSessionInput): Promise<AnalysisSessionSummaryDto>;
  delete(id: string): Promise<void>;
  appendSamples(
    sessionId: string,
    samples: ReadonlyArray<RecordFrameSampleInput>,
  ): Promise<AnalysisSessionSummaryDto>;
  addAudit(
    sessionId: string,
    input: RecordAccuracyAuditInput,
    snapshotFilename: string | null,
  ): Promise<{
    readonly audit: AccuracyAuditDto;
    readonly session: AnalysisSessionSummaryDto;
  }>;
}
