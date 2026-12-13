import { labelingApplicationService } from "@/server/modules/labeling/application/labeling-instance";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const datasets = await labelingApplicationService.listDatasets();
    return jsonSuccess({ datasets });
  } catch (error) {
    return handleApiError(error);
  }
}
