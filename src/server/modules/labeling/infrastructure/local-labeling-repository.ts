import "server-only";
import { randomUUID } from "node:crypto";
import { access, mkdir, open, readFile, readdir, realpath, rename, writeFile } from "node:fs/promises";
import { basename, extname, relative, resolve, sep } from "node:path";
import { BadRequestError, NotFoundError } from "@/server/shared/errors/app-error";
import type {
  LabelingDatasetDto,
  LabelingFrameDetailDto,
  LabelingFrameDto,
  LabelingFrameKey,
  LabelingRepository,
  YoloAnnotationDto,
} from "../domain/labeling-types";

const IMAGE_EXTENSIONS = new Set([".png", ".jpg", ".jpeg", ".webp"]);
const SAFE_SEGMENT = /^[A-Za-z0-9][A-Za-z0-9_-]{0,119}$/;
const FRAME_SECONDS = /^frame_(\d+)s$/i;

function datasetRoot(): string {
  return resolve(/*turbopackIgnore: true*/ process.env.DATASET_ROOT ?? resolve(process.cwd(), "../dataset"));
}

function assertSegment(value: string, label: string): void {
  if (!SAFE_SEGMENT.test(value)) throw new BadRequestError(`Invalid ${label}`);
}

function assertInside(root: string, candidate: string): void {
  const rel = relative(root, candidate);
  if (rel === ".." || rel.startsWith(`..${sep}`) || rel.startsWith(sep)) {
    throw new BadRequestError("Dataset path is outside the configured root");
  }
}

async function safeRealPath(root: string, candidate: string): Promise<string> {
  const rootReal = await realpath(/*turbopackIgnore: true*/ root);
  const candidateReal = await realpath(/*turbopackIgnore: true*/ candidate);
  assertInside(rootReal, candidateReal);
  return candidateReal;
}

function parseYolo(text: string): YoloAnnotationDto[] {
  const rows: YoloAnnotationDto[] = [];
  for (const line of text.split(/\r?\n/)) {
    const value = line.trim();
    if (!value) continue;
    const parts = value.split(/\s+/).map(Number);
    if (parts.length !== 5 || parts.some((item) => !Number.isFinite(item))) continue;
    const [classId, cx, cy, width, height] = parts;
    if (classId === undefined || cx === undefined || cy === undefined || width === undefined || height === undefined) continue;
    rows.push({ classId, cx, cy, width, height });
  }
  return rows;
}

function isFrameReviewed(review: Readonly<Record<string, boolean>>, groupId: string, imageName: string): boolean {
  return review[`${groupId}/${imageName}`] === true || review[`images/${groupId}/${imageName}`] === true;
}

function readPngDimensions(bytes: Uint8Array): { width: number; height: number } {
  if (bytes.byteLength < 24 || bytes[0] !== 137 || bytes[1] !== 80 || bytes[2] !== 78 || bytes[3] !== 71) {
    return { width: 0, height: 0 };
  }
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  return { width: view.getUint32(16), height: view.getUint32(20) };
}

async function readImageDimensions(path: string, extension: string): Promise<{ width: number; height: number }> {
  if (extension !== ".png") return { width: 0, height: 0 };
  const handle = await open(/*turbopackIgnore: true*/ path, "r");
  try {
    const header = new Uint8Array(24);
    const { bytesRead } = await handle.read(header, 0, header.length, 0);
    return bytesRead === header.length ? readPngDimensions(header) : { width: 0, height: 0 };
  } finally {
    await handle.close();
  }
}

async function readClasses(datasetPath: string): Promise<string[]> {
  for (const filename of ["classes.txt", "obj.names"]) {
    try {
      const contents = await readFile(/*turbopackIgnore: true*/ resolve(datasetPath, filename), "utf8");
      const names = contents.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
      if (names.length) return names;
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }
  }
  return ["person"];
}

