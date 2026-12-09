#!/usr/bin/env bash
# BREAKING 科普 short pipeline (from the wrist b-boy promo), split into steps short enough for a 2-minute shell. Run each step via /workspace/bin/heavy, one at a time.
# Usage: make.sh <lang> timeline | frames <from> <to> | audio | video <part> <from> <to> | mux | remux
set -euo pipefail
LANG_=$1; STEP=$2
cd "$(dirname "$0")"
FR=${FRAMES_DIR:-/tmp/ep5-frames}/$LANG_; OUT=${OUT_DIR:-../out}
export LD_LIBRARY_PATH=${LD_LIBRARY_PATH:-/workspace/work/pw148/libs}
NAME=${NAME:-breaking-sci-ep05-wrist-$LANG_-1080x1920-v2.2}; PY=${PY:-/workspace/work/tts-venv/bin/python}
mkdir -p "$FR" "$OUT"
case $STEP in
  timeline) $PY timeline.py "$LANG_" ;;
  frames) node render.mjs "$LANG_" "$FR" "range:$3:$4" ;;   # resumable: skips frames on disk, exits 2 on a hung frame -> just rerun
  audio) $PY music.py "assets/tl-$LANG_.json" "$OUT/music-$LANG_.wav"
         $PY mix.py "$LANG_" voice "$OUT/music-$LANG_.wav" "$OUT/mix-$LANG_.wav" ;;
  video) ffmpeg -v error -y -framerate 30 -start_number "$4" -i "$FR/f%04d.jpg" -frames:v $(( $5 - $4 )) \
           -vf "scale=in_range=pc:out_range=tv,format=yuv420p" -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
           -c:v libx264 -preset ${PRESET:-medium} -crf 18 -bf 0 -pix_fmt yuv420p -profile:v high -level 4.1 -threads 2 -f h264 "$FR/part$3.h264"
         # raw Annex-B parts (no B-frames) are joined byte-for-byte in mux: the mp4 concat demuxer dropped one frame per part boundary
         got=$(ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 "$FR/part$3.h264" | tr -d ",")
         [ "$got" = "$(( $5 - $4 ))" ] || { echo "part$3: $got frames, expected $(( $5 - $4 ))" >&2; exit 3; }
         rm -f $(seq -f "$FR/f%04g.jpg" "$4" $(( $5 - 1 ))) ;;
  remux) # audio-only change (same timeline): swap the soundtrack of the finished file
         ffmpeg -v error -y -i "$OUT/$NAME.mp4" -i "$OUT/mix-$LANG_.wav" -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest \
           -movflags +faststart -metadata title="BREAKING 科普 EP.05 · 三个手腕训练动作" "$FR/$NAME.mp4"
         cp "$FR/$NAME.mp4" "$OUT/$NAME.mp4"; rm -rf "$FR"; ls -la "$OUT/$NAME.mp4" ;;
  mux)   cat $(ls "$FR"/part*.h264 | sort -V) > "$FR/all.h264"
         ffmpeg -v error -y -framerate 30 -i "$FR/all.h264" -i "$OUT/mix-$LANG_.wav" -map 0:v -map 1:a -c:v copy \
           -c:a aac -b:a 192k -ar 48000 -movflags +faststart \
           -metadata title="BREAKING 科普 EP.05 · 三个手腕训练动作" "$FR/$NAME.mp4"
         cp "$FR/$NAME.mp4" "$OUT/$NAME.mp4"   # faststart's rewrite pass fails on some network filesystems: mux locally, then copy
         rm -rf "$FR"; ls -la "$OUT/$NAME.mp4" ;;
esac
