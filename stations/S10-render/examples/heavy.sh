#!/usr/bin/env bash
# Usage: heavy [--min-free-mb N] -- <command...>
# Runs one heavy job at a time across the whole workspace (global lock),
# refuses to start if available RAM is low, lowers priority, and kills on OOM risk.
MIN=2500
if [ "$1" = "--min-free-mb" ]; then MIN=$2; shift 2; fi
[ "$1" = "--" ] && shift
LOCK=/tmp/hark-heavy.lock
exec 9>"$LOCK"
if ! flock -w 600 9; then echo "heavy: another heavy job is still running (waited 10 min), aborting" >&2; exit 75; fi
AVAIL=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
if [ "$AVAIL" -lt "$MIN" ]; then echo "heavy: only ${AVAIL}MB RAM available (<${MIN}), aborting" >&2; exit 75; fi
nice -n 10 "$@" &
PID=$!
# watchdog: kill the job if available RAM drops under 800MB
( while kill -0 $PID 2>/dev/null; do
    A=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
    if [ "$A" -lt 800 ]; then echo "heavy: RAM ${A}MB, killing job $PID" >&2; pkill -TERM -P $PID; kill -TERM $PID; sleep 5; kill -KILL $PID 2>/dev/null; fi
    sleep 3; done ) &
wait $PID
