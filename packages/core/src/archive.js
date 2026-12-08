/**
 * 交付归档（阶段 14）：把一期成片相关的所有产物打成一个交付包。
 *
 * 口径（Hark 2026-12-08 定）：
 *  - **不设确认点**，纯打包；
 *  - `manifest.json` **带 sha256**（每个文件都算），方便校验传输损坏；
 *  - **不上传**任何平台，只出本地包 + 平台规格说明。
 */
import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { readTimeline } from './timeline.js'
import { readFinal } from './render.js'
import { readMix } from './mix.js'
import { readCopy, listCopyVersions } from './copy.js'
import { readStoryboard, listStoryboardVersions } from './storyboard.js'
import { latestAssetSpecDir } from './asset-spec.js'
import { createVersion, currentVersionDir } from './versions.js'
import { formatShanghaiFull, formatShanghaiShort } from './time.js'

/** 平台规格说明（写进包的 README，不上传只是给运营照做）。 */
export const PLATFORM_SPECS = Object.freeze([
  { platform: '抖音', video: '1080×1920 / 9:16 / ≤ 90 s', cover: '1080×1440', title: '≤ 30 字，前 12 字最关键' },
  { platform: '视频号', video: '1080×1920 / 9:16 / ≤ 30 min', cover: '1080×1260', title: '≤ 16 字最稳' },
  { platform: 'B 站', video: '1920×1080 / 16:9（竖版会加黑边）', cover: '1146×717', title: '≤ 80 字，可带系列名' },
  { platform: '小红书', video: '1080×1920 / 9:16', cover: '1080×1440', title: '≤ 20 字' },
])

/**
 * 打交付包。
 *
 * @param {import('./project.js').Project} project
 * @param {{lang?: string, note?: string, extraFiles?: string[]}} [options]
 */
export async function buildArchive(project, options = {}) {
  const lang = options.lang ?? 'zh'
  const episode = String(project.data.episode ?? project.slug)
  const stamp = formatShanghaiShort().replace(/[: ]/g, '-')
  const baseDir = join(project.dir, 'deliver')
  // 同一分钟重复打包时追加序号，绝不覆盖旧包
  let root = join(baseDir, `${episode}-${lang}-${stamp}`)
  let sequence = 2
  while (existsSync(root)) {
    root = join(baseDir, `${episode}-${lang}-${stamp}-${sequence}`)
    sequence += 1
  }
  mkdirSync(root, { recursive: true })

  /** @type {{name: string, from: string, kind: string}[]} */
  const wanted = []

  const final = readFinal(project)
  if (final.exists) {
    wanted.push({ name: `video/${basename(final.file)}`, from: join(project.dir, final.file), kind: 'final' })
    if (final.contactSheet) {
      const sheet = join(project.dir, final.contactSheet)
      if (existsSync(sheet)) wanted.push({ name: `frames/${basename(final.contactSheet)}`, from: sheet, kind: 'frames' })
    }
  }
  const mix = readMix(project)
  if (mix.exists) {
    wanted.push({ name: 'audio/mix-zh.wav', from: join(project.dir, 'out', 'mix-zh.wav'), kind: 'mix' })
    wanted.push({ name: 'audio/mix-zh.meta.json', from: join(project.dir, 'out', 'mix-zh.meta.json'), kind: 'mix-meta' })
  }

  // 各阶段当前版本的文档类产物（文件名以实际落盘为准：lines/<lang>.json、tl-<lang>.json…）
  const copyDir = currentVersionDir(project, 'copy')
  if (copyDir) {
    for (const rel of [`lines/${lang}.json`, `lines/zh.json`, 'copy.md']) {
      const from = join(copyDir, rel)
      if (existsSync(from)) wanted.push({ name: `copy/${basename(rel)}`, from, kind: 'copy' })
    }
  }
  const sbDir = currentVersionDir(project, 'storyboard')
  if (sbDir) {
    for (const rel of ['storyboard.md', 'storyboard.json']) {
      const from = join(sbDir, rel)
      if (existsSync(from)) wanted.push({ name: `storyboard/${basename(rel)}`, from, kind: 'storyboard' })
    }
  }
  const specDir = latestAssetSpecDir(project)
  if (specDir) {
    for (const file of ['asset-spec.md', 'asset-spec.json', 'sample-review.json']) {
      const from = join(specDir, file)
      if (existsSync(from)) wanted.push({ name: `asset-spec/${file}`, from, kind: 'asset-spec' })
    }
  }
  const voiceDir = currentVersionDir(project, 'voice')
  if (voiceDir) {
    const from = join(voiceDir, 'voice.json')
    if (existsSync(from)) wanted.push({ name: 'voice/voice.json', from, kind: 'voice' })
  }
  const timeline = readTimeline(project)
  if (timeline.version) {
    for (const rel of [`tl-${lang}.json`, 'tl-zh.json', 'timeline.json']) {
      const from = join(project.dir, 'stages', 'timeline', timeline.version, rel)
      if (existsSync(from)) {
        wanted.push({ name: `timeline/${basename(rel)}`, from, kind: 'timeline' })
        break
      }
    }
  }
  const qcDir = currentVersionDir(project, 'qc')
  if (qcDir) {
    const qc = readJson(join(qcDir, 'qc.json'), null)
    if (qc) wanted.push({ name: 'qc/qc.json', from: join(qcDir, 'qc.json'), kind: 'qc' })
  }
  // 成片旁边那份 md 报告（按成片名找）
  if (final.exists && final.name) {
    const base = String(final.name).replace(/\.[^.]+$/, '')
    const md = join(project.dir, 'out', 'check', `${base}-qc.md`)
    if (existsSync(md)) wanted.push({ name: 'qc/qc.md', from: md, kind: 'qc-md' })
  }
  for (const file of options.extraFiles ?? []) {
    if (existsSync(file)) wanted.push({ name: `extra/${basename(file)}`, from: file, kind: 'extra' })
  }

  /** 复制并算 sha256 */
  /** @type {{name: string, bytes: number, sha256: string, kind: string}[]} */
  const files = []
  for (const item of wanted) {
    const target = join(root, item.name)
    mkdirSync(join(target, '..'), { recursive: true })
    copyFileSync(item.from, target)
    files.push({
      name: item.name,
      kind: item.kind,
      bytes: statSync(target).size,
      sha256: sha256Of(target),
    })
  }

  const manifest = {
    schema: 1,
    createdAt: formatShanghaiFull(),
    episode,
    title: project.data.title ?? '',
    slug: project.slug,
    lang,
    versions: {
      copy: project.stage('copy').version ?? null,
      storyboard: project.stage('storyboard').version ?? null,
      assetSpec: project.stage('asset-spec').version ?? null,
      voice: project.stage('voice').version ?? null,
      timeline: timeline.version ?? null,
      mux: project.stage('mux').version ?? null,
      qc: project.stage('qc').version ?? null,
    },
    specs: {
      width: final.width ?? 1080,
      height: final.height ?? 1920,
      fps: final.fps ?? 30,
      frames: final.frames ?? null,
      durationSeconds: final.durationSeconds ?? null,
      mode: final.mode ?? null,
    },
    audio: mix.exists ? { lufs: mix.lufs ?? null, truePeak: mix.truePeak ?? null, durationSeconds: mix.durationSeconds } : null,
    qc: final.exists ? { passed: qcSummary(project) } : null,
    files,
    totals: { files: files.length, bytes: files.reduce((sum, item) => sum + item.bytes, 0) },
    note: options.note ?? '交付包：成片 + 音频 + 文案/分镜/素材单/时间线 + QC，未上传任何平台',
  }
  writeJson(join(root, 'manifest.json'), manifest)

  const readme = renderArchiveReadme(manifest)
  writeFileSync(join(root, 'README.md'), readme, 'utf8')

  const created = await createVersion(project, 'archive', (dir) => {
    writeJson(join(dir, 'manifest.json'), manifest)
    writeFileSync(join(dir, 'README.md'), readme, 'utf8')
  }, { note: options.note ?? `交付包 ${basename(root)}` })

  project.completeStage('archive')
  project.recordHistory({
    action: 'run',
    stage: 'archive',
    version: created.id,
    note: `交付包 ${basename(root)}（${files.length} 个文件 / ${(manifest.totals.bytes / 1024 / 1024).toFixed(1)} MB）`,
  })
  project.save()

  return { version: created.id, dir: root, manifest, readme }
}

