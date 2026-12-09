/**
 * `vwb` 命令行的实现。bin/vwb.js 只是一层薄壳。
 *
 * 设计原则：
 *  - 没有任何第三方依赖（Node 内置模块之外一律不引）；
 *  - 每条命令都能 `--json` 输出，方便 agent / 插件调用；
 *  - 人看的输出按中文字符宽度对齐（汉字算两个字符宽）。
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, statfsSync, statSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { nowIso, writeJson } from './atomic.js'
import { parseBrief, writeBrief } from './brief.js'
import { assetsReport } from './assets.js'
import { listSampleFrames, readSampleReview, recordSampleReview, saveAssetSpec } from './asset-spec.js'
import { composeProject, scaffoldProject } from './compose.js'
import { buildArchive, verifyArchive } from './archive.js'
import { buildEn, checkEnLines, saveEnCopy } from './en.js'
import { buildContactSheet, buildContactSheetFromVideo } from './contact-sheet.js'
import { importDeliveryClips, renderImportReport } from './import-assets.js'
import { POSEHUB_CHANNELS, importPoseHubAction, loadCatalog, readChannel, searchCatalog } from './posehub.js'
import { importAppClips } from './app-assets.js'
import { analyzeCopy, diffCopyVersions, listCopyVersions, readCopy, saveCopy } from './copy.js'
import { probeVersion } from './exec.js'
import { ensureRoots, resolveRoots } from './env.js'
import { complete, getModelStatus } from './llm.js'
import { Project, STATE_LABEL, slugify } from './project.js'
import { buildPrompt } from './prompts.js'
import { DEFAULT_TIMEOUTS, JOB_STATUS, Queue } from './queue.js'
import { STAGES, checkById, stageGroups } from './stages/index.js'
import { checkCopy, countChars, renderCopyReport } from './stages/copy-check.js'
import { IMPLEMENTATIONS, runTarget } from './stages/runner.js'
import { importRun, inspectRun, readImportedRun } from './import-run.js'
import { encodeFramesToVideo, inspectTemplate, prepareTemplateWorkspace, renderFilmWithTemplate, renderTemplateFrames } from './template.js'
import { listStoryboardVersions, readStoryboard, saveStoryboard } from './storyboard.js'
import { buildMix, readMix } from './mix.js'
import { readFinal, renderFilm } from './render.js'
import { runQc } from './qc.js'
import { buildTimeline, readTimeline, saveTimeline } from './timeline.js'
import { planVoice, synthesizeVoice } from './voice.js'
import { formatShanghaiFull, formatShanghaiShort, stampShanghai } from './time.js'
import { createVersion, currentVersionDir, listVersionIds, pruneProject, pruneVersions, setCurrent } from './versions.js'
import { defaultTemplateDir, seedFromTemplate } from './seed.js'
import { readTemplateScenes } from './template-scenes.js'
import { buildTaskPackage, claimStation, checkStation, listStationViews, rejectStation, approveStation, runChecksFor, stationSummary, stationView, submitStation } from './stations/index.js'

export const VERSION = '0.1.0'

const HELP = `vwb · Breaking 科普短视频工作台 CLI（core ${VERSION}）

用法：
  vwb <命令> [参数] [--root <projectsRoot>] [--json]

命令：
  new <slug>              新建一期项目
      --title <标题>       中文标题
      --episode <EP.NN>    期号
      --from-template [目录]  从 TEMPLATE 播种文案/分镜/选题三件套（默认仓库 TEMPLATE/）
      --template <src>       按模板新建：生成段落骨架（键 + 中文段名，正文待填）
  list                    列出所有项目
  status [<项目>]         看项目各阶段状态
  brief <项目>            写/补登选题三件套（生成 brief 新版本）
      --audience <受众> --thesis <论点> --hook <钩子> --app <片尾App>
      [--structure <结构>] [--research <资料出处>] [--note <备注>]
  copy [<项目>]           看当前文案与指标；--json 给机器
  copy-save <项目> --file <lines.json> [--note <备注>]  保存文案新版本（永不覆盖）
  copy-analyze <项目> --file <lines.json>  只算指标与问题，不落盘
  storyboard [<项目>]     看当前分镜（解释 TEMPLATE 表头也算）
  storyboard-save <项目> --file <rows.json> [--note <备注>]  保存分镜新版本
  voice [<项目>]          配音：--plan 只看计划；默认合成待配的句子
      [--keys hook,load]  只重配这几句；--force 强制重配
  timeline [<项目>]       看时间线；--build 按配音重建并保存新版本
  assets [<项目>]         素材清单与「分镜要但还没到」的对账
  asset-spec [<项目>]     生成素材单（从分镜逐行抽），保存新版本并进「待开哥确认」
  review-samples [<项目>]  记录「样帧被看过」：--by <谁> [--note]（素材单 approve 前必须有）
  scaffold [<项目>]       工程搭建：--src <TEMPLATE/src> 复制成项目 src/template
  compose [<项目>]        画面合成准备：--src <TEMPLATE/src> 写 assets/tl-zh.json 与清单
      [--tl <文件>]       直接用导入的原片时间线（同题对照）
  contact-sheet [<项目>]  关键帧自查：--src <TEMPLATE/src> 或 --video <成片/素材视频> [--times 5,20,40]
  posehub channels       看 PoseHub 通道（dev/beta/stable）                 
  posehub catalog        看/搜动作库：--search <关键词> [--pack r2-v39] [--limit 50]
  posehub import <id@rev> 从 PoseHub 导入一个动作：--pack <历史 pack> [--start N --count N --step N] [--target <assets>]
  import-app             app 手部动画（flex/ext）：--repo <ugk-wrist> --ref <commit> [--step 2] [--fps 15] [--target <assets>]
  template-scenes        看模板段落（自动提取）：--src <TEMPLATE/src>
  import-assets          从渲染机标准交付导入素材：--repo <仓库> --ref <commit> --dir <交付目录> [--target <assets>]
      [--ids a,b] [--slots hook-handstand=intro-handstand-A,...]
  en-check [<项目>]       英文稿自动闸门：--file <en-lines.json>（只检查，不存稿）
  en-apply [<项目>]       过闸门并保存英文稿：--file <en-lines.json>
  en-build [<项目>]       英文版端到端：--src <TEMPLATE/src> [--which all]
  archive [<项目>]        交付归档：打成 deliver/<期号>-<lang>-<时间>/ 包（manifest 带 sha256，不上传）
      [--lang zh] [--verify <交付包目录>]
  mix [<项目>]            混音：tighten 停顿 → 重建时间线 → 拼音频 → 响度归一
  render [<项目>]         渲一版成片（占位画面 + 真配音，规格照 HANDBOOK）
      --picture run       用已导入的 run 真画面（不叠我们的字幕）
      --picture template  用 EP.05 模板本机逐帧重渲 + 烧我们自己的字幕（需要 --src；可加 --reuse-mix 用已有混音）
  qc [<项目>]             成片质检（规格/响度/完整性逐项绿红）
  final [<项目>]          看当前成片与混音状态
  import-run [<项目>]     从渲染机 run 目录导入真画面：--from <runDir> [--lang zh]
  run-inspect <目录>      只读查看一个 run 目录里有什么（不写任何文件）
  versions-prune <阶段>   清理旧版本（永远保留 current + 最近 N 个，默认 N=3）
      [<项目>] [--keep 3] [--prune-project] [--yes]（不带 --yes 只预览）
  diff <阶段> [<项目>] [--from v001] [--to v002]  逐句/逐行对比两个版本
  model <动作> [<项目>]   跑模型动作（write-copy / review-copy / storyboard / asset-spec）
      [--comment "开哥意见"]；只出草稿，不自动落盘
  approve <阶段> [<项目>]  开哥确认点「通过」→ 已定（--note 备注）
  reject <阶段> [<项目>]   开哥确认点「退回」→ 进行中（--note 必填，说明要改什么）
  history [<项目>]        最近的确认/退回记录（--limit N）
  run <目标> [<项目>]     跑一个阶段或检查（W1 可用：copy-check）
  import <阶段> <路径>    把外部文件/目录导入为某阶段的新版本
  set-current <阶段> <版本>  切换某阶段的当前版本（不删不覆盖）
  versions <阶段> [<项目>]   列出某阶段的版本
  station <子命令> [<项目>] [<站>]   W9 工位流水线（stations/*/station.json 是唯一来源）
      list                 看 14 站状态 / 谁在做 / 版本 / 过期
      show <项目> <站>      看一张工位卡与当前状态
      claim <项目> <站>     领工位：生成任务包 stations-run/<项目>/<站>/task.md
      submit <项目> <站>    交件：快照输出成新版本 + 跑检查（--note 说明，--by 谁）
      check <项目> <站>     只跑检查（不交件）
      reject <项目> <站> --note <原因>   退回（确认点用）
      approve <项目> <站>   确认点「通过」（开哥用）
  queue <子命令>          持久化重任务队列
      list | show <id> | run [--max N] | add [--label 文案] [--timeout 毫秒] -- <命令…>
      cancel <id> | resume <id> | recover
  doctor                  本机环境自检（python / ffmpeg / Chromium / 磁盘 / 缓存重定向）
  export [<项目>]         导出一份项目快照（给接手的人或归档）

时间口径：所有显示的时间都是 Asia/Shanghai（+08:00）。

通用参数：
  --root <目录>   项目根（默认 E:/AII-DeepSeek-Harness/DS-Pose-Video-Worker/projects）
  --cache <目录>  缓存根（默认 …/.cache，子进程 TEMP/PIP_CACHE_DIR 等全部指到这里）
  --json          机器可读输出
  -h, --help      帮助
  -v, --version   版本

阶段（14 个，W1 已实现的阶段标 ✔）：
${STAGES.map((stage) => `  ${String(stage.order).padStart(2)}. ${stage.id.padEnd(15)} ${stage.title}${stage.gate ? '（需开哥确认）' : ''}`).join('\n')}

检查（W1 可用）：
  copy-check      文案自检（字数 / 估算时长 / 禁词 / 风格）
