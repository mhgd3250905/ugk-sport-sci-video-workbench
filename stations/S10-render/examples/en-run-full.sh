#!/usr/bin/env bash
# Full EN render of one episode, strictly sequential, every heavy step via /workspace/bin/heavy, 300-frame segments.
# Usage: run-full.sh <src-en dir> <frames dir> <output NAME>   (log next to it; ALLDONE at the end)
set -uo pipefail
cd "$1"; export FRAMES_DIR=$2 NAME=$3
N=$(python3 -c "import json;print(round(json.load(open('assets/tl-en.json'))['duration']*30))"); S=300; p=0
echo "frames $N start $(date +%T)"
/workspace/bin/heavy -- ./make.sh en audio || exit 1
for ((a=0; a<N; a+=S)); do b=$((a+S)); ((b>N)) && b=$N
  for try in 1 2 3 4; do /workspace/bin/heavy -- ./make.sh en frames $a $b && break; echo "frames retry $try"; done
  /workspace/bin/heavy -- ./make.sh en video $p $a $b || exit 3; p=$((p+1)); echo "part $p done $(date +%T)"
done
/workspace/bin/heavy -- ./make.sh en mux || exit 4
echo ALLDONE $(date +%T)
