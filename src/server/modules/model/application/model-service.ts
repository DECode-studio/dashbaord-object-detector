import type {
  InferenceModelDto,
  ModelGateway,
  WorkerHealthDto,
} from "../domain/model-types";
import { HttpModelGateway } from "../infrastructure/inference-model-gateway";

export class ModelApplicationService {
  constructor(private readonly gateway: ModelGateway) {}

  async getWorkerHealth(): Promise<WorkerHealthDto> {
    return this.gateway.getHealth();
  }

  async listModels(): Promise<ReadonlyArray<InferenceModelDto>> {
    return this.gateway.listModels();
  }
}

export const modelApplicationService = new ModelApplicationService(
  new HttpModelGateway(),
);
