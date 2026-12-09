// 摘自 breaking-sci/ep05-wrist/src/index.html（EP.05 zh v2.2，只读摘录）。行号为原文件行号。
// ---- 叠加点读 keypoints、drive、edgeFaded、anchor（309-364）
const CL = k => EP.clips[k];
const pt = (pl, p) => [pl.x + (p[0] - .5) * pl.s, pl.y + (p[1] - .5) * pl.s];
function seqImg(id, i) { const m = PM[id]; return POSE[id][((Math.floor(i) % m.frames) + m.frames) % m.frames]; }
function seqAt(id, lt, speed = 1) { return Math.floor(Math.max(0, lt) * PM[id].fps * speed); }
function seqFig(id, i, pl, o = {}) { drawImg(seqImg(id, i), pl.x, pl.y, pl.s, { glow: .3, ...o }); }
function handPt(id, i) { const m = PM[id], hs = m.hands && m.hands[((Math.floor(i) % m.frames) + m.frames) % m.frames]; if (!hs || !hs.length) return null; return hs.reduce((a, b) => b[1] > a[1] ? b : a); }
function kpJ(id, f, j) { const K = KP[id]; if (!K) return null; const fi = clamp(Math.round(f), 0, K.frames.length - 1), k = K.joints.indexOf(j); return k < 0 ? null : K.frames[fi][k]; }
const mixP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
function drive(t, keys, lin = false) {   // [[time, frame], ...] -> frame, eased (or linear) between keys, held outside
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, f0] = keys[i - 1], [t1, f1] = keys[i], k = (t - t0) / Math.max(1e-3, t1 - t0); return lerp(f0, f1, lin ? clamp(k) : ease(k)); }
  return keys[keys.length - 1][1];
}

// ---- render-machine slots ----
const has = id => !!(id && PM[id] && POSE[id] && POSE[id].length);
const slotLen = id => has(id) ? PM[id].frames * PM[id].step : 165;            // length in 30 fps source frames
function slotImg(id, f) { const m = PM[id]; return POSE[id][clamp(Math.round(f / m.step), 0, m.frames - 1)]; }
function pending(id, pl, a = 1, { w = .78, h = .86 } = {}) {   // dark box + small 「待渲染」 text (no drawing)
  if (a <= 0) return;
  const bw = pl.s * w, bh = pl.s * h, x0 = pl.x - bw / 2, y0 = pl.y - bh / 2;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = 'rgba(14,16,19,0.92)'; ctx.beginPath(); ctx.roundRect(x0, y0, bw, bh, 18); ctx.fill();
  ctx.strokeStyle = 'rgba(246,243,238,0.14)'; ctx.lineWidth = 2; ctx.setLineDash([10, 10]); ctx.stroke(); ctx.setLineDash([]);
  const fs = bw < 400 ? 18 : 24; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(246,243,238,0.5)';
  ctx.font = `700 ${fs + 4}px WP`; ctx.letterSpacing = '2px'; ctx.fillText('待渲染', pl.x, pl.y - fs * .4);
  ctx.font = `500 ${fs}px WP`; ctx.letterSpacing = '0px';
  const fn = id + '.rgb-alpha.mp4';
  if (ctx.measureText(fn).width > bw - 20) { const cut = fn.lastIndexOf('-', fn.length - 14); ctx.fillText(fn.slice(0, cut), pl.x, pl.y + fs * 1.1); ctx.fillText(fn.slice(cut), pl.x, pl.y + fs * 2.3); }
  else ctx.fillText(fn, pl.x, pl.y + fs * 1.1);
  ctx.restore();
}
// v2.2 (real clips): a subject cut by the clip's frame edge (B close-ups, setup push-in, broom B) would show a hard line mid-screen,
// so those edges fade to transparent over FADE of the frame (only edges the clip's box actually touches).
const FADE = .2, FCV = document.createElement('canvas'), FCX = FCV.getContext('2d');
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
function slot(id, f, pl, o = {}) { if (has(id)) { drawImg(edgeFaded(id, slotImg(id, f)), pl.x, pl.y, pl.s, { glow: .3, ...o }); return true; } pending(id, pl, o.alpha ?? 1, o.box); return false; }
const loopF = (id, lt, speed = 1) => { const L = slotLen(id); return ((Math.max(0, lt) * 30 * speed) % L + L) % L; };
function anchor(id, f, pl, name, { pend = false } = {}) {   // overlay point: keypoints (wrist) > episode.json anchors > null; null while the slot is missing unless pend
  if (!has(id) && !pend) return null;
  if (name === 'wrist' && has(id)) { const k = kpJ(id, f, 'rightWrist') || kpJ(id, f, 'wrist'); if (k) return pt(pl, k); }
  if (name === 'head' && has(id)) { const k = kpJ(id, f, 'dumbbellHeadCenter') || kpJ(id, f, 'broomHeadCenter'); if (k) return pt(pl, k); }
  if ((name === 'handLow' || name === 'handHigh') && has(id) && KP[id]) {   // broom-slide: fist before / after the slide (index.json 滑手 15-59)
    const k = kpJ(id, name === 'handLow' ? 15 : 59, 'rightWrist'); if (k) return pt(pl, k); }
  const A = (EP.anchors || {})[id]; return A && A[name] ? pt(pl, A[name]) : null;
}

