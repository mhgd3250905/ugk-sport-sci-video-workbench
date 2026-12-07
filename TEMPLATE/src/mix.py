"""Lay the narration on the score with ducking, then loudness-normalise (-14 LUFS, true peak -1.5 dBTP).
Usage: python3 mix.py <lang> <voice_dir> <music.wav> <out.wav>  (voice files of any format ffmpeg reads)     (needs ffmpeg; run via /workspace/bin/heavy)"""
import json, os, subprocess, sys, wave
import numpy as np

lang, vdir, music_wav, out = sys.argv[1:5]
here = os.path.dirname(os.path.abspath(__file__))
tl = json.load(open(os.path.join(here, 'assets', f'tl-{lang}.json')))
SR = 48000
N = int(round(tl['duration'] * SR))


def read_wav(p):
    with wave.open(p) as w:
        x = np.frombuffer(w.readframes(w.getnframes()), '<i2').astype(float) / 32768
        return x.reshape(-1, w.getnchannels())


def decode(mp3):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', mp3, '-ac', '1', '-ar', str(SR), '-f', 's16le', '-'])
    return np.frombuffer(raw, '<i2').astype(float) / 32768


music = read_wav(music_wav)[:N]
music = np.pad(music, ((0, N - len(music)), (0, 0)))
voice = np.zeros(N)
for v in tl['voice']:
    x = decode(os.path.join(vdir, lang, v['file']))
    i0 = int(v['start'] * SR)
    if i0 < 0: x = x[-i0:]; i0 = 0
    n = min(len(x), N - i0)
    voice[i0:i0 + n] += x[:n]
# levels: voice speech RMS -> -18 dBFS, music RMS -> -19 dBFS (promo: score sits forward) before ducking
act = np.abs(voice) > 1e-3
voice *= 10 ** (-18 / 20) / np.sqrt((voice[act] ** 2).mean())
music *= 10 ** (-19 / 20) / np.sqrt((music ** 2).mean())
# ducking envelope: -9 dB while a line is spoken (0.25 s attack before, 0.5 s release after)
g = np.ones(N)
for v in tl['voice']:
    a, b = v['speech']
    t = np.arange(N) / SR
    k = np.clip(np.minimum((t - (a - 0.25)) / 0.25, ((b + 0.5) - t) / 0.5), 0, 1)
    g = np.minimum(g, 1 - k * (1 - 10 ** (-9 / 20)))
mix = music * g[:, None] + voice[:, None]
tmp = out + '.pre.wav'
pcm = (np.clip(mix / max(1.0, np.abs(mix).max() / 0.89), -1, 1) * 32767).astype('<i2')
with wave.open(tmp, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())
# brick-wall the few speech peaks first so the linear loudnorm gain cannot push true peak past -1.5 dBTP
lim = out + '.lim.wav'
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', 'alimiter=limit=0.52:attack=4:release=60:level=false:asc=1', '-c:a', 'pcm_s16le', lim], check=True)
os.replace(lim, tmp)
# two-pass loudnorm (linear) to -14 LUFS / -2.2 dBTP (headroom so the AAC encode stays under -1.5)
r = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', tmp, '-af', 'loudnorm=I=-14:TP=-2.2:LRA=11:print_format=json', '-f', 'null', '-'],
                   capture_output=True, text=True).stderr
m = json.loads(r[r.rindex('{'):r.rindex('}') + 1])
af = (f"loudnorm=I=-14:TP=-2.2:LRA=11:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true,aresample={SR}")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', tmp, '-af', af, '-ar', str(SR), '-c:a', 'pcm_s16le', out], check=True)
os.remove(tmp)
print('mixed', out, 'measured', m['input_i'], m['input_tp'])
