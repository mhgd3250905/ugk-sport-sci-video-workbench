"""Tighten the pauses inside each narration line without touching the voice itself (same voice, rate, pitch).
edge-tts leaves 0.4-0.7 s gaps at every comma; v2's copy is long, so internal silences longer than CAP are cut down
to CAP (the middle of the gap is removed, with 15 ms fades at the cut). Word timings are shifted to match.
Raw TTS stays in voice/<lang>-raw/ (NN-key.mp3 + words.json); tightened NN-key.wav + words.json go to voice/<lang>/.
Usage: python3 tighten.py <lang> [cap_seconds=0.26]      (run via /workspace/bin/heavy; ffmpeg + numpy)
"""
import glob, json, os, re, shutil, subprocess, sys, wave
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__))
lang = sys.argv[1]; CAP = float(sys.argv[2]) if len(sys.argv) > 2 else 0.26
SR = 24000; FADE = int(0.015 * SR)
src, dst = os.path.join(HERE, 'voice', lang + '-raw'), os.path.join(HERE, 'voice', lang)
if not os.path.isdir(src) or glob.glob(os.path.join(dst, '*.mp3')):   # fresh voice.py output in voice/<lang> -> becomes the raw set
    shutil.rmtree(src, ignore_errors=True); shutil.copytree(dst, src)
for f in glob.glob(os.path.join(dst, '*')): os.remove(f)
for mp3 in sorted(glob.glob(os.path.join(src, '*.mp3'))):
    base = os.path.splitext(os.path.basename(mp3))[0]
    x = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', mp3, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-']), '<i2').astype(np.float32)
    dur = len(x) / SR
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', mp3, '-af', 'silencedetect=noise=-38dB:d=0.1', '-f', 'null', '-'], capture_output=True, text=True).stderr
    st = [float(v) for v in re.findall(r'silence_start: (-?[\d.]+)', err)]; en = [float(v) for v in re.findall(r'silence_end: ([\d.]+)', err)]
    cuts = []   # (start, end) of removed audio, internal gaps only
    for a, b in zip(st, en):
        if a <= 0.02 or b >= dur - 0.05 or b - a <= CAP: continue
        m = (a + b) / 2; cuts.append((m - (b - a - CAP) / 2, m + (b - a - CAP) / 2))
    keep, pos = [], 0
    for a, b in cuts:
        seg = x[pos:int(a * SR)].copy(); seg[-FADE:] *= np.linspace(1, 0, FADE)
        if keep: seg[:FADE] *= np.linspace(0, 1, FADE)
        keep.append(seg); pos = int(b * SR)
    seg = x[pos:].copy()
    if keep: seg[:FADE] *= np.linspace(0, 1, FADE)
    keep.append(seg); y = np.concatenate(keep)
    with wave.open(os.path.join(dst, base + '.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(np.clip(y, -32768, 32767).astype('<i2').tobytes())
    shift = lambda t: t - sum(min(b, t) - a for a, b in cuts if t > a)
    wj = os.path.join(src, base + '.words.json')
    if os.path.exists(wj):
        json.dump([dict(w, t0=round(shift(w['t0']), 4), t1=round(shift(w['t1']), 4)) for w in json.load(open(wj))], open(os.path.join(dst, base + '.words.json'), 'w'), ensure_ascii=False)
    print(base, f'{dur:.2f} -> {len(y) / SR:.2f} s ({len(cuts)} gaps cut)')
