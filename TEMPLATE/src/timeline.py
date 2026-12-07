"""Build assets/tl-<lang>.json from whatever narration files are in voice/<lang>/ (no code change needed to swap voices).

For each line in lines/<lang>.json (key, text with '|' marking caption chunks; v3: '^' marks a picture beat without a caption cut) it takes the audio file
voice/<lang>/NN-<key>.<wav|mp3|m4a|aac|flac|ogg> (NN = line index), measures its length and its speech span
(ffmpeg silencedetect, so leading/trailing silence in a recording is ignored), and lays the lines end to end:
every scene = lead + speech + tail. Caption chunk times come from NN-<key>.words.json when it exists
(edge-tts word boundaries) and otherwise are spread over the speech span by character count.
Usage: python3 timeline.py <lang>
"""
import glob, json, os, re, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
lang = sys.argv[1]
LINES = json.load(open(os.path.join(HERE, 'lines', f'{lang}.json')))
VDIR = os.path.join(HERE, 'voice', lang)
AUDIO = ('.wav', '.mp3', '.m4a', '.aac', '.flac', '.ogg')
FPS = 30
LEAD = {'hook': 0.4, 'ex1': 0.35, 'ex2': 0.3, 'ex3': 0.3}   # EP.05
TAIL = {'load': 0.2, 'setup': 0.25, 'outro': 0.35}
# EP.05: picture needs time after a beat (the wrist exercise has to finish its way back up on screen): scene end >= beat[i] + sec
MINAFTER = {'ex1': (3, 2.25), 'ex2': (3, 2.25), 'ex3': (3, 2.25), 'dose': (0, 4.75)}   # v2.2: ex3 has 4 beats like ex1/ex2 (重的一头朝前 removed)
DLEAD, DTAIL = 0.08, 0.15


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
    words = json.load(open(wpath)) if os.path.exists(wpath) else None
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
json.dump(out, open(os.path.join(HERE, 'assets', f'tl-{lang}.json'), 'w'), ensure_ascii=False, indent=1)
print(lang, 'duration', dur)
for k, v in scenes.items():
    print('  ', k, v, beats[k])
