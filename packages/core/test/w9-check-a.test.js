/**
 * W9 检查器测试 A 组：S01-brief / S02-script / S03-storyboard。
 *
 * 好例直接用各站 output.example.json（真实 EP 产物）；坏例自己造。
 * 覆盖：三站全绿、故意改坏被拦、上游缺失/JSON 坏不崩、改稿 key-stable/changes、
 * 模型工位只读版本目录（不回落项目目录）、WARN 级（ok:true + level:'warn'）。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runChecksFor } from '../src/stations/checks/index.js'
import { countChars, spoken } from '../src/stations/checks/_shared.js'

const STATIONS = fileURLToPath(new URL('../../../stations/', import.meta.url))

/** 卡 §6.1 的机器检查 id（顺序与卡一致）。 */
const S01_IDS = ['fields', 'slug', 'audience-len', 'audience-generic', 'claim-len', 'hook-len', 'absolute', 'style', 'app', 'facts-source', 'banned', 'bboy-words', 'questions-max', 'kai-structure', 'kai-hook']
const S02_IDS = [
  'key-format', 'key-stable', 'part', 'hook', 'chars', 'est', 'est-field', 'sentence-len', 'caption-len', 'line-len',
  'beats-min',
    'beats-demo', 'marker-adjacent', 'banned', 'bboy-words', 'dash', 'exclaim', 'direction-name', 'arabic-digit',
  'vague', 'research-src', 'self-praise', 'app-line', 'rate', 'title', 'changes',
]
const S03_IDS = [
  'coverage', 'beat-text', 'beat-range', 'events-min', 'asset-exists', 'asset-see', 'new-spec', 'ab-pair',
  'banned-pictures', 'hold-limit', 'literal', 'literal-say', 'compare', 'new-count', 'banned-words',
]

const clone = (value) => JSON.parse(JSON.stringify(value))

function exampleOf(stationId) {
  return JSON.parse(readFileSync(join(STATIONS, stationId, 'output.example.json'), 'utf8'))
}

function makeProjectDir() {
  const root = mkdtempSync(join(tmpdir(), 'w9-check-a-'))
  mkdirSync(root, { recursive: true })
  return root
}

/** 写一个工位版本目录（交件快照）。 */
function writeVersion(projectDir, stationId, version, files) {
  const versionDir = join(projectDir, 'stations', stationId, version)
  for (const [rel, data] of Object.entries(files)) {
    const file = join(versionDir, rel)
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, typeof data === 'string' ? data : JSON.stringify(data, null, 2), 'utf8')
  }
  return versionDir
}

function makeCtx({ projectDir, stationId, version = 'v001', versionDir, upstream = {}, inputs }) {
  const state = { schema: 'vwb.stations-state@1', stations: {} }
  for (const [id, depVersion] of Object.entries(upstream)) {
    state.stations[id] = { status: 'passed', version: depVersion }
  }
  return { project: { dir: projectDir }, station: { id: stationId }, version, versionDir, state, ...(inputs ? { inputs } : {}) }
}

async function runStation({ stationId, files, version = 'v001', projectDir = makeProjectDir(), versionDir, upstream, inputs }) {
  const dir = versionDir ?? writeVersion(projectDir, stationId, version, files)
  return runChecksFor(stationId, makeCtx({ projectDir, stationId, version, versionDir: dir, upstream, inputs }))
}

function failedIds(result) {
  return new Set(result.results.filter((item) => !item.ok || item.level === 'warn').map((item) => item.id))
}

function resultOf(result, id) {
  return result.results.find((item) => item.id === id)
}

function expectFailed(result, ...ids) {
  const failed = failedIds(result)
  for (const id of ids) {
    assert.ok(failed.has(id), `期望 ${id} 被拦；实际被拦：${[...failed].join('、') || '（无）'}`)
  }
}

/** 每条结果都要有 id/ok/msg；失败与 WARN 还要有 fix。 */
function assertShape(result) {
  assert.ok(Array.isArray(result.results) && result.results.length > 0, 'results 不能为空')
  for (const item of result.results) {
    assert.equal(typeof item.id, 'string', '每条检查要有 id')
    assert.equal(typeof item.ok, 'boolean', `${item.id} 要有 ok`)
    assert.equal(typeof item.msg, 'string', `${item.id} 要有 msg`)
    assert.ok(item.msg.length > 0, `${item.id} 的 msg 不能为空`)
    if (!item.ok || item.level === 'warn') {
      assert.equal(typeof item.fix, 'string', `${item.id} 缺 fix`)
      assert.ok(item.fix.length > 0, `${item.id} 的 fix 不能为空`)
    }
  }
}

