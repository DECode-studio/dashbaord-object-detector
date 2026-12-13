import type {
  LabelingDatasetEntity,
  LabelingFrameDetailEntity,
  LabelingFrameEntity,
  YoloBoxEntity,
} from "@/client/domain/labeling/entity/labeling_entity";

export interface LabelingDatasetsModel {
  readonly datasets: ReadonlyArray<LabelingDatasetEntity>;
}

export interface LabelingFramesModel {
  readonly frames: ReadonlyArray<LabelingFrameEntity>;
}

export type LabelingFrameModel = LabelingFrameDetailEntity;

export interface SaveLabelingFrameModel {
  readonly annotations: ReadonlyArray<YoloBoxEntity>;
  readonly reviewed: boolean;
}
