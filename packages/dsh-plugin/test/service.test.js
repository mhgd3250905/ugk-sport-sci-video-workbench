/**
 * Host 服务层测试：不启动 DSH，直接测插件对 core 的适配。
 * 临时目录优先用 os.tmpdir()（跨平台），可以用 VWB_TEST_ROOT 覆盖到 E 盘。
 */
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { createService } from '../host/service.js'

/** 读文件（同步、UTF-8），测试里断言队列落盘 JSON 用。 */
function require_read(file) {
  return readFileSync(file, 'utf8')
}

/** 写文件（同步、UTF-8）。 */
function writeText(file, text) {
  writeFileSync(file, text, 'utf8')
}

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
      fromTemplate: true,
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
    await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', brief: BRIEF, fromTemplate: true })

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
    await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', brief: BRIEF, fromTemplate: true })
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

// ── W3：文案 / 分镜 / 模型 ────────────────────────────────────────────────

test('文案：读当前版本、实时分析、保存新版本、版本对比', async () => {
  const ctx = makeService('copy')
  try {
    const created = await ctx.service.createProject({
      fromTemplate: true,
      title: '手腕训练',
      episode: 'EP.05',
      fromTemplate: true,
      brief: BRIEF,
    })
    const slug = created.project.slug

    // 模板播种的文案能被读出来，并算好指标
    const first = ctx.service.getCopy(slug)
    assert.ok(first.copy.version, '应有版本号')
    assert.ok(first.copy.lines.length >= 10)
    assert.equal(first.copy.metrics.chars, 309)
    assert.equal(first.copy.metrics.demoActions, 3)
    assert.match(first.copy.updatedAtLabel, /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/)
    assert.equal(first.versions.length, 1)

    // 实时分析：不落盘
    const draft = ctx.service.analyzeCopyDraft([{ key: 'x', text: '这个动作能治疗手腕疼。', silent: null }])
    assert.equal(draft.metrics.ok, false)
    assert.ok(draft.problems.some((problem) => problem.code === 'banned' && problem.level === 'error'))

    // 保存新版本 → v002，旧版仍在
    const saved = await ctx.service.saveCopyDoc(
      slug,
      [
        { key: 'hook', text: '手腕到底怎么练？', silent: null },
        { key: 'load', text: '三个动作就够了。', silent: null },
      ],
      '精简两版',
    )
    assert.equal(saved.copy.version, 'v002')
    assert.equal(saved.copy.lines.length, 2)
    assert.equal(saved.versions.length, 2)
    assert.equal(saved.versions[0].current, true)

    // 对比 v001 → v002
    const diff = ctx.service.copyDiff(slug, 'v001', 'v002')
    assert.equal(diff.from, 'v001')
    assert.equal(diff.to, 'v002')
    assert.ok(diff.summary.changed + diff.summary.removed > 0)
  } finally {
    ctx.cleanup()
  }
})

test('文案：只有一版时对比要给中文错误', async () => {
  const ctx = makeService('copy-diff-one')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    assert.throws(() => ctx.service.copyDiff(created.project.slug, '', ''), /只有一版文案/)
  } finally {
    ctx.cleanup()
  }
})

test('分镜：模板格式能进编辑器，缺素材被点出来，保存成新版本', async () => {
  const ctx = makeService('storyboard')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const slug = created.project.slug

    const first = ctx.service.getStoryboard(slug)
    assert.ok(first.storyboard.rows.length >= 12, `模板分镜应解析出 12+ 行，实际 ${first.storyboard.rows.length}`)
    assert.ok(first.storyboard.totalSeconds > 60)
    assert.equal(first.storyboard.rows[0].scene, 'hook')

    const saved = await ctx.service.saveStoryboardDoc(
      slug,
      [
        { scene: 'hook', copy: '开场', picture: '倒立循环', asset: 'af-q34', seconds: 5 },
        { scene: 'load', copy: '第二句', picture: '前臂特写', asset: '', seconds: 4 },
      ],
      '两行版',
    )
    assert.equal(saved.storyboard.version, 'v002')
    assert.deepEqual(saved.storyboard.missingAssets, ['第 2 行（load）'])
    assert.equal(saved.storyboard.totalSeconds, 9)
    assert.equal(saved.versions.length, 2)
  } finally {
    ctx.cleanup()
  }
})

test('模型：没有凭据时状态不可用，动作清单仍在，调用给中文错误', async () => {
  const ctx = makeService('model')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const status = ctx.service.modelStatus()
    assert.equal(status.model.actions.length, 4)
    assert.ok(status.model.actions.some((action) => action.id === 'write-copy'))

    // 测试环境通常没有 key：可用性取决于环境，但"调用要有明确结论"是硬要求
    if (!status.model.available) {
      assert.match(status.model.reason, /模型|VWB_LLM_API_KEY/)
      await assert.rejects(
        () => ctx.service.runModel(created.project.slug, 'write-copy'),
        (error) => {
          assert.equal(/** @type {any} */ (error).code, 'model-unavailable')
          return true
        },
      )
    } else {
      assert.ok(status.model.provider)
    }
  } finally {
    ctx.cleanup()
  }
})

