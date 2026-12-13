import type { LabelingRepository } from "@/client/domain/labeling/repository/labeling_repository";
import type {
  LabelingDatasetEntity,
  LabelingFrameDetailEntity,
  LabelingFrameEntity,
  YoloBoxEntity,
} from "@/client/domain/labeling/entity/labeling_entity";
import type { LabelingRemoteDataSource } from "../data_source/labeling_data_source";

export class LabelingRepositoryImpl implements LabelingRepository {
  constructor(private readonly dataSource: LabelingRemoteDataSource) {}

  async listDatasets(): Promise<ReadonlyArray<LabelingDatasetEntity>> {
    return (await this.dataSource.listDatasets()).datasets;
  }

  async listFrames(datasetId: string, groupId: string): Promise<ReadonlyArray<LabelingFrameEntity>> {
    return (await this.dataSource.listFrames(datasetId, groupId)).frames;
  }

  getFrame(datasetId: string, groupId: string, frameId: string): Promise<LabelingFrameDetailEntity> {
    return this.dataSource.getFrame(datasetId, groupId, frameId);
  }

  async saveFrame(
    datasetId: string,
    groupId: string,
    frameId: string,
    annotations: ReadonlyArray<YoloBoxEntity>,
    reviewed: boolean,
  ): Promise<void> {
    await this.dataSource.saveFrame(datasetId, groupId, frameId, { annotations, reviewed });
  }
}
