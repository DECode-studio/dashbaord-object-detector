import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { z } from "zod";
import { videoApplicationService } from "@/server/modules/video/application/video-service";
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
  request: Request,
  context: RouteContext,
): Promise<Response> {
  try {
    const rawParams = await context.params;
    const { filename } = paramsSchema.parse(rawParams);
    const file = await videoApplicationService.resolveVideoFile(
      decodeURIComponent(filename),
    );

    const rangeHeader = request.headers.get("range");
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader.trim());
      if (match) {
        const start = match[1] ? Number.parseInt(match[1], 10) : 0;
        const end = match[2]
          ? Math.min(Number.parseInt(match[2], 10), file.sizeBytes - 1)
          : file.sizeBytes - 1;

        if (
          Number.isFinite(start) &&
          Number.isFinite(end) &&
          start >= 0 &&
          start <= end &&
          end < file.sizeBytes
        ) {
          const chunkSize = end - start + 1;
          const stream = createReadStream(file.absolutePath, { start, end });
          const webStream = Readable.toWeb(stream) as ReadableStream<Uint8Array>;
          return new Response(webStream, {
            status: 206,
            headers: {
              "Content-Range": `bytes ${start}-${end}/${file.sizeBytes}`,
              "Accept-Ranges": "bytes",
              "Content-Length": String(chunkSize),
              "Content-Type": file.mimeType,
              "Cache-Control": "no-store",
            },
          });
        }
      }
    }

    const stream = createReadStream(file.absolutePath);
    const webStream = Readable.toWeb(stream) as ReadableStream<Uint8Array>;
    return new Response(webStream, {
      status: 200,
      headers: {
        "Content-Length": String(file.sizeBytes),
        "Accept-Ranges": "bytes",
        "Content-Type": file.mimeType,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
