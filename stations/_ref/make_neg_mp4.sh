#!/bin/bash
# 由 EP.03 zh v1 成片造只坏一处的反例（视频一律 -c:v copy）
set -e
M=/workspace/work/breaking-sci/ep03-sit-fig4/out/breaking-sci-ep03-sit-fig4-zh-1080x1920-v1.mp4
T=$(mktemp -d /tmp/refneg.XXXX); cd $T
ffmpeg -y -hide_banner -loglevel error -i $M -map 0 -c:v copy -af volume=-6dB -c:a aac -b:a 192k -ar 48000 -ac 2 -movflags +faststart ep03-neg-quiet.mp4
ffmpeg -y -hide_banner -loglevel error -i $M -map 0 -t 82.667 -c copy -movflags +faststart ep03-neg-trim2s.mp4
ffmpeg -y -hide_banner -loglevel error -i $M -map 0 -c copy ep03-neg-nofaststart.mp4
ffmpeg -y -hide_banner -loglevel error -i $M -t 84.0 -i $M -map 0:v -map 1:a -c copy -movflags +faststart ep03-neg-audio-short.mp4
mv -f *.mp4 /workspace/work/ref-neg/ && rmdir $T && ls -la /workspace/work/ref-neg
