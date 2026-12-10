import { randomUUID } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { basename, resolve, sep } from "node:path";
import { getServerEnv } from "@/server/shared/config/env";
import { BadRequestError, NotFoundError } from "@/server/shared/errors/app-error";
import type {
  AccuracyAuditDto,
  AnalysisSessionDetailDto,
  AnalysisSessionSummaryDto,
  CreateSessionInput,
  RecordAccuracyAuditInput,
  RecordFrameSampleInput,
  SessionRepository,
  UpdateSessionInput,
} from "../domain/session-types";
import { PrismaSessionRepository } from "../infrastructure/prisma-session-repository";

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) {
    return "";
  }
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replaceAll('"', '""')}"`;
  }
  return str;
}

const DATA_URL_PREFIX = /^data:image\/(jpeg|jpg|png|webp);base64,/;

export class SessionApplicationService {
  constructor(private readonly repository: SessionRepository) {}

  async listSessions(modelId?: string): Promise<ReadonlyArray<AnalysisSessionSummaryDto>> {
    return this.repository.list(modelId);
  }

  async getSessionDetail(id: string): Promise<AnalysisSessionDetailDto> {
    return this.repository.getById(id);
  }

  async createSession(input: CreateSessionInput): Promise<AnalysisSessionSummaryDto> {
    return this.repository.create(input);
  }

  async updateSession(
    id: string,
    input: UpdateSessionInput,
  ): Promise<AnalysisSessionSummaryDto> {
    return this.repository.update(id, input);
  }

  async deleteSession(id: string): Promise<void> {
    return this.repository.delete(id);
  }

  async appendSamples(
    sessionId: string,
    samples: ReadonlyArray<RecordFrameSampleInput>,
  ): Promise<AnalysisSessionSummaryDto> {
    return this.repository.appendSamples(sessionId, samples);
  }

  async addAudit(
    sessionId: string,
    input: RecordAccuracyAuditInput,
  ): Promise<{
    readonly audit: AccuracyAuditDto;
    readonly session: AnalysisSessionSummaryDto;
  }> {
    let snapshotFilename: string | null = null;
    if (input.snapshotBase64) {
      snapshotFilename = await this.saveSnapshotImage(sessionId, input.snapshotBase64);
    }
    return this.repository.addAudit(sessionId, input, snapshotFilename);
  }

  async exportSessionCsv(id: string): Promise<{ filename: string; content: string }> {
    const detail = await this.repository.getById(id);
    const lines: string[] = [];

    lines.push("# SESSION SUMMARY");
    lines.push(
      [
        "session_id",
        "title",
        "model_id",
        "video_name",
        "conf_threshold",
        "iou_threshold",
        "imgsz",
        "tracker_enabled",
        "sampled_frames",
        "peak_count",
        "avg_count",
        "peak_roi_count",
        "avg_roi_count",
        "unique_track_count",
        "avg_confidence",
        "low_confidence_rate",
        "avg_inference_ms",
        "p95_inference_ms",
        "audited_frames",
        "count_mae",
        "count_bias",
        "precision",
        "recall",
        "f1",
      ].join(","),
    );
    lines.push(
      [
        detail.id,
        detail.title,
        detail.modelId,
        detail.videoName,
        detail.confThreshold,
        detail.iouThreshold,
        detail.imgsz,
        detail.trackerEnabled ? "true" : "false",
        detail.sampledFrames,
        detail.peakCount,
        detail.avgCount,
        detail.peakRoiCount ?? "",
        detail.avgRoiCount ?? "",
        detail.uniqueTrackCount,
        detail.avgConfidence,
        detail.lowConfidenceRate,
        detail.avgInferenceMs,
        detail.p95InferenceMs,
        detail.auditedFramesCount,
        detail.countMae ?? "",
        detail.countBias ?? "",
        detail.estimatedPrecision ?? "",
        detail.estimatedRecall ?? "",
        detail.estimatedF1 ?? "",
      ]
        .map(escapeCsvCell)
        .join(","),
    );

    lines.push("");
    lines.push("# FRAME SAMPLES");
    lines.push(
      [
        "frame_index",
        "video_timestamp_sec",
        "total_count",
        "roi_count",
        "smoothed_count",
        "active_track_count",
        "active_track_ids",
        "avg_confidence",
        "low_confidence_count",
        "inference_ms",
      ].join(","),
    );
    for (const sample of detail.samples) {
      lines.push(
        [
          sample.frameIndex,
          sample.videoTimestampSec,
          sample.totalCount,
          sample.roiCount ?? "",
          sample.smoothedCount,
          sample.activeTrackCount,
          sample.activeTrackIds.join("|"),
          sample.avgConfidence,
          sample.lowConfidenceCount,
          sample.inferenceMs,
        ]
          .map(escapeCsvCell)
          .join(","),
      );
    }

    if (detail.audits.length > 0) {
      lines.push("");
      lines.push("# ACCURACY AUDITS");
      lines.push(
        [
          "frame_index",
          "video_timestamp_sec",
          "predicted_count",
          "actual_count",
          "tp",
          "fp",
          "fn",
          "abs_error",
          "signed_bias",
          "issue_tags",
          "note",
        ].join(","),
      );
      for (const audit of detail.audits) {
        lines.push(
          [
            audit.frameIndex,
            audit.videoTimestampSec,
            audit.predictedCount,
            audit.actualCount,
            audit.truePositives,
            audit.falsePositives,
            audit.falseNegatives,
            audit.absCountError,
            audit.signedCountBias,
            audit.issueTags.join("|"),
            audit.note ?? "",
          ]
            .map(escapeCsvCell)
            .join(","),
        );
      }
    }

    const safeSlug = detail.id.replace(/[^a-zA-Z0-9_-]/g, "");
    return {
      filename: `crowd-analytics-${safeSlug}.csv`,
      content: lines.join("\n"),
    };
  }

