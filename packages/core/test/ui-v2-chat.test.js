/**
 * UI v2 对话坞后端测试（P1）：
 *  - refs 的 id = 原 key；gates/stageStates 反映站状态
 *  - 补丁校验：before 全文匹配、id 存在、只改选中 id
 *  - 应用补丁生成新版本 + 列出受影响下游；改稿不让 key 漂移
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Project } from '../src/project.js'
import { saveCopy } from '../src/copy.js'
import { saveStoryboard, readStoryboard } from '../src/storyboard.js'
import {
  buildStageRefs,
  previewPatches,
  applyPatches,
  readChatState,
  writeChatState,
  gates,
  affectedDownstream,
} from '../src/chat.js'

async function makeProjectWithCopy() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-chat-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  const project = Project.create({ projectsRoot: join(root, 'projects'), slug: 'chat-test', title: '对话测试', episode: 'EP.910' })
  await saveCopy(project, [
    { key: 'hook', text: '兄弟们，|俯卧撑稍微改一下。', silent: null },
    { key: 'how', text: '撑到顶端，|再推一点。', silent: null },
    { key: 'tag', text: '', silent: 2.6 },
  ])
  return project
}

test('refs：口播句 id = key；选中状态可读写；gates 默认未过', async () => {
  const project = await makeProjectWithCopy()
  const refs = buildStageRefs(project, 'script')
  assert.deepEqual(refs.items.map((item) => item.id), ['hook', 'how', 'tag'])
  assert.equal(refs.items[0].text, '兄弟们，|俯卧撑稍微改一下。')
  assert.equal(refs.project.slug, 'chat-test')
  assert.deepEqual(refs.selection, [])
  writeChatState(project, { stage: 'script', selected: ['how'] })
  assert.deepEqual(readChatState(project).selected, ['how'])
  const g = gates(project)
  assert.equal(g.topic, false)
  assert.equal(g.film, false)
})

test('补丁校验：before 必须全文匹配、id 必须存在、只改选中', async () => {
  const project = await makeProjectWithCopy()
  const ok = previewPatches(project, {
    stage: 'script',
    selected: ['how'],
    patches: [{ id: 'how', before: '撑到顶端，|再推一点。', after: '撑到顶端，|再推一点点。', why: '语气' }],
  })
  assert.equal(ok.ok, true, JSON.stringify(ok.results))

  const wrongBefore = previewPatches(project, {
    stage: 'script',
    patches: [{ id: 'how', before: '旧的文本', after: 'x' }],
  })
  assert.equal(wrongBefore.ok, false)
  assert.match(wrongBefore.results[0].problems.join('，'), /before 与当前文本不一致/)

  const notSelected = previewPatches(project, {
    stage: 'script',
    selected: ['hook'],
    patches: [{ id: 'how', before: '撑到顶端，|再推一点。', after: 'x' }],
  })
  assert.equal(notSelected.ok, false)
  assert.match(notSelected.results[0].problems.join('，'), /不在选中范围/)

  const noId = previewPatches(project, {
    stage: 'script',
    patches: [{ id: 'nope', before: 'x', after: 'y' }],
  })
  assert.equal(noId.ok, false)
  assert.match(noId.results[0].problems.join('，'), /id 不存在/)
})

test('应用补丁：生成新版本、只改选中句、key 不漂移、列出下游', async () => {
  const project = await makeProjectWithCopy()
  const before = project.stage('copy').version
  const result = await applyPatches(project, {
    stage: 'script',
    selected: ['how'],
    patches: [{ id: 'how', before: '撑到顶端，|再推一点。', after: '撑到顶端，|再推一点点。', why: '加语气' }],
    note: '测试补丁',
  })
  assert.notEqual(result.version, before)
  assert.equal(result.applied.length, 1)
  assert.ok(result.downstream.includes('S06-voice'))
  const { readCopy } = await import('../src/copy.js')
  const lines = readCopy(project).lines
  assert.equal(lines.find((line) => line.key === 'how').text, '撑到顶端，|再推一点点。')
  assert.equal(lines.find((line) => line.key === 'hook').text, '兄弟们，|俯卧撑稍微改一下。')
  assert.deepEqual(lines.map((line) => line.key), ['hook', 'how', 'tag'])
  assert.equal(affectedDownstream('script').includes('S10-render'), true)
})

test('应用补丁：校验不过时拒绝，不落新版本', async () => {
  const project = await makeProjectWithCopy()
  const before = project.stage('copy').version
  await assert.rejects(
    () =>
      applyPatches(project, {
        stage: 'script',
        patches: [{ id: 'how', before: '对不上', after: 'x' }],
      }),
    /补丁校验未通过/,
  )
  assert.equal(project.stage('copy').version, before)
})

test('分镜补丁：按 scene key 改 picture；topic/produce 不支持补丁', async () => {
  const project = await makeProjectWithCopy()
  await saveStoryboard(project, [
    { scene: 'hook', copy: '兄弟们，|俯卧撑稍微改一下。', picture: 'q34 全景俯卧撑', asset: 'demo-A', seconds: 3 },
    { scene: 'how', copy: '撑到顶端，|再推一点。', picture: '侧面近景', asset: 'demo-B', seconds: 4 },
  ])
  const refs = buildStageRefs(project, 'storyboard')
  assert.deepEqual(refs.items.map((item) => item.id), ['hook', 'how'])
  const applied = await applyPatches(project, {
    stage: 'storyboard',
    patches: [{ id: 'how', before: '侧面近景', after: '侧面近景，肩胛前送 3 cm' }],
  })
  assert.ok(applied.version)
  assert.throws(() => previewPatches(project, { stage: 'topic', patches: [] }), /不支持 vwb-patch/)
})

test('第一版：空口播稿 + 改前全空 → 整版新建落画布；有稿后同样补丁仍被拒', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-chat-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  const project = Project.create({ projectsRoot: join(root, 'projects'), slug: 'first-draft', title: '第一版', episode: 'EP.911' })
  const patches = [
    { id: 'hook', before: '', after: '兄弟们，|先别急着压腿。' },
    { id: 'outro', before: '', after: '练完再上地板。' },
  ]
  const preview = previewPatches(project, { stage: 'script', patches, selected: [] })
  assert.equal(preview.ok, true)
  assert.equal(preview.firstDraft, true)
  const applied = await applyPatches(project, { stage: 'script', patches, selected: [] })
  assert.ok(applied.version)
  assert.deepEqual(buildStageRefs(project, 'script').items.map((item) => item.id), ['hook', 'outro'])
  const again = previewPatches(project, { stage: 'script', patches: [{ id: 'new1', before: '', after: 'x' }], selected: [] })
  assert.equal(again.ok, false)
})

test('第一版口播：同 key 多句合成一段（EP.946：26 条全报重复）', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-chat-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  const project = Project.create({ projectsRoot: join(root, 'projects'), slug: 'first-dupe', title: '第一版', episode: 'EP.913' })
  const patches = [
    { id: 'hook', before: '', after: '兄弟们，' },
    { id: 'hook', before: '', after: '|先别急着压腿。' },
    { id: 'cause', before: '', after: '久坐一天，' },
    { id: 'cause', before: '', after: '髋前侧就紧了。' },
    { id: 'hook', before: '', after: '真的。' },
  ]
  const preview = previewPatches(project, { stage: 'script', patches, selected: [] })
  assert.equal(preview.ok, true)
  assert.deepEqual(preview.results.map((item) => [item.id, item.after]), [
    ['hook', '兄弟们，|先别急着压腿。|真的。'],
    ['cause', '久坐一天，|髋前侧就紧了。'],
  ])
  await applyPatches(project, { stage: 'script', patches, selected: [] })
  assert.deepEqual(buildStageRefs(project, 'script').items.map((item) => item.id), ['hook', 'cause'])
})

test('第一版：空分镜 + 改前全空 → 整版新建', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-chat-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  const project = Project.create({ projectsRoot: join(root, 'projects'), slug: 'first-board', title: '第一版分镜', episode: 'EP.912' })
  await saveCopy(project, [
    { key: 'hook', text: '久坐最吃亏的，|是臀大肌。', silent: null },
    { key: 'ex1', text: '第一个动作，|臀桥。', silent: null },
    { key: 'outro', text: '练起来。', silent: null },
    { key: 'tag', text: '', silent: 2.6 },
  ])
  // 自造 S1/S2 编号不认：分镜一段口播一镜，id 必须是口播 key
  await assert.rejects(
    applyPatches(project, { stage: 'storyboard', patches: [{ id: 'S1', before: '', after: '站姿' }], selected: [] }),
    /应为口播段 key/,
  )
  const patches = [{ id: 'hook', before: '', after: '坐姿塌腰，红圈到臀大肌' }, { id: 'ex1', before: '', after: '臀桥侧面' }]
  const applied = await applyPatches(project, { stage: 'storyboard', patches, selected: [] })
  assert.ok(applied.version)
  // 按口播顺序一段一镜；漏写的 outro 也建行（画面空），tag 不单独成镜；口播句带上
  const rows = readStoryboard(project).rows
  assert.deepEqual(rows.map((row) => row.scene), ['hook', 'ex1', 'outro'])
  assert.equal(rows[0].copy, '久坐最吃亏的，|是臀大肌。')
  assert.equal(rows[2].picture, '')
  // AI 写的分镜不替人过关：只进待开哥确认
  assert.equal(project.stage('storyboard').state, 'needs_review')
})

test('第一版分镜宽容落盘：before 填了口播句也算第一版；S1/S2/S3 条数对上按顺序映射', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-chat-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  const project = Project.create({ projectsRoot: join(root, 'projects'), slug: 'first-board-loose', title: '分镜宽容', episode: 'EP.914' })
  await saveCopy(project, [
    { key: 'hook', text: '久坐最吃亏的，|是臀大肌。', silent: null },
    { key: 'ex1', text: '第一个动作，|臀桥。', silent: null },
    { key: 'outro', text: '练起来。', silent: null },
    { key: 'tag', text: '', silent: 2.6 },
  ])
  const withBefore = [
    { id: 'hook', before: '久坐最吃亏的，|是臀大肌。', after: '坐姿塌腰' },
    { id: 'hook', before: '', after: '红圈到臀大肌' },
    { id: 'tag', before: '', after: '片尾' },
  ]
  const preview = previewPatches(project, { stage: 'storyboard', patches: withBefore, selected: [] })
  assert.equal(preview.ok, true)
  assert.equal(preview.firstDraft, true)
  assert.deepEqual(preview.results.map((item) => [item.id, item.after]), [['hook', '坐姿塌腰|红圈到臀大肌']])
  const numbered = [
    { id: 'S1', before: '', after: 'a' },
    { id: 'S2', before: '', after: 'b' },
    { id: 'S3', before: '', after: 'c' },
  ]
  await applyPatches(project, { stage: 'storyboard', patches: numbered, selected: [] })
  assert.deepEqual(readStoryboard(project).rows.map((row) => [row.scene, row.picture]), [['hook', 'a'], ['ex1', 'b'], ['outro', 'c']])
})

test('第一版分镜：after 写成对象也能落盘（画面拍平、asset/秒数单独带出）', async () => {
  const root = mkdtempSync(join(tmpdir(), 'vwb-chat-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  const project = Project.create({ projectsRoot: join(root, 'projects'), slug: 'first-board-obj', title: '分镜对象', episode: 'EP.915' })
  await saveCopy(project, [
    { key: 'hook', text: '久坐最吃亏的，|是臀大肌。', silent: null },
    { key: 'ex1', text: '第一个动作，|臀桥。', silent: null },
  ])
  const patches = [{ id: 'hook', before: '', after: { camera: 'side 侧面', a: '坐姿塌腰', overlay: '红圈臀大肌', dur: '3.4 s', asset: 'h-chair-sit-to-stand', note: '主动' } }]
  await applyPatches(project, { stage: 'storyboard', patches, selected: [] })
  const rows = readStoryboard(project).rows
  assert.equal(rows[0].picture, 'side 侧面；坐姿塌腰；红圈臀大肌')
  assert.equal(rows[0].asset, 'h-chair-sit-to-stand')
  assert.equal(rows[0].seconds, 3.4)
  assert.equal(rows[1].picture, '')
})

test('口播插段：insertBefore 新 id 插在选中段前；没写锚点只选中一段也插在前面；旧 key 不漂移（开哥 EP.947 21:28）', async () => {
  const project = await makeProjectWithCopy()
  const bad = previewPatches(project, { stage: 'script', selected: ['how'], patches: [{ id: 'hook', before: '', after: 'x', insertBefore: 'how' }] })
  assert.equal(bad.ok, true) // 撞名自动改名（21:52 起）
  assert.equal(bad.results[0].id, 'hookb')
  const outside = previewPatches(project, { stage: 'script', selected: ['how'], patches: [{ id: 'intro', before: '', after: 'x', insertBefore: 'hook' }] })
  assert.match(outside.results[0].problems.join('，'), /不在选中范围/)
  await applyPatches(project, { stage: 'script', selected: ['how'], patches: [{ id: 'intro', before: '', after: '先说为什么。|再看动作。', insertBefore: 'how' }] })
  const { readCopy } = await import('../src/copy.js')
  assert.deepEqual(readCopy(project).lines.map((line) => line.key), ['hook', 'intro', 'how', 'tag'])
  await applyPatches(project, { stage: 'script', selected: ['tag'], patches: [{ id: 'fix', before: '', after: '收个尾。' }] })
  assert.deepEqual(readCopy(project).lines.map((line) => line.key), ['hook', 'intro', 'how', 'fix', 'tag'])
  await applyPatches(project, { stage: 'script', selected: ['hook'], patches: [{ id: 'more', before: '', after: '补一句。', insertAfter: 'hook' }] })
  assert.deepEqual(readCopy(project).lines.map((line) => line.key), ['hook', 'more', 'intro', 'how', 'fix', 'tag'])
  // AI 把选中段原文塞进 before（EP.947 21:35）：仍按插段处理
  const howText = readCopy(project).lines.find((line) => line.key === 'how').text
  await applyPatches(project, { stage: 'script', selected: ['how'], patches: [{ id: 'lead', before: howText, after: '先垫一句。' }] })
  assert.deepEqual(readCopy(project).lines.map((line) => line.key), ['hook', 'more', 'intro', 'lead', 'how', 'fix', 'tag'])
})

test('口播段头：开哥手动加「过渡」段，只改分组不出新版；AI 插段带 section 直接成段（EP.947 21:42）', async () => {
  const { setCopySection, readCopySections, buildStageRefs: refsOf } = await import('../src/chat.js')
  const project = await makeProjectWithCopy()
  const before = project.stage('copy').version
  const out = setCopySection(project, { key: 'how', name: '过渡' })
  assert.equal(project.stage('copy').version, before)
  assert.deepEqual(out.breaks, { how: '过渡' })
  const names = out.sections.map((segment) => segment.name)
  assert.ok(names.includes('过渡'))
  assert.equal(out.sections.find((segment) => segment.name === '过渡').custom, true)
  setCopySection(project, { key: 'how', name: '' })
  assert.deepEqual(readCopySections(project), {})
  assert.throws(() => setCopySection(project, { key: 'nope', name: 'x' }), /不在当前口播里/)
  await applyPatches(project, { stage: 'script', selected: ['how'], patches: [{ id: 'bridge', before: '', after: '先垫一句。', insertBefore: 'how', section: '过渡' }] })
  assert.deepEqual(readCopySections(project), { bridge: '过渡' })
})

test('样片回填：分镜 refs 每镜带上样片里导演实际做的画面，草稿不动（EP.947 21:40）', async () => {
  const { saveDirector, ruleDirector } = await import('../src/director.js')
  const project = await makeProjectWithCopy()
  const rows = [
    { scene: 'hook', copy: '兄弟们，|俯卧撑稍微改一下。', picture: '粗稿', asset: 'demo-A', seconds: 3 },
    { scene: 'how', copy: '撑到顶端，|再推一点。', picture: '', asset: 'demo-B', seconds: 4 },
  ]
  await saveStoryboard(project, rows)
  assert.equal(buildStageRefs(project, 'storyboard').items[0].actual, null)
  saveDirector(project, ruleDirector({ rows }))
  const items = buildStageRefs(project, 'storyboard').items
  assert.equal(items[0].text, '粗稿')
  assert.ok(items[0].actual.text.length > 0)
  assert.match(items[1].actual.text, /到下一镜/)
})

test('拆段：新段 id 撞了已有句自动改名，不报错（EP.947 21:52 cause2）', async () => {
  const project = await makeProjectWithCopy()
  const { readCopy } = await import('../src/copy.js')
  const keys = readCopy(project).lines.map((line) => line.key)
  const taken = keys[1]
  const preview = previewPatches(project, { stage: 'script', selected: [keys[0]], patches: [{ id: taken, before: '', after: '新的一段。', insertAfter: keys[0] }] })
  assert.equal(preview.ok, true)
  assert.equal(preview.results[0].id, taken + 'b')
  assert.equal(preview.results[0].renamedFrom, taken)
  await applyPatches(project, { stage: 'script', selected: [keys[0]], patches: [{ id: taken, before: '', after: '新的一段。', insertAfter: keys[0] }] })
  assert.deepEqual(readCopy(project).lines.map((line) => line.key).slice(0, 3), [keys[0], taken + 'b', taken])
})
