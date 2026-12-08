"""Build assets/tl-<lang>.json from whatever narration files are in voice/<lang>/ (no code change needed to swap voices).

For each line in lines/<lang>.json (key, text with '|' marking caption chunks; v3: '^' marks a picture beat without a caption cut) it takes the audio file
voice/<lang>/NN-<key>.<wav|mp3|m4a|aac|flac|ogg> (NN = line index), measures its length and its speech span
(ffmpeg silencedetect, so leading/trailing silence in a recording is ignored), and lays the lines end to end:
every scene = lead + speech + tail. Caption chunk times come from NN-<key>.words.json when it exists
(edge-tts word boundaries) and otherwise are spread over the speech span by character count.

W9 后段（Hark 审 2026-12-09）产物补齐成卡结构：
  - 读 timing.json（模型写）：LEAD / TAIL / MINAFTER / ABCUT；没有就沿用脚本里的 EP.05 默认。
  - 除 duration/scenes/voice/subs/beats 外，再写 frames（round(duration×30)）、cuts（ABCUT 切点）、
    timelineVersion、voiceVersion（读 voice-report.json 的 version）。
  - timelineVersion = sha256(json.dumps({duration,scenes,voice,subs,beats}, sort_keys=True,
    separators=(',',':'), ensure_ascii=False)) 前 16 位；秒数一律浮点（整数写 3.0），中文不转义。
Usage: python timeline.py <lang> [--src DIR] [--out DIR] [--timing timing.json] [--voice-report voice-report.json]
"""
import argparse, glob, hashlib, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('lang')
ap.add_argument('--src', default=HERE, help='工程目录（读 lines/ 与 voice/；默认脚本所在目录）')
ap.add_argument('--out', default=None, help='输出目录（默认 <src>/assets）')
ap.add_argument('--timing', default=None, help='timing.json（默认依次找 <src>/timing.json、<src>/../timing.json）')
ap.add_argument('--voice-report', default=None, help='voice-report.json（默认 <src>/voice-report.json）')
args = ap.parse_args()
lang = args.lang
SRC = os.path.abspath(args.src)
OUT = os.path.abspath(args.out or os.path.join(SRC, 'assets'))
LINES = json.load(open(os.path.join(SRC, 'lines', f'{lang}.json'), encoding='utf-8'))
VDIR = os.path.join(SRC, 'voice', lang)
AUDIO = ('.wav', '.mp3', '.m4a', '.aac', '.flac', '.ogg')
FPS = 30
LEAD = {'hook': 0.4, 'ex1': 0.35, 'ex2': 0.3, 'ex3': 0.3}   # EP.05；timing.json 可覆盖
TAIL = {'load': 0.2, 'setup': 0.25, 'outro': 0.35}
# EP.05: picture needs time after a beat (the wrist exercise has to finish its way back up on screen): scene end >= beat[i] + sec
MINAFTER = {'ex1': (3, 2.25), 'ex2': (3, 2.25), 'ex3': (3, 2.25), 'dose': (0, 4.75)}   # v2.2: ex3 has 4 beats like ex1/ex2 (重的一头朝前 removed)
DLEAD, DTAIL = 0.08, 0.15


def first_existing(paths):
    for path in paths:
        if path and os.path.isfile(path):
            return path
    return None


def load_json(path, default=None):
    if not path:
        return default
    try:
        with open(path, encoding='utf-8') as fh:
            return json.load(fh)
    except Exception as error:
        raise SystemExit(f'读不了 {path}：{error}')


def beat_index(value):
    """'b3' / 3 → 3；写法不对返回 None。"""
    if isinstance(value, int):
        return value
    match = re.fullmatch(r'b?(\d+)', str(value or '').strip(), flags=re.I)
    return int(match.group(1)) if match else None


