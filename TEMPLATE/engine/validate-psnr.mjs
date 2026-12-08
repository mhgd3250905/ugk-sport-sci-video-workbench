// TEMPLATE/engine/validate-psnr.mjs — 镜头引擎验收：EP.05 三拍（hook / ex1 / dose）同时间点抽帧 PSNR
//
// 做法：
//   1. 在临时工作区拼一份「引擎可跑」的数据目录：engine/（junction 到本目录）+ src/（episode.json + assets 的
//      junction/copy + 时间线 tl-zh.json）+ shots.json；不复制大素材、不碰原项目目录。
//   2. 用 render-shots.mjs 逐帧出引擎画面（同时写 boxes.json）。
//   3. 从原片 mp4 抽同时间点的帧（ffmpeg select）。
//   4. 每帧 ffmpeg psnr：引擎 vs 原片 = 验收值；可选 --ceiling 再渲一遍 TEMPLATE/src/index.html（原渲染器）
//      → 原渲染器 vs 原片 = 该帧的「天花板」（原片是 h264，颗粒/字幕压缩本身会吃掉几个 dB）。
//   5. 输出每拍 PSNR（dB）+ 对比拼图（左原片 / 右引擎）。
//
// 用法：
//   node validate-psnr.mjs --assets <ep05-clip/render/template/assets> --mp4 <原片.mp4> [选项]
// 选项：
//   --shots <file>     默认 TEMPLATE/engine/validate/ep05-shots.json
//   --tl <file>        默认 stations/S08-shots/examples/ep05-wrist/tl-zh.json
//   --out <dir>        默认 .tmpcache/w9-psnr
//   --compare <jpg>    对比拼图输出（默认 <out>/psnr-compare.jpg）
//   --frames <spec>    覆盖取样帧："hook=0.6,1.0,1.6;ex1=38,39.6,43;dose=57.1,59.3,61.1"
//   --ceiling          同时渲原渲染器，报告每帧天花板
// 环境：PW_DIR / CHROME / PLAYWRIGHT_BROWSERS_PATH（同 render.mjs）；ffmpeg 用 FFMPEG 或 PATH 里的 ffmpeg
import fs from 'fs'; import path from 'path'; import { spawnSync } from 'child_process';
import { createRequire } from 'module';

const HERE = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'));
const TEMPLATE = path.resolve(path.join(HERE, '..'));
const REPO = path.resolve(path.join(TEMPLATE, '..'));
const argv = process.argv.slice(2);
const arg = (name, def) => { const i = argv.indexOf('--' + name); return i >= 0 ? argv[i + 1] : def; };
const flag = (name) => argv.includes('--' + name);

const ASSETS = path.resolve(arg('assets', process.env.EP05_ASSETS || ''));
if (!ASSETS || !fs.existsSync(ASSETS)) { console.error('缺 --assets <素材目录>（ep05-clip/render/template/assets）'); process.exit(1); }
const MP4 = path.resolve(arg('mp4', process.env.EP05_MP4 || ''));
if (!MP4 || !fs.existsSync(MP4)) { console.error('缺 --mp4 <原片 mp4>'); process.exit(1); }
const SHOTS = path.resolve(arg('shots', path.join(HERE, 'validate', 'ep05-shots.json')));
const TL = path.resolve(arg('tl', path.join(REPO, 'stations', 'S08-shots', 'examples', 'ep05-wrist', 'tl-zh.json')));
const OUT = path.resolve(arg('out', path.join(REPO, '.tmpcache', 'w9-psnr')));
const COMPARE = path.resolve(arg('compare', path.join(OUT, 'psnr-compare.jpg')));
const CEILING = flag('ceiling');
const FFMPEG = process.env.FFMPEG || 'ffmpeg';
const FRAMES = (() => {
  const spec = arg('frames', 'hook=0.60,1.00,1.60;ex1=38.00,39.60,43.00;dose=57.10,59.30,61.10');
  const out = {};
  for (const part of spec.split(';')) { const [k, v] = part.split('='); out[k.trim()] = v.split(',').map(Number); }
  return out;
})();
const frames = Object.entries(FRAMES).flatMap(([key, ts]) => ts.map(t => ({ key, t })));

const env = { ...process.env };
if (!env.PW_DIR) env.PW_DIR = process.env.PW_DIR || '';
const run = (cmd, args, opts = {}) => {
  const r = spawnSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts });
  if (r.status !== 0) console.error(`[${cmd}] exit ${r.status}\n${r.stdout || ''}\n${r.stderr || ''}`);
  return r;
};
const mkdir = p => fs.mkdirSync(p, { recursive: true });
const rmrf = p => { if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true }); };
const junction = (from, to) => {
  mkdir(path.dirname(to));
  if (fs.existsSync(to)) return;
  if (process.platform === 'win32') {
    const r = spawnSync('cmd', ['/c', 'mklink', '/J', to, from], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`junction 失败 ${to}: ${r.stderr || r.stdout}`);
  } else fs.symlinkSync(from, to, 'dir');
};

