import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import {
  DIRECTOR_CAMERAS, DIRECTOR_CAPTIONS, DIRECTOR_DECOR, DIRECTOR_EMPHASIS, DIRECTOR_ENTERS, DIRECTOR_EXITS, DIRECTOR_LAYOUTS, DIRECTOR_TRANSITIONS,
  MAX_SAME_LAYOUT_RUN, buildDirectorPrompt, inferIntent, readDirector, resolveDirectorShot, ruleDirector, runDirector, shotPoint, validateDirector,
} from '../src/director.js'
import { builtinTemplates, checkGuidanceClaims, templateDraftFromReply, templateSummary, validateLook, DEFAULT_LOOK, MOCK_AI_TEMPLATE } from '../src/video-templates.js'
import { saveStoryboard, readStoryboard, updateShotHints } from '../src/storyboard.js'
import { DIRECTOR_CAPS } from '../../../TEMPLATE/engine/shots-engine.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const ROWS = [
  { scene: 'hook', copy: '你的手腕，撑得住吗？', picture: '开场' },
  { scene: 'move', copy: '第一个动作，单头哑铃内旋。', picture: '动作演示', asset: 'x' },
  { scene: 'why', copy: '为什么会酸？压力全在腕骨上。', picture: '原因', notes: '这里想要分屏，重音处抖一下' },
  { scene: 'dose', copy: '每天三组，慢下两秒。', picture: '要点' },
]
const COPY = new Map([['hook', '你的手腕，^撑得住吗？'], ['move', '第一个动作，^单头哑铃内旋。'], ['why', '为什么会酸？压力全在^腕骨上。'], ['dose', '每天三组，^慢下两秒。']])
const street = builtinTemplates().find((t) => t.id === 'street-fullbleed')

test('引擎能力表与 core 导演枚举一致（导演只能选引擎画得出来的）', () => {
  assert.deepEqual(DIRECTOR_CAPS.layouts, [...DIRECTOR_LAYOUTS])
  assert.deepEqual(DIRECTOR_CAPS.cameras, [...DIRECTOR_CAMERAS])
  assert.deepEqual(DIRECTOR_CAPS.enters, [...DIRECTOR_ENTERS])
  assert.deepEqual(DIRECTOR_CAPS.exits, [...DIRECTOR_EXITS])
  assert.deepEqual(DIRECTOR_CAPS.captions, [...DIRECTOR_CAPTIONS])
  assert.deepEqual(DIRECTOR_CAPS.emphasis, [...DIRECTOR_EMPHASIS])
  assert.deepEqual(DIRECTOR_CAPS.transitions, [...DIRECTOR_TRANSITIONS])
  assert.deepEqual(DIRECTOR_CAPS.decor, [...DIRECTOR_DECOR])
})

test('规则导演：意图 → 构图；关键词取 ^ 后；批注里的原语被采纳并写处理说明', () => {
  assert.equal(inferIntent(ROWS[0], 0, 4), 'hook')
  assert.equal(inferIntent(ROWS[1], 1, 4), 'demo')
  assert.equal(inferIntent(ROWS[2], 2, 4), 'compare')
  assert.equal(shotPoint('压力全在^腕骨上。'), '腕骨上')
  const { shots } = ruleDirector({ rows: ROWS, template: street, copyLines: COPY })
  assert.deepEqual(shots.map((s) => s.layout), ['poster', 'full-bleed', 'split', 'boxed-center'])
  assert.equal(shots[0].captionAnim, 'punch')
  const why = shots.find((s) => s.key === 'why')
  assert.equal(why.emphasis[0].kind, 'shake')
  assert.match(why.notesHandling, /采纳：分屏构图、重音抖动/)
  assert.equal(shots.at(-1).transition, 'cut')
  for (const s of shots) assert.ok(s.note.length > 4)
})

test('同一构图不连续超过 2 镜', () => {
  const rows = Array.from({ length: 6 }, (_, i) => ({ scene: `ex${i + 1}`, copy: '慢慢做', picture: '动作演示', intent: 'demo' }))
  const { shots, fixes } = ruleDirector({ rows, template: street })
  let run = 1
  for (let i = 1; i < shots.length; i++) { run = shots[i].layout === shots[i - 1].layout ? run + 1 : 1; assert.ok(run <= MAX_SAME_LAYOUT_RUN) }
  assert.ok(fixes.some((f) => /连续/.test(f)))
})

