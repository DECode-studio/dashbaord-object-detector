import { DETECTOR_DEFAULTS } from "@/core/constants/detector-defaults";

export const DETECTOR_TEXT_CONSTANTS = {
  defaultSessionPrefix: "Thermal Session",
  playbackRates: [0.25, 0.5, 1, 1.5, 2] as const,
  frameStepSeconds: 1 / 30,
  minConf: 0.05,
  maxConf: 0.95,
  confStep: 0.01,
  minIou: 0.1,
  maxIou: 0.9,
  iouStep: 0.05,
  minFps: 1,
  maxFps: 20,
  defaultConf: DETECTOR_DEFAULTS.confThreshold,
} as const;
