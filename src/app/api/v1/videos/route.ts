import { videoApplicationService } from "@/server/modules/video/application/video-service";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(): Promise<Response> {
  try {
    const videos = await videoApplicationService.listPresetVideos();
    return jsonSuccess({ videos });
  } catch (error) {
    return handleApiError(error);
  }
}
