// 摘自 breaking-sci/ep04-wgs/src/index.html（EP.04 zh v1）。
const CL = k => EP.clips[k];
const PH = { P1: 8, P2: 65, P3: 125, P4: 205, P5: 285 };
const Q = { x: 540, y: 940, s: 740 };      // q34 box x .09-.91 y .053-.944 -> screen y 609-1269
const SD = { x: 540, y: 950, s: 800 };     // side box x .053-.94 y .142-.853 -> screen y 664-1232
const HEAD = { 'wgs-q34': [[0, [.80, .53]], [60, [.80, .55]], [120, [.77, .60]], [200, [.76, .375]], [285, [.80, .57]]],
  'wgs-side': [[0, [.79, .53]], [60, [.80, .56]], [120, [.78, .62]], [200, [.66, .43]], [285, [.80, .60]]] };   // read off the frames (grid check)
const pt = (pl, p) => [pl.x + (pl.flip ? -1 : 1) * (p[0] - .5) * pl.s, pl.y + (p[1] - .5) * pl.s];
function frameOf(id, f) { const m = PM[id]; return POSE[id][clamp(Math.round(f / 2), 0, m.frames - 1)]; }
function fig(id, f, pl, o = {}) {   // draw source frame f
  const img = frameOf(id, f);
  if (!pl.flip) return drawImg(img, pl.x, pl.y, pl.s, o);
  ctx.save(); ctx.translate(pl.x, 0); ctx.scale(-1, 1); drawImg(img, 0, pl.y, pl.s, o); ctx.restore();
}
function kp(id, f, j) {   // keypoint (0..1) of joint j at source frame f
  const K = KP[id], fi = clamp(Math.round(f), 0, K.frames.length - 1);
  if (j === 'head') { const H = HEAD[id]; let a = H[0], b = H[H.length - 1]; for (let i = 0; i < H.length - 1; i++) if (f >= H[i][0] && f <= H[i + 1][0]) { a = H[i]; b = H[i + 1]; }
    const k = b[0] === a[0] ? 0 : clamp((f - a[0]) / (b[0] - a[0])); return [lerp(a[1][0], b[1][0], k), lerp(a[1][1], b[1][1], k)]; }
  if (j === 'chest') { const l = kp(id, f, 'leftShoulder'), r = kp(id, f, 'rightShoulder'), lh = kp(id, f, 'leftHip'), rh = kp(id, f, 'rightHip');
    return [lerp((l[0] + r[0]) / 2, (lh[0] + rh[0]) / 2, .3), lerp((l[1] + r[1]) / 2, (lh[1] + rh[1]) / 2, .3)]; }
  return K.frames[fi][K.joints.indexOf(j)];
}
const J = (pl, id, f, j) => pt(pl, kp(id, f, j));
const mixP = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k)];
function drive(t, keys) {   // [[time, frame], ...] -> source frame, eased between keys, held outside
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const [t0, f0] = keys[i - 1], [t1, f1] = keys[i]; return lerp(f0, f1, ease((t - t0) / Math.max(1e-3, t1 - t0))); }
  return keys[keys.length - 1][1];
}

