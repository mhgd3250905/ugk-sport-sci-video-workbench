"""Replaceable footage slots -> assets/slots/<name>/NNN.webp + assets/slots.json (read by index.html).
Drop source files in slots-src/ and run:  /workspace/bin/heavy -- /workspace/work/tts-venv/bin/python slots.py
Accepted per slot name (see README "Slots"):
  slots-src/<name>.mp4          720x1440, 30 fps: top 720x720 = colour, bottom 720x720 = alpha (white = opaque), Pose-Hub style
  slots-src/<name>/*.png        RGBA PNG sequence, square (720x720 or larger), 30 fps, sorted by filename
  slots-src/<name>.json         optional: {"loop": true|false, "anchors": {...}} (normalised 0..1 frame coords, of the OUTPUT frame), merged in
                                v3 preprocessing keys (source untouched): "range": [a, b] = keep source frames a..b (30 fps, inclusive);
                                "out": N = resample that range to N frames at 30 fps (speed-up / slow-down, nearest frame);
                                "zoom": z = centre crop 1/z of the square, scaled back up (match another clip's framing)
A slot with no source keeps its placeholder drawing. Frames are kept every STEP-th (15 fps) at SIZE px.
"""
import glob, json, os, shutil, subprocess
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); SRC = os.path.join(HERE, 'slots-src'); OUT = os.path.join(HERE, 'assets', 'slots')
NAMES = ["thomas-tuck"]   # EP.02 uses only the tuck slot (hook)
SIZE, STEP = 640, 2
LOOP = {'sit-work': True, 'sit-phone': True, 'sit-game': True, 'sit-stand': False, 'thomas-tuck': False}
meta = {}
shutil.rmtree(OUT, ignore_errors=True)
for n in NAMES:
    mp4, seq = os.path.join(SRC, n + '.mp4'), sorted(glob.glob(os.path.join(SRC, n, '*.png')))
    frames = []
    j = os.path.join(SRC, n + '.json'); cfg = json.load(open(j)) if os.path.exists(j) else {}
    def pick(k):   # source indices -> kept indices (range / out / STEP)
        a, b = cfg.get('range', [0, k - 1]); b = min(b, k - 1); N = cfg.get('out', b - a + 1)
        idx = [a + round(i * (b - a) / max(1, N - 1)) for i in range(N)]
        return idx[::STEP] if idx[-1] in idx[::STEP] or cfg.get('loop', LOOP[n]) else idx[::STEP] + [idx[-1]]   # one-shot: always keep the held last frame
    def zoom(im):
        z = cfg.get('zoom', 1)
        if z == 1: return im
        w = im.size[0]; c = w / z; o = (w - c) / 2
        return im.resize((w, w), Image.LANCZOS, box=(o, o, o + c, o + c))
    if os.path.exists(mp4):
        import tempfile; tmp = os.path.join(tempfile.gettempdir(), 'epNN-slot'); shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', mp4, '-vsync', '0', os.path.join(tmp, '%04d.png')], check=True)
        src = sorted(glob.glob(tmp + '/*.png'))
        for k in pick(len(src)):
            im = Image.open(src[k]).convert('RGB').resize((SIZE, SIZE * 2), Image.LANCZOS)
            im = np.asarray(im).astype(np.float32)
            rgb, al = im[:SIZE], im[SIZE:, :, 0:1] / 255
            rgb = np.where(al > 0.02, np.clip(rgb / np.maximum(al, 0.02), 0, 255), 0)   # un-premultiply (same as prep_assets.py)
            frames.append(zoom(Image.fromarray(np.dstack([rgb.astype(np.uint8), (al[..., 0] * 255).round().astype(np.uint8)]), 'RGBA')))
        shutil.rmtree(tmp, ignore_errors=True)
    elif seq:
        frames = [zoom(Image.open(seq[k]).convert('RGBA').resize((SIZE, SIZE), Image.LANCZOS)) for k in pick(len(seq))]
    if not frames:
        print(n, '- no source, placeholder stays'); continue
    d = os.path.join(OUT, n); os.makedirs(d)
    for i, im in enumerate(frames): im.save(os.path.join(d, f'{i:03d}.webp'), quality=88, method=4)
    m = {'frames': len(frames), 'fps': 30 / STEP, 'loop': LOOP[n]}
    m.update({k: v for k, v in cfg.items() if k in ('loop', 'anchors', 'track')})
    meta[n] = m; print(n, m)
json.dump(meta, open(os.path.join(HERE, 'assets', 'slots.json'), 'w'), indent=1)
