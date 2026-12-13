"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Activity, BarChart3, Cpu, Flame, Video } from "lucide-react";
import {
  PAGE_ROUTES,
  SUPPORTED_LOCALES,
  type Locale,
} from "@/core/constants/page-routes";
import { getTranslator } from "@/core/translator";
import type { WorkerHealthEntity } from "@/client/domain/model/entity/model_entity";

interface AppHeaderProps {
  readonly locale: Locale;
  readonly workerHealth: WorkerHealthEntity | null;
  readonly workerError: string | null;
  readonly isCheckingWorker?: boolean;
  readonly showWorkerStatus?: boolean;
}

export function AppHeader({
  locale,
  workerHealth,
  workerError,
  isCheckingWorker = false,
  showWorkerStatus = true,
}: AppHeaderProps) {
  const pathname = usePathname();
  const t = getTranslator(locale);

  const isAnalytics = pathname.includes("/analytics");
  const isLabeling = pathname.includes("/labeling");
  const getLocaleHref = (targetLocale: Locale): string =>
    isAnalytics ? PAGE_ROUTES.analytics(targetLocale) : isLabeling ? PAGE_ROUTES.labeling(targetLocale) : PAGE_ROUTES.detector(targetLocale);

  return (
    <header className="sticky top-0 z-30 border-b border-slate-800 bg-slate-950/90 backdrop-blur">
      <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500/20 to-amber-500/20 ring-1 ring-emerald-500/40">
            <Flame className="h-5 w-5 text-emerald-400" />
          </div>
          <div>
            <h1 className="text-base font-semibold tracking-tight text-slate-100">
              {t.app.title}
            </h1>
            <p className="text-xs text-slate-400">{t.app.subtitle}</p>
          </div>
        </div>

        <nav className="flex items-center gap-1 rounded-lg bg-slate-900 p-1 ring-1 ring-slate-800">
          <Link
            href={PAGE_ROUTES.detector(locale)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              !isAnalytics && !isLabeling
                ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <Video className="h-3.5 w-3.5" />
            {t.app.navDetector}
          </Link>
          <Link
            href={PAGE_ROUTES.analytics(locale)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              isAnalytics
                ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <BarChart3 className="h-3.5 w-3.5" />
            {t.app.navAnalytics}
          </Link>
          <Link
            href={PAGE_ROUTES.labeling(locale)}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition ${
              isLabeling
                ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/40"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t.app.navLabeling}
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          {showWorkerStatus ? (
          <div
            className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ring-1 ${
              isCheckingWorker
                ? "bg-slate-900 text-slate-300 ring-slate-700"
                : workerHealth && !workerError
                  ? workerHealth.gpuAvailable
                    ? "bg-emerald-950/60 text-emerald-300 ring-emerald-500/40"
                    : "bg-amber-950/60 text-amber-300 ring-amber-500/40"
                  : "bg-rose-950/60 text-rose-300 ring-rose-500/40"
            }`}
            title={workerError ?? workerHealth?.gpuName ?? undefined}
          >
            {isCheckingWorker ? (
              <Activity className="h-3.5 w-3.5 animate-pulse" />
            ) : (
              <Cpu className="h-3.5 w-3.5" />
            )}
            <span>
              {isCheckingWorker
                ? t.app.checkingWorker
                : workerHealth && !workerError
                  ? workerHealth.gpuAvailable
                    ? `${t.app.gpuReady}: ${workerHealth.gpuName ?? "GPU"}`
                    : t.app.cpuFallback
                  : t.app.workerOffline}
            </span>
          </div>
          ) : null}

          <div className="flex items-center rounded-lg bg-slate-900 p-0.5 ring-1 ring-slate-800">
            {SUPPORTED_LOCALES.map((item) => (
              <Link
                key={item}
                href={getLocaleHref(item)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold uppercase transition ${
                  item === locale
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {item}
              </Link>
            ))}
          </div>
        </div>
      </div>
    </header>
  );
}
