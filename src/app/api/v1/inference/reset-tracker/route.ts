import { z } from "zod";
import { inferenceApplicationService } from "@/server/modules/inference/application/inference-service";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const resetTrackerSchema = z.object({
  modelId: z.string().min(1).max(128).nullable().optional(),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const rawBody: unknown = await request.json().catch(() => ({}));
    const parsed = resetTrackerSchema.parse(rawBody);
    const result = await inferenceApplicationService.resetTracker(
      parsed.modelId ?? null,
    );
    return jsonSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
