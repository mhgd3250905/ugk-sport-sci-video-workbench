// TEMPLATE/engine/shots-engine.js — W9 第 3 步：镜头引擎
// 读 episode.json + shots.json + 时间线（tl-zh.json），只依赖 t 画出整帧：renderAt(t)。
//
// 画法全部照搬 TEMPLATE/src/index.html（EP.05 v2.2 定稿渲染器）：
//   固定层 background / header / captions / finish（颗粒+扫描线+暗角）/ 片尾 Tag → 原样搬；
//   镜头与叠加层（clip/ab-cut/compare/tiles/section/app；title/chip/stamp/ring/arc-arrow/
//   line-arrow/muscle/checklist/tempo/question/view/sectionBar/joint-line/mark/timer）
//   → 由原 index.html 的 sceneXxx 拆成「按 shots.json 参数调用同一批绘图函数」，
//   不重写画法（drawImg/slot/drive/edgeFaded/anchor/dirArrow/wristRing/slam/chip/stamp/ring 等）。
//
// 每帧额外产出叠加层外框（boxes.json）：boxesAt(t) = renderAt(t) + 返回本帧所有叠加层外框，
// 供 S09 几何检查（字出界 / 印章压 chip / 箭头偏）。
//
// 时间写法（SHOTS.md §0 / S08 卡）：start / end / bN（可加 ±偏移）。解析器与
// stations/S08-shots/examples/ref_check_shots.py 口径一致；越界返回错误（供检查器用）。

// ============================ 常量（与 index.html 一致） ============================
export const W = 1080, H = 1920, FPS = 30;
export const SAFE = { top: 220, bottom: 380, right: 140 };
export const CX = 520, MAXW = 820;
export const C = {
  white: '#F6F3EE', dim: 'rgba(246,243,238,0.62)', teal: '#4FF0D8', tealR: [79, 240, 216], coral: '#FF6B4A', coralR: [255, 107, 74],
  red: '#FF3B3B', redR: [255, 59, 59], grey: '#8E949E', greyR: [142, 148, 158], green: '#7CF06A', greenR: [124, 240, 106],
  yellow: '#FFD23F', yellowR: [255, 210, 63]
};

