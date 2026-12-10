import type {
  AccuracyAuditEntity,
  AnalysisSessionDetailEntity,
  AnalysisSessionSummaryEntity,
  AppendFrameSampleParams,
  CreateAccuracyAuditParams,
  CreateAnalysisSessionParams,
  UpdateAnalysisSessionParams,
} from "../entity/session_entity";

export interface SessionRepository {
  listSessions(modelId?: string): Promise<ReadonlyArray<AnalysisSessionSummaryEntity>>;
  getSessionDetail(id: string): Promise<AnalysisSessionDetailEntity>;
  createSession(
    params: CreateAnalysisSessionParams,
  ): Promise<AnalysisSessionSummaryEntity>;
  updateSession(
    id: string,
    params: UpdateAnalysisSessionParams,
  ): Promise<AnalysisSessionSummaryEntity>;
  deleteSession(id: string): Promise<void>;
  appendSamples(
    sessionId: string,
    samples: ReadonlyArray<AppendFrameSampleParams>,
  ): Promise<AnalysisSessionSummaryEntity>;
  addAudit(
    sessionId: string,
    params: CreateAccuracyAuditParams,
  ): Promise<{
    readonly audit: AccuracyAuditEntity;
    readonly session: AnalysisSessionSummaryEntity;
  }>;
}
