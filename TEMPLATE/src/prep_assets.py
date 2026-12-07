"""Prepare assets/ for EP.05 wrist (copied from EP.04 wgs) (run via /workspace/bin/heavy).
- Pose-Hub rgb-alpha clips (720x1440: top colour, bottom alpha) in ../media (sha256 checked)
  -> RGBA WebP frames (every STEP-th frame, SIZE px) in assets/pose/<id>/NNN.webp + assets/pose.json (+ keypoints -> assets/kp-<id>.json)
- bboy frame sequences already matted (RGBA WebP 640, from the wrist b-boy promo, Pose-Hub pack r2-v39 + V5 thomas): copied as-is.
- Wrist Trainer app hand animations (flexion / extension, RGBA WebP 960x720, from the same promo, = ugk-wrist origin/main C2 renders) -> assets/app/.
- Brand: Wrist Trainer icon (ugk-wrist origin/main AppIcon-1024 = promo new-brand C2, md5 f93fedb2…) + official zh store badges.
Render-machine slot clips (SLOTS below) are optional: a missing file is skipped and index.html shows a dark 「待渲染：<file>」 box (v2: no drawn placeholders).
Usage: python3 prep_assets.py
"""
import glob, hashlib, json, os, shutil, subprocess
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(HERE, 'assets')
MEDIA = os.environ.get('MEDIA', os.path.join(HERE, '..', '..', 'media'))
PROMO = os.environ.get('PROMO', os.path.join(MEDIA, 'promo-bboy'))   # WORKBENCH: bboy promo frames (sandbox: /workspace/work/wrist-promo/repo/promo/2026-11-30-shorts/bboy/assets, a89c601)
# id: (file under MEDIA, keep every STEP-th source frame, revision note)
CLIPS = {
    'af-q34': ('ep05/vid-d-airflare-loop-q34.mp4', 1, '3D-Pose-Hub qa/vid-library-r1 6f55b985 deliver/r8b-airflare-loop-r9f (render commit fd7740d) vid-d-airflare-loop-q34 = Air Flare loop'),
}
SHA = {'af-q34': 'b3d872b8ba47f0491a5dfd2b92a22917cbc794a2a5fc14a8fabee5ad5037a729'}
# EP.05 v2 render-machine slots: 3D-Pose-Hub codex/vid-ep05-wrist deliver/ep05-wrist/<id>.rgb-alpha.mp4 (+ index.json, + optional <id>.keypoints.json)
# copied to MEDIA/ep05-wrist/. Slot id = file name minus .rgb-alpha.mp4. Every listed file that exists is prepped; any OTHER *.rgb-alpha.mp4 in that
# folder is prepped too (so a renamed/extra delivery shows up in pose.json). Missing files are skipped and index.html draws 「待渲染：<file>」.
SLOTS = [f'{n}-{v}' for n in ['t-supported-db-pronation', 't-supported-db-supination', 't-supported-db-wrist-lever'] for v in 'AB'] + \
        ['props-stool', 'props-table', 'props-dumbbell', 'props-broom', 'setup-A', 'broom-pronation-A', 'broom-pronation-B', 'broom-slide-A',
         'hook-handstand', 'hook-freeze', 'hook-flare']
SLOTSTEP = int(os.environ.get('SLOTSTEP', '2'))   # keep every 2nd frame (15 fps), as v1; index.html indexes by 30 fps source frame / step
EXDIR = os.path.join(MEDIA, 'ep05-wrist')
EXIDX = {}
if os.path.exists(os.path.join(EXDIR, 'index.json')):
    j = json.load(open(os.path.join(EXDIR, 'index.json')))
    for c in (j.get('clips') or j.get('files') or (j if isinstance(j, list) else [])):
        if isinstance(c, dict) and (c.get('file') or c.get('name')): EXIDX[os.path.basename(c.get('file') or c.get('name'))] = c.get('sha256')
found = set(os.path.basename(f)[:-len('.rgb-alpha.mp4')] for f in glob.glob(os.path.join(EXDIR, '*.rgb-alpha.mp4')))
for cid in SLOTS + sorted(found - set(SLOTS)):
    fn = f'{cid}.rgb-alpha.mp4'
    if cid in found:
        CLIPS[cid] = (f'ep05-wrist/{fn}', SLOTSTEP, f'3D-Pose-Hub codex/vid-ep05-wrist deliver/ep05-wrist/{fn}')
        if EXIDX.get(fn): SHA[cid] = EXIDX[fn]
        if cid not in SLOTS: print('note: extra clip not wired in episode.json:', cid)
    else:
        print('missing (index.html shows 待渲染):', fn)