TIMING = load_json(first_existing([
    args.timing,
    os.path.join(SRC, 'timing.json'),
    os.path.join(SRC, '..', 'timing.json'),
    os.path.join(OUT, 'timing.json'),
]))
if isinstance(TIMING, dict):
    if isinstance(TIMING.get('LEAD'), dict):
        LEAD = {**LEAD, **{k: float(v) for k, v in TIMING['LEAD'].items() if v is not None}}
    if isinstance(TIMING.get('TAIL'), dict):
        TAIL = {**TAIL, **{k: float(v) for k, v in TIMING['TAIL'].items() if v is not None}}
    raw_minafter = TIMING.get('MINAFTER')
    if isinstance(raw_minafter, dict) and raw_minafter:
        MINAFTER = {}
        for key, value in raw_minafter.items():
            index = sec = None
            if isinstance(value, (list, tuple)) and len(value) >= 2:
                index, sec = beat_index(value[0]), value[1]
            elif isinstance(value, dict):
                index = beat_index(value.get('beat', value.get('at')))
                sec = value.get('sec', value.get('seconds'))
            if index is not None and sec is not None:
                MINAFTER[str(key)] = (index, float(sec))
VOICE_REPORT = load_json(first_existing([
    args.voice_report,
    os.path.join(SRC, 'voice-report.json'),
    os.path.join(SRC, '..', 'voice-report.json'),
]))


def find_audio(i, key):
    c = [p for p in glob.glob(os.path.join(VDIR, f'{i:02d}-{key}.*')) if p.lower().endswith(AUDIO)]
    if len(c) != 1:
        raise SystemExit(f'need exactly one audio file for line {i:02d}-{key} in {VDIR}, found {c}')
    return c[0]


def probe(path):
    dur = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path]).decode())
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path, '-af', 'silencedetect=noise=-38dB:d=0.06', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    starts = [float(x) for x in re.findall(r'silence_start: (-?[\d.]+)', err)]
    ends = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', err)]
    s0, s1 = 0.0, dur
    if starts and starts[0] <= 0.02 and ends:
        s0 = ends[0]
    if starts and (len(ends) < len(starts) or ends[-1] >= dur - 0.1) and starts[-1] > s0:   # 0.1: re-encoded mp3s report a few padding ms past the last decoded sample
        s1 = starts[-1]
    return dur, max(0.0, s0 - 0.03), min(dur, s1 + 0.03)


def weight(s):
    return max(1, len(re.sub(r'[\s，。、：；…,.:;!?\-—]', '', s)))


def chunk_times(text, words, s0, s1):
    chunks = [c for c in text.split('|') if c.strip()]
    spoken = text.replace('|', '')
    if words:
        pos, spans = 0, []
        for w in words:
            i = spoken.find(w['text'], pos)
            spans.append((i, i + len(w['text'])) if i >= 0 else None)
            if i >= 0:
                pos = i + len(w['text'])
        out, cpos = [], 0
        for c in chunks:
            a = spoken.find(c, cpos); b = a + len(c); cpos = b
            ws = [w for w, s in zip(words, spans) if s and s[0] >= a and s[0] < b]
            if not ws:
                break
            out.append([c.strip(), ws[0]['t0'], ws[-1]['t1']])
        else:
            return out
    tot = sum(weight(c) for c in chunks); acc = 0; out = []
    for c in chunks:
        a = s0 + (s1 - s0) * acc / tot; acc += weight(c)
        out.append([c.strip(), a, s0 + (s1 - s0) * acc / tot])
    return out


