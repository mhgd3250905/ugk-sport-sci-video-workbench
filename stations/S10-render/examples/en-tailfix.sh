#!/usr/bin/env bash
# Re-render only the tail of a finished EN cut (from frame F, a multiple of 300 = an IDR part boundary) and splice it onto the untouched head.
# Usage: tailfix.sh <src-en dir> <frames dir> <NAME> <F>    (every heavy step via /workspace/bin/heavy, one at a time)
set -uo pipefail
cd "$1"; export FRAMES_DIR=$2 NAME=$3; F=$4; FR=$2/en; OUT=../out
N=$(python3 -c "import json;print(round(json.load(open('assets/tl-en.json'))['duration']*30))"); p=100
rm -rf "$FR"; mkdir -p "$FR"
/workspace/bin/heavy -- ffmpeg -v error -y -i "$OUT/$NAME.mp4" -map 0:v -c:v copy -frames:v $F -bsf:v h264_mp4toannexb -f h264 "$FR/part099.h264" || exit 1
got=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$FR/part099.h264" | tr -d ","); [ "$got" = "$F" ] || { echo "head has $got frames, expected $F"; exit 2; }
for ((a=F; a<N; a+=300)); do b=$((a+300)); ((b>N)) && b=$N
  for try in 1 2 3; do /workspace/bin/heavy -- ./make.sh en frames $a $b && break; done
  /workspace/bin/heavy -- ./make.sh en video $p $a $b || exit 3; p=$((p+1)); echo "tail part done $a-$b $(date +%T)"
done
cp "$OUT/$NAME.mp4" "/tmp/$NAME.pre-tailfix.mp4"
/workspace/bin/heavy -- ./make.sh en mux || exit 4
echo TAILDONE $(date +%T)
