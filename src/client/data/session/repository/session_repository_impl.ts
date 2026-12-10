import { API_ROUTES } from "@/core/constants/api-routes";
import type {
  AccuracyAuditEntity,
  AnalysisSessionDetailEntity,
  AnalysisSessionSummaryEntity,
  AppendFrameSampleParams,
  CreateAccuracyAuditParams,
  CreateAnalysisSessionParams,
  UpdateAnalysisSessionParams,
} from "@/client/domain/session/entity/session_entity";
import type { SessionRepository } from "@/client/domain/session/repository/session_repository";
import type { SessionRemoteDataSource } from "../data_source/session_data_source";
import type { AccuracyAuditApiModel } from "../model/session_model";

function mapAudit(model: AccuracyAuditApiModel): AccuracyAuditEntity {
  return {
    ...model,
    snapshotUrl: model.snapshotFilename
      ? API_ROUTES.snapshot(model.snapshotFilename)
      : null,
  };
}

export class SessionRepositoryImpl implements SessionRepository {
  constructor(private readonly dataSource: SessionRemoteDataSource) {}

  async listSessions(
    modelId?: string,
  ): Promise<ReadonlyArray<AnalysisSessionSummaryEntity>> {
    const response = await this.dataSource.listSessions(modelId);
    return response.sessions;
  }

  async getSessionDetail(id: string): Promise<AnalysisSessionDetailEntity> {
    const response = await this.dataSource.getSessionDetail(id);
    return {
      ...response.session,
      audits: response.session.audits.map(mapAudit),
    };
  }

  async createSession(
    params: CreateAnalysisSessionParams,
  ): Promise<AnalysisSessionSummaryEntity> {
    const response = await this.dataSource.createSession(params);
    return response.session;
  }

  async updateSession(
    id: string,
    params: UpdateAnalysisSessionParams,
  ): Promise<AnalysisSessionSummaryEntity> {
    const response = await this.dataSource.updateSession(id, params);
    return response.session;
  }

  deleteSession(id: string): Promise<void> {
    return this.dataSource.deleteSession(id);
  }

  async appendSamples(
    sessionId: string,
    samples: ReadonlyArray<AppendFrameSampleParams>,
  ): Promise<AnalysisSessionSummaryEntity> {
    const response = await this.dataSource.appendSamples(sessionId, samples);
    return response.session;
  }

  async addAudit(
    sessionId: string,
    params: CreateAccuracyAuditParams,
  ): Promise<{
    readonly audit: AccuracyAuditEntity;
    readonly session: AnalysisSessionSummaryEntity;
  }> {
    const response = await this.dataSource.addAudit(sessionId, params);
    return {
      audit: mapAudit(response.audit),
      session: response.session,
    };
  }
}
