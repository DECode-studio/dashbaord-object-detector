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
  cx: z.number().finite().min(0).max(1),
  cy: z.number().finite().min(0).max(1),
  width: z.number().finite().positive().max(1),
  height: z.number().finite().positive().max(1),
});

export const SaveFrameSchema = z.object({
  annotations: z.array(AnnotationSchema),
  reviewed: z.boolean(),
});
