import { readFile } from "node:fs/promises";
import { labelingApplicationService } from "@/server/modules/labeling/application/labeling-instance";
import { FrameParamsSchema } from "@/server/modules/labeling/application/labeling-validation";
import type { LabelingFrameKey } from "@/server/modules/labeling/domain/labeling-types";
import { handleApiError } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface RouteProps {
  readonly params: Promise<LabelingFrameKey>;
}

export async function GET(_request: Request, { params }: RouteProps): Promise<Response> {
  try {
    const image = await labelingApplicationService.resolveImage(FrameParamsSchema.parse(await params));
    const bytes = new Uint8Array(await readFile(/*turbopackIgnore: true*/ image.path));
    return new Response(bytes, {
      headers: {
        "Content-Type": image.contentType,
        "Cache-Control": "private, max-age=3600",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
