import type {
  AccuracyAudit as PrismaAccuracyAudit,
  AnalysisSession as PrismaAnalysisSession,
  FrameSample as PrismaFrameSample,
} from "@prisma/client";
import { z } from "zod";
import type {
  AllowedImgsz,
  AuditIssueTag,
} from "@/core/constants/detector-defaults";
import { ensureSqliteWal, prisma } from "@/server/shared/db/prisma";
import { NotFoundError } from "@/server/shared/errors/app-error";
import {
  auditIssueTagSchema,
  detectionBoxSchema,
  roiPolygonSchema,
} from "@/server/shared/validation/common-schemas";
import {
  computeAccuracyAggregates,
  computeCrowdAggregates,
} from "../domain/analytics-calculator";
import type {
  AccuracyAuditDto,
  AnalysisSessionDetailDto,
  AnalysisSessionSummaryDto,
  CreateSessionInput,
  FrameSampleDto,
  RecordAccuracyAuditInput,
  RecordFrameSampleInput,
  SessionRepository,
  SessionStatus,
  UpdateSessionInput,
  VideoSourceType,
} from "../domain/session-types";

const numberArraySchema = z.array(z.number().int());
const detectionsArraySchema = z.array(detectionBoxSchema);
const issueTagsArraySchema = z.array(auditIssueTagSchema);

function safeParseJson<T>(raw: string | null, schema: z.ZodType<T>, fallback: T): T {
  if (!raw) {
    return fallback;
  }
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : fallback;
  } catch {
    return fallback;
  }
}

function toAllowedImgsz(value: number): AllowedImgsz {
  if (value === 960 || value === 1280) {
    return value;
  }
  return 640;
}

function toVideoSourceType(value: string): VideoSourceType {
  return value === "SERVER_PRESET" ? "SERVER_PRESET" : "LOCAL_FILE";
}

function toSessionStatus(value: string): SessionStatus {
  if (value === "COMPLETED" || value === "STOPPED") {
    return value;
  }
  return "RUNNING";
}

function mapSessionSummary(
  record: PrismaAnalysisSession,
): AnalysisSessionSummaryDto {
  return {
    id: record.id,
    title: record.title,
    modelId: record.modelId,
    modelName: record.modelName,
    videoName: record.videoName,
    videoSourceType: toVideoSourceType(record.videoSourceType),
    videoDurationSec: record.videoDurationSec,
    videoWidth: record.videoWidth,
    videoHeight: record.videoHeight,
    confThreshold: record.confThreshold,
    iouThreshold: record.iouThreshold,
    imgsz: toAllowedImgsz(record.imgsz),
    targetFps: record.targetFps,
    trackerEnabled: record.trackerEnabled,
    roiPresetId: record.roiPresetId,
    roiPolygon: safeParseJson(record.roiPolygonJson, roiPolygonSchema, null),
    status: toSessionStatus(record.status),
    notes: record.notes,
    sampledFrames: record.sampledFrames,
    peakCount: record.peakCount,
    peakCountTimestampSec: record.peakCountTimestampSec,
    avgCount: record.avgCount,
    minCount: record.minCount,
    peakRoiCount: record.peakRoiCount,
    avgRoiCount: record.avgRoiCount,
    uniqueTrackCount: record.uniqueTrackCount,
    avgConfidence: record.avgConfidence,
    lowConfidenceRate: record.lowConfidenceRate,
    avgInferenceMs: record.avgInferenceMs,
    p95InferenceMs: record.p95InferenceMs,
    auditedFramesCount: record.auditedFramesCount,
    totalTruePositives: record.totalTruePositives,
    totalFalsePositives: record.totalFalsePositives,
    totalFalseNegatives: record.totalFalseNegatives,
    countMae: record.countMae,
    countBias: record.countBias,
    estimatedPrecision: record.estimatedPrecision,
    estimatedRecall: record.estimatedRecall,
    estimatedF1: record.estimatedF1,
    startedAt: record.startedAt.toISOString(),
    endedAt: record.endedAt ? record.endedAt.toISOString() : null,
  };
}

function mapSample(record: PrismaFrameSample): FrameSampleDto {
  return {
    id: record.id,
    sessionId: record.sessionId,
    frameIndex: record.frameIndex,
    videoTimestampSec: record.videoTimestampSec,
    totalCount: record.totalCount,
    roiCount: record.roiCount,
    smoothedCount: record.smoothedCount,
    activeTrackCount: record.activeTrackCount,
    activeTrackIds: safeParseJson(record.activeTrackIdsJson, numberArraySchema, []),
    avgConfidence: record.avgConfidence,
    minConfidence: record.minConfidence,
    maxConfidence: record.maxConfidence,
    lowConfidenceCount: record.lowConfidenceCount,
    inferenceMs: record.inferenceMs,
    detections: safeParseJson(record.detectionsJson, detectionsArraySchema, []),
    createdAt: record.createdAt.toISOString(),
  };
}

