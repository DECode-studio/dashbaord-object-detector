"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import type { LabelingSuggestionEntity, YoloBoxEntity } from "@/client/domain/labeling/entity/labeling_entity";
import { LABELING_FALLBACK_IMAGE_SIZE, LABELING_ZOOM } from "../constants/TextConstant";

type ResizeHandle = "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "nw";
type DragAction =
  | { readonly kind: "draw"; readonly startX: number; readonly startY: number; readonly classId: number }
  | { readonly kind: "approve"; readonly suggestionIndex: number; readonly clientX: number; readonly clientY: number }
  | { readonly kind: "move"; readonly boxIndex: number; readonly startX: number; readonly startY: number; readonly original: YoloBoxEntity }
  | { readonly kind: "resize"; readonly boxIndex: number; readonly startX: number; readonly startY: number; readonly original: YoloBoxEntity; readonly handle: ResizeHandle };

interface AnnotationCanvasProps {
  readonly imageUrl: string;
  readonly frameId: string;
  readonly frameWidth: number;
  readonly frameHeight: number;
  readonly annotations: ReadonlyArray<YoloBoxEntity>;
  readonly suggestions: ReadonlyArray<LabelingSuggestionEntity>;
  readonly selectedBoxIndex: number;
  readonly classId: number;
  readonly isDrawing: boolean;
  readonly classNames: ReadonlyArray<string>;
  readonly text: {
    readonly person: string;
    readonly zoomOut: string;
    readonly zoomIn: string;
    readonly resetZoom: string;
    readonly panMode: string;
  };
  readonly onAnnotationsChange: (boxes: ReadonlyArray<YoloBoxEntity>) => void;
  readonly onSelectBox: (index: number) => void;
  readonly onAcceptSuggestion: (index: number) => void;
}

interface ImageSize {
  readonly width: number;
  readonly height: number;
}

