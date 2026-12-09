#!/usr/bin/env bash
set -uo pipefail
cd /workspace/work/breaking-sci/ep03-sit-fig4/src
export FRAMES_DIR=/tmp/ep3-frames NAME=breaking-sci-ep03-sit-fig4-zh-1080x1920-v1
N=2540; S=300; p=0
/workspace/bin/heavy -- ./make.sh zh audio || exit 1
for ((a=0; a<N; a+=S)); do b=$((a+S)); ((b>N)) && b=$N
  for try in 1 2 3; do /workspace/bin/heavy -- ./make.sh zh frames $a $b && break; done
  /workspace/bin/heavy -- ./make.sh zh video $p $a $b || exit 3; p=$((p+1)); echo "part $p done $(date +%T)"
done
/workspace/bin/heavy -- ./make.sh zh mux || exit 4
echo ALLDONE