// ---- sceneHook（461-493）
// HOOK: 倒立 -> 定格 -> Flare (continuous loops) -> 全身的重量 (down arrows) -> 压在哪？ -> 手腕 (Flare drops to slow motion, ring on the planted hand)
// beats: 0 倒立 1 定格 2 Flare 3 全身的重量 4 最后都压在哪？ 5 手腕. Optional render-machine slots hook-handstand / hook-freeze / hook-flare replace the promo loops.
const HPL = { handstand: { x: 540, y: 900, s: 760 }, sidehold: { x: 560, y: 930, s: 700 }, thomas: { x: 560, y: 880, s: 900 } };
function hookFig(n, lt, pl, o = {}) {   // n = 0 handstand, 1 freeze, 2 flare; returns supporting-hand point or null
  const sid = (CL('hookSlots') || [])[n];
  if (has(sid)) { const f = loopF(sid, lt, o.speed || 1); slot(sid, f, pl, o); return anchor(sid, f, pl, 'wrist'); }
  const id = CL(['hookA', 'hookB', 'hookC'][n]), i = Math.floor(Math.max(0, lt) * PM[id].fps * (o.speed || 1)); seqFig(id, i, pl, o);
  const h = handPt(id, i); return h ? pt(pl, h) : null;
}
function sceneHook(t) {
  if (!inS(t, 'hook')) return;
  const bs = B.hook, i = lastBeat(t, 'hook'), pz = 1 + impact(t) * .04;
  if (t < bs[0] + .05) {
    const a = 1 - prog(t, bs[0] - .15, bs[0] + .05);
    label('BREAKING', CX, 560, { size: 120, en: true, color: C.coral, ls: 10, alpha: a * eOut(prog(t, 0, .12)) });
    label('科普 · ' + EP.ep, CX, 640, { size: 46, w: 800, color: C.white, ls: 8, alpha: a * eOut(prog(t, .05, .15)) });
  }
  const names = ['倒立', '定格', 'Flare'];
  if (i <= 0) { const pl = { ...HPL.handstand, s: HPL.handstand.s * pz }; const h = hookFig(0, t, pl, { alpha: eOut(prog(t, bs[0] - .1, bs[0] + .1)) }); wristRing(h, eOut(prog(t, bs[0] + .2, bs[0] + .4)), t, 30); }
  else if (i === 1) { const pl = { ...HPL.sidehold, s: HPL.sidehold.s * pz }; const h = hookFig(1, t - bs[1], pl); wristRing(h, eOut(prog(t, bs[1] + .15, bs[1] + .35)), t, 30); }
  else {
    const pl = { ...HPL.thomas, s: HPL.thomas.s * pz };
    // real speed until 手腕, then slow motion (0.3x) - never a freeze frame
    const lt = Math.min(t, bs[5]) - bs[2] + Math.max(0, t - bs[5]) * .3;
    const h = hookFig(2, lt, pl);
    if (i === 3) { for (const [dx, d] of [[-120, 0], [0, .15], [120, .3]]) { const bob = 14 * Math.sin(t * 7 + d * 9), a = eOut(prog(t, bs[3] + d * .5, bs[3] + d * .5 + .2));
      arrowLine([pl.x + dx, 600 + bob], [pl.x + dx, 700 + bob], C.coralR, a, 9); }
      topChip('全身的重量', bs[3], t); }
    if (i === 4) bigQ(250, 800, 280, eOutBack(prog(t, bs[4] + .1, bs[4] + .45)), t);
    if (i >= 5 && h) { const a = clamp(eOutBack(prog(t, bs[5], bs[5] + .3))); wristRing(h, a, t, 44); tlabel('手腕', 260, 760, C.coral, a, { size: 110 }); }
  }
  if (i >= 0 && i <= 2) topChip(names[i], bs[i], t, i === 2 ? C.coralR : C.yellowR, 64);
}

