import { z } from "zod";
import { sessionApplicationService } from "@/server/modules/session/application/session-service";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";
import {
  allowedImgszSchema,
  roiPolygonSchema,
} from "@/server/shared/validation/common-schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const listQuerySchema = z.object({
  modelId: z.string().min(1).max(128).optional(),
});

const createSessionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  modelId: z.string().min(1).max(128),
  modelName: z.string().min(1).max(200),
  videoName: z.string().min(1).max(255),
  videoSourceType: z.enum(["LOCAL_FILE", "SERVER_PRESET"]).default("LOCAL_FILE"),
  videoDurationSec: z.number().min(0).default(0),
  videoWidth: z.number().int().min(0).default(0),
  videoHeight: z.number().int().min(0).default(0),
  confThreshold: z.number().min(0.01).max(1),
  iouThreshold: z.number().min(0.05).max(1),
  imgsz: allowedImgszSchema,
  targetFps: z.number().int().min(1).max(60).default(8),
  trackerEnabled: z.boolean().default(true),
  roiPresetId: z.string().min(1).max(128).nullable().optional(),
  roiPolygon: roiPolygonSchema.nullable().optional(),
  notes: z.string().max(1000).nullable().optional(),
});

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const parsed = listQuerySchema.parse({
      modelId: url.searchParams.get("modelId") ?? undefined,
    });
    const sessions = await sessionApplicationService.listSessions(parsed.modelId);
    return jsonSuccess({ sessions });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await request.json();
    const parsed = createSessionSchema.parse(body);
    const session = await sessionApplicationService.createSession({
      title: parsed.title,
      modelId: parsed.modelId,
      modelName: parsed.modelName,
      videoName: parsed.videoName,
      videoSourceType: parsed.videoSourceType,
      videoDurationSec: parsed.videoDurationSec,
      videoWidth: parsed.videoWidth,
      videoHeight: parsed.videoHeight,
      confThreshold: parsed.confThreshold,
      iouThreshold: parsed.iouThreshold,
      imgsz: parsed.imgsz,
      targetFps: parsed.targetFps,
      trackerEnabled: parsed.trackerEnabled,
      roiPresetId: parsed.roiPresetId ?? null,
      roiPolygon: parsed.roiPolygon ?? null,
      notes: parsed.notes ?? null,
    });
    return jsonSuccess({ session }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
