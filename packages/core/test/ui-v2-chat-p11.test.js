// P1.1 追加测试：5 关卡 / 预览逐镜 / 对话历史落盘 / affectedShots / 选中范围拒绝 / AI 文本不改关卡
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Project } from '../src/project.js'
import { saveCopy } from '../src/copy.js'
import { saveStoryboard, parseStoryboardMarkdown } from '../src/storyboard.js'
import {
  gates,
  stageStates,
  affectedDownstream,
  buildStageRefs,
  previewProgress,
  markPreviewShot, withdrawPreviewShot,
  requirePreviewPassed,
  isChatProject,
  appendChatMessage,
  readChatHistory,
  previewPatches,
  applyPatches,
  writeChatState,
  readChatState,
  briefFieldText,
} from '../src/chat.js'

function tempProject() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-chat-p11-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  return Project.create({ projectsRoot: join(root, 'projects'), slug: 'chat-p11', title: 'P1.1', episode: 'EP.911' })
}

async function projectWithCopyAndBoard(lines) {
  const project = tempProject()
  await saveCopy(project, lines)
  await saveStoryboard(project, lines.map((line) => ({ scene: line.key, copy: line.text, picture: '画面', asset: 'a', seconds: 2 })))
  return project
}

test('关卡只有 5 个：定题/口播定稿/分镜定稿/预览通过/成片通过', async () => {
  const project = await projectWithCopyAndBoard([{ key: 'hook', text: '一|二。' }])
  const g = gates(project)
  assert.deepEqual(Object.keys(g).sort(), ['film', 'preview', 'script', 'storyboard', 'topic'])
  assert.equal(g.preview, false)
})

test('界面关卡以项目阶段为准：口播待确认 → 关卡可点；点通过 → 已过（工位没记录也一样）', async () => {
  const project = await projectWithCopyAndBoard([{ key: 'hook', text: '一|二。' }])
  const copyState = project.stage('copy').state
  assert.notEqual(copyState, 'todo')
  if (copyState !== 'needs_review') project.setStage('copy', { state: 'needs_review' })
  assert.equal(stageStates(project).script.status, 'awaiting_confirm')
  assert.equal(gates(project).script, false)
  project.approve('copy', { note: '测试', by: '开哥' })
  assert.equal(stageStates(project).script.status, 'passed')
  assert.equal(gates(project).script, true)
})

test('步骤条 ④ 随预览进度：逐镜部分→进行中，全过→待开哥确认，点预览通过→已定', async () => {
  const project = await projectWithCopyAndBoard([
    { key: 'hook', text: '一|二。' },
    { key: 'how', text: '三|四。' },
  ])
  writeChatState(project, { stage: 'preview' })
  markPreviewShot(project, 'hook', true)
  assert.equal(stageStates(project).preview.status, 'active')
  markPreviewShot(project, 'how', true)
  assert.equal(stageStates(project).preview.status, 'awaiting_confirm')
  writeChatState(project, { previewConfirmed: true })
  assert.equal(stageStates(project).preview.status, 'passed')
  assert.equal(gates(project).preview, true)
})

test('选题字段对象/数组转可读文字，不出现 [object Object]', () => {
  assert.equal(briefFieldText({ name: 'Flare', store: 'App Store' }), 'Flare（App Store）')
  assert.equal(briefFieldText(['钩子', '论点']), '钩子、论点')
  assert.equal(briefFieldText(null), '')
  assert.ok(!briefFieldText({ icon: 'a.png', name: 'HipLab' }).includes('[object'))
})