// ============================ 风格包（视频模板 style，Hark 2026-12-09） ============================
// 模板 = 风格包：配色 / 字体 / 背景层 / 页头 / 字幕 / chip 这些视觉参数从 assets/style.json（或 shots.json 的 style）读，
// 没给的字段用下面的默认值 = Breaking 科普 · 黑底的原样观感（默认渲染与改造前像素一致）。
// 只收视觉参数，不收代码；字段口径与 packages/core/src/video-templates.js 的 STYLE_SCHEMA 一致。
export const FONT_FAMILIES = {
  cn: {
    WP: 'WP',
    'noto-sans': '"Noto Sans CJK SC","Noto Sans SC","Microsoft YaHei","PingFang SC",sans-serif',
    'noto-serif': '"Noto Serif CJK SC","Noto Serif SC","Source Han Serif SC","SimSun","Songti SC",serif',
    kai: '"KaiTi","STKaiti","Kaiti SC","AR PL UKai CN",serif',
  },
  en: {
    AN: 'AN',
    WP: 'WP',
    serif: 'Georgia,"Times New Roman",serif',
    mono: '"JetBrains Mono",Consolas,"DejaVu Sans Mono",monospace',
    sans: '"Helvetica Neue",Arial,"DejaVu Sans",sans-serif',
  },
};
export const DEFAULT_STYLE = Object.freeze({
  palette: { white: '#F6F3EE', teal: '#4FF0D8', coral: '#FF6B4A', red: '#FF3B3B', grey: '#8E949E', green: '#7CF06A', yellow: '#FFD23F' },
  dimAlpha: 0.62,
  bg: '#060708',
  ink: '#0b0c0e',
  fonts: { cn: 'WP', en: 'AN' },
  glow: { on: true, strength: 1 },
  grid: { on: true, color: '#4FF0D8', alpha: 0.07 },
  grain: 0.07,
  scanlines: 0.12,
  sweep: { on: true, color: '#4FF0D8' },
  vignette: 0.72,
  frame: { on: true, color: 'teal' },
  header: { series: '', seriesColor: 'teal', epColor: 'coral', timecode: true, titleBar: true, accent: 'coral' },
  brand: { on: true, kicker: 'BREAKING', sub: '科普', color: 'coral' },
  caption: { y: 1400, size: 88, color: 'white', hotColor: 'coral', band: 0.6 },
  chip: { radius: 14, glow: 16 },
});
let STYLE = JSON.parse(JSON.stringify(DEFAULT_STYLE));
let FONT_CN = 'WP', FONT_EN = 'AN', BG_R = [6, 7, 8];
const CN_FALLBACK = /*@cjk-fallback*/'';
function hexRgb(hex, def = [0, 0, 0]) {
  const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || '').trim());
  if (!m) return def;
  const n = parseInt(m[1], 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mergeStyle(base, over) {
  if (!over || typeof over !== 'object' || Array.isArray(over)) return base;
  const out = Array.isArray(base) ? base.slice() : { ...base };
  for (const [k, v] of Object.entries(over)) {
    if (v && typeof v === 'object' && !Array.isArray(v) && base && typeof base[k] === 'object' && base[k] !== null) out[k] = mergeStyle(base[k], v);
    else if (v !== undefined && v !== null) out[k] = v;
  }
  return out;
}
let COLOR_NAMES = {}, COLOR_RGB = {};
/** 把 style（可只给部分字段）叠到默认值上并生效；返回生效后的完整 style。 */
export function applyStyle(over) {
  STYLE = mergeStyle(JSON.parse(JSON.stringify(DEFAULT_STYLE)), over || {});
  const pal = STYLE.palette;
  for (const name of ['white', 'teal', 'coral', 'red', 'grey', 'green', 'yellow']) {
    const def = DEFAULT_STYLE.palette[name];
    const hex = /^#[0-9a-f]{6}$/i.test(String(pal[name] || '')) ? pal[name] : def;
    C[name] = hex === def ? def : hex;
    if (name !== 'white') C[name + 'R'] = hexRgb(hex);
  }
  const wr = hexRgb(C.white);
  C.dim = `rgba(${wr[0]},${wr[1]},${wr[2]},${Number(STYLE.dimAlpha ?? 0.62)})`;
  BG_R = hexRgb(STYLE.bg, [6, 7, 8]);
  FONT_CN = (FONT_FAMILIES.cn[STYLE.fonts && STYLE.fonts.cn] || 'WP') + CN_FALLBACK;
  FONT_EN = FONT_FAMILIES.en[STYLE.fonts && STYLE.fonts.en] || 'AN';
  if (FONT_EN === 'WP') FONT_EN = FONT_CN;
  COLOR_NAMES = { white: C.white, coral: C.coral, teal: C.teal, yellow: C.yellow, green: C.green, red: C.red, grey: C.grey };
  COLOR_RGB = { white: wr, coral: C.coralR, teal: C.tealR, yellow: C.yellowR, green: C.greenR, red: C.redR, grey: C.greyR };
  return STYLE;
}
export function currentStyle() { return JSON.parse(JSON.stringify(STYLE)); }
applyStyle(null);
const colR = (name, def = 'coral') => COLOR_RGB[name] || COLOR_RGB[def];
const colS = (name, def = 'coral') => COLOR_NAMES[name] || COLOR_NAMES[def];

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const eOut = x => 1 - Math.pow(1 - clamp(x), 3);
const eOutBack = x => { x = clamp(x); const c1 = 2.2, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
const prog = (t, a, b) => clamp((t - a) / (b - a));
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
function hash(i) { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
const font = (size, w = 900) => `${w} ${size}px ${FONT_CN}`;
const fontEN = size => `400 ${size}px ${FONT_EN}`;

// ============================ 时间写法解析器（纯函数，node 可直接测） ============================
// start / end / bN，可加 ±偏移：b2+0.3、end-0.1、start+1.5
export const TIME_RE = /^(start|end|b(\d+))([+-]\d+(?:\.\d+)?)?$/;

/** 解析时间写法（不依赖时间线）。返回 {ok, kind:'start'|'end'|'beat', beat, offset} 或 {ok:false, error} */
export function parseTimeExpr(value) {
  const raw = String(value ?? '').trim();
  const m = TIME_RE.exec(raw);
  if (!m) return { ok: false, error: `看不懂的时间写法 ${JSON.stringify(value)}（只认 start / end / bN，可加 ±偏移，如 b2+0.3）` };
  return {
    ok: true,
    kind: m[1] === 'start' ? 'start' : m[1] === 'end' ? 'end' : 'beat',
    beat: m[2] == null ? null : Number(m[2]),
    offset: m[3] ? Number(m[3]) : 0,
  };
}

/** 把时间写法换成秒。ctx = {key, start, end, beats:[秒…]}。
 *  越界（早于 start / 晚于 end）与 bN 不存在都返回 {ok:false,error}（供检查器用）。 */
export function resolveTimeExpr(value, ctx) {
  const p = parseTimeExpr(value);
  if (!p.ok) return p;
  const { key, start, end, beats = [] } = ctx;
  let t;
  if (p.kind === 'start') t = start;
  else if (p.kind === 'end') t = end;
  else {
    if (p.beat >= beats.length) {
      return { ok: false, error: `${key}: ${value} 的 b${p.beat} 不存在，只有 b0..b${beats.length - 1}` };
    }
    t = beats[p.beat];
  }
  t += p.offset;
  const TOL = 1 / FPS + 1e-6;
  if (t < start - TOL) return { ok: false, error: `${key}: ${value} = ${t.toFixed(3)}s 早于本段 start ${start.toFixed(3)}s` };
  if (t > end + TOL) return { ok: false, error: `${key}: ${value} = ${t.toFixed(3)}s 晚于本段 end ${end.toFixed(3)}s` };
  return { ok: true, t };
}

/** 名字引用：@name / @name:<key> / @short / @short:<key>（S08 卡第 9 节 names） */
export function expandNames(text, key, names) {
  if (typeof text !== 'string') return text;
  const nm = names || (SHOTS && SHOTS.names) || {};
  return text.replace(/@(name|short)(?::([\w\-]+))?/g, (whole, field, k) => {
    const target = nm[k || key] || {};
    return target[field] || target.name || whole;
  });
}

// ============================ 引擎状态 ============================
let ctx = null, cv = null, FCV = null, FCX = null;
const GRAIN = [];
let TL = null, S = {}, B = {}, EP = null, DURATION = 70;
const PM = {}, POSE = {}, KP = {}, SLOTS = {}, SLOT = {}, APPM = {}, APPF = {}, IM = {};
let SHOTS = null, ROWS = [], WARNINGS = [], CURRENT_BOXES = [], IMPACTS = [];
let ASSET_ROOT = '', DATA_ROOT = '';
const inS = (t, k, pad = .02) => Array.isArray(S[k]) && t >= S[k][0] - pad && t <= S[k][1] + .05;

// ============================ 固定层：背景 / 页头 / 大字幕 / 颗粒 / 片尾 ============================
// 以下函数从 TEMPLATE/src/index.html 原样搬（只把 GRAIN/IMG 改成模块内状态）。
function makeGrain() {
  GRAIN.length = 0;
  for (let g = 0; g < 4; g++) {
    const c = document.createElement('canvas'); c.width = 360; c.height = 640;
    const o = c.getContext('2d'), d = o.createImageData(360, 640);
    for (let i = 0; i < d.data.length; i += 4) { const v = hash(i * .37 + g * 999.1) * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
    o.putImageData(d, 0, 0); GRAIN.push(c);
  }
}
// 背景辉光按段落换色（EP.05 顺序；未知段落回落到 coral，与 index.html 的兜底一致）
const ACCENT_ORDER = () => [['tag', C.greenR], ['outro', C.coralR], ['app', C.tealR], ['broom', C.yellowR], ['dose', C.tealR], ['ex1', C.redR], ['setup', C.tealR], ['kit', C.yellowR], ['gap', C.greyR]];
function accent(t) {
  for (const [k, c] of ACCENT_ORDER()) if (Array.isArray(S[k]) && t >= S[k][0]) return c;
  return C.coralR;
}
function background(t) {
  ctx.fillStyle = STYLE.bg === DEFAULT_STYLE.bg ? '#060708' : rgba(BG_R, 1); ctx.fillRect(0, 0, W, H);
  const pulse = .5 + .5 * Math.sin(t * Math.PI * 98 / 60);
  const gs = STYLE.glow && STYLE.glow.on === false ? 0 : Number((STYLE.glow && STYLE.glow.strength) ?? 1);
  if (gs > 0) {
    const g = ctx.createRadialGradient(540, 880, 40, 540, 880, 900), col = accent(t);
    g.addColorStop(0, rgba(col, (.15 + .05 * pulse) * gs)); g.addColorStop(.55, rgba(col, .04 * gs)); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  if (STYLE.grid && STYLE.grid.on === false) return;
  const gr = hexRgb(STYLE.grid && STYLE.grid.color, [79, 240, 216]);
  ctx.save(); ctx.strokeStyle = `rgba(${gr[0]},${gr[1]},${gr[2]},${Number((STYLE.grid && STYLE.grid.alpha) ?? .07)})`; ctx.lineWidth = 2;
  const hz = 1180;
  for (let i = -10; i <= 10; i++) { ctx.beginPath(); ctx.moveTo(540 + i * 40, hz); ctx.lineTo(540 + i * 260, H); ctx.stroke(); }
  for (let j = 0; j < 9; j++) { const y = hz + Math.pow((j + (t * 1.2) % 1) / 9, 2) * (H - hz); ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
}
function finish(t) {
  const grain = Number(STYLE.grain ?? .07);
  if (grain > 0) {
    ctx.save(); ctx.globalAlpha = grain; ctx.globalCompositeOperation = 'overlay'; ctx.imageSmoothingEnabled = false;
    ctx.drawImage(GRAIN[Math.floor(t * FPS) % 4], 0, 0, W, H); ctx.restore();
  }
  ctx.save(); ctx.fillStyle = `rgba(0,0,0,${Number(STYLE.scanlines ?? .12)})`;
  if (Number(STYLE.scanlines ?? .12) > 0) for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
  if (!(STYLE.sweep && STYLE.sweep.on === false)) {
    const sr = hexRgb(STYLE.sweep && STYLE.sweep.color, [79, 240, 216]), sc = `${sr[0]},${sr[1]},${sr[2]}`;
    const sy = ((t * 520) % (H + 400)) - 200, sg = ctx.createLinearGradient(0, sy - 90, 0, sy + 90);
    sg.addColorStop(0, `rgba(${sc},0)`); sg.addColorStop(.5, `rgba(${sc},0.05)`); sg.addColorStop(1, `rgba(${sc},0)`);
    ctx.fillStyle = sg; ctx.fillRect(0, sy - 90, W, 180);
  }
  ctx.restore();
  const vig = Number(STYLE.vignette ?? .72);
  if (vig > 0) {
    const v = ctx.createRadialGradient(540, 900, 500, 540, 900, 1250);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, `rgba(0,0,0,${vig})`);
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  }
  const im = impact(t);
  if (im > .5) { ctx.fillStyle = `rgba(255,250,240,${(im - .5) * .45})`; ctx.fillRect(0, 0, W, H); }
}
function header(t, a) {
  if (a <= 0) return;
  const HS = STYLE.header || {}, frameCol = colS(STYLE.frame && STYLE.frame.color, 'teal');
  ctx.save(); ctx.globalAlpha = a * .8; ctx.strokeStyle = frameCol; ctx.lineWidth = 4; ctx.shadowColor = frameCol; ctx.shadowBlur = 12;
  const x0 = 115, y0 = 240, x1 = 965, y1 = 1530, l = 56;
  if (!(STYLE.frame && STYLE.frame.on === false)) for (const [x, y, dx, dy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
    ctx.beginPath(); ctx.moveTo(x, y + dy * l); ctx.lineTo(x, y); ctx.lineTo(x + dx * l, y); ctx.stroke();
  }
  ctx.shadowBlur = 0; ctx.globalAlpha = a;
  const series = HS.series || EP.series || '';
  ctx.font = `800 28px ${FONT_CN}`; ctx.fillStyle = colS(HS.seriesColor, 'teal'); ctx.textAlign = 'left'; ctx.letterSpacing = '4px';
  ctx.fillText(series, x0 + 24, y0 + 46);
  const w0 = ctx.measureText(series).width;
  const epCol = colS(HS.epColor, 'coral');
  ctx.font = fontEN(30); ctx.fillStyle = epCol; ctx.letterSpacing = '2px'; ctx.fillText(EP.ep, x0 + 24 + w0 + 18, y0 + 46);
  if (HS.timecode !== false) {
    if (Math.floor(t * 2) % 2 === 0) { ctx.fillStyle = epCol; ctx.beginPath(); ctx.arc(x1 - 30, y0 + 36, 9, 0, 7); ctx.fill(); }
    const wr = colR('white', 'white');
    ctx.textAlign = 'right'; ctx.fillStyle = `rgba(${wr[0]},${wr[1]},${wr[2]},0.55)`; ctx.font = `600 24px ${FONT_CN}`; ctx.letterSpacing = '2px';
    const tc = Math.floor(t), ff = Math.floor((t - tc) * FPS);
    ctx.fillText(`00:${String(tc).padStart(2, '0')}:${String(ff).padStart(2, '0')}`, x1 - 52, y0 + 46);
  }
  if (HS.titleBar === false) { ctx.restore(); return; }
  const k = eOut(prog(t, .25, .6));
  ctx.globalAlpha = a * k; ctx.textAlign = 'left'; ctx.font = `700 34px ${FONT_CN}`; ctx.letterSpacing = '2px';
  const tw = ctx.measureText(EP.title).width;
  ctx.fillStyle = rgba(BG_R, 0.55); ctx.fillRect(x0 + 14, y0 + 72, (tw + 28) * k, 54);
  ctx.fillStyle = colS(HS.accent, 'coral'); ctx.fillRect(x0 + 14, y0 + 72, 6, 54);
  ctx.save(); ctx.beginPath(); ctx.rect(x0 + 14, y0 + 72, (tw + 28) * k, 54); ctx.clip();
  ctx.fillStyle = C.white; ctx.fillText(EP.title, x0 + 34, y0 + 111); ctx.restore();
  ctx.restore();
}
const HOT = /本钱|只动手腕|单头哑铃内旋|单头哑铃外旋|单头哑铃前压抬起|非常简单/;
function captions(t) {
  for (const [raw, a, b] of TL.subs || []) {
    if (t < a || t > b + .12) continue;
    captionPlain(raw, a, b, t);
  }
}
function captionPlain(raw, a, b, t) {
    const out = 1 - prog(t, b, b + .12);
    const str = raw.replace(/[，。,.：:；;、…]+$/u, '');
    const CS = STYLE.caption || {}, CAP_Y = Number(CS.y ?? 1400);
    const hot = HOT.test(str), size = Number(CS.size ?? 88);
    ctx.save(); ctx.font = font(size); ctx.letterSpacing = '4px';
    let s = size; while (ctx.measureText(str).width > MAXW && s > 40) { s -= 3; ctx.font = font(s); }
    ctx.restore();
    ctx.save(); ctx.globalAlpha = Number(CS.band ?? .6) * out * clamp((t - a) / .08);
    const bg = ctx.createLinearGradient(0, CAP_Y - s * 1.45, 0, CAP_Y + s * .6);
    bg.addColorStop(0, rgba(BG_R, 0)); bg.addColorStop(.35, rgba(BG_R, 0.9)); bg.addColorStop(1, rgba(BG_R, 0.9));
    ctx.fillStyle = bg; ctx.fillRect(0, CAP_Y - s * 1.45, W, s * 2.05); ctx.restore();
    slam(str, CX, CAP_Y, a, t, { size: s, maxW: MAXW, color: hot ? colS(CS.hotColor, 'coral') : colS(CS.color, 'white'), alpha: out, ls: 4, glow: hot ? 20 : 0 });
}

// ============================ 基础绘图（index.html 原样） ============================
function fitFont(str, size, maxW, w) { let s = size; ctx.font = font(s, w); while (ctx.measureText(str).width > maxW && s > 24) { s -= 3; ctx.font = font(s, w); } return s; }
function slam(str, x, y, t0, t, { size = 120, color = C.white, maxW = MAXW, w = 900, dur = .22, alpha = 1, ls = 0, glow = 0, align = 'center' } = {}) {
  const lt = t - t0; if (lt < 0 || alpha <= 0) return;
  const k = eOutBack(prog(lt, 0, dur)), sc = lerp(1.8, 1, k);
  ctx.save(); ctx.globalAlpha *= alpha * clamp(lt / .05); ctx.letterSpacing = ls + 'px';
  const s = fitFont(str, size, maxW, w);
  ctx.translate(x, y); ctx.scale(sc, sc); ctx.textAlign = align; ctx.textBaseline = 'alphabetic';
  const split = Math.max(0, 1 - lt / .25) * 12;
  if (split > .5) {
    ctx.globalCompositeOperation = 'lighter';
    ctx.fillStyle = rgba(C.tealR, .7); ctx.fillText(str, -split, 0);
    ctx.fillStyle = rgba(C.coralR, .7); ctx.fillText(str, split, 0);
    ctx.globalCompositeOperation = 'source-over';
  }
  if (glow) { ctx.shadowColor = color; ctx.shadowBlur = glow; }
  ctx.fillStyle = color; ctx.fillText(str, 0, 0);
  ctx.restore(); return s;
}
function label(str, x, y, { size = 34, color = C.white, align = 'center', alpha = 1, ls = 3, w = 600, en = false } = {}) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.font = en ? fontEN(size) : `${w} ${size}px ${FONT_CN}`; ctx.letterSpacing = ls + 'px';
  ctx.fillStyle = color; ctx.textAlign = align; ctx.fillText(str, x, y); ctx.restore();
}
function chip(str, x, y, color, t0, t, { size = 50, alpha = 1, fill = .16 } = {}) {
  const k = eOutBack(prog(t, t0, t0 + .25)); if (k <= 0 || alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha * clamp((t - t0) / .06); ctx.translate(x, y); ctx.scale(k, k);
  ctx.font = font(size, 900); ctx.letterSpacing = '4px';
  const w = ctx.measureText(str).width + size * 1.2, h = size * 1.75;
  ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, Number((STYLE.chip && STYLE.chip.radius) ?? 14));
  ctx.fillStyle = rgba(color, fill); ctx.fill(); ctx.strokeStyle = rgba(color, .95); ctx.lineWidth = 3; ctx.shadowColor = rgba(color, 1); ctx.shadowBlur = Number((STYLE.chip && STYLE.chip.glow) ?? 16); ctx.stroke();
  ctx.shadowBlur = 0; ctx.fillStyle = fill > .5 ? STYLE.ink : rgba(color, 1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, 2, 2);
  ctx.restore();
}
function tlabel(str, x, y, color, a, { size = 48, align = 'center', w = 900 } = {}) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.font = font(size, w); ctx.letterSpacing = '3px'; ctx.textAlign = align; ctx.lineJoin = 'round';
  ctx.lineWidth = 9; ctx.strokeStyle = rgba(BG_R, 0.88); ctx.strokeText(str, x, y); ctx.fillStyle = typeof color === 'string' ? color : rgba(color, 1); ctx.fillText(str, x, y); ctx.restore();
}
function callout(str, anchor, pos, color, a, { size = 50, align = 'center' } = {}) {
  if (a <= 0 || !anchor) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = rgba(color, .9); ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(...anchor); ctx.lineTo(pos[0], pos[1] + size * .45); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = rgba(color, 1); ctx.beginPath(); ctx.arc(...anchor, 8, 0, 7); ctx.fill(); ctx.restore();
  tlabel(str, pos[0], pos[1] + size * .3, color, a, { size, align });
}
function arrowLine(p, q, color, a, w = 8) {
  if (a <= 0) return;
  const d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d) || 1, u = [d[0] / l, d[1] / l], n = [-u[1], u[0]];
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = rgba(color, 1); ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = rgba(color, 1); ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(...p); ctx.lineTo(...q);
  ctx.moveTo(q[0] - u[0] * 30 + n[0] * 24, q[1] - u[1] * 30 + n[1] * 24); ctx.lineTo(...q); ctx.lineTo(q[0] - u[0] * 30 - n[0] * 24, q[1] - u[1] * 30 - n[1] * 24); ctx.stroke(); ctx.restore();
}
function arcArrow(c, r, a0, a1, color, a, w = 8, squash = 1, rot = 0) {
  if (a <= 0 || Math.abs(a1 - a0) < .02) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(...c); ctx.rotate(rot); ctx.scale(1, squash);
  const e = [Math.cos(a1) * r, Math.sin(a1) * r], dir = a1 > a0 ? 1 : -1, tg = [-Math.sin(a1) * dir, Math.cos(a1) * dir], n = [-tg[1], tg[0]];
  ctx.strokeStyle = rgba(color, 1); ctx.lineWidth = w / Math.sqrt(squash); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = rgba(color, 1); ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(0, 0, r, a0, a1, a1 < a0);
  ctx.moveTo(e[0] - tg[0] * 34 + n[0] * 26, e[1] - tg[1] * 34 + n[1] * 26); ctx.lineTo(...e); ctx.lineTo(e[0] - tg[0] * 34 - n[0] * 26, e[1] - tg[1] * 34 - n[1] * 26); ctx.stroke();
  ctx.restore();
}
function sectionChip(txt, t0, t, col, a = 1) {
  ctx.save(); ctx.globalAlpha = a * eOut(prog(t, t0, t0 + .25)); ctx.font = font(34, 800); ctx.letterSpacing = '3px';
  const w = ctx.measureText(txt).width + 40;
  ctx.fillStyle = rgba(col, .9); ctx.beginPath(); ctx.roundRect(100, 400, w, 56, 10); ctx.fill();
  ctx.fillStyle = STYLE.ink; ctx.textAlign = 'left'; ctx.fillText(txt, 120, 440); ctx.restore();
  return w;
}
function sideLabel(str, x, y, a) { label(str, x, y, { size: 28, w: 700, color: C.dim, align: 'right', ls: 4, alpha: a }); }
function muscleSpot(p, color, a, t, r = 46, rot = -.5) {
  if (!p || a <= 0) return;
  const pulse = 1 + .12 * Math.sin(t * 7);
  ctx.save(); ctx.globalAlpha *= a; ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(p[0], p[1], 2, p[0], p[1], r * pulse);
  g.addColorStop(0, rgba(color, .85)); g.addColorStop(.6, rgba(color, .35)); g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p[0], p[1], r * pulse, r * .72 * pulse, rot, 0, 7); ctx.fill(); ctx.restore();
}
function wristRing(p, a, t, r = 34, color = C.coralR) {
  if (!p || a <= 0) return;
  const k = 1 + .12 * Math.sin(t * 8);
  ctx.save(); ctx.globalAlpha *= a; ctx.shadowColor = rgba(color, 1); ctx.shadowBlur = 18;
  ctx.strokeStyle = rgba(color, 1); ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(p[0], p[1], r * k, 0, 7); ctx.stroke();
  ctx.globalAlpha *= .4; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p[0], p[1], r * k + 16 + 10 * ((t * 1.6) % 1), 0, 7); ctx.stroke();
  ctx.restore();
}
function stamp(str, x, y, color, t0, t, { size = 70, rot = -.2, round = false, a = 1 } = {}) {
  const lt = t - t0; if (lt < 0 || a <= 0) return;
  const k = eOut(prog(lt, 0, .16)), sc = lerp(2.2, 1, k);
  ctx.save(); ctx.globalAlpha *= a * clamp(lt / .05); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.font = font(size, 900); ctx.letterSpacing = '4px';
  const tw = ctx.measureText(str).width, w = tw + size * .9, h = size * 1.6, col = rgba(color, 1);
  ctx.strokeStyle = col; ctx.fillStyle = rgba(BG_R, 0.72); ctx.shadowColor = col; ctx.shadowBlur = 18;
  if (round) { const r = Math.max(w, h) / 2 + 10; ctx.lineWidth = 9; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, r - 16, 0, 7); ctx.stroke(); }
  else { ctx.lineWidth = 8; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 12); ctx.fill(); ctx.stroke(); ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(-w / 2 + 12, -h / 2 + 12, w - 24, h - 24, 6); ctx.stroke(); }
  ctx.shadowBlur = 0; ctx.fillStyle = col; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, 0, size * .04);
  if (lt < .3) { ctx.globalAlpha = (1 - lt / .3) * .5; ctx.fillStyle = col; if (round) { ctx.beginPath(); ctx.arc(0, 0, Math.max(w, h) / 2 + 10, 0, 7); ctx.fill(); } else ctx.fillRect(-w / 2, -h / 2, w, h); }
  ctx.restore();
}
function burst(str, x, y, r, t0, t, { rot = -.12, size = 76, spikes = 14, fill = C.yellow, edge = C.red, color = C.red, a = 1 } = {}) {
  const lt = t - t0; if (lt < 0 || a <= 0) return;
  const k = eOutBack(prog(lt, 0, .3)), wob = 1 + .03 * Math.sin(t * 10);
  ctx.save(); ctx.globalAlpha *= a * clamp(lt / .05); ctx.translate(x, y); ctx.rotate(rot + .04 * Math.sin(t * 5)); ctx.scale(k * wob, k * wob);
  const star = (R, r0) => { ctx.beginPath(); for (let i = 0; i < spikes * 2; i++) { const ang = i * Math.PI / spikes, rr = i % 2 ? r0 : R * (1 + .07 * hash(i)); ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr); } ctx.closePath(); };
  star(r * 1.08, r * .8); ctx.fillStyle = edge; ctx.shadowColor = edge; ctx.shadowBlur = 30; ctx.fill(); ctx.shadowBlur = 0;
  star(r * .95, r * .7); ctx.fillStyle = fill; ctx.fill();
  ctx.font = font(size, 900); ctx.letterSpacing = '2px'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const lines = str.split('\n');
  lines.forEach((s, i) => { const yy = (i - (lines.length - 1) / 2) * size * 1.08; ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, yy); ctx.fillStyle = color; ctx.fillText(s, 0, yy); });
  ctx.restore();
}
function bigQ(x, y, size, a, t, color = C.coral) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(a); ctx.translate(x, y); ctx.scale(a, a); ctx.rotate(.1 * Math.sin(t * 5));
  ctx.font = font(size, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = color; ctx.shadowBlur = 30; ctx.fillStyle = color; ctx.fillText('？', 0, 0); ctx.restore();
}
function tile(x, y, w, h, a, col = C.tealR) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(a); ctx.fillStyle = 'rgba(16,18,22,0.78)'; ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 20); ctx.fill();
  ctx.strokeStyle = rgba(col, .55); ctx.lineWidth = 3; ctx.stroke(); ctx.restore();
}
function clipTile(id, f, x, y, sz, a, col) {
  if (a <= 0) return;
  tile(x, y, sz, sz, a, col);
  ctx.save(); ctx.beginPath(); ctx.roundRect(x - sz / 2, y - sz / 2, sz, sz, 20); ctx.clip();
  slot(id, f, { x, y, s: sz * 1.02 }, { alpha: clamp(a), glow: 0, box: { w: .94, h: .94 } }); ctx.restore();
}
const topChip = (s, t0, t, col = C.yellowR, size = 56) => chip(s, CX, 545, col, t0, t, { size, fill: .9 });

