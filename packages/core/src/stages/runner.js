/**
 * 阶段与检查的执行入口。
 *
 * W1 只实现 copy-check（阶段 2 的自动检查）。其余阶段在这里显式登记为
 * NOT_IMPLEMENTED，并带上它属于哪个 W——比"静默什么都不做"诚实，也让 UI 能显示
 * "该阶段将在 W4 提供"。
 */
import { join } from 'node:path'
import { writeJson, writeText } from '../atomic.js'
import { formatShanghaiFull, stampShanghai } from '../time.js'
import { checkById, stageById } from './index.js'
import {
  checkCopy,
  findCopyInputs,
  loadCopyFile,
  renderCopyReport,
  renderCopyReportMarkdown,
} from './copy-check.js'
import { currentVersionDir } from '../versions.js'

/** 阶段实现登记表：id → { since: 'W1'|'W2'…, run(ctx) }。 */
export const IMPLEMENTATIONS = Object.freeze({
  'copy-check': { since: 'W1', run: runCopyCheck },
})

/**
 * 未知阶段/检查时抛出的错误，带所属周次，方便 UI 与 CLI 统一显示。
 */
export class NotImplementedError extends Error {
  /**
   * @param {string} target
   * @param {string} since
   */
  constructor(target, since) {
    super(`${target} 尚未实现（计划 ${since} 交付）`)
    this.name = 'NotImplementedError'
    this.code = 'NOT_IMPLEMENTED'
    this.target = target
    this.since = since
  }
}

/**
 * 跑一个目标：既可以是阶段 id，也可以是检查 id。
 * @param {import('./project.js').Project} project
 * @param {string} target
 * @param {{stage?: string, options?: Record<string, unknown>}} [ctx]
 */
export async function runTarget(project, target, ctx = {}) {
  const check = checkById(target)
  if (check) return runCheck(project, check.id, ctx)
  const stage = stageById(target)
  if (stage) {
    const impl = IMPLEMENTATIONS[target]
    if (!impl) throw new NotImplementedError(target, plannedWeek(target))
    return impl.run({ project, stage, ...ctx })
  }
  throw new Error(
    `没有这个目标：${target}。可用：${[...Object.keys(IMPLEMENTATIONS)].join('、')}（检查）或阶段 id`,
  )
}

/**
 * 跑一个自动检查。
 * @param {import('./project.js').Project} project
 * @param {string} checkId
 * @param {{options?: Record<string, unknown>, note?: string}} [ctx]
 */
export async function runCheck(project, checkId, ctx = {}) {
  const check = checkById(checkId)
  if (!check) throw new Error(`没有这个检查：${checkId}`)
  const impl = IMPLEMENTATIONS[checkId]
  if (!impl) throw new NotImplementedError(checkId, plannedWeek(check.stage))
  return impl.run({ project, check, ...ctx })
}

/**
 * 文案自检。
 *
 * 输入：stage copy 的当前版本目录里的 lines/*.json 或 script-*.md。
 * 产出：stages/copy/checks/<stamp>/report.json + report.md（**不进 versions**，
 *       因为检查不改内容；它只改阶段状态）。
 * 状态：PASS → needs_review（若还没 done）；FAIL → failed。
 *
 * @param {{project: import('./project.js').Project, options?: Record<string, unknown>, note?: string}} ctx
 */
export async function runCopyCheck(ctx) {
  const { project, options = {} } = ctx
  const inputDir = currentVersionDir(project, 'copy')
  if (!inputDir) {
    throw new Error(
      '还没有文案版本。先 `vwb import copy <file>`，或 `vwb new --from-template` 从模板起一期。',
    )
  }
  const inputs = findCopyInputs(inputDir)
  if (inputs.length === 0) {
    throw new Error(`当前文案版本里没找到 lines/*.json 或 script-*.md：${inputDir}`)
  }

  const input = inputs[0]
  const lines = loadCopyFile(input)
  const result = checkCopy(lines, options)

  const runStamp = stampShanghai()
  const outDir = join(project.dir, 'stages', 'copy', 'checks', runStamp)
  const reportJson = join(outDir, 'report.json')
  const reportMd = join(outDir, 'report.md')
  writeJson(reportJson, {
    target: 'copy-check',
    ok: result.ok,
    createdAt: formatShanghaiFull(),
    input,
    version: project.stage('copy').version,
    options: result.options,
    totals: result.totals,
    rows: result.rows,
  })
  writeText(reportMd, renderCopyReportMarkdown(result, { project: project.slug, input }))

  const previous = project.stage('copy').state
  if (result.ok) {
    if (previous !== 'done') project.setStage('copy', { state: 'needs_review', lastError: null })
  } else {
    project.setStage('copy', { state: 'failed', lastError: '文案自检未通过' })
  }
  project.setStage('copy', { lastRunId: runStamp })
  project.save()

  return {
    target: 'copy-check',
    ok: result.ok,
    input,
    report: renderCopyReport(result),
    files: { json: reportJson, md: reportMd },
    totals: result.totals,
    state: project.stage('copy').state,
  }
}

/** 阶段计划交付周次（用于 NOT_IMPLEMENTED 文案）。 */
function plannedWeek(stageId) {
  const plan = {
    brief: 'W3',
    copy: 'W3',
    storyboard: 'W3',
    'asset-spec': 'W3',
    scaffold: 'W4',
    voice: 'W4',
    timeline: 'W4',
    compose: 'W5',
    'contact-sheet': 'W5',
    render: 'W5',
    mux: 'W5',
    qc: 'W5',
    en: 'W6',
    archive: 'W6',
  }
  return plan[stageId] ?? '后续'
}
