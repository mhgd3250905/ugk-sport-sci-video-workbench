"""thomas 渲染：照 ugk-wrist a89c601 的 prep_thomas.mjs 重写（不调用旧脚本）。

- 服务根：_scratch/thomas-render/root（tools/v5/runtime 从 3D-Pose-Hub origin/main 导出，node_modules/three 是 junction）
- 页面：tools/v5/runtime/thomas.html?hair=spiky&size=640&vx/vy/vw 按 1080 窗口换算
- 产出：out/bodyL-000.png … bodyD-080.png + meta.json（81 帧，STEP=2）
"""
import json
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

STAGE = Path(r'E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\_scratch\thomas-render')
ROOT = STAGE / 'root'
OUT = STAGE / 'frames'
SIZE = 640
N = 81
STEP = 2
WIN = {'x': 24, 'y': 60, 'w': 1160}
BGL = '#f3f2ef'
BGD = '#101013'


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main() -> int:
    OUT.mkdir(parents=True, exist_ok=True)
    handler = partial(Quiet, directory=str(ROOT))
    srv = ThreadingHTTPServer(('127.0.0.1', 0), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    k = SIZE / 1080
    query = (
        f'hair=spiky&size={SIZE}&vx={WIN["x"] * k:.2f}&vy={WIN["y"] * k:.2f}&vw={WIN["w"] * k:.2f}'
        f'&bgL={BGL.replace("#", "%23")}&bgD={BGD.replace("#", "%23")}'
    )
    url = f'http://127.0.0.1:{port}/tools/v5/runtime/thomas.html?{query}'
    print('url:', url, flush=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': SIZE, 'height': SIZE})
        page.on('pageerror', lambda e: print('PAGEERR', str(e)[:200], flush=True))
        page.goto(url)
        page.wait_for_function('() => window.__T && window.__T.ready', timeout=180000)
        info = page.evaluate('() => ({count: __T.count, fps: __T.fps, hair: __T.info.hair})')
        print('info:', json.dumps(info, ensure_ascii=False), flush=True)
        for i in range(N):
            frame = (i * STEP) % info['count']
            for pas in ('bodyL', 'bodyD'):
                data = page.evaluate('([f, pass]) => __T.frame(f, pass)', [frame, pas])
                (OUT / f'{pas}-{i:03d}.png').write_bytes(__import__('base64').b64decode(data.split(',', 1)[1]))
            if i % 10 == 0:
                print('frame', i, flush=True)
        (STAGE / 'meta.json').write_text(json.dumps({
            'source': '3D-Pose-Hub tools/v5/runtime/thomas.html (flare-arm8legs-v3r3, coach-v3r3-wristfix, hair spiky, fx on)',
            'frames': N, 'step': STEP, 'size': SIZE, 'window': WIN, 'bgL': BGL, 'bgD': BGD, 'count': info['count'],
        }, ensure_ascii=False, indent=1), encoding='utf-8')
        browser.close()
    srv.shutdown()
    print('done', flush=True)
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