// ============================ 素材：pose 帧序列 / slots / keypoints / drive ============================
const has = id => !!(id && PM[id] && POSE[id] && POSE[id].length);
const slotLen = id => has(id) ? PM[id].frames * PM[id].step : 165;
function slotImg(id, f) { const m = PM[id]; return POSE[id][clamp(Math.round(f / m.step), 0, m.frames - 1)]; }
function pending(id, pl, a = 1, { w = .78, h = .86 } = {}) {
  if (a <= 0) return;
  const bw = pl.s * w, bh = pl.s * h, x0 = pl.x - bw / 2, y0 = pl.y - bh / 2;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = 'rgba(14,16,19,0.92)'; ctx.beginPath(); ctx.roundRect(x0, y0, bw, bh, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(246,243,238,0.14)'; ctx.lineWidth = 2; ctx.setLineDash([10, 10]); ctx.stroke(); ctx.setLineDash([]);
  const fs = bw < 400 ? 18 : 24; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(246,243,238,0.5)';
  ctx.font = `700 ${fs + 4}px ${FONT_CN}`; ctx.letterSpacing = '2px'; ctx.fillText('待渲染', pl.x, pl.y - fs * .4);
  ctx.font = `500 ${fs}px ${FONT_CN}`; ctx.letterSpacing = '0px';
  const fn = id + '.rgb-alpha.mp4';
  if (ctx.measureText(fn).width > bw - 20) { const cut = fn.lastIndexOf('-', fn.length - 14); ctx.fillText(fn.slice(0, cut), pl.x, pl.y + fs * 1.1); ctx.fillText(fn.slice(cut), pl.x, pl.y + fs * 2.3); }
  else ctx.fillText(fn, pl.x, pl.y + fs * 1.1);
  ctx.restore();
}
const FADE = .2;
function edgeFaded(id, img) {
  const b = PM[id].box, E = [b[0] < .02, b[1] < .02, b[2] > .98, b[3] > .98]; if (!E.some(Boolean)) return img;
  const n = img.width; if (FCV.width !== n) { FCV.width = n; FCV.height = n; }
  FCX.globalCompositeOperation = 'source-over'; FCX.clearRect(0, 0, n, n); FCX.drawImage(img, 0, 0); FCX.globalCompositeOperation = 'destination-out';
  const L = n * FADE, g = (x0, y0, x1, y1) => { const gr = FCX.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); return gr; };
  if (E[0]) { FCX.fillStyle = g(0, 0, L, 0); FCX.fillRect(0, 0, L, n); }
  if (E[1]) { FCX.fillStyle = g(0, 0, 0, L); FCX.fillRect(0, 0, n, L); }
  if (E[2]) { FCX.fillStyle = g(n, 0, n - L, 0); FCX.fillRect(n - L, 0, L, n); }
  if (E[3]) { FCX.fillStyle = g(0, n, 0, n - L); FCX.fillRect(0, n - L, n, L); }
  FCX.globalCompositeOperation = 'source-over'; return FCV;
}
function drawImg(img, cx, cy, size, { alpha = 1, glow = .5, desat = 0, fx = .5, fy = .5 } = {}) {
  const x0 = cx - fx * size, y0 = cy - fy * size;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (glow > 0) { ctx.save(); ctx.filter = 'blur(14px)'; ctx.globalAlpha *= glow; ctx.globalCompositeOperation = 'lighter'; ctx.drawImage(img, x0, y0, size, size); ctx.restore(); }
  if (desat > 0) ctx.filter = `saturate(${1 - desat}) brightness(${1 - desat * .25})`;
  ctx.drawImage(img, x0, y0, size, size); ctx.restore();
}
function slot(id, f, pl, o = {}) { if (has(id)) { drawImg(edgeFaded(id, slotImg(id, f)), pl.x, pl.y, pl.s, { glow: .3, ...o }); return true; } pending(id, pl, o.alpha ?? 1, o.box); return false; }
const loopF = (id, lt, speed = 1) => { const L = slotLen(id); return ((Math.max(0, lt) * 30 * speed) % L + L) % L; };
const pt = (pl, p) => [pl.x + (p[0] - .5) * pl.s, pl.y + (p[1] - .5) * pl.s];
function kpJ(id, f, j) {
  const K = KP[id]; if (!K || !K.joints) return null;
  const fi = clamp(Math.round(f), 0, K.frames.length - 1), k = K.joints.indexOf(j);
  return k < 0 ? null : K.frames[fi][k];
}
function handPt(id, i) {
  const m = PM[id], hs = m && m.hands && m.hands[((Math.floor(i) % m.frames) + m.frames) % m.frames];
  if (!hs || !hs.length) return null;
  return hs.reduce((a, b) => b[1] > a[1] ? b : a);
}
function drive(t, keys, lin = false) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, f0] = keys[i - 1], [t1, f1] = keys[i], k = (t - t0) / Math.max(1e-3, t1 - t0); return lerp(f0, f1, lin ? clamp(k) : ease(k)); }
  return keys[keys.length - 1][1];
}
// EP.05 讲解型素材的 sections（mdia/index.json 没给时的兜底：165 帧：首静 0–14 / 下 15–74 / 停 75–89 / 回 90–149 / 尾静 150–164）
const DEFAULT_SECTIONS = { 'still-in': [0, 14], down: [15, 74], hold: [75, 89], up: [90, 149], 'still-out': [150, 164] };
let MEDIA = {};
function sectionsOf(id) {
  const m = (MEDIA.clips && MEDIA.clips[id]) || MEDIA[id];
  const sec = (m && m.sections) || (PM[id] && PM[id].sections);
  if (sec) { const out = {}; for (const [k, v] of Object.entries(sec)) { const s = Array.isArray(v) ? v : [v.startFrame ?? v.start, v.endFrame ?? v.end]; out[k] = s.map(Number); } return out; }
  const total = has(id) ? slotLen(id) : 165;
  if (total >= 160 && total <= 172) return { ...DEFAULT_SECTIONS };   // EP.05 交付的讲解型素材：165/166 帧
  const f = x => Math.round(x * total);
  return { 'still-in': [0, f(.09) - 1], down: [f(.09), f(.45) - 1], hold: [f(.45), f(.55) - 1], up: [f(.55), f(.91) - 1], 'still-out': [f(.91), total - 1] };
}

// ============================ 位置预设（SHOTS.md §1） ============================
export const PLACES = {
  full: { x: 540, y: 905, w: 980 }, close: { x: 540, y: 905, w: 1250 },
  left: { x: 300, y: 905, w: 560 }, right: { x: 780, y: 905, w: 560 },
  top: { x: 540, y: 760, w: 700 }, bottom: { x: 540, y: 1100, w: 700 },
};
/** place 预设 + scale / dy / dx（dx、dy 是像素微调，SHOTS.md §1 的 dy 对称扩展）*/
export function resolvePlace(spec = {}) {
  const p = PLACES[spec.place] || PLACES.full;
  return {
    x: p.x + (spec.dx || 0),
    y: p.y + (spec.dy || 0),
    s: p.w * (spec.scale == null ? 1 : spec.scale),
  };
}

// ============================ 名字 / 叠加层公共 ============================
const named = (row, key) => (SHOTS && SHOTS.names && SHOTS.names[key]) || {};
function boxesPush(box) { if (CURRENT_BOXES) CURRENT_BOXES.push(box); }
function warn(msg) { if (!WARNINGS.includes(msg)) WARNINGS.push(msg); }

/** 叠加层时间：at / until（不写 until 用所在主镜头的 to） */
function overlaySpan(o, sh) {
  const at = o._atT; const until = o._untilT == null ? sh.toT : o._untilT;
  return { at, until };
}

/** 点解析：关节名 / {joint,frame} / 0..1 坐标 / 关节数组（whenBelow）/ supportHand / 推算点 */
function resolvePoint(asset, pl, spec, frame, o = {}) {
  if (!pl || !asset) return null;
  if (Array.isArray(spec) && spec.length === 2 && typeof spec[0] === 'number' && typeof spec[1] === 'number') {
    return [pl.x + (spec[0] - .5) * pl.s, pl.y + (spec[1] - .5) * pl.s];
  }
  if (spec && typeof spec === 'object' && !Array.isArray(spec) && spec.joint) {
    return resolvePoint(asset, pl, spec.joint, spec.frame == null ? frame : spec.frame, o);
  }
  if (Array.isArray(spec)) {   // 关节数组：whenBelow 时选撑地那只（y 最大）
    const pts = spec.map(j => ({ p: resolvePoint(asset, pl, j, frame, o), kp: kpJ(asset, frame, j) })).filter(x => x.p);
    if (!pts.length) return null;
    const below = pts.filter(x => x.kp && x.kp[1] > (o.whenBelow ?? .7));
    const pool = below.length ? below : pts;
    pool.sort((a, b) => (b.kp ? b.kp[1] : 0) - (a.kp ? a.kp[1] : 0));
    return pool[0].p;
  }
  if (typeof spec !== 'string') return null;
  if (spec === 'supportHand' || spec === 'handSupport') { const h = handPt(asset, frame); return h ? pt(pl, h) : null; }
  const kp = kpJ(asset, frame, spec);
  if (kp) return pt(pl, kp);
  // 推算点 chest / pelvis / neck（S08 卡 5.6 第 1 条）
  const DERIVED = {
    chest: ['leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'],
    pelvis: ['leftHip', 'rightHip'],
    neck: ['leftShoulder', 'rightShoulder'],
  };
  const src = DERIVED[spec];
  if (src) {
    const js = src.map(j => kpJ(asset, frame, j));
    if (js.every(Boolean)) {
      if (spec === 'chest') {
        const sh1 = pt(pl, js[0]), sh2 = pt(pl, js[1]), hp1 = pt(pl, js[2]), hp2 = pt(pl, js[3]);
        const sc = [(sh1[0] + sh2[0]) / 2, (sh1[1] + sh2[1]) / 2], hc = [(hp1[0] + hp2[0]) / 2, (hp1[1] + hp2[1]) / 2];
        return [lerp(sc[0], hc[0], .3), lerp(sc[1], hc[1], .3)];
      }
      const mid = js.reduce((a, j) => [a[0] + j[0] / js.length, a[1] + j[1] / js.length], [0, 0]);
      return pt(pl, mid);
    }
  }
  return null;
}

/** 主镜头播放：play → 当前源帧号。t 为绝对秒，shot 里已带 fromT/toT。 */
function playFrame(t, shot, asset, fromT) {
  const play = shot.play || { mode: 'loop' };
  const mode = play.mode || 'loop';
  if (mode === 'hold') return Number(play.frame || 0);
  if (mode === 'drive') {
    return drive(t, play._keys, play.ease === 'linear');
  }
  if (mode === 'sections') {
    return drive(t, play._keys, true);
  }
  // loop
  const from = fromT == null ? shot.fromT : fromT;
  let phase = 0;   // 秒（已按 speedKeys 积分）
  const keys = play._speedKeys || [];
  let cur = 1, curT = from;
  if (keys.length && t > keys[0][0]) {
    for (let i = 0; i < keys.length; i++) {
      const kt = Math.max(keys[i][0], from);
      if (t <= kt) break;
      const nextT = i + 1 < keys.length ? Math.min(keys[i + 1][0], t) : t;
      if (nextT > kt) phase += (nextT - kt) * cur;
      cur = keys[i][1];
      curT = nextT;
    }
    if (t > curT) phase += (t - curT) * cur;
  } else phase = Math.max(0, t - from) * (play.speed || 1);
  const startFrame = play.startFrame || 0;
  const L = slotLen(asset);
  return ((phase * 30 + startFrame) % L + L) % L;
}

