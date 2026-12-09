/**
 * 终稿导入（Hark 2026-12-09 开哥：样片=草稿动起来看节奏；终稿=AI 按制作包重新制作）。
 *
 * 渲染机 AI 按「成片制作包」做出的 mp4 → stages/final/v###/final.mp4（只增不删），
 * 自动跑现有 QC（规格/时长对配音/字幕禁词…，不写 qc 关卡版本）+ 黑帧/静音检测，结果写 stages/final/v###/qc.json。
 * 「成片确认」关卡仍只由开哥点。
 */
import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { runProcess } from './exec.js'
import { runQc } from './qc.js'
import { isoShanghai } from './time.js'

export function finalDir(project) {
  return join(project.dir, 'stages', 'final')
}
export function listFinalVersions(project) {
  const dir = finalDir(project)
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((n) => /^v\d{3,}$/.test(n) && existsSync(join(dir, n, 'final.mp4'))).sort()
}
/** 最新导入的终稿（含 qc）；没有 = null。 */
export function readImportedFinal(project) {
  const versions = listFinalVersions(project)
  if (!versions.length) return null
  const version = versions[versions.length - 1]
  const meta = readJson(join(finalDir(project), version, 'final.json'), {}) ?? {}
  const qc = readJson(join(finalDir(project), version, 'qc.json'), null)
  return { version, rel: `stages/final/${version}/final.mp4`, ...meta, qc }
}

/** ffmpeg blackdetect + silencedetect：返回黑段/静音段列表（秒）。 */
export async function detectBlackAndSilence(file, { ffmpeg = 'ffmpeg', roots, run = runProcess } = {}) {
  const result = await run({ file: ffmpeg, args: ['-hide_banner', '-nostats', '-i', file, '-vf', 'blackdetect=d=1:pix_th=0.10', '-af', 'silencedetect=n=-50dB:d=2', '-f', 'null', '-'], roots, timeoutMs: 10 * 60 * 1000 })
  const text = String(result.stderr ?? '')
  const black = [...text.matchAll(/black_start:([\d.]+)\s+black_end:([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])])
  const silence = []
  for (const m of text.matchAll(/silence_start: ([\d.]+)[\s\S]*?silence_end: ([\d.]+)/g)) silence.push([Number(m[1]), Number(m[2])])
  return { black, silence, ok: result.code === 0 }
}

/**
 * 导入终稿 + QC。
 * @param {any} project
 * @param {{file: string, ffmpeg?: string, ffprobe?: string, roots?: any, note?: string, qc?: Function, detect?: Function}} options
 */
export async function importFinalCut(project, options = {}) {
  const src = String(options.file ?? '').trim()
  if (!src) throw new Error('要给终稿 mp4 的路径')
  if (!/\.mp4$/i.test(src)) throw new Error('终稿只收 .mp4')
  if (!existsSync(src) || !statSync(src).isFile()) throw new Error(`找不到文件：${src}`)
  const versions = listFinalVersions(project)
  const n = versions.length ? Number(versions[versions.length - 1].slice(1)) + 1 : 1
  const version = 'v' + String(n).padStart(3, '0')
  const dir = join(finalDir(project), version)
  mkdirSync(dir, { recursive: true })
  const dest = join(dir, 'final.mp4')
  copyFileSync(src, dest)
  const rel = `stages/final/${version}/final.mp4`
  const meta = { version, source: src, importedAt: isoShanghai(), bytes: statSync(dest).size, note: String(options.note ?? '').slice(0, 200) }
  writeJson(join(dir, 'final.json'), meta)
  const final = { exists: true, file: rel, name: `final-import-${version}.mp4`, mode: 'imported-final', picture: { source: 'imported-final', subtitlesBurned: true } }
  let qc
  try {
    qc = await (options.qc ?? runQc)(project, { final, record: false, ffmpeg: options.ffmpeg, ffprobe: options.ffprobe, roots: options.roots })
  } catch (error) {
    qc = { ok: false, error: String(error?.message ?? error).slice(0, 300), checks: [] }
  }
  let detect
  try {
    detect = await (options.detect ?? detectBlackAndSilence)(dest, { ffmpeg: options.ffmpeg ?? 'ffmpeg', roots: options.roots })
  } catch (error) {
    detect = { black: [], silence: [], ok: false, error: String(error?.message ?? error).slice(0, 200) }
  }
  const checks = Array.isArray(qc.checks) ? [...qc.checks] : []
  checks.push({ id: 'black-frames', label: '黑帧（≥1 秒）', group: 'file', ok: detect.black.length === 0, expected: '0 段', actual: detect.black.length ? detect.black.map(([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)}s`).join('、') : '0 段', level: 'error' })
  checks.push({ id: 'silence', label: '静音（≥2 秒）', group: 'audio', ok: detect.silence.length === 0, expected: '0 段', actual: detect.silence.length ? detect.silence.map(([a, b]) => `${a.toFixed(1)}–${b.toFixed(1)}s`).join('、') : '0 段', level: 'warn' })
  const errors = checks.filter((c) => !c.ok && c.level === 'error')
  const report = { ...qc, checks, ok: !qc.error && errors.length === 0, errors: errors.map((c) => c.id), warnings: checks.filter((c) => !c.ok && c.level === 'warn').map((c) => c.id), passed: checks.filter((c) => c.ok).length, total: checks.length, file: rel }
  writeJson(join(dir, 'qc.json'), report)
  project.recordHistory?.({ action: 'import', stage: 'final', version, note: `导入终稿 ${version}：QC ${report.ok ? '通过' : `${errors.length} 项不合格`}` })
  project.save?.()
  return { version, rel, meta, qc: report }
}
