export interface WorkerHealthDto {
  readonly status: "ok";
  readonly device: string;
  readonly gpuAvailable: boolean;
  readonly gpuName: string | null;
  readonly loadedModels: ReadonlyArray<string>;
  readonly defaultModelId: string | null;
}

export interface InferenceModelDto {
  readonly id: string;
  readonly name: string;
  readonly runDir: string;
  readonly relativePath: string;
  readonly architecture: string;
  readonly datasetName: string;
  readonly trainedImgsz: number;
  readonly epochs: number;
  readonly recommendedConf: number;
  readonly recommendedIou: number;
  readonly map50: number | null;
  readonly precision: number | null;
  readonly recall: number | null;
  readonly map50_95: number | null;
  readonly isDefault: boolean;
}

export interface ModelGateway {
  getHealth(): Promise<WorkerHealthDto>;
  listModels(): Promise<ReadonlyArray<InferenceModelDto>>;
}
