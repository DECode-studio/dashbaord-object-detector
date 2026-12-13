export interface YoloAnnotationDto {
  readonly classId: number;
  readonly cx: number;
  readonly cy: number;
  readonly width: number;
  readonly height: number;
}

export interface LabelingFrameDto {
  readonly id: string;
  readonly seconds: number;
  readonly width: number;
  readonly height: number;
  readonly imageUrl: string;
  readonly status: "labeled" | "empty" | "needs_review" | "unlabeled";
  readonly annotationCount: number;
}

export interface LabelingGroupDto {
  readonly id: string;
  readonly frameCount: number;
}

export interface LabelingDatasetDto {
  readonly id: string;
  readonly name: string;
  readonly classes: ReadonlyArray<string>;
  readonly groups: ReadonlyArray<LabelingGroupDto>;
  readonly frameCount: number;
  readonly labeledCount: number;
}

export interface LabelingFrameDetailDto {
  readonly annotations: ReadonlyArray<YoloAnnotationDto>;
  readonly reviewed: boolean;
}

export interface LabelingFrameKey {
  readonly datasetId: string;
  readonly groupId: string;
  readonly frameId: string;
}

export interface LabelingRepository {
  listDatasets(): Promise<ReadonlyArray<LabelingDatasetDto>>;
  listFrames(datasetId: string, groupId: string): Promise<ReadonlyArray<LabelingFrameDto>>;
  getFrame(key: LabelingFrameKey): Promise<LabelingFrameDetailDto>;
  saveFrame(key: LabelingFrameKey, detail: LabelingFrameDetailDto): Promise<void>;
  resolveImage(key: LabelingFrameKey): Promise<{ readonly path: string; readonly contentType: string }>;
}
