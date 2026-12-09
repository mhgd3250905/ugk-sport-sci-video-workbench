/**
 * ⑤成片缺素材 / 模板 style / 自动关键帧拼图（Hark 2026-12-09，开哥 EP.947）。
 * 不起 Chromium：只验路由、报错文案、引擎根产物（shots.json 占位标记、style.json）和队列命令行。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createService } from '../host/service.js'
import { core } from '../host/core.js'

const TEMPLATE = fileURLToPath(new URL('../../../TEMPLATE', import.meta.url))
const SRC = join(TEMPLATE, 'src')

function wav(sec) {
  const n = Math.round(48000 * sec)
  const b = Buffer.alloc(44 + n * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40)
  for (let i = 0; i < n; i++) b.writeInt16LE(Math.round(6000 * Math.sin((i * 2 * Math.PI * 220) / 48000)), 44 + i * 2)
  return b
}

/** 三镜项目：hook / move / dose，只有 move 有 shot-materials 导入的素材；假配音 + 真时间线卡结构。 */
async function makeProject() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-final-ph-'))
  mkdirSync(join(root, 'projects'), { recursive: true }); mkdirSync(join(root, 'cache'), { recursive: true })
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: { info() {}, warn() {}, error() {} } })
  const created = await service.createProject({ title: '占位出片', episode: 'EP.991', fromTemplate: false })
  const slug = created.project.slug
  const dir = join(service.roots.projectsRoot, slug)
  await core.saveCopyVersion(core.Project.load(dir), [
    { key: 'hook', text: '全身的重量压在哪？', silent: null },
    { key: 'move', text: '第一个动作，慢慢做。', silent: null },
    { key: 'dose', text: '每天三组就够。', silent: null },
  ])
  await core.saveStoryboardVersion(core.Project.load(dir), [
    { scene: 'hook', copy: '全身的重量压在哪？', picture: '开场', asset: '', seconds: 2 },
    { scene: 'move', copy: '第一个动作，慢慢做。', picture: '动作', asset: '', seconds: 2 },
    { scene: 'dose', copy: '每天三组就够。', picture: '节奏', asset: '', seconds: 2 },
  ])
  // move 有素材：assets/pose/shot-move（借模板自带的 icon.png 当一帧 webp 名义占位即可，引擎这里不跑）
  mkdirSync(join(dir, 'assets', 'pose', 'shot-move'), { recursive: true })
  cpSync(join(SRC, 'assets', 'icon.png'), join(dir, 'assets', 'pose', 'shot-move', '000.webp'))
  writeFileSync(join(dir, 'assets', 'pose.json'), JSON.stringify({ actions: { 'shot-move': { frames: 1, fps: 30, step: 1 } } }))
  const project = core.Project.load(dir)
  const plan = core.planVoice(project)
  await core.createVersion(project, 'voice', (vdir) => {
    mkdirSync(join(vdir, 'voice', 'zh'), { recursive: true })
    const lines = plan.lines.map((l) => {
      writeFileSync(join(vdir, 'voice', 'zh', l.fileName), wav(1.4))
      return { ...l, file: join('voice', 'zh', l.fileName), fileExists: true, status: 'ready', durationSeconds: 1.4 }
    })
    writeFileSync(join(vdir, 'voice.json'), JSON.stringify({ voice: plan.voice, rate: plan.rate, pitch: plan.pitch, lines }))
  }, { note: 'fake' })
  await service.buildTimelineDoc(slug)
  return { service, slug, dir, root }
}

let shared = null
const setup = async () => (shared ??= await makeProject())

test('缺素材 + 没带 allowPlaceholders：照旧报错，写明缺哪几镜、去④制作清单补', async () => {
  const { dir, service } = await setup()
  await assert.rejects(
    core.renderFilmWithTemplate(core.Project.load(dir), { src: SRC, force: true, roots: service.roots }),
    (error) => /成片缺素材/.test(error.message) && /hook、dose/.test(error.message) && /制作清单/.test(error.message),
  )
})