t = 0.0
scenes, voice, subs, beats = {}, [], [], {}
for i, ln in enumerate(LINES):
    k = ln['key']
    if ln.get('silent'):   # EP.05: silent scene (end tag), music only
        scenes[k] = [round(t, 3), round(t + ln['silent'], 3)]; beats[k] = [round(t, 3)]; t += ln['silent']
        continue
    path = find_audio(i, k)
    dur, s0, s1 = probe(path)
    wpath = os.path.splitext(path)[0] + '.words.json'
    words = load_json(wpath) if os.path.exists(wpath) else None
    speech0 = t + LEAD.get(k, DLEAD)                  # first word lands here
    start = speech0 - s0                              # file placement
    end = speech0 + (s1 - s0) + TAIL.get(k, DTAIL)
    bk = [round(start + a, 3) for c, a, b in chunk_times(ln['text'].replace('^', '|'), words, s0, s1)]
    if k in MINAFTER: end = max(end, bk[MINAFTER[k][0]] + MINAFTER[k][1])
    scenes[k] = [round(t, 3), round(end, 3)]
    voice.append({'key': k, 'file': os.path.basename(path), 'start': round(start, 3), 'dur': round(dur, 3),
                  'speech': [round(speech0, 3), round(speech0 + s1 - s0, 3)]})
    beats[k] = [round(start + a, 3) for c, a, b in chunk_times(ln['text'].replace('^', '|'), words, s0, s1)]   # every '|' or '^' = a beat
    for c, a, b in chunk_times(ln['text'].replace('^', ''), words, s0, s1):                                 # only '|' cuts captions
        subs.append([c, round(start + a, 3), round(start + b, 3), k])
    t = end
dur = round(round(t * FPS) / FPS, 3)
for i, s in enumerate(subs):                         # hold each caption until the next one
    nxt = subs[i + 1][1] if i + 1 < len(subs) else dur
    s[1] = round(s[1] - 0.05, 3)
    s[2] = round(min(nxt - 0.12, s[2] + 0.5), 3)
out = {'duration': dur, 'scenes': scenes, 'voice': voice, 'subs': subs, 'beats': beats}


def tl_version(doc):
    """sha256(Python 紧凑排序 JSON 的 duration/scenes/voice/subs/beats) 前 16 位（卡 §9）。"""
    sub = {field: doc[field] for field in ('duration', 'scenes', 'voice', 'subs', 'beats')}
    text = json.dumps(sub, sort_keys=True, separators=(',', ':'), ensure_ascii=False)
    return hashlib.sha256(text.encode('utf-8')).hexdigest()[:16]


# ABCUT（timing.json 模型写）→ cuts：tc = min(下压拍 − 0.15, max(段首 + 1.5, 名字拍 + 0.8))，aHold = tc − 段首
cuts = {}
abc = TIMING.get('ABCUT') if isinstance(TIMING, dict) else None
if isinstance(abc, dict):
    for key, spec in abc.items():
        key = str(key)
        if not isinstance(spec, dict) or key not in scenes or key not in beats:
            print(f'WARN: timing.ABCUT.{key} 不在 lines/scenes 里，跳过', file=sys.stderr)
            continue
        name_i = beat_index(spec.get('nameBeat'))
        down_i = beat_index(spec.get('downBeat'))
        bs = beats[key]
        if name_i is None or down_i is None or name_i >= len(bs) or down_i >= len(bs):
            print(f'WARN: timing.ABCUT.{key} 的拍号越界（nameBeat={spec.get("nameBeat")} downBeat={spec.get("downBeat")}，'
                  f'{key} 只有 {len(bs)} 拍），跳过', file=sys.stderr)
            continue
        s0 = scenes[key][0]
        tc = min(bs[down_i] - 0.15, max(s0 + 1.5, bs[name_i] + 0.8))
        cuts[key] = {'tc': round(float(tc), 3), 'aHold': round(float(tc) - s0, 3),
                     'nameBeat': spec.get('nameBeat'), 'downBeat': spec.get('downBeat')}

out['frames'] = int(round(dur * FPS))
if cuts:
    out['cuts'] = cuts
out['timelineVersion'] = tl_version(out)
if isinstance(VOICE_REPORT, dict) and VOICE_REPORT.get('version'):
    out['voiceVersion'] = VOICE_REPORT['version']

os.makedirs(OUT, exist_ok=True)
with open(os.path.join(OUT, f'tl-{lang}.json'), 'w', encoding='utf-8') as fh:
    json.dump(out, fh, ensure_ascii=False, indent=1)
    fh.write('\n')
print(lang, 'duration', dur, 'frames', out['frames'], 'timelineVersion', out['timelineVersion'])
for k, v in scenes.items():
    print('  ', k, v, beats[k], cuts.get(k, ''))
