import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, existsSync, readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildDraftShots, estimateSeconds, prepareDraftShotRoot } from '../host/draft-shots.js'
import { core } from '../host/core.js'

test('草稿镜头：按分镜秒数排时间轴，没写秒数按口播字数估', () => {
  const rows = [
    { scene: 'hook', picture: '坐姿侧面', asset: 'sit-side', seconds: 4 },
    { scene: 'cause', picture: '推镜到臀', asset: '', seconds: 0 },
  ]
  const copy = new Map([['hook', '久坐之后跳 bboy，|最吃亏的是臀大肌。'], ['cause', '一二三四五六七八九']])
  const { timeline, shots } = buildDraftShots(rows, copy)
  assert.deepEqual(timeline.scenes.map((s) => [s.key, s.start, s.end]), [['hook', 0, 4], ['cause', 4, 6]])
  assert.equal(shots.keys[0].shots[0].asset, 'sit-side')
  assert.equal(shots.keys[1].shots[0].asset, 'draft-cause')
  assert.equal(shots.keys[1].shots[0].overlays[0].text, '缺素材')
  assert.equal(estimateSeconds('一二三四五六七八九'), 2)
  assert.equal(estimateSeconds('一'.repeat(45)), 10)
})

test('草稿引擎根：写出 engine/src/shots.json/tl-zh.json，pose 只留用到的', () => {
  const dir = mkdtempSync(join(tmpdir(), 'vwb-draft-'))
  mkdirSync(join(dir, 'assets', 'pose', 'sit-side'), { recursive: true })
  writeFileSync(join(dir, 'assets', 'pose', 'sit-side', '000.webp'), 'x')
  writeFileSync(join(dir, 'assets', 'pose.json'), JSON.stringify({ actions: { 'sit-side': { frames: 1 }, other: { frames: 9 } } }))
  const templateDir = fileURLToPath(new URL('../../../TEMPLATE', import.meta.url))
  const out = prepareDraftShotRoot({
    project: { dir, data: { title: '久坐跳舞', episode: 'EP.947' } },
    rows: [{ scene: 'hook', asset: 'sit-side', seconds: 3 }],
    copyLines: new Map([['hook', '久坐之后跳 bboy。']]),
    templateDir,
    buildTimelineAsset: core.buildTimelineAsset,
    readJson: core.readJson,
  })
  assert.ok(out && out.draft)
  assert.ok(existsSync(join(dir, 'render', 'shot-draft', 'engine', 'shots-engine.html')))
  const tl = JSON.parse(readFileSync(out.tlFile, 'utf8'))
  assert.deepEqual(tl.scenes.hook, [0, 3])
  const pose = JSON.parse(readFileSync(join(dir, 'render', 'shot-draft', 'src', 'assets', 'pose.json'), 'utf8'))
  assert.deepEqual(Object.keys(pose.actions), ['sit-side'])
  assert.ok(existsSync(join(dir, 'render', 'shot-draft', 'src', 'assets', 'pose', 'sit-side', '000.webp')))
  const ep = JSON.parse(readFileSync(join(dir, 'render', 'shot-draft', 'src', 'episode.json'), 'utf8'))
  assert.equal(ep.title, '久坐跳舞')
})
