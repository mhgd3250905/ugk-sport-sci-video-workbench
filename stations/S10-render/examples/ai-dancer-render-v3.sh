#!/usr/bin/env bash
# v3 full render: frames->video per 300-frame part via heavy, one at a time, then mux (audio unchanged)
cd "$(dirname "$0")/src"
export NAME=breaking-sci-ai-dancer-zh-1080x1920-v3-voiceonly FRAMES_DIR=/tmp/aid-v3 LD_LIBRARY_PATH=/workspace/work/pw148/libs
T=1893; p=0
for a in $(seq 0 300 $((T-1))); do b=$((a+300)); [ $b -gt $T ] && b=$T
  for try in 1 2 3; do /workspace/bin/heavy -- ./make.sh zh frames $a $b && break; done
  /workspace/bin/heavy -- ./make.sh zh video $p $a $b || { echo "video part $p failed"; exit 1; }
  echo "part $p done $(date +%T)"; p=$((p+1))
done
/workspace/bin/heavy -- ./make.sh zh mux && echo ALLDONE
