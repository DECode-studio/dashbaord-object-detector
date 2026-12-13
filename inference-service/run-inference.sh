#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
ROCM_PATH="${ROCM_PATH:-/opt/rocm-7.2.1}"
HOST="${INFERENCE_HOST:-127.0.0.1}"
PORT="${INFERENCE_PORT:-8000}"

if [[ -z "${PYTHON_BIN:-}" ]]; then
  if [[ -x "$SCRIPT_DIR/.venv/bin/python" ]]; then
    PYTHON_BIN="$SCRIPT_DIR/.venv/bin/python"
  elif [[ -x "/projects/crowd-counting/crowd-counting-training/.venv-rocm/bin/python" ]]; then
    PYTHON_BIN="/projects/crowd-counting/crowd-counting-training/.venv-rocm/bin/python"
  else
    echo "Inference Python not found. Set PYTHON_BIN or create inference-service/.venv." >&2
    exit 1
  fi
fi

if [[ -d "$ROCM_PATH/lib" ]]; then
  export ROCM_PATH="$ROCM_PATH"
  export LD_LIBRARY_PATH="$ROCM_PATH/lib${LD_LIBRARY_PATH:+:$LD_LIBRARY_PATH}"
fi

export MODEL_RUNS_ROOT="${MODEL_RUNS_ROOT:-$SCRIPT_DIR/../crowd-models}"
export DEFAULT_MODEL_RUN="${DEFAULT_MODEL_RUN:-narada.yolo11.ii}"

cd "$SCRIPT_DIR"
exec "$PYTHON_BIN" -m uvicorn main:app --host "$HOST" --port "$PORT"