// DEMO: frame-driven so each spoken step shows its phase; view cuts q34 <-> side on beats.
// beats: 0 看好了 1 高平板起手 2 右脚跨到右手外侧 3 后腿伸直 4 髋往下沉 5 右肘往脚内侧沉一沉 6 右手抬起来 7 胸口打开 8 手指天 9 眼睛跟着手
//        10 手放回来 11 屁股往后坐 12 前腿伸直 13 脚尖勾起来
const DEMO_VIEW = [0, 0, 0, 1, 1, 0, 0, 0, 0, 0, 0, 1, 1, 1];   // 0 = q34, 1 = side
const DEMO_STEP = [0, 1, 2, 2, 2, 3, 4, 4, 4, 4, 5, 5, 5, 5];
const STEPS = ['', '1/5 高平板', '2/5 弓步', '3/5 沉肘', '4/5 转体指天', '5/5 后坐'];
function demoFrame(t) {
  const bs = B.demo, [s0, s1] = S.demo;
  return drive(t, [[s0, 0], [bs[1], 5], [bs[2], 15], [bs[2] + 1.1, 50], [bs[5], 70], [bs[5] + .9, 110], [bs[6], 125], [bs[6] + .9, 172], [bs[7] + .6, 190],
    [bs[8], 200], [bs[10], 236], [bs[10] + .7, 255], [bs[11] + .8, 272], [bs[12], 280], [s1, 300]]);
}
function sceneDemo(t) {
  if (!inS(t, 'demo')) return;
  const [s0] = S.demo, bs = B.demo, i = Math.max(0, lastBeat(t, 'demo')), f = demoFrame(t);
  const side = DEMO_VIEW[i] === 1, id = side ? CL('side') : CL('q34'), pl0 = side ? SD : Q, pl = { ...pl0, s: pl0.s * (1 + impact(t) * .03) };
  sectionChip('跟练 · ' + EP.section, s0, t, C.tealR);
  fig(id, f, pl, { alpha: eOut(prog(t, s0, s0 + .15)) });
  label(side ? '侧面' : '斜前', 960, 520, { size: 28, w: 800, color: C.dim, align: 'right', ls: 4 });
  const on = k => i === k ? eOut(prog(t, bs[k], bs[k] + .2)) : 0, P = j => J(pl, id, f, j);
  if (i === 0) chip('看好了！', CX, 545, C.yellowR, bs[0], t, { size: 60 });
  else { const st = DEMO_STEP[i], tk = bs[DEMO_STEP.indexOf(st)]; chip(STEPS[st], CX, 545, st === 4 ? C.redR : C.yellowR, tk, t, { size: 54 }); }
  if (on(2)) { const a0 = J(pl, id, 15, 'rightAnkle'), a1 = J(pl, id, 50, 'rightAnkle'); arrowLine([a0[0] + 10, a0[1] + 30], [a1[0] - 30, a1[1] + 10], C.redR, on(2), 9);
    tlabel('右脚 → 右手外侧', 330, 760, C.red, on(2), { size: 50 }); }
  if (on(3)) { legLine([P('leftHip'), P('leftKnee'), P('leftAnkle')], C.greenR, on(3), 10); tlabel('后腿伸直', 300, 860, C.green, on(3), { size: 54 }); }
  if (on(4)) { const h = P('leftHip'), bob = 10 * Math.sin(t * 6); arrowLine([h[0], h[1] - 170 + bob], [h[0], h[1] - 50 + bob], C.redR, on(4), 9); tlabel('髋往下沉', h[0], h[1] - 200, C.red, on(4), { size: 54 }); }
  if (on(5)) { const e = mixP(P('rightShoulder'), P('rightWrist'), .5), bob = 8 * Math.sin(t * 6); arrowLine([e[0] + 10, e[1] - 160 + bob], [e[0] + 10, e[1] - 40 + bob], C.redR, on(5), 9);
    tlabel('右肘 ↓ 脚内侧', 760, 760, C.red, on(5), { size: 50 }); }
  if (on(6)) { const s = P('rightShoulder'), w = P('rightWrist'); if (f > 150) arrowLine(mixP(s, w, .35), [w[0], w[1] - 30], C.tealR, on(6), 9); tlabel('右手抬起来', 280, 720, C.teal, on(6), { size: 50 }); }
  if (on(7)) { const c = P('chest'); muscleSpot(c, C.tealR, on(7), t, 50, .4); arcArrow(c, 120, Math.PI * .85, Math.PI * .85 - 1.9 * eOut(prog(t, bs[7], bs[7] + .6)), C.tealR, on(7), 9, .5, -.25);
    tlabel('胸口打开', 270, 760, C.teal, on(7), { size: 54 }); }
  if (on(8)) { const w = P('rightWrist'); tlabel('手指天 ↑', w[0] + 190, w[1] + 40, C.red, on(8), { size: 54 }); }
  if (on(9)) { const h = P('head'), w = P('rightWrist'), k = eOut(prog(t, bs[9], bs[9] + .5));
    ctx.save(); ctx.globalAlpha = on(9); ctx.setLineDash([4, 16]); strokeTwice(() => { ctx.beginPath(); ctx.moveTo(h[0] - 10, h[1] - 30); ctx.lineTo(lerp(h[0] - 10, w[0], k), lerp(h[1] - 30, w[1] + 20, k)); }, C.red, 7); ctx.restore();
    tlabel('眼睛跟着手', 830, 725, C.red, on(9), { size: 44 }); }
  if (on(10)) { const w = P('rightWrist'); tlabel('手放回来', 800, 760, C.ink, on(10), { size: 50 }); if (f < 250) arrowLine([w[0] + 40, w[1] - 60], [w[0] + 40, w[1] + 60], C.inkR, on(10), 8); }
  if (on(11)) { const h = P('rightHip'), k = eOut(prog(t, bs[11], bs[11] + .6)); arrowLine([h[0] + 90, h[1] - 140], [h[0] + 90 - 190 * k - 10, h[1] - 140], C.redR, on(11), 9); tlabel('屁股往后坐', h[0], h[1] - 190, C.red, on(11), { size: 54 }); }
  if (on(12)) { legLine([P('rightHip'), P('rightKnee'), P('rightAnkle')], C.greenR, on(12), 10); tlabel('前腿伸直', 720, 880, C.green, on(12), { size: 54 }); }
  if (on(13)) { const a = P('rightAnkle'); arcArrow([a[0] + 30, a[1] - 20], 60, .6, -1.3 * eOut(prog(t, bs[13], bs[13] + .5)) + .6, C.redR, on(13), 8, .9, 0); tlabel('脚尖勾起来', 820, 990, C.red, on(13), { size: 50 }); }
  sideLabel('右腿在前', 960, 1250, i >= 1 ? 1 : 0);
}