// ============================ 主镜头类型 ============================
function shotAlpha(sh, t) {
  if (sh.fadeIn === false) return 1;
  if (sh._fadeInAt != null) return eOut(prog(t, sh._fadeInAt, sh._fadeInAt + .2));
  return 1;
}
function drawClip(sh, t, row) {
  const pl = resolvePlace(sh._place);
  sh._plByAsset[sh.asset] = pl;
  const f = playFrame(t, sh, sh.asset, sh.fromT);
  sh._fByAsset[sh.asset] = f;
  slot(sh.asset, f, pl, { alpha: shotAlpha(sh, t), glow: sh.glow == null ? .3 : sh.glow });
}
function drawAbCut(sh, t, row) {
  const cut = sh._cutT;
  const plA = resolvePlace(sh._placeA);
  const plB = resolvePlace(sh._placeB);
  sh._plByAsset[sh.assetA] = plA; sh._plByAsset[sh.assetB] = plB;
  const rest = sh.restFrame == null ? 8 : Number(sh.restFrame);
  if (t < cut) {
    plA.s *= 1 + .06 * prog(t, sh.fromT, cut);   // v2.2：A 停在起始静止帧 + 6% 推镜
    sh._fByAsset[sh.assetA] = rest;
    slot(sh.assetA, rest, plA, { alpha: shotAlpha(sh, t) });
  } else {
    const f = playFrame(t, { ...sh, play: sh.playB || { mode: 'hold', frame: rest } }, sh.assetB, cut);
    sh._fByAsset[sh.assetB] = f;
    slot(sh.assetB, f, plB, { alpha: shotAlpha(sh, t) });
  }
}
function drawCompare(sh, t, row) {
  const plW = resolvePlace({ place: 'left', ...sh._placeWrong });
  const plR = resolvePlace({ place: 'right', ...sh._placeRight });
  sh._plByAsset[sh.wrong] = plW; sh._plByAsset[sh.right] = plR;
  const before = sh.before || 'show';
  for (const [side, asset, pl, play, fromT] of [['wrong', sh.wrong, plW, sh.playWrong, sh._wrongFromT], ['right', sh.right, plR, sh.playRight, sh._rightFromT]]) {
    if (!asset) continue;
    const start = fromT == null ? sh.fromT : fromT;
    if (t < start && before === 'hidden') continue;
    const f = play ? playFrame(t, { ...sh, play }, asset, start) : sh._fByAsset[side + 'Frame'] ?? 0;
    sh._fByAsset[asset] = f;
    const dim = t < start && before === 'dim';
    slot(asset, f, pl, dim ? { desat: .85, alpha: .5 } : {});
  }
  const labW = sh.labelWrong == null ? '✗' : sh.labelWrong, labR = sh.labelRight == null ? '✓' : sh.labelRight;
  if (labW) tlabel(labW, plW.x, plW.y + plW.s * .35, C.red, .9, { size: 90 });
  if (labR) tlabel(labR, plR.x, plR.y + plR.s * .35, C.green, .9, { size: 90 });
}
function drawTiles(sh, t, row) {
  const items = (sh.items || []).filter(i => i._atT != null && t >= i._atT - 1e-6);
  const rowTitles = sh.rows || [];
  if (sh.layout === 'grid-2x2') {
    const cellY = [775, 1125], cellX = [380, 700];
    rowTitles.forEach((r, ri) => {
      label(r.title, 110, ri === 0 ? 605 : 968, { size: 40, w: 900, color: C.yellow, align: 'left', ls: 3, alpha: eOut(prog(t, r._atT, r._atT + .25)) });
    });
    items.slice(0, 4).forEach((it, n) => {
      const x = cellX[n % 2], y = cellY[Math.floor(n / 2)];
      const a = eOutBack(prog(t, it._atT, it._atT + .3)); if (a <= 0) return;
      const f = playFrame(t, { ...sh, play: it.play || { mode: 'loop' } }, it.asset, it._atT);
      sh._fByAsset[it.asset] = f;
      clipTile(it.asset, f, x, y, 270, a, colR(it.color, 'yellow'));
      if (it.label) tlabel(expandNames(it.label, row.key), x - 115, y - 98, C.white, clamp(a), { size: 38, align: 'left' });
    });
    return;
  }
  const size = 310, xs = [200, 540, 880];
  items.slice(0, 3).forEach((it, n) => {
    const t0 = it._atT, a = eOutBack(prog(t, t0, t0 + .3)); if (a <= 0) return;
    const f = playFrame(t, { ...sh, play: it.play || { mode: 'loop' } }, it.asset, t0);
    sh._fByAsset[it.asset] = f;
    clipTile(it.asset, f, xs[n], 880, size, a, colR(it.color, 'teal'));
    if (it.label && it.labelAt) chip(expandNames(it.label, row.key), xs[n], 1110, colR(it.color, 'teal'), it._labelAtT ?? t0 + .1, t, { size: 32 });
    else if (it.label) label(expandNames(it.label, row.key), xs[n], 1110, { size: 32, w: 800, color: C.white });
  });
}
function drawSection(sh, t, row) {
  const col = colS(sh.color, 'coral');
  const lt = t - sh.fromT;
  const a = eOut(prog(lt, 0, .15)), k = eOut(prog(lt, .1, .4));
  label(sh.step || '', CX, 760, { size: 96, en: true, color: col, ls: 8, alpha: a });
  slam(expandNames(sh.title, row.key), CX, 930, sh.fromT + .08, t, { size: 150, color: C.white, glow: 0 });
  ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = col; ctx.lineWidth = 8; ctx.shadowColor = col; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.moveTo(CX - 200 * k, 990); ctx.lineTo(CX + 200 * k, 990); ctx.stroke(); ctx.restore();
  boxesPush({ type: 'section', text: expandNames(sh.title, row.key), at: +sh.fromT.toFixed(3), x: CX - 400, y: 830, w: 800, h: 160 });
}
function appFrame(k, lt) { const m = APPM[k]; return APPF[k][Math.min(m.frames - 1, Math.floor(Math.max(0, lt) * m.fps))]; }
function drawApp(sh, t, row) {
  const clips = sh.clips || (sh.appClip ? [{ id: sh.appClip, at: 'start', label: '' }] : []);
  const first = clips[0] || {};
  const seg = [...clips].reverse().find(c => t >= (c._atT ?? sh.fromT)) || first;
  const restT = seg._atT ?? sh.fromT;
  const ctaAt = sh._ctaAtT;
  const pt0 = ctaAt == null ? Infinity : ctaAt;
  if (t < pt0) {   // 手部动画段
    const id = seg.id || sh.appClip;
    if (id && APPF[id]) {
      const lt = t - restT + .1, img = appFrame(id, lt * 1.6), w = 900, h = w * img.height / img.width;
      ctx.save(); ctx.globalAlpha = eOut(prog(t, sh.fromT, sh.fromT + .2)); ctx.drawImage(img, CX - w / 2 + 20, 930 - h / 2, w, h); ctx.restore();
    }
    if (seg.label) topChip(expandNames(seg.label, row.key), restT, t, C.coralR, 60);
    return;
  }
  const a = eOutBack(prog(t, t - .001, t));
  appIconSafe(CX, 820, 300, eOutBack(prog(t, sh._iconAtT ?? sh.fromT, (sh._iconAtT ?? sh.fromT) + .35)));
  if (sh._nameAtT != null && t >= sh._nameAtT) {
    slam(EP.app ? EP.app.name : '', CX, 1080, sh._nameAtT, t, { size: 92, color: C.white });
    label(EP.app ? EP.app.sub : '', CX, 1150, { size: 40, en: true, color: C.coral, ls: 6, alpha: eOut(prog(t, sh._nameAtT + .2, sh._nameAtT + .45)) });
  }
  if (ctaAt != null && t >= ctaAt) topChip(sh.cta || '跟着练 ▶', ctaAt, t, C.coralR, 60);
}
function appIconSafe(cx, cy, size, k, a = 1) {
  if (!IM.icon) return;
  appIcon(cx, cy, size, k, a);
}
function appIcon(cx, cy, size, k, a = 1) {
  if (k <= 0 || a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.scale(k, k);
  ctx.beginPath(); ctx.roundRect(-size / 2, -size / 2, size, size, size * .22);
  ctx.shadowColor = 'rgba(255,107,74,0.45)'; ctx.shadowBlur = size * .2; ctx.fillStyle = '#111'; ctx.fill(); ctx.shadowBlur = 0;
  ctx.save(); ctx.clip(); ctx.drawImage(IM.icon, -size / 2, -size / 2, size, size); ctx.restore();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,0.3)'; ctx.stroke(); ctx.restore();
}

