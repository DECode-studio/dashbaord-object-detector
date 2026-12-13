import { labelingApplicationService } from "@/server/modules/labeling/application/labeling-instance";
import { GroupParamsSchema } from "@/server/modules/labeling/application/labeling-validation";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteProps {
  readonly params: Promise<{ readonly datasetId: string; readonly groupId: string }>;
}

export async function GET(_request: Request, { params }: RouteProps): Promise<Response> {
  try {
    const { datasetId, groupId } = GroupParamsSchema.parse(await params);
    const frames = await labelingApplicationService.listFrames(datasetId, groupId);
    return jsonSuccess({ frames });
  } catch (error) {
    return handleApiError(error);
  }
}
