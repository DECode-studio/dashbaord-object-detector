import { describe, expect, it } from "vitest";
import {
  computeAccuracyAggregates,
  computeCrowdAggregates,
} from "@/server/modules/session/domain/analytics-calculator";

describe("analytics calculator", () => {
  it("computes crowd aggregates including ROI, unique tracks, and p95 latency", () => {
    const result = computeCrowdAggregates([
      {
        videoTimestampSec: 1.0,
        totalCount: 4,
        roiCount: 2,
        activeTrackIds: [1, 2, 3, 4],
        avgConfidence: 0.8,
        lowConfidenceCount: 1,
        inferenceMs: 12,
      },
      {
        videoTimestampSec: 2.0,
        totalCount: 6,
        roiCount: 4,
        activeTrackIds: [2, 3, 5, 6, 7, 8],
        avgConfidence: 0.6,
        lowConfidenceCount: 2,
        inferenceMs: 20,
      },
    ]);

    expect(result.sampledFrames).toBe(2);
    expect(result.peakCount).toBe(6);
    expect(result.peakCountTimestampSec).toBe(2);
    expect(result.avgCount).toBe(5);
    expect(result.minCount).toBe(4);
    expect(result.peakRoiCount).toBe(4);
    expect(result.avgRoiCount).toBe(3);
    expect(result.uniqueTrackCount).toBe(8);
    expect(result.avgConfidence).toBeCloseTo(0.68, 4);
    expect(result.lowConfidenceRate).toBeCloseTo(0.3, 4);
    expect(result.avgInferenceMs).toBe(16);
    expect(result.p95InferenceMs).toBe(20);
  });

  it("computes accuracy MAE, signed bias, precision, recall, and F1", () => {
    const result = computeAccuracyAggregates([
      {
        predictedCount: 5,
        actualCount: 4,
        truePositives: 4,
        falsePositives: 1,
        falseNegatives: 0,
      },
      {
        predictedCount: 3,
        actualCount: 6,
        truePositives: 3,
        falsePositives: 0,
        falseNegatives: 3,
      },
    ]);

    expect(result.auditedFramesCount).toBe(2);
    expect(result.totalTruePositives).toBe(7);
    expect(result.totalFalsePositives).toBe(1);
    expect(result.totalFalseNegatives).toBe(3);
    // |5-4|=1, |3-6|=3 -> MAE = 2
    expect(result.countMae).toBe(2);
    // (5-4)=+1, (3-6)=-3 -> Bias = -1 (under-counting)
    expect(result.countBias).toBe(-1);
    expect(result.estimatedPrecision).toBeCloseTo(7 / 8, 4);
    expect(result.estimatedRecall).toBeCloseTo(7 / 10, 4);
    expect(result.estimatedF1).toBeCloseTo(
      (2 * (7 / 8) * (7 / 10)) / (7 / 8 + 7 / 10),
      3,
    );
  });
});