// ============================ 叠加层 ============================
function ovTitle(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t;
  const a = eOut(prog(t, at, at + .18)) * (until ? 1 - prog(t, until - .3, until) : 1);
  if (a <= 0) return;
  const color = colS(o.color, 'coral');
  const size = o.size || 100;
  let x = CX, y = 580, align = 'center';
  if (o.pos === 'mid') { y = 1010; }
  else if (o.pos === 'low') { y = 1500; }
  const s = slam(expandNames(o.text, c.row.key), x, y, at, t, { size, color, glow: o.glow == null ? 24 : o.glow, alpha: a, align, ls: o.ls || 0 });
  const txt = expandNames(o.text, c.row.key);
  ctx.save(); ctx.font = font(s || size, 900); ctx.letterSpacing = (o.ls || 0) + 'px';
  const w = ctx.measureText(txt).width; ctx.restore();
  boxesPush({ type: 'title', text: txt, at: +at.toFixed(3), x: x - w / 2, y: y - (s || size) * .82, w, h: (s || size) * 1.05 });
}
function ovChip(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t;
  if (t < at || (until != null && t > until)) return;
  const color = colR(o.color, o.pos === 'section' ? 'teal' : 'teal');
  const size = o.size || 56;
  const txt = expandNames(o.text, c.row.key);
  if (o.pos === 'section') {
    const w = sectionChip(txt, at, t, color);
    boxesPush({ type: 'chip', text: txt, at: +at.toFixed(3), x: 100, y: 400, w, h: 56, pos: 'section' });
    return;
  }
  let x = CX, y = 545;
  if (o.pos === 'mid') { y = 1125; }
  else if (o.pos === 'low') { y = 1260; }
  if (o.dx) x += o.dx;
  topChipAt(txt, x, y, color, at, t, size);
  ctx.save(); ctx.font = font(size, 900); ctx.letterSpacing = '4px';
  const w = ctx.measureText(txt).width + size * 1.2; ctx.restore();
  boxesPush({ type: 'chip', text: txt, at: +at.toFixed(3), x: x - w / 2, y: y - size * .875, w, h: size * 1.75, pos: o.pos || 'top' });
}
function topChipAt(txt, x, y, color, t0, t, size = 56) { chip(txt, x, y, color, t0, t, { size, fill: .9 }); }
function ovStamp(o, c) {
  const { at } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const size = o.size || 70;
  const [x, y] = o.xy || [300, 1020];
  if (o.style === 'burst') {
    burst(expandNames(o.text, c.row.key), x, y, size * 1.6, at, t, { size: size * .85, rot: o.rot == null ? -.08 : o.rot });
  } else {
    stamp(expandNames(o.text, c.row.key), x, y, colR(o.color), at, t, { size, rot: o.rot == null ? -.2 : o.rot, round: !!o.round });
  }
  boxesPush({ type: 'stamp', text: expandNames(o.text, c.row.key), at: +at.toFixed(3), x: x - size * 1.2, y: y - size * 1.1, w: size * 2.4, h: size * 2.2 });
}
function ovRing(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const asset = assetForOn(o, c.sh);
  const pl = c.sh._plByAsset[asset] || resolvePlace({});
  const f = frameForOn(o, c.sh, asset);
  const p = resolvePoint(asset, pl, o.joint, f, o);
  if (!p) { warn(`${c.row.key}/${asset}: ring 的关节 ${JSON.stringify(o.joint)} 找不到 keypoints（素材没有 keypoints？）`); return; }
  const a = eOut(prog(t, at, at + .3)) * (until ? 1 - prog(t, until - .2, until) : 1);
  const r = o.size || 34;
  wristRing(p, a, t, r, colR(o.color, 'coral'));
  boxesPush({ type: 'ring', text: '', at: +at.toFixed(3), x: p[0] - r, y: p[1] - r, w: r * 2, h: r * 2, joint: o.joint, on: o.on });
}
function ovArcArrow(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const asset = assetForOn(o, c.sh);
  const pl = c.sh._plByAsset[asset] || resolvePlace({});
  const color = colR(o.color, 'coral');
  const a = eOut(prog(t, at, at + .35)) * (until ? 1 - prog(t, until - .3, until) : 1);
  if (a <= 0) return;
  const path = o.path || { joint: 'dumbbellHeadCenter', from: 15, to: 75 };
  const centerJ = Array.isArray(o.joint) ? o.joint[0] : o.joint;
  const fFrom = Number(path.from == null ? 15 : path.from), fTo = Number(path.to == null ? 75 : path.to);
  const h0 = resolvePoint(asset, pl, path.joint, fFrom, o), h1 = resolvePoint(asset, pl, path.joint, fTo, o);
  const c0 = resolvePoint(asset, pl, centerJ, fFrom, o);
  if (!h0 || !h1 || !c0) { warn(`${c.row.key}/${asset}: arc-arrow 的关节/路径找不到 keypoints`); return; }
  const a0 = Math.atan2(h0[1] - c0[1], h0[0] - c0[0]), a1 = Math.atan2(h1[1] - c0[1], h1[0] - c0[0]);
  const r = Math.hypot(h0[0] - c0[0], h0[1] - c0[1]) + 70;
  const k = eOut(prog(t, at, at + .7));
  if (o.dir === 'turn' || o.dir === 'spin') {
    arcArrow(c0, r, a0 + (o.dir === 'spin' ? 0 : a0 * 0), a0 + (a1 - a0) * k, color, a, 10, o.dir === 'spin' ? .4 : 1);
  } else {
    arcArrow(c0, r, a0, a0 + (a1 - a0) * k, color, a, 10);
  }
  const dir = o.dir || 'left';
  const txt = o.label ? expandNames(o.label, c.row.key) : (dir === 'left' ? '往左倒 ←' : dir === 'right' ? '往右倒 →' : dir === 'front' ? '往前压 ↘' : '');
  let lx = null, ly = null;
  if (txt) {
    const al = (dir === 'front' || o.labelAt === 'mid') ? (a0 + a1) / 2 : a1;
    const rl = r + ((dir === 'front' || o.labelAt === 'mid') ? 110 : 40);
    lx = clamp(c0[0] + Math.cos(al) * rl, 230, 850);
    ly = clamp(c0[1] + Math.sin(al) * rl - ((dir === 'front' || o.labelAt === 'mid') ? 0 : 60), 640, 1230);
    tlabel(txt, lx, ly, color, a, { size: 60 });
    boxesPush({ type: 'arc-arrow', text: txt, at: +at.toFixed(3), x: lx - 150, y: ly - 60, w: 300, h: 100, dir });
  } else {
    boxesPush({ type: 'arc-arrow', text: '', at: +at.toFixed(3), x: c0[0] - r - 40, y: c0[1] - r - 40, w: r * 2 + 80, h: r * 2 + 80, dir });
  }
}
function ovLineArrow(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const asset = assetForOn(o, c.sh);
  const pl = c.sh._plByAsset[asset] || resolvePlace({});
  const f = frameForOn(o, c.sh, asset);
  const off = o.offset || [0, 0, 0, 0];
  const p0 = resolvePoint(asset, pl, o.from, f, o), p1 = resolvePoint(asset, pl, o.to, f, o);
  if (!p0 || !p1) { warn(`${c.row.key}/${asset}: line-arrow 的关节/坐标解不出点`); return; }
  const p = [p0[0] + off[0], p0[1] + off[1]], q = [p1[0] + off[2], p1[1] + off[3]];
  const a = eOut(prog(t, at, at + .2)) * (until ? 1 - prog(t, until - .2, until) : 1);
  if (a <= 0) return;
  arrowLine(p, q, colR(o.color, 'coral'), a, o.width || 9);
  if (o.label) tlabel(expandNames(o.label, c.row.key), (p[0] + q[0]) / 2 + 90, (p[1] + q[1]) / 2, colR(o.color, 'coral'), a, { size: 48 });
  boxesPush({ type: 'line-arrow', text: o.label ? expandNames(o.label, c.row.key) : '', at: +at.toFixed(3), x: Math.min(p[0], q[0]) - 20, y: Math.min(p[1], q[1]) - 20, w: Math.abs(q[0] - p[0]) + 40, h: Math.abs(q[1] - p[1]) + 40 });
}
const MUSCLE_REGION = {
  forearm: { joint: 'rightWrist', to: 'rightShoulder', k: .27 },
  shoulder: { joint: 'rightShoulder', to: 'neck', k: .2 },
  serratus: { joint: 'chest', k: 0 },
  core: { joint: 'chest', k: .5 },
  'hip-flexor': { joint: 'leftHip', k: 0 },
  glute: { joint: 'rightHip', k: 0 },
  hamstring: { joint: 'rightHip', k: .6 },
};
function ovMuscle(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const asset = assetForOn(o, c.sh);
  const pl = c.sh._plByAsset[asset] || resolvePlace({});
  const f = frameForOn(o, c.sh, asset);
  let p = null;
  if (o.joint) p = resolvePoint(asset, pl, o.joint, f, o);
  if (!p) {
    const reg = MUSCLE_REGION[o.region] || MUSCLE_REGION.forearm;
    const side = o.side || 'right';
    let j0 = reg.joint, j1 = reg.to;
    if (side === 'left') { j0 = j0.replace('right', 'left'); if (j1) j1 = j1.replace('right', 'left'); }
    const a0 = resolvePoint(asset, pl, j0, f, o), a1 = j1 ? resolvePoint(asset, pl, j1, f, o) : null;
    p = a1 ? [lerp(a0[0], a1[0], reg.k), lerp(a0[1], a1[1], reg.k)] : a0;
  }
  if (!p) { warn(`${c.row.key}/${asset}: muscle 的 ${o.region} 解不出点`); return; }
  const a = eOut(prog(t, at, at + .3)) * (until ? 1 - prog(t, until - .2, until) : 1);
  const r = o.size || 44;
  muscleSpot(p, colR(o.color, 'teal'), a, t, r, -.5);
  if (o.label) callout(expandNames(o.label, c.row.key), p, [270, 800], colR(o.color, 'teal'), a, { size: 54 });
  boxesPush({ type: 'muscle', text: o.label ? expandNames(o.label, c.row.key) : '', at: +at.toFixed(3), x: p[0] - r, y: p[1] - r, w: r * 2, h: r * 2 });
}
function ovChecklist(o, c) {
  const t = c.t;
  const items = (o.items || []).filter(i => i._atT != null && t >= i._atT - 1e-6);
  items.forEach((it, k) => {
    const mark = it.mark === 'ok' ? '✓' : it.mark === 'x' ? '✗' : '？';
    const color = it.mark === 'ok' ? C.greenR : it.mark === 'x' ? C.redR : C.greyR;
    chip(it.text + ' ' + mark, 220, 640 + k * 110, color, it._atT, t, { size: 40 });
  });
}
function ovTempo(o, c) {
  const { at } = overlaySpan(o, c.sh);
  const t = c.t;
  const segs = o.segments || [{ label: '慢下 2 秒', sec: 2 }, { label: '停', sec: .5 }, { label: '慢回 2 秒', sec: 2 }];
  const tot = segs.reduce((s, x) => s + Number(x.sec || 0), 0) || 1;
  const x0 = 140, Wd = 800, el = clamp(t - at, 0, tot);
  const colors = [C.coralR, C.yellowR, C.tealR];
  let x = x0, cum = 0;
  segs.forEach((sg, k) => {
    const w = Wd * Number(sg.sec) / tot;
    const col = colors[k % colors.length];
    const rampT = sg._atT != null ? sg._atT : at + cum;   // 原片用节拍时间点亮（卡里 segments 可分拍给 at）
    const on = el >= cum - .001;
    const ap = eOut(prog(t, rampT - .1, rampT + .15)) * .9 + .1;
    ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = on ? rgba(col, .9) : 'rgba(246,243,238,0.08)'; ctx.strokeStyle = rgba(col, .9); ctx.lineWidth = 3;
    if (on) { ctx.shadowColor = rgba(col, 1); ctx.shadowBlur = 16; }
    ctx.beginPath(); ctx.roundRect(x, 1150, w - 6, 64, 12); ctx.fill(); ctx.stroke(); ctx.restore();
    label(sg.label, x + (w - 6) / 2, 1196, { size: Number(sg.sec) < 1 ? 30 : 38, w: 900, color: on ? STYLE.ink : C.white, ls: 1, alpha: ap });
    x += w; cum += Number(sg.sec);
  });
  const hx = x0 + Wd * el / tot;
  ctx.save(); ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(hx, 1142); ctx.lineTo(hx - 14, 1120); ctx.lineTo(hx + 14, 1120); ctx.closePath(); ctx.fill(); ctx.fillRect(hx - 3, 1142, 6, 80); ctx.restore();
  label(el.toFixed(1) + ' s', 940, 1105, { size: 40, en: true, color: C.teal, align: 'right', ls: 2 });
  boxesPush({ type: 'tempo', text: segs.map(s => s.label).join(' / '), at: +at.toFixed(3), x: x0, y: 1110, w: Wd, h: 110 });
}
function ovQuestion(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const a = eOutBack(prog(t, at, at + .35)) * (until ? 1 - prog(t, until - .2, until) : 1);
  if (a <= 0) return;
  bigQ(o.x == null ? 250 : o.x, o.y == null ? 800 : o.y, o.size || 280, a, t, colS(o.color, 'coral'));
  boxesPush({ type: 'question', text: '？', at: +at.toFixed(3), x: (o.x || 250) - 140, y: (o.y || 800) - 140, w: 280, h: 280 });
}
function ovView(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at || (until != null && t > until)) return;
  const a = eOut(prog(t, at, at + .2));
  sideLabel(expandNames(o.text, c.row.key), 960, 1250, a);
  ctx.save(); ctx.font = font(28, 700); ctx.letterSpacing = '4px';
  const w = ctx.measureText(expandNames(o.text, c.row.key)).width; ctx.restore();
  boxesPush({ type: 'view', text: expandNames(o.text, c.row.key), at: +at.toFixed(3), x: 960 - w, y: 1250 - 34, w, h: 40 });
}
function ovSectionBar(o, c) {
  const { at } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const txt = expandNames(o.text || [o.step, o.title].filter(Boolean).join(' · '), c.row.key);
  const w = sectionChip(txt, at, t, colR(o.color, 'teal'));
  boxesPush({ type: 'sectionBar', text: txt, at: +at.toFixed(3), x: 100, y: 400, w, h: 56 });
}
function ovJointLine(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const asset = assetForOn(o, c.sh);
  const pl = c.sh._plByAsset[asset] || resolvePlace({});
  const f = frameForOn(o, c.sh, asset);
  const joints = o.joints || [];
  const ps = joints.map(j => resolvePoint(asset, pl, j, f, o)).filter(Boolean);
  if (ps.length < 2) { warn(`${c.row.key}/${asset}: joint-line 的 joints 解不出 2 个点`); return; }
  const a = eOut(prog(t, at, at + .3)) * (until ? 1 - prog(t, until - .2, until) : 1);
  const bend = o.bend || 0;
  const mid = [(ps[0][0] + ps[ps.length - 1][0]) / 2, (ps[0][1] + ps[ps.length - 1][1]) / 2 + bend];
  ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = rgba(colR(o.color, 'teal'), .95); ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = rgba(colR(o.color, 'teal'), 1); ctx.shadowBlur = 20;
  ctx.beginPath(); ctx.moveTo(...ps[0]);
  if (ps.length === 2) ctx.quadraticCurveTo(mid[0], mid[1], ...ps[1]);
  else { for (let i = 1; i < ps.length - 1; i++) ctx.lineTo(...ps[i]); ctx.lineTo(...ps[ps.length - 1]); }
  ctx.stroke(); ctx.restore();
  boxesPush({ type: 'joint-line', text: '', at: +at.toFixed(3), x: Math.min(...ps.map(p => p[0])), y: Math.min(...ps.map(p => p[1])), w: Math.abs(ps[0][0] - ps[ps.length - 1][0]), h: Math.abs(ps[0][1] - ps[ps.length - 1][1]) });
}
function ovMark(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const asset = assetForOn(o, c.sh);
  const pl = c.sh._plByAsset[asset] || resolvePlace({});
  const f = frameForOn(o, c.sh, asset);
  const p = resolvePoint(asset, pl, o.joint, f, o); if (!p) return;
  const a = eOut(prog(t, at, at + .25)) * (until ? 1 - prog(t, until - .2, until) : 1);
  const isX = (o.mark || 'x') === 'x';
  tlabel(isX ? '✗' : '✓', p[0], p[1], isX ? C.red : C.green, a, { size: o.size || 72 });
  boxesPush({ type: 'mark', text: isX ? '✗' : '✓', at: +at.toFixed(3), x: p[0] - 50, y: p[1] - 70, w: 100, h: 100 });
}
function ovTimer(o, c) {
  const { at, until } = overlaySpan(o, c.sh);
  const t = c.t; if (t < at) return;
  const a = eOut(prog(t, at, at + .3)) * (until ? 1 - prog(t, until - .2, until) : 1);
  const k = ease(prog(t, at, (until || c.sh.toT) - .1));
  ring(165, 655, 66, k, colR(o.color, 'teal'), a, 9);
  const val = o.value == null ? '' : String(o.value);
  ctx.save(); ctx.globalAlpha = a;
  ctx.font = /[\u4e00-\u9fff]/.test(val) ? font(38, 900) : fontEN(52); ctx.fillStyle = C.white; ctx.textAlign = 'center'; ctx.letterSpacing = '1px';
  ctx.fillText(val, 165, 668);
  if (o.unit) { ctx.font = font(26, 800); ctx.fillStyle = colS(o.color, 'teal'); ctx.letterSpacing = '1px'; ctx.textAlign = 'left'; ctx.fillText(o.unit, 248, 666); }
  ctx.restore();
  boxesPush({ type: 'timer', text: val + (o.unit || ''), at: +at.toFixed(3), x: 99, y: 589, w: 200, h: 132 });
}

const OVERLAY_FN = {
  title: ovTitle, chip: ovChip, stamp: ovStamp, ring: ovRing, 'arc-arrow': ovArcArrow, 'line-arrow': ovLineArrow,
  muscle: ovMuscle, checklist: ovChecklist, tempo: ovTempo, question: ovQuestion, view: ovView,
  sectionBar: ovSectionBar, 'joint-line': ovJointLine, mark: ovMark, timer: ovTimer,
};
function assetForOn(o, sh) {
  if (o.on === 'A') return sh.assetA;
  if (o.on === 'B') return sh.assetB;
  if (o.on === 'wrong') return sh.wrong;
  if (o.on === 'right') return sh.right;
  return sh.asset || sh.assetB || sh.assetA || (sh.items && sh.items[0] && sh.items[0].asset);
}
function frameForOn(o, sh, asset) {
  if (o.frame != null) return Number(o.frame);
  if (asset === sh.assetB) return sh._fByAsset[sh.assetB] ?? 0;
  if (asset === sh.assetA) return sh._fByAsset[sh.assetA] ?? (sh.restFrame == null ? 8 : sh.restFrame);
  return sh._fByAsset[asset] ?? 0;
}

