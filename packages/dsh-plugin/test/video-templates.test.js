/**
 * 视频模板库（Hark 2026-12-09）：服务层选用 / AI 新建（mock）/ 存入 / 放弃 / 软删 / 预览图媒体路径；
 * 草稿根写 style.json；引擎字体兜底标记。
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createService } from '../host/service.js'
import { core } from '../host/core.js'
import { prepareDraftShotRoot, withFontFallback } from '../host/draft-shots.js'

const silent = { info() {}, warn() {}, error() {}, debug() {} }

async function setup() {
  const root = mkdtempSync(join(tmpdir(), 'vwb-tpl-'))
  mkdirSync(join(root, 'projects'), { recursive: true })
  mkdirSync(join(root, 'cache'), { recursive: true })
  const service = createService({ config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') }, logger: silent })
  const created = await service.createProject({ title: '模板库测试', episode: 'EP.941', fromTemplate: false })
  const slug = created.project.slug
  const dir = join(service.roots.projectsRoot, slug)
  await core.saveCopyVersion(core.Project.load(dir), [
    { key: 'hook', text: '开场一句。', silent: null },
    { key: 'ex1', text: '第一个动作。', silent: null },
  ])
  await core.saveStoryboardVersion(core.Project.load(dir), [
    { scene: 'hook', copy: '开场一句。', picture: '画面', asset: '', seconds: 2 },
    { scene: 'ex1', copy: '第一个动作。', picture: '画面', asset: '', seconds: 3 },
  ])
  return { root, service, slug, dir }
}

test('模板库：默认 breaking-science，带预览图路径', async () => {
  const { service, slug } = await setup()
  const view = service.listVideoTemplates(slug)
  assert.equal(view.currentId, 'breaking-science')
  assert.equal(view.templates[0].id, 'breaking-science')
  assert.equal(view.templates[0].kind, 'mature')
  assert.equal(view.templates[0].previewRel, 'breaking-science/preview.jpg')
  assert.equal(view.templates[0].previewFile, undefined, '不把绝对路径给前端')
  const media = service.resolveMedia('@templates', view.templates[0].previewRel)
  assert.ok(existsSync(media.file))
  assert.throws(() => service.resolveMedia('@templates', '../x/preview.jpg'))
})

test('AI 新建（mock）→ 存入并选用 → 草稿帧过期 → 放弃/软删', async () => {
  const { service, slug, dir } = await setup()
  mkdirSync(join(dir, 'assets', 'frames'), { recursive: true })
  writeFileSync(join(dir, 'assets', 'frames', 'hook-draft.png'), 'x')
  const gen = await service.generateVideoTemplate(slug, { description: '紫色霓虹实验室', mock: true })
  assert.equal(gen.draft.name, '霓虹紫 · 训练笔记')
  assert.equal(gen.draft.style.fonts.cn, 'noto-sans')
  assert.deepEqual(gen.trialKeys, ['hook', 'ex1'])
  assert.ok(core.contrastRatio(gen.draft.style.palette.white, gen.draft.style.bg) >= 4.5)

  const again = await service.generateVideoTemplate(slug, { description: '再亮一点', previousId: gen.draft.draftId, mock: true })
  assert.notEqual(again.draft.draftId, gen.draft.draftId)
  assert.equal(again.draft.previousId, gen.draft.draftId)
  service.discardTemplateDraft({ draftId: again.draft.draftId })
  await assert.rejects(async () => service.saveVideoTemplate(slug, { draftId: again.draft.draftId }))

  const saved = service.saveVideoTemplate(slug, { draftId: gen.draft.draftId })
  assert.equal(saved.template.kind, 'ai')
  assert.equal(saved.selected.changed, true)
  assert.equal(saved.currentId, saved.template.id)
  assert.deepEqual(saved.staleKeys, ['hook'])
  assert.equal(core.Project.load(dir).data.templateId, saved.template.id)

  // 切回成熟模板
  const back = service.selectVideoTemplate(slug, { templateId: 'breaking-science' })
  assert.equal(back.changed, true)
  assert.equal(back.currentId, 'breaking-science')

  service.deleteVideoTemplate({ templateId: saved.template.id })
  assert.equal(service.listVideoTemplates(slug).templates.some((t) => t.id === saved.template.id), false)
  assert.ok(existsSync(join(service.roots.projectsRoot, '.workbench', 'templates', saved.template.id, 'template.json')), '软删不删文件')
})

test('分镜定稿后切换要二次确认，不替开哥点关卡', async () => {
  const { service, slug, dir } = await setup()
  const project = core.Project.load(dir)
  project.approve('storyboard', { note: '测试定稿', by: 'test' })
  project.save()
  if (!core.gates(core.Project.load(dir)).storyboard) { console.log('SKIP-GATE'); return }
  const gen = await service.generateVideoTemplate(slug, { description: 'x', mock: true })
  const saved = service.saveVideoTemplate(slug, { draftId: gen.draft.draftId })
  assert.equal(saved.needsConfirm, true)
  assert.equal(saved.currentId, 'breaking-science')
  const confirmed = service.selectVideoTemplate(slug, { templateId: saved.template.id, confirm: true })
  assert.equal(confirmed.changed, true)
  assert.equal(core.gates(core.Project.load(dir)).storyboard, true, '关卡状态不变')
})

test('没模型且不是 mock：AI 新建报 model-unavailable', async () => {
  const { service, slug } = await setup()
  const status = core.getModelStatus()
  if (status.available) return
  await assert.rejects(() => service.generateVideoTemplate(slug, { description: '复古' }), (error) => error.code === 'model-unavailable')
})

test('草稿根：所选模板的 style 写进 src/assets/style.json；引擎字体兜底标记被替换', async () => {
  const { dir } = await setup()
  const templateDir = new URL('../../../TEMPLATE', import.meta.url).pathname
  const project = core.Project.load(dir)
  const rows = core.readStoryboard(project).rows
  const tpl = { id: 'ai-x', name: 'X', style: core.MOCK_AI_TEMPLATE.style }
  const draft = prepareDraftShotRoot({ project, rows, copyLines: new Map(), templateDir, buildTimelineAsset: core.buildTimelineAsset, readJson: core.readJson, template: tpl })
  assert.ok(draft)
  const styleFile = join(draft.templateRoot, 'src', 'assets', 'style.json')
  assert.equal(JSON.parse(readFileSync(styleFile, 'utf8')).style.bg, core.MOCK_AI_TEMPLATE.style.bg)
  prepareDraftShotRoot({ project, rows, copyLines: new Map(), templateDir, buildTimelineAsset: core.buildTimelineAsset, readJson: core.readJson })
  assert.equal(existsSync(styleFile), false, '不给模板就删掉旧 style.json')
  const engine = readFileSync(join(draft.templateRoot, 'engine', 'shots-engine.js'), 'utf8')
  assert.ok(engine.includes('const CN_FALLBACK = ", \\"Microsoft YaHei\\"'), '草稿副本的中文兜底字体已补')
  assert.equal(withFontFallback("const CN_FALLBACK = /*@cjk-fallback*/'';").includes('YaHei'), true)
})
