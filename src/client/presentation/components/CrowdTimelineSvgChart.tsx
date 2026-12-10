"use client";

import { useMemo } from "react";
import { formatTimestamp } from "@/core/utils/formatters";

export interface TimelinePoint {
  readonly timestampSec: number;
  readonly totalCount: number;
  readonly roiCount: number | null;
}

export interface SecondarySeries {
  readonly label: string;
  readonly points: ReadonlyArray<{
    readonly timestampSec: number;
    readonly count: number;
  }>;
}

interface CrowdTimelineSvgChartProps {
  readonly points: ReadonlyArray<TimelinePoint>;
  readonly primaryLabel: string;
  readonly roiLabel?: string;
  readonly secondarySeries?: SecondarySeries;
  readonly currentTimestampSec?: number;
  readonly onSeekTimestamp?: (timestampSec: number) => void;
  readonly emptyMessage?: string;
}

const VIEW_WIDTH = 760;
const VIEW_HEIGHT = 180;
const PAD_LEFT = 36;
const PAD_RIGHT = 14;
const PAD_TOP = 14;
const PAD_BOTTOM = 26;

export function CrowdTimelineSvgChart({
  points,
  primaryLabel,
  roiLabel,
  secondarySeries,
  currentTimestampSec,
  onSeekTimestamp,
  emptyMessage = "—",
}: CrowdTimelineSvgChartProps) {
  const plotW = VIEW_WIDTH - PAD_LEFT - PAD_RIGHT;
  const plotH = VIEW_HEIGHT - PAD_TOP - PAD_BOTTOM;

  const { maxTime, maxY, totalPath, roiPath, secondaryPath, hasRoi } = useMemo(() => {
    const secondaryPts = secondarySeries?.points ?? [];
    const allTimes = [
      ...points.map((p) => p.timestampSec),
      ...secondaryPts.map((p) => p.timestampSec),
    ];
    const allCounts = [
      ...points.map((p) => p.totalCount),
      ...points.map((p) => p.roiCount ?? 0),
      ...secondaryPts.map((p) => p.count),
    ];

    const computedMaxTime = Math.max(1, ...allTimes);
    const computedMaxY = Math.max(5, ...allCounts);

    const toX = (t: number): number => PAD_LEFT + (t / computedMaxTime) * plotW;
    const toY = (v: number): number =>
      PAD_TOP + plotH - (v / computedMaxY) * plotH;

    const buildPath = (coords: ReadonlyArray<{ x: number; y: number }>): string =>
      coords
        .map((pt, idx) => `${idx === 0 ? "M" : "L"}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
        .join(" ");

    const totalCoords = points.map((p) => ({
      x: toX(p.timestampSec),
      y: toY(p.totalCount),
    }));

    const roiPoints = points.filter((p) => p.roiCount !== null);
    const roiCoords = roiPoints.map((p) => ({
      x: toX(p.timestampSec),
      y: toY(p.roiCount ?? 0),
    }));

    const secondaryCoords = secondaryPts.map((p) => ({
      x: toX(p.timestampSec),
      y: toY(p.count),
    }));

    return {
      maxTime: computedMaxTime,
      maxY: computedMaxY,
      totalPath: buildPath(totalCoords),
      roiPath: buildPath(roiCoords),
      secondaryPath: buildPath(secondaryCoords),
      hasRoi: roiPoints.length > 0,
    };
  }, [points, plotH, plotW, secondarySeries]);

  if (points.length === 0 && (!secondarySeries || secondarySeries.points.length === 0)) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-slate-800 bg-slate-950/40 text-xs text-slate-500">
        {emptyMessage}
      </div>
    );
  }

  const handleClick = (event: React.MouseEvent<SVGSVGElement>): void => {
    if (!onSeekTimestamp) {
      return;
    }
    const rect = event.currentTarget.getBoundingClientRect();
    const clickX = ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH;
    const ratio = Math.max(0, Math.min(1, (clickX - PAD_LEFT) / plotW));
    onSeekTimestamp(ratio * maxTime);
  };

  const yTicks = [0, Math.round(maxY / 2), maxY];
  const xTicks = [0, maxTime * 0.25, maxTime * 0.5, maxTime * 0.75, maxTime];
  const cursorX =
    currentTimestampSec !== undefined
      ? PAD_LEFT + Math.min(1, Math.max(0, currentTimestampSec / maxTime)) * plotW
      : null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-sky-400" />
          {primaryLabel}
        </span>
        {hasRoi && roiLabel ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            {roiLabel}
          </span>
        ) : null}
        {secondarySeries ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            {secondarySeries.label}
          </span>
        ) : null}
      </div>

      <svg
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        className={`h-44 w-full rounded-lg border border-slate-800 bg-slate-950/70 ${
          onSeekTimestamp ? "cursor-crosshair" : ""
        }`}
        onClick={handleClick}
      >
        {yTicks.map((tick) => {
          const y = PAD_TOP + plotH - (tick / maxY) * plotH;
          return (
            <g key={tick}>
              <line
                x1={PAD_LEFT}
                y1={y}
                x2={VIEW_WIDTH - PAD_RIGHT}
                y2={y}
                stroke="#1e293b"
                strokeDasharray="3 3"
              />
              <text
                x={PAD_LEFT - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fill="#94a3b8"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {xTicks.map((t, idx) => {
          const x = PAD_LEFT + (t / maxTime) * plotW;
          return (
            <text
              key={`${idx}-${t}`}
              x={x}
              y={VIEW_HEIGHT - 6}
              textAnchor="middle"
              fontSize="10"
              fill="#64748b"
            >
              {formatTimestamp(t)}
            </text>
          );
        })}

        {totalPath ? (
          <path
            d={totalPath}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}

        {hasRoi && roiPath ? (
          <path
            d={roiPath}
            fill="none"
            stroke="#34d399"
            strokeWidth="2"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}

        {secondaryPath ? (
          <path
            d={secondaryPath}
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
            strokeDasharray="5 3"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
        ) : null}

        {cursorX !== null ? (
          <line
            x1={cursorX}
            y1={PAD_TOP}
            x2={cursorX}
            y2={PAD_TOP + plotH}
            stroke="#f43f5e"
            strokeWidth="1.5"
            strokeDasharray="3 2"
          />
        ) : null}
      </svg>
    </div>
  );
}
