import { z } from "zod";
import { AUDIT_ISSUE_TAGS } from "@/core/constants/detector-defaults";

export const normalizedPointSchema = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});

export const roiPolygonSchema = z.array(normalizedPointSchema).min(3).max(32);

export const allowedImgszSchema = z.union([
  z.literal(640),
  z.literal(960),
  z.literal(1280),
]);

export const auditIssueTagSchema = z.enum(AUDIT_ISSUE_TAGS);

export const detectionBoxSchema = z.object({
  x1: z.number().min(0).max(1),
  y1: z.number().min(0).max(1),
  x2: z.number().min(0).max(1),
  y2: z.number().min(0).max(1),
  confidence: z.number().min(0).max(1),
  classId: z.number().int().min(0),
  className: z.string().min(1),
  trackId: z.number().int().nullable(),
});
