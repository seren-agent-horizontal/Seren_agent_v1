#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WEB_DIR="$ROOT_DIR/web"
LOG_DIR="$ROOT_DIR/.run"

mkdir -p "$LOG_DIR"

export SEREN_CODE_USE_MINIMAX=true
export MINIMAX_MODEL="${MINIMAX_MODEL:-MiniMax-M2.7}"
export MINIMAX_BASE_URL="${MINIMAX_BASE_URL:-https://api.minimaxi.com/anthropic}"
export AUTH_PROVIDER="${AUTH_PROVIDER:-none}"
export API_PORT="${API_PORT:-3001}"
export NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-http://127.0.0.1:${API_PORT}}"

if [[ -f "$ROOT_DIR/.env" ]]; then
  set -a
  source "$ROOT_DIR/.env"
  set +a
fi

echo "[start-web-ui] backend: http://127.0.0.1:${API_PORT}"
echo "[start-web-ui] frontend: http://127.0.0.1:3000"

setsid bash -lc "
  cd '$ROOT_DIR'
  export SEREN_CODE_USE_MINIMAX='$SEREN_CODE_USE_MINIMAX'
  export MINIMAX_MODEL='$MINIMAX_MODEL'
  export MINIMAX_BASE_URL='$MINIMAX_BASE_URL'
  export MINIMAX_API_KEY='${MINIMAX_API_KEY:-}'
  export AUTH_PROVIDER='$AUTH_PROVIDER'
  export API_PORT='$API_PORT'
  export NEXT_PUBLIC_API_URL='$NEXT_PUBLIC_API_URL'
  exec '$HOME/.bun/bin/bun' src/server/api/index.ts
" >"$LOG_DIR/backend.log" 2>&1 < /dev/null &
BACKEND_PID=$!
echo "$BACKEND_PID" > "$LOG_DIR/backend.pid"

setsid bash -lc "
  cd '$WEB_DIR'
  export NEXT_PUBLIC_API_URL='$NEXT_PUBLIC_API_URL'
  export MINIMAX_API_KEY='${MINIMAX_API_KEY:-}'
  export SEREN_CODE_USE_MINIMAX='$SEREN_CODE_USE_MINIMAX'
  exec npm run dev -- --hostname 127.0.0.1
" >"$LOG_DIR/frontend.log" 2>&1 < /dev/null &
FRONTEND_PID=$!
echo "$FRONTEND_PID" > "$LOG_DIR/frontend.pid"

echo "[start-web-ui] started backend pid=${BACKEND_PID}"
echo "[start-web-ui] started frontend pid=${FRONTEND_PID}"
echo "[start-web-ui] logs:"
echo "  $LOG_DIR/backend.log"
echo "  $LOG_DIR/frontend.log"
