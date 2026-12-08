"""Original breakbeat score (from the wrist b-boy promo; section drop before STEP 1, riser into the app tag), synthesised from scratch with numpy (no samples).
98 BPM break (kick / snare / ghost notes / hats), minor-pentatonic bass, stabs, vinyl-scratch sweeps,
impact booms on every cut and risers into the app section and the end card. All hit times come from
assets/tl-<lang>.json, so the score follows whatever narration the timeline was built from.
Usage: python3 music.py assets/tl-zh.json out.wav
"""
import json, sys, wave
import numpy as np

SR = 48000
tl = json.load(open(sys.argv[1])); out = sys.argv[2]
DUR = float(tl['duration']); N = int(SR * DUR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(11)
BPM = 98; STEP = 60 / BPM / 4
S, B = tl['scenes'], tl['beats']


def add(sig, t0, pan=0.0, gain=1.0):
    i0 = int(round(t0 * SR))
    if i0 >= N or i0 + len(sig) <= 0:
        return
    if i0 < 0:
        sig = sig[-i0:]; i0 = 0
    n = min(len(sig), N - i0)
    L[i0:i0 + n] += sig[:n] * gain * np.cos((pan + 1) * np.pi / 4)
    R[i0:i0 + n] += sig[:n] * gain * np.sin((pan + 1) * np.pi / 4)


def fft_filter(x, lo=None, hi=None):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); g = np.ones_like(f)
    if lo: g *= 1 / np.sqrt(1 + (lo / np.maximum(f, 1)) ** 4)
    if hi: g *= 1 / np.sqrt(1 + (f / hi) ** 4)
    return np.fft.irfft(X * g, len(x))


def env(n, a, d):
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / d)


def kick(gain=1.0):
    n = int(.42 * SR); t = np.arange(n) / SR
    f = 46 + 120 * np.exp(-t / .03)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.tanh(2.2 * np.sin(ph)) * np.exp(-t / .2)
    s += .5 * fft_filter(rng.standard_normal(n), lo=1500) * np.exp(-t / .006)
    return s * gain


def snare(gain=1.0):
    n = int(.3 * SR); t = np.arange(n) / SR
    body = np.sin(2 * np.pi * 190 * t) * np.exp(-t / .05)
    nz = fft_filter(rng.standard_normal(n), lo=900, hi=9000) * np.exp(-t / .09)
    return np.tanh(1.6 * (.6 * body + .9 * nz)) * gain


def hat(open_=False, gain=1.0):
    n = int((.32 if open_ else .06) * SR); t = np.arange(n) / SR
    s = fft_filter(rng.standard_normal(n), lo=7000) * np.exp(-t / (.12 if open_ else .018))
    return s * gain


def bass(f, dur, gain=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    saw = 2 * ((f * t) % 1) - 1
    s = .55 * np.sin(2 * np.pi * f * t) + .45 * fft_filter(saw, hi=420)
    e = np.minimum(1, t / .005) * np.clip((dur - t) / .03, 0, 1) * np.exp(-t / .5)
    return np.tanh(1.8 * s * e) * gain


def stab(freqs, gain=1.0):
    n = int(.5 * SR); t = np.arange(n) / SR
    s = sum(2 * ((f * 1.003 * t) % 1) - 1 + 2 * ((f * .997 * t) % 1) - 1 for f in freqs)
    s = fft_filter(s, lo=200, hi=2600) * env(n, .004, .12)
    return s * gain / len(freqs)


def boom(gain=1.0):
    n = int(1.6 * SR); t = np.arange(n) / SR
    f = 34 + 90 * np.exp(-t / .08)
    s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / .6)
    s += .7 * fft_filter(rng.standard_normal(n), hi=3000) * np.exp(-t / .12)
    s += .25 * fft_filter(rng.standard_normal(n), lo=3000) * np.exp(-t / .03)
    return np.tanh(1.5 * s) * gain


