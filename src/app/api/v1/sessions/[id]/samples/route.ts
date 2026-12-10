import { z } from "zod";
import { sessionApplicationService } from "@/server/modules/session/application/session-service";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";
import { detectionBoxSchema } from "@/server/shared/validation/common-schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().min(1).max(128),
});

const sampleItemSchema = z.object({
  frameIndex: z.number().int().min(0),
  videoTimestampSec: z.number().min(0),
  totalCount: z.number().int().min(0),
  roiCount: z.number().int().min(0).nullable(),
  smoothedCount: z.number().min(0),
  activeTrackIds: z.array(z.number().int()).max(500),
  avgConfidence: z.number().min(0).max(1),
  minConfidence: z.number().min(0).max(1),
  maxConfidence: z.number().min(0).max(1),
  lowConfidenceCount: z.number().int().min(0),
  inferenceMs: z.number().min(0),
  detections: z.array(detectionBoxSchema).max(500),
});

const appendSamplesSchema = z.object({
  samples: z.array(sampleItemSchema).min(1).max(200),
});

interface RouteContext {
  readonly params: Promise<{ readonly id: string }>;
}

export async function POST(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { id } = paramsSchema.parse(await context.params);
    const body: unknown = await request.json();
    const parsed = appendSamplesSchema.parse(body);
    const session = await sessionApplicationService.appendSamples(
      id,
      parsed.samples,
    );
    return jsonSuccess({ session });
  } catch (error) {
    return handleApiError(error);
  }
}
