"use client";

import { useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import {
  AUDIT_ISSUE_TAGS,
  type AuditIssueTag,
} from "@/core/constants/detector-defaults";
import type { TranslationDictionary } from "@/core/translator";
import { formatTimestamp } from "@/core/utils/formatters";
import type {
  AuditDraftContext,
  AuditSubmissionPayload,
} from "../hooks/useDetector";

interface AccuracyAuditModalProps {
  readonly t: TranslationDictionary["detector"];
  readonly draft: AuditDraftContext;
  readonly isSaving: boolean;
  readonly onClose: () => void;
  readonly onSubmit: (payload: AuditSubmissionPayload) => Promise<void>;
}

export function AccuracyAuditModal({
  t,
  draft,
  isSaving,
  onClose,
  onSubmit,
}: AccuracyAuditModalProps) {
  const [truePositives, setTruePositives] = useState<number>(draft.predictedCount);
  const [falsePositives, setFalsePositives] = useState<number>(0);
  const [falseNegatives, setFalseNegatives] = useState<number>(0);
  const [selectedTags, setSelectedTags] = useState<ReadonlyArray<AuditIssueTag>>([]);
  const [note, setNote] = useState<string>("");

  const actualCount = truePositives + falseNegatives;
  const bias = draft.predictedCount - actualCount;

  const toggleTag = (tag: AuditIssueTag): void => {
    setSelectedTags((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag],
    );
  };

  const adjustCounter = (
    setter: React.Dispatch<React.SetStateAction<number>>,
    delta: number,
  ): void => {
    setter((prev) => Math.max(0, prev + delta));
  };

  const handleSave = async (): Promise<void> => {
    await onSubmit({
      truePositives,
      falsePositives,
      falseNegatives,
      issueTags: selectedTags,
      note,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-100">
              {t.auditModalTitle}
            </h3>
            <p className="text-xs text-slate-400">
              Frame #{draft.frameIndex} • {formatTimestamp(draft.videoTimestampSec)} •{" "}
              {t.auditPredictedCount}:{" "}
              <span className="font-semibold text-sky-400">
                {draft.predictedCount}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {draft.snapshotBase64 ? (
          <div className="mb-4 overflow-hidden rounded-xl border border-slate-800 bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={draft.snapshotBase64}
              alt="Audited frame preview"
              className="max-h-64 w-full object-contain"
            />
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-950/20 p-3">
            <div className="text-[11px] font-medium text-emerald-300">
              {t.auditTruePositives}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => adjustCounter(setTruePositives, -1)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-xl font-bold text-white">
                {truePositives}
              </span>
              <button
                type="button"
                onClick={() => adjustCounter(setTruePositives, 1)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-3">
            <div className="text-[11px] font-medium text-rose-300">
              {t.auditFalsePositives}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => adjustCounter(setFalsePositives, -1)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-xl font-bold text-white">
                {falsePositives}
              </span>
              <button
                type="button"
                onClick={() => adjustCounter(setFalsePositives, 1)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3">
            <div className="text-[11px] font-medium text-amber-300">
              {t.auditFalseNegatives}
            </div>
            <div className="mt-2 flex items-center justify-between">
              <button
                type="button"
                onClick={() => adjustCounter(setFalseNegatives, -1)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <span className="font-mono text-xl font-bold text-white">
                {falseNegatives}
              </span>
              <button
                type="button"
                onClick={() => adjustCounter(setFalseNegatives, 1)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-200 hover:bg-slate-700"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950 px-3 py-2 text-xs">
          <span className="text-slate-300">
            {t.auditActualCountComputed}:{" "}
            <strong className="font-mono text-white">{actualCount}</strong>
          </span>
          <span className="font-mono text-slate-400">
            Bias: {bias > 0 ? `+${bias}` : bias} | |Error|: {Math.abs(bias)}
          </span>
        </div>

        <div className="mt-4">
          <div className="mb-2 text-xs font-medium text-slate-300">
            {t.auditIssueTagsLabel}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {AUDIT_ISSUE_TAGS.map((tag) => {
              const active = selectedTags.includes(tag);
              return (
                <button
                  key={tag}
                  type="button"
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                    active
                      ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-500/60"
                      : "bg-slate-800 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {t.issueTags[tag]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4">
          <textarea
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t.auditNotePlaceholder}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
          />
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 px-4 py-2 text-xs font-medium text-slate-300 hover:bg-slate-700"
          >
            {t.auditCancel}
          </button>
          <button
            type="button"
            disabled={isSaving}
            onClick={() => void handleSave()}
            className="rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            {t.auditSave}
          </button>
        </div>
      </div>
    </div>
  );
}