/** 按检查器公式重算 chars/estSec（测 WARN 时改文案后同步字段用）。 */
function refreshMetrics(script) {
  let chars = 0
  let lines = 0
  let demos = 0
  for (const line of script.lines) {
    if (line.key === 'tag') continue
    lines += 1
    chars += countChars(spoken(line.text))
    if (line.demo) demos += 1
  }
  script.chars = chars
  script.estSec = Math.round((chars / 5 + 0.35 * lines + 2.6 + 2.25 * demos) * 10) / 10
  return script
}

// ---------------------------------------------------------------------------
// S01-brief
// ---------------------------------------------------------------------------

test('S01 好例：output.example.json 全绿，卡里 15 条检查都在', async () => {
  const result = await runStation({ stationId: 'S01-brief', files: { 'brief.json': exampleOf('S01-brief') } })
  assertShape(result)
  assert.equal(result.ok, true, JSON.stringify(result.results))
  assert.deepEqual(result.results.map((item) => item.id), S01_IDS)
  assert.match(resultOf(result, 'kai-structure').msg, /本期没有给结构/)
  assert.match(resultOf(result, 'kai-hook').msg, /本期没有给钩子/)
})

test('S01 坏例：泛受众/绝对说法/禁词/无出处 facts 被拦', async () => {
  const good = exampleOf('S01-brief')
  const bad = {
    ...clone(good),
    audience: 'breaking 爱好者',
    hook: '这招绝对有效',
    claim: '康复训练一定要做',
    facts: [{ text: '没出处' }],
    style: '',
    app: { name: 'None' },
  }
  const result = await runStation({ stationId: 'S01-brief', files: { 'brief.json': bad } })
  assert.equal(result.ok, false)
  expectFailed(result, 'audience-len', 'audience-generic', 'absolute', 'banned', 'facts-source', 'style', 'app')
  assertShape(result)
})

test('S01 kai 输入：结构/钩子只做提示（Hark 12-10 开哥：选题只定方向），不挡定题', async () => {
  const brief = exampleOf('S01-brief')
  const mismatch = await runStation({
    stationId: 'S01-brief',
    files: { 'brief.json': brief },
    inputs: { kaiStructure: ['钩子', '别的段'], kaiHook: '开哥给的钩子' },
  })
  assert.equal(mismatch.ok, true, JSON.stringify(mismatch.results))
  for (const id of ['kai-structure', 'kai-hook']) assert.equal(resultOf(mismatch, id).level, 'warn')
})

test('S01 无结构卡、风格自由文字：可以定题', async () => {
  const brief = clone(exampleOf('S01-brief'))
  delete brief.structure
  brief.style = '风趣幽默 流畅自然'
  const result = await runStation({ stationId: 'S01-brief', files: { 'brief.json': brief } })
  assert.equal(result.ok, true, JSON.stringify(result.results))
})

test('S01 坏 JSON / 空对象：不崩，返回带 fix 的 fail', async () => {
  const broken = await runStation({ stationId: 'S01-brief', files: { 'brief.json': '{ 这不是 JSON' } })
  assert.equal(broken.ok, false)
  assertShape(broken)
  expectFailed(broken, 'files')
  assert.match(resultOf(broken, 'files').fix, /output\.example\.json/)

  const empty = await runStation({ stationId: 'S01-brief', files: { 'brief.json': {} } })
  assert.equal(empty.ok, false)
  assertShape(empty)
  expectFailed(empty, 'fields')
})

// ---------------------------------------------------------------------------
// S02-script
// ---------------------------------------------------------------------------

