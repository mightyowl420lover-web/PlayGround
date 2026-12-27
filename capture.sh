#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$PROJECT_DIR"

run() {
  /usr/bin/time -p "$@"
}

: "${CAPTURE_URL:?Set CAPTURE_URL to the exact preview URL to capture.}"
: "${CAPTURE_DIR:?Set CAPTURE_DIR to an output directory outside the project.}"
: "${RUNTIME_DIR:?RUNTIME_DIR must point to the installed preview runtime.}"

if [[ ! "$CAPTURE_URL" =~ ^https?://[^[:space:]]+$ ]]; then
  echo 'CAPTURE_URL must be an absolute HTTP(S) URL.' >&2
  exit 1
fi

CAPTURE_DIR="$(run realpath -m -- "$CAPTURE_DIR")"
case "$CAPTURE_DIR" in
  "$PROJECT_DIR"|"$PROJECT_DIR"/*)
    echo 'CAPTURE_DIR must be outside the project source tree.' >&2
    exit 1
    ;;
esac
if [[ ! -f "$RUNTIME_DIR/scripts/default-capture.mjs" ]]; then
  echo "Capture runtime not found under RUNTIME_DIR=$RUNTIME_DIR" >&2
  exit 1
fi

run mkdir -p "$CAPTURE_DIR"
export CAPTURE_URL CAPTURE_DIR
export CAPTURE_STRICT=1
run node "$RUNTIME_DIR/scripts/default-capture.mjs"
