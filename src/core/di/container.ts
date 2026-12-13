import { Container, InjectionToken, type Token } from "@needle-di/core";
import { InferenceRemoteDataSource } from "@/client/data/inference/data_source/inference_data_source";
import { InferenceRepositoryImpl } from "@/client/data/inference/repository/inference_repository_impl";
import { ModelRemoteDataSource } from "@/client/data/model/data_source/model_data_source";
import { ModelRepositoryImpl } from "@/client/data/model/repository/model_repository_impl";
import { RoiRemoteDataSource } from "@/client/data/roi/data_source/roi_data_source";
import { RoiRepositoryImpl } from "@/client/data/roi/repository/roi_repository_impl";
import { SessionRemoteDataSource } from "@/client/data/session/data_source/session_data_source";
import { SessionRepositoryImpl } from "@/client/data/session/repository/session_repository_impl";
import { VideoRemoteDataSource } from "@/client/data/video/data_source/video_data_source";
import { VideoRepositoryImpl } from "@/client/data/video/repository/video_repository_impl";
import { LabelingRemoteDataSource } from "@/client/data/labeling/data_source/labeling_data_source";
import { LabelingRepositoryImpl } from "@/client/data/labeling/repository/labeling_repository_impl";
import {
  DetectFrameUseCase,
  ResetTrackerUseCase,
} from "@/client/domain/inference/usecase/inference_usecase";
import {
  GetModelsUseCase,
  GetWorkerHealthUseCase,
} from "@/client/domain/model/usecase/model_usecase";
import {
  CreateRoiPresetUseCase,
  DeleteRoiPresetUseCase,
  GetRoiPresetsUseCase,
} from "@/client/domain/roi/usecase/roi_usecase";
import {
  AddAccuracyAuditUseCase,
  AppendSamplesUseCase,
  CreateSessionUseCase,
  DeleteSessionUseCase,
  GetSessionDetailUseCase,
  ListSessionsUseCase,
  UpdateSessionUseCase,
} from "@/client/domain/session/usecase/session_usecase";
import { GetPresetVideosUseCase } from "@/client/domain/video/usecase/video_usecase";
import { LabelingUseCase } from "@/client/domain/labeling/usecase/labeling_usecase";

export const DI_TOKENS = {
  GetWorkerHealthUseCase: new InjectionToken<GetWorkerHealthUseCase>(
    "GetWorkerHealthUseCase",
  ),
  GetModelsUseCase: new InjectionToken<GetModelsUseCase>("GetModelsUseCase"),
  DetectFrameUseCase: new InjectionToken<DetectFrameUseCase>(
    "DetectFrameUseCase",
  ),
  ResetTrackerUseCase: new InjectionToken<ResetTrackerUseCase>(
    "ResetTrackerUseCase",
  ),
  GetPresetVideosUseCase: new InjectionToken<GetPresetVideosUseCase>(
    "GetPresetVideosUseCase",
  ),
  GetRoiPresetsUseCase: new InjectionToken<GetRoiPresetsUseCase>(
    "GetRoiPresetsUseCase",
  ),
  CreateRoiPresetUseCase: new InjectionToken<CreateRoiPresetUseCase>(
    "CreateRoiPresetUseCase",
  ),
  DeleteRoiPresetUseCase: new InjectionToken<DeleteRoiPresetUseCase>(
    "DeleteRoiPresetUseCase",
  ),
  ListSessionsUseCase: new InjectionToken<ListSessionsUseCase>(
    "ListSessionsUseCase",
  ),
  GetSessionDetailUseCase: new InjectionToken<GetSessionDetailUseCase>(
    "GetSessionDetailUseCase",
  ),
  CreateSessionUseCase: new InjectionToken<CreateSessionUseCase>(
    "CreateSessionUseCase",
  ),
  UpdateSessionUseCase: new InjectionToken<UpdateSessionUseCase>(
    "UpdateSessionUseCase",
  ),
  DeleteSessionUseCase: new InjectionToken<DeleteSessionUseCase>(
    "DeleteSessionUseCase",
  ),
  AppendSamplesUseCase: new InjectionToken<AppendSamplesUseCase>(
    "AppendSamplesUseCase",
  ),
  AddAccuracyAuditUseCase: new InjectionToken<AddAccuracyAuditUseCase>(
    "AddAccuracyAuditUseCase",
  ),
  LabelingUseCase: new InjectionToken<LabelingUseCase>("LabelingUseCase"),
} as const;

