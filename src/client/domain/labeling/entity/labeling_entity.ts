export const LABEL_STATUSES = ["labeled", "empty", "needs_review", "unlabeled"] as const;
export type LabelStatus = (typeof LABEL_STATUSES)[number];

export interface YoloBoxEntity {
  readonly classId: number;
  readonly cx: number;
  readonly cy: number;
  readonly width: number;
  readonly height: number;
}

export interface LabelingSuggestionEntity extends YoloBoxEntity {
  readonly confidence: number;
  readonly modelId: string;
  readonly modelName: string;
  readonly modelIndex: number;
}

export interface LabelingFrameEntity {
  readonly id: string;
  readonly seconds: number;
  readonly width: number;
  readonly height: number;
  readonly imageUrl: string;
  readonly status: LabelStatus;
  readonly annotationCount: number;
}

export interface LabelingGroupEntity {
  readonly id: string;
  readonly frameCount: number;
}

export interface LabelingDatasetEntity {
  readonly id: string;
  readonly name: string;
  readonly classes: ReadonlyArray<string>;
  readonly groups: ReadonlyArray<LabelingGroupEntity>;
  readonly frameCount: number;
  readonly labeledCount: number;
}

export interface LabelingFrameDetailEntity {
  readonly annotations: ReadonlyArray<YoloBoxEntity>;
  readonly reviewed: boolean;
}