export class LocalLabelingRepository implements LabelingRepository {
  async listDatasets(): Promise<ReadonlyArray<LabelingDatasetDto>> {
    const root = datasetRoot();
    const entries = await readdir(/*turbopackIgnore: true*/ root, { withFileTypes: true });
    const result: LabelingDatasetDto[] = [];
    for (const entry of entries) {
      if (!entry.isDirectory() || !SAFE_SEGMENT.test(entry.name)) continue;
      const datasetPath = resolve(root, entry.name);
      try {
        await access(/*turbopackIgnore: true*/ resolve(datasetPath, "images"));
        const safeDatasetPath = await safeRealPath(root, datasetPath);
        const classNames = await readClasses(safeDatasetPath);
        const groupsRaw = await readdir(/*turbopackIgnore: true*/ resolve(safeDatasetPath, "images"), { withFileTypes: true });
        const groups = groupsRaw.filter((item) => item.isDirectory() && SAFE_SEGMENT.test(item.name));
        let frameCount = 0;
        let labeledCount = 0;
        const groupDtos = [];
        for (const group of groups) {
          const imageDir = await safeRealPath(root, resolve(safeDatasetPath, "images", group.name));
          const labelDirPath = resolve(safeDatasetPath, "labels", group.name);
          let labelDir: string | null = null;
          try { labelDir = await safeRealPath(root, labelDirPath); }
          catch (error) {
            if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
          }
          const files = await readdir(/*turbopackIgnore: true*/ imageDir, { withFileTypes: true });
          const images = files.filter((file) => file.isFile() && IMAGE_EXTENSIONS.has(extname(file.name).toLowerCase()));
          frameCount += images.length;
          let groupLabeled = 0;
          for (const image of images) {
            if (!labelDir) continue;
            const labelPath = resolve(labelDir, `${basename(image.name, extname(image.name))}.txt`);
            try {
              const content = await readFile(/*turbopackIgnore: true*/ labelPath, "utf8");
              if (parseYolo(content).length > 0) groupLabeled++;
            } catch {
              // Missing YOLO files are valid for unreviewed frames.
            }
          }
          labeledCount += groupLabeled;
          groupDtos.push({ id: group.name, frameCount: images.length });
        }
        groupDtos.sort((a, b) => a.id.localeCompare(b.id));
        result.push({
          id: entry.name,
          name: entry.name,
          classes: classNames,
          groups: groupDtos,
          frameCount,
          labeledCount,
        });
      } catch {
        // Ignore directories that are not valid YOLO datasets.
      }
    }
    return result.sort((a, b) => a.name.localeCompare(b.name));
  }

  async listFrames(datasetId: string, groupId: string): Promise<ReadonlyArray<LabelingFrameDto>> {
    const { datasetPath, imageDir, labelDir, groupId: safeGroup } = await this.resolveGroup(datasetId, groupId);
    const review = await this.readReviewState(datasetPath);
    const entries = await readdir(/*turbopackIgnore: true*/ imageDir, { withFileTypes: true });
    const frames: LabelingFrameDto[] = [];
    for (const entry of entries) {
      const extension = extname(entry.name).toLowerCase();
      if (!entry.isFile() || !IMAGE_EXTENSIONS.has(extension)) continue;
      const id = basename(entry.name, extname(entry.name));
      if (!FRAME_SECONDS.test(id)) continue;
      const imagePath = await safeRealPath(datasetRoot(), resolve(imageDir, entry.name));
      const dimensions = await readImageDimensions(imagePath, extension);
      const labelPath = resolve(labelDir, `${id}.txt`);
      const annotations = await this.readAnnotations(labelPath);
      const reviewed = isFrameReviewed(review, safeGroup, entry.name);
      frames.push({
        id,
        seconds: Number(id.match(FRAME_SECONDS)?.[1] ?? 0),
        width: dimensions.width,
        height: dimensions.height,
        imageUrl: `/api/v1/labeling/datasets/${encodeURIComponent(datasetId)}/images/${encodeURIComponent(safeGroup)}/${encodeURIComponent(id)}`,
        status: reviewed ? (annotations.length ? "labeled" : "empty") : annotations.length ? "needs_review" : "unlabeled",
        annotationCount: annotations.length,
      });
    }
    frames.sort((a, b) => a.seconds - b.seconds);
    return frames;
  }

  async getFrame(key: LabelingFrameKey): Promise<LabelingFrameDetailDto> {
    const { datasetPath, labelDir, imageFiles } = await this.resolveFrame(key);
    const framePath = resolve(labelDir, `${key.frameId}.txt`);
    const annotations = await this.readAnnotations(framePath);
    const review = await this.readReviewState(datasetPath);
    const image = imageFiles.find((file) => basename(file, extname(file)) === key.frameId);
    if (!image) throw new NotFoundError("Frame not found");
    return { annotations, reviewed: isFrameReviewed(review, key.groupId, image) };
  }