test('S02 好例：output.example.json 全绿，卡里 25 条检查都在', async () => {
  const projectDir = makeProjectDir()
  writeVersion(projectDir, 'S01-brief', 'v001', { 'brief.json': exampleOf('S01-brief') })
  const result = await runStation({
    stationId: 'S02-script',
    projectDir,
    files: { 'script.json': exampleOf('S02-script') },
    upstream: { 'S01-brief': 'v001' },
  })
  assertShape(result)
  assert.equal(result.ok, true, JSON.stringify(result.results))
  assert.deepEqual(result.results.map((item) => item.id), S02_IDS)
  assert.match(resultOf(result, 'est').msg, /77\.6s/)
  assert.match(resultOf(result, 'est-field').msg, /chars=309/)
})

test('S02 坏例：非法 key/相邻标记/长句/阿拉伯数字/禁词被拦', async () => {
  const projectDir = makeProjectDir()
  writeVersion(projectDir, 'S01-brief', 'v001', { 'brief.json': exampleOf('S01-brief') })
  const bad = clone(exampleOf('S02-script'))
  bad.lines[0].key = 'L1'
  bad.lines[1].text = `不管哪一招，|^${'扛'.repeat(50)}。`
  bad.lines[2].text = '可手腕的专项训练，|总是最容易被忽略。|康复、缓解都别写。|其实手腕的训练动作|非常简单，|对场地和器械的要求|也很低。'
  bad.lines[3].text = '今天分享|三个手腕训练动作。|找一个2米长的大平面，|凳子、^桌子都行；|哑铃、^扫帚都可以。'
  bad.lines[4].text = '前臂搭稳，|'
  const result = await runStation({
    stationId: 'S02-script',
    projectDir,
    files: { 'script.json': bad },
    upstream: { 'S01-brief': 'v001' },
  })
  assert.equal(result.ok, false)
  expectFailed(result, 'key-format', 'hook', 'marker-adjacent', 'sentence-len', 'caption-len', 'arabic-digit', 'banned', 'est-field')
  assertShape(result)
})

test('S02 上游缺失：fail(upstream) 且其余检查照跑不崩', async () => {
  const result = await runStation({ stationId: 'S02-script', files: { 'script.json': exampleOf('S02-script') } })
  assert.equal(result.ok, false)
  expectFailed(result, 'upstream')
  assertShape(result)
  assert.equal(resultOf(result, 'chars').ok, true)
})

test('S02 改稿：上一版 key 顺序不变、changes 列对才通过', async () => {
  const projectDir = makeProjectDir()
  const brief = exampleOf('S01-brief')
  writeVersion(projectDir, 'S01-brief', 'v001', { 'brief.json': brief })
  const previous = clone(exampleOf('S02-script'))
  const current = clone(exampleOf('S02-script'))
  const change = current.changes[0]
  previous.lines.find((line) => line.key === change.key).text = change.before
  previous.changes = []
  writeVersion(projectDir, 'S02-script', 'v001', { 'script.json': previous })

  const ok = await runStation({ stationId: 'S02-script', projectDir, version: 'v002', files: { 'script.json': current }, upstream: { 'S01-brief': 'v001' } })
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const bad = clone(current)
  bad.lines[0].text += '改一句'
  bad.changes = []
  const result = await runStation({ stationId: 'S02-script', projectDir, version: 'v003', files: { 'script.json': bad }, upstream: { 'S01-brief': 'v001' } })
  assert.equal(result.ok, false)
  expectFailed(result, 'changes')
  assertShape(result)
})

test('S02 WARN：字幕块 14–15 字返回 ok:true + level:warn（带 fix）', async () => {
  const projectDir = makeProjectDir()
  writeVersion(projectDir, 'S01-brief', 'v001', { 'brief.json': exampleOf('S01-brief') })
  const script = clone(exampleOf('S02-script'))
  script.lines.find((line) => line.key === 'outro').text = '手腕是你的本钱，|一二三四五六七八九十一二三四。'
  refreshMetrics(script)
  const result = await runStation({
    stationId: 'S02-script',
    projectDir,
    files: { 'script.json': script },
    upstream: { 'S01-brief': 'v001' },
  })
  const caption = resultOf(result, 'caption-len')
  assert.equal(caption.ok, true)
  assert.equal(caption.level, 'warn')
  assert.ok(caption.fix.length > 0)
  assert.equal(result.ok, true, JSON.stringify(result.results))
})

// ---------------------------------------------------------------------------
// S03-storyboard
// ---------------------------------------------------------------------------