// ---- sceneSetup / dirArrow / sceneEx / sceneDose（584-660）
// SETUP: setup-A (start pose, camera pushes in from full body to forearm / hand / dumbbell) stretched over the line (~0.8x) so the close-up lands on
// 只动手腕; the five cues are keyword chips. beats: 0 前臂搭稳 1 手腕伸出边沿 2 握住握把 3 重的一头朝上 4 只动手腕
function sceneSetup(t) {
  if (!inS(t, 'setup')) return;
  const [s0] = S.setup, bs = B.setup, i = lastBeat(t, 'setup'), id = CL('setup'), pl = EP.exPlace.A;
  sectionChip('准备 · 起始姿势', s0, t, C.tealR);
  const L = slotLen(id), f = drive(t, [[s0, 0], [bs[4] + .3, L - 1]], true);
  slot(id, f, pl, { alpha: eOut(prog(t, s0, s0 + .2)) });
  const cues = [['前臂搭稳', C.tealR], ['手腕伸出边沿', C.coralR], ['握住握把', C.yellowR], ['重的一头朝上', C.coralR]];
  if (i >= 0 && i <= 3) topChip(cues[i][0], bs[i], t, cues[i][1], 58);
  const head = anchor(id, f, pl, 'head');
  if (i === 3 && head) { const bob = 10 * Math.sin(t * 6); arrowLine([head[0] + 130, head[1] + 70 + bob], [head[0] + 130, head[1] - 60 + bob], C.coralR, eOut(prog(t, bs[3], bs[3] + .25)), 9); }
  if (i >= 4) { wristRing(anchor(id, f, pl, 'wrist'), eOut(prog(t, bs[4], bs[4] + .25)), t, 46); stamp('只动手腕', 820, 470, C.coralR, bs[4] + .05, t, { size: 64, rot: -.06 }); }
}

// EXERCISES: A (3/4 full body) plays at real speed on the intro words, cut to B close-up when the move starts; B is frame-driven to the voice:
// down from 慢慢 / 手腕往前压下去 to 再回来 / 再抬回来, short hold, back up (timeline MINAFTER keeps the scene open until it is back).
// beats (v2.2, all three): 0 第N个 1 standard name 2 慢慢往左/右倒下去 | 手腕慢慢往前压下去 3 再回来 | 再抬回来
// v2.2 pacing: A holds only ~1.5–1.8 s (cut tc = max(s0 + 1.5, name beat + 0.8), never later than the down beat); B cuts in on the same rest pose
// and starts moving 0.2 s after the cut, reaching the bottom on 再回来 / 再抬回来 (a slower, continuous ~2.2 s down instead of a 4 s static A).
// v2.1 (开哥): titles use the standard exercise name; 往左倒 ← / 往右倒 → / 往前压 ↘ are only direction hints drawn on the clip.
// B cameras: pronation = behind the right shoulder, weighted end falls to screen LEFT; supination = same camera, falls screen RIGHT;
// wrist-lever = right-side level profile, NOT flipped: forearm points screen RIGHT, weighted end presses forward to screen LOWER-RIGHT (开哥 21:14).
function dirArrow(dir, id, pl, w, a, k) {   // v2.2: arc around the wrist through the dumbbell head's real path (kp f15 -> f75), drawn just outside the head
  if (!w || a <= 0) return;
  const h0 = anchor(id, 15, pl, 'head'), h1 = anchor(id, 75, pl, 'head'), c0 = anchor(id, 15, pl, 'wrist');
  const txt = dir === 'left' ? '往左倒 ←' : dir === 'right' ? '往右倒 →' : '往前压 ↘';
  if (!h0 || !h1 || !c0) return;
  const a0 = Math.atan2(h0[1] - c0[1], h0[0] - c0[0]), a1 = Math.atan2(h1[1] - c0[1], h1[0] - c0[0]);
  const r = Math.hypot(h0[0] - c0[0], h0[1] - c0[1]) + 70;
  arcArrow(c0, r, a0, a0 + (a1 - a0) * k, C.coralR, a, 10);
  const al = dir === 'front' ? (a0 + a1) / 2 : a1, rl = r + (dir === 'front' ? 110 : 40);   // front: label outside the arc's middle, clear of the pressed head
  const lx = clamp(c0[0] + Math.cos(al) * rl, 230, 850), ly = clamp(c0[1] + Math.sin(al) * rl - (dir === 'front' ? 0 : 60), 640, 1230);
  tlabel(txt, lx, ly, C.coral, a, { size: 60 });
}
function sceneEx(t, key) {
  if (!inS(t, key)) return;
  const [s0, s1] = S[key], bs = B[key], i = lastBeat(t, key), ex = EP.clips[key], n = +key.slice(2), dir = ex.dir;
  const bDown = bs[2], bBack = bs[3], tc = Math.min(bDown - .15, Math.max(s0 + 1.5, bs[1] + .8));
  const useB = t >= tc, pl = { ...EP.exPlace[useB ? 'B' : 'A'] }; pl.s *= 1 + impact(t) * .02;
  sectionChip(`STEP ${n}/3 · ${ex.name}`, s0, t, [C.coralR, C.tealR, C.yellowR][n - 1]);
  if (!useB) {
    const f = 8; pl.s *= 1 + .06 * prog(t, s0, tc); slot(ex.A, f, pl);   // v2.2: rest pose, push-in; B starts from the same rest pose
    if (i <= 1) slam(ex.name, CX, 580, bs[1], t, { size: 100, color: C.coral, glow: 24 });
    sideLabel('斜前 · 全身', 960, 1250, 1);
    return;
  }
  const f = drive(t, [[tc + .2, 15], [bBack - .1, 75], [bBack + .25, 90], [Math.min(s1 - .1, bBack + 2.0), 150]]);
  slot(ex.B, f, pl);
  if (i <= 1 && t < tc + .6) slam(ex.name, CX, 580, bs[1], t, { size: 100, color: C.coral, glow: 24, alpha: 1 - prog(t, tc + .3, tc + .6) });   // v2.2: name carries over the early cut, then clears the close-up
  const w = anchor(ex.B, f, pl, 'wrist', { pend: true }), tb = bBack - .1, a = eOut(prog(t, tb - .7, tb - .35)) * (1 - prog(t, bBack + .5, bBack + .8));
  dirArrow(dir, ex.B, pl, w, a, eOut(prog(t, tb - .7, tb)));
  if (has(ex.B)) wristRing(w, eOut(prog(t, tc + .2, tc + .5)), t, 34);
  if (t >= bBack - .05) topChip(key === 'ex3' ? '再抬回来' : '再回来', bBack, t, C.tealR, 56);
  sideLabel(dir === 'front' ? '右侧 · 正侧面' : '右肩后方 · 近景', 960, 1250, 1);
}

