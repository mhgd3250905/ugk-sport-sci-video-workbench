/**
 * P4-B 合成脚本：一个重任务内按 plan 顺序跑 混音 → 渲染 → QC。
 * 跳过的步骤不执行；任一步失败立即停止（后续步不跑），带原始英文错误。
 */
import { buildMix, readMix } from './mix.js'
import { renderFilm } from './render.js'
import { runQc } from './qc.js'
import { readTimeline } from './timeline.js'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const DEFAULT_STEP_ACTIONS = {
  mix: (project, options) => buildMix(project, options),
  render: (project, options) => renderFilm(project, options),
  qc: (project, options) => runQc(project, options),
}

/** 计划：混音按 timelineVersion 复用；渲染按混音+画面版本复用；QC 必跑。 */
export function planProduce(project, { force = false } = {}) {
  const timeline = readTimeline(project) ?? {}
  const mix = readMix(project) ?? {}
  const renderMeta = (() => {
    try {
      return JSON.parse(
        // 延迟 import 避免循环
        require('node:fs').readFileSync(require('node:path').join(project.dir, 'out', 'final.meta.json'), 'utf8'),
      )
    } catch {
      return null
    }
  })()
  const timelineVersion = String(timeline.timelineVersion ?? timeline.version ?? '')
  const mixTimelineVersion = String(mix.timelineVersion ?? '')
  const mixVersion = String(mix.version ?? '')
  const renderMixVersion = String(renderMeta?.mix?.version ?? '')
  const pictureVersion = String(renderMeta?.picture?.version ?? renderMeta?.picture?.source ?? '')
  const mixSame = !force && mixTimelineVersion !== '' && mixTimelineVersion === timelineVersion
  const renderSame = !force && renderMixVersion !== '' && renderMixVersion === mixVersion && pictureVersion !== ''
  return [
    {
      key: 'mix',
      label: '混音',
      action: mixSame ? 'skip' : 'run',
      reason: mixSame ? `复用：timelineVersion ${timelineVersion} 未变` : `timelineVersion ${timelineVersion || '（无）'} 有变，重跑`,
    },
    {
      key: 'render',
      label: '渲染',
      action: renderSame ? 'skip' : 'run',
      reason: renderSame ? `复用：混音 ${mixVersion} 与画面版本未变` : '混音或画面版本有变，重跑',
    },
    { key: 'qc', label: 'QC', action: 'run', reason: 'QC 每次必跑（判据不复用）' },
  ]
}

/**
 * 执行合成计划；actions 可注入用于测试。
 * @param {{dir?: string}} project
 * @param {{plan?: any[], force?: boolean, actions?: Record<string, Function>, onStep?: Function}} options
 */
export async function produceFilm(project, options = {}) {
  const plan = Array.isArray(options.plan) ? options.plan : planProduce(project, { force: options.force })
  const actions = { ...DEFAULT_STEP_ACTIONS, ...(options.actions ?? {}) }
  const done = []
  for (const step of plan) {
    if (step.action === 'skip') {
      done.push({ key: step.key, skipped: true })
      options.onStep?.({ key: step.key, status: 'skipped', reason: step.reason })
      continue
    }
    options.onStep?.({ key: step.key, status: 'running' })
    try {
      const result = await actions[step.key]?.(project, options)
      done.push({ key: step.key, ok: true, result })
      options.onStep?.({ key: step.key, status: 'done' })
      if (step.key === 'qc' && result && result.ok === false) {
        throw new Error(result.message ?? 'QC 未通过')
      }
    } catch (error) {
      const raw = error instanceof Error ? error.message : String(error)
      done.push({ key: step.key, ok: false, error: raw })
      options.onStep?.({ key: step.key, status: 'failed', error: raw })
      const failure = new Error(`合成失败（${step.label}）：${raw}`)
      failure.step = step.key
      failure.report = error?.report
      throw failure
    }
  }
  return { plan, steps: done, ok: true }
}

export const PRODUCE_STEP_KEYS = ['mix', 'render', 'qc']
