import { LabelingApplicationService } from "./labeling-service";
import { LocalLabelingRepository } from "../infrastructure/local-labeling-repository";

export const labelingApplicationService = new LabelingApplicationService(
  new LocalLabelingRepository(),
);
