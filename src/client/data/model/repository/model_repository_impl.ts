import type {
  ModelCheckpointEntity,
  WorkerHealthEntity,
} from "@/client/domain/model/entity/model_entity";
import type { ModelRepository } from "@/client/domain/model/repository/model_repository";
import type { ModelRemoteDataSource } from "../data_source/model_data_source";

export class ModelRepositoryImpl implements ModelRepository {
  constructor(private readonly dataSource: ModelRemoteDataSource) {}

  async getWorkerHealth(): Promise<WorkerHealthEntity> {
    const response = await this.dataSource.getWorkerHealth();
    return {
      status: response.worker.status,
      device: response.worker.device,
      gpuAvailable: response.worker.gpuAvailable,
      gpuName: response.worker.gpuName,
      loadedModels: response.worker.loadedModels,
      defaultModelId: response.worker.defaultModelId,
    };
  }

  async listModels(): Promise<ReadonlyArray<ModelCheckpointEntity>> {
    const response = await this.dataSource.listModels();
    return response.models.map((item) => ({
      id: item.id,
      name: item.name,
      runDir: item.runDir,
      relativePath: item.relativePath,
      architecture: item.architecture,
      datasetName: item.datasetName,
      trainedImgsz: item.trainedImgsz,
      epochs: item.epochs,
      recommendedConf: item.recommendedConf,
      recommendedIou: item.recommendedIou,
      map50: item.map50,
      precision: item.precision,
      recall: item.recall,
      map50_95: item.map50_95,
      isDefault: item.isDefault,
    }));
  }
}
