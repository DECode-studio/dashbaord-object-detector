#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
export NVM_DIR="${NVM_DIR:-$HOME/.nvm}"
if [[ -s "$NVM_DIR/nvm.sh" ]]; then
  # shellcheck disable=SC1091
  . "$NVM_DIR/nvm.sh"
fi

"$ROOT_DIR/inference-service/run-inference.sh" &
INFERENCE_PID=$!

cleanup() {
  kill "$INFERENCE_PID" 2>/dev/null || true
}
trap cleanup EXIT INT TERM

echo "Started Python ROCm inference sidecar (PID $INFERENCE_PID) on http://127.0.0.1:8000"
cd "$ROOT_DIR"
npm run dev
