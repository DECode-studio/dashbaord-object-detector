import { readdir, stat } from "node:fs/promises";
import { basename, extname, resolve, sep } from "node:path";
import { getServerEnv } from "@/server/shared/config/env";
import { BadRequestError, NotFoundError } from "@/server/shared/errors/app-error";
import type {
  PresetVideoDto,
  VideoFileHandle,
  VideoRepository,
} from "../domain/video-types";

const EXTENSION_MIME_MAP: Readonly<Record<string, string>> = {
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
  ".mkv": "video/x-matroska",
};

function getVideoMimeType(filename: string): string | null {
  const ext = extname(filename).toLowerCase();
  return EXTENSION_MIME_MAP[ext] ?? null;
}

export class LocalVideoRepository implements VideoRepository {
  async listPresets(): Promise<ReadonlyArray<PresetVideoDto>> {
    const { VIDEO_PRESETS_DIR } = getServerEnv();
    const rootDir = resolve(VIDEO_PRESETS_DIR);
    try {
      const entries = await readdir(rootDir, { withFileTypes: true });
      const items: PresetVideoDto[] = [];
      for (const entry of entries) {
        if (!entry.isFile()) {
          continue;
        }
        const mimeType = getVideoMimeType(entry.name);
        if (!mimeType) {
          continue;
        }
        const fullPath = resolve(rootDir, entry.name);
        const info = await stat(fullPath);
        items.push({
          filename: entry.name,
          sizeBytes: info.size,
          modifiedAt: info.mtime.toISOString(),
          mimeType,
        });
      }
      items.sort((a, b) => a.filename.localeCompare(b.filename));
      return items;
    } catch {
      return [];
    }
  }

  async resolveFile(filename: string): Promise<VideoFileHandle> {
    const cleanName = basename(filename);
    if (cleanName !== filename || filename.includes("..")) {
      throw new BadRequestError("Invalid video filename");
    }
    const mimeType = getVideoMimeType(cleanName);
    if (!mimeType) {
      throw new BadRequestError("Unsupported video file format");
    }

    const { VIDEO_PRESETS_DIR } = getServerEnv();
    const rootDir = resolve(VIDEO_PRESETS_DIR);
    const fullPath = resolve(rootDir, cleanName);
    if (!fullPath.startsWith(`${rootDir}${sep}`)) {
      throw new BadRequestError("Invalid video path");
    }

    try {
      const info = await stat(fullPath);
      if (!info.isFile()) {
        throw new NotFoundError(`Video not found: ${cleanName}`);
      }
      return {
        absolutePath: fullPath,
        filename: cleanName,
        sizeBytes: info.size,
        mimeType,
      };
    } catch (error) {
      if (error instanceof NotFoundError || error instanceof BadRequestError) {
        throw error;
      }
      throw new NotFoundError(`Video not found: ${cleanName}`);
    }
  }
}