// ============================ shots.json 预处理（时间写法 → 秒 + 名字展开） ============================
function shotContext(row) {
  const span = S[row.key];
  const beats = (B[row.key] || []).slice();
  return { key: row.key, start: span[0], end: span[1], beats };
}
function resolvePlay(play, keyCtx, errors, where) {
  if (!play) return null;
  const out = { ...play };
  if (play.mode === 'drive' || play.mode === 'sections') {
    const keys = play.mode === 'drive' ? (play.keys || []) : null;
    if (play.mode === 'drive') {
      out._keys = [];
      for (const k of keys) {
        const r = resolveTimeExpr(k[0], keyCtx);
        if (!r.ok) { errors.push(`${where}: play.key ${k[0]} → ${r.error}`); continue; }
        out._keys.push([r.t, Number(k[1])]);
      }
    } else out._keys = null;   // 运行时按 sections 生成
  }
  if (play.speedKeys) {
    out._speedKeys = [];
    for (const k of play.speedKeys) {
      const r = resolveTimeExpr(k[0], keyCtx);
      if (!r.ok) { errors.push(`${where}: speedKeys ${k[0]} → ${r.error}`); continue; }
      out._speedKeys.push([r.t, Number(k[1])]);
    }
  }
  return out;
}
function prepareShot(sh, row, keyCtx, errors) {
  const where = `${row.key}/${sh.type || '?'}`;
  const out = {
    ...sh,
    _plByAsset: {}, _fByAsset: {},
    _place: sh.place || sh.placeRef || undefined,
  };
  const fromR = resolveTimeExpr(sh.from == null ? 'start' : sh.from, keyCtx);
  const toR = resolveTimeExpr(sh.to == null ? 'end' : sh.to, keyCtx);
  if (!fromR.ok) errors.push(`${where}: from → ${fromR.error}`);
  if (!toR.ok) errors.push(`${where}: to → ${toR.error}`);
  out.fromT = fromR.ok ? fromR.t : keyCtx.start;
  out.toT = toR.ok ? toR.t : keyCtx.end;
  if (out.toT <= out.fromT) errors.push(`${where}: to (${out.toT}) 不晚于 from (${out.fromT})`);
  // ab-cut 切点（Hark 清单 3）：S07 卡结构 tl-zh.json 有 cuts[key].tc 就以它为准；没有才回退 shots.json 的 cut 写法并 warn。
  const tlCut = sh.type === 'ab-cut' ? Number(TL && TL.cuts && TL.cuts[row.key] && TL.cuts[row.key].tc) : NaN;
  if (Number.isFinite(tlCut)) {
    out._cutT = tlCut;
    if (sh.cut != null) {
      const r = resolveTimeExpr(sh.cut, keyCtx);
      if (r.ok && Math.abs(r.t - tlCut) > 1 / FPS + 1e-6) warn(`${where}: shots.cut=${r.t.toFixed(3)} 与 tl-zh.json cuts.${row.key}.tc=${tlCut.toFixed(3)} 不一致，按 S07 切点渲染`);
    }
  } else if (sh.cut != null) {
    const r = resolveTimeExpr(sh.cut, keyCtx);
    if (!r.ok) errors.push(`${where}: cut → ${r.error}`);
    out._cutT = r.ok ? r.t : out.fromT;
    if (sh.type === 'ab-cut') warn(`${where}: tl-zh.json 没有 cuts.${row.key}.tc，ab-cut 回退用 shots.cut=${sh.cut}（先跑 S07 重算时间线）`);
  }
  // place
  out._place = { place: sh.place || 'full', scale: sh.scale, dy: sh.dy, dx: sh.dx };
  out._placeA = { place: 'full', ...(sh.placeA || {}), ...(sh.placeA ? {} : { scale: sh.scale, dy: sh.dy, dx: sh.dx }) };
  out._placeB = { place: 'full', ...(sh.placeB || {}) };
  out._placeWrong = sh.placeWrong || {};
  out._placeRight = sh.placeRight || {};
  out.restFrame = sh.restFrame == null ? 8 : sh.restFrame;
  // play
  out.play = resolvePlay(sh.play, keyCtx, errors, where);
  out.playB = resolvePlay(sh.playB, keyCtx, errors, where + '.playB');
  out.playWrong = resolvePlay(sh.playWrong, keyCtx, errors, where + '.playWrong');
  out.playRight = resolvePlay(sh.playRight, keyCtx, errors, where + '.playRight');
  // sections 模式：把分段换成线性 drive 键（下/停/回 的真实速度一轮）
  const toSectionsDrive = (play, assetId, atExpr) => {
    if (!play || play.mode !== 'sections') return;
    const at = atExpr == null ? out.fromT : (resolveTimeExpr(atExpr, keyCtx).t ?? out.fromT);
    const secs = sectionsOf(assetId);
    const order = play.order || ['down', 'hold', 'up'];
    const keys = []; let tt = at;
    const first = secs[order[0]];
    if (!first || order.some(o => !secs[o])) { errors.push(`${where}: sections order ${order.join('/')} 在素材 ${assetId} 的分段里找不到`); play._keys = [[at, 0]]; return; }
    keys.push([tt, first[0]]);
    order.forEach((name, i) => {
      const sg = secs[name];
      const dur = (sg[1] - sg[0] + 1) / FPS;
      tt += dur;
      if (i === order.length - 1) keys.push([tt, sg[1] + 1]);
      else keys.push([tt, secs[order[i + 1]][0]]);
    });
    play._keys = keys;
  };
  toSectionsDrive(out.play, sh.asset || (sh.items && sh.items[0] && sh.items[0].asset), sh.play && sh.play.at);
  toSectionsDrive(out.playB, sh.assetB, sh.playB && sh.playB.at);
  // 叠加层时间
  out.overlays = (sh.overlays || []).map((o, i) => {
    const ow = `${where}.${o.type || '?'}`;
    const atR = resolveTimeExpr(o.at == null ? 'start' : o.at, keyCtx);
    if (!atR.ok) errors.push(`${ow}: at → ${atR.error}`);
    const unR = o.until == null ? null : resolveTimeExpr(o.until, keyCtx);
    if (unR && !unR.ok) errors.push(`${ow}: until → ${unR.error}`);
    return { ...o, _atT: atR.ok ? atR.t : out.fromT, _untilT: unR && unR.ok ? unR.t : null, _index: i };
  });
  // tempo 的分段 / checklist 的逐行可以有各自的 at（原片按节拍点亮）
  for (const o of out.overlays) {
    if (o.type === 'tempo' && Array.isArray(o.segments)) {
      o.segments = o.segments.map(sg => {
        if (sg.at == null) return sg;
        const r = resolveTimeExpr(sg.at, keyCtx);
        if (!r.ok) { errors.push(`${where}.tempo.segment: ${sg.at} → ${r.error}`); return sg; }
        return { ...sg, _atT: r.t };
      });
    }
    if (o.type === 'checklist' && Array.isArray(o.items)) {
      o.items = o.items.map(it => {
        if (it.at == null) return it;
        const r = resolveTimeExpr(it.at, keyCtx);
        if (!r.ok) { errors.push(`${where}.checklist.item: ${it.at} → ${r.error}`); return it; }
        return { ...it, _atT: r.t };
      });
    }
  }
  // items / rows / app.clips / tempo.segments 的时间
  out.items = (sh.items || []).map(it => {
    const r = it.at == null ? { ok: true, t: out.fromT } : resolveTimeExpr(it.at, keyCtx);
    if (!r.ok) errors.push(`${where}.items.${it.asset}: at → ${r.error}`);
    const lr = it.labelAt == null ? null : resolveTimeExpr(it.labelAt, keyCtx);
    if (lr && !lr.ok) errors.push(`${where}.items.${it.asset}: labelAt → ${lr.error}`);
    return { ...it, _atT: r.ok ? r.t : out.fromT, _labelAtT: lr && lr.ok ? lr.t : null };
  });
  out.rows = (sh.rows || []).map(r0 => {
    const r = resolveTimeExpr(r0.at == null ? 'start' : r0.at, keyCtx);
    if (!r.ok) errors.push(`${where}.rows: ${r0.at} → ${r.error}`);
    return { ...r0, _atT: r.ok ? r.t : out.fromT };
  });
  out.clips = (sh.clips || []).map(cl => {
    const r = resolveTimeExpr(cl.at == null ? 'start' : cl.at, keyCtx);
    if (!r.ok) errors.push(`${where}.clips.${cl.id}: ${cl.at} → ${r.error}`);
    return { ...cl, _atT: r.ok ? r.t : out.fromT };
  });
  const appT = (field) => { if (sh[field] == null) return null; const r = resolveTimeExpr(sh[field], keyCtx); if (!r.ok) { errors.push(`${where}.${field}: ${r.error}`); return null; } return r.t; };
  out._iconAtT = appT('iconAt'); out._nameAtT = appT('nameAt'); out._ctaAtT = appT('ctaAt');
  // 叠加层顺序：按 at 稳定排序（like 原片按代码顺序；at 相同时保序）
  out.overlays.sort((a, b) => (a._atT - b._atT) || (a._index - b._index));
  return out;
}
function prepareShots(shotsDoc, errors) {
  const rows = [];
  const keys = Array.isArray(shotsDoc.keys) ? shotsDoc.keys : [];
  for (const row of keys) {
    if (!row || !row.key) { errors.push('shots.keys 里有一项没有 key'); continue; }
    const span = S[row.key];
    if (!Array.isArray(span) || !Number.isFinite(span[0])) { errors.push(`key ${row.key} 不在时间线里`); continue; }
    const keyCtx = { key: row.key, start: span[0], end: span[1], beats: (B[row.key] || []) };
    const shots = (row.shots || []).map(sh => prepareShot(sh, row, keyCtx, errors));
    // 主镜头首尾相接检查（S08「覆盖」口径，误差 ≤ 1/30 s）
    const tol = 1 / FPS + 1e-6;
    if (shots.length) {
      if (Math.abs(shots[0].fromT - keyCtx.start) > tol) errors.push(`${row.key}: 第一个主镜头从 ${shots[0].fromT.toFixed(3)}s 开始，场景从 ${keyCtx.start.toFixed(3)}s`);
      if (Math.abs(shots[shots.length - 1].toT - keyCtx.end) > tol) errors.push(`${row.key}: 最后一个主镜头到 ${shots[shots.length - 1].toT.toFixed(3)}s，场景到 ${keyCtx.end.toFixed(3)}s`);
      for (let i = 1; i < shots.length; i++) if (Math.abs(shots[i - 1].toT - shots[i].fromT) > tol) errors.push(`${row.key}: 主镜头 ${shots[i - 1].toT.toFixed(3)} 和 ${shots[i].fromT.toFixed(3)} 没接上`);
    } else errors.push(`${row.key}: 没有主镜头`);
    rows.push({ key: row.key, shots, context: keyCtx, ...(row._dir && typeof row._dir === 'object' ? { dir: row._dir } : {}) });
  }
  return rows;
}

