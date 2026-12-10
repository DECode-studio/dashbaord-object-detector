import { z } from "zod";
import { sessionApplicationService } from "@/server/modules/session/application/session-service";
import { handleApiError } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  filename: z.string().min(1).max(255),
});

interface RouteContext {
  readonly params: Promise<{ readonly filename: string }>;
}

export async function GET(
  _request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { filename } = paramsSchema.parse(await context.params);
    const snapshot = await sessionApplicationService.readSnapshotBytes(
      decodeURIComponent(filename),
    );
    return new Response(new Uint8Array(snapshot.bytes), {
      status: 200,
      headers: {
        "Content-Type": snapshot.mimeType,
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
