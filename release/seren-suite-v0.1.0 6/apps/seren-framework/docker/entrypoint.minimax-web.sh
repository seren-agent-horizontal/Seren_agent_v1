#!/bin/sh
set -eu

if [ -z "${MINIMAX_API_KEY:-}" ]; then
  echo "ERROR: MINIMAX_API_KEY is not set." >&2
  echo "Set it in docker/minimax-web.env or pass -e MINIMAX_API_KEY=..." >&2
  exit 1
fi

export SEREN_CODE_USE_MINIMAX="${SEREN_CODE_USE_MINIMAX:-true}"
export MINIMAX_BASE_URL="${MINIMAX_BASE_URL:-https://api.minimaxi.com/anthropic}"
export MINIMAX_MODEL="${MINIMAX_MODEL:-MiniMax-M2.7}"
export AUTH_PROVIDER="${AUTH_PROVIDER:-none}"
export API_PORT="${API_PORT:-3001}"
export NEXT_PUBLIC_API_URL="${NEXT_PUBLIC_API_URL:-http://127.0.0.1:${API_PORT}}"
export HOSTNAME="${HOSTNAME:-0.0.0.0}"
export PORT="${PORT:-3000}"

echo "Starting Seren web on :${PORT} and API on :${API_PORT}"
echo "MiniMax base URL: ${MINIMAX_BASE_URL}"
echo "MiniMax model: ${MINIMAX_MODEL}"

bun /app/src/server/api/index.ts &
API_PID=$!

cd /app/web
bun x next start -p "${PORT}" -H "${HOSTNAME}" &
WEB_PID=$!

term_handler() {
  kill -TERM "${API_PID}" >/dev/null 2>&1 || true
  kill -TERM "${WEB_PID}" >/dev/null 2>&1 || true
  wait "${API_PID}" >/dev/null 2>&1 || true
  wait "${WEB_PID}" >/dev/null 2>&1 || true
}

trap term_handler INT TERM

STATUS=0
while kill -0 "${API_PID}" >/dev/null 2>&1 && kill -0 "${WEB_PID}" >/dev/null 2>&1; do
  sleep 1
done

if ! wait "${API_PID}"; then
  STATUS=$?
fi

if ! wait "${WEB_PID}"; then
  STATUS=$?
fi

term_handler
exit "${STATUS}"