const SUGGESTION_COLORS = ["#ffc65c", "#38bdf8", "#f472b6", "#a78bfa", "#fb7185", "#34d399"] as const;

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function AnnotationCanvas({
  imageUrl,
  frameId,
  frameWidth,
  frameHeight,
  annotations,
  suggestions,
  selectedBoxIndex,
  classId,
  isDrawing,
  classNames,
  text,
  onAnnotationsChange,
  onSelectBox,
  onAcceptSuggestion,
}: AnnotationCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<DragAction | null>(null);
  const panRef = useRef<{ readonly startX: number; readonly startY: number; readonly initialX: number; readonly initialY: number } | null>(null);
  const [size, setSize] = useState<ImageSize>({
    width: frameWidth || LABELING_FALLBACK_IMAGE_SIZE.width,
    height: frameHeight || LABELING_FALLBACK_IMAGE_SIZE.height,
  });
  const [viewportSize, setViewportSize] = useState<ImageSize>({ width: 0, height: 0 });
  const [preview, setPreview] = useState<ReadonlyArray<YoloBoxEntity> | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [panMode, setPanMode] = useState(true);
  const [pointerPoint, setPointerPoint] = useState({ x: 0, y: 0 });

  const boxes = preview ?? annotations;

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setViewportSize({ width: entry.contentRect.width, height: entry.contentRect.height });
    });
    observer.observe(viewport);
    return () => observer.disconnect();
  }, []);

  const imageRatio = size.width / size.height;
  const stageHeight = Math.min(viewportSize.height, (viewportSize.width || size.width) / imageRatio);
  const stageWidth = stageHeight * imageRatio;

  const normalizedPoint = useCallback((event: ReactPointerEvent<HTMLCanvasElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / rect.width, 0, 1),
      y: clamp((event.clientY - rect.top) / rect.height, 0, 1),
    };
  }, []);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context || !size.width || !size.height) return;
    canvas.width = size.width;
    canvas.height = size.height;
    context.clearRect(0, 0, size.width, size.height);
    boxes.forEach((box, index) => {
      const x = (box.cx - box.width / 2) * size.width;
      const y = (box.cy - box.height / 2) * size.height;
      const width = box.width * size.width;
      const height = box.height * size.height;
      context.lineWidth = 2 / zoom;
      context.strokeStyle = index === selectedBoxIndex ? "#ffffff" : "#68e0b2";
      context.fillStyle = index === selectedBoxIndex ? "#68e0b222" : "#68e0b211";
      context.fillRect(x, y, width, height);
      context.strokeRect(x, y, width, height);
      if (index === selectedBoxIndex) {
        const radius = 5 / zoom;
        const handles: ReadonlyArray<readonly [number, number]> = [
          [x, y], [x + width / 2, y], [x + width, y], [x + width, y + height / 2],
          [x + width, y + height], [x + width / 2, y + height], [x, y + height], [x, y + height / 2],
        ];
        context.fillStyle = "#ffffff";
        handles.forEach(([hx, hy]) => context.fillRect(hx - radius, hy - radius, radius * 2, radius * 2));
      }
      context.font = `${12 / zoom}px system-ui, sans-serif`;
      context.fillStyle = "#68e0b2";
      context.fillText(`${box.classId} · ${classNames[box.classId] ?? text.person}`, x, Math.max(14 / zoom, y - 3 / zoom));
    });
    suggestions.forEach((box) => {
      const color = SUGGESTION_COLORS[box.modelIndex % SUGGESTION_COLORS.length] ?? SUGGESTION_COLORS[0];
      const x = (box.cx - box.width / 2) * size.width;
      const y = (box.cy - box.height / 2) * size.height;
      const width = box.width * size.width;
      const height = box.height * size.height;
      context.setLineDash([8 / zoom, 5 / zoom]);
      context.strokeStyle = color;
      context.fillStyle = `${color}18`;
      context.lineWidth = 2 / zoom;
      context.fillRect(x, y, width, height);
      context.strokeRect(x, y, width, height);
      context.setLineDash([]);
      context.font = `${12 / zoom}px system-ui, sans-serif`;
      context.fillStyle = color;
      const modelShortName = box.modelName.split(" ")[0] ?? box.modelName;
      context.fillText(`${modelShortName} ${Math.round(box.confidence * 100)}%`, x, Math.max(14 / zoom, y - 3 / zoom));
    });
    if (dragRef.current?.kind === "draw") {
      const drag = dragRef.current;
      const x = Math.min(drag.startX, pointerPoint.x) * size.width;
      const y = Math.min(drag.startY, pointerPoint.y) * size.height;
      const width = Math.abs(pointerPoint.x - drag.startX) * size.width;
      const height = Math.abs(pointerPoint.y - drag.startY) * size.height;
      context.setLineDash([8 / zoom, 5 / zoom]);
      context.strokeStyle = "#ffc65c";
      context.lineWidth = 2 / zoom;
      context.strokeRect(x, y, width, height);
      context.setLineDash([]);
    }
  }, [boxes, classNames, pointerPoint, selectedBoxIndex, size, suggestions, text.person, zoom]);

  useEffect(() => { redraw(); }, [redraw]);

  function findBox(point: { readonly x: number; readonly y: number }): number {
    const rect = canvasRef.current?.getBoundingClientRect();
    const toleranceX = rect ? 10 / rect.width : 0;
    const toleranceY = rect ? 10 / rect.height : 0;
    for (let index = boxes.length - 1; index >= 0; index--) {
      const box = boxes[index];
      if (!box) continue;
      if (point.x >= box.cx - box.width / 2 - toleranceX && point.x <= box.cx + box.width / 2 + toleranceX &&
          point.y >= box.cy - box.height / 2 - toleranceY && point.y <= box.cy + box.height / 2 + toleranceY) return index;
    }
    return -1;
  }

  function findSuggestion(point: { readonly x: number; readonly y: number }): number {
    const rect = canvasRef.current?.getBoundingClientRect();
    const toleranceX = rect ? 8 / rect.width : 0;
    const toleranceY = rect ? 8 / rect.height : 0;
    for (let index = suggestions.length - 1; index >= 0; index--) {
      const box = suggestions[index];
      if (!box) continue;
      if (point.x >= box.cx - box.width / 2 - toleranceX && point.x <= box.cx + box.width / 2 + toleranceX &&
          point.y >= box.cy - box.height / 2 - toleranceY && point.y <= box.cy + box.height / 2 + toleranceY) return index;
    }
    return -1;
  }

  function findHandle(point: { readonly x: number; readonly y: number }, box: YoloBoxEntity): ResizeHandle | null {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const toleranceX = 10 / rect.width;
    const toleranceY = 10 / rect.height;
    const left = box.cx - box.width / 2; const right = box.cx + box.width / 2;
    const top = box.cy - box.height / 2; const bottom = box.cy + box.height / 2;
    const candidates: ReadonlyArray<readonly [ResizeHandle, number, number]> = [
      ["nw", left, top], ["n", box.cx, top], ["ne", right, top], ["e", right, box.cy],
      ["se", right, bottom], ["s", box.cx, bottom], ["sw", left, bottom], ["w", left, box.cy],
    ];
    const match = candidates.find(([, x, y]) => Math.abs(point.x - x) <= toleranceX && Math.abs(point.y - y) <= toleranceY);
    return match?.[0] ?? null;
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLCanvasElement>) {
    if (panMode && zoom > 1) return;
    const point = normalizedPoint(event);
    setPointerPoint(point);
    event.currentTarget.setPointerCapture(event.pointerId);
    if (isDrawing) {
      onSelectBox(-1);
      dragRef.current = { kind: "draw", startX: point.x, startY: point.y, classId };
      redraw();
      return;
    }
    const hit = findBox(point);
    if (hit < 0) {
      const suggestionIndex = findSuggestion(point);
      if (suggestionIndex >= 0) {
        onSelectBox(-1);
        dragRef.current = { kind: "approve", suggestionIndex, clientX: event.clientX, clientY: event.clientY };
        return;
      }
      onSelectBox(-1);
      return;
    }
    onSelectBox(hit);
    const selected = boxes[hit];
    if (!selected) return;
    const handle = hit === selectedBoxIndex ? findHandle(point, selected) : null;
    dragRef.current = handle
      ? { kind: "resize", boxIndex: hit, startX: point.x, startY: point.y, original: selected, handle }
      : { kind: "move", boxIndex: hit, startX: point.x, startY: point.y, original: selected };
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLCanvasElement>) {
    const point = normalizedPoint(event);
    setPointerPoint(point);
    const drag = dragRef.current;
    if (!drag) { redraw(); return; }
    if (drag.kind === "draw") { redraw(); return; }
    if (drag.kind === "approve") return;
    const updated = [...annotations];
    const box = drag.original;
    if (drag.kind === "move") {
      updated[drag.boxIndex] = {
        ...box,
        cx: clamp(box.cx + point.x - drag.startX, box.width / 2, 1 - box.width / 2),
        cy: clamp(box.cy + point.y - drag.startY, box.height / 2, 1 - box.height / 2),
      };
    } else {
      let left = box.cx - box.width / 2; let right = box.cx + box.width / 2;
      let top = box.cy - box.height / 2; let bottom = box.cy + box.height / 2;
      if (drag.handle.includes("w")) left = clamp(point.x, 0, right - 0.004);
      if (drag.handle.includes("e")) right = clamp(point.x, left + 0.004, 1);
      if (drag.handle.includes("n")) top = clamp(point.y, 0, bottom - 0.004);
      if (drag.handle.includes("s")) bottom = clamp(point.y, top + 0.004, 1);
      updated[drag.boxIndex] = {
        ...box, cx: (left + right) / 2, cy: (top + bottom) / 2,
        width: right - left, height: bottom - top,
      };
    }
    setPreview(updated);
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLCanvasElement>) {
    const drag = dragRef.current;
    if (!drag) return;
    const point = normalizedPoint(event);
    if (drag.kind === "approve") {
      if (Math.hypot(event.clientX - drag.clientX, event.clientY - drag.clientY) <= 8) onAcceptSuggestion(drag.suggestionIndex);
    } else if (drag.kind === "draw") {
      const left = Math.min(point.x, drag.startX); const top = Math.min(point.y, drag.startY);
      const width = Math.abs(point.x - drag.startX); const height = Math.abs(point.y - drag.startY);
      if (width > 3 / size.width && height > 3 / size.height) {
        const updated = [...annotations, { classId: drag.classId, cx: left + width / 2, cy: top + height / 2, width, height }];
        onAnnotationsChange(updated); onSelectBox(updated.length - 1);
      }
    } else if (preview) {
      onAnnotationsChange(preview);
    }
    dragRef.current = null; setPreview(null); redraw();
  }

  function handlePointerCancel() {
    dragRef.current = null;
    setPreview(null);
    redraw();
  }

  function handleWheel(event: React.WheelEvent<HTMLDivElement>) {
    event.preventDefault();
    const rect = event.currentTarget.getBoundingClientRect();
    const anchorX = event.clientX - rect.left - rect.width / 2;
    const anchorY = event.clientY - rect.top - rect.height / 2;
    const next = clamp(zoom + (event.deltaY < 0 ? LABELING_ZOOM.wheelStep : -LABELING_ZOOM.wheelStep), LABELING_ZOOM.min, LABELING_ZOOM.max);
    if (next === zoom) return;
    setPan((current) => ({
      x: next === 1 ? 0 : anchorX - ((anchorX - current.x) / zoom) * next,
      y: next === 1 ? 0 : anchorY - ((anchorY - current.y) / zoom) * next,
    }));
    setZoom(next);
  }

  function handleViewportPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!panMode || zoom <= 1 || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    panRef.current = { startX: event.clientX, startY: event.clientY, initialX: pan.x, initialY: pan.y };
  }

  function handleViewportPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const start = panRef.current;
    if (!start) return;
    setPan({ x: start.initialX + event.clientX - start.startX, y: start.initialY + event.clientY - start.startY });
  }

  function resetZoom() { setZoom(1); setPan({ x: 0, y: 0 }); }

  return (
    <div className="flex min-h-0 flex-col gap-2 xl:flex-1">
      <div
        ref={viewportRef}
        className={`flex h-[clamp(240px,48vh,620px)] w-full items-center justify-center overflow-hidden rounded-xl border border-slate-800 bg-black xl:min-h-0 xl:flex-1 ${panMode && zoom > 1 ? "cursor-grab" : ""}`}
        style={{ touchAction: "none" }}
        onWheel={handleWheel}
        onPointerDown={handleViewportPointerDown}
        onPointerMove={handleViewportPointerMove}
        onPointerUp={() => { panRef.current = null; }}
        onPointerCancel={() => { panRef.current = null; }}
      >
        <div className="relative shrink-0" style={{ width: stageWidth || "100%", height: stageHeight || "100%", transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`, transformOrigin: "center center" }}>
          <Image
            key={imageUrl}
            src={imageUrl}
            alt={`Thermal frame ${frameId}`}
            fill
            unoptimized
            sizes="(max-width: 1024px) 100vw, 70vw"
            className="pointer-events-none object-fill"
            onLoad={(event) => {
              const image = event.currentTarget;
              if (image.naturalWidth && image.naturalHeight) setSize({ width: image.naturalWidth, height: image.naturalHeight });
            }}
          />
          <canvas
            ref={canvasRef}
            className={`absolute inset-0 h-full w-full ${panMode && zoom > 1 ? "pointer-events-none" : `touch-none ${suggestions.length > 0 && !isDrawing ? "cursor-pointer" : ""}`}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerCancel}
            aria-label="YOLO bounding boxes"
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" onClick={() => setZoom((value) => clamp(value - LABELING_ZOOM.buttonStep, LABELING_ZOOM.min, LABELING_ZOOM.max))} disabled={zoom <= LABELING_ZOOM.min} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-40" aria-label={text.zoomOut}>−</button>
        <span className="min-w-14 text-center text-xs tabular-nums text-slate-300">{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => setZoom((value) => clamp(value + LABELING_ZOOM.buttonStep, LABELING_ZOOM.min, LABELING_ZOOM.max))} disabled={zoom >= LABELING_ZOOM.max} className="rounded-lg border border-slate-700 px-3 py-1.5 text-sm disabled:opacity-40" aria-label={text.zoomIn}>+</button>
        <button type="button" onClick={resetZoom} className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300">{text.resetZoom}</button>
        <button type="button" onClick={() => { setPanMode((value) => !value); onSelectBox(-1); }} className={`rounded-lg border px-3 py-1.5 text-xs ${panMode ? "border-sky-400 bg-sky-400/10 text-sky-200" : "border-slate-700 text-slate-300"}`}>{text.panMode} {panMode ? "✓" : ""}</button>
      </div>
    </div>
  );
}
