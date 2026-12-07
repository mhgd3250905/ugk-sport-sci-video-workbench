// Usage: node render.mjs <lang> <outDir> [times(comma) | all] [guides]
import { createRequire } from 'module';
import fs from 'fs'; import path from 'path'; import http from 'http';
// WORKBENCH: PW_DIR = folder whose node_modules has playwright (default: this folder); CHROME = chromium exe (default: playwright's own); GPU=1 drops --disable-gpu
const require = createRequire(process.env.PW_DIR ? path.resolve(process.env.PW_DIR) + '/' : import.meta.url);
const { chromium } = require('playwright');
const [lang, outDir, which = 'all', guides = '0'] = process.argv.slice(2);
fs.mkdirSync(outDir, { recursive: true });
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webp': 'image/webp', '.svg': 'image/svg+xml' };
const root = path.resolve('.');
const server = http.createServer((req, res) => {
  const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(root) || !fs.existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(p)] || 'application/octet-stream' });
  fs.createReadStream(p).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
const browser = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--allow-file-access-from-files', ...(process.env.GPU === '1' ? [] : ['--disable-gpu'])] });
console.log('launched', Date.now() % 100000);
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('console', m => console.log('page:', m.text())); page.on('pageerror', e => console.log('ERR', e.message));
await page.goto(`http://127.0.0.1:${port}/index.html?lang=${lang}&guides=${guides}`);
await page.evaluate(() => window.READY); console.log('ready', Date.now() % 100000);
const fps = await page.evaluate(() => window.FPS), dur = await page.evaluate(() => window.DURATION);
// which: all | range:<from>:<to> (frame indices, for chunked renders) | comma-separated seconds
const total = Math.round(dur * fps);
let idx = null, times;
if (which === 'all' || which.startsWith('range:')) {
  const [a, b] = which === 'all' ? [0, total] : which.split(':').slice(1).map(Number);
  idx = Array.from({ length: Math.max(0, Math.min(b, total) - a) }, (_, i) => a + i);
  times = idx.map(i => i / fps);
} else times = which.split(',').map(Number);
const t0 = Date.now();
// resumable: frames already on disk are skipped; a frame that hangs (seen intermittently on this sandbox's headless
// Chromium) ends the run cleanly after FRAME_TIMEOUT so the next run picks up from there.
const FRAME_TIMEOUT = 15000;
const PNG = process.env.PNG === '1';   // EP.04: PNG=1 writes lossless t<sec>.png stills (sample frames)
await page.evaluate(p => { window.process_png = p; }, PNG);
for (let i = 0; i < times.length; i++) {
  const name = idx ? `f${String(idx[i]).padStart(4, '0')}.jpg` : `t${times[i].toFixed(2)}.${PNG ? 'png' : 'jpg'}`;
  if (idx && fs.existsSync(path.join(outDir, name))) continue;
  const url = await Promise.race([page.evaluate(t => window.process_png ? (window.renderAt(t), document.getElementById('c').toDataURL('image/png')) : window.frameJPEG(t, 0.93), times[i]), new Promise(r => setTimeout(() => r(null), FRAME_TIMEOUT))]);
  if (!url) { console.log('HANG at', name, '- stopping; rerun to resume'); await browser.close().catch(() => {}); server.close(); process.exit(2); }
  fs.writeFileSync(path.join(outDir, name + '.tmp'), Buffer.from(url.split(',')[1], 'base64'));
  fs.renameSync(path.join(outDir, name + '.tmp'), path.join(outDir, name));   // never leave a truncated frame
  if (i % 100 === 0) console.log(lang, i, '/', times.length, ((Date.now() - t0) / 1000).toFixed(1) + 's');
}
if (idx) fs.writeFileSync(path.join(outDir, 'meta.json'), JSON.stringify({ total, fps, dur }));
await browser.close(); server.close();
console.log('done', times.length, ((Date.now() - t0) / 1000).toFixed(1) + 's');
