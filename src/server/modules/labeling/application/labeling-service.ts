import type {
  LabelingDatasetDto,
  LabelingFrameDetailDto,
  LabelingFrameDto,
  LabelingFrameKey,
  LabelingRepository,
} from "../domain/labeling-types";

export class LabelingApplicationService {
  constructor(private readonly repository: LabelingRepository) {}

  listDatasets(): Promise<ReadonlyArray<LabelingDatasetDto>> {
    return this.repository.listDatasets();
  }

  listFrames(datasetId: string, groupId: string): Promise<ReadonlyArray<LabelingFrameDto>> {
    return this.repository.listFrames(datasetId, groupId);
  }

  getFrame(key: LabelingFrameKey): Promise<LabelingFrameDetailDto> {
    return this.repository.getFrame(key);
  }

  saveFrame(key: LabelingFrameKey, detail: LabelingFrameDetailDto): Promise<void> {
    return this.repository.saveFrame(key, detail);
  }

  resolveImage(key: LabelingFrameKey): Promise<{ readonly path: string; readonly contentType: string }> {
    return this.repository.resolveImage(key);
  }
}
