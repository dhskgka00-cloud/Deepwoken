#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export CAPTURE_URL="${CAPTURE_URL:-http://127.0.0.1:${PORT:-3000}}"
export CAPTURE_DIR="${CAPTURE_DIR:-$PWD/screenshots}"
mkdir -p "$CAPTURE_DIR"
echo "[capture] $(date -Is) $CAPTURE_URL -> $CAPTURE_DIR"
exec node scripts/capture.mjs