function mapAudit(record: PrismaAccuracyAudit): AccuracyAuditDto {
  return {
    id: record.id,
    sessionId: record.sessionId,
    frameIndex: record.frameIndex,
    videoTimestampSec: record.videoTimestampSec,
    predictedCount: record.predictedCount,
    predictedRoiCount: record.predictedRoiCount,
    actualCount: record.actualCount,
    truePositives: record.truePositives,
    falsePositives: record.falsePositives,
    falseNegatives: record.falseNegatives,
    absCountError: record.absCountError,
    signedCountBias: record.signedCountBias,
    issueTags: safeParseJson<ReadonlyArray<AuditIssueTag>>(
      record.issueTagsJson,
      issueTagsArraySchema,
      [],
    ),
    note: record.note,
    snapshotFilename: record.snapshotFilename,
    createdAt: record.createdAt.toISOString(),
  };
}

export class PrismaSessionRepository implements SessionRepository {
  async list(modelId?: string): Promise<ReadonlyArray<AnalysisSessionSummaryDto>> {
    await ensureSqliteWal();
    const records = await prisma.analysisSession.findMany({
      where: modelId ? { modelId } : undefined,
      orderBy: { startedAt: "desc" },
    });
    return records.map(mapSessionSummary);
  }

  async getById(id: string): Promise<AnalysisSessionDetailDto> {
    await ensureSqliteWal();
    const record = await prisma.analysisSession.findUnique({
      where: { id },
      include: {
        samples: { orderBy: { videoTimestampSec: "asc" } },
        audits: { orderBy: { videoTimestampSec: "asc" } },
      },
    });
    if (!record) {
      throw new NotFoundError(`Analysis session not found: ${id}`);
    }
    return {
      ...mapSessionSummary(record),
      samples: record.samples.map(mapSample),
      audits: record.audits.map(mapAudit),
    };
  }

  async create(input: CreateSessionInput): Promise<AnalysisSessionSummaryDto> {
    await ensureSqliteWal();
    const record = await prisma.analysisSession.create({
      data: {
        title: input.title,
        modelId: input.modelId,
        modelName: input.modelName,
        videoName: input.videoName,
        videoSourceType: input.videoSourceType,
        videoDurationSec: input.videoDurationSec,
        videoWidth: input.videoWidth,
        videoHeight: input.videoHeight,
        confThreshold: input.confThreshold,
        iouThreshold: input.iouThreshold,
        imgsz: input.imgsz,
        targetFps: input.targetFps,
        trackerEnabled: input.trackerEnabled,
        roiPresetId: input.roiPresetId,
        roiPolygonJson: input.roiPolygon ? JSON.stringify(input.roiPolygon) : null,
        notes: input.notes,
        status: "RUNNING",
      },
    });
    return mapSessionSummary(record);
  }

  async update(
    id: string,
    input: UpdateSessionInput,
  ): Promise<AnalysisSessionSummaryDto> {
    await ensureSqliteWal();
    const existing = await prisma.analysisSession.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError(`Analysis session not found: ${id}`);
    }

