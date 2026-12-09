// 摘自 breaking-sci/flare-hip/src/index.html（EP.01 托马斯找不到腰 v3.1）。反例用：模板动作卡的 2.8 s 段落标题卡、素材缺失时画手绘人偶（mannequin）、定帧 HIPF 冒充新动作。
function sceneExercise(t, key) {
  if (!inS(t, key)) return;
  const [s0, s1] = S[key], ex = EP.exercises[key], b0 = B[key][ex.clipBeat || 0];
  const secKey = Object.keys(EP.sections).filter(k => S[k][0] <= s0).sort((a, b) => S[b][0] - S[a][0])[0], sec = EP.sections[secKey];
  const col = secKey === 'ex1' ? C.tealR : C.coralR, colS = secKey === 'ex1' ? C.teal : C.coral;
  const opening = key === secKey && t < b0 - .05;
  // n / N within this section (v1 had hard-coded "01 / 03"-style strings next to STEP n; now derived)
  const secs = Object.keys(EP.sections).sort((a, b) => S[a][0] - S[b][0]);
  const group = Object.keys(EP.exercises).filter(k => { const sk = secs.filter(q => S[q][0] <= S[k][0]).pop(); return sk === secKey; });
  const no = `${group.indexOf(key) + 1} / ${group.length}`;
  if (opening) {   // section card during the lead-in
    const lt = t - s0;
    label(sec.step, CX, 760, { size: 96, en: true, color: colS, ls: 8, alpha: eOut(prog(lt, 0, .15)) });
    slam(sec.title, CX, 930, s0 + .08, t, { size: 150, color: C.white, glow: 0 });
    ctx.save(); ctx.globalAlpha = eOut(prog(lt, .1, .4)); ctx.strokeStyle = colS; ctx.lineWidth = 8; ctx.shadowColor = colS; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.moveTo(CX - 200 * eOut(prog(lt, .1, .4)), 990); ctx.lineTo(CX + 200 * eOut(prog(lt, .1, .4)), 990); ctx.stroke(); ctx.restore();
    return;
  }
  const lt = t - b0 + .1, pz = 1 + impact(t) * .05;
  // clip

}
// SLOT sit-stand (cause): seated, held until 「这就是常说的」, then stands up. Placeholder: drawn mannequin.
const ANCH = { sit: { hipf: [.56, .52], glute: [.40, .62] }, stand: { hipf: [.55, .48], glute: [.44, .50] } };   // defaults if slots.json gives none
function sceneCause(t) {
  if (!inS(t, 'cause')) return;
  const [s0] = S.cause, bs = B.cause, i = lastBeat(t, 'cause');
  sectionChip('WHY · 可能原因', s0, t, C.redR);
  const stand = ease(prog(t, bs[8] - .1, bs[8] + .8));
  let hipf, glute, hipfPts = null, sc = 1.12;
  const sl = SLOTS['sit-stand'];
  const fr = sl ? slotFrame('sit-stand', t < bs[8] ? 0 : t - bs[8], { loop: false }) : null;
  const scx = 470, scy = 930, SZ = 900;
  if (fr) {
    drawImg(fr, scx, scy, SZ, { glow: .3 });
    const A0 = sl.anchors?.sit || ANCH.sit, A1 = sl.anchors?.stand || ANCH.stand;
    // v3: per-frame track (slots.json "track", one point per slot frame) follows the real stand-up; else lerp first/last anchors
    const fi = t < bs[8] ? 0 : Math.min(sl.frames - 1, Math.floor((t - bs[8]) * sl.fps));
    const P = k => sl.track?.[k]?.[fi] ? [scx + (sl.track[k][fi][0] - .5) * SZ, scy + (sl.track[k][fi][1] - .5) * SZ]
      : [scx + (lerp(A0[k][0], A1[k][0], stand) - .5) * SZ, scy + (lerp(A0[k][1], A1[k][1], stand) - .5) * SZ];
    hipf = P('hipf'); glute = P('glute');
  } else {
    const ox = 420 - 30 * stand, oy = 1000 + 40 * stand;
    const { M } = mannequin(ox, oy, sc, stand, { t });

// SLOT thomas-tuck (effect): back-half tuck, played once and held from 「把下半身缩起来」.
// Placeholder: freeze of the real V5 loop (frame HIPF) + annotation — illustrative, not a new motion.
// v3.1 beats: 0 带着这个状态 1 找不到发力点 2 前面拽着 3 后面顶不上 4 身体只能塌腰 5 把下半身缩起来 6 怎么转都吃力 7 = 找不到腰
function sceneEffect(t) {
  if (!inS(t, 'effect')) return;
  const [s0] = S.effect, bs = B.effect, i = lastBeat(t, 'effect'), lt = t - s0, pz = 1 + impact(t) * .04;
  sectionChip('SO · 后果', s0, t, C.coralR);
  const TX = 540, TY = 930, TS = 1180;
  const tuck = i >= 5, sag = i === 4, sl = SLOTS['thomas-tuck'];
  let img, hip = HIP;
  if (tuck && sl) { img = slotFrame('thomas-tuck', t - bs[5], { loop: false }); hip = sl.anchors?.hip || hip; }
  else img = (tuck || sag) ? POSE[TH][HIPF] : poseImg(TH, lt * (i >= 1 ? .6 : 1));
  drawImg(img, TX, TY, TS * pz, { fx: .5, fy: .45, glow: .4, desat: (sag || (tuck && !sl)) ? .3 : 0, alpha: (i >= 7 ? .4 : 1) * eOut(prog(lt, 0, .2)) });
  if (tuck) slotGuide('thomas-tuck', TX, TY + (.5 - .45) * TS, TS);
  const hx = TX + (hip[0] - .5) * TS * pz, hy = TY + (hip[1] - .45) * TS * pz;
  // 腰上就找不到发力点
  if (i === 1) chip('找不到发力点', CX, 560, C.redR, bs[1] + .1, t, { size: 52, fill: .9 });
  // 前面拽着，后面顶不上