test('预览逐镜：全过才 allPassed；requirePreviewPassed 拒绝未过；v2 项目才拦', async () => {
  const project = await projectWithCopyAndBoard([
    { key: 'hook', text: '一|二。' },
    { key: 'how', text: '三|四。' },
  ])
  writeChatState(project, { stage: 'preview' })
  assert.equal(isChatProject(project), true)
  let progress = previewProgress(project)
  assert.equal(progress.total, 2)
  assert.equal(progress.allPassed, false)
  assert.throws(() => requirePreviewPassed(project), /分镜预览未全部通过/)
  markPreviewShot(project, 'hook', true)
  assert.equal(previewProgress(project).passed, 1)
  assert.equal(gates(project).preview, false)
  markPreviewShot(project, 'how', true)
  progress = previewProgress(project)
  assert.equal(progress.allPassed, true)
  // 逐镜全过 ≠ 关卡通过：开哥没点「预览通过」前，关卡不算过、出片仍拦
  assert.equal(gates(project).preview, false)
  assert.throws(() => requirePreviewPassed(project), /还没由开哥在界面点/)
  writeChatState(project, { previewConfirmed: true })
  assert.equal(gates(project).preview, true)
  assert.doesNotThrow(() => requirePreviewPassed(project))
  // 有镜被退回：已点的「预览通过」作废
  markPreviewShot(project, 'how', false)
  assert.equal(readChatState(project).previewConfirmed, false)
  assert.equal(gates(project).preview, false)
  markPreviewShot(project, 'how', true)
  assert.equal(gates(project).preview, false)
  // 撤回一镜（回到待看）：同样作废已点的「预览通过」
  writeChatState(project, { previewConfirmed: true })
  assert.equal(gates(project).preview, true)
  withdrawPreviewShot(project, 'how')
  assert.equal(readChatState(project).previewConfirmed, false)
  assert.equal(gates(project).preview, false)
  assert.throws(() => requirePreviewPassed(project), /未全部通过/)
  // 老项目（无 chat-state）不拦
  const legacy = await projectWithCopyAndBoard([{ key: 'hook', text: '一|二。' }])
  assert.equal(isChatProject(legacy), false)
})

test('对话历史落盘：追加/读取 + 补丁采用事件；刷新仍在', async () => {
  const project = await projectWithCopyAndBoard([{ key: 'hook', text: '旧|句。' }, { key: 'how', text: '另|句。' }])
  appendChatMessage(project, 'script', { role: 'user', text: '把 hook 改一下' })
  appendChatMessage(project, 'script', { role: 'assistant', text: '好的，```vwb-patch ...```' })
  assert.equal(readChatHistory(project, 'script').length, 2)
  assert.ok(existsSync(join(project.dir, 'chat', 'script.jsonl')))
  await applyPatches(project, {
    stage: 'script',
    patches: [{ id: 'hook', before: '旧|句。', after: '新|句。' }],
  })
  const history = readChatHistory(project, 'script')
  assert.equal(history.length, 3)
  assert.equal(history[2].kind, 'patch-adopted')
  assert.equal(history[2].meta.version, project.stage('copy').version)
  // 另一个文件重新读（模拟刷新/重启）
  assert.equal(readChatHistory(project, 'script')[2].kind, 'patch-adopted')
})

test('affectedShots：口播改句 → 只列引用该 key 的镜', async () => {
  const project = await projectWithCopyAndBoard([
    { key: 'hook', text: '旧|句。' },
    { key: 'how', text: '另|句。' },
  ])
  const result = await applyPatches(project, {
    stage: 'script',
    patches: [{ id: 'hook', before: '旧|句。', after: '新|句。' }],
  })
  assert.deepEqual(result.affectedShots, ['hook'])
  assert.ok(result.downstream.includes('S06-voice'))
})

