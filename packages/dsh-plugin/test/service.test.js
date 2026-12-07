/**
 * Host 服务层测试：不启动 DSH，直接测插件对 core 的适配。
 * 临时目录优先用 os.tmpdir()（跨平台），可以用 VWB_TEST_ROOT 覆盖到 E 盘。
 */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createService } from '../host/service.js'

const TEST_ROOT = process.env.VWB_TEST_ROOT ?? tmpdir()
mkdirSync(TEST_ROOT, { recursive: true })

function makeService(label) {
  const root = mkdtempSync(join(TEST_ROOT, `vwb-${label}-`))
  const service = createService({
    config: { projectsRoot: join(root, 'projects'), cacheRoot: join(root, 'cache') },
    logger: { info() {}, warn() {}, error() {} },
  })
  return { root, service, cleanup: () => rmSync(root, { recursive: true, force: true }) }
}

const BRIEF = {
  audience: '练 1–2 年、开始练 powermove 的 bboy',
  thesis: '手腕扛全身重量，三个动作就能练起来',
  hook: '你的手腕，可能一直没练过',
  app: '手腕训练助手',
}

test('bootstrap：给出设置、空项目列表与向导默认值', () => {
  const ctx = makeService('boot')
  try {
    const payload = ctx.service.bootstrap()
    assert.ok(payload.settings.pythonPath)
    assert.deepEqual(payload.projects, [])
    assert.match(payload.defaults.episode, /^EP\.\d{2}$/)
    assert.match(payload.settings.projectsRoot, /projects$/)
  } finally {
    ctx.cleanup()
  }
})

test('createProject：建项目 + 模板播种 + 向导写入 brief，一次到位', async () => {
  const ctx = makeService('create')
  try {
    const { project, seeded } = await ctx.service.createProject({
      title: '手腕训练',
      episode: 'EP.05',
      fromTemplate: true,
      brief: BRIEF,
    })
    assert.equal(project.slug, 'ep-05', '中文标题退化成 ep-05')
    assert.equal(project.episode, 'EP.05')
    assert.equal(seeded, true)
    assert.equal(project.stages.length, 14)

    const byId = Object.fromEntries(project.stages.map((stage) => [stage.id, stage]))
    assert.equal(byId.brief.state, 'needs_review')
    assert.equal(byId.brief.version, 'v001')
    assert.equal(byId.copy.version, 'v001', '模板播种出文案 v001')
    assert.equal(byId.storyboard.version, 'v001')
    assert.equal(byId.copy.ready, false, 'brief 还没通过，copy 被门禁挡住')
    assert.match(byId.copy.blockedReason, /brief/)
  } finally {
    ctx.cleanup()
  }
})

test('approve / reject：开哥确认点走通，history 跟着长', async () => {
  const ctx = makeService('approve')
  try {
    await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', brief: BRIEF })

    const approved = ctx.service.approve('ep-05', 'brief', '可以，按这个来')
    const briefStage = approved.project.stages.find((stage) => stage.id === 'brief')
    assert.equal(briefStage.state, 'done')
    assert.ok(approved.history.some((entry) => entry.action === 'approve' && entry.stage === 'brief'))
    assert.ok(approved.history[0].atLabel.includes('+08:00') === false, 'atLabel 只到分钟')
    assert.match(approved.history[0].atLabel, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)

    // brief 通过后 copy 的门禁打开
    const detail = ctx.service.getProject('ep-05').project
    const copy = detail.stages.find((stage) => stage.id === 'copy')
    assert.equal(copy.ready, true)

    const rejected = ctx.service.reject('ep-05', 'copy', '第二句太书面')
    const copyStage = rejected.project.stages.find((stage) => stage.id === 'copy')
    assert.equal(copyStage.state, 'running')
    assert.ok(rejected.history.some((entry) => entry.action === 'reject'))
  } finally {
    ctx.cleanup()
  }
})

test('reject 不写原因会被拒绝（中文报错）', async () => {
  const ctx = makeService('reject-no-note')
  try {
    await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', brief: BRIEF })
    ctx.service.approve('ep-05', 'brief', '')
    assert.throws(() => ctx.service.reject('ep-05', 'copy', ''), /必须写原因/)
  } finally {
    ctx.cleanup()
  }
})

test('参数校验：标题不能空、期号必须 EP.NN、slug 非法要拦', async () => {
  const ctx = makeService('validate')
  try {
    await assert.rejects(() => ctx.service.createProject({ title: '   ' }), /标题不能为空/)
    await assert.rejects(
      () => ctx.service.createProject({ title: 'x', episode: '5' }),
      /期号格式/,
    )
    assert.throws(() => ctx.service.getProject('../../etc'), /项目标识无效/)
    assert.throws(() => ctx.service.getProject('not-exist'), /找不到项目/)
  } finally {
    ctx.cleanup()
  }
})

test('settings：保存后能读回，非法值被收敛', () => {
  const ctx = makeService('settings')
  try {
    const saved = ctx.service.updateSettings({ fps: 25, encoder: 'nvenc', width: 999999 })
    assert.equal(saved.settings.fps, 25)
    assert.equal(saved.settings.encoder, 'nvenc')
    assert.equal(saved.settings.width, 4096, '宽度超上限要收敛')

    const again = ctx.service.getSettings().settings
    assert.equal(again.fps, 25)
    assert.equal(again.voiceZh, 'zh-CN-YunjianNeural')
  } finally {
    ctx.cleanup()
  }
})

test('doctor：报出关键检查项（node/python/ffmpeg/TEMPLATE）', () => {
  const ctx = makeService('doctor')
  try {
    const { checks } = ctx.service.doctor()
    const names = checks.map((check) => check.name)
    for (const expected of ['node', 'python', 'ffmpeg', 'TEMPLATE']) {
      assert.ok(names.includes(expected), `doctor 缺 ${expected}`)
    }
    assert.equal(checks.find((check) => check.name === 'node').ok, true)
    for (const check of checks) {
      assert.equal(typeof check.ok, 'boolean')
      assert.equal(typeof check.detail, 'string')
    }
  } finally {
    ctx.cleanup()
  }
})

test('listProjects 按创建时间倒序，brief 映射带中文状态标签', async () => {
  const ctx = makeService('list')
  try {
    await ctx.service.createProject({ title: '第一期', episode: 'EP.01', fromTemplate: false })
    await new Promise((resolveWait) => setTimeout(resolveWait, 5))
    await ctx.service.createProject({ title: '第二期', episode: 'EP.02', fromTemplate: false })
    const { projects } = ctx.service.bootstrap()
    assert.equal(projects.length, 2)
    assert.equal(projects[0].episode, 'EP.02')
    assert.equal(projects[0].progress.total, 14)
    assert.equal(projects[0].progress.done, 0)

    const { project } = ctx.service.getProject(projects[0].slug)
    const labels = project.stages.map((stage) => stage.stateLabel)
    assert.ok(labels.every((label) => ['待定', '进行中', '待开哥确认', '已定', '失败'].includes(label)))
  } finally {
    ctx.cleanup()
  }
})