`

/**
 * 命令行主入口。
 * @param {string[]} argv 不含 node 与脚本名
 * @param {{cwd?: string, out?: (line: string) => void, err?: (line: string) => void}} [io]
 * @returns {Promise<number>} 退出码
 */
export async function main(argv, io = {}) {
  const out = io.out ?? ((line) => process.stdout.write(`${line}\n`))
  const err = io.err ?? ((line) => process.stderr.write(`${line}\n`))

  let parsed
  try {
    parsed = parseArgs(argv)
  } catch (error) {
    err(`参数错误：${/** @type {Error} */ (error).message}`)
    return 2
  }

  const { command, positionals, flags } = parsed
  if (flags.help || command === 'help' || !command) {
    out(HELP)
    return command ? 0 : 1
  }
  if (flags.version || command === 'version') {
    out(`vwb ${VERSION}`)
    return 0
  }

  const roots = resolveRoots({
    projectsRoot: flags.root,
    cacheRoot: flags.cache,
  })
  const json = Boolean(flags.json)

  try {
    switch (command) {
      case 'new':
        return await cmdNew(positionals, flags, roots, { out, err, json })
      case 'list':
        return cmdList(roots, { out, json })
      case 'status':
        return cmdStatus(positionals, roots, { out, json })
      case 'brief':
        return await cmdBrief(positionals, flags, roots, { out, json })
      case 'copy':
        return cmdCopy(positionals, roots, { out, json })
      case 'copy-save':
        return await cmdCopySave(positionals, flags, roots, { out, json })
      case 'copy-analyze':
        return cmdCopyAnalyze(positionals, flags, roots, { out, json })
      case 'storyboard':
        return cmdStoryboard(positionals, roots, { out, json })
      case 'storyboard-save':
        return await cmdStoryboardSave(positionals, flags, roots, { out, json })
      case 'voice':
        return await cmdVoice(positionals, flags, roots, { out, json })
      case 'timeline':
        return await cmdTimeline(positionals, flags, roots, { out, json })
      case 'assets':
        return cmdAssets(positionals, roots, { out, json })
      case 'asset-spec':
        return await cmdAssetSpec(positionals, flags, roots, { out, json })
      case 'review-samples':
        return cmdReviewSamples(positionals, flags, roots, { out, json })
      case 'scaffold':
        return await cmdScaffold(positionals, flags, roots, { out, json })
      case 'compose':
        return await cmdCompose(positionals, flags, roots, { out, json })
      case 'contact-sheet':
        return await cmdContactSheet(positionals, flags, roots, { out, json })
      case 'import-assets':
        return await cmdImportAssets(positionals, flags, { out, json })
      case 'template-scenes':
        return cmdTemplateScenes(positionals, flags, { out, json })
      case 'posehub':
        return await cmdPoseHub(positionals, flags, { out, json })
      case 'import-app':
        return await cmdImportApp(positionals, flags, { out, json })
      case 'archive':
        return await cmdArchive(positionals, flags, roots, { out, json })
      case 'en-check':
        return await cmdEnCheck(positionals, flags, roots, { out, json, apply: false })
      case 'en-apply':
        return await cmdEnCheck(positionals, flags, roots, { out, json, apply: true })
      case 'en-build':
        return await cmdEnBuild(positionals, flags, roots, { out, json })
      case 'produce':
        return await cmdProduce(positionals, flags, roots, { out, json })
      case 'mix':
        return await cmdMix(positionals, flags, roots, { out, json })
      case 'render':
        return await cmdRender(positionals, flags, roots, { out, json })
      case 'qc':
        return await cmdQc(positionals, flags, roots, { out, json })
      case 'final':
        return cmdFinal(positionals, roots, { out, json })
      case 'import-run':
        return await cmdImportRun(positionals, flags, roots, { out, json })
      case 'run-inspect':
        return cmdRunInspect(positionals, { out, json })
      case 'versions-prune':
        return cmdVersionsPrune(positionals, flags, roots, { out, json })
      case 'template-inspect':
        return cmdTemplateInspect(positionals, { out, json })
      case 'template-render':
        return await cmdTemplateRender(positionals, flags, roots, { out, json })
      case 'diff':
        return cmdDiff(positionals, flags, roots, { out, json })
      case 'model':
        return await cmdModel(positionals, flags, roots, { out, json })
      case 'approve':
        return cmdApprove(positionals, flags, roots, { out, json })
      case 'reject':
        return cmdReject(positionals, flags, roots, { out, json })
      case 'history':
        return cmdHistory(positionals, flags, roots, { out, json })
      case 'run':
        return await cmdRun(positionals, roots, { out, err, json })
      case 'import':
        return await cmdImport(positionals, roots, { out, json })
      case 'versions':
        return cmdVersions(positionals, roots, { out, json })
      case 'set-current':
        return cmdSetCurrent(positionals, roots, { out, json })
      case 'station':
        return await cmdStation(positionals, flags, roots, { out, err, json })
      case 'queue':
        return await cmdQueue(positionals, flags, roots, { out, err, json })
      case 'doctor':
        return cmdDoctor(roots, { out, json })
      case 'export':
        return cmdExport(positionals, roots, { out, json })
      default:
        err(`未知命令：${command}\n`)
        out(HELP)
        return 2
    }
  } catch (error) {
    const message = /** @type {any} */ (error)?.message ?? String(error)
    if (json) out(JSON.stringify({ ok: false, error: message }, null, 2))
    else err(`✗ ${message}`)
    return /** @type {any} */ (error)?.code === 'NOT_IMPLEMENTED' ? 3 : 1
  }
}

// ── 各命令 ────────────────────────────────────────────────────────────────

function cmdTemplateScenes(positionals, flags, { out, json }) {
  const src = flags.src ? String(flags.src) : join(defaultTemplateDir(), 'src')
  const meta = readTemplateScenes(src)
  const payload = { ok: true, src, keys: meta.keys, scenes: meta.scenes }
  if (json) {
    out(JSON.stringify(payload, null, 2))
    return 0
  }
  out(`模板：${src}`)
  out(`模板段落 ${meta.scenes.length} 段（模板渲染要求文案键与之对得上）：`)
  for (const [index, scene] of meta.scenes.entries()) {
    out(`  ${String(index + 1).padStart(2)}. ${scene.key.padEnd(7)} ${scene.name}`)
  }
  return 0
}

async function cmdNew(positionals, flags, roots, { out, json }) {
  const slugInput = positionals[0]
  if (!slugInput) throw new Error('用法：vwb new <slug> [--title 标题] [--episode EP.07] [--template <TEMPLATE/src>] [--skeleton] [--from-template]')
  const slug = slugify(slugInput)
  ensureRoots(roots)
  const project = Project.create({
    projectsRoot: roots.projectsRoot,
    slug,
    title: flags.title ?? slugInput,
    episode: flags.episode ?? '',
    roots: roots.projectsRoot,
  })

  let seeded = null
  const templateSrcFlag = flags.template ? String(flags.template) : ''
  const skeletonMode = Boolean(flags.skeleton) || templateSrcFlag !== ''
  if (skeletonMode) {
    const srcDir = templateSrcFlag !== ''
      ? templateSrcFlag
      : join(defaultTemplateDir(), 'src')
    const templateDir = srcDir.replace(/[\\/]src[\\/]?$/, '') || srcDir
    seeded = await seedFromTemplate(project, { templateDir, skeleton: true, brief: false })
    if (seeded?.skeleton) {
      out(`  按模板新建：${seeded.skeleton.scenes.length} 段骨架（段落键 + 中文段名，正文待填）`)
    }
  } else if (flags['from-template'] !== undefined) {
    const templateDir = flags['from-template'] === true ? defaultTemplateDir() : String(flags['from-template'])
    seeded = await seedFromTemplate(project, { templateDir })
  }

  const payload = { ok: true, project: project.dir, slug: project.slug, seeded }
  if (json) {
    out(JSON.stringify(payload, null, 2))
    return 0
  }
  out(`✓ 已创建项目 ${project.slug}（${project.dir}）`)
  if (seeded) {
    out(`  从模板播种：${seeded.seeded.map((item) => `${item.stage}/${item.version}（${item.files} 文件）`).join('、')}`)
  }
  out('')
  out('下一步：')
  out(`  vwb status ${project.slug}`)
  out(`  vwb run copy-check ${project.slug}`)
  return 0
}

function cmdList(roots, { out, json }) {
  const projects = Project.list(roots.projectsRoot)
  if (json) {
    out(JSON.stringify({ ok: true, root: roots.projectsRoot, projects: projects.map(brief) }, null, 2))
    return 0
  }
  if (projects.length === 0) {
    out(`还没有项目。项目根：${roots.projectsRoot}`)
    out('新建：vwb new <slug> --title "标题" --from-template')
    return 0
  }
  out(`项目根：${roots.projectsRoot}`)
  out('')
  out(`${pad('slug', 22)}${pad('期号', 8)}${pad('标题', 20)}${pad('进度', 8)}阶段`)
  for (const project of projects) {
    const summary = project.summary()
    out(
      `${pad(project.slug, 22)}${pad(project.data.episode || '-', 8)}${pad(truncate(project.data.title, 18), 20)}${pad(
        `${summary.done}/${summary.total}`,
        8,
      )}${stateBar(project)}`,
    )
  }
  return 0
}

function cmdStatus(positionals, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const summary = project.summary()
  if (json) {
    out(
      JSON.stringify(
        {
          ok: true,
          project: brief(project),
          summary,
          stages: STAGES.map((stage) => ({
            ...stage,
            state: project.stage(stage.id).state,
            version: project.stage(stage.id).version,
            note: project.stage(stage.id).note,
            readiness: project.stageReadiness(stage.id),
          })),
        },
        null,
        2,
      ),
    )
    return 0
  }

  out(`${project.data.episode || project.slug} ${project.data.title}`)
  out(`目录：${project.dir}`)
  out(`更新时间：${formatShanghaiShort(project.data.updatedAt)}`)
  out(`进度：${summary.done}/${summary.total} 已定 · 待确认 ${summary.counts.needs_review} · 失败 ${summary.counts.failed}`)
  out('')
  for (const group of stageGroups()) {
    out(`── ${group.group} ──`)
    const titleWidth = Math.max(...STAGES.map((stage) => width(stage.title))) + 2
    for (const stage of group.stages) {
      const record = project.stage(stage.id)
      const readiness = project.stageReadiness(stage.id)
      const gate = stage.gate ? '▲' : ' '
      const version = record.version ? ` ${record.version}` : ''
      const blocked = readiness.ready ? '' : `  ← ${readiness.reason}`
      out(`${gate} ${icon(record.state)} ${pad(stage.title, titleWidth)}${pad(STATE_LABEL[record.state], 14)}${version}${blocked}`)
    }
  }
  const next = project.nextStage()
  if (next) {
    out('')
    out(`下一个阶段：${next.id}（${next.title}）`)
    const runnable = next.checks.filter((check) => IMPLEMENTATIONS[check])
    if (runnable.length) out(`可先跑检查：vwb run ${runnable[0]} ${project.slug}`)
  }
  const recent = project.recentHistory(3)
  if (recent.length) {
    out('')
    out('最近确认：')
    for (const entry of recent) {
      out(`  ${formatShanghaiShort(entry.at)}  ${entry.action === 'approve' ? '通过' : entry.action === 'reject' ? '退回' : entry.action}  ${entry.stage}${entry.note ? ` · ${entry.note}` : ''}`)
    }
  }
  return 0
}

/**
 * 写/补登选题三件套。
 * @param {string[]} positionals
 * @param {Record<string, any>} flags
 * @param {ReturnType<typeof resolveRoots>} roots
 * @param {{out: (line: string) => void, json: boolean}} io
 */
async function cmdBrief(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0] ?? flags.project, roots)
  const fields = {
    audience: flags.audience ?? '',
    thesis: flags.thesis ?? '',
    hook: flags.hook ?? '',
    app: flags.app ?? '',
    structure: flags.structure ?? '',
    research: flags.research ?? '',
  }
  const hasAny = Object.values(fields).some((value) => String(value).trim() !== '')
  if (!hasAny) {
    throw new Error(
      '至少要给一个字段：--audience / --thesis / --hook / --app（其余可留空，之后再补登）',
    )
  }
  const result = await writeBrief(project, fields, {
    note: flags.note ?? 'CLI 写入选题三件套',
    generator: 'vwb brief',
  })
  project.recordHistory({
    action: 'run',
    stage: 'brief',
    version: result.version,
    note: `brief ${result.version}`,
  })
  project.save()

  if (json) {
    out(JSON.stringify({ ok: true, stage: 'brief', version: result.version, checks: result.checks, dir: result.dir }, null, 2))
    return 0
  }
  out(`✓ 已写入选题三件套 ${result.version}：${result.dir}`)
  out('')
  out(result.markdown.split('\n').slice(0, 9).join('\n'))
  out('')
  out(
    `自动验收：受众 ${mark(result.checks.audience)} · 论点 ${mark(result.checks.thesis)} · 钩子 ${mark(
      result.checks.hook,
    )} · 片尾App ${mark(result.checks.app)} · 资料出处 ${mark(result.checks.research)}`,
  )
  out(`阶段「brief」→ ${STATE_LABEL[project.stage('brief').state]}（确认后跑 vwb approve brief）`)
  return 0
}

/**
 * 开哥确认点：通过。
 */
function cmdApprove(positionals, flags, roots, { out, json }) {
  const [stageId, projectArg] = positionals
  if (!stageId) throw new Error('用法：vwb approve <阶段> [<项目>] [--note 备注]')
  const project = resolveProject(projectArg, roots)
  if (!project.hasStage(stageId)) throw new Error(`没有阶段：${stageId}`)
  const result = project.approve(stageId, { note: flags.note, by: flags.by ?? '开哥' })
  if (json) {
    out(JSON.stringify({ ok: true, ...result }, null, 2))
    return 0
  }
  out(`✓ ${stageId} → ${STATE_LABEL.done}（${flags.note ?? '无备注'}）`)
  out(`  ${formatShanghaiFull(result.history.at)} 已记入 history`)
  return 0
}

/**
 * 开哥确认点：退回。
 */
function cmdReject(positionals, flags, roots, { out, json }) {
  const [stageId, projectArg] = positionals
  if (!stageId) throw new Error('用法：vwb reject <阶段> [<项目>] --note "要改什么"')
  const project = resolveProject(projectArg, roots)
  if (!project.hasStage(stageId)) throw new Error(`没有阶段：${stageId}`)
  const result = project.reject(stageId, { note: flags.note, by: flags.by ?? '开哥' })
  if (json) {
    out(JSON.stringify({ ok: true, ...result }, null, 2))
    return 0
  }
  out(`✓ ${stageId} → ${STATE_LABEL.running}（退回：${flags.note}）`)
  out('  下一次产出会自动 +1 版本；旧版本保留。')
  return 0
}

/**
 * 最近的确认/退回记录。
 */
function cmdHistory(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const limit = flags.limit ? Number(flags.limit) : 20
  const list = project.recentHistory(limit)
  if (json) {
    out(JSON.stringify({ ok: true, project: project.slug, history: list }, null, 2))
    return 0
  }
  if (list.length === 0) {
    out('还没有确认记录。')
    return 0
  }
  out(`${project.data.episode || project.slug} ${project.data.title} · 最近 ${list.length} 条`)
  for (const entry of list) {
    const action = { approve: '通过', reject: '退回', run: '执行', import: '导入', seed: '播种', note: '备注' }[entry.action] ?? entry.action
    out(`  ${formatShanghaiShort(entry.at)}  ${pad(action, 6)}${pad(entry.stage, 14)}${pad(entry.version ?? '-', 8)}${entry.note ?? ''}`)
  }
  return 0
}

function mark(value) {
  return value ? '✓' : '✗'
}

// ── W3：文案 / 分镜 / diff / 模型 ───────────────────────────────────────────

function cmdCopy(positionals, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const doc = readCopy(project)
  const versions = listCopyVersions(project)
  if (json) {
    out(JSON.stringify({ ok: true, copy: doc, versions }, null, 2))
    return 0
  }
  out(`${project.data.episode || project.slug} ${project.data.title} · 文案 ${doc.version ?? '（无）'}`)
  out(
    `字数 ${doc.metrics.chars} · 口播 ≈ ${doc.metrics.spokenSeconds.toFixed(1)}s · 示范动作 ${doc.metrics.demoActions} × ${doc.metrics.demoSec}s · ` +
      `估算总长 ≈ ${doc.metrics.estimatedSeconds.toFixed(1)}s（上限 ${doc.metrics.maxSec}s）${doc.metrics.ok ? ' · 预算内' : ' · 超预算'}`,
  )
  out('')
  doc.lines.forEach((line, index) => {
    const chars = countChars(line.text)
    const silent = line.silent ? `（静音 ${line.silent}s）` : ''
    out(`${String(index + 1).padStart(3)}. ${line.key.padEnd(10)}${line.text}${silent}  [${chars} 字]`)
  })
  if (doc.problems.length) {
    out('')
    out('问题：')
    for (const problem of doc.problems) {
      out(`  ${problem.level === 'error' ? '✗' : '!'} ${problem.key}  ${problem.message}`)
    }
  }
  if (versions.length > 1) {
    out('')
    out(`版本：${versions.map((item) => `${item.id}${item.current ? '*' : ''}(${item.chars}字)`).join('、')}`)
  }
  return doc.metrics.ok ? 0 : 1
}

async function cmdCopySave(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  if (!flags.file) throw new Error('用法：vwb copy-save <项目> --file <lines.json> [--note 备注]')
  const raw = JSON.parse(readFileSyncUtf8(String(flags.file)))
  const result = await saveCopy(project, raw, { note: flags.note ?? `CLI 保存 ${flags.file}` })
  if (json) {
    out(JSON.stringify({ ok: true, version: result.version, metrics: result.metrics }, null, 2))
    return 0
  }
  out(`✓ 已保存文案 ${result.version}（${result.metrics.chars} 字 / ≈${result.metrics.estimatedSeconds.toFixed(1)}s）`)
  return result.metrics.ok ? 0 : 1
}

function cmdCopyAnalyze(positionals, flags, roots, { out, json }) {
  if (!flags.file) throw new Error('用法：vwb copy-analyze <项目> --file <lines.json>')
  void resolveProject(positionals[0], roots)
  const raw = JSON.parse(readFileSyncUtf8(String(flags.file)))
  const analysis = analyzeCopy(raw)
  if (json) {
    out(JSON.stringify({ ok: true, ...analysis }, null, 2))
    return analysis.metrics.ok ? 0 : 1
  }
  out(`字数 ${analysis.metrics.chars} · 估算 ≈${analysis.metrics.estimatedSeconds.toFixed(1)}s · ${analysis.metrics.ok ? '预算内' : '超预算'}`)
  for (const problem of analysis.problems) {
    out(`  ${problem.level === 'error' ? '✗' : '!'} ${problem.key}  ${problem.message}`)
  }
  return analysis.metrics.ok ? 0 : 1
}

function cmdStoryboard(positionals, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const doc = readStoryboard(project)
  const versions = listStoryboardVersions(project)
  if (json) {
    out(JSON.stringify({ ok: true, storyboard: doc, versions }, null, 2))
    return 0
  }
  out(`${project.data.episode || project.slug} · 分镜 ${doc.version ?? '（无）'}`)
  out(`共 ${doc.rows.length} 行 · 总时长 ${doc.totalSeconds}s · 缺素材 ${doc.missingCount} 行`)
  out('')
  for (const row of doc.rows) {
    const flag = row.asset === '' ? '  ✗ 缺素材' : ''
    out(`${String(row.index).padStart(3)}. ${row.scene.padEnd(10)}${String(row.seconds).padStart(6)}s  ${row.asset || '—'}${flag}`)
  }
  if (doc.missingAssets.length) {
    out('')
    out(`缺素材：${doc.missingAssets.join('、')}`)
  }
  return doc.missingCount === 0 ? 0 : 1
}

async function cmdStoryboardSave(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  if (!flags.file) throw new Error('用法：vwb storyboard-save <项目> --file <rows.json> [--note 备注]')
  const raw = JSON.parse(readFileSyncUtf8(String(flags.file)))
  const result = await saveStoryboard(project, raw, { note: flags.note ?? `CLI 保存 ${flags.file}` })
  if (json) {
    out(JSON.stringify({ ok: true, version: result.version, ...result }, null, 2))
    return 0
  }
  out(`✓ 已保存分镜 ${result.version}（${result.rows.length} 行 / ${result.totalSeconds}s / 缺素材 ${result.missingCount}）`)
  return 0
}

async function cmdVoice(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const lang = flags.lang ?? 'zh'
  const plan = planVoice(project, { lang })

  if (flags.plan) {
    if (json) {
      out(JSON.stringify({ ok: true, plan }, null, 2))
      return 0
    }
    out(`配音计划（${plan.voice} ${plan.rate} / ${plan.pitch}）`)
    out(`共 ${plan.lines.length} 句：待配 ${plan.todo.length} · 复用 ${plan.lines.length - plan.todo.length}`)
    out('')
    for (const line of plan.lines) {
      const state = line.silent ? `静音 ${line.silent}s` : line.status === 'ready' ? `已有 ${line.durationSeconds}s` : '待配'
      out(`${String(line.index).padStart(3)}. ${line.key.padEnd(10)}${state.padEnd(12)}${line.text.slice(0, 40)}`)
    }
    return 0
  }

  if (plan.todo.length === 0 && !flags.force) {
    out('全部句子都已配好，无需重配（改过文案的句子才会重配）。')
    return 0
  }

  const keys = typeof flags.keys === 'string' && flags.keys.trim() !== ''
    ? flags.keys.split(',').map((item) => item.trim()).filter(Boolean)
    : undefined
  const scope = keys ? `只重配 ${keys.join('、')}` : `${plan.todo.length} 句`
  out(`开始配音：${scope}（${plan.voice} ${plan.rate} / ${plan.pitch}）`)
  const startedAt = Date.now()
  const result = await synthesizeVoice(project, {
    lang,
    python: flags.python,
    ffmpeg: flags.ffmpeg,
    keys,
    force: Boolean(flags.force),
    roots,
    onStart: (line, progress) => {
      if (!json) out(`  [${Math.min(progress.done + 1, progress.total)}/${progress.total}] ▶ ${line.key}`)
    },
    onProgress: (line, progress) => {
      if (!json) out(`  [${progress.done}/${progress.total}] ${line.key}`)
    },
  })
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1)
  if (json) {
    out(JSON.stringify({ ok: true, version: result.version, totalSeconds: result.totalSeconds, lines: result.lines }, null, 2))
    return 0
  }
  out('')
  out(`✓ 配音 ${result.version}：${result.lines.length} 句 / 总时长 ${result.totalSeconds}s（耗时 ${seconds}s）`)
  return 0
}

async function cmdTimeline(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  let timeline
  if (flags.build) {
    const built = buildTimeline(project)
    const saved = await saveTimeline(project, built.scenes, { note: '按配音重建时间线' })
    timeline = readTimeline(project)
    if (!json) {
      out(`✓ 已重建时间线 ${saved.version}：${saved.scenes.length} 段 / ${saved.totalSeconds}s`)
      out('')
    }
  } else {
    timeline = readTimeline(project)
  }

  if (json) {
    out(JSON.stringify({ ok: true, timeline }, null, 2))
    return timeline.ok ? 0 : 1
  }
  if (!timeline.version) {
    out('还没有时间线。先 `vwb voice` 配音，再 `vwb timeline --build`。')
    return 1
  }
  out(`时间线 ${timeline.version} · ${timeline.scenes.length} 段 · 总长 ${timeline.totalSeconds}s · ${timeline.fps} fps`)
  out('')
  for (const scene of timeline.scenes) {
    const range = `${scene.start.toFixed(2)}–${scene.end.toFixed(2)}s`
    const asset = scene.asset || '—'
    const flag = scene.asset === '' ? '  ✗ 缺素材' : ''
    out(`${String(scene.index).padStart(3)}. ${scene.key.padEnd(10)}${range.padEnd(18)}${asset}${flag}`)
  }
  if (timeline.issues.length) {
    out('')
    out('问题：')
    for (const issue of timeline.issues) out(`  ! ${issue.at}s ${issue.message}`)
  }
  return timeline.ok ? 0 : 1
}

function cmdReviewSamples(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const before = readSampleReview(project)
  const review = recordSampleReview(project, {
    by: flags.by ? String(flags.by) : '开哥',
    note: flags.note ? String(flags.note) : '',
  })
  const frames = listSampleFrames(project)
  if (json) {
    out(JSON.stringify({ ok: true, review, frames, previous: before }, null, 2))
    return 0
  }
  out(`✓ 已记录：${review.version} 的样帧被 ${review.by} 看过（${review.at}）`)
  if (review.samples.length) out(`  看的图：${review.samples.join('、')}`)
  else out('  注意：素材单版本目录 media/ 里没有样帧文件（记录已写，但"看过什么"是空的）')
  if (before) out(`  （覆盖了之前的记录：${before.by} / ${before.at}）`)
  out('  现在可以 `vwb approve asset-spec <项目>` 了。')
  return 0
}

async function cmdEnCheck(positionals, flags, roots, { out, json, apply }) {
  if (!flags.file) throw new Error(`用法：vwb ${apply ? 'en-apply' : 'en-check'} <项目> --file <en-lines.json>`)
  const project = resolveProject(positionals[0], roots)
  const raw = JSON.parse(readFileSync(String(flags.file), 'utf8'))
  const enLines = Array.isArray(raw) ? raw : raw.lines
  if (!Array.isArray(enLines)) throw new Error('英文稿必须是数组，或 { lines: [...] }')

  if (apply) {
    const { version, check } = await saveEnCopy(project, enLines)
    if (json) {
      out(JSON.stringify({ ok: true, version, check }, null, 2))
      return 0
    }
    out(`✓ 英文稿已保存（${version}）：${check.enCount} 句，自动闸门通过`)
    return 0
  }

  const zh = await import('./copy.js').then((mod) => mod.readCopy(project, { lang: 'zh' }))
  const check = checkEnLines(zh?.lines ?? [], enLines)
  if (json) {
    out(JSON.stringify({ ok: check.ok, check }, null, 2))
    return check.ok ? 0 : 1
  }
  if (check.ok) {
    out(`✓ 自动闸门通过：${check.enCount} 句（| 与 ^ 数量一致、无中文残留、画面字宽 ≤ 940）`)
    return 0
  }
  out(`✗ 自动闸门未通过：${check.problems.length} 个问题`)
  for (const problem of check.problems.slice(0, 20)) out(`  ! ${problem.key}：${problem.detail}`)
  return 1
}

async function cmdEnBuild(positionals, flags, roots, { out, json }) {
  if (!flags.src) throw new Error('用法：vwb en-build <项目> --src <TEMPLATE/src> [--which all]')
  const project = resolveProject(positionals[0], roots)
  out('英文版端到端：配音 → 时间线 → 混音 → 工程准备 → 逐帧渲染 → 编码…')
  const result = await buildEn(project, {
    src: String(flags.src),
    which: flags.which ? String(flags.which) : 'all',
    roots,
    onLog: (line) => {
      if (!json) out(`  ${line}`)
    },
  })
  if (json) {
    out(JSON.stringify({ ok: true, final: result }, null, 2))
    return 0
  }
  out('')
  out(`✓ 英文成片 ${result.version}`)
  out(`  out/${result.name}`)
  out(`  ${result.width}×${result.height} · ${result.fps}fps · ${result.frames} 帧 · ${result.durationSeconds}s`)
  out(`  音频：${result.audio.lufs} LUFS / 真峰 ${result.audio.truePeak}`)
  out(`  en-swaps 替换：${result.swaps} 处`)
  return 0
}

async function cmdArchive(positionals, flags, roots, { out, json }) {
  if (flags.verify) {
    const result = verifyArchive(String(flags.verify))
    if (json) {
      out(JSON.stringify({ ok: result.ok, ...result }, null, 2))
      return result.ok ? 0 : 1
    }
    out(result.ok ? `✓ 交付包完整：${result.files} 个文件 sha256 全部匹配` : `✗ 交付包有问题：${result.problems.length} 个文件`)
    for (const problem of result.problems.slice(0, 10)) out(`  ! ${problem.name}：${problem.reason}`)
    return result.ok ? 0 : 1
  }
  const project = resolveProject(positionals[0], roots)
  const result = await buildArchive(project, {
    lang: flags.lang ? String(flags.lang) : 'zh',
    note: flags.note ? String(flags.note) : undefined,
  })
  if (json) {
    out(JSON.stringify({ ok: true, ...result }, null, 2))
    return 0
  }
  out(`✓ 交付包 ${result.version}：${result.dir}`)
  out(`  ${result.manifest.totals.files} 个文件 / ${(result.manifest.totals.bytes / 1024 / 1024).toFixed(2)} MB（manifest 带 sha256）`)
  out(`  成片：${result.manifest.specs.width}×${result.manifest.specs.height} / ${result.manifest.specs.durationSeconds ?? '—'}s`)
  if (result.manifest.audio) out(`  音频：${result.manifest.audio.lufs} LUFS / 真峰 ${result.manifest.audio.truePeak}`)
  out('  校验：vwb archive --verify <交付包目录>')
  out('  注意：只打包，不上传任何平台；发布规格写在包里的 README.md。')
  return 0
}

async function cmdAssetSpec(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const { version, spec } = await saveAssetSpec(project, { note: flags.note })
  if (json) {
    out(JSON.stringify({ ok: true, version, spec }, null, 2))
    return 0
  }
  out(`✓ 素材单 ${version}：${spec.counts.total} 条（已就绪 ${spec.counts.ready} · 缺 ${spec.counts.missing}）`)
  out('')
  for (const entry of spec.entries) {
    const mark = entry.status === 'ready' ? '✓' : '✗'
    out(`  ${mark} ${String(entry.index).padStart(2)}. ${entry.scene.padEnd(10)} ${(entry.wanted || '—').padEnd(22)} ${entry.note}`)
  }
  out('')
  out('已进「待开哥确认」：样帧给他看过之后，用 `vwb approve asset-spec <项目>` 通过。')
  return 0
}

async function cmdScaffold(positionals, flags, roots, { out, json }) {
  if (!flags.src) throw new Error('用法：vwb scaffold <项目> --src <TEMPLATE/src 目录>')
  const project = resolveProject(positionals[0], roots)
  const result = await scaffoldProject(project, { src: String(flags.src), note: flags.note })
  if (json) {
    out(JSON.stringify({ ok: true, ...result }, null, 2))
    return 0
  }
  out(`✓ 工程搭建 ${result.version}：${result.manifest.episode ?? project.data.episode ?? ''} ${result.manifest.title ?? ''}`)
  out(`  目标：${result.target}`)
  out(`  资产：${result.manifest.hasAssets ? '有 assets/' : '缺 assets/（素材按素材单导入）'}`)
  return 0
}

async function cmdCompose(positionals, flags, roots, { out, json }) {
  if (!flags.src) throw new Error('用法：vwb compose <项目> --src <TEMPLATE/src 目录>')
  const project = resolveProject(positionals[0], roots)
  const result = await composeProject(project, {
    src: String(flags.src),
    lang: flags.lang,
    note: flags.note,
    tlFile: flags.tl ? String(flags.tl) : undefined,
  })
  if (json) {
    out(JSON.stringify({ ok: true, ...result }, null, 2))
    return 0
  }
  out(`✓ 画面合成准备 ${result.version}`)
  out(`  工作区：${result.workspace}`)
  out(`  时间线：${result.manifest.durationSeconds}s · ${result.manifest.scenes} 场景 · ${result.manifest.subs} 条字幕`)
  out(`  pose 资产：${result.manifest.hasPoseAssets ? '有' : '无（模板会缺画面，先按素材单导素材）'}`)
  out('  下一步：`vwb contact-sheet` 抽关键帧自查，或直接 `vwb render --engine template`。')
  return 0
}

async function cmdImportApp(positionals, flags, { out, json }) {
  if (!flags.repo || !flags.ref) {
    throw new Error('用法：vwb import-app --repo <ugk-wrist 仓库> --ref <commit> [--target <assets>] [--dir assets/videos]')
  }
  const assetsDir = flags.target
    ? String(flags.target)
    : fileURLToPath(new URL('../../../TEMPLATE/src/assets', import.meta.url))
  out(`app 手部动画：${flags.repo} @ ${flags.ref} → ${assetsDir}`)
  const result = await importAppClips({
    repo: String(flags.repo),
    ref: String(flags.ref),
    dir: flags.dir ? String(flags.dir) : undefined,
    step: flags.step ? Number(flags.step) : undefined,
    fps: flags.fps ? Number(flags.fps) : undefined,
    assetsDir,
    stagingDir: flags.staging ? String(flags.staging) : undefined,
    onLog: (line) => {
      if (!json) out(`  ${line}`)
    },
  })
  if (json) {
    out(JSON.stringify({ ok: true, ...result }, null, 2))
    return 0
  }
  out('')
  out('✓ app.json 已写')
  for (const [name, meta] of Object.entries(result.appJson)) {
    out(`  ${name.padEnd(5)} ${String(meta.frames).padStart(3)} 帧 · ${meta.width}×${meta.height} · ${meta.fps} fps`)
  }
  return 0
}

async function cmdPoseHub(positionals, flags, { out, json }) {
  const sub = positionals[0]
  if (!sub || sub === 'channels') {
    const rows = []
    for (const name of POSEHUB_CHANNELS) {
      try {
        const channel = await readChannel(name)
        rows.push({ name, pack: channel.pack, catalog: channel.catalog, sha: channel.catalog_sha256 })
      } catch (error) {
        rows.push({ name, error: String(error?.message ?? error) })
      }
    }
    if (json) {
      out(JSON.stringify({ ok: true, channels: rows }, null, 2))
      return 0
    }
    for (const row of rows) {
      if (row.error) out(`  ${row.name.padEnd(7)} ✗ ${row.error}`)
      else out(`  ${row.name.padEnd(7)} pack ${row.pack}  catalog ${row.sha?.slice(0, 12)}…`)
    }
    return 0
  }

  if (sub === 'catalog') {
    const loaded = await loadCatalog({ channel: flags.channel, pack: flags.pack })
    const picked = searchCatalog(loaded.catalog, flags.search, flags.limit ? Number(flags.limit) : 50)
    if (json) {
      out(JSON.stringify({ ok: true, pack: loaded.pack, catalogSha: loaded.catalogSha, pinned: loaded.catalogShaPinned, actions: picked }, null, 2))
      return 0
    }
    out(`PoseHub pack ${loaded.pack}（catalog ${loaded.catalogSha.slice(0, 12)}…${loaded.catalogShaPinned ? '，通道已 pin' : '，本地自算'}）`)
    out(`动作总数 ${loaded.catalog.actions.length}，命中 ${picked.length}${flags.search ? `（搜索「${flags.search}」）` : ''}`)
    for (const action of picked) {
      out(`  ${action.id.padEnd(34)} ${String(action.revision ?? '').padEnd(28)} ${action.nameZh}${action.frames ? ` · ${action.frames} 帧` : ''}`)
    }
    return 0
  }

  if (sub === 'import') {
    const refText = positionals[1]
    if (!refText) throw new Error('用法：vwb posehub import <id@rev> [--pack r2-v39] [--start N --count N --step N] [--target <assets>]')
    const assetsDir = flags.target
      ? String(flags.target)
      : fileURLToPath(new URL('../../../TEMPLATE/src/assets', import.meta.url))
    out(`从 PoseHub 导入 ${refText}${flags.pack ? `（pack ${flags.pack}）` : ''}`)
    const result = await importPoseHubAction({
      ref: String(refText),
      pack: flags.pack ? String(flags.pack) : undefined,
      channel: flags.channel ? String(flags.channel) : undefined,
      assetsDir,
      start: flags.start ? Number(flags.start) : undefined,
      count: flags.count ? Number(flags.count) : undefined,
      step: flags.step ? Number(flags.step) : undefined,
      onLog: (line) => {
        if (!json) out(`  ${line}`)
      },
    })
    if (json) {
      out(JSON.stringify({ ok: true, ...result }, null, 2))
      return 0
    }
    out('')
    out(`✓ ${result.id} @ ${result.rev}：${result.entry.frames} 帧 · fps ${result.entry.fps} · box ${result.entry.box.map((v) => v.toFixed(3)).join(', ')}`)
    out(`  hands：${result.hands} 帧有点位（共 ${result.entry.frames} 帧）`)
    out(`  revision：${result.entry.revision}`)
    return 0
  }

  throw new Error(`不认识的 posehub 子命令：${sub}（可用：channels / catalog / import）`)
}

async function cmdImportAssets(positionals, flags, { out, json }) {
  if (!flags.repo || !flags.ref || !flags.dir) {
    throw new Error('用法：vwb import-assets --repo <仓库> --ref <commit> --dir <交付目录> [--target <assets 目录>] [--ids a,b] [--slots hook-handstand=intro-handstand-A,...]')
  }
  const assetsDir = flags.target
    ? String(flags.target)
    : fileURLToPath(new URL('../../../TEMPLATE/src/assets', import.meta.url))
  const ids = typeof flags.ids === 'string' && flags.ids.trim() !== ''
    ? flags.ids.split(',').map((item) => item.trim()).filter(Boolean)
    : undefined
  /** @type {Record<string,string>} */
  const slotAliases = {}
  if (typeof flags.slots === 'string' && flags.slots.trim() !== '') {
    for (const pair of flags.slots.split(',')) {
      const [slot, id] = pair.split('=').map((item) => item.trim())
      if (slot && id) slotAliases[slot] = id
    }
  }
  out(`素材导入：${flags.repo} @ ${flags.ref} · ${flags.dir}`)
  out(`目标：${assetsDir}`)
  const result = await importDeliveryClips({
    repo: String(flags.repo),
    ref: String(flags.ref),
    repoName: flags['repo-name'] ? String(flags['repo-name']) : '3D-Pose-Hub',
    dir: String(flags.dir),
    assetsDir,
    ids,
    slotAliases: Object.keys(slotAliases).length ? slotAliases : undefined,
    withKp: flags['no-kp'] !== true,
    step: flags.step ? Number(flags.step) : undefined,
    ffmpeg: flags.ffmpeg,
    stagingDir: flags.staging ? String(flags.staging) : undefined,
    onLog: (line) => {
      if (!json) out(`  ${line}`)
    },
  })
  if (json) {
    out(JSON.stringify({ ok: true, ...result.report }, null, 2))
    return 0
  }
  out('')
  out(`✓ 导入 ${result.results.length} 个 clip，写入 ${assetsDir}（${(result.report.bytes / 1024 / 1024).toFixed(1)} MB）`)
  for (const item of result.report.clips) {
    out(`  ${item.id.padEnd(34)} ${String(item.frames).padStart(4)} 帧  box ${item.box.map((v) => v.toFixed(3)).join(', ')}${item.kp ? `  kp ${item.kp.frames}×${item.kp.joints}` : ''}`)
  }
  out('')
  out(renderImportReport(result.results, { source: result.report.source, assetsDir }))
  return 0
}

async function cmdContactSheet(positionals, flags, roots, { out, json }) {
  if (!flags.src && !flags.video) {
    throw new Error('用法：vwb contact-sheet <项目> --src <TEMPLATE/src 目录> 或 --video <视频文件> [--times 5,20,40]')
  }
  const project = resolveProject(positionals[0], roots)
  const times = typeof flags.times === 'string' && flags.times.trim() !== ''
    ? flags.times.split(',').map((item) => Number(item.trim())).filter((value) => Number.isFinite(value))
    : undefined

  const fromVideo = Boolean(flags.video)
  out(fromVideo ? '从视频抽关键帧…' : '抽关键帧（真渲染器出图）…')
  const result = fromVideo
    ? await buildContactSheetFromVideo(project, {
        video: String(flags.video),
        times,
        cols: flags.cols ? Number(flags.cols) : 3,
        ffmpeg: flags.ffmpeg,
        roots,
        onLog: (line) => {
          if (!json) out(`  ${line}`)
        },
      })
    : await buildContactSheet(project, {
        src: String(flags.src),
        times,
        cols: flags.cols ? Number(flags.cols) : 3,
        ffmpeg: flags.ffmpeg,
        roots,
        onLog: (line) => {
          if (!json) out(`  ${line}`)
        },
      })
  if (json) {
    out(JSON.stringify({ ok: true, ...result }, null, 2))
    return 0
  }
  out('')
  out(`✓ 关键帧自查 ${result.version}：${result.frames} 帧拼图（${result.mode ?? 'template'}）`)
  out(`  时间点：${result.times.join(', ')} s`)
  out(`  拼图：${result.sheet}`)
  return 0
}

function cmdAssets(positionals, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const report = assetsReport(project)
  if (json) {
    out(JSON.stringify({ ok: true, ...report }, null, 2))
    return report.ok ? 0 : 1
  }
  out(`素材 ${report.total} 个（视频 ${report.counts.video} · 图片 ${report.counts.image} · 音频 ${report.counts.audio}）`)
  out(`分镜要求 ${report.checks.length} 个素材，缺 ${report.missing.length} 个`)
  out('')
  for (const item of report.items) {
    out(`  ${item.kind.padEnd(6)}${item.id.padEnd(28)}${(item.bytes / 1024).toFixed(0).padStart(8)} KB  ${item.rel}`)
  }
  if (report.missing.length) {
    out('')
    out(`缺素材：${report.missing.join('、')}`)
  }
  return report.ok ? 0 : 1
}

function cmdTemplateInspect(positionals, { out, json }) {
  const src = positionals[0]
  if (!src) throw new Error('用法：vwb template-inspect <TEMPLATE/src 目录>')
  const info = inspectTemplate(src)
  if (json) {
    out(JSON.stringify({ ok: true, ...info }, null, 2))
    return 0
  }
  out(`TEMPLATE：${info.dir}`)
  out(`  期号：${info.episode || '—'} · 标题：${info.title || '—'}`)
  out(`  语言：${info.languages.join('、') || '未发现 tl-*.json'}`)
  out(`  pose 资源：${info.hasPosAssets ? `${info.poseGroups} 组` : '无（模板会画占位）'}`)
  out(`  字体：${info.fonts.join('、') || '无（回退系统字体）'}`)
  out(`  图标：${info.hasIcon ? '有' : '无'}`)
  return 0
}

async function cmdTemplateRender(positionals, flags, roots, { out, json }) {
  if (!flags.src) throw new Error('用法：vwb template-render <项目> --src <TEMPLATE/src 目录> [--lang zh] [--which range:0:60]')
  const project = resolveProject(positionals[0], roots)
  out('TEMPLATE 逐帧重渲：复制工作区 → 混音 → Chromium 出帧 → 编码…')
  const result = await renderFilmWithTemplate(project, {
    src: String(flags.src),
    lang: flags.lang ? String(flags.lang) : 'zh',
    which: flags.which ? String(flags.which) : 'all',
    reuseMix: Boolean(flags['reuse-mix']),
    force: Boolean(flags.force),
    allowPlaceholders: Boolean(flags['allow-placeholders']),
      autoContactSheet: Boolean(flags['contact-sheet']),
    roots,
    onLog: (line) => {
      if (!json) out(`  ${line}`)
    },
  })
  if (json) {
    out(JSON.stringify({ ok: true, final: result }, null, 2))
    return 0
  }
  out('')
  out('✓ 逐帧重渲完成')
  out(`  ${result.file}`)
  out(`  ${result.frames} 帧 · ${result.durationSeconds}s · 渲染耗时 ${(result.renderCostMs / 1000).toFixed(1)}s`)
  out(`  画面来源：${result.picture.source}（${result.mode === 'shots-engine' ? '逐镜引擎' : 'TEMPLATE index.html'}）`)
  if (result.placeholders?.length) out(`  占位框：${result.placeholders.length} 镜（${result.placeholders.join('、')}）`)
  return 0
}

async function cmdImportRun(positionals, flags, roots, { out, json }) {
  if (!flags.from) throw new Error('用法：vwb import-run <项目> --from <runDir> [--lang zh]')
  const project = resolveProject(positionals[0], roots)
  const result = await importRun(project, {
    from: String(flags.from),
    lang: flags.lang ? String(flags.lang) : 'zh',
    extra: { ffmpeg: flags.ffmpeg, ffprobe: flags.ffprobe, roots },
    onProgress: (line) => {
      if (!json) out(`  ${line}`)
    },
  })
  if (json) {
    out(JSON.stringify({ ok: true, imported: result }, null, 2))
    return 0
  }
  out('')
  out(`✓ 已导入 run 素材（${result.lang}）到 ${result.dir}`)
  out(`  源：${result.source}`)
  out(`  画面：${result.sourceMeta.width}×${result.sourceMeta.height} · ${result.sourceMeta.fps}fps · ${result.sourceMeta.durationSeconds}s · ${result.sourceMeta.frames} 帧`)
  out(`  复制：${result.copied.map((item) => item.rel).join('、')}`)
  out('  渲染时用：vwb render ' + project.slug + ' --picture run')
  return 0
}

function cmdRunInspect(positionals, { out, json }) {
  const dir = positionals[0]
  if (!dir) throw new Error('用法：vwb run-inspect <runDir>')
  const info = inspectRun(dir)
  if (json) {
    out(JSON.stringify({ ok: true, ...info }, null, 2))
    return 0
  }
  out(`run：${info.root}`)
  for (const entry of info.langs) {
    out('')
    out(`  [${entry.lang}]`)
    out(`    画面源 video-only：${entry.videoOnly ?? '无'}`)
    out(`    参考成片：${entry.final ?? '无'}`)
    out(`    帧序列：${entry.frames} 帧`)
    out(`    音轨：${entry.audio ?? '无'}`)
  }
  return 0
}

function cmdVersionsPrune(positionals, flags, roots, { out, json }) {
  const keep = flags.keep ? Number(flags.keep) : 3
  const confirm = Boolean(flags.yes)
  const project = resolveProject(positionals[1] ?? flags.project, roots)

  if (flags['prune-project']) {
    const plan = pruneProject(project, { keep, dryRun: !confirm })
    if (json) {
      out(JSON.stringify({ ok: true, ...plan }, null, 2))
      return 0
    }
    out(plan.dryRun ? '（预览，不会删任何东西）' : '✓ 已清理')
    for (const item of plan.stages) {
      out(`  ${item.stage.padEnd(14)}保留 ${item.kept.length} 个${item.removed.length ? ` · 删除 ${item.removed.join('、')}` : ''}`)
    }
    if (plan.dryRun && plan.removedTotal > 0) out(`\n要真的删除，加 --yes（共 ${plan.removedTotal} 个版本目录）`)
    return 0
  }

  const stageId = positionals[0]
  if (!stageId) throw new Error('用法：vwb versions-prune <阶段> [<项目>] [--keep 3] [--yes]')
  const plan = pruneVersions(project, stageId, { keep, dryRun: !confirm })
  if (json) {
    out(JSON.stringify({ ok: true, ...plan }, null, 2))
    return 0
  }
  out(`阶段 ${stageId}：保留 ${plan.kept.length} 个（current ${plan.current ?? '—'}）`)
  if (plan.removed.length === 0) {
    out(plan.dryRun ? '没有需要清理的版本。' : '已清理完毕。')
    return 0
  }
  out(`${plan.dryRun ? '将删除' : '已删除'}：${plan.removed.join('、')}`)
  if (plan.dryRun) out('\n要真的删除，加 --yes')
  return 0
}

function cmdFinal(positionals, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const final = readFinal(project)
  const mix = readMix(project)
  if (json) {
    out(JSON.stringify({ ok: true, final, mix }, null, 2))
    return final.exists ? 0 : 1
  }
  if (!final.exists) {
    out('还没有成片。先 `vwb render`。')
    if (mix.exists) out(`混音倒是有了：${mix.durationSeconds}s / ${mix.lufs} LUFS`)
    return 1
  }
  out(`成片：${final.file}`)
  out(`${final.width}×${final.height} · ${final.fps}fps · ${final.frames} 帧 · ${final.durationSeconds}s · ${(final.sizeBytes / 1024 / 1024).toFixed(1)} MB`)
  out(`画面：${final.mode}（${final.note}）`)
  out(`混音：${mix.exists ? `${mix.durationSeconds}s / ${mix.lufs} LUFS / TP ${mix.truePeak}` : '—'}`)
  return 0
}

async function cmdMix(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  out('混音中：tighten → 重建时间线 → 拼音频 → 响度归一…')
  const startedAt = Date.now()
  const result = await buildMix(project, {
    ffmpeg: flags.ffmpeg,
    roots,
    tighten: flags.tighten !== false,
    lufs: flags.lufs ? Number(flags.lufs) : undefined,
  })
  const cost = ((Date.now() - startedAt) / 1000).toFixed(1)
  if (json) {
    out(JSON.stringify({ ok: true, mix: result }, null, 2))
    return 0
  }
  out('')
  out(`✓ 混音完成（耗时 ${cost}s）`)
  out(`  时长 ${result.durationSeconds}s · 采样率 ${result.sampleRate} Hz · 单声道`)
  out(`  响度 ${result.lufs} LUFS / 真峰 ${result.truePeak} dBFS（目标 ${result.target.lufs} / ${result.target.truePeak}）`)
  out(`  tighten：${result.tightened ? `已做（省 ${result.tightenSavedSeconds}s）` : '未做'}`)
  out(`  文件：${result.file}`)
  return 0
}

async function cmdRender(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  /** 画面源：默认占位；`--picture run` 用导入的 run 真画面。 */
  let picture = { mode: 'placeholder' }
  if (flags.picture === 'template') {
    if (!flags.src) throw new Error('--picture template 需要 --src <TEMPLATE/src>')
    const startedAtT = Date.now()
    const resultT = await renderFilmWithTemplate(project, {
      src: String(flags.src),
      lang: flags.lang ? String(flags.lang) : 'zh',
      which: flags.which ? String(flags.which) : 'all',
      force: Boolean(flags.force),
      reuseMix: Boolean(flags['reuse-mix']),
      allowPlaceholders: Boolean(flags['allow-placeholders']),
      autoContactSheet: Boolean(flags['contact-sheet']),
      shotKey: typeof flags.shot === 'string' && flags.shot ? flags.shot : undefined,
      roots,
      onLog: (line) => { if (!json) out('  ' + line) },
    })
    const costT = ((Date.now() - startedAtT) / 1000).toFixed(1)
    // 合成时画面过期（开哥 23:12）：先重渲再接着质检，一次跑完，不再让人渲完再点一次
    if (flags['then-qc']) {
      if (!json) out('  画面已按当前时间线重渲，接着质检…')
      const reportT = await runQc(project, { ffmpeg: flags.ffmpeg, roots })
      if (json) { out(JSON.stringify({ ok: reportT.ok, final: resultT, report: reportT }, null, 2)); return reportT.ok ? 0 : 1 }
      out(`质检 ${reportT.ok ? '通过' : '不合格'}：${reportT.passed}/${reportT.total} 项`)
      for (const check of reportT.checks) {
        if (check.ok) continue
        out(`  ${check.level === 'warn' ? '!' : '✗'} ${check.label}：期望 ${check.expected} · 实际 ${check.actual}`)
      }
      if (!reportT.ok) {
        out(JSON.stringify({ step: 'qc', status: 'failed', percent: 100, error: '质检不合格', report: slimQcReport(reportT) }))
        return 1
      }
    }
    if (json) { out(JSON.stringify({ ok: true, final: resultT }, null, 2)); return 0 }
    out('')
    out('✓ 模板逐帧重渲完成（耗时 ' + costT + 's）')
    out('  ' + resultT.file)
    out('  ' + resultT.frames + ' 帧 · ' + resultT.durationSeconds + 's · 画面=' + resultT.mode)
    if (resultT.placeholders?.length) out('  占位框：' + resultT.placeholders.length + ' 镜（' + resultT.placeholders.join('、') + '）')
    return 0
  }
  if (flags.picture === 'run') {
    const imported = readImportedRun(project)
    if (!imported.exists) throw new Error('还没有导入 run 画面：先 `vwb import-run <项目> --from <runDir>`。')
    picture = { mode: 'video', file: join(project.dir, imported.video.rel) }
    if (!json) out(`画面源：导入的真画面 ${imported.video.rel}（${imported.sourceMeta?.durationSeconds}s / ${imported.sourceMeta?.frames} 帧）`)
  }
  const startedAt = Date.now()
  const result = await renderFilm(project, {
    ffmpeg: flags.ffmpeg,
    roots,
    tighten: flags.tighten !== false,
    force: Boolean(flags.force),
    picture,
    onProgress: (progress) => {
      if (!json) out(`  [${String(progress.percent).padStart(3)}%] ${progress.line ?? progress.stage}`)
    },
  })
  const cost = ((Date.now() - startedAt) / 1000).toFixed(1)
  if (json) {
    out(JSON.stringify({ ok: true, final: result }, null, 2))
    return 0
  }
  out('')
  out(`✓ 成片完成（耗时 ${cost}s）`)
  out(`  ${result.file}`)
  out(`  ${result.width}×${result.height} · ${result.fps}fps · ${result.frames} 帧 · ${result.durationSeconds}s`)
  out(`  画面模式：${result.mode}`)
  out(`  抽帧图：${result.contactSheet}`)
  return 0
}

async function cmdQc(positionals, flags, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const report = await runQc(project, { ffmpeg: flags.ffmpeg, roots })
  if (json) {
    out(JSON.stringify({ ok: report.ok, report }, null, 2))
    return report.ok ? 0 : 1
  }
  out(`质检 ${report.ok ? '通过' : '不合格'}：${report.passed}/${report.total} 项`)
  out('')
  for (const check of report.checks) {
    const mark = check.ok ? '✓' : check.level === 'warn' ? '!' : '✗'
    out(`  ${mark} ${check.label.padEnd(22)}期望 ${check.expected} · 实际 ${check.actual}`)
  }
  out('')
  out(`报告：${report.files.md}`)
  return report.ok ? 0 : 1
}

function cmdDiff(positionals, flags, roots, { out, json }) {
  if (!stageArg) throw new Error('用法：vwb diff <阶段> [<项目>] [--from v001] [--to v002]')
  const project = resolveProject(projectArg, roots)
  const ids =
    stageArg === 'copy' ? listVersionIds(project, 'copy') : listVersionIds(project, stageArg)
  if (stageArg !== 'copy') throw new Error('目前只支持 diff copy（文案）')
  if (ids.length < 2) throw new Error('只有一版文案，没有可对比的上一版。')
  const to = flags.to || ids[ids.length - 1]
  const from = flags.from || ids[ids.length - 2]
  const diff = diffCopyVersions(project, from, to)
  if (json) {
    out(JSON.stringify({ ok: true, ...diff }, null, 2))
    return 0
  }
  out(`对比 ${from} → ${to}：改 ${diff.summary.changed} · 增 ${diff.summary.added} · 删 ${diff.summary.removed} · 同 ${diff.summary.same}`)
  out('')
  for (const row of diff.rows) {
    if (row.change === 'same') continue
    const markChar = { changed: '~', added: '+', removed: '-' }[row.change] ?? '?'
    out(`${markChar} ${row.key}`)
    if (row.from !== null) out(`   - ${row.from}`)
    if (row.to !== null) out(`   + ${row.to}`)
  }
  return 0
}

async function cmdModel(positionals, flags, roots, { out, json }) {
  const action = positionals[0]
  if (!action) {
    throw new Error('用法：vwb model <write-copy|review-copy|storyboard|asset-spec> [<项目>] [--comment "…"]')
  }
  const project = resolveProject(positionals[1], roots)
  const status = getModelStatus()
  if (!status.available) {
    out(status.reason)
    return 3
  }
  const text = await buildModelText(project, action, flags)
  if (json) {
    out(JSON.stringify({ ok: true, action, model: status.model, text }, null, 2))
    return 0
  }
  out(`模型：${status.provider} / ${status.model}（草稿，不自动落盘）`)
  out('')
  out(text)
  return 0
}

/**
 * 组装并跑一次模型动作。CLI 下复用与插件同一套 prompts。
 * @param {import('./project.js').Project} project
 * @param {string} action
 * @param {Record<string, any>} flags
 */
async function buildModelText(project, action, flags) {
  const copy = readCopy(project)
  const briefly = (() => {
    try {
      const dir = currentVersionDir(project, 'brief')
      if (!dir) return {}
      const file = join(dir, 'brief.md')
      const text = existsSync(file) ? readFileSyncUtf8(file) : ''
      return parseBrief(text)
    } catch {
      return {}
    }
  })()
  const lineText = copy.lines.map((line, index) => `${index + 1}. ${line.text.replace(/[|^]/g, '')}`).join('\n')
  let prompt
  if (action === 'write-copy') {
    prompt = buildPrompt('write-copy', {
      N: listVersionIds(project, 'copy').length + 1,
      NN: (project.data.episode || 'EP.00').replace(/^EP\./, ''),
      题目: project.data.title,
      受众: briefly.audience || '（待补）',
      核心论点: briefly.thesis || '（待补）',
      钩子: briefly.hook || '（待补）',
      结构: briefly.structure || '钩子 → 怎么做 → 为什么 → 用在哪些 breaking 动作 → 要点/练法 → 收尾',
      '片尾 App': briefly.app || '（待补）',
      事实与出处: briefly.research || '无',
      '如果是改稿：上一版全文 + 开哥原话意见': lineText
        ? `上一版全文：\n${lineText}\n开哥意见：${flags.comment ?? '自行优化'}`
        : '',
    })
  } else if (action === 'review-copy') {
    prompt = buildPrompt('review-copy', {
      编号行稿件: lineText,
      列表: briefly.research || '无',
      '粘贴脚本输出': renderCopyReport(checkCopy(copy.lines)),
    })
  } else if (action === 'storyboard') {
    const sb = readStoryboard(project)
    prompt = buildPrompt('storyboard', {
      lines: lineText,
      'tl-zh.json 的 scenes 和 beats': '（暂无时间线）',
      'id — 内容 — 机位 — 帧数': sb.rows.map((row) => `${row.asset || '（缺）'} — ${row.scene}`).join('\n') || '（空）',
    })
  } else if (action === 'asset-spec') {
    const sb = readStoryboard(project)
    prompt = buildPrompt('asset-spec', {
      NN: (project.data.episode || 'EP.00').replace(/^EP\./, ''),
      slug: project.slug,
      SHA: '（待填）',
      版本: '（待填）',
      '分镜表里每个需新做的素材：用途、对应口播句': sb.rows.map((row) => `${row.scene}：${row.copy}`).join('\n'),
      '素材库 id 列表': sb.rows.map((row) => row.asset).filter(Boolean).join('、') || '无',
      N: listVersionIds(project, 'asset-spec').length + 1,
    })
  } else {
    throw new Error(`未知的模型动作：${action}`)
  }
  const result = await complete({ messages: [{ role: 'user', content: prompt }], maxTokens: 3000 })
  return result.text
}

async function cmdRun(positionals, roots, { out, err, json }) {
  const target = positionals[0]
  if (!target) {
    throw new Error(
      `用法：vwb run <目标> [<项目>]\nW1 可用目标：${Object.keys(IMPLEMENTATIONS).join('、')}；阶段 id：${STAGES.map((s) => s.id).join('、')}`,
    )
  }
  const project = resolveProject(positionals[1], roots)
  const result = await runTarget(project, target)
  if (json) {
    out(JSON.stringify({ ok: true, target, result }, null, 2))
    return result.ok === false ? 1 : 0
  }
  if (result.report) out(result.report)
  if (result.files) {
    out('')
    out(`报告：${result.files.md}`)
    out(`机器可读：${result.files.json}`)
  }
  if (result.ok === false) {
    err('')
    err('✗ 自检未通过，阶段状态置为「失败」。改完再跑一次本命令。')
    return 1
  }
  out('')
  out(`✓ 通过。阶段「${checkById(target)?.stage ?? target}」→ ${STATE_LABEL[project.stage(checkById(target)?.stage ?? target).state]}`)
  return 0
}

async function cmdImport(positionals, roots, { out, json }) {
  const [stageId, source, projectArg] = positionals
  if (!stageId || !source) throw new Error('用法：vwb import <阶段> <文件或目录> [<项目>]')
  const project = resolveProject(projectArg, roots)
  if (!project.hasStage(stageId)) throw new Error(`没有阶段：${stageId}`)
  const sourcePath = resolve(source)
  if (!existsSync(sourcePath)) throw new Error(`源路径不存在：${sourcePath}`)
  const info = statSync(sourcePath)

  const version = await createVersion(
    project,
    stageId,
    async (dir) => {
      const { cpSync } = await import('node:fs')
      if (info.isDirectory()) {
        cpSync(sourcePath, dir, { recursive: true })
      } else {
        cpSync(sourcePath, join(dir, sourcePath.split(/[\\/]/).pop() ?? 'file'))
      }
    },
    { note: `imported ${sourcePath}` },
  )
  project.save()
  if (json) {
    out(JSON.stringify({ ok: true, stage: stageId, version: version.id, dir: version.dir }, null, 2))
    return 0
  }
  out(`✓ 已导入 ${stageId}/${version.id} ← ${sourcePath}`)
  return 0
}

function cmdVersions(positionals, roots, { out, json }) {
  const [stageId, projectArg] = positionals
  if (!stageId) throw new Error('用法：vwb versions <阶段> [<项目>]')
  const project = resolveProject(projectArg, roots)
  const ids = listVersionIds(project, stageId)
  const current = project.data.stages[stageId]?.version ?? null
  if (json) {
    out(JSON.stringify({ ok: true, stage: stageId, current, versions: ids }, null, 2))
    return 0
  }
  out(`阶段 ${stageId} 共 ${ids.length} 个版本：`)
  for (const id of ids) out(`  ${id === current ? '*' : ' '} ${id}`)
  return 0
}

function cmdSetCurrent(positionals, roots, { out, json }) {
  const [stageId, versionId, projectArg] = positionals
  if (!stageId || !versionId) throw new Error('用法：vwb set-current <阶段> <版本> [<项目>]')
  const project = resolveProject(projectArg, roots)
  setCurrent(project, stageId, versionId)
  if (json) {
    out(JSON.stringify({ ok: true, stage: stageId, current: versionId }, null, 2))
    return 0
  }
  out(`✓ ${stageId} 当前版本 → ${versionId}`)
  return 0
}

async function cmdStation(positionals, flags, roots, { out, json }) {
  const sub = positionals[0] ?? 'list'
  const resolveOne = (positional) => resolveProject(positional, roots)

  switch (sub) {
    case 'list': {
      const project = resolveOne(positionals[1] ?? flags.project)
      const views = listStationViews(project)
      const summary = stationSummary(project)
      if (json) {
        out(JSON.stringify({ ok: true, project: project.slug, summary, stations: views.map(viewJson) }, null, 2))
        return 0
      }
      out(`项目 ${project.slug} · ${views.length} 站`)
      for (const view of views) {
        const record = view.record
        const kind = view.station.kind === 'auto' ? '⚙️' : view.station.kind === 'model' ? '🤖' : view.station.kind === 'auto+model' ? '⚙️🤖' : '  '
        const gate = view.station.confirm ? '🛑' : '  '
        out(
          `${view.station.id.padEnd(15)} ${kind}${gate} ${pad(STATION_STATUS_LABEL[record.status] ?? record.status, 12)}${pad(record.version ?? '-', 8)}${view.station.name ?? ''}`,
        )
      }
      out(`\n汇总：${Object.entries(summary.counts).map(([key, value]) => `${STATION_STATUS_LABEL[key] ?? key} ${value}`).join(' · ')}`)
      return 0
    }
    case 'show': {
      const project = resolveOne(positionals[1] ?? flags.project)
      const ref = positionals[2] ?? flags.station
      if (!ref) throw new Error('要指定工位（如 S02-script / S02 / 02）')
      const view = stationView(project, ref)
      if (json) {
        out(JSON.stringify({ ok: true, project: project.slug, ...viewJson(view) }, null, 2))
        return 0
      }
      printStation(view, out)
      return 0
    }
    case 'claim': {
      const project = resolveOne(positionals[1] ?? flags.project)
      const result = await claimStation(project, positionals[2] ?? flags.station, {
        by: flags.by,
        buildTask: (ctx) => buildTaskPackage(ctx),
      })
      if (json) {
        out(JSON.stringify({ ok: true, project: project.slug, station: result.station.id, taskFile: result.taskFile }, null, 2))
        return 0
      }
      out(`✓ 已领工位 ${result.station.id}（${result.station.name}）`)
      out(`  任务包：${result.taskFile}`)
      out('  把任务包整份交给接单模型；它只写自己的输出文件。')
      return 0
    }
    case 'submit': {
      const project = resolveOne(positionals[1] ?? flags.project)
      const result = await submitStation(project, positionals[2] ?? flags.station, {
        note: flags.note,
        handoff: { notes: flags.note ?? '', questions: [] },
        check: async (ctx) => runStationChecks(ctx),
      })
      if (json) {
        out(JSON.stringify({ ok: result.status !== 'rejected', project: project.slug, ...result }, null, 2))
        return result.status === 'rejected' ? 1 : 0
      }
      out(`✓ 交件 ${result.station.id} ${result.version}：${STATION_STATUS_LABEL[result.status] ?? result.status}`)
      if (result.files.length) out(`  产物：${result.files.join('、')}`)
      printChecks(result.checks, out)
      if (result.status === 'rejected' && result.reason) out(`✗ ${result.reason}`)
      return result.status === 'rejected' ? 1 : 0
    }
    case 'check': {
      const project = resolveOne(positionals[1] ?? flags.project)
      const result = await checkStation(project, positionals[2] ?? flags.station, {
        check: async (ctx) => runStationChecks(ctx),
      })
      if (json) {
        out(JSON.stringify({ ok: result.ok !== false, project: project.slug, ...result }, null, 2))
        return result.ok === false ? 1 : 0
      }
      out(`检查 ${result.version}：${STATION_STATUS_LABEL[result.status] ?? result.status}`)
      printChecks(result.results, out)
      return result.ok === false ? 1 : 0
    }
    case 'reject': {
      const project = resolveOne(positionals[1] ?? flags.project)
      const result = rejectStation(project, positionals[2] ?? flags.station, flags.note)
      out(`✗ 已退回 ${result.station.id}：${flags.note}`)
      return 0
    }
    case 'approve': {
      const project = resolveOne(positionals[1] ?? flags.project)
      const result = approveStation(project, positionals[2] ?? flags.station, flags.note)
      out(`✓ 已通过 ${result.station.id}（${result.station.name}）`)
      return 0
    }
    default:
      throw new Error(`station 子命令未知：${sub}（list/show/claim/submit/check/reject/approve）`)
  }
}

const STATION_STATUS_LABEL = {
  open: '待接',
  active: '进行中',
  checking: '待检',
  awaiting_confirm: '待开哥确认',
  passed: '通过',
  rejected: '退回',
  expired: '过期',
}

function viewJson(view) {
  return {
    id: view.station.id,
    name: view.station.name,
    kind: view.station.kind,
    confirm: view.station.confirm,
    status: view.record.status,
    statusLabel: STATION_STATUS_LABEL[view.record.status] ?? view.record.status,
    version: view.record.version,
    claimedBy: view.record.claimedBy,
    reason: view.record.reason,
    deps: view.deps,
    ready: view.ready,
    checks: view.record.checks ?? [],
    taskFile: view.taskFile,
    outputs: view.station.outputs,
    inputs: view.station.inputs,
  }
}

function printStation(view, out) {
  const record = view.record
  const kindLabel = view.station.kind === 'auto' ? '⚙️ 自动' : view.station.kind === 'model' ? '🤖 模型' : view.station.kind === 'auto+model' ? '⚙️🤖 自动+模型' : String(view.station.kind)
  out(`${view.station.id} · ${view.station.name ?? ''}`)
  out(`  类型：${kindLabel}${view.station.confirm ? '　确认点 🛑' : ''}`)
  out(`  状态：${STATION_STATUS_LABEL[record.status] ?? record.status}${record.version ? `（${record.version}）` : ''}${record.claimedBy ? `　接单人：${record.claimedBy}` : ''}`)
  if (record.reason) out(`  原因：${record.reason}`)
  out(`  前置：${view.deps.map((dep) => `${dep.id}（${STATION_STATUS_LABEL[dep.status] ?? dep.status}）`).join('、') || '无'}`)
  out(`  输入：${view.station.inputs.join('、') || '无'}`)
  out(`  输出：${view.station.outputs.join('、') || '无'}`)
  out(`  任务包：${view.taskFile}`)
  if (view.record.checks?.length) printChecks(view.record.checks, out)
}

function printChecks(checks, out) {
  if (!Array.isArray(checks) || checks.length === 0) return
  out('  检查：')
  for (const check of checks) {
    out(`    ${check.ok ? '✓' : '✗'} ${check.id ?? ''}${check.msg ? `：${check.msg}` : ''}${!check.ok && check.fix ? `　→ ${check.fix}` : ''}`)
  }
}

async function runStationChecks(ctx) {
  // 检查器实现集中在 core/src/stations/checks（第 2 步）：按工位 id 分发
  try {
    return await runChecksFor(ctx.station.id, ctx)
  } catch (error) {
    return { ok: false, results: [], message: `检查器运行失败：${error?.message ?? error}` }
  }
}

async function cmdQueue(positionals, flags, roots, { out, err, json }) {
  const sub = positionals[0] ?? 'list'
  const queue = new Queue({ dir: join(roots.projectsRoot, '.queue'), roots })

  switch (sub) {
    case 'list': {
      const jobs = queue.list()
      if (json) {
        out(JSON.stringify({ ok: true, summary: queue.summary(), jobs }, null, 2))
        return 0
      }
      if (jobs.length === 0) {
        out('队列为空。')
        return 0
      }
      out(`${pad('id', 12)}${pad('状态', 14)}${pad('阶段', 12)}${pad('进度', 8)}文案`)
      for (const job of jobs) {
        out(
          `${pad(job.id, 12)}${pad(job.status, 14)}${pad(job.stage ?? job.kind, 12)}${pad(
            job.progress?.percent !== null && job.progress?.percent !== undefined ? `${job.progress.percent}%` : '-',
            8,
          )}${job.label}`,
        )
      }
      const summary = queue.summary()
      out('')
      out(`合计 ${summary.total}：${Object.entries(summary.counts).map(([k, v]) => `${k} ${v}`).join(' · ')}`)
      return 0
    }
    case 'show': {
      const job = queue.get(positionals[1])
      if (!job) throw new Error(`任务不存在：${positionals[1]}`)
      out(JSON.stringify(job, null, 2))
      return 0
    }
    case 'add': {
      const command = flags.rest ?? []
      if (command.length === 0) throw new Error('用法：vwb queue add --label 文案 -- <可执行文件> [参数…]')
      const job = queue.enqueue({
        label: flags.label ?? command[0],
        kind: 'command',
        stage: flags.stage ?? null,
        command: { file: command[0], args: command.slice(1), cwd: process.cwd() },
        timeoutMs: flags.timeout ? Number(flags.timeout) : DEFAULT_TIMEOUTS.command,
      })
      if (json) out(JSON.stringify({ ok: true, job }, null, 2))
      else out(`✓ 已入队 ${job.id}（${job.label}）`)
      return 0
    }
    case 'run': {
      const { recovered, resumed } = queue.recover()
      if (recovered.length) {
        err(`恢复：${recovered.length} 个任务心跳丢失 → interrupted${resumed.length ? `（${resumed.length} 个已自动续跑）` : ''}`)
      }
      const max = flags.max ? Number(flags.max) : Number.POSITIVE_INFINITY
      const done = await queue.drain({
        max,
        onJob: (job) => {
          if (json) return
          const mark = job.status === JOB_STATUS.COMPLETED ? '✓' : '✗'
          out(`${mark} ${job.id} ${job.label} → ${job.status}${job.error ? `（${job.error}）` : ''}`)
        },
      })
      if (json) {
        out(JSON.stringify({ ok: true, recovered, done: done.map((job) => ({ id: job.id, status: job.status })) }, null, 2))
      } else if (done.length === 0) {
        out('没有可跑的任务（或另一个 runner 正在跑）。')
      }
      return done.some((job) => job?.status === JOB_STATUS.FAILED) ? 1 : 0
    }
    case 'cancel': {
      const result = queue.cancel(positionals[1])
      if (json) out(JSON.stringify({ ok: true, ...result }, null, 2))
      else out(`✓ ${positionals[1]} → ${result.status}${result.note ? `（${result.note}）` : ''}`)
      return 0
    }
    case 'resume': {
      const job = queue.resume(positionals[1])
      if (json) out(JSON.stringify({ ok: true, job }, null, 2))
      else out(`✓ ${job.id} 已重新入队（第 ${job.attempts + 1} 次尝试）`)
      return 0
    }
    case 'recover': {
      const { recovered, resumed } = queue.recover()
      if (json) out(JSON.stringify({ ok: true, recovered, resumed }, null, 2))
      else {
        out(recovered.length ? `✓ 标记 ${recovered.length} 个中断任务：${recovered.join('、')}` : '没有需要恢复的任务。')
        if (resumed.length) out(`  其中 ${resumed.length} 个已自动续跑：${resumed.join('、')}`)
      }
      return 0
    }
    default:
      throw new Error(`queue 未知子命令：${sub}`)
  }
}

function cmdDoctor(roots, { out, json }) {
  ensureRoots(roots)
  const checks = []
  const add = (name, ok, detail, fix) => checks.push({ name, ok, detail, fix })

  add('node', true, process.version, '')

  const python = probeVersion('python', ['--version'])
  add('python', Boolean(python), python ?? '未找到', '安装 Python 3.11+ 并加入 PATH')

  const edge = probeVersion('python', ['-m', 'edge_tts', '--version'])
  add('edge-tts', Boolean(edge), edge ?? 'python -m edge_tts 不可用', 'pip install edge-tts')

  const ffmpeg = probeVersion('ffmpeg', ['-version'])
  add('ffmpeg', Boolean(ffmpeg), shortVersion(ffmpeg), '把 ffmpeg 加进 PATH')

  const ffprobe = probeVersion('ffprobe', ['-version'])
  add('ffprobe', Boolean(ffprobe), shortVersion(ffprobe), '把 ffprobe 加进 PATH')

  const git = probeVersion('git', ['--version'])
  add('git', Boolean(git), git ?? '未找到', '安装 git')

  const browsers = roots.cacheDirs.PLAYWRIGHT_BROWSERS_PATH
  const chromiumDirs = existsSync(browsers)
    ? readdirSync(browsers).filter((name) => /^chromium-\d+$/.test(name))
    : []
  add(
    'chromium',
    chromiumDirs.length > 0,
    chromiumDirs.length ? `${browsers}（${chromiumDirs.join(', ')}）` : `缺少 ${browsers}`,
    'python -m playwright install chromium（会落到 E 盘）',
  )

  const template = defaultTemplateDir()
  add('TEMPLATE', existsSync(join(template, 'src')), template, '从仓库根同步 TEMPLATE/')

  const cacheOnE = isOnE(roots.cacheDirs.TEMP)
  add('缓存重定向', cacheOnE, `TEMP → ${roots.cacheDirs.TEMP}`, '把 --cache / 项目根指到 E 盘')

  const free = diskFree(roots.projectsRoot)
  add(
    '项目盘余量',
    free < 0 || free > 20 * 1024 ** 3,
    free < 0 ? '无法读取' : `${(free / 1024 ** 3).toFixed(1)} GB 可用（${roots.projectsRoot}）`,
    '清理磁盘或改 --root 到更大的盘',
  )

  const ok = checks.every((check) => check.ok)
  if (json) {
    out(JSON.stringify({ ok, roots, checks }, null, 2))
    return ok ? 0 : 1
  }
  out('vwb doctor · 本机自检')
  out('')
  for (const check of checks) {
    out(`${check.ok ? '✓' : '✗'} ${pad(check.name, 12)}${check.detail}`)
    if (!check.ok && check.fix) out(`  ↳ ${check.fix}`)
  }
  out('')
  out(ok ? '全部通过，可以开工。' : '存在未通过项，见上方 ↳ 修复建议。')
  return ok ? 0 : 1
}

function cmdExport(positionals, roots, { out, json }) {
  const project = resolveProject(positionals[0], roots)
  const target = join(project.dir, 'out', 'exports', `${project.slug}-${stampShanghai()}`)
  mkdirSync(target, { recursive: true })
  let files = 0
  let bytes = 0
  const stack = [project.dir]
  while (stack.length) {
    const current = stack.pop()
    for (const name of readdirSync(current)) {
      const full = join(current, name)
      if (full.startsWith(join(project.dir, 'out', 'exports'))) continue
      const info = statSync(full)
      if (info.isDirectory()) {
        stack.push(full)
      } else {
        const rel = full.slice(project.dir.length + 1)
        const dest = join(target, rel)
        mkdirSync(join(dest, '..'), { recursive: true })
        copyFileSync(full, dest)
        files += 1
        bytes += info.size
      }
    }
  }
  const manifest = {
    ok: true,
    exportedAt: nowIso(),
    project: project.slug,
    episode: project.data.episode,
    title: project.data.title,
    files,
    bytes,
    stages: Object.fromEntries(
      STAGES.map((stage) => [
        stage.id,
        { state: project.stage(stage.id).state, version: project.stage(stage.id).version },
      ]),
    ),
  }
  writeJson(join(target, 'EXPORT-MANIFEST.json'), manifest)
  if (json) {
    out(JSON.stringify({ ...manifest, dir: target }, null, 2))
    return 0
  }
  out(`✓ 已导出到 ${target}`)
  out(`  ${files} 个文件，${(bytes / 1024 / 1024).toFixed(1)} MB`)
  return 0
}

// ── 工具函数 ──────────────────────────────────────────────────────────────

function resolveProject(positional, roots) {
  if (positional) {
    if (existsSync(join(resolve(positional), 'project.json'))) return Project.load(positional)
    return Project.load(positional, roots.projectsRoot)
  }
  const projects = Project.list(roots.projectsRoot)
  if (projects.length === 0) throw new Error('没有项目。先 `vwb new <slug> --from-template`。')
  if (projects.length === 1) return projects[0]
  throw new Error(`有 ${projects.length} 个项目，请指定其一：${projects.map((item) => item.slug).join('、')}`)
}

function brief(project) {
  const summary = project.summary()
  return {
    slug: project.slug,
    title: project.data.title,
    episode: project.data.episode,
    dir: project.dir,
    createdAt: project.data.createdAt,
    updatedAt: project.data.updatedAt,
    progress: `${summary.done}/${summary.total}`,
    counts: summary.counts,
  }
}

function stateBar(project) {
  const chars = { todo: '·', running: '~', needs_review: '!', done: '✓', failed: 'x' }
  return STAGES.map((stage) => chars[project.stage(stage.id).state] ?? '?').join('')
}

function icon(state) {
  return { todo: '[ ]', running: '[~]', needs_review: '[!]', done: '[✓]', failed: '[x]' }[state] ?? '[?]'
}

/** 汉字按 2 字符宽计算，emoji 也按 2 算，保证表格在中文下不错位。 */
function width(text) {
  let total = 0
  for (const char of String(text)) {
    const code = char.codePointAt(0) ?? 0
    const wide = (code > 0x2e80 && code < 0xfe4f) || code > 0x1f000
    total += wide ? 2 : 1
  }
  return total
}

function pad(text, target) {
  const value = String(text)
  const fill = Math.max(0, target - width(value))
  return value + ' '.repeat(fill)
}

function truncate(text, max) {
  const value = String(text ?? '')
  return width(value) <= max ? value : `${value.slice(0, Math.max(0, max - 1))}…`
}

function shortVersion(line) {
  if (!line) return '未找到'
  return line.length > 70 ? `${line.slice(0, 70)}…` : line
}

function isOnE(path) {
  return /^[Ee]:[\\/]/.test(String(path ?? ''))
}

function diskFree(dir) {
  try {
    const fs = statfsSync(dir)
    return Number(fs.bavail) * Number(fs.bsize)
  } catch {
    return -1
  }
}

/**
 * 解析参数。支持 `--` 之后的原样透传（queue add 用）。
 * @param {string[]} argv
 */
export function parseArgs(argv) {
  /** @type {Record<string, any>} */
  const flags = {}
  const positionals = []
  let index = 0
  while (index < argv.length) {
    const token = argv[index]
    if (token === '--') {
      flags.rest = argv.slice(index + 1)
      break
    }
    if (token.startsWith('--')) {
      const [rawKey, inlineValue] = token.slice(2).split('=')
      const key = rawKey
      if (inlineValue !== undefined) {
        flags[key] = inlineValue
      } else {
        const next = argv[index + 1]
        if (next === undefined || next.startsWith('--')) {
          flags[key] = true
        } else {
          flags[key] = next
          index += 1
        }
      }
    } else if (token === '-h') {
      flags.help = true
    } else if (token === '-v') {
      flags.version = true
    } else {
      positionals.push(token)
    }
    index += 1
  }
  return { command: positionals.shift(), positionals, flags }
}

// 保证 `flag.rest` 存在类型

/** 读 UTF-8 文本（CLI 里读用户给的 --file）。 */
function readFileSyncUtf8(file) {
  return readFileSync(resolve(String(file)), 'utf8')
}

/** 合成成片：一个重任务内按 plan 顺序跑 混音 → 渲染 → QC（跳过的步不跑，失败即停）。 */
/** 失败行只带未通过的检查项，保证整行落在 job stdoutTail（4000 字）里、前端能解析出问题卡。 */
function slimQcReport(report) {
  if (!report || typeof report !== 'object') return null
  const failed = (Array.isArray(report.checks) ? report.checks : []).filter((check) => check && check.ok === false)
  return {
    ok: false,
    message: report.message ?? null,
    passed: report.passed ?? null,
    total: report.total ?? null,
    checks: failed.slice(0, 12).map(({ id, label, ok, expected, actual, level }) => ({ id, label, ok, expected, actual, level })),
  }
}

async function cmdProduce(positionals, flags, roots, { out, json }) {
  const { planProduce, produceFilm, limitPlan } = await import('./produce.js')
  const project = resolveProject(positionals[0], roots)
  // --steps mix,render：一键出片的「画面」步只混音+渲染，QC 留给「合成」步
  const plan = limitPlan(planProduce(project, { force: Boolean(flags.force) }), typeof flags.steps === 'string' ? flags.steps : null)
  out(JSON.stringify({ step: 'plan', status: 'planned', percent: 0, plan }))
  const total = Math.max(1, plan.length)
  try {
    const result = await produceFilm(project, {
      plan,
      force: Boolean(flags.force),
      allowPlaceholders: Boolean(flags['allow-placeholders']),
      autoContactSheet: Boolean(flags['contact-sheet']),
      // 画面步的小步（关键帧拼图 → 整片渲染）以纯文本行出给队列，进度条显示最后一行
      onLog: (line) => out(String(line)),
      onStep: (event) => {
        // 进度 = 已结束步数 / 总步数（跳过也算结束）；running 显示开始前的值；结束前封顶 99，done 行才 100
        const at = Math.max(0, plan.findIndex((step) => step.key === event.key))
        const finished = event.status === 'running' ? at : at + 1
        const percent = Math.min(99, Math.max(0, Math.round((finished / total) * 100)))
        out(JSON.stringify({ step: event.key, status: event.status, percent }))
      },
    })
    out(JSON.stringify({ step: 'done', status: 'completed', percent: 100 }))
    out(JSON.stringify({ ok: true, result }, null, 0))
    return 0
  } catch (error) {
    out(JSON.stringify({ step: error.step ?? 'produce', status: 'failed', percent: 100, error: error.message, report: slimQcReport(error.report) }))
    return 1
  }
}
