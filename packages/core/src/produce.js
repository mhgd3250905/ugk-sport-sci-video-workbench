/**
 * P4-B 合成脚本：一个重任务内按 plan 顺序跑 混音 → 渲染 → QC。
 * 跳过的步骤不执行；任一步失败立即停止（后续步不跑），错误带步名与原始英文。
 * 画面源必须与「画面」页一致：项目 src 模板 → renderFilmWithTemplate；导入 run → renderFilm(--picture run)；
 * 都没有 → 直接报错，绝不生成占位黑场成片。
 */
import { existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { buildMix, readMix, mixIdentity } from './mix.js'
import { renderFilm, readFinal } from './render.js'
import { runQc } from './qc.js'
import { readTimeline } from './timeline.js'
import { renderFilmWithTemplate } from './template.js'
import { readImportedRun } from './import-run.js'

const DEFAULT_STEP_ACTIONS = {
  mix: (project, options) => buildMix(project, options),
  render: (project, options) => renderProject(project, options),
  qc: (project, options) => runQc(project, options),
}

const mtimeOf = (file) => {
  try {
    return String(Math.round(statSync(file).mtimeMs))
  } catch {
    return ''
  }
}

/** 目录内最新 mtime（递归，跳过 node_modules / 点目录）：模板任一文件改动都算画面版本变化。 */
const treeMtime = (dir) => {
  let latest = 0
  const walk = (current) => {
    let entries = []
    try {
      entries = readdirSync(current, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') continue
      const full = join(current, entry.name)
      if (entry.isDirectory()) walk(full)
      else {
        try {
          latest = Math.max(latest, statSync(full).mtimeMs)
        } catch {}
      }
    }
  }
  walk(dir)
  return String(Math.round(latest))
}

/** 画面源探测（与画面页同口径）：模板 src / 导入 run / 无。 */
export function pickPictureSource(project) {
  const templateIndex = join(project.dir, 'src', 'index.html')
  if (existsSync(templateIndex)) {
    return { kind: 'template', src: join(project.dir, 'src'), version: 'template:' + treeMtime(join(project.dir, 'src')) }
  }
  const run = readImportedRun(project)
  if (run?.exists && run.video?.rel) {
    const file = join(project.dir, run.video.rel)
    if (existsSync(file)) return { kind: 'run', file, version: 'run:' + mtimeOf(file) }
  }
  return { kind: 'none', version: 'none' }
}

/** 真画面渲染：按画面源选渲染器，且必须复用混音（混音步已经负责混音）。 */
export async function renderProject(project, options = {}) {
  const renderers = {
    template: (target, input) =>
      renderFilmWithTemplate(target, {
        src: input.src,
        lang: input.lang ?? 'zh',
        which: 'all',
        reuseMix: true,
        pictureVersion: input.version,
        force: input.force === true,
        allowPlaceholders: input.allowPlaceholders === true,
        autoContactSheet: input.autoContactSheet === true,
        onLog: input.onLog,
        roots: input.roots,
      }),
    run: (target, input) =>
      renderFilm(target, {
        picture: { mode: 'video', file: input.file },
        reuseMix: true,
        pictureVersion: input.version,
        force: input.force === true,
        ffmpeg: input.ffmpeg,
        roots: input.roots,
      }),
    ...(options.renderers ?? {}),
  }
  const source = pickPictureSource(project)
  if (source.kind === 'none') {
    throw new Error('没有可用画面源（项目 src 模板与导入 run 都不存在），拒绝生成占位黑场成片')
  }
  if (source.kind === 'template') return renderers.template(project, { ...options, ...source })
  return renderers.run(project, { ...options, ...source })
}

/** 纯计划函数（真实字段：timeline.timelineVersion / mix.version / meta.mix.version / meta.picture.version）。 */
export function planSteps({ timeline = {}, mix = {}, meta = null, source = { kind: 'none', version: 'none' }, force = false, voiceVersion = '' } = {}) {
  const timelineVersion = String(timeline.timelineVersion ?? timeline.version ?? '')
  const mixTimelineVersion = String(mix.timelineVersion ?? '')
  const mixExists = mix.exists !== false && Object.keys(mix).length > 0
  const mixVersion = mixIdentity(mix)
  const renderMixVersion = String(meta?.mix?.version ?? '')
  const storedPictureVersion = String(meta?.picture?.version ?? '')
  const finalMissing = !meta || meta.exists === false
  const noSource = source.kind === 'none'
  const oldPlaceholder = /placeholder/i.test(String(meta?.picture?.source ?? ''))
  const placeholder = oldPlaceholder || noSource
  const mixSame = !force && mixExists && mixTimelineVersion !== '' && mixTimelineVersion === timelineVersion
    // 单句重配出新配音版本、时间线版本可能没变：配音版本对不上也要重混（开哥 2026-12-09 22:31）
    && (!voiceVersion || String(mix.voiceVersion ?? '') === String(voiceVersion))
  // 混音要重跑 → 混音版本必变 → 渲染必须跟着重跑
  const renderSame =
    !force &&
    mixSame &&
    !placeholder &&
    !finalMissing &&
    renderMixVersion !== '' &&
    renderMixVersion === mixVersion &&
    storedPictureVersion !== '' &&
    storedPictureVersion === source.version
  return [
    {
      key: 'mix',
      label: '混音',
      action: mixSame ? 'skip' : 'run',
      reason: mixSame
        ? `复用：timelineVersion ${timelineVersion} 未变`
        : !mixExists && !force
          ? '还没有混音文件，必须混音'
          : voiceVersion && mixTimelineVersion === timelineVersion && String(mix.voiceVersion ?? '') !== String(voiceVersion)
            ? `配音换了（${mix.voiceVersion || '未记录'} → ${voiceVersion}），重跑`
            : `timelineVersion ${timelineVersion || '（无）'} 有变，重跑`,
    },
    {
      key: 'render',
      label: '渲染',
      action: renderSame ? 'skip' : 'run',
      reason: renderSame
        ? '复用：混音与画面版本未变'
        : noSource
          ? '没有画面源（无 src 模板、无导入 run），渲染步会报错停下'
          : oldPlaceholder
            ? `上一版成片是占位画面，改用${source.kind === 'template' ? '模板' : '导入 run'}真画面重渲`
          : finalMissing
            ? '还没有成片文件，必须渲染'
          : !mixSame
            ? '混音要重跑，渲染跟着重跑'
          : renderMixVersion === ''
            ? '上一版成片没记混音版本，重渲一次补齐'
          : renderMixVersion !== mixVersion
            ? `混音版本有变（成片用 ${renderMixVersion}，当前 ${mixVersion}），重跑`
          : '画面版本有变，重跑',
    },
    { key: 'qc', label: 'QC', action: 'run', reason: 'QC 每次必跑（判据不复用）' },
  ]
}

/** 计划：从项目读真实版本字段后算 planSteps。 */
export function planProduce(project, { force = false } = {}) {
  return planSteps({
    timeline: readTimeline(project) ?? {},
    mix: readMix(project) ?? {},
    meta: readFinal(project) ?? null,
    source: pickPictureSource(project),
    force,
    voiceVersion: project.stage?.('voice')?.version ?? '',
  })
}

/**
 * 只跑计划里的部分步骤（一键出片把「画面」= 混音+渲染 和「合成」= 复用+QC 分开排队）。
 * 不在 steps 里的步一律 skip（原因写明），在里面的保持原计划（原本复用的仍复用）。
 * @param {any[]} plan
 * @param {string[]|string|null|undefined} steps
 */
export function limitPlan(plan, steps) {
  const list = (Array.isArray(steps) ? steps : String(steps ?? '').split(','))
    .map((item) => String(item).trim())
    .filter((item) => PRODUCE_STEP_KEYS.includes(item))
  if (list.length === 0) return plan
  return plan.map((step) =>
    list.includes(step.key) ? step : { ...step, action: 'skip', reason: '本次只跑' + list.join('+') + '，这一步不跑' },
  )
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
      options.onStep?.({ key: step.key, status: 'skipped', percent: null })
      continue
    }
    options.onStep?.({ key: step.key, status: 'running' })
    try {
      const result = await actions[step.key]?.(project, options)
      if (step.key === 'qc' && result && result.ok === false) {
        const failure = new Error(result.message ?? 'QC 未通过')
        failure.step = 'qc'
        failure.report = result
        throw failure
      }
      done.push({ key: step.key, ok: true })
      options.onStep?.({ key: step.key, status: 'done' })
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