// ============================ 成片导演（director.json → shots 行 _dir，Hark 2026-12-09） ============================
// 只有 shots.json 里有 `_dir` 的行才走这里；一行都没有 = 原画法（默认模板/旧项目像素不变）。
// 运动原语（真实实现）：
//   构图 layout：boxed-center 居中框 / full-bleed 满屏+字幕底条+角标页头 / split 上半关键词卡+下半素材 / poster 超大关键词+素材缩小偏右
//   镜头 camera：push-in / pull-out（ken-burns 推拉）、pan-left / pan-right（平移）、drift-up（上移）；amount 0–0.3
//   入场 enter：fade / pop（弹入）/ slide-up；退场 exit：fade
//   字幕 captionAnim：static（原 slam）/ pop（逐字弹出）/ typewriter（打字+光标）/ punch（关键词放大高亮，在强调时刻再弹一下）
//   强调 emphasis：zoom（画面放大回弹）/ shake（抖动）/ flash（闪白），时间点 = 配音里关键词的时刻
//   转场 transition（到下一镜）：cut / slide（新镜从右推入、旧镜推出）/ zoom-dissolve（旧镜放大淡出、新镜缩放淡入）
//   装饰 decor：sticker（斜贴圆角标签，文字=关键词）/ texture（程序纹理：noise / paper / concrete，look.texture 选）/ block（斜色块）/ outline（素材描边框+错位阴影）
export const DIRECTOR_CAPS = {
  layouts: ['boxed-center', 'full-bleed', 'split', 'poster'],
  cameras: ['none', 'push-in', 'pull-out', 'pan-left', 'pan-right', 'drift-up'],
  enters: ['none', 'fade', 'pop', 'slide-up'], exits: ['none', 'fade'],
  captions: ['static', 'pop', 'typewriter', 'punch'], emphasis: ['zoom', 'shake', 'flash'],
  transitions: ['cut', 'slide', 'zoom-dissolve'], decor: ['sticker', 'texture', 'block', 'outline'],
};
let LOOK = {};
let ANY_DIR = false;
const TEXTURES = {};
const LAYOUT_BOX = {
  'boxed-center': { x: 540, y: 905, k: 1 },
  'full-bleed': { x: 540, y: 930, k: 1.55 },
  split: { x: 540, y: 1270, k: .62 },
  poster: { x: 770, y: 1250, k: .52 },
};
const LAYOUT_CAP = {
  'boxed-center': null,
  'full-bleed': { y: 1650, k: 1, bar: true },
  split: { y: 1730, k: .86, bar: false },
  poster: { y: 1760, k: .8, bar: true },
};
function rowIndexAt(t) {
  let idx = -1;
  for (let i = 0; i < ROWS.length; i++) { const sp = S[ROWS[i].key]; if (Array.isArray(sp) && t >= sp[0] - 1e-6) idx = i; }
  return idx;
}
const rowByKey = (k) => ROWS.find(r => r.key === k);
function makeTexture(kind) {
  if (TEXTURES[kind]) return TEXTURES[kind];
  const w = 270, h = 480, c = document.createElement('canvas'); c.width = w; c.height = h;
  const o = c.getContext('2d'), d = o.createImageData(w, h);
  // 值噪声（多倍频），只靠 hash，确定性
  const vn = (x, y, sc, seed) => {
    const xi = Math.floor(x / sc), yi = Math.floor(y / sc), fx = x / sc - xi, fy = y / sc - yi;
    const r = (a, b) => hash(a * 57.3 + b * 131.7 + seed);
    const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    return lerp(lerp(r(xi, yi), r(xi + 1, yi), sx), lerp(r(xi, yi + 1), r(xi + 1, yi + 1), sx), sy);
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; let v = 255, a = 0, r = 255, g = 255, b = 255;
    if (kind === 'concrete') {
      const n = vn(x, y, 40, 1) * .55 + vn(x, y, 12, 2) * .3 + vn(x, y, 3, 3) * .15;
      const speck = hash(x * 13.1 + y * 7.7) > .985 ? .35 : 0;
      a = clamp((n - .35) * .5 + speck); v = n > .55 ? 235 : 120;
      if (n < .3) { v = 0; a = (.3 - n) * 1.2; }
      r = g = b = v;
    } else if (kind === 'paper') {
      const n = vn(x, y, 60, 4) * .6 + vn(x, y, 6, 5) * .4;
      const fiber = Math.abs(Math.sin((x * .9 + y * .35) * .7 + vn(x, y, 20, 6) * 9)) > .985 ? .22 : 0;
      a = clamp(.04 + (n - .4) * .25 + fiber); r = 255; g = 236; b = 200;
    } else {
      const n = hash(x * 3.7 + y * 91.3);
      a = n * .16; v = n > .5 ? 255 : 0; r = g = b = v;
    }
    d.data[i] = r; d.data[i + 1] = g; d.data[i + 2] = b; d.data[i + 3] = Math.round(clamp(a) * 255);
  }
  o.putImageData(d, 0, 0);
  if (kind === 'concrete') {   // 几道裂纹
    o.strokeStyle = 'rgba(0,0,0,0.45)'; o.lineWidth = 1;
    for (let k = 0; k < 5; k++) { let x = hash(k * 9.1) * w, y = hash(k * 4.3) * h; o.beginPath(); o.moveTo(x, y); for (let j = 0; j < 12; j++) { x += (hash(k * 31 + j) - .5) * 30; y += hash(k * 17 + j) * 18; o.lineTo(x, y); } o.stroke(); }
  }
  TEXTURES[kind] = c; return c;
}
function drawTexture(alpha = 1) {
  const kind = ['noise', 'paper', 'concrete'].includes(LOOK.texture) ? LOOK.texture : 'concrete';
  ctx.save(); ctx.globalAlpha = alpha; ctx.imageSmoothingEnabled = true; ctx.drawImage(makeTexture(kind), 0, 0, W, H); ctx.restore();
}
function emphasisAt(d, t) {
  let zoom = 0, sx = 0, sy = 0, flash = 0;
  for (const e of (d && d.emphasis) || []) {
    const x = t - e.t; if (x < 0 || x > .5) continue;
    if (e.kind === 'zoom') zoom = Math.max(zoom, .14 * Math.sin(Math.PI * clamp(x / .45)) * (x < .45 ? 1 : 0));
    else if (e.kind === 'shake') { const k = (1 - x / .5) * 22; sx += (hash(Math.floor(t * 60) * 3.1) - .5) * k * 2; sy += (hash(Math.floor(t * 60) * 7.9) - .5) * k * 2; }
    else if (e.kind === 'flash') flash = Math.max(flash, .4 * (1 - clamp(x / .22)));
  }
  return { zoom, sx, sy, flash };
}
/** 一个导演镜头的画面层（构图 + 运动 + 入退场 + 装饰），不含字幕/页头。 */
function drawDirectedRow(row, t, tx = {}) {
  const d = row.dir || { layout: 'boxed-center', camera: { move: 'none' }, enter: 'none', exit: 'none', decor: [] };
  const sp = S[row.key], s0 = sp[0], s1 = sp[1], dur = Math.max(.1, s1 - s0), lt = t - s0, p = clamp(lt / dur);
  const layout = LAYOUT_BOX[d.layout] ? d.layout : 'boxed-center';
  const M = LAYOUT_BOX[layout], decor = d.decor || [];
  ctx.save();
  ctx.globalAlpha *= tx.alpha == null ? 1 : tx.alpha;
  if (tx.dx || tx.scale) { ctx.translate(540 + (tx.dx || 0), 960); ctx.scale(tx.scale || 1, tx.scale || 1); ctx.translate(-540, -960); }
  // 入场 / 退场
  let ea = 1, ek = 1, ey = 0;
  if (d.enter === 'fade') ea = eOut(prog(lt, 0, .3));
  else if (d.enter === 'pop') { ek = lerp(.55, 1, eOutBack(prog(lt, 0, .38))); ea = clamp(lt / .1); }
  else if (d.enter === 'slide-up') { ey = (1 - eOut(prog(lt, 0, .38))) * 300; ea = eOut(prog(lt, 0, .25)); }
  if (d.exit === 'fade') ea *= 1 - prog(t, s1 - .25, s1);
  ctx.globalAlpha *= ea;
  // 镜头运动（ken-burns / 平移）
  const cam = d.camera || {}, am = Number(cam.amount || 0), ep = ease(p);
  let kc = 1, px = 0, py = 0;
  if (cam.move === 'push-in') kc = 1 + am * ep;
  else if (cam.move === 'pull-out') kc = 1 + am * (1 - ep);
  else if (cam.move === 'pan-left') px = am * 900 * (.5 - ep);
  else if (cam.move === 'pan-right') px = am * 900 * (ep - .5);
  else if (cam.move === 'drift-up') py = am * 700 * (.5 - ep);
  const em = emphasisAt(d, t);
  const accentR = colR(STYLE.header && STYLE.header.accent, 'coral');
  // 背景装饰：色块
  if (decor.includes('block')) {
    const k = eOut(prog(lt, 0, .3));
    ctx.save(); ctx.fillStyle = rgba(accentR, .88);
    if (layout === 'poster') { ctx.translate(-40, 470); ctx.rotate(-.07); ctx.fillRect(-60, 0, (W + 200) * k, 420); }
    else if (layout === 'split') { ctx.translate(0, 322); ctx.rotate(-.03); ctx.fillRect(-60, 0, (W + 160) * k, 22); ctx.fillRect(-60, 498, (W + 160) * k, 22); }
    else { ctx.translate(-40, 1180); ctx.rotate(-.08); ctx.fillRect(-60, 0, (W + 200) * k, 230); }
    ctx.restore();
  }
  // 分屏上半关键词卡
  if (layout === 'split') {
    const k = eOut(prog(lt, 0, .3));
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * -60);
    ctx.fillStyle = rgba(BG_R, .72); ctx.beginPath(); ctx.roundRect(70, 330, 940, 470, 28); ctx.fill();
    ctx.strokeStyle = rgba(accentR, .9); ctx.lineWidth = 4; ctx.stroke();
    ctx.fillStyle = rgba(accentR, 1); ctx.fillRect(70, 330, 14, 470);
    ctx.restore();
    label(EP.title || '', 540, 410, { size: 34, w: 700, color: C.dim, ls: 4, alpha: k });
    const pt0 = d.point || '';
    if (pt0) slam(pt0, 540, 640, s0 + .08, t, { size: 150, maxW: 840, color: colS(STYLE.caption && STYLE.caption.hotColor, 'coral'), glow: 18, ls: 6 });
  }
  // 素材层：构图 × 镜头运动 × 入场 × 强调
  ctx.save();
  ctx.translate(M.x + px + em.sx, M.y + py + ey + em.sy);
  const kk = M.k * kc * ek * (1 + em.zoom);
  ctx.scale(kk, kk); ctx.translate(-540, -905);
  for (const sh of row.shots) {
    const tt = clamp(t, sh.fromT, sh.toT);
    if (tx.freeze ? true : (t >= sh.fromT - 1e-6 && t <= sh.toT + 1e-6)) drawShot(sh, tx.freeze ? Math.min(tt, s1 - 1e-3) : t, row);
  }
  if (decor.includes('outline')) {
    const k = eOut(prog(lt, .05, .35));
    ctx.save(); ctx.lineWidth = 10 / Math.max(.3, kk) * 1.2; const col = colR(STYLE.frame && STYLE.frame.color, 'teal');
    ctx.strokeStyle = rgba(accentR, .9 * k); ctx.strokeRect(540 - 410 + 22, 905 - 440 + 22, 820, 880);
    ctx.strokeStyle = rgba(col, k); ctx.strokeRect(540 - 410, 905 - 440, 820, 880); ctx.restore();
  }
  ctx.restore();
  // 大字报：超大关键词（左上占半屏，逐行砸入）
  if (layout === 'poster') {
    const text = d.point || '';
    const chars = [...text], nLines = Math.max(1, Math.ceil(chars.length / 4)), per = Math.max(1, Math.ceil(chars.length / nLines));
    const lines = []; for (let i = 0; i < chars.length; i += per) lines.push(chars.slice(i, i + per).join(''));
    const size = lines.length > 2 ? 170 : 220;
    lines.slice(0, 3).forEach((ln, i) => {
      const col = decor.includes('block') ? C.white : (i % 2 ? C.white : colS(STYLE.caption && STYLE.caption.hotColor, 'coral'));
      slam(ln, 90, 700 + i * size * 1.02 - (lines.length > 1 ? size * .35 : 0), s0 + .06 + i * .1, t, { size, maxW: 920, color: col, align: 'left', ls: 2, glow: 0 });
    });
  }
  // 贴纸标签
  if (decor.includes('sticker') && d.point) {
    const k = eOutBack(prog(lt, .15, .45));
    if (k > 0) {
      const sx = layout === 'poster' ? 300 : 790, sy = layout === 'split' ? 1010 : layout === 'poster' ? 1360 : 470;
      ctx.save(); ctx.translate(sx, sy); ctx.rotate(.13 + .02 * Math.sin(t * 3)); ctx.scale(k, k);
      ctx.font = font(54, 900); ctx.letterSpacing = '3px';
      const tw = ctx.measureText(d.point).width, w = tw + 70, h = 98;
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; ctx.beginPath(); ctx.roundRect(-w / 2 + 10, -h / 2 + 12, w, h, 26); ctx.fill();
      ctx.fillStyle = C.yellow; ctx.beginPath(); ctx.roundRect(-w / 2, -h / 2, w, h, 26); ctx.fill();
      ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
      ctx.fillStyle = STYLE.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(d.point, 0, 4);
      ctx.restore();
    }
  }
  ctx.restore();
}
/** 导演字幕：按镜的 captionAnim / 构图画（行没有 _dir → 原画法）。 */
function captionsDirected(t) {
  for (const sub of TL.subs || []) {
    const [raw, a, b, key] = sub;
    if (t < a || t > b + .12) continue;
    const row = key ? rowByKey(key) : ROWS[rowIndexAt(a + 1e-3)];
    const d = row && row.dir;
    if (!d) { captionPlain(raw, a, b, t); continue; }
    const lay = LAYOUT_CAP[d.layout] || null;
    const CS = STYLE.caption || {};
    const out = 1 - prog(t, b, b + .12);
    const str = raw.replace(/[，。,.：:；;、…]+$/u, '');
    const capY = lay ? lay.y : Number(CS.y ?? 1400);
    let size = Number(CS.size ?? 88) * (lay ? lay.k : 1);
    ctx.save(); ctx.font = font(size); ctx.letterSpacing = '4px';
    while (ctx.measureText(str).width > MAXW + 60 && size > 40) { size -= 3; ctx.font = font(size); }
    ctx.restore();
    // 底条
    if (lay && lay.bar) {
      ctx.save(); ctx.globalAlpha = out * clamp((t - a) / .08);
      ctx.fillStyle = rgba(BG_R, .86); ctx.fillRect(0, capY - size * 1.15, W, size * 1.75);
      ctx.fillStyle = colS(CS.hotColor, 'coral'); ctx.fillRect(0, capY - size * 1.15, 16, size * 1.75); ctx.restore();
    } else {
      ctx.save(); ctx.globalAlpha = Number(CS.band ?? .6) * out * clamp((t - a) / .08);
      const bg = ctx.createLinearGradient(0, capY - size * 1.45, 0, capY + size * .6);
      bg.addColorStop(0, rgba(BG_R, 0)); bg.addColorStop(.35, rgba(BG_R, 0.9)); bg.addColorStop(1, rgba(BG_R, 0.9));
      ctx.fillStyle = bg; ctx.fillRect(0, capY - size * 1.45, W, size * 2.05); ctx.restore();
    }
    const color = colS(CS.color, 'white'), hotColor = colS(CS.hotColor, 'coral');
    const anim = d.captionAnim || 'static';
    if (anim === 'static') { slam(str, CX, capY, a, t, { size, maxW: MAXW + 60, color: HOT.test(str) ? hotColor : color, alpha: out, ls: 4 }); continue; }
    const chars = [...str], n = Math.max(1, chars.length);
    // 强调词所在字下标
    const hotIdx = new Set(); let hotT = null;
    for (const e of (d.emphasis || [])) { const w = e.word || ''; const at = w ? str.indexOf(w) : -1; if (at >= 0) { for (let i = 0; i < [...w].length; i++) hotIdx.add([...str.slice(0, at)].length + i); if (hotT == null) hotT = e.t; } }
    if (!hotIdx.size && d.point) { const at = str.indexOf(d.point); if (at >= 0) for (let i = 0; i < [...d.point].length; i++) hotIdx.add([...str.slice(0, at)].length + i); }
    const big = anim === 'punch' ? 1.32 : 1;
    ctx.save(); ctx.letterSpacing = '0px';
    const sizes = chars.map((_, i) => hotIdx.has(i) ? size * big : size);
    const widths = chars.map((ch, i) => { ctx.font = font(sizes[i]); return ctx.measureText(ch).width + 4; });
    const total = widths.reduce((x, y) => x + y, 0);
    let x = CX - total / 2;
    const step = anim === 'typewriter' ? Math.min(.08, (b - a) * .7 / n) : Math.min(.06, (b - a) * .5 / n);
    let lastX = x;
    for (let i = 0; i < n; i++) {
      const ch = chars[i], w = widths[i], t0 = a + i * step, lt = t - t0;
      const isHot = hotIdx.has(i);
      let k = 1, al = out;
      if (anim === 'pop') { if (lt < 0) { x += w; continue; } k = eOutBack(prog(lt, 0, .2)); al *= clamp(lt / .06); }
      else if (anim === 'typewriter') { if (lt < 0) { x += w; continue; } }
      else if (anim === 'punch') {
        al *= clamp((t - a) / .1);
        if (isHot) { const te = hotT != null && hotT >= a - .05 && hotT <= b ? hotT : a + .08; const x2 = t - te; k = x2 < 0 ? .9 : 1 + .35 * Math.max(0, 1 - x2 / .3) * Math.sin(Math.PI * clamp(x2 / .3)); }
      }
      ctx.save(); ctx.globalAlpha *= al; ctx.translate(x + w / 2, capY); ctx.scale(k, k);
      ctx.font = font(sizes[i]); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
      if (isHot) { ctx.shadowColor = hotColor; ctx.shadowBlur = 18; }
      ctx.lineJoin = 'round'; ctx.lineWidth = 8; ctx.strokeStyle = rgba(BG_R, .85); ctx.strokeText(ch, 0, 0);
      ctx.fillStyle = isHot ? hotColor : color; ctx.fillText(ch, 0, 0);
      ctx.restore();
      x += w; lastX = x;
    }
    if (anim === 'typewriter' && t < b && Math.floor(t * 3) % 2 === 0) { ctx.fillStyle = hotColor; ctx.globalAlpha = out; ctx.fillRect(lastX + 6, capY - size * .8, 8, size * .9); }
    ctx.restore();
  }
}
/** 导演页头：居中框/分屏用原页头；满屏/大字报缩成左上角标。 */
function headerDirected(t, a, row) {
  const layout = row && row.dir && row.dir.layout;
  if (!layout || layout === 'boxed-center' || layout === 'split') { header(t, a); return; }
  if (a <= 0) return;
  const HS = STYLE.header || {};
  ctx.save(); ctx.globalAlpha = a; ctx.font = `800 26px ${FONT_CN}`; ctx.letterSpacing = '3px';
  const series = HS.series || EP.series || '', ep = EP.ep || '';
  const w1 = ctx.measureText(series).width; ctx.font = fontEN(28); const w2 = ctx.measureText(ep).width;
  const w = w1 + w2 + 64;
  ctx.fillStyle = rgba(BG_R, .7); ctx.beginPath(); ctx.roundRect(48, 70, w, 58, 29); ctx.fill();
  ctx.fillStyle = colS(HS.seriesColor, 'teal'); ctx.font = `800 26px ${FONT_CN}`; ctx.textAlign = 'left'; ctx.fillText(series, 72, 108);
  ctx.fillStyle = colS(HS.epColor, 'coral'); ctx.font = fontEN(28); ctx.fillText(ep, 72 + w1 + 16, 109);
  ctx.restore();
}
/** 导演模式整帧。 */
function renderDirected(t) {
  background(t);
  const i = rowIndexAt(t), row = ROWS[i];
  if ((row && row.dir && (row.dir.decor || []).includes('texture')) || (LOOK.texture && LOOK.texture !== 'none' && row && row.dir)) drawTexture(1);
  const im = impact(t);
  ctx.save();
  if (im > 0) { const a = im * 18; ctx.translate((hash(Math.floor(t * 60)) - .5) * a, (hash(Math.floor(t * 60) + 7) - .5) * a); }
  fixedBrandIntro(t);
  if (row && !(Array.isArray(S.tag) && row.key === 'tag')) {
    const prev = ROWS[i - 1], sp = S[row.key], lt = t - sp[0];
    const tr = prev && prev.dir ? prev.dir.transition : 'cut';
    const D = tr === 'slide' ? .32 : tr === 'zoom-dissolve' ? .42 : 0;
    if (prev && D > 0 && lt < D) {
      const k = ease(lt / D);
      if (tr === 'slide') { drawDirectedRow(prev, t, { dx: -k * W, freeze: true }); drawDirectedRow(row, t, { dx: (1 - k) * W }); }
      else { drawDirectedRow(prev, t, { scale: 1 + .18 * k, alpha: 1 - k, freeze: true }); drawDirectedRow(row, t, { scale: .9 + .1 * k, alpha: k }); }
    } else drawDirectedRow(row, t);
  }
  fixedTag(t);
  captionsDirected(t);
  ctx.restore();
  headerDirected(t, Array.isArray(S.tag) ? (t < S.tag[0] ? 1 : 1 - prog(t, S.tag[0], S.tag[0] + .25)) : 1, row);
  finish(t);
  const em = row && row.dir ? emphasisAt(row.dir, t) : null;
  if (em && em.flash > 0) { ctx.fillStyle = `rgba(255,250,240,${em.flash})`; ctx.fillRect(0, 0, W, H); }
  const fo = prog(t, DURATION - .3, DURATION);
  if (fo > 0) { ctx.fillStyle = `rgba(0,0,0,${fo})`; ctx.fillRect(0, 0, W, H); }
  return CURRENT_BOXES;
}

