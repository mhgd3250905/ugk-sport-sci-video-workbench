#!/usr/bin/env bash
# Post-render checks for one EN episode. Usage: verify.sh <episode dir> <mp4 name (no .mp4)>   (run via /workspace/bin/heavy)
set -uo pipefail
D=$1; N=$2; M=$D/out/$N.mp4; E=$D/src-en; C=$D/out/check; mkdir -p $C
python3 - "$E" "$M" <<'PY'
import json, subprocess, sys, re
e, m = sys.argv[1], sys.argv[2]
tl = json.load(open(f'{e}/assets/tl-en.json'))
pr = json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-count_packets', '-show_entries', 'stream=codec_type,width,height,r_frame_rate,nb_read_packets,duration:format=duration,size', '-of', 'json', m]))
v = [s for s in pr['streams'] if s['codec_type'] == 'video'][0]
print('timeline', tl['duration'], 's =', round(tl['duration'] * 30), 'f | video', v['width'], 'x', v['height'], v['r_frame_rate'], 'frames', v['nb_read_packets'], '| file', pr['format']['duration'], 's', round(int(pr['format']['size']) / 1e6, 1), 'MB')
tag = tl['scenes']['tag']; print('tag', tag, 'len', round(tag[1] - tag[0], 2), 's', 'OK' if tag[1] - tag[0] <= 3 else 'TOO LONG')
txt = open(f'{e}/lines/en.json').read() + open(f'{e}/index.html').read() + open(f'{e}/episode.json').read()
txt = re.sub(r'//[^\n]*', '', txt)
ban = re.findall(r'\b(medical|medicine|treat(?:ment|s|ing)?|cure[sd]?|therap\w*|injur\w*|rehab\w*|reliev\w*|relief|pain\w*|heal\w*|prevent\w*|diagnos\w*)\b', txt, re.I)
print('banned words:', sorted(set(ban)) or 'none')
cjk = re.findall(r'[\u4e00-\u9fff]+', re.sub(r'//[^\n]*', '', open(f'{e}/index.html').read() + open(f'{e}/episode.json').read() + open(f'{e}/lines/en.json').read()))
print('CJK left in copy:', sorted(set(cjk))[:10] or 'none')
PY
ffmpeg -hide_banner -nostats -i $M -af ebur128=peak=true -f null - 2>&1 | grep -A12 Summary | grep -E "I:|Peak:|LRA:" | tr -s ' '
DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 $M)
rm -rf /tmp/vf6; mkdir -p /tmp/vf6; k=0
for f in 0.06 0.22 0.42 0.62 0.82 0.985; do t=$(python3 -c "print(round($DUR*$f,2))"); ffmpeg -v error -y -ss $t -i $M -frames:v 1 -vf scale=360:640 /tmp/vf6/$k.jpg; k=$((k+1)); done
python3 - $C/$N-6frames.jpg $DUR <<'PY'
import sys; from PIL import Image, ImageDraw
o = sys.argv[1]; d = float(sys.argv[2]); fs = [.06, .22, .42, .62, .82, .985]
sh = Image.new('RGB', (360 * 6, 640), (30, 30, 30)); dr = ImageDraw.Draw(sh)
for k, f in enumerate(fs):
    sh.paste(Image.open(f'/tmp/vf6/{k}.jpg'), (k * 360, 0)); dr.text((k * 360 + 6, 622), f'{d * f:.1f}s', fill=(255, 255, 0))
sh.save(o, quality=88); print('sheet', o)
PY