/** 校验一个交付包的完整性（逐文件比对 sha256）。 */
export function verifyArchive(dir) {
  const manifest = readJson(join(dir, 'manifest.json'), null)
  if (!manifest) throw new Error(`不是交付包（没有 manifest.json）：${dir}`)
  const problems = []
  for (const item of manifest.files ?? []) {
    const file = join(dir, item.name)
    if (!existsSync(file)) {
      problems.push({ name: item.name, reason: 'missing' })
      continue
    }
    const actual = sha256Of(file)
    if (actual !== item.sha256) problems.push({ name: item.name, reason: 'sha256-mismatch', expected: item.sha256, actual })
  }
  return { ok: problems.length === 0, files: (manifest.files ?? []).length, problems }
}

/** sha256（十六进制）。 */
export function sha256Of(file) {
  const hash = createHash('sha256')
  hash.update(readFileSync(file))
  return hash.digest('hex')
}

/** 交付包 README（人读版）。 */
export function renderArchiveReadme(manifest) {
  const lines = [
    `# ${manifest.episode} · ${manifest.title}（${manifest.lang}）`,
    '',
    `- 生成时间：${manifest.createdAt}`,
    `- 成片：${manifest.specs.width}×${manifest.specs.height} / ${manifest.specs.fps} fps / ${manifest.specs.durationSeconds ?? '—'} s${manifest.specs.mode === 'placeholder-subtitles' ? '（占位画面）' : ''}`,
    `- 音频：${manifest.audio ? `${manifest.audio.lufs} LUFS / 真峰 ${manifest.audio.truePeak} dBFS` : '—'}`,
    `- 版本：${Object.entries(manifest.versions).map(([key, value]) => `${key}=${value ?? '—'}`).join(' · ')}`,
    `- 文件：${manifest.totals.files} 个 / ${(manifest.totals.bytes / 1024 / 1024).toFixed(2)} MB`,
    '',
    '## 文件清单（manifest.json 里带每个文件的 sha256）',
    '',
    '| 文件 | 类型 | 大小 |',
    '|---|---|---|',
  ]
  for (const file of manifest.files) lines.push(`| ${file.name} | ${file.kind} | ${(file.bytes / 1024).toFixed(0)} KB |`)
  lines.push('', '## 发布规格（本包不上传，运营照此处理）', '')
  lines.push('| 平台 | 视频 | 封面 | 标题 |', '|---|---|---|---|')
  for (const spec of PLATFORM_SPECS) lines.push(`| ${spec.platform} | ${spec.video} | ${spec.cover} | ${spec.title} |`)
  lines.push('')
  lines.push(`> ${manifest.note}`)
  lines.push('')
  return lines.join('\n')
}

function qcSummary(project) {
  const dir = currentVersionDir(project, 'qc')
  if (!dir) return null
  const report = readJson(join(dir, 'qc.json'), null)
  if (!report) return null
  return { ok: report.ok, passed: report.passed, total: report.total }
}

void listCopyVersions
void listStoryboardVersions
void readCopy
void readStoryboard
