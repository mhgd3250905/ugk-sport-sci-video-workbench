// TEMPLATE/engine/render-shots.mjs — 用镜头引擎逐帧出图
//
// 用法：
//   node render-shots.mjs <shots.json> <outDir> [times|all] [key]
//     times: 逗号分隔秒（如 3.5,40.2），或 all（按 30fps 渲全片）
//     key:   只渲某一段的帧（把 all 范围收在该段里），可省
//
// 做法照 TEMPLATE/src/render.mjs：本地 http server + Playwright 逐帧 page.evaluate（不开新渲染服务）。
// 环境变量（与 render.mjs 一致）：
//   PW_DIR  指向装了 playwright 的目录；CHROME 指定 chromium 可执行文件；
//   PNG=1   输出无损 png（默认 jpg q0.93）；GPU=1 打开 GPU
// 额外：
//   ENGINE_ROOT  引擎所在目录（默认本文件所在目录的上一级 = TEMPLATE）
//   DATA_DIR     数据根目录（默认 <ENGINE_ROOT>/src）
//   TL           tl-zh.json 路径（默认 <DATA_DIR>/assets/tl-zh.json）
//   BOXES=1      同时写 boxes.json（每帧叠加层外框，供 S09 几何检查）
import { createRequire } from 'module';
import fs from 'fs'; import path from 'path'; import http from 'http';

const require = createRequire(process.env.PW_DIR ? path.resolve(process.env.PW_DIR) + '/' : import.meta.url);
const { chromium } = require('playwright');
const [shotsArg, outDir, which = 'all', keyArg = ''] = process.argv.slice(2);
if (!shotsArg || !outDir) {
  console.error('用法: node render-shots.mjs <shots.json> <outDir> [times|all] [key]');
  process.exit(1);
}
const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const ENGINE_ROOT = path.resolve(process.env.ENGINE_ROOT || path.join(HERE, '..'));
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ENGINE_ROOT, 'src'));
const TL_PATH = path.resolve(process.env.TL || path.join(DATA_DIR, 'assets', 'tl-zh.json'));
const SHOTS_PATH = path.resolve(shotsArg);
fs.mkdirSync(outDir, { recursive: true });
const PNG = process.env.PNG === '1';
const BOXES = process.env.BOXES === '1';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
// 路由：/shots.json、/tl.json 是两个数据文件；其余按 ENGINE_ROOT 静态文件
const routeToFile = (urlPath) => {
  if (urlPath === '/shots.json') return SHOTS_PATH;
  if (urlPath === '/tl.json') return TL_PATH;
  return path.join(ENGINE_ROOT, decodeURIComponent(urlPath));
};
const server = http.createServer((req, res) => {
  let p;
  try { p = routeToFile(new URL(req.url, 'http://x').pathname); } catch { res.writeHead(400); return res.end(); }
  if (!fs.existsSync(p) || !fs.statSync(p).isFile()) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--allow-file-access-from-files', ...(process.env.GPU === '1' ? [] : ['--disable-gpu'])] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', m => console.log('page:', m.text()));
page.on('pageerror', e => console.log('ERR', e.message));
const url = `http://127.0.0.1:${port}/engine/shots-engine.html?data=${encodeURIComponent('/src')}&shots=/shots.json&timeline=/tl.json&assets=${encodeURIComponent('/src/assets/')}`;
await page.goto(url);
const api = await page.evaluate(() => window.READY);
const info = await page.evaluate(() => window.shotsEngine.engineInfo());
console.log('ready', JSON.stringify({ fps: info.fps, duration: info.duration, rows: info.rows }));
if (info.warnings && info.warnings.length) console.log('engine warnings:', info.warnings.join(' | '));
const errors = await page.evaluate(() => window.shotsEngine.errors || []);
if (errors.length) console.log('shots.json 问题:\n' + errors.join('\n'));

const fps = info.fps, dur = info.duration;
const total = Math.round(dur * fps);
let idx = null, times;
if (which === 'all' || which.startsWith('range:')) {
  let a = 0, b = total;
  if (which.startsWith('range:')) [a, b] = which.split(':').slice(1).map(Number);
  else if (keyArg) { const row = info.rows.find(r => r.key === keyArg); if (!row) { console.error('没有这个 key:', keyArg); process.exit(1); } a = Math.round(row.start * fps); b = Math.round(row.end * fps); }
  idx = Array.from({ length: Math.max(0, Math.min(b, total) - a) }, (_, i) => a + i);
  times = idx.map(i => i / fps);
} else times = which.split(',').map(Number);

const t0 = Date.now();
const FRAME_TIMEOUT = 15000;
const boxesOut = [];
for (let i = 0; i < times.length; i++) {
  const name = idx ? `f${String(idx[i]).padStart(4, '0')}.${PNG ? 'png' : 'jpg'}` : `t${times[i].toFixed(2)}.${PNG ? 'png' : 'jpg'}`;
  const url2 = await Promise.race([page.evaluate(([t, png, boxes]) => {
    const api = window.shotsEngine;
    if (boxes) var b = api.boxesAt(t);
    const u = png ? api.framePNG(t) : api.frameJPEG(t, 0.93);
    return { u, b: b || null };
  }, [times[i], PNG, BOXES]), new Promise(r => setTimeout(() => r(null), FRAME_TIMEOUT))]);
  if (!url2) { console.log('HANG at', name, '- stopping; rerun to resume'); await browser.close().catch(() => {}); server.close(); process.exit(2); }
  const data = typeof url2 === 'string' ? url2 : url2.u;
  fs.writeFileSync(path.join(outDir, name + '.tmp'), Buffer.from(data.split(',')[1], 'base64'));
  fs.renameSync(path.join(outDir, name + '.tmp'), path.join(outDir, name));
  if (BOXES && url2.b) boxesOut.push({ t: +times[i].toFixed(2), frame: idx ? idx[i] : Math.round(times[i] * fps), boxes: url2.b });
  if (i % 30 === 0) {
    // 带上当前秒与所在镜（界面据此让对应那条镜头走 loading，开哥 2026-12-09 22:04）
    const row = (info.rows || []).find(r => times[i] >= r.start && times[i] < r.end);
    console.log(i, '/', times.length, ((Date.now() - t0) / 1000).toFixed(1) + 's', 't=' + times[i].toFixed(2), row ? '@' + row.key : '');
  }
}
if (idx) fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify({ total, fps, dur }));
if (BOXES) fs.writeFileSync(path.join(outDir, 'boxes.json'), JSON.stringify({ fps, duration: dur, frames: boxesOut }, null, 1));
await browser.close(); server.close();
console.log('done', times.length, ((Date.now() - t0) / 1000).toFixed(1) + 's');
