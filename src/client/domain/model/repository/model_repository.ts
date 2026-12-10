import type {
  ModelCheckpointEntity,
  WorkerHealthEntity,
} from "../entity/model_entity";

export interface ModelRepository {
  getWorkerHealth(): Promise<WorkerHealthEntity>;
  listModels(): Promise<ReadonlyArray<ModelCheckpointEntity>>;
}