test('导演稿校验：非法值回落、未知字段丢弃、强调词不在口播改按时间、批注处理必填', () => {
  const doc = { shots: [
    { key: 'hook', layout: 'hologram', camera: { move: 'orbit', amount: 2 }, captionAnim: 'rainbow', decor: ['sticker', 'fireworks'], transition: 'whip', sound: 'boom' },
    { key: 'why', layout: 'split', emphasis: [{ word: '不存在的词', kind: 'zoom' }], note: '原因镜分屏' },
    { key: 'ghost', layout: 'poster' },
  ] }
  const { shots, fixes } = validateDirector(doc, { rows: ROWS, template: street, copyLines: COPY, durations: { why: 2.4 } })
  const hook = shots[0]
  assert.equal(hook.layout, 'poster') // 回落规则值
  assert.equal(hook.camera.move, 'push-in')
  assert.equal(hook.camera.amount, 0.3)
  assert.equal(hook.captionAnim, 'punch')
  assert.deepEqual(hook.decor, ['sticker'])
  const text = fixes.join('\n')
  for (const re of [/hologram/, /orbit/, /超出 0–0.3/, /rainbow/, /fireworks/, /whip/, /不认识的字段 sound/, /ghost 不在分镜里/, /强调词「不存在的词」不在/, /没写「对批注的处理」/]) assert.match(text, re)
  const why = shots.find((s) => s.key === 'why')
  assert.equal(why.emphasis[0].word, undefined)
  assert.equal(why.emphasis[0].at, 1.2)
  assert.ok(why.notesHandling)
  assert.equal(shots.at(-1).transition, 'cut')
})

test('导演提示词逐镜带入批注，要求 notesHandling；mock 模型导演落盘 stages/picture/v001', async () => {
  const prompt = buildDirectorPrompt({ rows: ROWS, template: street, copyLines: COPY })
  const user = prompt.messages[0].content
  assert.match(user, /开哥批注：这里想要分屏，重音处抖一下/)
  assert.match(user, /画面草稿（仅供参考，不约束成片）/)
  assert.match(prompt.system, /notesHandling/)
  const root = makeTempDir('director')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    let seen = ''
    const llm = {
      getModelStatus: () => ({ available: true, model: 'mock-model' }),
      complete: async (req) => { seen = req.messages[0].content; return { text: '```json\n' + JSON.stringify({ shots: [{ key: 'why', layout: 'split', notesHandling: '采纳：分屏；抖动用 shake', emphasis: [{ word: '腕骨上', kind: 'shake' }] }] }) + '\n```', model: 'mock-model' } },
    }
    const saved = await runDirector({ project, rows: ROWS, template: street, copyLines: COPY, llm, timelineVersion: 'tl1' })
    assert.match(seen, /开哥批注/)
    assert.equal(saved.version, 'v001')
    assert.ok(existsSync(join(project.dir, 'stages', 'picture', 'v001', 'director.json')))
    const doc = readDirector(project)
    assert.equal(doc.model, 'mock-model')
    assert.equal(doc.shots.find((s) => s.key === 'why').notesHandling, '采纳：分屏；抖动用 shake')
    // 模型挂了 → 规则导演兜底并记录
    const bad = await runDirector({ project, rows: ROWS, template: street, copyLines: COPY, llm: { getModelStatus: () => ({ available: true }), complete: async () => { throw new Error('boom') } } })
    assert.equal(bad.version, 'v002')
    assert.equal(bad.record.model, 'rules')
    assert.match(bad.record.fixes[0], /模型导演失败（boom）/)
    // 单镜重导：只换这一镜
    const one = await runDirector({ project, rows: ROWS, template: street, copyLines: COPY, onlyKey: 'dose', mock: true })
    const prev = bad.record.shots
    assert.notEqual(one.record.shots.find((s) => s.key === 'dose').layout, prev.find((s) => s.key === 'dose').layout)
    assert.deepEqual(one.record.shots.find((s) => s.key === 'hook'), prev.find((s) => s.key === 'hook'))
  } finally {
    cleanTempDir(root)
  }
})

test('强调词对齐配音字幕时间（绝对秒）', () => {
  const r = resolveDirectorShot({ key: 'why', layout: 'split', emphasis: [{ word: '腕骨', kind: 'zoom' }, { kind: 'flash', at: 0.5 }] }, { start: 5, end: 7 }, [['为什么会酸？压力全在腕骨上。', 5, 7, 'why']])
  assert.equal(r.emphasis[0].t, Math.round((5 + (2 * 10) / 14) * 1000) / 1000)
  assert.equal(r.emphasis[1].t, 5.5)
})