// ============================ 每帧渲染 ============================
function buildImpacts() {
  const L = [{ t: 0.03, k: .9 }];
  for (const [key, bs] of Object.entries(B)) (bs || []).forEach((b, i) => L.push({ t: b, k: i === 0 ? .75 : .35 }));
  IMPACTS = L.sort((a, b) => a.t - b.t);
}
function impact(t) { let s = 0; for (const m of IMPACTS) { const d = t - m.t; if (d >= 0 && d < .3) s = Math.max(s, m.k * Math.pow(1 - d / .3, 2)); } return s; }

/** 片尾 Tag（固定层；EP.05 原 sceneTag 原样搬） */
function fixedTag(t) {
  if (!Array.isArray(S.tag) || t < S.tag[0] - .02) return;
  const s0 = S.tag[0], lt = t - s0;
  ctx.save(); ctx.globalAlpha = eOut(prog(lt, 0, .2)); ctx.fillStyle = rgba(BG_R, 0.82); ctx.fillRect(0, 0, W, H); ctx.restore();
  if (IM.icon) appIcon(CX, 690, 300, eOutBack(prog(lt, 0, .3)));
  slam(EP.app ? EP.app.name : '', CX, 975, s0 + .1, t, { size: 104, color: C.white, maxW: 800 });
  label(EP.app ? EP.app.sub : '', CX, 1045, { size: 40, en: true, color: C.coral, ls: 6, alpha: eOut(prog(lt, .25, .5)) });
  const h = 96;
  const items = ((EP.app && EP.app.badges) || []).map((b, k) => ({ img: IM['badge' + k], w: h * b.ratio }));
  const gap = 36, tot = items.reduce((s, i) => s + i.w, 0) + gap * Math.max(0, items.length - 1);
  let x = CX - tot / 2;
  items.forEach((it, k) => {
    const kk = eOutBack(prog(lt, .35 + k * .12, .65 + k * .12));
    if (kk > 0 && it.img) { ctx.save(); ctx.globalAlpha = clamp((lt - .35 - k * .12) / .08); ctx.translate(x + it.w / 2, 1150); ctx.scale(kk, kk); ctx.drawImage(it.img, -it.w / 2, -h / 2, it.w, h); ctx.restore(); }
    x += it.w + gap;
  });
  label(EP.credit || '', CX, 1530, { size: 22, w: 400, color: 'rgba(246,243,238,0.5)', ls: 0, alpha: eOut(prog(lt, .6, 1)) });
}
/** 钩子段 b0 之前的片头字（原 sceneHook 里画，S08 卡当固定层） */
function fixedBrandIntro(t) {
  if (!Array.isArray(S.hook) || S.hook[0] > .05 || !Array.isArray(B.hook) || !B.hook.length) return;
  const bs0 = B.hook[0];
  if (t >= bs0 + .05) return;
  const a = 1 - prog(t, bs0 - .15, bs0 + .05);
  const BS = STYLE.brand || {};
  if (BS.on === false) return;
  label(BS.kicker == null ? 'BREAKING' : String(BS.kicker), CX, 560, { size: 120, en: true, color: colS(BS.color, 'coral'), ls: 10, alpha: a * eOut(prog(t, 0, .12)) });
  label((BS.sub ? String(BS.sub) + ' · ' : '') + EP.ep, CX, 640, { size: 46, w: 800, color: C.white, ls: 8, alpha: a * eOut(prog(t, .05, .15)) });
}

function drawShot(sh, t, row) {
  const t0 = performanceNow();
  const ctxInfo = { t, sh, row };
  switch (sh.type) {
    case 'clip': drawClip(sh, t, row); break;
    case 'ab-cut': drawAbCut(sh, t, row); break;
    case 'compare': drawCompare(sh, t, row); break;
    case 'tiles': drawTiles(sh, t, row); break;
    case 'section': drawSection(sh, t, row); break;
    case 'app': drawApp(sh, t, row); break;
    default: warn(`不认识的主镜头类型 ${sh.type}`); return;
  }
  for (const o of sh.overlays || []) {
    const at = o._atT, until = o._untilT == null ? sh.toT : o._untilT;
    if (t < at - 1e-6 || t > until + 1e-6) continue;
    const fn = OVERLAY_FN[o.type];
    if (!fn) { warn(`不认识的叠加类型 ${o.type}`); continue; }
    fn(o, ctxInfo);
  }
  void t0;
}
function performanceNow() { return typeof performance !== 'undefined' ? performance.now() : 0; }

/** 渲染第 t 秒（只依赖 t）。返回本帧叠加层外框。 */
export function renderAt(t) {
  if (!ctx) throw new Error('shots-engine 未 boot()');
  CURRENT_BOXES = [];
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (ANY_DIR) return renderDirected(t);
  background(t);
  const im = impact(t);
  ctx.save();
  if (im > 0) { const a = im * 18; ctx.translate((hash(Math.floor(t * 60)) - .5) * a, (hash(Math.floor(t * 60) + 7) - .5) * a); }
  fixedBrandIntro(t);
  for (const row of ROWS) {
    if (!inS(t, row.key)) continue;
    for (const sh of row.shots) if (t >= sh.fromT - 1e-6 && t <= sh.toT + 1e-6) drawShot(sh, t, row);
  }
  fixedTag(t);
  captions(t);
  ctx.restore();
  header(t, Array.isArray(S.tag) ? (t < S.tag[0] ? 1 : 1 - prog(t, S.tag[0], S.tag[0] + .25)) : 1);
  finish(t);
  const fo = prog(t, DURATION - .3, DURATION);
  if (fo > 0) { ctx.fillStyle = `rgba(0,0,0,${fo})`; ctx.fillRect(0, 0, W, H); }
  return CURRENT_BOXES;
}

/** 本帧叠加层/文字层外框（供 boxes.json / S09 几何检查） */
export function boxesAt(t) { return renderAt(t).slice(); }
export function frameJPEG(t, q = 0.93) { renderAt(t); return cv.toDataURL('image/jpeg', q); }
export function framePNG(t) { renderAt(t); return cv.toDataURL('image/png'); }
export function engineInfo() {
  return { fps: FPS, width: W, height: H, duration: DURATION, warnings: WARNINGS.slice(), rows: ROWS.map(r => ({ key: r.key, start: r.context.start, end: r.context.end, shots: r.shots.length })) };
}
export function getWarnings() { return WARNINGS.slice(); }

// ============================ 加载 ============================
async function fetchJson(url) { const r = await fetch(url); if (!r.ok) throw new Error(`404 ${url}`); return r.json(); }
function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = () => rej(src); i.src = src; }); }
function collectAssets(doc) {
  const ids = new Set();
  const add = (a) => { if (typeof a === 'string' && a) ids.add(a); };
  for (const row of doc.keys || []) for (const sh of row.shots || []) {
    for (const f of ['asset', 'assetA', 'assetB', 'wrong', 'right', 'appClip']) add(sh[f]);
    for (const it of sh.items || []) add(it.asset);
    for (const cl of sh.clips || []) add(cl.id);
  }
  return ids;
}
const pad3 = n => String(n).padStart(3, '0');

/**
 * boot：加载 episode.json + 时间线 + shots.json + 素材，之后 renderAt(t) 可用。
 * opts: { data:'/src/', episode, timeline, shots, assets }（相对页面的 URL；默认 data+episode.json / data+assets/）
 */
export async function boot(opts = {}) {
  const params = opts.params instanceof URLSearchParams ? opts.params : (typeof URLSearchParams !== 'undefined' ? new URLSearchParams(opts.search || '') : new URLSearchParams());
  const pick = (k) => params.get(k) || opts[k];
  DATA_ROOT = pick('data') || '';
  const dataRoot = DATA_ROOT.endsWith('/') || DATA_ROOT === '' ? DATA_ROOT : DATA_ROOT + '/';
  // 绝对路径（以 / 开头）原样用；否则相对 dataRoot
  const abs = (u) => /^(https?:)?\/\//.test(u) || u.startsWith('/') ? u : dataRoot + String(u).replace(/^\.\//, '');
  ASSET_ROOT = pick('assets') || dataRoot + 'assets/';
  if (!ASSET_ROOT.endsWith('/')) ASSET_ROOT += '/';
  const epUrl = abs(pick('episode') || 'episode.json');
  const tlUrl = abs(pick('timeline') || 'assets/tl-zh.json');
  const shotsUrl = abs(pick('shots') || 'shots.json');

  cv = document.getElementById('c');
  if (!cv) throw new Error('缺少 <canvas id="c">');
  ctx = cv.getContext('2d');
  FCV = document.createElement('canvas'); FCX = FCV.getContext('2d');

  TL = await fetchJson(tlUrl);
  EP = await fetchJson(epUrl);
  SHOTS = (opts.shotsDoc || await fetchJson(shotsUrl));
  S = new Proxy(TL.scenes || {}, { get: (target, key) => (key in target ? target[key] : [Infinity, Infinity]) });
  B = TL.beats || {}; DURATION = TL.duration || 70;
  for (const k of Object.keys(PM)) delete PM[k];
  for (const k of Object.keys(POSE)) delete POSE[k];
  for (const k of Object.keys(KP)) delete KP[k];
  for (const k of Object.keys(SLOTS)) delete SLOTS[k];
  for (const k of Object.keys(SLOT)) delete SLOT[k];
  for (const k of Object.keys(APPM)) delete APPM[k];
  for (const k of Object.keys(APPF)) delete APPF[k];
  for (const k of Object.keys(IM)) delete IM[k];
  WARNINGS = []; CURRENT_BOXES = [];
  try { MEDIA = await fetchJson(abs(pick('media') || 'assets/media-index.json')); } catch { MEDIA = {}; }
  // 风格包：assets/style.json（项目所选模板写进来）< shots.json 的 style < boot 传入的 opts.style
  let styleDoc = null;
  try { styleDoc = await fetchJson(`${ASSET_ROOT}style.json`); } catch { styleDoc = null; }
  applyStyle(mergeStyle(mergeStyle(styleDoc && styleDoc.style ? styleDoc.style : (styleDoc || {}), SHOTS && SHOTS.style), opts.style));
  LOOK = (styleDoc && styleDoc.look && typeof styleDoc.look === 'object') ? styleDoc.look : {};

  const poseUrl = abs(pick('pose') || 'assets/pose.json');
  const poseDoc = await fetchJson(poseUrl);
  Object.assign(PM, poseDoc.actions || {});

  const assets = collectAssets(SHOTS);
  const ps = [];
  // 只加载 shots 用到的素材帧（大项目也能只渲一段）
  for (const id of assets) {
    if (!PM[id]) continue;
    POSE[id] = [];
    for (let i = 0; i < PM[id].frames; i++) ps.push(loadImg(`${ASSET_ROOT}pose/${id}/${pad3(i)}.webp`).then(im => POSE[id][i] = im).catch(() => {}));
  }
  // keypoints
  for (const id of assets) ps.push(fetchJson(`${ASSET_ROOT}kp-${id}.json`).then(j => { if (j) KP[id] = j; }).catch(() => {}));
  // slots（可替换素材，slot 优先于 pose；缺失时用 pose 或占位框）
  try {
    const slotsDoc = await fetchJson(`${ASSET_ROOT}slots.json`);
    Object.assign(SLOTS, slotsDoc || {});
    for (const [id, m] of Object.entries(SLOTS)) {
      SLOT[id] = [];
      for (let i = 0; i < m.frames; i++) ps.push(loadImg(`${ASSET_ROOT}slots/${id}/${pad3(i)}.webp`).then(im => SLOT[id][i] = im).catch(() => {}));
    }
  } catch { }
  // App 引导素材 + 图标/badges（缺失不致命：Tag 只剩文字）
  if (assets.has('flex') || assets.has('ext') || EP.app) {
    try {
      const appM = await fetchJson(`${ASSET_ROOT}app.json`).catch(() => null);
      if (appM) {
        Object.assign(APPM, appM);
        for (const [k, m] of Object.entries(APPM)) {
          APPF[k] = [];
          for (let i = 0; i < m.frames; i++) ps.push(loadImg(`${ASSET_ROOT}app/${k}/${pad3(i)}.webp`).then(im => APPF[k][i] = im).catch(() => {}));
        }
      }
    } catch { }
  }
  if (EP.app) {
    if (EP.app.icon) ps.push(loadImg(`${ASSET_ROOT}${EP.app.icon}`).then(i => IM.icon = i).catch(() => {}));
    (EP.app.badges || []).forEach((b, k) => ps.push(loadImg(`${ASSET_ROOT}${b.file}`).then(i => IM['badge' + k] = i).catch(() => {})));
  }
  // 字体（@font-face 在 HTML 里不好写死路径，这里用 FontFace API 指到素材目录）
  if (typeof FontFace !== 'undefined' && document.fonts) {
    try {
      const wp = new FontFace('WP', `url(${ASSET_ROOT}font.woff2)`, { weight: '100 900' });
      const an = new FontFace('AN', `url(${ASSET_ROOT}anton.woff2)`, { weight: '400' });
      await Promise.all([wp.load(), an.load()]);
      document.fonts.add(wp); document.fonts.add(an);
    } catch { }
  }
  await Promise.all(ps);
  if (document.fonts && document.fonts.load) {
    try { await document.fonts.load('900 40px WP'); await document.fonts.load('600 40px WP'); await document.fonts.load('400 40px AN'); } catch { }
    if (FONT_CN !== 'WP' || FONT_EN !== 'AN') { try { await document.fonts.load(`900 40px ${FONT_CN}`, '中文'); await document.fonts.load(`400 40px ${FONT_EN}`); } catch { } }
  }
  makeGrain();
  buildImpacts();

  const errors = [];
  // 时间线上的 key 必须都有镜头（tag 固定层除外；_partial 时只要求写了的那几段）
  ROWS = prepareShots(SHOTS, errors);
  ANY_DIR = ROWS.some(r => r.dir);
  if (!SHOTS._partial) {
    for (const k of Object.keys(TL.scenes || {})) {
      if (k === 'tag') continue;
      if (!ROWS.some(r => r.key === k)) errors.push(`时间线里的 ${k} 没有写镜头`);
    }
  }
  const api = {
    version: 1, renderAt, boxesAt, applyStyle, currentStyle, frameJPEG, framePNG, engineInfo, getWarnings, errors,
    parseTimeExpr, resolveTimeExpr, expandNames, resolvePlace, PLACES, DIRECTOR_CAPS, directed: () => ANY_DIR,
    rendererTime: 0,
  };
  window.__shotEngine = api;
  window.DURATION = DURATION;
  window.FPS = FPS;
  api.errors = errors;
  if (errors.length) console.warn('[shots-engine] shots.json 有 ' + errors.length + ' 处问题：\n' + errors.join('\n'));
  renderAt(0);
  return api;
}
