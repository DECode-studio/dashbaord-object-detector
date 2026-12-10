#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ROCM_PATH="${ROCM_PATH:-/opt/rocm-7.2.1}"
PYTHON_BIN="${PYTHON_BIN:-/projects/crowd-counting/crowd-counting-training/.venv-rocm/bin/python}"
HOST="${INFERENCE_HOST:-127.0.0.1}"
PORT="${INFERENCE_PORT:-8000}"

if [[ -d "$ROCM_PATH/lib" ]]; then
  export ROCM_PATH="$ROCM_PATH"
  export LD_LIBRARY_PATH="$ROCM_PATH/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
fi

export MODEL_RUNS_ROOT="${MODEL_RUNS_ROOT:-/projects/crowd-counting/crowd-counting-training/runs/thermal}"
export DEFAULT_MODEL_RUN="${DEFAULT_MODEL_RUN:-baseline.rZDHHr}"

cd "$SCRIPT_DIR"
exec "$PYTHON_BIN" -m uvicorn main:app --host "$HOST" --port "$PORT"
