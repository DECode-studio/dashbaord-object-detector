import { z } from "zod";
import { roiPresetApplicationService } from "@/server/modules/roi/application/roi-service";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().min(1).max(128),
});

interface RouteContext {
  readonly params: Promise<{ readonly id: string }>;
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { id } = paramsSchema.parse(await context.params);
    await roiPresetApplicationService.deletePreset(id);
    return jsonSuccess({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
