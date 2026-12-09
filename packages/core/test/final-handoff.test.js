import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, utimesSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import { writeJson } from '../src/atomic.js'
import { createFinalHandoff, handoffPreflight, importFinalInbox, inboxDir, readHandoff, renderHandoffMd, scanFinalInbox, handoffRoot } from '../src/final-handoff.js'
import { listFinalVersions } from '../src/final-import.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const fakeQc = async () => ({ ok: true, checks: [{ id: 'spec', label: '规格', ok: true, level: 'error' }] })
const fakeDetect = async () => ({ black: [], silence: [], ok: true })

test('交接前自检：没配音/时间线/混音直接拦，不生成交接包', async () => {
  const root = makeTempDir('handoff-pre')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'ep-x', title: '测试', episode: 'EP.X' })
    const check = handoffPreflight(project)
    assert.equal(check.ok, false)
    assert.ok(check.problems.some((p) => /配音/.test(p)))
    assert.ok(check.problems.some((p) => /时间线/.test(p)))
    assert.ok(check.problems.some((p) => /混音/.test(p)))
    await assert.rejects(() => createFinalHandoff(project), /交接前自检没过/)
    assert.equal(existsSync(handoffRoot(project)), false)
  } finally { cleanTempDir(root) }
})

test('任务书：写清交付规格、收件箱、定死的音轨与字幕、批注优先、禁词与不替开哥确认', () => {
  const record = {
    id: 'h001', project: { episode: 'EP.947', title: '久坐', slug: 'ep-947' },
    fixed: { voiceVersion: 'v009', timelineVersion: 'v012', mixVersion: 'v020', durationSeconds: 58.34 },
    files: { mix: 'mix-zh.wav', sample: 'sample.mp4' }, assets: [{ id: 'a', source: 'E:/x/a', rel: null }], assetsCopied: false,
    inbox: 'E:/p/stages/final/inbox', expectedFile: 'EP.947-final-h001.mp4',
  }
  const md = renderHandoffMd(record, { output: { width: 1080, height: 1920, fps: 30 }, bannedWords: ['治疗'], shots: [{ key: 'hook', asset: null }], app: { name: 'HipLab' } })
  assert.match(md, /1080×1920/)
  assert.match(md, /58\.34 秒/)
  assert.match(md, /EP\.947-final-h001\.mp4/)
  assert.match(md, /E:\/p\/stages\/final\/inbox/)
  assert.match(md, /mix-zh\.wav/)
  assert.match(md, /subtitles\.srt/)
  assert.match(md, /批注是开哥的原话，优先满足/)
  assert.match(md, /没有参考素材.*hook/)
  assert.match(md, /治疗/)
  assert.match(md, /HipLab/)
  assert.match(md, /成片确认」只由开哥点/)
  assert.match(md, /E:\/x\/a/)
})

test('收件箱：写完 15 秒才导入；导入后移走、记到最新交接包；同名不重复导入', async () => {
  const root = makeTempDir('handoff-inbox')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'ep-y', title: '测试', episode: 'EP.Y' })
    // 一份等待中的交接记录
    const hdir = join(handoffRoot(project), 'h001')
    mkdirSync(hdir, { recursive: true })
    writeJson(join(hdir, 'handoff.json'), { kind: 'vwb-final-handoff', id: 'h001', status: 'waiting' })
    const inbox = inboxDir(project)
    mkdirSync(inbox, { recursive: true })
    const file = join(inbox, 'EP.Y-final-h001.mp4')
    writeFileSync(file, 'fake-mp4')
    assert.equal(scanFinalInbox(project)[0].ready, false) // 刚写完
    assert.deepEqual(await importFinalInbox(project, { qc: fakeQc, detect: fakeDetect }), [])
    const old = (Date.now() - 60_000) / 1000
    utimesSync(file, old, old)
    assert.equal(scanFinalInbox(project)[0].ready, true)
    const results = await importFinalInbox(project, { qc: fakeQc, detect: fakeDetect })
    assert.equal(results.length, 1)
    assert.equal(results[0].version, 'v001')
    assert.equal(results[0].handoff, 'h001')
    assert.deepEqual(listFinalVersions(project), ['v001'])
    assert.equal(existsSync(file), false)
    assert.ok(existsSync(join(inbox, 'imported', 'v001-EP.Y-final-h001.mp4')))
    const h = readHandoff(project, 'h001')
    assert.equal(h.status, 'imported')
    assert.equal(h.imported.version, 'v001')
    assert.equal(h.imported.qcOk, true)
    assert.deepEqual(scanFinalInbox(project), [])
    assert.equal(readFileSync(join(project.dir, 'stages', 'final', 'v001', 'final.mp4'), 'utf8'), 'fake-mp4')
  } finally { cleanTempDir(root) }
})
