import { API_ROUTES } from "@/core/constants/api-routes";
import { apiClient } from "@/core/http-client/api-client";
import type {
  ModelsListApiModel,
  WorkerHealthApiModel,
} from "../model/model_model";

export class ModelRemoteDataSource {
  getWorkerHealth(): Promise<WorkerHealthApiModel> {
    return apiClient.get<WorkerHealthApiModel>(API_ROUTES.health);
  }

  listModels(): Promise<ModelsListApiModel> {
    return apiClient.get<ModelsListApiModel>(API_ROUTES.models);
  }
}
