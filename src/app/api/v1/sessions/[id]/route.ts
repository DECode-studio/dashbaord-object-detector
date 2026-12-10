import { z } from "zod";
import { sessionApplicationService } from "@/server/modules/session/application/session-service";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";
import { roiPolygonSchema } from "@/server/shared/validation/common-schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().min(1).max(128),
});

const updateSessionSchema = z.object({
  title: z.string().trim().min(1).max(200).optional(),
  status: z.enum(["RUNNING", "COMPLETED", "STOPPED"]).optional(),
  notes: z.string().max(1000).nullable().optional(),
  roiPresetId: z.string().min(1).max(128).nullable().optional(),
  roiPolygon: roiPolygonSchema.nullable().optional(),
});

interface RouteContext {
  readonly params: Promise<{ readonly id: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { id } = paramsSchema.parse(await context.params);
    const session = await sessionApplicationService.getSessionDetail(id);
    return jsonSuccess({ session });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { id } = paramsSchema.parse(await context.params);
    const body: unknown = await request.json();
    const parsed = updateSessionSchema.parse(body);
    const session = await sessionApplicationService.updateSession(id, parsed);
    return jsonSuccess({ session });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { id } = paramsSchema.parse(await context.params);
    await sessionApplicationService.deleteSession(id);
    return jsonSuccess({ deleted: true });
  } catch (error) {
    return handleApiError(error);
  }
}