test('S03 好例：output.example.json 全绿，卡里 15 条检查都在', async () => {
  const projectDir = makeProjectDir()
  writeVersion(projectDir, 'S01-brief', 'v001', { 'brief.json': exampleOf('S01-brief') })
  writeVersion(projectDir, 'S02-script', 'v001', { 'script.json': exampleOf('S02-script') })
  const result = await runStation({
    stationId: 'S03-storyboard',
    projectDir,
    files: { 'storyboard.json': exampleOf('S03-storyboard') },
    upstream: { 'S01-brief': 'v001', 'S02-script': 'v001' },
  })
  assertShape(result)
  assert.equal(result.ok, true, JSON.stringify(result.results))
  assert.deepEqual(result.results.map((item) => item.id), S03_IDS)
  assert.match(resultOf(result, 'new-count').msg, /newAssets=14/)
})

test('S03 坏例：示意图/beat 越界/beatText 抄错/缺 from/覆盖缺段被拦', async () => {
  const projectDir = makeProjectDir()
  writeVersion(projectDir, 'S02-script', 'v001', { 'script.json': exampleOf('S02-script') })
  const bad = clone(exampleOf('S03-storyboard'))
  bad.keys[0].picture = '手绘示意图一张'
  bad.keys[1].events.push({ beat: 'b9', what: '越界' })
  bad.keys[2].beatText[0] = '乱写'
  bad.keys[0].assets[0].from = ''
  bad.keys[5].assets[0].camera = 'xx'
  bad.newAssets = 99
  bad.keys.pop()
  const result = await runStation({
    stationId: 'S03-storyboard',
    projectDir,
    files: { 'storyboard.json': bad },
    upstream: { 'S01-brief': 'v001', 'S02-script': 'v001' },
  })
  assert.equal(result.ok, false)
  expectFailed(result, 'coverage', 'beat-text', 'beat-range', 'asset-exists', 'new-spec', 'banned-pictures', 'new-count')
  assertShape(result)
})

test('S03 上游缺失 / 坏 JSON：不崩，返回带 fix 的 fail', async () => {
  const missing = await runStation({ stationId: 'S03-storyboard', files: { 'storyboard.json': exampleOf('S03-storyboard') } })
  assert.equal(missing.ok, false)
  expectFailed(missing, 'upstream')
  assertShape(missing)
  assert.equal(resultOf(missing, 'new-count').ok, true)

  const broken = await runStation({ stationId: 'S03-storyboard', files: { 'storyboard.json': '{ 坏掉的 JSON' } })
  assert.equal(broken.ok, false)
  assertShape(broken)
  expectFailed(broken, 'files')
})

// ---------------------------------------------------------------------------
// 只读版本目录（不回落项目目录）
// ---------------------------------------------------------------------------

test('模型工位只读版本目录：项目根目录有旧产物、版本目录没有 → 判缺文件', async () => {
  const projectDir = makeProjectDir()
  writeFileSync(join(projectDir, 'brief.json'), JSON.stringify(exampleOf('S01-brief')), 'utf8')
  writeFileSync(join(projectDir, 'script.json'), JSON.stringify(exampleOf('S02-script')), 'utf8')
  writeFileSync(join(projectDir, 'storyboard.json'), JSON.stringify(exampleOf('S03-storyboard')), 'utf8')
  writeVersion(projectDir, 'S01-brief', 'v001', { 'brief.json': exampleOf('S01-brief') })
  writeVersion(projectDir, 'S02-script', 'v001', { 'script.json': exampleOf('S02-script') })

  const emptyDir = join(projectDir, 'stations', 'S02-script', 'v002')
  mkdirSync(emptyDir, { recursive: true })
  const s02 = await runStation({
    stationId: 'S02-script',
    projectDir,
    version: 'v002',
    versionDir: emptyDir,
    upstream: { 'S01-brief': 'v001' },
  })
  assert.equal(s02.ok, false)
  expectFailed(s02, 'files')

  const s03 = await runStation({ stationId: 'S03-storyboard', projectDir, versionDir: join(projectDir, 'stations', 'S03-storyboard', 'v001') })
  assert.equal(s03.ok, false)
  expectFailed(s03, 'files')

  const nullDir = await runChecksFor('S01-brief', makeCtx({ projectDir, stationId: 'S01-brief', versionDir: null }))
  assert.equal(nullDir.ok, false)
  expectFailed(nullDir, 'files')
})