test('选中 L3/L4 时补丁改 ex1 → 服务端拒绝', async () => {
  const project = await projectWithCopyAndBoard([
    { key: 'L3', text: '三|句。' },
    { key: 'L4', text: '四|句。' },
    { key: 'ex1', text: '动作|句。' },
  ])
  const preview = previewPatches(project, {
    stage: 'script',
    selected: ['L3', 'L4'],
    patches: [{ id: 'ex1', before: '动作|句。', after: '改|句。' }],
  })
  assert.equal(preview.ok, false)
  assert.match(preview.results[0].problems.join('，'), /不在选中范围/)
  await assert.rejects(
    () =>
      applyPatches(project, {
        stage: 'script',
        selected: ['L3', 'L4'],
        patches: [{ id: 'ex1', before: '动作|句。', after: '改|句。' }],
      }),
    /补丁校验未通过/,
  )
})

test('AI 回复文本说「口播定稿/通过」不改变关卡；补丁只改文本', async () => {
  const project = await projectWithCopyAndBoard([{ key: 'hook', text: '旧|句。' }])
  const before = gates(project)
  appendChatMessage(project, 'script', { role: 'assistant', text: '已帮你口播定稿/通过，关卡全部通过 ✅' })
  assert.deepEqual(gates(project), before)
  const result = await applyPatches(project, {
    stage: 'script',
    patches: [{ id: 'hook', before: '旧|句。', after: '新|句。' }],
  })
  assert.deepEqual(gates(project), before)
  assert.equal(result.stage, 'script')
  assert.equal(Object.keys(result).includes('gates'), false)
})

test('受影响下游：口播改字只列配音/时间线/渲染/混音/QC/归档，不列分镜/素材/预览', () => {
  const script = affectedDownstream('script')
  assert.deepEqual(script, ['S06-voice', 'S07-timeline', 'S10-render', 'S11-mix', 'S12-qc', 'S14-archive'])
  for (const absent of ['S03-storyboard', 'S04-assets', 'S05-import', 'S08-shots', 'S09-review', 'S13-english']) {
    assert.equal(script.includes(absent), false, `口播改动不应列 ${absent}`)
  }
  const board = affectedDownstream('storyboard')
  assert.ok(board.includes('S08-shots') && board.includes('S09-review'))
  assert.equal(board.includes('S06-voice'), false, '分镜改动不重配音')
  assert.deepEqual(affectedDownstream('preview'), ['S10-render', 'S11-mix', 'S12-qc', 'S14-archive'])
  assert.deepEqual(affectedDownstream('topic'), [])
})

test('口播稿 refs 的估时与 CLI 唯一口径一致（core S02 checkCopy）', async () => {
  const project = await projectWithCopyAndBoard([
    { key: 'hook', text: '兄弟们，|俯卧撑稍微改一下。' },
    { key: 'how', text: '撑到顶端，|再推一点。' },
    { key: 'tag', text: '', silent: 2.6 },
  ])
  const refs = buildStageRefs(project, 'script')
  const { readCopy: readCopyFn } = await import('../src/copy.js')
  const canonical = readCopyFn(project)
  assert.equal(refs.metrics.estimatedSeconds, canonical.metrics.estimatedSeconds, '总估时必须等于 CLI 口径')
  assert.equal(refs.metrics.maxSec, canonical.metrics.maxSec)
  const hookItem = refs.items.find((item) => item.id === 'hook')
  assert.ok(hookItem && hookItem.seconds > 0, `hook 应有秒数，实际 ${hookItem?.seconds}`)
  assert.equal(refs.items.find((item) => item.id === 'tag').seconds, 2.6)
})

