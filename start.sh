#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
export PORT="${PORT:-3000}"
echo "[start] $(date -Is) serving $PWD on port $PORT"
exec node scripts/serve.mjs
