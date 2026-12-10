"use client";

import Link from "next/link";
import { RefreshCw, Video } from "lucide-react";
import { PAGE_ROUTES, type Locale } from "@/core/constants/page-routes";
import { getTranslator } from "@/core/translator";
import { AppHeader } from "@/client/presentation/components/AppHeader";
import {
  SessionComparePanel,
  SessionDetailPanel,
  SessionTable,
} from "./components";
import { ANALYTICS_SEMANTIC_IDS } from "./constants/SemanticIdConstant";
import { useAnalytics } from "./hooks/useAnalytics";

interface AnalyticsViewProps {
  readonly locale: Locale;
}

export function AnalyticsView({ locale }: AnalyticsViewProps) {
  const t = getTranslator(locale);
  const vm = useAnalytics();

  return (
    <div id={ANALYTICS_SEMANTIC_IDS.root} className="min-h-screen bg-slate-950 text-slate-100">
      <AppHeader
        locale={locale}
        workerHealth={vm.workerHealth}
        workerError={vm.workerError}
        isCheckingWorker={vm.isCheckingWorker}
      />

      <main className="mx-auto max-w-[1600px] space-y-5 px-4 py-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-100">
              {t.analytics.pageTitle}
            </h2>
            <p className="text-xs text-slate-400">{t.analytics.pageSubtitle}</p>
          </div>

          <div className="flex items-center gap-2">
            <select
              id={ANALYTICS_SEMANTIC_IDS.modelFilter}
              value={vm.modelFilter}
              onChange={(e) => vm.setModelFilter(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-100"
            >
              <option value="ALL">{t.analytics.filterModelAll}</option>
              {vm.availableModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void vm.refreshSessions()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${vm.isLoadingList ? "animate-spin" : ""}`}
              />
              {t.analytics.refresh}
            </button>
          </div>
        </div>

        {vm.errorMessage ? (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-xs text-rose-200">
            {vm.errorMessage}
          </div>
        ) : null}

        {vm.sessions.length === 0 && !vm.isLoadingList ? (
          <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-800 bg-slate-900/40 px-6 py-12 text-center">
            <p className="text-sm text-slate-400">{t.analytics.noSessions}</p>
            <Link
              href={PAGE_ROUTES.detector(locale)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <Video className="h-4 w-4" />
              {t.analytics.startTestingCta}
            </Link>
          </div>
        ) : (
          <>
            <SessionTable
              t={t.analytics}
              sessions={vm.filteredSessions}
              selectedId={vm.selectedSessionId}
              onSelect={vm.setSelectedSessionId}
            />

            {vm.selectedDetail && !vm.isLoadingDetail ? (
              <SessionDetailPanel
                t={t.analytics}
                detectorT={t.detector}
                detail={vm.selectedDetail}
                onDelete={vm.deleteSession}
              />
            ) : null}

            <SessionComparePanel
              t={t.analytics}
              sessions={vm.sessions}
              compareIdA={vm.compareIdA}
              compareIdB={vm.compareIdB}
              detailA={vm.compareDetailA}
              detailB={vm.compareDetailB}
              onChangeCompareA={vm.setCompareIdA}
              onChangeCompareB={vm.setCompareIdB}
            />
          </>
        )}
      </main>
    </div>
  );
}
