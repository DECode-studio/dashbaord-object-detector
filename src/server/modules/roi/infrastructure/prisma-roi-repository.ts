import type { RoiPreset as PrismaRoiPreset } from "@prisma/client";
import { ensureSqliteWal, prisma } from "@/server/shared/db/prisma";
import { NotFoundError } from "@/server/shared/errors/app-error";
import { roiPolygonSchema } from "@/server/shared/validation/common-schemas";
import type {
  CreateRoiPresetInput,
  RoiPresetDto,
  RoiPresetRepository,
} from "../domain/roi-types";

function mapPreset(record: PrismaRoiPreset): RoiPresetDto {
  const parsedPolygon = roiPolygonSchema.safeParse(JSON.parse(record.polygonJson));
  return {
    id: record.id,
    name: record.name,
    videoName: record.videoName,
    polygon: parsedPolygon.success ? parsedPolygon.data : [],
    createdAt: record.createdAt.toISOString(),
    updatedAt: record.updatedAt.toISOString(),
  };
}

export class PrismaRoiPresetRepository implements RoiPresetRepository {
  async list(videoName?: string): Promise<ReadonlyArray<RoiPresetDto>> {
    await ensureSqliteWal();
    const records = await prisma.roiPreset.findMany({
      where: videoName ? { OR: [{ videoName }, { videoName: null }] } : undefined,
      orderBy: { createdAt: "desc" },
    });
    return records.map(mapPreset);
  }

  async create(input: CreateRoiPresetInput): Promise<RoiPresetDto> {
    await ensureSqliteWal();
    const record = await prisma.roiPreset.create({
      data: {
        name: input.name,
        videoName: input.videoName,
        polygonJson: JSON.stringify(input.polygon),
      },
    });
    return mapPreset(record);
  }

  async delete(id: string): Promise<void> {
    await ensureSqliteWal();
    const existing = await prisma.roiPreset.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundError(`ROI preset not found: ${id}`);
    }
    await prisma.roiPreset.delete({ where: { id } });
  }
}
