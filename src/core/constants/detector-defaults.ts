export const ALLOWED_IMGSZ_OPTIONS = [640, 960, 1280] as const;
export type AllowedImgsz = (typeof ALLOWED_IMGSZ_OPTIONS)[number];

export const DETECTOR_DEFAULTS = {
  confThreshold: 0.3033,
  iouThreshold: 0.5,
  imgsz: 640 as AllowedImgsz,
  targetFps: 8,
  trackerEnabled: true,
  showMotionTrails: true,
  smoothingWindow: 5,
  sampleBatchFlushSize: 15,
  lowConfidenceMargin: 0.15,
  jpegQuality: 0.8,
  maxCaptureWidth: 960,
  trailMaxPoints: 20,
} as const;

export const AUDIT_ISSUE_TAGS = [
  "SMALL_OBJECT",
  "THERMAL_NOISE",
  "OCCLUSION",
  "MOTION_BLUR",
  "DUPLICATE_BOX",
  "ID_SWITCH",
] as const;

export type AuditIssueTag = (typeof AUDIT_ISSUE_TAGS)[number];