// ---------- 1. 工作时 ----------
const WORK = path.join(OUT, 'work');
rmrf(WORK); mkdir(WORK);
mkdir(path.join(WORK, 'src', 'assets'));
junction(path.join(TEMPLATE, 'engine'), path.join(WORK, 'engine'));
for (const d of ['pose', 'app', 'slots']) {
  const src = path.join(ASSETS, d);
  if (fs.existsSync(src)) junction(src, path.join(WORK, 'src', 'assets', d));
}
for (const f of fs.readdirSync(ASSETS)) {
  const full = path.join(ASSETS, f);
  if (!fs.statSync(full).isFile()) continue;
  fs.copyFileSync(full, path.join(WORK, 'src', 'assets', f));
}
fs.copyFileSync(path.join(TEMPLATE, 'src', 'episode.json'), path.join(WORK, 'src', 'episode.json'));
fs.copyFileSync(TL, path.join(WORK, 'src', 'assets', 'tl-zh.json'));
fs.copyFileSync(SHOTS, path.join(WORK, 'shots.json'));

// ---------- 2. 引擎逐帧 ----------
const FRAMES_DIR = path.join(OUT, 'frames');
mkdir(FRAMES_DIR);
const renderer = path.join(TEMPLATE, 'engine', 'render-shots.mjs');
const times = frames.map(f => f.t.toFixed(2)).join(',');
console.log('render engine frames:', times);
const r1 = run(process.execPath, [renderer, path.join(WORK, 'shots.json'), FRAMES_DIR, times], {
  cwd: REPO,
  env: { ...env, ENGINE_ROOT: WORK, DATA_DIR: path.join(WORK, 'src'), TL: path.join(WORK, 'src', 'assets', 'tl-zh.json'), PNG: '1', BOXES: '1' },
});
if (r1.status !== 0) process.exit(1);
if (r1.stdout) console.log(r1.stdout.split('\n').filter(l => !l.startsWith('page:')).join('\n'));

// ---------- 可选：原渲染器天花板 ----------
let ceilingDir = null;
if (CEILING) {
  ceilingDir = path.join(OUT, 'ceiling');
  rmrf(ceilingDir); mkdir(ceilingDir);
  fs.copyFileSync(path.join(TEMPLATE, 'src', 'index.html'), path.join(ceilingDir, 'index.html'));
  fs.copyFileSync(path.join(TEMPLATE, 'src', 'render.mjs'), path.join(ceilingDir, 'render.mjs'));
  fs.copyFileSync(path.join(TEMPLATE, 'src', 'episode.json'), path.join(ceilingDir, 'episode.json'));
  junction(path.join(WORK, 'src', 'assets'), path.join(ceilingDir, 'assets'));
  fs.mkdirSync(path.join(ceilingDir, 'frames'), { recursive: true });
  console.log('render ceiling (TEMPLATE/src/index.html):');
  const r2 = run(process.execPath, ['render.mjs', 'zh', 'frames', times], { cwd: ceilingDir, env: { ...env, PNG: '1' } });
  if (r2.status !== 0) console.log('ceiling 渲染失败（继续，只报告引擎值）');
}

// ---------- 3/4. 抽帧 + PSNR ----------
const ORIG_DIR = path.join(OUT, 'orig');
mkdir(ORIG_DIR);
const psnr = (a, b) => {
  const r = spawnSync(FFMPEG, ['-hide_banner', '-i', a, '-i', b, '-lavfi', 'psnr', '-f', 'null', '-'], { encoding: 'utf8' });
  const m = /average:([\d.]+|inf)/.exec((r.stdout || '') + (r.stderr || ''));
  return m ? (m[1] === 'inf' ? Infinity : Number(m[1])) : null;
};
const rows = [];
for (const f of frames) {
  const ts = f.t.toFixed(2);
  const n = Math.round(f.t * 30);
  const orig = path.join(ORIG_DIR, `t${ts}.png`);
  spawnSync(FFMPEG, ['-v', 'error', '-y', '-i', MP4, '-vf', `select=eq(n\\,${n})`, '-vsync', '0', '-frames:v', '1', '-f', 'image2', orig], { encoding: 'utf8' });
  if (!fs.existsSync(orig)) { console.error('抽原片帧失败', ts); process.exit(1); }
  const eng = path.join(FRAMES_DIR, `t${ts}.png`);
  const p = psnr(eng, orig);
  let ceil = null;
  if (ceilingDir) { const c = path.join(ceilingDir, 'frames', `t${ts}.png`); if (fs.existsSync(c)) ceil = psnr(c, orig); }
  rows.push({ key: f.key, t: f.t, frame: n, engine_psnr: p, ceiling_psnr: ceil, engine_file: path.relative(REPO, eng), orig_file: path.relative(REPO, orig) });
  console.log(`${f.key} t=${ts} PSNR=${p == null ? 'ERR' : p.toFixed(2)} dB${ceil != null ? `（原渲染器天花板 ${ceil.toFixed(2)} dB）` : ''}`);
}
const okRows = rows.filter(r => r.engine_psnr != null && r.engine_psnr >= 28);
const failRows = rows.filter(r => r.engine_psnr == null || r.engine_psnr < 28);
const byKey = {};
for (const r of rows) (byKey[r.key] ||= []).push(r.engine_psnr);
const summary = Object.fromEntries(Object.entries(byKey).map(([k, v]) => [k, Math.min(...v)]));
console.log('每拍最低 PSNR:', JSON.stringify(summary));
console.log(failRows.length ? `FAIL: ${failRows.length} 帧 < 28 dB` : 'PASS: 全部帧 ≥ 28 dB');

