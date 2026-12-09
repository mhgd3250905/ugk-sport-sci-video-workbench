#!/usr/bin/env bash
# sequential full render, one heavy step at a time; usage: render-ep04-v1.sh <part> [<part> ...]   (part k = frames 300k..min(300k+300,2114))
set -euo pipefail; cd "$(dirname "$0")/src"; N=2114
for k in "$@"; do a=$((k*300)); b=$((a+300)); [ $b -gt $N ] && b=$N
  for try in 1 2 3; do /workspace/bin/heavy -- ./make.sh zh frames $a $b && break || echo "retry frames $a $b"; done
  /workspace/bin/heavy -- ./make.sh zh video $k $a $b; echo "part$k $a-$b ok"; done
