import type {
  AccuracyAuditEntity,
  AnalysisSessionDetailEntity,
  AnalysisSessionSummaryEntity,
  AppendFrameSampleParams,
  CreateAccuracyAuditParams,
  CreateAnalysisSessionParams,
  UpdateAnalysisSessionParams,
} from "../entity/session_entity";
import type { SessionRepository } from "../repository/session_repository";

export class ListSessionsUseCase {
  constructor(private readonly repository: SessionRepository) {}

  execute(modelId?: string): Promise<ReadonlyArray<AnalysisSessionSummaryEntity>> {
    return this.repository.listSessions(modelId);
  }
}

export class GetSessionDetailUseCase {
  constructor(private readonly repository: SessionRepository) {}

  execute(id: string): Promise<AnalysisSessionDetailEntity> {
    return this.repository.getSessionDetail(id);
  }
}

export class CreateSessionUseCase {
  constructor(private readonly repository: SessionRepository) {}

  execute(
    params: CreateAnalysisSessionParams,
  ): Promise<AnalysisSessionSummaryEntity> {
    return this.repository.createSession(params);
  }
}

export class UpdateSessionUseCase {
  constructor(private readonly repository: SessionRepository) {}

  execute(
    id: string,
    params: UpdateAnalysisSessionParams,
  ): Promise<AnalysisSessionSummaryEntity> {
    return this.repository.updateSession(id, params);
  }
}

export class DeleteSessionUseCase {
  constructor(private readonly repository: SessionRepository) {}

  execute(id: string): Promise<void> {
    return this.repository.deleteSession(id);
  }
}

export class AppendSamplesUseCase {
  constructor(private readonly repository: SessionRepository) {}

  execute(
    sessionId: string,
    samples: ReadonlyArray<AppendFrameSampleParams>,
  ): Promise<AnalysisSessionSummaryEntity> {
    return this.repository.appendSamples(sessionId, samples);
  }
}

export class AddAccuracyAuditUseCase {
  constructor(private readonly repository: SessionRepository) {}

  execute(
    sessionId: string,
    params: CreateAccuracyAuditParams,
  ): Promise<{
    readonly audit: AccuracyAuditEntity;
    readonly session: AnalysisSessionSummaryEntity;
  }> {
    return this.repository.addAudit(sessionId, params);
  }
}
