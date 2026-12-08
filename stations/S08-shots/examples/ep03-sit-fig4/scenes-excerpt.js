// 摘自 breaking-sci/ep03-sit-fig4/src/index.html（EP.03 zh v1）。WPL/WPR 是从 r4 keypoints 定格帧 src f75 的 px/720 手抄的点。
// ======================= EPISODE: EP.03 久坐 · 坐姿四字拉伸 (路边甩卖腔) =======================
// Clip placements: {x, y, s, flip} = centre / size of the square frame on screen; pt(pl, p) maps a frame point (0..1) to the screen.
// Figures stay between y≈600 and y≈1270 (caption band starts ~1272). Frame points were read off the 640 px frames (grid check).
const CL = k => EP.clips[k];
const pt = (pl, p) => [pl.x + (pl.flip ? -1 : 1) * (p[0] - .5) * pl.s, pl.y + (p[1] - .5) * pl.s];
function clip(id, lt, pl, o = {}) {
  const img = o.frame != null ? POSE[id][Math.min(PM[id].frames - 1, o.frame)] : poseImg(id, lt, o.speed || 1);
  if (!pl.flip) return drawImg(img, pl.x, pl.y, pl.s, o);
  ctx.save(); ctx.translate(pl.x, 0); ctx.scale(-1, 1); drawImg(img, 0, pl.y, pl.s, o); ctx.restore();
}
// slouch (vid-b-sit-slouch-wrong-side, faces screen-left, chair on the right): box y .053-.944
const SL = { x: 540, y: 940, s: 740 };
const SLP = { hip: [.55, .565], knee: [.285, .585], shoulder: [.51, .29], flex: [.47, .53], glute: [.61, .60], piri: [.585, .545],

// WRONG: split — left 弓背往下趴 (curved red spine, 不算 stamp, pulls the 腰 not the 屁股, head down ✗) / right 挺背 (straight green spine, chest forward, 正品 stamp)
// beats: 0 但是注意了朋友们 1 弓着背往下趴 2 那可不算 3 背一弯，拉到的是腰 4 不是屁股 5 是胸口往前 6 不是头往下
// PLACEHOLDER: both sides are o-seated-fig4 until the hark-sk seated fig4 wrong/right side pair lands (README top). The spine lines are overlays.
const WL = { x: 285, y: 975, s: 560 }, WR = { x: 795, y: 975, s: 560 };
// r4 fig4 pair (side, faces right; 10 fps pose frames): rest 0-6, lean 6-15, hold 15-35, back 35-44. Points read at the hold (keypoints src f75 /720).
const WPL = { neck: [.63, .30], pelvis: [.44, .53], bow: [.47, .24], head: [.71, .30], waist: [.43, .45], glute: [.40, .56] };
const WPR = { neck: [.58, .27], pelvis: [.44, .53], chest: [.60, .36] };
const WP = WPL;
const leanF = (t, t0) => Math.round(6 + clamp((t - t0) / .9) * 24);   // upright (6) -> lean -> hold (30)
function sceneWrong(t) {
  if (!inS(t, 'wrong')) return;
  const [s0] = S.wrong, bs = B.wrong, i = lastBeat(t, 'wrong'), pz = 1 + impact(t) * .03;
  sectionChip('注意 · 别做错', s0, t, C.redR);
  if (i <= 0) {
    clip(CL('fig4'), t - s0, FG, { glow: .3 });
    const k = eOutBack(prog(t, bs[0], bs[0] + .3));
    if (k > 0) { ctx.save(); ctx.globalAlpha = clamp(k); ctx.translate(CX, 560); ctx.scale(k, k); ctx.font = font(120, 900); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.yellow; ctx.shadowColor = C.yellow; ctx.shadowBlur = 30; ctx.fillText('⚠ 注意', 0, 0); ctx.restore(); }
    return;
  }
  const L = { ...WL, s: WL.s * pz }, R = { ...WR, s: WR.s * pz };
  const ka = eOut(prog(t, bs[1], bs[1] + .3));
  clip(CL('wrong'), 0, L, { glow: .2, desat: .35, alpha: ka, frame: leanF(t, bs[1]) });
  clip(CL('right'), 0, R, { frame: i >= 5 ? leanF(t, bs[5]) : 6, glow: .3, alpha: i >= 5 ? eOut(prog(t, bs[5], bs[5] + .25)) : .35 * ka, desat: i >= 5 ? 0 : .6 });
  ctx.save(); ctx.globalAlpha = ka * .5; ctx.strokeStyle = C.white; ctx.lineWidth = 2; ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.moveTo(540, 640); ctx.lineTo(540, 1230); ctx.stroke(); ctx.restore();
  // left: curved spine
  { const n = pt(L, WP.neck), p = pt(L, WP.pelvis), c = pt(L, WP.bow), k = eOut(prog(t, bs[1] + .8, bs[1] + 1.2));
    ctx.save(); ctx.globalAlpha = k; ctx.strokeStyle = C.red; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.shadowColor = C.red; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(...n); ctx.quadraticCurveTo(...c, ...p); ctx.stroke(); ctx.restore();
    tlabel('弓背', 150, 850, C.red, k, { size: 48 }); }
  if (i >= 2) stamp('不算', WL.x, 640, C.redR, bs[2], t, { size: 64, rot: -.2, icon: 'x' });
  if (i >= 3) { const w = pt(L, WP.waist), a = eOut(prog(t, bs[3], bs[3] + .2)); muscleSpot(w, C.redR, a, t, 44); tlabel('拉到：腰', L.x, 1225, C.red, a, { size: 42 }); }
  if (i >= 4) { const g = pt(L, WP.glute), a = eOut(prog(t, bs[4], bs[4] + .2)); ctx.save(); ctx.globalAlpha = a; xMark(g[0] - 30, g[1], 22, C.red, 8); ctx.restore(); tlabel('屁股', g[0] - 90, g[1] + 12, C.grey, a, { size: 36, align: 'right' }); }
  if (i >= 5) {   // right: straight spine, chest forward
    const n = pt(R, WPR.neck), p = pt(R, WPR.pelvis), c = pt(R, WPR.chest), a = eOut(prog(t, bs[5] + .7, bs[5] + 1));
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = C.green; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.shadowColor = C.green; ctx.shadowBlur = 18; ctx.beginPath(); ctx.moveTo(...n); ctx.lineTo(...p); ctx.stroke(); ctx.restore();
    arrowLine([c[0] + 10, c[1]], [c[0] + 110, c[1] + 50], C.greenR, a, 8);
    tlabel('胸口往前', R.x, 1225, C.green, a, { size: 42 });
    stamp('正品', WR.x, 640, C.greenR, bs[5] + .25, t, { size: 64, rot: .16, icon: 'check' });
  }
  if (i >= 6) { const h = pt(L, WP.head), a = eOut(prog(t, bs[6], bs[6] + .2)), bob = 8 * Math.sin(t * 7); arrowLine([h[0] + 70, h[1] - 30 + bob], [h[0] + 70, h[1] + 60 + bob], C.redR, a, 7); tlabel('头往下', h[0] + 70, h[1] - 50, C.red, a, { size: 38 }); ctx.save(); ctx.globalAlpha = a; xMark(h[0] + 150, h[1] - 64, 16, C.red, 7); ctx.restore(); }
  if (EP.clips.wrongPlaceholder) label('占位素材 · 待换 坐姿四字 弓背/挺背', CX, 1262, { size: 24, w: 700, color: C.yellow, ls: 1 });
}
