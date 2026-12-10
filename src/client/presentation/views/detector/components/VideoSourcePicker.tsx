"use client";

import { useRef } from "react";
import { Film, FolderOpen, Upload } from "lucide-react";
import type { TranslationDictionary } from "@/core/translator";
import { formatBytes } from "@/core/utils/formatters";
import type { PresetVideoEntity } from "@/client/domain/video/entity/video_entity";
import { DETECTOR_SEMANTIC_IDS } from "../constants/SemanticIdConstant";
import type { ActiveVideoSource } from "../hooks/useDetector";

interface VideoSourcePickerProps {
  readonly t: TranslationDictionary["detector"];
  readonly activeVideo: ActiveVideoSource | null;
  readonly presetVideos: ReadonlyArray<PresetVideoEntity>;
  readonly onSelectLocalFile: (file: File) => void;
  readonly onSelectPresetVideo: (preset: PresetVideoEntity) => void;
}

export function VideoSourcePicker({
  t,
  activeVideo,
  presetVideos,
  onSelectLocalFile,
  onSelectPresetVideo,
}: VideoSourcePickerProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>): void => {
    const file = event.target.files?.[0];
    if (file) {
      onSelectLocalFile(file);
    }
    event.target.value = "";
  };

  const handleDrop = (event: React.DragEvent<HTMLDivElement>): void => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file && file.type.startsWith("video/")) {
      onSelectLocalFile(file);
    }
  };

  return (
    <section className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Film className="h-4 w-4 text-emerald-400" />
          {t.videoSourceTitle}
        </h2>
        {activeVideo ? (
          <span className="max-w-[260px] truncate rounded-full bg-slate-800 px-2.5 py-0.5 text-xs text-emerald-300">
            {activeVideo.name}
          </span>
        ) : null}
      </div>

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={handleDrop}
        onClick={() => inputRef.current?.click()}
        className="flex cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-slate-700 bg-slate-950/60 px-4 py-4 text-center transition hover:border-emerald-500/60 hover:bg-slate-950"
      >
        <Upload className="mb-1.5 h-5 w-5 text-emerald-400" />
        <span className="text-xs font-medium text-slate-200">
          {t.pickLocalVideo}
        </span>
        <span className="mt-0.5 text-[11px] text-slate-400">
          {t.dropVideoHint}
        </span>
        <input
          id={DETECTOR_SEMANTIC_IDS.videoInput}
          ref={inputRef}
          type="file"
          accept="video/*"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      <div className="mt-3">
        <p className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-400">
          <FolderOpen className="h-3.5 w-3.5" />
          {t.serverPresetsLabel}
        </p>
        {presetVideos.length === 0 ? (
          <p className="text-xs text-slate-500">{t.noPresetVideos}</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {presetVideos.map((preset) => {
              const isSelected =
                activeVideo?.sourceType === "SERVER_PRESET" &&
                activeVideo.name === preset.filename;
              return (
                <button
                  key={preset.filename}
                  type="button"
                  onClick={() => onSelectPresetVideo(preset)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs transition ${
                    isSelected
                      ? "bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-500/50"
                      : "bg-slate-800/90 text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  <span className="max-w-[260px] truncate font-medium">
                    {preset.filename}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    {formatBytes(preset.sizeBytes)}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
