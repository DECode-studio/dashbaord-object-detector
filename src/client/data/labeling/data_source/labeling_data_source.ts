import { API_ROUTES } from "@/core/constants/api-routes";
import { apiClient } from "@/core/http-client/api-client";
import type {
  LabelingDatasetsModel,
  LabelingFrameModel,
  LabelingFramesModel,
  SaveLabelingFrameModel,
} from "../model/labeling_model";

export class LabelingRemoteDataSource {
  listDatasets(): Promise<LabelingDatasetsModel> {
    return apiClient.get<LabelingDatasetsModel>(API_ROUTES.labelingDatasets);
  }

  listFrames(datasetId: string, groupId: string): Promise<LabelingFramesModel> {
    return apiClient.get<LabelingFramesModel>(API_ROUTES.labelingFrames(datasetId, groupId));
  }

  getFrame(datasetId: string, groupId: string, frameId: string): Promise<LabelingFrameModel> {
    return apiClient.get<LabelingFrameModel>(API_ROUTES.labelingFrame(datasetId, groupId, frameId));
  }

  async saveFrame(
    datasetId: string,
    groupId: string,
    frameId: string,
    body: SaveLabelingFrameModel,
  ): Promise<void> {
    await apiClient.putJson<{ readonly saved: boolean }, SaveLabelingFrameModel>(
      API_ROUTES.labelingFrame(datasetId, groupId, frameId),
      body,
    );
  }
}
