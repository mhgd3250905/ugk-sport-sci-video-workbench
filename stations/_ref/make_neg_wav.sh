#!/bin/bash
# 由 EP.05 v2.2 成品 07-ex3.wav（改动句，6.152 s）造 S06 只坏一处的反例 wav（24 kHz 单声道 16-bit，几百 KB）
#  ep05-neg-ex3-long.wav：尾部补 0.6 s 静音 → 6.752 s > raw 6.648+0.02（只挂 tightened；尾静音不算句内）
#  ep05-neg-ex3-gap.wav ：在「下去」与「再」之间（4.48 s）插 0.5 s 静音 → 句内静音 ≈0.66 s（只挂 cap；6.652 s 仍 ≤ raw+0.02）
# ffmpeg 一次一个，不并行。
set -e
W=/workspace/work/breaking-sci/ep05-wrist/src/voice/zh/07-ex3.wav
O=/workspace/work/ref-neg; mkdir -p $O
ffmpeg -y -hide_banner -loglevel error -i $W -af apad=pad_dur=0.6 -ar 24000 -ac 1 -c:a pcm_s16le -map_metadata -1 -fflags +bitexact $O/ep05-neg-ex3-long.wav
ffmpeg -y -hide_banner -loglevel error -i $W -filter_complex \
 "[0]atrim=0:4.48,asetpts=N/SR/TB[a];aevalsrc=0:c=mono:s=24000:d=0.5[s];[0]atrim=4.48,asetpts=N/SR/TB[b];[a][s][b]concat=n=3:v=0:a=1" \
 -ar 24000 -ac 1 -c:a pcm_s16le -map_metadata -1 -fflags +bitexact $O/ep05-neg-ex3-gap.wav
ls -la $O/ep05-neg-ex3-*.wav
