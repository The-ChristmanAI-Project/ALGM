#!/bin/sh
# Start ALGM, with Honesty Local inside it, on this computer.
#
#   Honesty Local  http://127.0.0.1:8787  (from honesty/honesty-local, carried inside ALGM)
#   ALGM           http://127.0.0.1:9099
#
# Each one is left alone if it is already answering, so a Honesty that runs on its own keeps running.
# Works from any folder: it runs from the repo this script lives in.
set -eu

cd "$(dirname "$0")"
LOGDIR="${TMPDIR:-/tmp}"
HONESTY_URL="http://127.0.0.1:8787/api/status"
HONESTY_LOG="$LOGDIR/algm-honesty.log"
URL="http://127.0.0.1:9099/"
LOG="$LOGDIR/algm-dev.log"
EXTENSION="$PWD/honesty/honesty-local/honesty-extension"

# Any HTTP answer means the port is held.
answers() {
  curl -s -o /dev/null --max-time 2 "$1"
}

# 1. Honesty Local. ALGM is nothing without it.
if answers "$HONESTY_URL"; then
  echo "Honesty Local is already up on 127.0.0.1:8787"
else
  if ! command -v python3 >/dev/null 2>&1; then
    echo "Honesty Local needs Python 3 on this computer. Install it, then run this again."
    exit 1
  fi
  echo "--- start $(date) in $PWD/honesty/honesty-local ---" >>"$HONESTY_LOG"
  HONESTY_NO_BROWSER=1 nohup python3 honesty/honesty-local/honesty.py --no-browser >>"$HONESTY_LOG" 2>&1 &
  HPID=$!
  i=0
  until answers "$HONESTY_URL"; do
    if ! kill -0 "$HPID" 2>/dev/null; then
      echo "Honesty Local stopped while starting. Last 40 lines of $HONESTY_LOG:"
      tail -n 40 "$HONESTY_LOG"
      exit 1
    fi
    i=$((i + 1))
    if [ "$i" -ge 20 ]; then
      echo "Honesty Local did not answer on 8787 within 20 seconds. Last 40 lines of $HONESTY_LOG:"
      tail -n 40 "$HONESTY_LOG"
      kill "$HPID" 2>/dev/null || true
      exit 1
    fi
    sleep 1
  done
  echo "Honesty Local is up on 127.0.0.1:8787 (pid $HPID, log $HONESTY_LOG)"
fi

# 2. ALGM.
if curl -sf -o /dev/null --max-time 2 "$URL"; then
  echo "ALGM is already up on $URL"
else
  [ -d node_modules ] || npm ci

  echo "--- start $(date) in $PWD ---" >>"$LOG"
  nohup npm run dev >>"$LOG" 2>&1 &
  PID=$!

  i=0
  until curl -sf -o /dev/null --max-time 2 "$URL"; do
    if ! kill -0 "$PID" 2>/dev/null; then
      echo "The dev server stopped while starting. Last 40 lines of $LOG:"
      tail -n 40 "$LOG"
      exit 1
    fi
    i=$((i + 1))
    if [ "$i" -ge 60 ]; then
      echo "No answer on $URL after 60 seconds. Last 40 lines of $LOG:"
      tail -n 40 "$LOG"
      exit 1
    fi
    sleep 1
  done
  echo "ALGM is up on $URL (pid $PID, log $LOG)"
fi

# 3. Tab Watch. Chrome only loads an unpacked extension by hand, once.
echo "ALGM Tab Watch ships inside ALGM at $EXTENSION"
echo "If it is not loaded yet: chrome://extensions, turn on Developer mode, Load unpacked, pick that folder."
