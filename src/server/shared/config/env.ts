import { resolve } from "node:path";
import { z } from "zod";

const serverEnvSchema = z.object({
  DATABASE_URL: z.string().min(1).default("file:../data/analytics.db"),
  INFERENCE_SERVICE_URL: z.string().url().default("http://127.0.0.1:8000"),
  VIDEO_PRESETS_DIR: z.string().min(1).default("/projects/crowd-counting/video"),
  SNAPSHOTS_DIR: z
    .string()
    .min(1)
    .default(resolve(process.cwd(), "data/snapshots")),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) {
    return cachedEnv;
  }
  cachedEnv = serverEnvSchema.parse({
    DATABASE_URL: process.env.DATABASE_URL,
    INFERENCE_SERVICE_URL: process.env.INFERENCE_SERVICE_URL,
    VIDEO_PRESETS_DIR: process.env.VIDEO_PRESETS_DIR,
    SNAPSHOTS_DIR: process.env.SNAPSHOTS_DIR,
  });
  return cachedEnv;
}
