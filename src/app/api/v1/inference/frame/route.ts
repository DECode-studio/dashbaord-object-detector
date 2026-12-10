import { z } from "zod";
import { inferenceApplicationService } from "@/server/modules/inference/application/inference-service";
import { BadRequestError } from "@/server/shared/errors/app-error";
import { handleApiError, jsonSuccess } from "@/server/shared/http/response";
import { allowedImgszSchema } from "@/server/shared/validation/common-schemas";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const frameParamsSchema = z.object({
  modelId: z.string().min(1).max(128),
  conf: z.coerce.number().min(0.01).max(1),
  iou: z.coerce.number().min(0.05).max(1),
  imgsz: z.coerce.number().pipe(allowedImgszSchema),
  trackerEnabled: z
    .string()
    .optional()
    .transform((v) => v !== "false"),
  streamSessionId: z.string().min(1).max(128).default("default"),
});

export async function POST(request: Request): Promise<Response> {
  try {
    const formData = await request.formData();
    const imageEntry = formData.get("image");
    if (!(imageEntry instanceof File)) {
      throw new BadRequestError("Form field 'image' must be a valid image file");
    }

    const parsed = frameParamsSchema.parse({
      modelId: formData.get("modelId"),
      conf: formData.get("conf"),
      iou: formData.get("iou"),
      imgsz: formData.get("imgsz"),
      trackerEnabled: formData.get("trackerEnabled") ?? "true",
      streamSessionId: formData.get("streamSessionId") ?? "default",
    });

    const arrayBuffer = await imageEntry.arrayBuffer();
    const result = await inferenceApplicationService.detectFrame({
      imageBuffer: Buffer.from(arrayBuffer),
      mimeType: imageEntry.type || "image/jpeg",
      modelId: parsed.modelId,
      conf: parsed.conf,
      iou: parsed.iou,
      imgsz: parsed.imgsz,
      trackerEnabled: parsed.trackerEnabled,
      streamSessionId: parsed.streamSessionId,
    });

    return jsonSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
