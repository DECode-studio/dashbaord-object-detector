import { z } from "zod";

const SafeSegmentSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_-]{0,119}$/);

export const DatasetParamsSchema = z.object({
  datasetId: SafeSegmentSchema,
});

export const GroupParamsSchema = DatasetParamsSchema.extend({
  groupId: SafeSegmentSchema,
});

export const FrameParamsSchema = GroupParamsSchema.extend({
  frameId: z.string().regex(/^frame_\d+s$/i),
});

export const AnnotationSchema = z.object({
  classId: z.number().int().nonnegative(),
  cx: z.number().min(0).max(1),
  cy: z.number().min(0).max(1),
  width: z.number().positive().max(1),
  height: z.number().positive().max(1),
}).superRefine((box, context) => {
  if (box.cx - box.width / 2 < 0 || box.cx + box.width / 2 > 1 ||
      box.cy - box.height / 2 < 0 || box.cy + box.height / 2 > 1) {
    context.addIssue({ code: "custom", message: "Box must stay within image bounds" });
  }
});

export const SaveFrameSchema = z.object({
  annotations: z.array(AnnotationSchema).max(1000),
  reviewed: z.boolean(),
});
