import { z } from "zod";
import { sessionApplicationService } from "@/server/modules/session/application/session-service";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";
import { auditIssueTagSchema } from "@/server/shared/validation/common-schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().min(1).max(128),
});

const createAuditSchema = z.object({
  frameIndex: z.number().int().min(0),
  videoTimestampSec: z.number().min(0),
  predictedCount: z.number().int().min(0),
  predictedRoiCount: z.number().int().min(0).nullable(),
  truePositives: z.number().int().min(0),
  falsePositives: z.number().int().min(0),
  falseNegatives: z.number().int().min(0),
  issueTags: z.array(auditIssueTagSchema).max(12).default([]),
  note: z.string().trim().max(1000).nullable().optional(),
  snapshotBase64: z.string().nullable().optional(),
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
    const parsed = createAuditSchema.parse(body);
    const result = await sessionApplicationService.addAudit(id, {
      frameIndex: parsed.frameIndex,
      videoTimestampSec: parsed.videoTimestampSec,
      predictedCount: parsed.predictedCount,
      predictedRoiCount: parsed.predictedRoiCount,
      truePositives: parsed.truePositives,
      falsePositives: parsed.falsePositives,
      falseNegatives: parsed.falseNegatives,
      issueTags: parsed.issueTags,
      note: parsed.note ?? null,
      snapshotBase64: parsed.snapshotBase64 ?? null,
    });
    return jsonSuccess(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
