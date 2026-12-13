import { labelingApplicationService } from "@/server/modules/labeling/application/labeling-instance";
import { FrameParamsSchema, SaveFrameSchema } from "@/server/modules/labeling/application/labeling-validation";
import type { LabelingFrameKey } from "@/server/modules/labeling/domain/labeling-types";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteProps {
  readonly params: Promise<LabelingFrameKey>;
}

export async function GET(_request: Request, { params }: RouteProps): Promise<Response> {
  try {
    const frame = await labelingApplicationService.getFrame(FrameParamsSchema.parse(await params));
    return jsonSuccess(frame);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PUT(request: Request, { params }: RouteProps): Promise<Response> {
  try {
    const body: unknown = await request.json();
    const detail = SaveFrameSchema.parse(body);
    await labelingApplicationService.saveFrame(FrameParamsSchema.parse(await params), detail);
    return jsonSuccess({ saved: true });
  } catch (error) {
    return handleApiError(error);
  }
}
