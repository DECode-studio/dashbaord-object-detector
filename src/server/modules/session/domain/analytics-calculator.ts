export interface SampleMetricsRow {
  readonly videoTimestampSec: number;
  readonly totalCount: number;
  readonly roiCount: number | null;
  readonly activeTrackIds: ReadonlyArray<number>;
  readonly avgConfidence: number;
  readonly lowConfidenceCount: number;
  readonly inferenceMs: number;
}

export interface CrowdAggregateMetrics {
  readonly sampledFrames: number;
  readonly peakCount: number;
  readonly peakCountTimestampSec: number;
  readonly avgCount: number;
  readonly minCount: number;
  readonly peakRoiCount: number | null;
  readonly avgRoiCount: number | null;
  readonly uniqueTrackIds: ReadonlyArray<number>;
  readonly uniqueTrackCount: number;
  readonly avgConfidence: number;
  readonly lowConfidenceRate: number;
  readonly avgInferenceMs: number;
  readonly p95InferenceMs: number;
}

export interface AuditMetricsRow {
  readonly predictedCount: number;
  readonly actualCount: number;
  readonly truePositives: number;
  readonly falsePositives: number;
  readonly falseNegatives: number;
}

export interface AccuracyAggregateMetrics {
  readonly auditedFramesCount: number;
  readonly totalTruePositives: number;
  readonly totalFalsePositives: number;
  readonly totalFalseNegatives: number;
  readonly countMae: number | null;
  readonly countBias: number | null;
  readonly estimatedPrecision: number | null;
  readonly estimatedRecall: number | null;
  readonly estimatedF1: number | null;
}

function round(value: number, digits = 4): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

export function computeCrowdAggregates(
  samples: ReadonlyArray<SampleMetricsRow>,
): CrowdAggregateMetrics {
  if (samples.length === 0) {
    return {
      sampledFrames: 0,
      peakCount: 0,
      peakCountTimestampSec: 0,
      avgCount: 0,
      minCount: 0,
      peakRoiCount: null,
      avgRoiCount: null,
      uniqueTrackIds: [],
      uniqueTrackCount: 0,
      avgConfidence: 0,
      lowConfidenceRate: 0,
      avgInferenceMs: 0,
      p95InferenceMs: 0,
    };
  }

  let peakCount = -1;
  let peakCountTimestampSec = 0;
  let minCount = Number.POSITIVE_INFINITY;
  let totalCountSum = 0;

  let roiFrames = 0;
  let roiSum = 0;
  let peakRoiCount = -1;

  let totalDetections = 0;
  let weightedConfSum = 0;
  let lowConfSum = 0;

  const uniqueTracks = new Set<number>();
  const latencies: number[] = [];

  for (const sample of samples) {
    totalCountSum += sample.totalCount;
    if (sample.totalCount > peakCount) {
      peakCount = sample.totalCount;
      peakCountTimestampSec = sample.videoTimestampSec;
    }
    if (sample.totalCount < minCount) {
      minCount = sample.totalCount;
    }

    if (sample.roiCount !== null) {
      roiFrames += 1;
      roiSum += sample.roiCount;
      if (sample.roiCount > peakRoiCount) {
        peakRoiCount = sample.roiCount;
      }
    }

    if (sample.totalCount > 0) {
      totalDetections += sample.totalCount;
      weightedConfSum += sample.avgConfidence * sample.totalCount;
      lowConfSum += sample.lowConfidenceCount;
    }

    for (const trackId of sample.activeTrackIds) {
      uniqueTracks.add(trackId);
    }
    latencies.push(sample.inferenceMs);
  }

  latencies.sort((a, b) => a - b);
  const p95Index = Math.min(
    latencies.length - 1,
    Math.floor(latencies.length * 0.95),
  );
  const avgInferenceMs =
    latencies.reduce((acc, v) => acc + v, 0) / latencies.length;

  const sortedTrackIds = Array.from(uniqueTracks).sort((a, b) => a - b);

  return {
    sampledFrames: samples.length,
    peakCount: Math.max(0, peakCount),
    peakCountTimestampSec: round(peakCountTimestampSec, 2),
    avgCount: round(totalCountSum / samples.length, 2),
    minCount: minCount === Number.POSITIVE_INFINITY ? 0 : minCount,
    peakRoiCount: roiFrames > 0 ? Math.max(0, peakRoiCount) : null,
    avgRoiCount: roiFrames > 0 ? round(roiSum / roiFrames, 2) : null,
    uniqueTrackIds: sortedTrackIds,
    uniqueTrackCount: sortedTrackIds.length,
    avgConfidence:
      totalDetections > 0 ? round(weightedConfSum / totalDetections, 4) : 0,
    lowConfidenceRate:
      totalDetections > 0 ? round(lowConfSum / totalDetections, 4) : 0,
    avgInferenceMs: round(avgInferenceMs, 2),
    p95InferenceMs: round(latencies[p95Index] ?? 0, 2),
  };
}

export function computeAccuracyAggregates(
  audits: ReadonlyArray<AuditMetricsRow>,
): AccuracyAggregateMetrics {
  if (audits.length === 0) {
    return {
      auditedFramesCount: 0,
      totalTruePositives: 0,
      totalFalsePositives: 0,
      totalFalseNegatives: 0,
      countMae: null,
      countBias: null,
      estimatedPrecision: null,
      estimatedRecall: null,
      estimatedF1: null,
    };
  }

  let totalTp = 0;
  let totalFp = 0;
  let totalFn = 0;
  let absErrorSum = 0;
  let signedBiasSum = 0;

  for (const audit of audits) {
    totalTp += audit.truePositives;
    totalFp += audit.falsePositives;
    totalFn += audit.falseNegatives;
    const diff = audit.predictedCount - audit.actualCount;
    absErrorSum += Math.abs(diff);
    signedBiasSum += diff;
  }

  const precision =
    totalTp + totalFp > 0 ? round(totalTp / (totalTp + totalFp), 4) : null;
  const recall =
    totalTp + totalFn > 0 ? round(totalTp / (totalTp + totalFn), 4) : null;
  const f1 =
    precision !== null && recall !== null && precision + recall > 0
      ? round((2 * precision * recall) / (precision + recall), 4)
      : null;

  return {
    auditedFramesCount: audits.length,
    totalTruePositives: totalTp,
    totalFalsePositives: totalFp,
    totalFalseNegatives: totalFn,
    countMae: round(absErrorSum / audits.length, 3),
    countBias: round(signedBiasSum / audits.length, 3),
    estimatedPrecision: precision,
    estimatedRecall: recall,
    estimatedF1: f1,
  };
}
