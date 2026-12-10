export interface NormalizedPoint {
  readonly x: number;
  readonly y: number;
}

export interface NormalizedBox {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
}

/**
 * Ray-casting point-in-polygon check in normalized [0..1] image coordinates.
 */
export function isPointInPolygon(
  point: NormalizedPoint,
  polygon: ReadonlyArray<NormalizedPoint>,
): boolean {
  if (polygon.length < 3) {
    return false;
  }

  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const pi = polygon[i];
    const pj = polygon[j];
    if (!pi || !pj) {
      continue;
    }

    const intersects =
      pi.y > point.y !== pj.y > point.y &&
      point.x < ((pj.x - pi.x) * (point.y - pi.y)) / (pj.y - pi.y + Number.EPSILON) + pi.x;

    if (intersects) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * For aerial thermal UAV footage, bounding box center provides the most stable
 * reference point for ROI membership.
 */
export function getBoxCenter(box: NormalizedBox): NormalizedPoint {
  return {
    x: (box.x1 + box.x2) / 2,
    y: (box.y1 + box.y2) / 2,
  };
}

export function isBoxInsideRoi(
  box: NormalizedBox,
  polygon: ReadonlyArray<NormalizedPoint> | null,
): boolean {
  if (!polygon || polygon.length < 3) {
    return false;
  }
  return isPointInPolygon(getBoxCenter(box), polygon);
}

export function computeMovingAverage(
  values: ReadonlyArray<number>,
  windowSize: number,
): number {
  if (values.length === 0) {
    return 0;
  }
  const safeWindow = Math.max(1, windowSize);
  const slice = values.slice(-safeWindow);
  const total = slice.reduce((acc, val) => acc + val, 0);
  return Math.round((total / slice.length) * 100) / 100;
}
