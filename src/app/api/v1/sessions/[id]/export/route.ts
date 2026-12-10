import { z } from "zod";
import { sessionApplicationService } from "@/server/modules/session/application/session-service";
import { handleApiError } from "@/server/shared/http/response";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const paramsSchema = z.object({
  id: z.string().min(1).max(128),
});

const querySchema = z.object({
  format: z.enum(["csv", "json"]).default("csv"),
});

interface RouteContext {
  readonly params: Promise<{ readonly id: string }>;
}

export async function GET(
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const { id } = paramsSchema.parse(await context.params);
    const url = new URL(request.url);
    const { format } = querySchema.parse({
      format: url.searchParams.get("format") ?? "csv",
    });

    if (format === "json") {
      const detail = await sessionApplicationService.getSessionDetail(id);
      const safeSlug = detail.id.replace(/[^a-zA-Z0-9_-]/g, "");
      return new Response(JSON.stringify(detail, null, 2), {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Content-Disposition": `attachment; filename="crowd-analytics-${safeSlug}.json"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const csv = await sessionApplicationService.exportSessionCsv(id);
    return new Response(csv.content, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${csv.filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
