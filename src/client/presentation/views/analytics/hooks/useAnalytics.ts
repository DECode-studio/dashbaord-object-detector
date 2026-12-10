"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { DI_TOKENS, getService } from "@/core/di/container";
import type { WorkerHealthEntity } from "@/client/domain/model/entity/model_entity";
import type {
  AnalysisSessionDetailEntity,
  AnalysisSessionSummaryEntity,
} from "@/client/domain/session/entity/session_entity";

export function useAnalytics() {
  const getWorkerHealthUseCase = useMemo(
    () => getService(DI_TOKENS.GetWorkerHealthUseCase),
    [],
  );
  const listSessionsUseCase = useMemo(
    () => getService(DI_TOKENS.ListSessionsUseCase),
    [],
  );
  const getSessionDetailUseCase = useMemo(
    () => getService(DI_TOKENS.GetSessionDetailUseCase),
    [],
  );
  const deleteSessionUseCase = useMemo(
    () => getService(DI_TOKENS.DeleteSessionUseCase),
    [],
  );

  const [workerHealth, setWorkerHealth] = useState<WorkerHealthEntity | null>(null);
  const [workerError, setWorkerError] = useState<string | null>(null);
  const [isCheckingWorker, setIsCheckingWorker] = useState<boolean>(true);

  const [sessions, setSessions] = useState<ReadonlyArray<AnalysisSessionSummaryEntity>>(
    [],
  );
  const [modelFilter, setModelFilter] = useState<string>("ALL");
  const [isLoadingList, setIsLoadingList] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] =
    useState<AnalysisSessionDetailEntity | null>(null);
  const [isLoadingDetail, setIsLoadingDetail] = useState<boolean>(false);

  const [compareIdA, setCompareIdA] = useState<string>("");
  const [compareIdB, setCompareIdB] = useState<string>("");
  const [compareDetailA, setCompareDetailA] =
    useState<AnalysisSessionDetailEntity | null>(null);
  const [compareDetailB, setCompareDetailB] =
    useState<AnalysisSessionDetailEntity | null>(null);

  const availableModels = useMemo(() => {
    const map = new Map<string, string>();
    for (const s of sessions) {
      map.set(s.modelId, s.modelName);
    }
    return Array.from(map.entries()).map(([id, name]) => ({ id, name }));
  }, [sessions]);

  const filteredSessions = useMemo(
    () =>
      modelFilter === "ALL"
        ? sessions
        : sessions.filter((s) => s.modelId === modelFilter),
    [modelFilter, sessions],
  );

  const refreshSessions = useCallback(async () => {
    setIsLoadingList(true);
    setErrorMessage(null);
    try {
      const list = await listSessionsUseCase.execute();
      setSessions(list);
      setSelectedSessionId((prev) => {
        if (prev && list.some((s) => s.id === prev)) {
          return prev;
        }
        return list[0]?.id ?? null;
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : "Failed to load sessions",
      );
    } finally {
      setIsLoadingList(false);
    }
  }, [listSessionsUseCase]);

  useEffect(() => {
    let cancelled = false;
    const loadInitial = async (): Promise<void> => {
      try {
        const health = await getWorkerHealthUseCase.execute();
        if (!cancelled) {
          setWorkerHealth(health);
          setWorkerError(null);
        }
      } catch (error) {
        if (!cancelled) {
          setWorkerHealth(null);
          setWorkerError(
            error instanceof Error ? error.message : "Worker unavailable",
          );
        }
      } finally {
        if (!cancelled) {
          setIsCheckingWorker(false);
        }
      }

      try {
        const list = await listSessionsUseCase.execute();
        if (!cancelled) {
          setSessions(list);
          setSelectedSessionId((prev) => {
            if (prev && list.some((s) => s.id === prev)) {
              return prev;
            }
            return list[0]?.id ?? null;
          });
        }
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : "Failed to load sessions",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingList(false);
        }
      }
    };
    void loadInitial();
    return () => {
      cancelled = true;
    };
  }, [getWorkerHealthUseCase, listSessionsUseCase]);

  // Load selected detail
  useEffect(() => {
    if (!selectedSessionId) {
      return;
    }
    let cancelled = false;
    const loadDetail = async (): Promise<void> => {
      try {
        const detail = await getSessionDetailUseCase.execute(selectedSessionId);
        if (!cancelled) {
          setSelectedDetail(detail);
        }
      } catch (error: unknown) {
        if (!cancelled) {
          setErrorMessage(
            error instanceof Error ? error.message : "Failed to load session detail",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoadingDetail(false);
        }
      }
    };
    void loadDetail();

    return () => {
      cancelled = true;
    };
  }, [getSessionDetailUseCase, selectedSessionId]);

  // Load comparison details
  useEffect(() => {
    if (!compareIdA) {
      return;
    }
    let cancelled = false;
    void getSessionDetailUseCase
      .execute(compareIdA)
      .then((detail) => {
        if (!cancelled) setCompareDetailA(detail);
      })
      .catch(() => {
        if (!cancelled) setCompareDetailA(null);
      });
    return () => {
      cancelled = true;
    };
  }, [compareIdA, getSessionDetailUseCase]);

  useEffect(() => {
    if (!compareIdB) {
      return;
    }
    let cancelled = false;
    void getSessionDetailUseCase
      .execute(compareIdB)
      .then((detail) => {
        if (!cancelled) setCompareDetailB(detail);
      })
      .catch(() => {
        if (!cancelled) setCompareDetailB(null);
      });
    return () => {
      cancelled = true;
    };
  }, [compareIdB, getSessionDetailUseCase]);

  const effectiveSelectedDetail =
    selectedSessionId && selectedDetail?.id === selectedSessionId
      ? selectedDetail
      : null;
  const effectiveCompareDetailA =
    compareIdA && compareDetailA?.id === compareIdA ? compareDetailA : null;
  const effectiveCompareDetailB =
    compareIdB && compareDetailB?.id === compareIdB ? compareDetailB : null;

  const deleteSession = useCallback(
    async (id: string) => {
      await deleteSessionUseCase.execute(id);
      if (compareIdA === id) setCompareIdA("");
      if (compareIdB === id) setCompareIdB("");
      await refreshSessions();
    },
    [compareIdA, compareIdB, deleteSessionUseCase, refreshSessions],
  );

  return {
    workerHealth,
    workerError,
    isCheckingWorker,
    sessions,
    filteredSessions,
    availableModels,
    modelFilter,
    setModelFilter,
    isLoadingList,
    errorMessage,
    selectedSessionId,
    setSelectedSessionId: (id: string | null) => {
      if (id && id !== selectedDetail?.id) {
        setIsLoadingDetail(true);
      }
      setSelectedSessionId(id);
    },
    selectedDetail: effectiveSelectedDetail,
    isLoadingDetail,
    compareIdA,
    setCompareIdA,
    compareIdB,
    setCompareIdB,
    compareDetailA: effectiveCompareDetailA,
    compareDetailB: effectiveCompareDetailB,
    refreshSessions,
    deleteSession,
  };
}
