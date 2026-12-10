/**
 * ⑤终稿交接（Hark 2026-12-10 开哥）：派给工作台内 AI / 导出交接包给外部 AI，成片放回收件箱自动导入。
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, utimesSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService } from '../host/service.js'
import { createFinalAgent, lastAssistantText } from '../host/final-agent.js'
import { core } from '../host/core.js'

function wav(sec) {
  const n = Math.round(48000 * sec)
  const b = Buffer.alloc(44 + n * 2)
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(1, 22)
  b.writeUInt32LE(48000, 24); b.writeUInt32LE(96000, 28); b.writeUInt16LE(2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * 2, 40)
  return b
}

async function makeProject() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-handoff-'))
  mkdirSync(join(root, 'projects'), { recursive: true }); mkdirSync(join(root, 'cache'), { recursive: true })
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: { info() {}, warn() {}, error() {} } })
  const created = await service.createProject({ title: '交接测试', episode: 'EP.992', fromTemplate: false })
  const slug = created.project.slug
  const dir = join(service.roots.projectsRoot, slug)
  await core.saveCopyVersion(core.Project.load(dir), [
    { key: 'hook', text: '全身的重量压在哪？', silent: null },
    { key: 'move', text: '第一个动作，慢慢做。', silent: null },
  ])
  await core.saveStoryboardVersion(core.Project.load(dir), [
    { scene: 'hook', copy: '全身的重量压在哪？', picture: '开场', asset: '', seconds: 2, notes: '这里想要分屏' },
    { scene: 'move', copy: '第一个动作，慢慢做。', picture: '动作', asset: '', seconds: 2 },
  ])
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
  const loaded = core.Project.load(dir)
  const tl = core.readTimeline(loaded)
  mkdirSync(join(dir, 'out'), { recursive: true })
  writeFileSync(join(dir, 'out', 'mix-zh.wav'), wav(Number(tl.totalSeconds)))
  writeFileSync(join(dir, 'out', 'mix-zh.meta.json'), JSON.stringify({ file: 'out/mix-zh.wav', durationSeconds: tl.totalSeconds, timelineVersion: tl.version, voiceVersion: loaded.stage('voice').version, version: 'v001' }))
  writeFileSync(join(dir, 'out', 'sample.mp4'), 'sample')
  writeFileSync(join(dir, 'out', 'final.meta.json'), JSON.stringify({ file: 'out/sample.mp4', name: 'sample.mp4', mode: 'shots-engine' }))
  return { service, slug, dir }
}

test('没有会话接口：终稿页说明派不了，导出交接包照样能用', async () => {
  const { service, slug, dir } = await makeProject()
  const doc = service.getFinalCut(slug)
  assert.equal(doc.agent.available, false)
  assert.equal(doc.preflight.ok, true, doc.preflight.problems.join(' '))
  await assert.rejects(() => service.createFinalHandoff(slug, { target: 'agent' }), /接不上/)
  const out = await service.createFinalHandoff(slug, { target: 'external' })
  assert.equal(out.handoff.id, 'h001')
  assert.equal(out.handoff.target, 'external')
  assert.equal(out.handoff.status, 'waiting')
  const hdir = join(dir, 'stages', 'final', 'handoff', 'h001')
  for (const f of ['HANDOFF.md', 'brief.md', 'manifest.json', 'mix-zh.wav', 'subtitles.srt', 'sample.mp4', 'handoff.json']) assert.ok(existsSync(join(hdir, f)), f)
  const md = readFileSync(join(hdir, 'HANDOFF.md'), 'utf8')
  assert.match(md, /EP\.992-final-h001\.mp4/)
  assert.match(md, /stages[\\/]final[\\/]inbox/)
  assert.match(readFileSync(join(hdir, 'brief.md'), 'utf8'), /这里想要分屏/) // 批注原文进包
  assert.match(readFileSync(join(hdir, 'subtitles.srt'), 'utf8'), /-->/)
  assert.ok(existsSync(join(dir, 'stages', 'final', 'inbox')))
})

test('派给 AI：建会话、投递任务书提示词、记会话 id；成片放进收件箱自动导入并标记', async () => {
  const { service, slug, dir } = await makeProject()
  const calls = []
  const ctx = {
    get(name) {
      if (name === 'sessionController') return {
        async create(req) { calls.push(['create', req]); return { sessionId: 's-1' } },
        async selectModel(req) { calls.push(['select', req]) },
        async prompt(req) { calls.push(['prompt', req]); return { accepted: true } },
        async rename(req) { calls.push(['rename', req]); return { title: req.title, seq: 1 } },
      }
      if (name === 'workspaceRegistry') return {
        async create(path, title) {
          calls.push(['ws', path, title])
          return { id: 'w-1', path, title: path.split(/[\\/]/).pop(), async setTitle(t) { calls.push(['wsTitle', t]) } }
        },
      }
      if (name === 'agents') return { get: (id) => (id === 's-1' ? { status: 'idle' } : undefined) }
      if (name === 'sessionQuery') return { async readSurface() { return { events: [{ role: 'assistant', content: [{ type: 'text', text: '已放进收件箱' }] }] } } }
      return null
    },
  }
  service.setFinalAgent(createFinalAgent(ctx, { route: () => ({ provider: 'p', model: 'm' }) }))
  assert.equal(service.getFinalCut(slug).agent.available, true)
  const out = await service.createFinalHandoff(slug, { target: 'agent' })
  assert.equal(out.handoff.agent.sessionId, 's-1')
  const by = (k) => calls.find((c) => c[0] === k)
  assert.equal(by('ws')[1], service.roots.projectsRoot) // 分组：项目根注册成「视频工作台」
  assert.equal(by('ws')[2], '视频工作台')
  assert.deepEqual(by('wsTitle'), ['wsTitle', '视频工作台'])
  assert.deepEqual(by('create')[1], { workspaceId: 'w-1' })
  assert.deepEqual(by('select'), ['select', { sessionId: 's-1', provider: 'p', model: 'm' }])
  assert.equal(by('rename')[1].title, 'EP.992 交接测试 终稿 h001')
  assert.equal(out.handoff.agent.title, 'EP.992 交接测试 终稿 h001')
  assert.equal(out.handoff.agent.group, '视频工作台')
  const prompt = by('prompt')[1]
  assert.equal(prompt.sessionId, 's-1')
  assert.equal(prompt.mode, 'queue')
  assert.match(prompt.content[0].text, /HANDOFF\.md/)
  assert.match(prompt.content[0].text, /不点任何关卡/)
  // 等成片时不能再派第二份（界面按钮禁用；这里只验状态）
  assert.equal(out.handoff.status, 'waiting')
  // AI 把成片放进收件箱
  const inbox = join(dir, 'stages', 'final', 'inbox')
  const file = join(inbox, out.handoff.expectedFile)
  writeFileSync(file, 'not-really-mp4')
  const t = (Date.now() - 60_000) / 1000
  utimesSync(file, t, t)
  const checked = await service.checkFinalInbox(slug)
  assert.equal(checked.importedNow.length, 1)
  assert.equal(checked.importedNow[0].version, 'v001')
  assert.equal(checked.handoff.status, 'imported')
  assert.equal(checked.final.version, 'v001')
  assert.match(checked.message, /收到终稿/)
  assert.match(checked.message, /成片确认仍需开哥点/)
})

test('会话事件里取最后一条助手文字（形状宽松）', () => {
  assert.equal(lastAssistantText([{ role: 'user', content: 'a' }, { role: 'assistant', content: '好的' }, { type: 'tool' }]), '好的')
  assert.equal(lastAssistantText([{ kind: 'assistant-message', message: { content: [{ type: 'text', text: 'x' }, { type: 'text', text: 'y' }] } }]), 'xy')
  assert.equal(lastAssistantText([]), null)
})

test('没有 workspaceRegistry：退回按项目目录建会话（落未分组），不报错', async () => {
  const { service, slug, dir } = await makeProject()
  const calls = []
  const ctx = { get: (name) => (name === 'sessionController' ? { async create(req) { calls.push(req); return { sessionId: 's-2' } }, async prompt() { return { accepted: true } } } : null) }
  service.setFinalAgent(createFinalAgent(ctx))
  const out = await service.createFinalHandoff(slug, { target: 'agent' })
  assert.deepEqual(calls[0], { cwd: dir })
  assert.equal(out.handoff.agent.group, null)
})
