import type {
  LabelingDatasetEntity,
  LabelingFrameDetailEntity,
  LabelingFrameEntity,
  YoloBoxEntity,
} from "../entity/labeling_entity";

export interface LabelingRepository {
  listDatasets(): Promise<ReadonlyArray<LabelingDatasetEntity>>;
  listFrames(datasetId: string, groupId: string): Promise<ReadonlyArray<LabelingFrameEntity>>;
  getFrame(datasetId: string, groupId: string, frameId: string): Promise<LabelingFrameDetailEntity>;
  saveFrame(
    datasetId: string,
    groupId: string,
    frameId: string,
    annotations: ReadonlyArray<YoloBoxEntity>,
    reviewed: boolean,
  ): Promise<void>;
}