SEQ = {   # id: (promo dir, fps, revision)
    'handstand': ('pose/t-wall-handstand-hold', 10, 'Pose-Hub t-wall-handstand-hold r2-v20 (promo frames 60.., step 3)'),
    'sidehold': ('pose/t-flare-side-hold', 10, 'Pose-Hub t-flare-side-hold r2-v18 (promo frames 60.., step 3)'),
    'frog': ('pose/t-frog-stand', 10, 'Pose-Hub t-frog-stand r2-v24 (promo frames 90.., step 3)'),
    'thomas': ('pose/thomas-flare-arm8legs', 30, 'V5 thomas loop (3D-Pose-Hub tools/v5/runtime, flare-arm8legs-v3r3), 81 f = one turn'),
}
PROMO_HANDS = json.load(open(os.path.join(PROMO, 'pose.json')))['actions']
HMAP = {'handstand': 't-wall-handstand-hold', 'sidehold': 't-flare-side-hold', 'frog': 't-frog-stand', 'thomas': 'thomas-flare-arm8legs'}
SIZE = 640
meta = {'actions': {}}
import tempfile; tmp = os.path.join(tempfile.gettempdir(), 'epNN-prep'); os.makedirs(A, exist_ok=True)
shutil.rmtree(os.path.join(A, 'pose'), ignore_errors=True)
for f in glob.glob(os.path.join(A, 'kp-*.json')): os.remove(f)
for cid, (fn, step, rev) in CLIPS.items():
    src = os.path.join(MEDIA, fn)
    if cid in SHA:
        h = hashlib.sha256(open(src, 'rb').read()).hexdigest()
        assert h == SHA[cid], f'{cid}: sha256 {h} != {SHA[cid]}'
    d = os.path.join(A, 'pose', cid); os.makedirs(d)
    shutil.rmtree(tmp, ignore_errors=True); os.makedirs(tmp)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', src, '-vf',
                    f"select='not(mod(n\\,{step}))',scale={SIZE}:{SIZE * 2}:flags=lanczos", '-vsync', '0', os.path.join(tmp, '%03d.png')], check=True)
    fs = sorted(glob.glob(os.path.join(tmp, '*.png')))
    box = None
    for i, f in enumerate(fs):
        im = np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
        rgb, al = im[:SIZE], im[SIZE:, :, 0:1] / 255
        rgb = np.where(al > 0.02, np.clip(rgb / np.maximum(al, 0.02), 0, 255), 0)   # un-premultiply soft matte edges
        a8 = (al[..., 0] * 255).round().astype(np.uint8)
        ys, xs = np.nonzero(a8 > 20)
        b = [xs.min(), ys.min(), xs.max(), ys.max()]
        box = b if box is None else [min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3])]
        Image.fromarray(np.dstack([rgb.astype(np.uint8), a8]), 'RGBA').save(os.path.join(d, f'{i:03d}.webp'), quality=88, method=4)
    meta['actions'][cid] = {'frames': len(fs), 'fps': 30 / step, 'step': step, 'box': [round(v / SIZE, 4) for v in box], 'revision': rev}
    print(cid, len(fs), meta['actions'][cid]['box'])
    kpf = src.replace('.rgb-alpha.mp4', '.mp4')[:-4] + '.keypoints.json'
    if os.path.exists(kpf):   # keypoints (px of the 720 RGB half) -> [source frame][joint] = [x/720, y/720]
        kp = json.load(open(kpf)); J = kp['joints']
        json.dump({'joints': J, 'frames': [[[round(f['kp'][j][0] / 720, 4), round(f['kp'][j][1] / 720, 4)] for j in J] for f in kp['frames']]},
                  open(os.path.join(A, f'kp-{cid}.json'), 'w'), separators=(',', ':'))
shutil.rmtree(tmp, ignore_errors=True)
for cid, (sub, fps, rev) in SEQ.items():
    d = os.path.join(A, 'pose', cid); shutil.copytree(os.path.join(PROMO, sub), d)
    fs = sorted(glob.glob(os.path.join(d, '*.webp'))); box = None
    for f in fs:
        b = Image.open(f).split()[3].point(lambda v: 255 if v > 20 else 0).getbbox()
        box = b if box is None else [min(box[0], b[0]), min(box[1], b[1]), max(box[2], b[2]), max(box[3], b[3])]
    meta['actions'][cid] = {'frames': len(fs), 'fps': fps, 'step': 1, 'box': [round(v / SIZE, 4) for v in box], 'revision': rev, 'hands': PROMO_HANDS[HMAP[cid]]['hands']}
    print(cid, len(fs), meta['actions'][cid]['box'])
json.dump(meta, open(os.path.join(A, 'pose.json'), 'w'), indent=1)
# Wrist Trainer app hand animation (flexion = 往下勾, extension = 往上翘), every 2nd frame
shutil.rmtree(os.path.join(A, 'app'), ignore_errors=True); app = {}
for k in ['flex', 'ext']:
    fs = sorted(glob.glob(os.path.join(PROMO, k, '*.webp')))[::2]; os.makedirs(os.path.join(A, 'app', k))
    for i, f in enumerate(fs): shutil.copy(f, os.path.join(A, 'app', k, f'{i:03d}.webp'))
    app[k] = {'frames': len(fs), 'fps': 15, 'size': list(Image.open(fs[0]).size)}
json.dump(app, open(os.path.join(A, 'app.json'), 'w'))
ic = Image.open(os.path.join(HERE, 'brand', 'icon-1024.png')).convert('RGB').resize((512, 512), Image.LANCZOS)
ic.save(os.path.join(A, 'icon.png'))
for b in ['app-store-zh-cn.svg', 'google-play-zh-cn.svg']:
    shutil.copy(os.path.join(HERE, 'brand', b), os.path.join(A, b))
print('ok', sorted(meta['actions']))