// WRONG: split 错/对 at the P4 rotation, frame-driven (both halves rotate 145 -> 200, then hold).
// Left = 错 (骨盆翻过去 → 侧躺了), right = 对 (胸口在转). PLACEHOLDER: both halves are the r5 WGS q34 clip until the pelvis-flipped
// wrong clip lands (episode.json clips.wrong / clips.right / wrongPlaceholder; swap steps at the top of README.md).
// beats: 0 但是注意了朋友们！ 1 转体是胸口在转 2 不是屁股翻过去！ 3 骨盆一翻 4 人就侧躺了 5 胸椎啥也没练到
// v1 (r6 P4 pair, side camera, 201 f: P2 i0 | P3 i30 | P4 hold i78-123, master 210 = i99). side box x .053-.94 y .142-.844 -> figure y≈764-1153, x 26-523 / 554-1051.
const WL = { x: 276, y: 960, s: 560 }, WR = { x: 804, y: 960, s: 560 }, WP3 = 30, WP4 = 99;
function sceneWrong(t) {
  if (!inS(t, 'wrong')) return;
  const [s0] = S.wrong, bs = B.wrong, i = lastBeat(t, 'wrong'), ph = EP.clips.wrongPlaceholder;
  sectionChip('注意 · 别做错', s0, t, C.redR);
  if (i <= 0) {
    fig(CL('q34'), PH.P4, Q);
    const k = eOutBack(prog(t, bs[0], bs[0] + .3));
    if (k > 0) { ctx.save(); ctx.globalAlpha = clamp(k); ctx.translate(350, 560); ctx.scale(k, k); ctx.font = font(100, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = C.ink; ctx.fillText('⚠ 注意', 7, 7); ctx.fillStyle = C.red; ctx.fillText('⚠ 注意', 0, 0); ctx.restore(); }
    return;
  }
  // 对 rotates P3 -> P4 on 转体是胸口在转; 错 replays the same window on 不是屁股翻过去 (pelvis flips), both then hold on the P4 freeze (i99)
  const fR = drive(t, [[bs[1], WP3], [bs[1] + 1.1, WP4]]), fW = drive(t, [[bs[2], WP3], [bs[2] + 1.0, WP4]]), pz = 1 + impact(t) * .03;
  const L = { ...WL, s: WL.s * pz }, R = { ...WR, s: WR.s * pz }, wa = eOut(prog(t, bs[2], bs[2] + .3));
  // right = 对 (from beat 1)
  fig(CL('right'), fR, R, { alpha: eOut(prog(t, bs[1], bs[1] + .2)) });
  { const c = J(R, CL('right'), WP4, 'chest'), a = eOut(prog(t, bs[1] + 1.1, bs[1] + 1.4));
    arcArrow(c, 84, Math.PI * .85, Math.PI * .85 - 1.9 * eOut(prog(t, bs[1] + 1.1, bs[1] + 1.7)), C.greenR, a, 8, .5, -.25);
    tlabel('胸口在转', WR.x, 1205, C.green, a, { size: 44 });
    stamp('对', WR.x + 30, 650, C.greenR, bs[1] + .35, t, { size: 70, rot: .14, icon: 'check' }); }
  // left = 错 (from beat 2)
  ctx.save(); ctx.globalAlpha = wa * .45; ctx.strokeStyle = C.ink; ctx.lineWidth = 3; ctx.setLineDash([10, 12]); ctx.beginPath(); ctx.moveTo(540, 660); ctx.lineTo(540, 1240); ctx.stroke(); ctx.restore();
  if (i >= 2) {
    fig(CL('wrong'), fW, L, { desat: .55, alpha: wa });
    const h = mixP(J(L, CL('wrong'), WP4, 'leftHip'), J(L, CL('wrong'), WP4, 'rightHip'), .5);
    tlabel(['', '', '屁股翻过去 ✗', '骨盆一翻', '人就侧躺了', '胸椎：没练到 ✗'][i], WL.x, 1205, C.red, i === 2 ? wa : eOut(prog(t, bs[i], bs[i] + .2)), { size: 42 });
    if (i >= 3) { const a = eOut(prog(t, bs[3], bs[3] + .25)); muscleSpot(h, C.redR, a, t, 40);
      arcArrow(h, 74, -Math.PI * .1, -Math.PI * .1 + 2.4 * eOut(prog(t, bs[3], bs[3] + .6)), C.redR, a, 8, .55, .3);
    }
    if (i >= 4) stamp('侧躺了', WL.x - 10, 650, C.redR, bs[4], t, { size: 64, rot: -.16, icon: 'x' });
    if (i >= 5) { const c = J(L, CL('wrong'), WP4, 'chest'), a = eOut(prog(t, bs[5], bs[5] + .2)); ctx.save(); ctx.globalAlpha = a; xMark(c[0], c[1], 22, C.red, 9); ctx.restore(); }
  }
  if (ph) {   // placeholder notice: mustard on an ink pill (readable on paper)
    ctx.save(); ctx.font = font(24, 700); ctx.letterSpacing = '1px'; const s = '占位素材 · 待换  骨盆侧翻 错/对 对齐素材', w = ctx.measureText(s).width + 28;
    ctx.fillStyle = C.ink; ctx.beginPath(); ctx.roundRect(CX - w / 2, 1240, w, 34, 17); ctx.fill(); ctx.fillStyle = C.yellow; ctx.textAlign = 'center'; ctx.fillText(s, CX, 1265); ctx.restore();
  }
}

