import type {
  ModelCheckpointEntity,
  WorkerHealthEntity,
} from "../entity/model_entity";
import type { ModelRepository } from "../repository/model_repository";

export class GetWorkerHealthUseCase {
  constructor(private readonly repository: ModelRepository) {}

  execute(): Promise<WorkerHealthEntity> {
    return this.repository.getWorkerHealth();
  }
}

export class GetModelsUseCase {
  constructor(private readonly repository: ModelRepository) {}

  execute(): Promise<ReadonlyArray<ModelCheckpointEntity>> {
    return this.repository.listModels();
  }
}
