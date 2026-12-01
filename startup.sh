#!/bin/sh
# Start ALGM's dev server on http://127.0.0.1:9099, or leave it alone if it is already up.
# Works from any folder: it runs from the repo this script lives in.
set -eu

cd "$(dirname "$0")"
URL="http://127.0.0.1:9099/"
LOG="${TMPDIR:-/tmp}/algm-dev.log"

if curl -sf -o /dev/null --max-time 2 "$URL"; then
  echo "ALGM is already up on $URL"
  exit 0
fi

[ -d node_modules ] || npm ci

echo "--- start $(date) in $PWD ---" >>"$LOG"
nohup npm run dev >>"$LOG" 2>&1 &
PID=$!

i=0
while [ "$i" -lt 60 ]; do
  if curl -sf -o /dev/null --max-time 2 "$URL"; then
    echo "ALGM is up on $URL (pid $PID, log $LOG)"
    exit 0
  fi
  if ! kill -0 "$PID" 2>/dev/null; then
    echo "The dev server stopped while starting. Last 40 lines of $LOG:"
    tail -n 40 "$LOG"
    exit 1
  fi
  i=$((i + 1))
  sleep 1
done

echo "No answer on $URL after 60 seconds. Last 40 lines of $LOG:"
tail -n 40 "$LOG"
exit 1
