import { z } from "zod";
import { roiPresetApplicationService } from "@/server/modules/roi/application/roi-service";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";
import { roiPolygonSchema } from "@/server/shared/validation/common-schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const querySchema = z.object({
  videoName: z.string().min(1).max(255).optional(),
});

const createPresetSchema = z.object({
  name: z.string().trim().min(1).max(120),
  videoName: z.string().trim().min(1).max(255).nullable().optional(),
  polygon: roiPolygonSchema,
});

export async function GET(request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);
    const parsed = querySchema.parse({
      videoName: url.searchParams.get("videoName") ?? undefined,
    });
    const presets = await roiPresetApplicationService.listPresets(parsed.videoName);
    return jsonSuccess({ presets });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request): Promise<Response> {
  try {
    const body: unknown = await request.json();
    const parsed = createPresetSchema.parse(body);
    const preset = await roiPresetApplicationService.createPreset({
      name: parsed.name,
      videoName: parsed.videoName ?? null,
      polygon: parsed.polygon,
    });
    return jsonSuccess({ preset }, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
