/** 选题三件套：生成、解析、自动草稿、验收清单。 */
import assert from 'node:assert/strict'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { test } from 'node:test'
import { checklist, cleanCopy, deriveBriefFromTemplate, parseBrief, renderBrief, writeBrief } from '../src/brief.js'
import { Project } from '../src/project.js'
import { listVersionIds } from '../src/versions.js'
import { cleanTempDir, makeTempDir } from '../testing/helpers.js'

const FULL = {
  episode: 'EP.07',
  title: '手腕训练',
  audience: '练 1–2 年、开始练 powermove 的 bboy',
  thesis: '手腕扛全身重量，三个动作就能练起来',
  hook: '你的手腕，可能一直没练过',
  app: '手腕训练助手',
  structure: '钩子 → 怎么做 → 为什么',
  research: '无',
}

test('renderBrief 按 HANDBOOK 阶段 1 的格式输出，并带验收清单', () => {
  const markdown = renderBrief(FULL)
  assert.match(markdown, /^# EP\.07 手腕训练/)
  assert.match(markdown, /- 受众：练 1–2 年/)
  assert.match(markdown, /- 核心论点：/)
  assert.match(markdown, /- 钩子：/)
  assert.match(markdown, /- 片尾 App：/)
  assert.match(markdown, /- 状态：待开哥确认（\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2} \+08:00）/)
  assert.match(markdown, /## 验收清单/)
  assert.match(markdown, /- \[x\] 受众具体到阶段/)
})

test('缺字段写「待补充」，不假装填过；checklist 逐项判定', () => {
  const markdown = renderBrief({ episode: 'EP.07', title: '空的', hook: '只有钩子' })
  assert.match(markdown, /- 受众：待补充/)
  assert.match(markdown, /- 核心论点：待补充/)
  assert.match(markdown, /- \[ \] 受众具体到阶段/)
  const checks = checklist({ hook: '只有钩子' })
  assert.equal(checks.hook, true)
  assert.equal(checks.audience, false)
  assert.equal(checks.all, false)
})

test('parseBrief 能把内容读回字段（编辑器/看板用）', () => {
  const parsed = parseBrief(renderBrief(FULL))
  assert.equal(parsed.audience, FULL.audience)
  assert.equal(parsed.thesis, FULL.thesis)
  assert.equal(parsed.hook, FULL.hook)
  assert.equal(parsed.app, FULL.app)
  assert.match(parsed.status, /^待开哥确认/)
})

test('自动草稿只填能确定的：钩子取文案首句、App 取 episode.json，受众/资料留空', () => {
  const templateDir = makeTempDir('brief-template')
  try {
    mkdirSync(join(templateDir, 'src'), { recursive: true })
    writeFileSync(
      join(templateDir, 'src', 'episode.json'),
      JSON.stringify({ ep: 'EP.05', title: '三个手腕训练动作', app: { name: '手腕训练助手', sub: 'Wrist Trainer' } }),
      'utf8',
    )
    const fields = deriveBriefFromTemplate({
      templateDir,
      lines: [{ key: 'hook', text: '倒立、|定格、|Flare，|全身的重量|最后都压在哪？' }],
    })
    assert.equal(fields.episode, 'EP.05')
    assert.equal(fields.title, '三个手腕训练动作')
    assert.equal(fields.app, '手腕训练助手（Wrist Trainer）')
    assert.equal(fields.hook, '倒立、定格、Flare，全身的重量最后都压在哪？')
    assert.equal(fields.audience, '', '受众必须留空，不能编')
    assert.equal(fields.research, '', '资料出处必须留空，不能编')
    assert.match(fields.generator, /自动草稿/)
  } finally {
    cleanTempDir(templateDir)
  }
})

test('cleanCopy 去掉字幕切点与画面节拍标记', () => {
  assert.equal(cleanCopy('倒立、|定格、^Flare'), '倒立、定格、Flare')
})

test('writeBrief 落盘成 brief/v001/brief.md 并把状态推到待确认', async () => {
  const root = makeTempDir('brief-write')
  try {
    const project = Project.create({ projectsRoot: root, slug: 'wrist', title: '手腕训练', episode: 'EP.05' })
    const result = await writeBrief(project, FULL)
    assert.equal(result.version, 'v001')
    const file = join(result.dir, 'brief.md')
    assert.ok(existsSync(file))
    assert.equal(parseBrief(readFileSync(file, 'utf8')).thesis, FULL.thesis)
    assert.deepEqual(listVersionIds(project, 'brief'), ['v001'])
    assert.equal(project.stage('brief').state, 'needs_review')

    // 再写一次 → v002，旧版本不动
    const second = await writeBrief(project, { ...FULL, hook: '改过的钩子' })
    assert.equal(second.version, 'v002')
    assert.deepEqual(listVersionIds(project, 'brief'), ['v001', 'v002'])
    assert.equal(parseBrief(readFileSync(file, 'utf8')).hook, FULL.hook)
  } finally {
    cleanTempDir(root)
  }
})