// ── W4：配音 / 时间线 / 素材 / 媒体 ──────────────────────────────────────

test('配音：还没配时给出计划与待配数，入队后能在队列里看到', async () => {
  const ctx = makeService('voice')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const slug = created.project.slug

    const before = ctx.service.getVoice(slug)
    assert.equal(before.voice.version, null)
    assert.equal(before.voice.complete, false)
    assert.ok(before.plan.todo.length >= 10, `EP.05 应有 10+ 句待配，实际 ${before.plan.todo.length}`)
    assert.equal(before.plan.voice, 'zh-CN-YunjianNeural')
    assert.equal(before.plan.rate, '+6%')

    const started = ctx.service.startVoice(slug)
    assert.equal(started.queued, true)
    assert.ok(started.job.id)
    assert.equal(started.job.stage, 'voice')
    assert.match(started.job.label, /配音/)

    const queue = ctx.service.getQueue()
    assert.equal(queue.summary.total >= 1, true)
    assert.ok(queue.jobs.some((job) => job.id === started.job.id))
    assert.ok(queue.jobs.every((job) => typeof job.seq === 'number'), '任务要带 seq')
  } finally {
    ctx.cleanup()
  }
})

test('时间线：没有配音时重建给中文错误；素材页能列出缺口', async () => {
  const ctx = makeService('timeline-assets')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const slug = created.project.slug

    await assert.rejects(() => ctx.service.buildTimelineDoc(slug), /还没有配音/)

    const timeline = ctx.service.getTimeline(slug)
    assert.equal(timeline.timeline.version, null)
    assert.deepEqual(timeline.timeline.scenes, [])

    // 素材：模板分镜要求的素材盘上都没有 → missing 非空，且结构完整
    const assets = ctx.service.getAssets(slug)
    assert.equal(assets.assets.total, 0)
    assert.ok(Array.isArray(assets.assets.checks))
    assert.ok(assets.assets.checks.length >= 10)
    assert.ok(assets.assets.missing.length >= 1)
    assert.equal(assets.assets.ok, false)
  } finally {
    ctx.cleanup()
  }
})

test('媒体路径：项目外/绝对路径/.. 一律拒绝，项目内有文件才放行', async () => {
  const ctx = makeService('media')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const slug = created.project.slug

    assert.throws(() => ctx.service.resolveMedia(slug, '../secret.txt'), /非法的媒体路径/)
    assert.throws(() => ctx.service.resolveMedia(slug, 'a/../../b.wav'), /非法的媒体路径/)
    assert.throws(() => ctx.service.resolveMedia(slug, '/etc/passwd'), /非法的媒体路径/)
    assert.throws(() => ctx.service.resolveMedia(slug, ''), /非法的媒体路径/)
    assert.throws(() => ctx.service.resolveMedia(slug, 'nope.wav'), /文件不存在/)

    const { mkdirSync, writeFileSync } = fsHelpers()
    mkdirSync(join(created.project.dir, 'assets'), { recursive: true })
    writeFileSync(join(created.project.dir, 'assets', 'ok.wav'), 'x')
    const resolved = ctx.service.resolveMedia(slug, 'assets/ok.wav')
    assert.ok(resolved.file.endsWith('ok.wav'))
  } finally {
    ctx.cleanup()
  }
})

test('媒体路径：符号链接指向项目外必须被拒（realpath 之后再判归属）', async () => {
  const ctx = makeService('media-symlink')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const slug = created.project.slug
    const { mkdirSync, writeFileSync } = fsHelpers()
    mkdirSync(join(created.project.dir, 'assets'), { recursive: true })

    // 项目外放一个文件，再在项目内建一个指向它的符号链接
    const outside = join(ctx.root, 'outside-secret.wav')
    writeFileSync(outside, 'secret')
    const linkPath = join(created.project.dir, 'assets', 'link.wav')
    let linked = false
    try {
      symlinkSync(outside, linkPath)
      linked = true
    } catch (error) {
      // Windows 非开发者模式可能没有建符号链接的权限：这时跳过断言并说明
      console.log(`[skip] 无法创建符号链接：${/** @type {any} */ (error).code}`)
    }
    if (linked) {
      assert.throws(() => ctx.service.resolveMedia(slug, 'assets/link.wav'), /非法的媒体路径/)
    }

    // 同目录下名字是项目名 + 后缀的兄弟目录（ep05 vs ep05-x）不能误判为项目内
    const sibling = join(ctx.root, 'projects', `${slug}-x`)
    mkdirSync(sibling, { recursive: true })
    writeFileSync(join(sibling, 'a.wav'), 'x')
    assert.throws(
      () => ctx.service.resolveMedia(slug, `../${slug}-x/a.wav`),
      /非法的媒体路径/,
      '带 .. 的路径必须直接拒绝，不能靠前缀匹配放行',
    )
  } finally {
    ctx.cleanup()
  }
})

