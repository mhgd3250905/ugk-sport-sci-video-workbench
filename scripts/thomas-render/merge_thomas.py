"""thomas 合成：从 bodyL/bodyD 两遍不透明画面算直通 alpha（照 prep_assets.py::thomas 的公式，不调用旧脚本）。

- alpha = clip(1 - (L-D).sum / (bgL-bgD).sum, 0, 1)
- rgb   = (D - (1-alpha)*bgD) / max(alpha, 1e-3)
- hands = 同 prep_assets.py::hands()（皮肤阈值 + 底部 5% + x 间隙 4% + y 偏移 1.2%）
- box   = 所有帧 alpha>20 外框并集 / 640
- 输出：workbench/TEMPLATE/src/assets/pose/thomas-flare-arm8legs/NNN.webp + pose.json 条目
"""
import json
from pathlib import Path

import numpy as np
from PIL import Image

STAGE = Path(r'E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\_scratch\thomas-render')
ASSETS = Path(r'E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\workbench\TEMPLATE\src\assets')
THOMAS = 'thomas-flare-arm8legs'
SIZE = 640


def hands(rgba: np.ndarray) -> list[list[float]]:
    rgb = rgba[..., :3].astype(int)
    r, g, b = (rgb[..., i] for i in range(3))
    m = ((r > 180) & (g > 140) & (b > 110) & (r - b > 30) & (r - b < 100) & (g - b > 8) & (g - b < 45)
         & (r - g > 15) & (r - g < 60) & (rgba[..., 3] > 200))
    ys, xs = np.nonzero(m)
    if len(ys) < 20:
        return []
    ymax = ys.max()
    sel = ys > ymax - SIZE * 0.05
    px, py = xs[sel], ys[sel]
    order = np.argsort(px)
    px, py = px[order], py[order]
    gaps = np.diff(px)
    groups = [(px, py)]
    if len(gaps) and gaps.max() > SIZE * 0.04:
        i = gaps.argmax() + 1
        groups = [(px[:i], py[:i]), (px[i:], py[i:])]
    out = []
    for gx, gy in groups:
        if len(gx) < 6:
            continue
        out.append([round(float(gx.mean()) / SIZE, 4), round(float(gy.min() - SIZE * 0.012) / SIZE, 4)])
    return out


def main() -> int:
    meta = json.loads((STAGE / 'meta.json').read_text(encoding='utf-8'))
    bl = np.array([int(meta['bgL'][i:i + 2], 16) for i in (1, 3, 5)], float)
    bd = np.array([int(meta['bgD'][i:i + 2], 16) for i in (1, 3, 5)], float)
    d = ASSETS / 'pose' / THOMAS
    d.mkdir(parents=True, exist_ok=True)
    pts: list[list[list[float]]] = []
    x0 = y0 = 10 ** 9
    x1 = y1 = -1
    for i in range(meta['frames']):
        L = np.asarray(Image.open(STAGE / 'frames' / f'bodyL-{i:03d}.png').convert('RGB'), float)
        D = np.asarray(Image.open(STAGE / 'frames' / f'bodyD-{i:03d}.png').convert('RGB'), float)
        al = np.clip(1 - ((L - D).sum(2) / (bl - bd).sum()), 0, 1)
        rgb = np.where(al[..., None] > 1e-3, (D - (1 - al[..., None]) * bd) / np.maximum(al[..., None], 1e-3), 0)
        rgba = np.dstack([np.clip(rgb, 0, 255), al * 255]).astype(np.uint8)
        if rgba.shape[0] != SIZE:
            rgba = np.asarray(Image.fromarray(rgba, 'RGBA').resize((SIZE, SIZE), Image.LANCZOS))
        Image.fromarray(rgba, 'RGBA').save(d / f'{i:03d}.webp', quality=88, method=4)
        pts.append(hands(rgba))
        ys, xs = np.nonzero(rgba[..., 3] > 20)
        if len(xs):
            x0, x1 = min(x0, xs.min()), max(x1, xs.max())
            y0, y1 = min(y0, ys.min()), max(y1, ys.max())
    box = [round(x0 / SIZE, 4), round(y0 / SIZE, 4), round((x1 + 1) / SIZE, 4), round((y1 + 1) / SIZE, 4)]
    pose_file = ASSETS / 'pose.json'
    pose = json.loads(pose_file.read_text(encoding='utf-8'))
    pose['actions'][THOMAS] = {
        'name': '托马斯全旋',
        'frames': meta['frames'],
        'fps': 30,
        'step': 1,
        'box': box,
        'hands': pts,
        'revision': 'V5 thomas (3D-Pose-Hub tools/v5/runtime origin/main, flare-arm8legs-v3r3, coach-v3r3-wristfix, hair spiky, fx on；bodyL/bodyD 直通 alpha)',
        'url': None,
    }
    pose_file.write_text(json.dumps(pose, ensure_ascii=False, indent=1), encoding='utf-8')
    print('frames:', meta['frames'], 'hands:', sum(1 for p in pts if p), 'box:', box)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