test('缺素材 + 带 allowPlaceholders：放行到渲染，引擎根里缺的镜是占位框、有素材的镜用 shot-<key>', async () => {
  const { dir, service } = await setup()
  try {
    await core.renderFilmWithTemplate(core.Project.load(dir), { src: SRC, force: true, allowPlaceholders: true, roots: service.roots, gpu: false })
  } catch (error) {
    // 测试机没有 Chromium 时停在渲染器/混音；但绝不能是「缺素材」
    assert.doesNotMatch(error.message, /成片缺素材/)
  }
  const shots = JSON.parse(readFileSync(join(dir, 'render', 'shot-film', 'shots.json'), 'utf8'))
  const byKey = Object.fromEntries(shots.keys.map((row) => [row.key, row]))
  assert.equal(byKey.hook._placeholder, true)
  assert.equal(byKey.dose._placeholder, true)
  assert.equal(byKey.hook.shots[0].asset, 'draft-hook')
  assert.equal(byKey.hook.shots[0].overlays[0].text, '缺素材')
  assert.equal(byKey.move.shots[0].asset, 'shot-move')
  assert.equal(byKey.move._placeholder, undefined)
  assert.deepEqual(byKey.move.shots[0].overlays, [])
})

test('成片吃模板 style：默认模板写 breaking-science，换 AI 模板写它的 style', async () => {
  const { dir, service } = await setup()
  const styleFile = join(dir, 'render', 'shot-film', 'src', 'assets', 'style.json')
  const lib = core.templatesRoot(service.roots.projectsRoot)
  const def = core.readTemplate(lib, core.DEFAULT_TEMPLATE_ID)
  const rows = core.readStoryboard(core.Project.load(dir)).rows
  const copyLines = new Map(core.readCopy(core.Project.load(dir)).lines.map((l) => [l.key, l.text]))
  const timeline = core.readTimeline(core.Project.load(dir))
  core.prepareShotRoot({ project: core.Project.load(dir), rows, copyLines, templateDir: TEMPLATE, template: def, rootName: 'shot-film', timeline, film: true })
  assert.equal(JSON.parse(readFileSync(styleFile, 'utf8')).templateId, 'breaking-science')
  const tpl = core.saveTemplate(lib, { ...core.MOCK_AI_TEMPLATE, kind: 'ai' })
  const project = core.Project.load(dir)
  core.setProjectTemplate(project, tpl, { confirm: true })
  const resolved = core.resolveFilmTemplate(core.Project.load(dir), { roots: service.roots })
  assert.equal(resolved.id, tpl.id)
  const route = core.planFilmRoute(core.Project.load(dir), { src: SRC, roots: service.roots })
  assert.equal(route.engine, true)
  assert.match(route.why, /项目模板/)
  core.prepareShotRoot({ project: core.Project.load(dir), rows, copyLines, templateDir: TEMPLATE, template: resolved, rootName: 'shot-film', timeline, film: true })
  const doc = JSON.parse(readFileSync(styleFile, 'utf8'))
  assert.equal(doc.templateId, tpl.id)
  assert.equal(doc.style.bg, core.MOCK_AI_TEMPLATE.style.bg)
  // 恢复默认，别影响后面的用例
  const p2 = core.Project.load(dir)
  core.setProjectTemplate(p2, def, { confirm: true })
})

test('自动关键帧拼图：缺素材没确认时拼图这一步就报（带它自己的原因），确认后不再报缺素材', async () => {
  const { dir, service } = await setup()
  await assert.rejects(
    core.runFilmContactSheet(core.Project.load(dir), { src: SRC, roots: service.roots }),
    (error) => /关键帧自查（6 帧拼图）失败/.test(error.message) && /hook、dose/.test(error.message),
  )
  try {
    await core.runFilmContactSheet(core.Project.load(dir), { src: SRC, roots: service.roots, allowPlaceholders: true, gpu: false })
  } catch (error) {
    assert.match(error.message, /关键帧自查（6 帧拼图）失败/)
    assert.doesNotMatch(error.message, /成片缺素材/)
  }
})