// DOSE: pronation B one full round at REAL speed (down 2 s, hold 0.5 s, up 2 s from the first word) + 2 / 0.5 / 2 s tempo bar with a playhead
// beats: 0 都是慢下两秒 1 停半秒 2 慢回两秒
function sceneDose(t) {
  if (!inS(t, 'dose')) return;
  const [s0] = S.dose, bs = B.dose, b0 = bs[0], id = CL('dose');
  sectionChip('节奏 · 每一下', s0, t, C.tealR);
  const f = drive(t, [[b0, 15], [b0 + 2, 75], [b0 + 2.5, 90], [b0 + 4.5, 150]], true), pl = { ...EP.exPlace.B, y: 820, s: EP.exPlace.B.s * .86 };
  slot(id, f, pl, { box: { w: .78, h: .7 } });
  wristRing(anchor(id, f, pl, 'wrist'), eOut(prog(t, s0, s0 + .3)), t, 30);
  const x0 = 140, Wd = 800, segs = [['慢下 2 秒', 2, C.coralR], ['停', .5, C.yellowR], ['慢回 2 秒', 2, C.tealR]], tot = 4.5, el = clamp(t - b0, 0, tot);
  let x = x0;
  segs.forEach(([s, d, col], k) => { const w = Wd * d / tot, on = el >= segs.slice(0, k).reduce((q, z) => q + z[1], 0) - .001, ap = eOut(prog(t, bs[Math.min(k, 2)] - .1, bs[Math.min(k, 2)] + .15)) * .9 + .1;
    ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = on ? rgba(col, .9) : 'rgba(246,243,238,0.08)'; ctx.strokeStyle = rgba(col, .9); ctx.lineWidth = 3;
    if (on) { ctx.shadowColor = rgba(col, 1); ctx.shadowBlur = 16; }
    ctx.beginPath(); ctx.roundRect(x, 1150, w - 6, 64, 12); ctx.fill(); ctx.stroke(); ctx.restore();
    label(s, x + (w - 6) / 2, 1196, { size: d < 1 ? 30 : 38, w: 900, color: on ? '#0b0c0e' : C.white, ls: 1, alpha: ap });
    x += w; });
  const hx = x0 + Wd * el / tot; ctx.save(); ctx.fillStyle = C.white; ctx.beginPath(); ctx.moveTo(hx, 1142); ctx.lineTo(hx - 14, 1120); ctx.lineTo(hx + 14, 1120); ctx.closePath(); ctx.fill(); ctx.fillRect(hx - 3, 1142, 6, 80); ctx.restore();
  label(el.toFixed(1) + ' s', 940, 1105, { size: 40, en: true, color: C.teal, align: 'right', ls: 2 });
}
