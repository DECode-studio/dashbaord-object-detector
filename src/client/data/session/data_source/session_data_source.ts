import { API_ROUTES } from "@/core/constants/api-routes";
import { apiClient } from "@/core/http-client/api-client";
import type {
  AppendFrameSampleParams,
  CreateAccuracyAuditParams,
  CreateAnalysisSessionParams,
  UpdateAnalysisSessionParams,
} from "@/client/domain/session/entity/session_entity";
import type {
  AuditCreatedApiModel,
  SessionDetailSingleApiModel,
  SessionsListApiModel,
  SessionSummarySingleApiModel,
} from "../model/session_model";

export class SessionRemoteDataSource {
  listSessions(modelId?: string): Promise<SessionsListApiModel> {
    const query = modelId ? `?modelId=${encodeURIComponent(modelId)}` : "";
    return apiClient.get<SessionsListApiModel>(`${API_ROUTES.sessions}${query}`);
  }

  getSessionDetail(id: string): Promise<SessionDetailSingleApiModel> {
    return apiClient.get<SessionDetailSingleApiModel>(API_ROUTES.sessionById(id));
  }

  createSession(
    params: CreateAnalysisSessionParams,
  ): Promise<SessionSummarySingleApiModel> {
    return apiClient.postJson<
      SessionSummarySingleApiModel,
      CreateAnalysisSessionParams
    >(API_ROUTES.sessions, params);
  }

  updateSession(
    id: string,
    params: UpdateAnalysisSessionParams,
  ): Promise<SessionSummarySingleApiModel> {
    return apiClient.patchJson<
      SessionSummarySingleApiModel,
      UpdateAnalysisSessionParams
    >(API_ROUTES.sessionById(id), params);
  }

  async deleteSession(id: string): Promise<void> {
    await apiClient.delete<{ readonly deleted: boolean }>(
      API_ROUTES.sessionById(id),
    );
  }

  appendSamples(
    sessionId: string,
    samples: ReadonlyArray<AppendFrameSampleParams>,
  ): Promise<SessionSummarySingleApiModel> {
    return apiClient.postJson<
      SessionSummarySingleApiModel,
      { readonly samples: ReadonlyArray<AppendFrameSampleParams> }
    >(API_ROUTES.sessionSamples(sessionId), { samples });
  }

  addAudit(
    sessionId: string,
    params: CreateAccuracyAuditParams,
  ): Promise<AuditCreatedApiModel> {
    return apiClient.postJson<AuditCreatedApiModel, CreateAccuracyAuditParams>(
      API_ROUTES.sessionAudits(sessionId),
      params,
    );
  }
}