let singletonContainer: Container | null = null;

function buildContainer(): Container {
  const container = new Container();

  const modelRepository = new ModelRepositoryImpl(new ModelRemoteDataSource());
  const inferenceRepository = new InferenceRepositoryImpl(
    new InferenceRemoteDataSource(),
  );
  const videoRepository = new VideoRepositoryImpl(new VideoRemoteDataSource());
  const roiRepository = new RoiRepositoryImpl(new RoiRemoteDataSource());
  const sessionRepository = new SessionRepositoryImpl(
    new SessionRemoteDataSource(),
  );
  const labelingRepository = new LabelingRepositoryImpl(new LabelingRemoteDataSource());

  container.bindAll(
    {
      provide: DI_TOKENS.GetWorkerHealthUseCase,
      useFactory: () => new GetWorkerHealthUseCase(modelRepository),
    },
    {
      provide: DI_TOKENS.GetModelsUseCase,
      useFactory: () => new GetModelsUseCase(modelRepository),
    },
    {
      provide: DI_TOKENS.DetectFrameUseCase,
      useFactory: () => new DetectFrameUseCase(inferenceRepository),
    },
    {
      provide: DI_TOKENS.ResetTrackerUseCase,
      useFactory: () => new ResetTrackerUseCase(inferenceRepository),
    },
    {
      provide: DI_TOKENS.GetPresetVideosUseCase,
      useFactory: () => new GetPresetVideosUseCase(videoRepository),
    },
    {
      provide: DI_TOKENS.GetRoiPresetsUseCase,
      useFactory: () => new GetRoiPresetsUseCase(roiRepository),
    },
    {
      provide: DI_TOKENS.CreateRoiPresetUseCase,
      useFactory: () => new CreateRoiPresetUseCase(roiRepository),
    },
    {
      provide: DI_TOKENS.DeleteRoiPresetUseCase,
      useFactory: () => new DeleteRoiPresetUseCase(roiRepository),
    },
    {
      provide: DI_TOKENS.ListSessionsUseCase,
      useFactory: () => new ListSessionsUseCase(sessionRepository),
    },
    {
      provide: DI_TOKENS.GetSessionDetailUseCase,
      useFactory: () => new GetSessionDetailUseCase(sessionRepository),
    },
    {
      provide: DI_TOKENS.CreateSessionUseCase,
      useFactory: () => new CreateSessionUseCase(sessionRepository),
    },
    {
      provide: DI_TOKENS.UpdateSessionUseCase,
      useFactory: () => new UpdateSessionUseCase(sessionRepository),
    },
    {
      provide: DI_TOKENS.DeleteSessionUseCase,
      useFactory: () => new DeleteSessionUseCase(sessionRepository),
    },
    {
      provide: DI_TOKENS.AppendSamplesUseCase,
      useFactory: () => new AppendSamplesUseCase(sessionRepository),
    },
    {
      provide: DI_TOKENS.AddAccuracyAuditUseCase,
      useFactory: () => new AddAccuracyAuditUseCase(sessionRepository),
    },
    {
      provide: DI_TOKENS.LabelingUseCase,
      useFactory: () => new LabelingUseCase(labelingRepository),
    },
  );

  return container;
}

export function getService<T>(token: Token<T>): T {
  if (!singletonContainer) {
    singletonContainer = buildContainer();
  }
  return singletonContainer.get(token);
}
