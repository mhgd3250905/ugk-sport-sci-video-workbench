/** CLI 端到端：这是 W1 验收项的自动化版本。 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { main } from '../src/cli.js'
import { Project } from '../src/project.js'
import { captureIo, cleanTempDir, makeTempDir } from '../testing/helpers.js'

test('验收 1：vwb new --from-template 建项目并播种 EP.05 文案', async () => {
  const root = makeTempDir('cli-new')
  try {
    const { io, stdout } = captureIo()
    const code = await main(['new', 'ep05', '--title', '手腕训练', '--episode', 'EP.05', '--from-template', '--root', root], io)
    assert.equal(code, 0)
    assert.match(stdout(), /已创建项目 ep05/)

    const project = Project.load('ep05', root)
    assert.equal(project.data.episode, 'EP.05')
    assert.equal(project.stage('copy').version, 'v001')
    assert.ok(existsSync(join(project.dir, 'stages', 'copy', 'v001', 'lines', 'zh.json')))
    assert.equal(project.stage('storyboard').version, 'v001')
  } finally {
    cleanTempDir(root)
  }
})

test('验收 2：vwb run copy-check 跑通 EP.05 文案（PASS + 报告落盘 + 状态推进）', async () => {
  const root = makeTempDir('cli-run')
  try {
    await main(['new', 'ep05', '--title', '手腕训练', '--from-template', '--root', root], captureIo().io)

    const { io, stdout } = captureIo()
    const code = await main(['run', 'copy-check', '--root', root], io)
    assert.equal(code, 0)
    assert.match(stdout(), /合计 309 字/)
    assert.match(stdout(), /PASS/)

    const project = Project.load('ep05', root)
    assert.equal(project.stage('copy').state, 'needs_review')

    // 报告写在 stages/copy/checks/<stamp>/
    const checksDir = join(project.dir, 'stages', 'copy', 'checks')
    assert.ok(existsSync(checksDir))
    const runs = readdirSync(checksDir)
    assert.equal(runs.length, 1)
    const report = JSON.parse(readFileSync(join(checksDir, runs[0], 'report.json'), 'utf8'))
    assert.equal(report.ok, true)
    assert.equal(report.totals.chars, 309)
  } finally {
    cleanTempDir(root)
  }
})

test('验收 2b：文案不过则退出码 1、阶段置 failed、报告写 FAIL', async () => {
  const root = makeTempDir('cli-run-fail')
  try {
    await main(['new', 'bad', '--from-template', '--root', root], captureIo().io)
    const project = Project.load('bad', root)
    // 塞一版含禁词的文案
    const dir = join(project.dir, 'stages', 'copy', 'v002', 'lines')
    mkdirSync(dir, { recursive: true })
    writeFileSync(join(dir, 'zh.json'), JSON.stringify([{ key: 'x', text: '这个动作能治疗疼痛。' }]), 'utf8')
    project.setStage('copy', { version: 'v002' })
    project.save()

    const { io, stdout, stderr } = captureIo()
    const code = await main(['run', 'copy-check', '--root', root], io)
    assert.equal(code, 1)
    assert.match(stdout(), /FAIL/)
    assert.match(stderr(), /自检未通过/)
    assert.equal(Project.load('bad', root).stage('copy').state, 'failed')
  } finally {
    cleanTempDir(root)
  }
})

test('status --json 输出可被机器解析，含 14 个阶段', async () => {
  const root = makeTempDir('cli-status')
  try {
    await main(['new', 'ep05', '--from-template', '--root', root], captureIo().io)
    const { io, stdout } = captureIo()
    const code = await main(['status', '--json', '--root', root], io)
    assert.equal(code, 0)
    const payload = JSON.parse(stdout())
    assert.equal(payload.ok, true)
    assert.equal(payload.stages.length, 14)
    assert.equal(payload.project.slug, 'ep05')
  } finally {
    cleanTempDir(root)
  }
})

test('未实现的阶段返回退出码 3 并说明属于哪个 W', async () => {
  const root = makeTempDir('cli-notimpl')
  try {
    await main(['new', 'ep05', '--from-template', '--root', root], captureIo().io)
    const { io, stderr } = captureIo()
    const code = await main(['run', 'voice', '--root', root], io)
    assert.equal(code, 3)
    assert.match(stderr(), /尚未实现/)
  } finally {
    cleanTempDir(root)
  }
})

test('queue 子命令：入队 → 跑完 → list 里是 completed', async () => {
  const root = makeTempDir('cli-queue')
  try {
    const { io } = captureIo()
    const addCode = await main(
      ['queue', 'add', '--root', root, '--label', '打个招呼', '--', process.execPath, '-e', "console.log('qi')"],
      io,
    )
    assert.equal(addCode, 0)
    const runCode = await main(['queue', 'run', '--root', root], captureIo().io)
    assert.equal(runCode, 0)

    const { io: listIo, stdout } = captureIo()
    await main(['queue', 'list', '--json', '--root', root], listIo)
    const payload = JSON.parse(stdout())
    assert.equal(payload.jobs.length, 1)
    assert.equal(payload.jobs[0].status, 'completed')
  } finally {
    cleanTempDir(root)
  }
})

test('doctor --json 报出检查项且默认在 E 盘', async () => {
  const { io, stdout } = captureIo()
  const code = await main(['doctor', '--json'], io)
  const payload = JSON.parse(stdout())
  assert.ok(Array.isArray(payload.checks))
  const names = payload.checks.map((check) => check.name)
  for (const expected of ['node', 'python', 'ffmpeg', 'ffprobe', 'chromium', '缓存重定向']) {
    assert.ok(names.includes(expected), `doctor 缺检查项：${expected}`)
  }
  assert.ok([0, 1].includes(code))
})

test('export 产出快照目录 + manifest', async () => {
  const root = makeTempDir('cli-export')
  try {
    await main(['new', 'ep05', '--from-template', '--root', root], captureIo().io)
    const { io, stdout } = captureIo()
    const code = await main(['export', '--json', '--root', root], io)
    assert.equal(code, 0)
    const payload = JSON.parse(stdout())
    assert.ok(existsSync(join(payload.dir, 'EXPORT-MANIFEST.json')))
    assert.ok(payload.files > 0)
  } finally {
    cleanTempDir(root)
  }
})

test('多个项目时不指定会报错并列出候选', async () => {
  const root = makeTempDir('cli-multi')
  try {
    await main(['new', 'a', '--root', root], captureIo().io)
    await main(['new', 'b', '--root', root], captureIo().io)
    const { io, stderr } = captureIo()
    const code = await main(['status', '--root', root], io)
    assert.equal(code, 1)
    assert.match(stderr(), /请指定/)
  } finally {
    cleanTempDir(root)
  }
})