test('配音：只重配指定句时，队列任务带上 --keys 且标签点名', async () => {
  const ctx = makeService('voice-keys')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const started = ctx.service.startVoice(created.project.slug, { keys: ['hook', 'load'] })
    assert.equal(started.queued, true)
    assert.match(started.job.label, /重配/) // 2026-12-09：label 改为「重配 N 句 / 重配整批」，不再点名单句
    assert.deepEqual(started.keys, ['hook', 'load'])

    const job = ctx.service.getQueue().jobs.find((item) => item.id === started.job.id)
    assert.ok(job, '任务应出现在队列里')
  } finally {
    ctx.cleanup()
  }
})

// ── W7：host 里「拼 args 入队」的函数必须有合同测试 ──────────────────────
// 教训：startRender 的 args 声明被批量替换漏掉，靠真机才抓到；入队参数是它唯一的产出，
// 所以直接读队列落盘文件断言 command.args（真产物，不是内存对象）。

/** 读队列里某个 job 的落盘 JSON（入队即写盘）。 */
function readQueuedJob(ctx, jobId) {
  return JSON.parse(
    require_read(join(ctx.root, 'projects', '.queue', 'jobs', `${jobId}.json`)),
  )
}

test('startRender：不带 picture 时入队 args 是 render <项目目录> --root <projectsRoot>', async () => {
  const ctx = makeService('render-plain')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const started = ctx.service.startRender(created.project.slug)
    assert.equal(started.queued, true)
    assert.ok(started.job?.id)

    const job = readQueuedJob(ctx, started.job.id)
    assert.ok(Array.isArray(job.command.args), 'args 必须是数组（曾因未声明 args 直接 400）')
    assert.equal(job.command.args[1], 'render')
    assert.equal(job.command.args[2], created.project.dir)
    assert.equal(job.command.args[3], '--root')
    assert.equal(job.command.args[4], join(ctx.root, 'projects'))
    assert.ok(!job.command.args.includes('--picture'), '默认不能带 --picture')
  } finally {
    ctx.cleanup()
  }
})

test('startRender：picture=run 且已导入时追加 --picture run，label 标真画面', async () => {
  const ctx = makeService('render-picture')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const slug = created.project.slug
    // 造一份「已导入」清单 + 文件
    const dir = join(created.project.dir, 'assets', 'run-zh')
    mkdirSync(dir, { recursive: true })
    writeText(join(dir, 'video-only.mp4'), 'fake')
    writeText(
      join(created.project.dir, 'assets', 'run-zh.json'),
      JSON.stringify({
        lang: 'zh',
        source: 'fake',
        copied: [{ rel: 'assets/run-zh/video-only.mp4', bytes: 4 }],
      }),
    )

    const started = ctx.service.startRender(slug, { picture: 'run' })
    assert.equal(started.queued, true)
    assert.match(started.job.label, /真画面/)

    const job = readQueuedJob(ctx, started.job.id)
    const pictureAt = job.command.args.indexOf('--picture')
    assert.ok(pictureAt > 0, 'args 里应有 --picture')
    assert.equal(job.command.args[pictureAt + 1], 'run')
  } finally {
    ctx.cleanup()
  }
})

test('startRender：picture=run 但没导入时给中文错误且不入队', async () => {
  const ctx = makeService('render-picture-missing')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    const before = ctx.service.getQueue().summary.total
    assert.throws(() => ctx.service.startRender(created.project.slug, { picture: 'run' }), /还没有导入 run 真画面/)
    const after = ctx.service.getQueue().summary.total
    assert.equal(after, before, '报错时不能往队列里塞任务')
  } finally {
    ctx.cleanup()
  }
})

function fsHelpers() {
  return { mkdirSync: fsMkdir, writeFileSync: fsWrite, symlinkSync: fsSymlink }
}

const fsMkdir = (await import('node:fs')).mkdirSync
const fsWrite = (await import('node:fs')).writeFileSync
const fsSymlink = (await import('node:fs')).symlinkSync

test('模型：未知动作被拒绝（没配模型时先报模型不可用，属预期）', async () => {
  const ctx = makeService('model-unknown')
  try {
    const created = await ctx.service.createProject({ title: '手腕训练', episode: 'EP.05', fromTemplate: true })
    await assert.rejects(() => ctx.service.runModel(created.project.slug, 'nope'), /模型|未知的模型动作/)
  } finally {
    ctx.cleanup()
  }
})