def scratch(dur=.32, up=True, gain=1.0):
    # vinyl scratch: a pitched saw+noise whose playback rate swings forward then back
    n = int(dur * SR); t = np.arange(n) / SR
    rate = np.sin(np.pi * t / dur) ** .7 * (1 if up else -1)
    f = 300 + 900 * np.abs(rate)
    ph = np.cumsum(f) / SR
    s = (2 * (ph % 1) - 1) * .5 + .6 * fft_filter(rng.standard_normal(n), lo=600, hi=5000)
    s *= np.sin(np.pi * t / dur) * (1 + .5 * np.sign(np.sin(2 * np.pi * 22 * t)))
    return fft_filter(s, lo=250, hi=6000) * gain


def riser(dur, gain=1.0):
    n = int(dur * SR); t = np.arange(n) / SR
    nz = rng.standard_normal(n)
    # crossfade three band-passed copies, low -> high, plus a rising tone
    a = fft_filter(nz, lo=300, hi=1200); b = fft_filter(nz, lo=1200, hi=4000); c = fft_filter(nz, lo=4000, hi=12000)
    k = t / dur
    s = a * np.clip(1 - 2 * k, 0, 1) + b * (1 - np.abs(2 * k - 1)) + c * np.clip(2 * k - 1, 0, 1)
    s += .3 * np.sin(2 * np.pi * np.cumsum(200 + 1400 * k ** 2) / SR)
    return s * k ** 2 * gain


# ---------------- arrangement ----------------
groove0 = B['hook'][0]                      # the break drops in with the first spoken word
end_card = S['tag'][0]
groove1 = DUR - 1.2
KICK = {0: 1, 3: .5, 6: .9, 10: 1, 11: .55}       # 16-step bar (funky-drummer-ish)
SNARE = {4: 1, 12: 1, 7: .22, 9: .2, 15: .28}
E1 = 41.2; RIFF = [(0, E1, .42), (3, E1, .2), (6, E1 * 1.189, .3), (8, E1 * 1.335, .3), (10, E1 * 1.498, .2), (11, E1 * 1.335, .2), (14, E1 * .891, .3)]
step = 0
t = groove0
while t < groove1:
    s = step % 16; bar = step // 16
    sparse = S['ex1'][0] - .5 < t < S['ex1'][0] + .4        # EP.05: drop-out bar before the first exercise
    if not sparse:
        if s in KICK: add(kick(KICK[s]), t, 0, .9)
        if s in SNARE: add(snare(SNARE[s]), t, .05, .7)
        if s % 2 == 0: add(hat(s == 14, .9 if s % 4 == 2 else .55), t, .3, .28)
        for (st, f, d) in RIFF:
            if st == s: add(bass(f, d * 1.0), t, 0, .55)
    if s == 0 and bar % 4 == 3:                      # turnaround scratch every 4 bars
        add(scratch(.3, True), t + 12 * STEP, -.3, .25); add(scratch(.25, False), t + 14 * STEP, .3, .22)
    step += 1; t = groove0 + step * STEP

# cold open: impact + scratch before the break
add(boom(1), .04, 0, .9); add(scratch(.4, True), .1, -.2, .35)
add(boom(.7), .5, 0, .7); add(stab([164.8, 196, 246.9], 1), .5, 0, .35)
if groove0 - .7 > .3: add(riser(groove0 - .7), .7, 0, .18)   # only when the voice starts late enough for a build-up
# hits on every cut / slammed caption
for key, bs in B.items():
    for i, b in enumerate(bs):
        if key == 'hook' and i == 0:
            add(boom(1), b, 0, .8)
        elif i == 0:
            add(boom(.8), b, 0, .55); add(scratch(.22, i % 2 == 0), b - .02, .25, .15)
        else:
            add(stab([164.8, 196, 246.9] if i % 2 else [146.8, 185, 220], 1), b, -.1, .22)
# risers into the app section and the end card
add(riser(1.6), S['ex1'][0] - 1.6, 0, .25)   # EP.05: riser into the exercises
add(riser(1.4), end_card - 1.4, 0, .3)
add(boom(1.2), end_card, 0, 1); add(stab([82.4, 164.8, 196, 246.9], 1), end_card, 0, .4)
# final hit
add(boom(.9), groove1, 0, .7)

mix = np.stack([L, R], 1)
fade = np.clip((DUR - np.arange(N) / SR) / .8, 0, 1)
mix *= fade[:, None]
mix /= np.abs(mix).max() / .89
with wave.open(out, 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print('score', out, round(DUR, 2), 's')
