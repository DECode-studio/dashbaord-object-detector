import { modelApplicationService } from "@/server/modules/model/application/model-service";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const models = await modelApplicationService.listModels();
    return jsonSuccess({ models });
  } catch (error) {
    return handleApiError(error);
  }
}
