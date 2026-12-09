/** 视频模板库（video-templates.js）+ 引擎默认 style 对齐。 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { Project } from '../src/project.js'
import {
  DEFAULT_STYLE,
  DEFAULT_TEMPLATE_ID,
  MOCK_AI_TEMPLATE,
  buildTemplatePrompt,
  builtinTemplates,
  clearTemplateStale,
  contrastRatio,
  deleteTemplate,
  findBannedWords,
  listTemplates,
  parseTemplateReply,
  pickTrialKeys,
  projectTemplateId,
  readTemplate,
  saveTemplate,
  setProjectTemplate,
  templateDraftFromReply,
  templatesRoot,
  validateStyle,
  writeStyleAsset,
} from '../src/video-templates.js'
import { DEFAULT_STYLE as ENGINE_DEFAULT_STYLE } from '../../../TEMPLATE/engine/shots-engine.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

test('核心库默认 style 与引擎 DEFAULT_STYLE 完全一致（默认渲染不变的前提）', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(ENGINE_DEFAULT_STYLE)), JSON.parse(JSON.stringify(DEFAULT_STYLE)))
})

test('内置成熟模板 breaking-science 存在、style=默认、带预览图、经验说明无禁词', () => {
  const root = makeTempDir('tpl')
  try {
    const list = listTemplates(templatesRoot(root))
    assert.equal(list[0].id, DEFAULT_TEMPLATE_ID)
    assert.equal(list[0].kind, 'mature')
    assert.equal(list[0].name, 'Breaking 科普 · 黑底')
    assert.deepEqual(list[0].style, JSON.parse(JSON.stringify(DEFAULT_STYLE)))
    assert.ok(list[0].previewFile && existsSync(list[0].previewFile))
    for (const tpl of builtinTemplates()) assert.deepEqual(findBannedWords(tpl.guidance + tpl.name + tpl.description), [])
    assert.deepEqual(findBannedWords(MOCK_AI_TEMPLATE.guidance + MOCK_AI_TEMPLATE.name), [])
  } finally {
    cleanTempDir(root)
  }
})

test('默认 style 校验零纠正；坏字段被纠正', () => {
  assert.equal(validateStyle(DEFAULT_STYLE).ok, true)
  assert.equal(validateStyle({}).ok, true)
  const r = validateStyle({
    palette: { white: 'red', coral: '#abc' },
    bg: '#000000',
    fonts: { cn: 'Comic Sans', en: 'mono' },
    caption: { size: 300, color: 'pink' },
    brand: { kicker: '治疗' },
    foo: 1,
  })
  assert.equal(r.ok, false)
  assert.equal(r.style.palette.white, '#F6F3EE')
  assert.equal(r.style.palette.coral, '#AABBCC')
  assert.equal(r.style.fonts.cn, 'WP')
  assert.equal(r.style.fonts.en, 'mono')
  assert.equal(r.style.caption.size, 110)
  assert.equal(r.style.caption.color, 'white')
  assert.equal(r.style.brand.kicker, '')
  assert.ok(r.fixes.some((f) => f.includes('foo')))
})

test('字幕对比度 < 4.5:1 自动纠正', () => {
  const r = validateStyle({ bg: '#20202A', palette: { white: '#333340', coral: '#3A2020' } })
  assert.ok(contrastRatio(r.style.palette.white, r.style.bg) >= 4.5)
  assert.ok(contrastRatio(r.style.palette.coral, r.style.bg) >= 4.5)
  assert.ok(r.fixes.some((f) => f.includes('对比度')))
  const light = validateStyle({ bg: '#F4EFE6', palette: { white: '#EEEEEE' } })
  assert.ok(contrastRatio(light.style.palette.white, light.style.bg) >= 4.5)
})

test('模板读写：新建、列出、预览拷贝、软删、内置不可删', () => {
  const root = makeTempDir('tpl')
  try {
    const lib = templatesRoot(root)
    const img = join(root, 'p.png')
    writeFileSync(img, 'x')
    const saved = saveTemplate(lib, { ...MOCK_AI_TEMPLATE, kind: 'ai', createdBy: 'AI', guidance: '适合讲原因，别写治疗。' }, { previewFrom: img })
    assert.match(saved.id, /^ai-\d{8}-\d{6}-[a-z0-9]{2,4}$/)
    assert.equal(saved.kind, 'ai')
    assert.match(saved.createdAt, /\+08:00$/)
    assert.equal(saved.preview, 'preview.png')
    assert.ok(existsSync(saved.previewFile))
    assert.deepEqual(findBannedWords(saved.guidance), [])
    const builtinCount = builtinTemplates().length
    assert.equal(listTemplates(lib).length, builtinCount + 1)
    deleteTemplate(lib, saved.id)
    assert.equal(listTemplates(lib).length, builtinCount)
    assert.ok(readTemplate(lib, saved.id).deletedAt)
    assert.ok(existsSync(join(lib, saved.id, 'template.json')))
    assert.throws(() => deleteTemplate(lib, DEFAULT_TEMPLATE_ID))
  } finally {
    cleanTempDir(root)
  }
})

test('项目 templateId 默认 breaking-science；切换标草稿帧过期；定稿后要二次确认', () => {
  const root = makeTempDir('tpl')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist', title: '手腕', episode: 'EP.09' })
    assert.equal(projectTemplateId(project), DEFAULT_TEMPLATE_ID)
    mkdirSync(join(project.dir, 'assets', 'frames'), { recursive: true })
    writeFileSync(join(project.dir, 'assets', 'frames', 'hook-draft.png'), 'x')
    writeFileSync(join(project.dir, 'assets', 'frames', 'ex1-draft.png'), 'x')
    const lib = templatesRoot(root)
    const tpl = saveTemplate(lib, { ...MOCK_AI_TEMPLATE })
    const locked = setProjectTemplate(project, tpl, { storyboardLocked: true })
    assert.equal(locked.needsConfirm, true)
    assert.equal(projectTemplateId(project), DEFAULT_TEMPLATE_ID)
    const r = setProjectTemplate(project, tpl, { storyboardLocked: true, confirm: true })
    assert.equal(r.changed, true)
    assert.deepEqual(r.staleKeys, ['ex1', 'hook'])
    const reloaded = Project.load(project.dir)
    assert.equal(projectTemplateId(reloaded), tpl.id)
    assert.deepEqual(reloaded.data.templateStale.keys, ['ex1', 'hook'])
    assert.equal(clearTemplateStale(reloaded, 'hook'), true)
    assert.deepEqual(Project.load(project.dir).data.templateStale.keys, ['ex1'])
    const file = writeStyleAsset(join(project.dir, 'render', 'shot-draft', 'src', 'assets'), tpl)
    assert.ok(existsSync(file))
  } finally {
    cleanTempDir(root)
  }
})

test('AI 新建：提示词带 schema、回复解析、纠正、再改带上一版', () => {
  const p = buildTemplatePrompt({ description: '暖色复古胶片感' })
  assert.match(p.system, /palette/)
  assert.match(p.system, /4\.5:1/)
  assert.match(p.messages[0].content, /复古胶片/)
  const doc = parseTemplateReply('好的：\n```json\n{"name":"胶片","style":{"bg":"#1a1410","palette":{"white":"#2a2420"},"fonts":{"cn":"kai"}},"guidance":"适合讲故事，可以缓解紧张"}\n```')
  const { draft, fixes } = templateDraftFromReply(doc)
  assert.equal(draft.name, '胶片')
  assert.equal(draft.style.fonts.cn, 'kai')
  assert.ok(contrastRatio(draft.style.palette.white, draft.style.bg) >= 4.5)
  assert.deepEqual(findBannedWords(draft.guidance), [])
  assert.ok(fixes.length >= 2)
  const again = buildTemplatePrompt({ description: '字幕再大一点', previous: draft })
  assert.match(again.messages[0].content, /上一版/)
  const next = templateDraftFromReply({ style: { caption: { size: 100 } } }, { previous: draft })
  assert.equal(next.draft.style.caption.size, 100)
  assert.equal(next.draft.style.fonts.cn, 'kai')
  assert.throws(() => parseTemplateReply('没有 JSON'))
  assert.deepEqual(pickTrialKeys(['a', 'b', 'c', 'd', 'e']), ['a', 'c', 'e'])
})
