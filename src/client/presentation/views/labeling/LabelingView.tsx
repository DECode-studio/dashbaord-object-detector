"use client";

import { useEffect, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Save, Sparkles, Trash2 } from "lucide-react";
import type { Locale } from "@/core/constants/page-routes";
import { getTranslator } from "@/core/translator";
import { AppHeader } from "@/client/presentation/components/AppHeader";
import type { LabelStatus, YoloBoxEntity } from "@/client/domain/labeling/entity/labeling_entity";
import { AnnotationCanvas } from "./components";
import { LABELING_SEMANTIC_IDS } from "./constants/SemanticIdConstant";
import { LABELING_DEFAULT_CLASS_ID, LABELING_DEFAULT_CLASS_NAMES } from "./constants/TextConstant";
import { useLabeling } from "./hooks/useLabeling";

interface LabelingViewProps {
  readonly locale: Locale;
}

const statusClass: Readonly<Record<LabelStatus, string>> = {
  labeled: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  empty: "border-sky-500/40 bg-sky-500/10 text-sky-300",
  needs_review: "border-amber-500/40 bg-amber-500/10 text-amber-300",
  unlabeled: "border-slate-700 bg-slate-800/70 text-slate-400",
};

export function LabelingView({ locale }: LabelingViewProps) {
  const t = getTranslator(locale);
  const text = t.labeling;
  const vm = useLabeling();
  const { deleteSelectedBox, selectedBoxIndex } = vm;
  const [drawMode, setDrawMode] = useState(false);
  const [classId, setClassId] = useState<number>(LABELING_DEFAULT_CLASS_ID);
  const [assistConfidence, setAssistConfidence] = useState(0.15);

  useEffect(() => {
    function handleDeleteKey(event: KeyboardEvent) {
      if ((event.key !== "Delete" && event.key !== "Backspace") || selectedBoxIndex < 0) return;
      const target = event.target;
      if (target instanceof HTMLElement && (
        target.isContentEditable ||
        target.closest("input, textarea, select, [contenteditable='true']")
      )) return;
      event.preventDefault();
      deleteSelectedBox();
    }

    window.addEventListener("keydown", handleDeleteKey);
    return () => window.removeEventListener("keydown", handleDeleteKey);
  }, [deleteSelectedBox, selectedBoxIndex]);

  useEffect(() => {
    if (vm.isLoading || !vm.activeDataset || !vm.activeFrame || !vm.activeGroupId) return;
    const url = new URL(window.location.href);
    url.searchParams.set("dataset", vm.activeDataset.id);
    url.searchParams.set("group", vm.activeGroupId);
    url.searchParams.set("frame", vm.activeFrame.id);
    window.history.replaceState(window.history.state, "", `${url.pathname}${url.search}${url.hash}`);
  }, [vm.activeDataset, vm.activeFrame, vm.activeGroupId, vm.isLoading]);

  const statusText = (status: LabelStatus): string => {
    if (status === "labeled") return text.reviewed;
    if (status === "empty") return text.empty;
    if (status === "needs_review") return text.needsReview;
    return text.needsReview;
  };

  const updateAnnotations = (annotations: ReadonlyArray<YoloBoxEntity>) => {
    vm.setAnnotations(annotations);
  };
  const deleteBoxAt = (index: number) => {
    vm.setAnnotations(vm.annotations.filter((_, boxIndex) => boxIndex !== index));
    vm.setSelectedBoxIndex(-1);
  };
  const mayLeaveFrame = () => !vm.isDirty || window.confirm(text.confirmDiscard);
  const selectFrame = (index: number) => { if (mayLeaveFrame()) vm.setFrameIndex(index); };

  return (
    <div id={LABELING_SEMANTIC_IDS.root} className="min-h-screen bg-slate-950 text-slate-100 xl:flex xl:h-dvh xl:flex-col xl:overflow-hidden">
      <div className="shrink-0 xl:static">
        <AppHeader locale={locale} workerHealth={null} workerError={null} showWorkerStatus={false} />
      </div>
      <main className="mx-auto max-w-[1700px] space-y-5 px-4 py-6 sm:px-6 xl:flex xl:min-h-0 xl:w-full xl:flex-1 xl:flex-col xl:space-y-3 xl:overflow-hidden xl:py-3">
        <section className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{text.pageTitle}</h1>
            <p className="mt-1 text-sm text-slate-400">{text.pageSubtitle}</p>
          </div>
          {vm.activeDataset ? (
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-400">
              <span><strong className="text-slate-100">{vm.activeDataset.frameCount}</strong> {text.frame.toLowerCase()}</span>
              <span><strong className="text-emerald-300">{vm.activeDataset.labeledCount}</strong> {text.framesProgress}</span>
              <span><strong className="text-slate-100">{vm.activeDataset.classes.length}</strong> {text.classLabel.toLowerCase()}</span>
            </div>
          ) : null}
        </section>

        <section className="grid gap-3 rounded-xl border border-slate-800 bg-slate-900/60 p-4 sm:grid-cols-2 lg:grid-cols-[minmax(220px,1.2fr)_minmax(240px,1fr)_minmax(220px,1fr)]">
          <label className="grid gap-1.5 text-xs text-slate-400">
            {text.dataset}
            <select id={LABELING_SEMANTIC_IDS.dataset} value={vm.activeDataset?.id ?? ""} onChange={(event) => { if (mayLeaveFrame()) { vm.setDatasetId(event.target.value); vm.setFrameIndex(0); setClassId(LABELING_DEFAULT_CLASS_ID); } }} disabled={vm.datasets.length === 0} className="h-10 rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100">
              {vm.datasets.map((dataset) => <option key={dataset.id} value={dataset.id}>{dataset.name} · {dataset.frameCount} {text.frame.toLowerCase()}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs text-slate-400">
            {text.group}
            <select id={LABELING_SEMANTIC_IDS.group} value={vm.activeGroupId} onChange={(event) => { if (mayLeaveFrame()) { vm.setGroupId(event.target.value); vm.setFrameIndex(0); } }} disabled={!vm.activeDataset} className="h-10 rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100">
              {vm.activeDataset?.groups.map((group) => <option key={group.id} value={group.id}>{group.id} · {group.frameCount}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-xs text-slate-400">
            {text.frame}
            <select id={LABELING_SEMANTIC_IDS.frame} value={vm.activeFrame?.id ?? ""} onChange={(event) => selectFrame(vm.frames.findIndex((frame) => frame.id === event.target.value))} disabled={vm.frames.length === 0} className="h-10 rounded-lg border border-slate-700 bg-slate-950 px-3 text-sm text-slate-100">
              {vm.frames.map((frame) => <option key={frame.id} value={frame.id}>{frame.seconds}s · {frame.id}</option>)}
            </select>
          </label>
        </section>

        {vm.error ? <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">{text.openError} {vm.error}</div> : null}
        {vm.notice ? <div role="status" className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/30 px-4 py-3 text-sm text-emerald-200"><Check className="h-4 w-4" />{text.saved}</div> : null}

        {vm.isLoading && !vm.activeFrame ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-sm text-slate-400">{text.loading}</div>
        ) : vm.datasets.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-sm text-slate-400">{text.noDatasets}</div>
        ) : vm.frames.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/50 p-12 text-center text-sm text-slate-400">{text.noFrames}</div>
        ) : vm.activeFrame ? (
          <div className="grid items-start gap-4 xl:min-h-0 xl:flex-1 xl:grid-cols-[minmax(0,1fr)_340px] xl:grid-rows-1 xl:overflow-hidden">
            <section className="min-w-0 space-y-3 self-start rounded-xl border border-slate-800 bg-slate-900/60 p-3 sm:p-4 xl:flex xl:h-full xl:min-h-0 xl:flex-col xl:overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-medium text-slate-100">{vm.activeFrame.id}</h2>
                  <p className="text-xs text-slate-500">{vm.activeDataset?.name} / {vm.activeGroupId} · {vm.activeFrame.width} × {vm.activeFrame.height}</p>
                </div>
                <span className={`rounded-full border px-2.5 py-1 text-[11px] ${statusClass[vm.activeFrame.status]}`}>{statusText(vm.activeFrame.status)}</span>
              </div>

              <div className="flex flex-wrap items-center gap-3 border-y border-slate-800 py-2">
                <button type="button" onClick={() => void vm.runAssist(assistConfidence)} disabled={vm.assistLoading || vm.selectedAssistModelIds.length === 0} className="inline-flex items-center gap-2 rounded-lg border border-amber-400/40 bg-amber-400/10 px-3 py-2 text-xs font-medium text-amber-100 hover:bg-amber-400/15 disabled:cursor-not-allowed disabled:opacity-45">
                  <Sparkles className="h-3.5 w-3.5" /> {vm.assistLoading ? `${text.assistLoading} ${vm.assistCurrentModelName}` : text.assistButton}
                </button>
                <label className="flex items-center gap-2 text-xs text-slate-400">
                  {text.assistConfidence}
                  <input type="range" min="0.05" max="0.6" step="0.05" value={assistConfidence} onChange={(event) => setAssistConfidence(Number(event.target.value))} className="w-24 accent-amber-400" />
                  <span className="w-9 tabular-nums text-slate-200">{Math.round(assistConfidence * 100)}%</span>
                </label>
                <span className="min-w-0 truncate text-xs text-slate-500">
                  {vm.selectedAssistModelIds.length > 0
                    ? vm.assistModels.filter((model) => vm.selectedAssistModelIds.includes(model.id)).map((model) => model.runDir).join(", ")
                    : text.assistUnavailable}
                </span>
                {vm.assistInferenceMs !== null ? <span className="text-xs text-slate-500">{vm.suggestions.length} · {vm.assistInferenceMs} ms</span> : null}
              </div>
              {vm.assistError ? <div role="alert" className="rounded-lg border border-rose-500/30 bg-rose-950/30 px-3 py-2 text-xs text-rose-200">{text.assistError} {vm.assistError}</div> : null}

              <AnnotationCanvas
                key={`${vm.activeDataset?.id}/${vm.activeGroupId}/${vm.activeFrame.id}`}
                imageUrl={vm.activeFrame.imageUrl}
                frameId={vm.activeFrame.id}
                frameWidth={vm.activeFrame.width}
                frameHeight={vm.activeFrame.height}
                annotations={vm.annotations}
                suggestions={vm.suggestions}
                selectedBoxIndex={vm.selectedBoxIndex}
                classId={classId}
                classNames={vm.activeDataset?.classes ?? LABELING_DEFAULT_CLASS_NAMES}
                isDrawing={drawMode}
                onAnnotationsChange={updateAnnotations}
                onSelectBox={vm.setSelectedBoxIndex}
                onAcceptSuggestion={vm.acceptSuggestion}
                text={{ person: "person", zoomOut: text.zoomOut, zoomIn: text.zoomIn, resetZoom: text.resetZoom, panMode: text.panMode }}
              />

              <p className="text-xs leading-relaxed text-slate-500">{text.boxHint} {text.panHint}</p>

              <div className="flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3">
                <label className="flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-300">
                  {text.classLabel}
                  <select value={classId} onChange={(event) => setClassId(Number(event.target.value))} className="max-w-36 bg-transparent text-slate-100 outline-none">
                    {(vm.activeDataset?.classes ?? LABELING_DEFAULT_CLASS_NAMES).map((name, id) => <option key={`${id}-${name}`} value={id}>{id}: {name}</option>)}
                  </select>
                </label>
                <button type="button" onClick={() => { setDrawMode((value) => !value); vm.setSelectedBoxIndex(-1); }} className={`rounded-lg border px-3 py-2 text-xs font-medium ${drawMode ? "border-amber-400/50 bg-amber-500/10 text-amber-200" : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-500"}`}>
                  {drawMode ? text.drawing : text.drawMode}
                </button>
                <button type="button" onClick={vm.deleteSelectedBox} disabled={vm.selectedBoxIndex < 0} className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-2 text-xs text-rose-200 hover:bg-rose-500/10 disabled:opacity-40">
                  <Trash2 className="h-3.5 w-3.5" /> {text.deleteBox}
                </button>
                <div className="flex-1" />
                <span className={`text-xs ${vm.isDirty ? "text-amber-300" : "text-slate-500"}`}>{vm.isDirty ? `● ${text.unsaved}` : `${vm.annotations.length} ${text.boxCount}`}</span>
                <button type="button" onClick={() => void vm.saveFrame()} disabled={vm.isSaving || !vm.isDirty} className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-not-allowed disabled:opacity-45">
                  <Save className="h-3.5 w-3.5" /> {vm.isSaving ? text.saving : text.save}
                </button>
              </div>
            </section>

            <aside className="min-h-0 space-y-3 overflow-y-auto overscroll-contain rounded-xl border border-slate-800 bg-slate-900/60 p-4 xl:h-full">
              <section className="space-y-2 border-b border-slate-800 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-semibold text-slate-300">{text.modelPicker}</h3>
                  <span className="text-[10px] text-slate-500">{vm.selectedAssistModelIds.length} {text.modelsSelected}</span>
                </div>
                {vm.assistModels.length === 0 ? (
                  <p className="text-xs text-slate-500">{text.modelsNone}</p>
                ) : vm.assistModels.map((model, index) => (
                  <label key={model.id} className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-2 hover:bg-slate-800/70">
                    <input type="checkbox" checked={vm.selectedAssistModelIds.includes(model.id)} onChange={() => vm.toggleAssistModel(model.id)} className="mt-0.5 accent-amber-400" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs text-slate-200">{model.runDir}</span>
                      <span className="block truncate text-[10px] text-slate-500">{model.architecture.toUpperCase()} · {model.trainedImgsz}px</span>
                    </span>
                    <span className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: ["#ffc65c", "#38bdf8", "#f472b6", "#a78bfa", "#fb7185", "#34d399"][index % 6] }} />
                  </label>
                ))}
              </section>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold">{text.frame} {vm.activeFrameIndex + 1} / {vm.frames.length}</h2>
                <span className="text-xs text-slate-500">{vm.annotations.length} {text.boxCount}</span>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={() => selectFrame(vm.activeFrameIndex - 1)} disabled={vm.activeFrameIndex <= 0} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-40"><ChevronLeft className="h-4 w-4" />{text.previous}</button>
                <button type="button" onClick={() => selectFrame(vm.activeFrameIndex + 1)} disabled={vm.activeFrameIndex >= vm.frames.length - 1} className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-700 px-3 py-2 text-xs text-slate-300 disabled:opacity-40">{text.next}<ChevronRight className="h-4 w-4" /></button>
              </div>
              {vm.suggestions.length > 0 ? (
                <div className="space-y-2 border-t border-amber-500/20 pt-3">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-medium text-amber-200">{text.assistCandidates} · {vm.suggestions.length}</h3>
                    <button type="button" onClick={vm.acceptAllSuggestions} className="rounded-md bg-amber-400 px-2.5 py-1.5 text-[11px] font-semibold text-slate-950">{text.assistAddAll}</button>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-500">{text.assistKeepExisting}</p>
                  <div className="space-y-1 pr-1">
                    {vm.suggestions.map((suggestion, index) => (
                      <div key={`${suggestion.classId}-${suggestion.cx}-${suggestion.cy}-${index}`} className="flex items-center justify-between gap-2 rounded-lg border border-amber-500/15 px-2.5 py-2 text-xs">
                        <span className="min-w-0 truncate text-slate-300">{suggestion.modelName.split(" ")[0]} · #{index + 1} · {Math.round(suggestion.confidence * 100)}%</span>
                        <button type="button" onClick={() => vm.acceptSuggestion(index)} className="rounded-md border border-amber-500/30 px-2 py-1 text-amber-200 hover:bg-amber-500/10">{text.assistAdd}</button>
                      </div>
                    ))}
                  </div>
                  <button type="button" onClick={vm.clearSuggestions} className="text-[11px] text-slate-500 hover:text-slate-300">{text.assistClear}</button>
                </div>
              ) : null}
              {vm.annotations.length > 0 ? (
                <div className="space-y-1 border-t border-slate-800 pt-3">
                  <h3 className="text-xs font-medium text-slate-400">YOLO boxes · {vm.annotations.length}</h3>
                  <div className="space-y-1 pr-1">
                    {vm.annotations.map((box, index) => (
                      <div key={`${box.classId}-${box.cx}-${box.cy}-${index}`} className={`flex items-center gap-1 rounded-lg border px-2 ${index === vm.selectedBoxIndex ? "border-emerald-500/50 bg-emerald-500/10" : "border-transparent hover:border-slate-700"}`}>
                        <button type="button" onClick={() => vm.setSelectedBoxIndex(index)} className="min-w-0 flex-1 truncate py-2 text-left text-xs text-slate-200">#{index + 1} · {vm.activeDataset?.classes[box.classId] ?? "person"}</button>
                        <button type="button" onClick={() => deleteBoxAt(index)} aria-label={`Hapus box ${index + 1}`} className="rounded p-1.5 text-slate-400 hover:bg-rose-500/10 hover:text-rose-200"><Trash2 className="h-3.5 w-3.5" /></button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
              <div className="space-y-1 border-t border-slate-800 pt-3 pr-1">
                {vm.frames.map((frame, index) => (
                  <button key={frame.id} type="button" onClick={() => selectFrame(index)} className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${index === vm.activeFrameIndex ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-100" : "border-transparent text-slate-400 hover:border-slate-700 hover:bg-slate-800/70"}`}>
                    <span className="truncate">{String(frame.seconds).padStart(2, "0")}s · {frame.id}</span>
                    <span className="shrink-0 text-[10px]">{frame.annotationCount || "—"}</span>
                  </button>
                ))}
              </div>
            </aside>
          </div>
        ) : null}
      </main>
    </div>
  );
}
