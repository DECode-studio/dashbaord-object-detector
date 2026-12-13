import type {
  LabelingDatasetEntity,
  LabelingFrameDetailEntity,
  LabelingFrameEntity,
  YoloBoxEntity,
} from "../entity/labeling_entity";
import type { LabelingRepository } from "../repository/labeling_repository";

export class LabelingUseCase {
  constructor(private readonly repository: LabelingRepository) {}

  listDatasets(): Promise<ReadonlyArray<LabelingDatasetEntity>> {
    return this.repository.listDatasets();
  }

  listFrames(datasetId: string, groupId: string): Promise<ReadonlyArray<LabelingFrameEntity>> {
    return this.repository.listFrames(datasetId, groupId);
  }

  getFrame(datasetId: string, groupId: string, frameId: string): Promise<LabelingFrameDetailEntity> {
    return this.repository.getFrame(datasetId, groupId, frameId);
  }

  saveFrame(
    datasetId: string,
    groupId: string,
    frameId: string,
    annotations: ReadonlyArray<YoloBoxEntity>,
    reviewed: boolean,
  ): Promise<void> {
    return this.repository.saveFrame(datasetId, groupId, frameId, annotations, reviewed);
  }
}