  async readSnapshotBytes(
    filename: string,
  ): Promise<{ bytes: Buffer; mimeType: string }> {
    const cleanName = basename(filename);
    if (cleanName !== filename || !/^[a-zA-Z0-9._-]+\.(jpg|jpeg|png|webp)$/.test(cleanName)) {
      throw new BadRequestError("Invalid snapshot filename");
    }
    const { SNAPSHOTS_DIR } = getServerEnv();
    const rootDir = resolve(SNAPSHOTS_DIR);
    const fullPath = resolve(rootDir, cleanName);
    if (!fullPath.startsWith(`${rootDir}${sep}`)) {
      throw new BadRequestError("Invalid snapshot path");
    }
    try {
      const info = await stat(fullPath);
      if (!info.isFile()) {
        throw new NotFoundError(`Snapshot not found: ${cleanName}`);
      }
      const bytes = await readFile(fullPath);
      const mimeType = cleanName.endsWith(".png")
        ? "image/png"
        : cleanName.endsWith(".webp")
          ? "image/webp"
          : "image/jpeg";
      return { bytes, mimeType };
    } catch (error) {
      if (error instanceof NotFoundError || error instanceof BadRequestError) {
        throw error;
      }
      throw new NotFoundError(`Snapshot not found: ${cleanName}`);
    }
  }

  private async saveSnapshotImage(
    sessionId: string,
    dataUrl: string,
  ): Promise<string> {
    const match = DATA_URL_PREFIX.exec(dataUrl);
    if (!match) {
      throw new BadRequestError("Snapshot must be a base64 encoded JPEG/PNG/WebP data URL");
    }
    const rawExt = match[1] ?? "jpeg";
    const ext = rawExt === "jpeg" ? "jpg" : rawExt;
    const base64Payload = dataUrl.slice(match[0].length);
    const buffer = Buffer.from(base64Payload, "base64");
    if (buffer.byteLength === 0 || buffer.byteLength > 5 * 1024 * 1024) {
      throw new BadRequestError("Snapshot image size must be between 1 byte and 5 MB");
    }

    const { SNAPSHOTS_DIR } = getServerEnv();
    const rootDir = resolve(SNAPSHOTS_DIR);
    await mkdir(rootDir, { recursive: true });
    const safeSession = sessionId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 24);
    const filename = `audit_${safeSession}_${randomUUID().slice(0, 8)}.${ext}`;
    await writeFile(resolve(rootDir, filename), buffer);
    return filename;
  }
}

export const sessionApplicationService = new SessionApplicationService(
  new PrismaSessionRepository(),
);
