import { describe, expect, it } from "vitest";
import {
  computeMovingAverage,
  getBoxCenter,
  isBoxInsideRoi,
  isPointInPolygon,
  type NormalizedPoint,
} from "@/core/utils/geometry";

const SQUARE_ROI: ReadonlyArray<NormalizedPoint> = [
  { x: 0.2, y: 0.2 },
  { x: 0.8, y: 0.2 },
  { x: 0.8, y: 0.8 },
  { x: 0.2, y: 0.8 },
];

describe("geometry helpers", () => {
  it("detects points inside and outside a polygon", () => {
    expect(isPointInPolygon({ x: 0.5, y: 0.5 }, SQUARE_ROI)).toBe(true);
    expect(isPointInPolygon({ x: 0.1, y: 0.5 }, SQUARE_ROI)).toBe(false);
    expect(isPointInPolygon({ x: 0.9, y: 0.9 }, SQUARE_ROI)).toBe(false);
  });

  it("returns false when polygon has fewer than 3 points", () => {
    expect(isPointInPolygon({ x: 0.5, y: 0.5 }, [])).toBe(false);
    expect(
      isPointInPolygon({ x: 0.5, y: 0.5 }, [
        { x: 0, y: 0 },
        { x: 1, y: 1 },
      ]),
    ).toBe(false);
  });

  it("checks bounding box membership via center point", () => {
    const insideBox = { x1: 0.4, y1: 0.4, x2: 0.6, y2: 0.6 };
    const outsideBox = { x1: 0.01, y1: 0.01, x2: 0.1, y2: 0.1 };
    expect(getBoxCenter(insideBox)).toEqual({ x: 0.5, y: 0.5 });
    expect(isBoxInsideRoi(insideBox, SQUARE_ROI)).toBe(true);
    expect(isBoxInsideRoi(outsideBox, SQUARE_ROI)).toBe(false);
    expect(isBoxInsideRoi(insideBox, null)).toBe(false);
  });

  it("computes moving average over trailing window", () => {
    expect(computeMovingAverage([], 5)).toBe(0);
    expect(computeMovingAverage([2, 4, 6], 5)).toBe(4);
    expect(computeMovingAverage([1, 2, 3, 10, 20], 2)).toBe(15);
  });
});