// ---------- 5. 对比拼图（左原片 / 右引擎，标 PSNR） ----------
mkdir(path.dirname(COMPARE));
const cellW = 360, cellH = 640, pad = 8, labelH = 34;
const keys = Object.keys(FRAMES);
const cols = keys.length, rowN = Math.max(...keys.map(k => FRAMES[k].length));
const fontFile = fs.existsSync('C:/Windows/Fonts/msyh.ttc') ? 'C:/Windows/Fonts/msyh.ttc' : 'C:/Windows/Fonts/arial.ttf';
const inputs = [];
const filterParts = [];
let cellIdx = 0;
const layout = [];
for (let ri = 0; ri < rowN; ri++) {
  for (let ci = 0; ci < cols; ci++) {
    const key = keys[ci]; const t = FRAMES[key][ri];
    if (t == null) continue;
    const ts = t.toFixed(2);
    inputs.push('-i', path.join(ORIG_DIR, `t${ts}.png`));
    inputs.push('-i', path.join(FRAMES_DIR, `t${ts}.png`));
    const i0 = cellIdx * 2, i1 = cellIdx * 2 + 1;
    filterParts.push(`[${i0}:v]scale=${cellW}:${cellH}[a${cellIdx}];[${i1}:v]scale=${cellW}:${cellH}[b${cellIdx}];[a${cellIdx}][b${cellIdx}]hstack[c${cellIdx}]`);
    const p = rows.find(r => r.key === key && r.t === t);
    const label = `${key} t=${ts}s  PSNR=${p && p.engine_psnr != null ? p.engine_psnr.toFixed(2) : '?'} dB`;
    filterParts.push(`[c${cellIdx}]pad=${cellW * 2 + pad * 2}:${cellH + pad * 2}:${pad}:${pad}:color=black,drawtext=fontfile='${fontFile}':text='${label}':x=12:y=8:fontsize=22:fontcolor=white[l${cellIdx}]`);
    layout.push({ ri, ci, idx: cellIdx });
    cellIdx++;
  }
}
// 组行再竖排
const rowExpr = [];
for (let ri = 0; ri < rowN; ri++) {
  const idxs = layout.filter(l => l.ri === ri).map(l => l.idx);
  const real = idxs.map(i => `[l${i}]`).join('');
  filterParts.push(`${real}hstack=inputs=${idxs.length}[row${ri}]`);
  rowExpr.push(`[row${ri}]`);
}
filterParts.push(`${rowExpr.join('')}vstack=inputs=${rowN}[out]`);
const r3 = spawnSync(FFMPEG, ['-v', 'error', '-y', ...inputs, '-filter_complex', filterParts.join(';'), '-map', '[out]', '-q:v', '3', COMPARE], { encoding: 'utf8' });
if (r3.status !== 0) { console.error('拼图失败：', r3.stderr); process.exitCode = 1; }
else console.log('对比拼图:', COMPARE);

// ---------- JSON 报告 ----------
const boxesFile = path.join(FRAMES_DIR, 'boxes.json');
let boxesInfo = null;
if (fs.existsSync(boxesFile)) {
  const b = JSON.parse(fs.readFileSync(boxesFile, 'utf8'));
  boxesInfo = { file: path.relative(REPO, boxesFile), frames: b.frames.length, boxes: b.frames.reduce((s, f) => s + f.boxes.length, 0) };
}
const report = {
  kind: 'w9-engine-psnr', generatedAt: new Date().toISOString(),
  shots: path.relative(REPO, SHOTS), timeline: path.relative(REPO, TL), mp4: path.relative(REPO, MP4),
  thresholdDb: 28, pass: failRows.length === 0,
  minPerKey: summary, frames: rows, compareImage: COMPARE, workdir: path.relative(REPO, OUT), boxes: boxesInfo,
};
fs.writeFileSync(path.join(OUT, 'psnr.json'), JSON.stringify(report, null, 1));
console.log('报告:', path.join(OUT, 'psnr.json'));
process.exit(failRows.length ? 1 : 0);
