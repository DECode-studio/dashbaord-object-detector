export const API_V1_PREFIX = "/api/v1" as const;

export const API_ROUTES = {
  health: `${API_V1_PREFIX}/health`,
  models: `${API_V1_PREFIX}/models`,
  inferenceFrame: `${API_V1_PREFIX}/inference/frame`,
  inferenceResetTracker: `${API_V1_PREFIX}/inference/reset-tracker`,
  videos: `${API_V1_PREFIX}/videos`,
  videoStream: (filename: string): string =>
    `${API_V1_PREFIX}/videos/${encodeURIComponent(filename)}`,
  sessions: `${API_V1_PREFIX}/sessions`,
  sessionById: (id: string): string =>
    `${API_V1_PREFIX}/sessions/${encodeURIComponent(id)}`,
  sessionSamples: (id: string): string =>
    `${API_V1_PREFIX}/sessions/${encodeURIComponent(id)}/samples`,
  sessionAudits: (id: string): string =>
    `${API_V1_PREFIX}/sessions/${encodeURIComponent(id)}/audits`,
  sessionExport: (id: string, format: "csv" | "json"): string =>
    `${API_V1_PREFIX}/sessions/${encodeURIComponent(id)}/export?format=${format}`,
  snapshot: (filename: string): string =>
    `${API_V1_PREFIX}/snapshots/${encodeURIComponent(filename)}`,
  roiPresets: `${API_V1_PREFIX}/roi-presets`,
  roiPresetById: (id: string): string =>
    `${API_V1_PREFIX}/roi-presets/${encodeURIComponent(id)}`,
  labelingDatasets: `${API_V1_PREFIX}/labeling/datasets`,
  labelingFrames: (datasetId: string, groupId: string): string =>
    `${API_V1_PREFIX}/labeling/datasets/${encodeURIComponent(datasetId)}/groups/${encodeURIComponent(groupId)}/frames`,
  labelingFrame: (datasetId: string, groupId: string, frameId: string): string =>
    `${API_V1_PREFIX}/labeling/datasets/${encodeURIComponent(datasetId)}/frames/${encodeURIComponent(groupId)}/${encodeURIComponent(frameId)}`,
  labelingImage: (datasetId: string, groupId: string, frameId: string): string =>
    `${API_V1_PREFIX}/labeling/datasets/${encodeURIComponent(datasetId)}/images/${encodeURIComponent(groupId)}/${encodeURIComponent(frameId)}`,
} as const;