test('picture-render：命令行带 --contact-sheet；缺素材不阻塞（默认带 --allow-placeholders，Hark 2026-12-09 开哥：缺素材只是参考少）', async () => {
  const { slug, service } = await setup()
  const argsOf = (job) => JSON.parse(readFileSync(join(service.roots.projectsRoot, '.queue', 'jobs', `${job.id}.json`), 'utf8')).command.args
  const first = service.startPictureRender(slug, {})
  assert.ok(argsOf(first.job).includes('--contact-sheet'))
  assert.ok(argsOf(first.job).includes('--allow-placeholders'))
  assert.ok(!argsOf(first.job).includes('--force'))
  service.cancelJob?.(first.job.id)
  const queue = service.getQueue()
  for (const job of queue.jobs ?? []) if (['queued', 'running'].includes(job.status)) service.cancelJob?.(job.id)
})

test('getFinal 带 placeholders；QC 报告记占位框镜', async () => {
  const { dir, slug, service } = await setup()
  mkdirSync(join(dir, 'out'), { recursive: true })
  writeFileSync(join(dir, 'out', 'fake.mp4'), 'x')
  writeFileSync(join(dir, 'out', 'final.meta.json'), JSON.stringify({ file: 'out/fake.mp4', name: 'fake.mp4', mode: 'shots-engine', picture: { source: 'shots-engine' }, placeholders: ['hook', 'dose'] }))
  const final = service.getFinal(slug)
  assert.deepEqual(final.placeholders, ['hook', 'dose'])
  assert.ok(existsSync(join(dir, 'out', 'final.meta.json')))
})

test('逐镜引擎成片（shots-engine）算画面已渲：合成只跑 QC，不再报「没有画面源」（Hark 2026-12-09 21:30，开哥 EP.947）', async () => {
  const { dir, slug, service } = await setup()
  const loaded = core.Project.load(dir)
  const timeline = core.readTimeline(loaded)
  const voiceVersion = loaded.stage('voice')?.version ?? null
  mkdirSync(join(dir, 'out'), { recursive: true })
  writeFileSync(join(dir, 'out', 'fake.mp4'), 'x')
  writeFileSync(join(dir, 'out', 'final.meta.json'), JSON.stringify({ file: 'out/fake.mp4', name: 'fake.mp4', mode: 'shots-engine', picture: { source: 'shots-engine' }, mix: { timelineVersion: String(timeline?.version ?? ''), voiceVersion } }))
  const flow = await service.getProduceFlow(slug)
  assert.equal(flow.picture.done, true, JSON.stringify(flow.picture))
  if (voiceVersion) {
    // 配音换过（单句重配）→ 样片过期（开哥 22:31）
    writeFileSync(join(dir, 'out', 'final.meta.json'), JSON.stringify({ file: 'out/fake.mp4', name: 'fake.mp4', mode: 'shots-engine', picture: { source: 'shots-engine' }, mix: { timelineVersion: String(timeline?.version ?? ''), voiceVersion: 'old-voice' } }))
    const stale = await service.getProduceFlow(slug)
    assert.equal(stale.picture.done, false)
    assert.match(stale.picture.reason, /配音换过/)
    writeFileSync(join(dir, 'out', 'final.meta.json'), JSON.stringify({ file: 'out/fake.mp4', name: 'fake.mp4', mode: 'shots-engine', picture: { source: 'shots-engine' }, mix: { timelineVersion: String(timeline?.version ?? ''), voiceVersion } }))
  }
  assert.deepEqual(flow.mix.plan.filter((step) => step.action !== 'skip').map((step) => step.key), ['qc'])
})

test('preflight：时间线按旧配音排的 → 拦下，不排合成任务（开哥 2026-12-09 23:29）', async () => {
  const { dir, slug, service } = await setup()
  const ok = service.getPreflight(slug, 'mix')
  assert.ok(Array.isArray(ok.items) && ok.items.some((item) => item.id === 'voice'))
  // 伪造：时间线记的配音版本不是当前版本
  const project = core.Project.load(dir)
  const tl = core.readTimeline(project)
  assert.ok(tl.version, 'fixture 要有时间线')
  {
    await core.saveTimeline(project, tl.scenes, { note: 'test', voiceVersion: 'v000', builder: 'timeline.py' })
    const report = service.getPreflight(slug, 'mix')
    assert.equal(report.ok, false)
    assert.match(report.blockers.join(' '), /时间线按配音 v000 排的/)
    assert.throws(() => service.startProduce(slug, {}), /开跑前自检没过/)
  }
})