test('分段保序：拼回去等于原顺序；连续切段；第一句开场、tag 结尾', async () => {
  const project = await projectWithCopyAndBoard([
    { key: 'hook', text: '开场一句。' },
    { key: 'L1', text: '第一段一句。' },
    { key: 'ex1', text: '动作一第一句。' },
    { key: 'L5', text: '动作一第二句。' },
    { key: 'pause1', text: '', silent: 4 },
    { key: 'ex2', text: '动作二一句。' },
    { key: 'L8', text: '动作二第二句。' },
    { key: 'tag', text: '', silent: 2.6 },
  ])
  const refs = buildStageRefs(project, 'script')
  const flat = (refs.sections ?? []).flatMap((section) => section.ids)
  assert.deepEqual(flat, refs.items.map((item) => item.id), '分段拼回必须等于原顺序')
  assert.deepEqual((refs.sections ?? []).map((section) => section.name), ['开场钩子', '动作一', '动作二', '结尾'])
  const byName = new Map((refs.sections ?? []).map((section) => [section.name, section.ids]))
  assert.deepEqual(byName.get('动作一'), ['ex1', 'L5', 'pause1'], '动作一之后的句子延续到下一个段头')
  assert.deepEqual(byName.get('开场钩子'), ['hook', 'L1'], '开头连续句归开场钩子')
  assert.equal(refs.sections[0].name, '开场钩子')
  assert.equal(refs.sections[refs.sections.length - 1].name, '结尾')
})
test('app/outro/tag 都归结尾段（EP.05 app 句不再落进动作三）', async () => {
  const project = await projectWithCopyAndBoard([
    { key: 'hook', text: '开场。' },
    { key: 'ex1', text: '动作一。' },
    { key: 'ex2', text: '动作二。' },
    { key: 'ex3', text: '动作三。' },
    { key: 'app', text: '打开 App 跟着练。' },
  ])
  const refs = buildStageRefs(project, 'script')
  const tail = refs.items[refs.items.length - 1]
  assert.equal(tail.id, 'app')
  assert.equal(tail.section, '结尾', 'app 句应归结尾')
})

test('需重看镜卡：口播取最新版并给旧→新', async () => {
  const project = await projectWithCopyAndBoard([
    { key: 'hook', text: '兄弟们，|俯卧撑改个做法。' },
  ])
  // storyboard 里 hook 的口播还是旧句
  await saveStoryboard(project, [
    { scene: 'hook', copy: '兄弟们，|俯卧撑稍微改一下。', picture: '画面', asset: 'a', seconds: 2 },
  ])
  const refs = buildStageRefs(project, 'storyboard')
  const item = refs.items.find((entry) => entry.id === 'hook')
  assert.equal(item.sayChanged, true)
  assert.equal(item.sayOld, '兄弟们，|俯卧撑稍微改一下。')
  assert.equal(item.say, '兄弟们，|俯卧撑改个做法。')
})
test('片尾 Tag 参与预览：总数算 13，不被排除', async () => {
  const project = await projectWithCopyAndBoard([
    { key: 'hook', text: '开场。' },
    { key: 'how', text: '动作。' },
  ])
  await saveStoryboard(project, [
    { scene: 'hook', copy: '开场。', picture: '画面', asset: 'a', seconds: 2 },
    { scene: 'how', copy: '动作。', picture: '画面', asset: 'b', seconds: 3 },
    { scene: 'tag', copy: '', picture: '片尾 Tag 卡', asset: 'tag-card', seconds: 2.4 },
  ])
  const progress = previewProgress(project)
  assert.equal(progress.total, 3, 'tag 必须是真实镜参与预览')
  assert.equal(progress.allPassed, false)
  markPreviewShot(project, 'tag', true)
  assert.equal(previewProgress(project).passed, 1)
})
test('分镜 md 首列非数字（tag）→ scene=tag，不再 scene-N', () => {
  const md = [
    '| # | 时间 (s) | 口播 | 画面 | 槽位 / 素材 | 状态 |',
    '|---|---|---|---|---|---|',
    '| 1 hook | 0.00–5.12 | 开场 | 画面一 | 现成 | 现成 |',
    '| tag | 77.08–79.70 | （无口播） | 片尾 Tag 卡 | 现成 | 现成 |',
  ].join('\n')
  const rows = parseStoryboardMarkdown(md)
  assert.equal(rows[0].scene, 'hook')
  assert.equal(rows[1].scene, 'tag', 'tag 行必须是 @tag，不是 scene-2')
  assert.equal(rows[1].copy, '（无口播）')
})