  async saveFrame(key: LabelingFrameKey, detail: LabelingFrameDetailDto): Promise<void> {
    const { datasetPath, labelDir, imageFiles } = await this.resolveFrame(key, true);
    const image = imageFiles.find((file) => basename(file, extname(file)) === key.frameId);
    if (!image) throw new NotFoundError("Frame not found");
    const classes = await readClasses(datasetPath);
    for (const annotation of detail.annotations) {
      if (!Number.isInteger(annotation.classId) || annotation.classId < 0 || annotation.classId >= classes.length) {
        throw new BadRequestError("Annotation class id is not defined by this dataset");
      }
    }
    const labelPath = resolve(labelDir, `${key.frameId}.txt`);
    const lines = detail.annotations.map(({ classId, cx, cy, width, height }) => {
      const left = Math.max(0, Math.min(1, cx - width / 2));
      const right = Math.max(0, Math.min(1, cx + width / 2));
      const top = Math.max(0, Math.min(1, cy - height / 2));
      const bottom = Math.max(0, Math.min(1, cy + height / 2));
      const clampedCx = (left + right) / 2;
      const clampedCy = (top + bottom) / 2;
      const clampedWidth = Math.max(0, right - left);
      const clampedHeight = Math.max(0, bottom - top);
      return `${classId} ${clampedCx.toFixed(6)} ${clampedCy.toFixed(6)} ${clampedWidth.toFixed(6)} ${clampedHeight.toFixed(6)}`;
    });
    await this.writeAtomically(labelPath, lines.length ? `${lines.join("\n")}\n` : "");

    const reviewPath = resolve(datasetPath, "review_status.json");
    const review = await this.readReviewState(datasetPath);
    const legacyKey = `${key.groupId}/${image}`;
    const prefixedKey = `images/${key.groupId}/${image}`;
    const reviewKey = Object.prototype.hasOwnProperty.call(review, prefixedKey) &&
      !Object.prototype.hasOwnProperty.call(review, legacyKey) ? prefixedKey : legacyKey;
    review[reviewKey] = detail.reviewed;
    await this.writeAtomically(reviewPath, `${JSON.stringify(review, null, 2)}\n`);
  }

  async resolveImage(key: LabelingFrameKey): Promise<{ readonly path: string; readonly contentType: string }> {
    const { imageDir, imageFiles } = await this.resolveFrame(key);
    const image = imageFiles.find((file) => basename(file, extname(file)) === key.frameId);
    if (!image) throw new NotFoundError("Frame not found");
    const path = await safeRealPath(datasetRoot(), resolve(imageDir, image));
    const extension = extname(image).toLowerCase();
    const contentType = extension === ".png" ? "image/png" : extension === ".webp" ? "image/webp" : "image/jpeg";
    return { path, contentType };
  }

  private async resolveGroup(datasetId: string, groupId: string, createLabels = false) {
    assertSegment(datasetId, "dataset id");
    assertSegment(groupId, "group id");
    const root = datasetRoot();
    const datasetPath = await safeRealPath(root, resolve(root, datasetId));
    const imageDir = await safeRealPath(root, resolve(datasetPath, "images", groupId));
    const labelDirCandidate = resolve(datasetPath, "labels", groupId);
    assertInside(datasetPath, labelDirCandidate);
    if (createLabels) {
      await mkdir(/*turbopackIgnore: true*/ labelDirCandidate, { recursive: true });
    }
    let labelDir = labelDirCandidate;
    try { labelDir = await safeRealPath(root, labelDirCandidate); }
    catch (error) {
      if (createLabels) throw new NotFoundError("Label folder not found");
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }
    return { datasetPath, imageDir, labelDir, groupId };
  }

  private async resolveFrame(key: LabelingFrameKey, createLabels = false) {
    assertSegment(key.frameId, "frame id");
    if (!FRAME_SECONDS.test(key.frameId)) throw new BadRequestError("Invalid frame id");
    const group = await this.resolveGroup(key.datasetId, key.groupId, createLabels);
    const entries = await readdir(/*turbopackIgnore: true*/ group.imageDir, { withFileTypes: true });
    const imageFiles = entries
      .filter((entry) => entry.isFile() && IMAGE_EXTENSIONS.has(extname(entry.name).toLowerCase()))
      .map((entry) => entry.name);
    const found = imageFiles.some((file) => basename(file, extname(file)) === key.frameId);
    if (!found) throw new NotFoundError("Frame not found");
    return { ...group, imageFiles };
  }

  private async readAnnotations(path: string): Promise<YoloAnnotationDto[]> {
    try { return parseYolo(await readFile(/*turbopackIgnore: true*/ path, "utf8")); }
    catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") return [];
      throw error;
    }
  }

  private async readReviewState(datasetPath: string): Promise<Record<string, boolean>> {
    try {
      const value: unknown = JSON.parse(await readFile(/*turbopackIgnore: true*/ resolve(datasetPath, "review_status.json"), "utf8"));
      if (typeof value !== "object" || value === null || Array.isArray(value)) {
        throw new BadRequestError("Dataset review_status.json must contain an object");
      }
      return Object.fromEntries(Object.entries(value).map(([key, reviewed]) => [key, reviewed === true]));
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") return {};
      throw error;
    }
  }

  private async writeAtomically(path: string, content: string): Promise<void> {
    const temporaryPath = `${path}.${randomUUID()}.tmp`;
    await writeFile(/*turbopackIgnore: true*/ temporaryPath, content, "utf8");
    await rename(/*turbopackIgnore: true*/ temporaryPath, path);
  }
}