    const updated = await prisma.analysisSession.update({
      where: { id },
      data: {
        ...(input.title !== undefined ? { title: input.title } : {}),
        ...(input.status !== undefined
          ? {
              status: input.status,
              endedAt:
                input.status === "COMPLETED" || input.status === "STOPPED"
                  ? new Date()
                  : null,
            }
          : {}),
        ...(input.notes !== undefined ? { notes: input.notes } : {}),
        ...(input.roiPresetId !== undefined
          ? { roiPresetId: input.roiPresetId }
          : {}),
        ...(input.roiPolygon !== undefined
          ? {
              roiPolygonJson: input.roiPolygon
                ? JSON.stringify(input.roiPolygon)
                : null,
            }
          : {}),
      },
    });
    return mapSessionSummary(updated);
  }

  async delete(id: string): Promise<void> {
    await ensureSqliteWal();
    const existing = await prisma.analysisSession.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError(`Analysis session not found: ${id}`);
    }
    await prisma.analysisSession.delete({ where: { id } });
  }

  async appendSamples(
    sessionId: string,
    samples: ReadonlyArray<RecordFrameSampleInput>,
  ): Promise<AnalysisSessionSummaryDto> {
    await ensureSqliteWal();
    const existing = await prisma.analysisSession.findUnique({
      where: { id: sessionId },
    });
    if (!existing) {
      throw new NotFoundError(`Analysis session not found: ${sessionId}`);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (samples.length > 0) {
        await tx.frameSample.createMany({
          data: samples.map((sample) => ({
            sessionId,
            frameIndex: sample.frameIndex,
            videoTimestampSec: sample.videoTimestampSec,
            totalCount: sample.totalCount,
            roiCount: sample.roiCount,
            smoothedCount: sample.smoothedCount,
            activeTrackCount: sample.activeTrackIds.length,
            activeTrackIdsJson: JSON.stringify(sample.activeTrackIds),
            avgConfidence: sample.avgConfidence,
            minConfidence: sample.minConfidence,
            maxConfidence: sample.maxConfidence,
            lowConfidenceCount: sample.lowConfidenceCount,
            inferenceMs: sample.inferenceMs,
            detectionsJson: JSON.stringify(sample.detections),
          })),
        });
      }

      const allSamples = await tx.frameSample.findMany({
        where: { sessionId },
        select: {
          videoTimestampSec: true,
          totalCount: true,
          roiCount: true,
          activeTrackIdsJson: true,
          avgConfidence: true,
          lowConfidenceCount: true,
          inferenceMs: true,
        },
      });

      const aggregates = computeCrowdAggregates(
        allSamples.map((row) => ({
          videoTimestampSec: row.videoTimestampSec,
          totalCount: row.totalCount,
          roiCount: row.roiCount,
          activeTrackIds: safeParseJson(
            row.activeTrackIdsJson,
            numberArraySchema,
            [],
          ),
          avgConfidence: row.avgConfidence,
          lowConfidenceCount: row.lowConfidenceCount,
          inferenceMs: row.inferenceMs,
        })),
      );

      return tx.analysisSession.update({
        where: { id: sessionId },
        data: {
          sampledFrames: aggregates.sampledFrames,
          peakCount: aggregates.peakCount,
          peakCountTimestampSec: aggregates.peakCountTimestampSec,
          avgCount: aggregates.avgCount,
          minCount: aggregates.minCount,
          peakRoiCount: aggregates.peakRoiCount,
          avgRoiCount: aggregates.avgRoiCount,
          uniqueTrackCount: aggregates.uniqueTrackCount,
          uniqueTrackIdsJson: JSON.stringify(aggregates.uniqueTrackIds),
          avgConfidence: aggregates.avgConfidence,
          lowConfidenceRate: aggregates.lowConfidenceRate,
          avgInferenceMs: aggregates.avgInferenceMs,
          p95InferenceMs: aggregates.p95InferenceMs,
        },
      });
    });

    return mapSessionSummary(updated);
  }

  async addAudit(
    sessionId: string,
    input: RecordAccuracyAuditInput,
    snapshotFilename: string | null,
  ): Promise<{
    readonly audit: AccuracyAuditDto;
    readonly session: AnalysisSessionSummaryDto;
  }> {
    await ensureSqliteWal();
    const existing = await prisma.analysisSession.findUnique({
      where: { id: sessionId },
    });
    if (!existing) {
      throw new NotFoundError(`Analysis session not found: ${sessionId}`);
    }

    const actualCount = input.truePositives + input.falseNegatives;
    const signedCountBias = input.predictedCount - actualCount;
    const absCountError = Math.abs(signedCountBias);

    const result = await prisma.$transaction(async (tx) => {
      const createdAudit = await tx.accuracyAudit.create({
        data: {
          sessionId,
          frameIndex: input.frameIndex,
          videoTimestampSec: input.videoTimestampSec,
          predictedCount: input.predictedCount,
          predictedRoiCount: input.predictedRoiCount,
          actualCount,
          truePositives: input.truePositives,
          falsePositives: input.falsePositives,
          falseNegatives: input.falseNegatives,
          absCountError,
          signedCountBias,
          issueTagsJson: JSON.stringify(input.issueTags),
          note: input.note,
          snapshotFilename,
        },
      });

      const allAudits = await tx.accuracyAudit.findMany({
        where: { sessionId },
        select: {
          predictedCount: true,
          actualCount: true,
          truePositives: true,
          falsePositives: true,
          falseNegatives: true,
        },
      });

      const aggregates = computeAccuracyAggregates(allAudits);

      const updatedSession = await tx.analysisSession.update({
        where: { id: sessionId },
        data: {
          auditedFramesCount: aggregates.auditedFramesCount,
          totalTruePositives: aggregates.totalTruePositives,
          totalFalsePositives: aggregates.totalFalsePositives,
          totalFalseNegatives: aggregates.totalFalseNegatives,
          countMae: aggregates.countMae,
          countBias: aggregates.countBias,
          estimatedPrecision: aggregates.estimatedPrecision,
          estimatedRecall: aggregates.estimatedRecall,
          estimatedF1: aggregates.estimatedF1,
        },
      });

      return { createdAudit, updatedSession };
    });

    return {
      audit: mapAudit(result.createdAudit),
      session: mapSessionSummary(result.updatedSession),
    };
  }
}