test('look 校验与摘要；经验说明能力核对；AI 新建强制拉开差异', () => {
  const { look, fixes } = validateLook({ layouts: ['poster', 'carousel'], captionAnims: ['pop'], decor: ['sticker', 'texture'], pace: 'warp', foo: 1 })
  assert.deepEqual(look.layouts, ['poster'])
  assert.equal(look.texture, 'concrete')
  assert.equal(look.pace, 'restrained')
  assert.equal(fixes.length, 3)
  assert.equal(templateSummary({ look: street.look }), '可用构图 4 种 · 字幕关键词放大 · 节奏快 · 贴纸+纹理+色块')
  assert.equal(templateSummary({ look: DEFAULT_LOOK }), '可用构图 4 种 · 字幕静态 · 节奏克制 · 无装饰')
  const g = checkGuidanceClaims('适合讲动作。\n贴纸感标签、颜色更脏。\n手绘涂鸦笔刷风。\n大字报开场。', { ...DEFAULT_LOOK })
  assert.equal(g.guidance, '适合讲动作。\n大字报开场。')
  assert.equal(g.removed.length, 2)
  // 「涂鸦嘻哈」只换了颜色：动效倾向和当前一样 → 自动改成看得出差异的组合，并删掉画不出来的说明
  const reply = { name: '涂鸦嘻哈', style: MOCK_AI_TEMPLATE.style, look: { ...DEFAULT_LOOK }, guidance: '贴纸感标签，大字靠下。\n喷漆笔触的标题。\n适合街舞类动作。' }
  const { draft, fixes: f2 } = templateDraftFromReply(reply, { current: builtinTemplates()[0], description: '涂鸦嘻哈风' })
  assert.notEqual(draft.look.captionAnims[0], 'static')
  assert.ok(draft.look.decor.includes('sticker'))
  assert.ok(f2.some((x) => /自动改成/.test(x)))
  assert.ok(f2.some((x) => /喷漆笔触/.test(x)))
  assert.match(draft.guidance, /贴纸感标签/) // 贴纸已开 → 保留
  assert.doesNotMatch(draft.guidance, /喷漆/)
  // 明说只换颜色 → 不强制
  const only = templateDraftFromReply(reply, { current: builtinTemplates()[0], description: '只换颜色' })
  assert.equal(only.draft.look.captionAnims[0], 'static')
})

test('批注：读写不改关卡、让导演过期；定稿后人工改分镜退回待确认、样帧标过期', async () => {
  const root = makeTempDir('notes')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    await saveStoryboard(project, ROWS.map(({ notes, ...r }) => r))
    project.setStage('storyboard', { state: 'done' })
    project.save()
    assert.equal(readStoryboard(project).rows[0].notes, undefined) // 旧数据缺省无 notes
    const r = updateShotHints(project, 'why', { notes: '要分屏\n重音抖动', intent: 'compare' })
    assert.equal(r.changed, true)
    const reloaded = Project.load(project.dir)
    assert.equal(reloaded.stage('storyboard').state, 'done')
    assert.equal(readStoryboard(reloaded).rows.find((x) => x.scene === 'why').notes, '要分屏\n重音抖动')
    assert.equal(readStoryboard(reloaded).rows.find((x) => x.scene === 'why').intent, 'compare')
    assert.deepEqual(reloaded.data.directorStale.keys, ['why'])
    assert.equal(updateShotHints(reloaded, 'why', { notes: '要分屏\n重音抖动' }).changed, false)
    // 定稿后人工保存新版 → needs_review
    await saveStoryboard(reloaded, readStoryboard(reloaded).rows)
    assert.equal(reloaded.stage('storyboard').state, 'needs_review')
    assert.equal(reloaded.data.templateStale.reason, 'storyboard-edited')
    assert.equal(readStoryboard(reloaded).rows.find((x) => x.scene === 'why').notes, '要分屏\n重音抖动') // 新版带着批注
  } finally {
    cleanTempDir(root)
  }
})

test('导入终稿：存 stages/final/v001/final.mp4，跑 QC（不写 qc 关卡版本）+ 黑帧/静音检测', async () => {
  const { importFinalCut, readImportedFinal } = await import('../src/final-import.js')
  const { writeFileSync } = await import('node:fs')
  const root = makeTempDir('finalcut')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist' })
    const src = join(root, 'cut.mp4')
    writeFileSync(src, 'fake')
    await assert.rejects(() => importFinalCut(project, { file: join(root, 'nope.mp4') }), /找不到文件/)
    let qcArgs = null
    const r = await importFinalCut(project, {
      file: src,
      qc: async (_p, opts) => { qcArgs = opts; return { ok: true, checks: [{ id: 'duration-timeline', label: '时长对配音', ok: true, level: 'error' }] } },
      detect: async () => ({ black: [[3, 4.5]], silence: [], ok: true }),
    })
    assert.equal(r.version, 'v001')
    assert.ok(existsSync(join(project.dir, 'stages', 'final', 'v001', 'final.mp4')))
    assert.equal(qcArgs.record, false)
    assert.equal(qcArgs.final.file, 'stages/final/v001/final.mp4')
    assert.equal(r.qc.ok, false)
    assert.deepEqual(r.qc.errors, ['black-frames'])
    const got = readImportedFinal(project)
    assert.equal(got.version, 'v001')
    assert.equal(got.qc.ok, false)
    assert.notEqual(project.stage('qc')?.state, 'done') // 不动 QC 关卡
  } finally {
    cleanTempDir(root)
  }
})
