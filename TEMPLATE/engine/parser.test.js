// W9 第 3 步 · 镜头引擎时间写法解析器单测（node --test）
// 覆盖：合法写法 / 偏移 / bN 不存在 / 越界（早于 start、晚于 end）/ 非法写法 / 名字引用 / 位置预设
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTimeExpr, resolveTimeExpr, expandNames, resolvePlace, PLACES, TIME_RE } from './shots-engine.js';

const ctx = { key: 'ex1', start: 37.752, end: 43.922, beats: [38.051, 38.703, 40.169, 41.672] };

test('parseTimeExpr：start / end / bN', () => {
  assert.deepEqual(parseTimeExpr('start'), { ok: true, kind: 'start', beat: null, offset: 0 });
  assert.deepEqual(parseTimeExpr('end'), { ok: true, kind: 'end', beat: null, offset: 0 });
  assert.deepEqual(parseTimeExpr('b0'), { ok: true, kind: 'beat', beat: 0, offset: 0 });
  assert.deepEqual(parseTimeExpr('b3'), { ok: true, kind: 'beat', beat: 3, offset: 0 });
});

test('parseTimeExpr：±偏移（整数与小数、正负）', () => {
  assert.deepEqual(parseTimeExpr('b2+0.3'), { ok: true, kind: 'beat', beat: 2, offset: 0.3 });
  assert.deepEqual(parseTimeExpr('end-0.1'), { ok: true, kind: 'end', beat: null, offset: -0.1 });
  assert.deepEqual(parseTimeExpr('start+1.5'), { ok: true, kind: 'start', beat: null, offset: 1.5 });
  assert.deepEqual(parseTimeExpr('b1-2'), { ok: true, kind: 'beat', beat: 1, offset: -2 });
  assert.deepEqual(parseTimeExpr(' b2+0.3 '), { ok: true, kind: 'beat', beat: 2, offset: 0.3 });
});

test('parseTimeExpr：非法写法返回 error（不抛）', () => {
  for (const bad of ['', 'b', 'b+1', 'beat2', 'b2+', 'b2 +0.3', 'b2.5', '2.0', 'END', 'start+', 'b2x', '-b1', 'start-']) {
    const r = parseTimeExpr(bad);
    assert.equal(r.ok, false, `应判非法: ${JSON.stringify(bad)}`);
    assert.match(r.error, /看不懂的时间写法/);
  }
  assert.equal(parseTimeExpr(undefined).ok, false);
  assert.equal(parseTimeExpr(null).ok, false);
});

test('TIME_RE 与 S08 检查器口径一致', () => {
  assert.ok(TIME_RE.test('b2+0.3'));
  assert.ok(TIME_RE.test('start'));
  assert.ok(TIME_RE.test('end-0.1'));
  assert.ok(!TIME_RE.test('b2 +0.3'));
});

test('resolveTimeExpr：换成秒', () => {
  assert.deepEqual(resolveTimeExpr('start', ctx), { ok: true, t: 37.752 });
  assert.deepEqual(resolveTimeExpr('end', ctx), { ok: true, t: 43.922 });
  assert.deepEqual(resolveTimeExpr('b1', ctx), { ok: true, t: 38.703 });
  assert.deepEqual(resolveTimeExpr('b1+0.8', ctx), { ok: true, t: 39.503 });
});

test('resolveTimeExpr：bN 不存在 → error', () => {
  const r = resolveTimeExpr('b5', ctx);
  assert.equal(r.ok, false);
  assert.match(r.error, /b5 不存在，只有 b0\.\.b3/);
});

test('resolveTimeExpr：越界（早于 start / 晚于 end）→ error', () => {
  const early = resolveTimeExpr('b0-1', ctx);   // 38.051-1 = 37.051 < 37.752
  assert.equal(early.ok, false);
  assert.match(early.error, /早于本段 start/);
  const late = resolveTimeExpr('b3+3', ctx);    // 41.672+3 = 44.672 > 43.922
  assert.equal(late.ok, false);
  assert.match(late.error, /晚于本段 end/);
  // 边界本身合法（start / end ± 0）
  assert.equal(resolveTimeExpr('start', ctx).ok, true);
  assert.equal(resolveTimeExpr('end', ctx).ok, true);
});

test('resolveTimeExpr：bN 取的是本 key 的节拍（不同 key 不同）', () => {
  const hook = { key: 'hook', start: 0, end: 5.122, beats: [0.349, 0.919, 1.521, 2.122, 3.136, 4.462] };
  assert.deepEqual(resolveTimeExpr('b5', hook), { ok: true, t: 4.462 });
  const dose = { key: 'dose', start: 57.047, end: 61.825, beats: [57.075, 58.414, 59.368] };
  assert.deepEqual(resolveTimeExpr('b2+0.1', dose), { ok: true, t: 59.468000000000004 });
});

test('expandNames：@name / @name:key / @short', () => {
  const names = { ex1: { name: '单头哑铃内旋', short: '内旋' }, ex2: { name: '单头哑铃外旋', short: '外旋' } };
  assert.equal(expandNames('@name', 'ex1', names), '单头哑铃内旋');
  assert.equal(expandNames('STEP 1/3 · @name', 'ex1', names), 'STEP 1/3 · 单头哑铃内旋');
  assert.equal(expandNames('@short', 'ex2', names), '外旋');
  assert.equal(expandNames('@name:ex2', 'ex1', names), '单头哑铃外旋');
  assert.equal(expandNames('@name:ex9', 'ex1', names), '@name:ex9');   // 找不到就原样留给检查器
});

test('resolvePlace：pos 预设 + scale/dy/dx', () => {
  assert.deepEqual(resolvePlace({}), { x: 540, y: 905, s: 980 });
  assert.deepEqual(resolvePlace({ place: 'full', scale: 0.78, dy: 25 }), { x: 540, y: 930, s: 764.4 });
  assert.deepEqual(resolvePlace({ place: 'left' }), { x: 300, y: 905, s: 560 });
  assert.deepEqual(resolvePlace({ place: 'right', dy: 35 }), { x: 780, y: 940, s: 560 });
  assert.deepEqual(resolvePlace({ place: 'close' }), { x: 540, y: 905, s: 1250 });
  assert.equal(PLACES.top.y, 760);
  assert.equal(PLACES.bottom.y, 1100);
});
