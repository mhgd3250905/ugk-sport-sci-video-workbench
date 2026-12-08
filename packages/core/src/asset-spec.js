/**
 * 3D 动作素材单（阶段 4，确认点）。
 *
 * 从「分镜素材表」里逐行抽出要什么素材，和盘上已有的对账，产出一份能直接甩给 Pose-Hub 的清单；
 * 这份清单要开哥看样帧确认（gate），所以保存后进 `needs_review`。
 */
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson, writeText } from './atomic.js'
import { readStoryboard } from './storyboard.js'
import { scanAssets } from './assets.js'
import { createVersion } from './versions.js'
import { formatShanghaiFull } from './time.js'

/**
 * 生成素材单（纯函数，方便测试）。
 * @param {import('./project.js').Project} project
 */
export function buildAssetSpec(project) {
  const storyboard = readStoryboard(project)
  const rows = Array.isArray(storyboard?.rows) ? storyboard.rows : []
  const scan = scanAssets(project)
  const byId = new Map(scan.items.map((item) => [item.id, item]))

  const entries = rows.map((row, index) => {
    const wanted = String(row.asset ?? '').trim()
    const found = wanted !== '' ? byId.get(wanted) ?? null : null
    // 「现成素材」「—」这类不是素材 id，按"不需要 3D 素材"处理
    const notNeeded = wanted === '' || wanted === '现成素材' || wanted === '—' || wanted === '-'
    return {
      index: index + 1,
      scene: String(row.scene ?? ''),
      copy: String(row.copy ?? ''),
      picture: String(row.picture ?? ''),
      wanted,
      seconds: Number(row.seconds) || null,
      status: notNeeded ? 'ready' : found ? 'ready' : 'missing',
      foundFile: found?.rel ?? null,
      note: notNeeded ? '用现成素材/无需 3D 动作' : found ? '' : '待 Pose-Hub 出片',
    }
  })

  const missing = entries.filter((entry) => entry.status === 'missing')
  const ready = entries.filter((entry) => entry.status === 'ready')
  const spec = {
    createdAt: formatShanghaiFull(),
    title: project.data.title ?? '',
    episode: project.data.episode ?? '',
    spec: project.data.spec ?? {},
    counts: { total: entries.length, ready: ready.length, missing: missing.length },
    entries,
    missing: missing.map((entry) => entry.wanted),
    assetsOnDisk: scan.items.length,
    storyboardVersion: project.stage('storyboard').version ?? null,
  }
  spec.markdown = renderAssetSpecMarkdown(spec)
  return spec
}

/**
 * 保存素材单为新版本并进「待开哥确认」。
 * @param {import('./project.js').Project} project
 * @param {{note?: string}} [options]
 */
export async function saveAssetSpec(project, options = {}) {
  const spec = buildAssetSpec(project)
  const created = await createVersion(
    project,
    'asset-spec',
    (dir) => {
      const mediaDir = join(dir, 'media')
      mkdirSync(mediaDir, { recursive: true })
      writeText(join(dir, 'asset-spec.md'), spec.markdown)
      writeJson(join(dir, 'asset-spec.json'), spec)
    },
    { note: options.note ?? `素材单：要 ${spec.counts.total} 条 / 缺 ${spec.counts.missing}` },
  )
  project.completeStage('asset-spec')
  project.recordHistory({
    action: 'run',
    stage: 'asset-spec',
    version: created.id,
    note: `素材单 ${spec.counts.total} 条，缺 ${spec.counts.missing}`,
  })
  project.save()
  return { version: created.id, spec }
}

/**
 * 素材单（人读版 Markdown，可直接甩给 Pose-Hub）。
 * @param {any} spec
 */
export function renderAssetSpecMarkdown(spec) {
  const lines = [
    `# ${spec.episode || ''} 素材单 · ${spec.title}`.trim(),
    '',
    `- 生成时间：${spec.createdAt}`,
    `- 画布：${spec.spec?.width ?? 1080}×${spec.spec?.height ?? 1920} @ ${spec.spec?.fps ?? 30}fps`,
    `- 分镜版本：${spec.storyboardVersion ?? '未保存'}`,
    `- 合计 **${spec.counts.total}** 条：已就绪 ${spec.counts.ready} / **缺 ${spec.counts.missing}**`,
    '',
    '| # | 场景 | 口播 | 画面 | 要的素材 | 秒 | 状态 |',
    '|---|---|---|---|---|---|---|',
  ]
  for (const entry of spec.entries) {
    const mark = entry.status === 'ready' ? '✅' : '❌ 缺'
    lines.push(
      `| ${entry.index} | ${entry.scene} | ${entry.copy} | ${entry.picture} | ${entry.wanted || '—'} | ${entry.seconds ?? '—'} | ${mark} |`,
    )
  }
  lines.push('')
  if (spec.missing.length) {
    lines.push('## 缺的素材（按顺序出）', '')
    spec.missing.forEach((item, index) => lines.push(`${index + 1}. \`${item}\``))
    lines.push('')
  }
  lines.push('> 样帧出来先给开哥看，确认后才往下走。')
  lines.push('')
  return lines.join('\n')
}

/** 素材单目录下是否有样帧（给"样帧必须先看"这一步做判断）。 */
export function latestAssetSpecDir(project) {
  const version = project.stage('asset-spec').version
  if (!version) return null
  const dir = join(project.dir, 'stages', 'asset-spec', version)
  return existsSync(dir) ? dir : null
}

/** 素材单版本目录里 `media/` 下的样帧文件（给 review-samples 做"看的是哪些图"的记录）。 */
export function listSampleFrames(project) {
  const dir = latestAssetSpecDir(project)
  if (!dir) return []
  const media = join(dir, 'media')
  if (!existsSync(media)) return []
  return readdirSync(media)
    .filter((file) => /\.(png|jpe?g|webp|gif|mp4)$/i.test(file))
    .sort()
    .map((file) => `media/${file}`)
}

/**
 * 记录「样帧被看过」（Hark 2026-12-08 要求：素材单 approve 前必须有人看过样帧）。
 *
 * 写进当前素材单版本目录的 `sample-review.json`；`project.approve('asset-spec')` 会校验它。
 *
 * @param {import('./project.js').Project} project
 * @param {{by?: string, note?: string, samples?: string[]}} [options]
 */
export function recordSampleReview(project, options = {}) {
  const stage = project.stage('asset-spec')
  if (!stage.version) throw new Error('还没有素材单版本：先跑 `vwb asset-spec <项目>` 生成素材单')
  const dir = join(project.dir, 'stages', 'asset-spec', stage.version)
  if (!existsSync(dir)) throw new Error(`素材单版本目录不存在：${stage.version}`)
  const by = String(options.by ?? '').trim()
  if (by === '') throw new Error('必须写清是谁看的样帧：`vwb review-samples <项目> --by 开哥`')
  const review = {
    by,
    at: formatShanghaiFull(),
    version: stage.version,
    note: String(options.note ?? ''),
    samples: Array.isArray(options.samples) && options.samples.length ? options.samples : listSampleFrames(project),
  }
  writeJson(join(dir, 'sample-review.json'), review)
  project.recordHistory({
    action: 'review-samples',
    stage: 'asset-spec',
    version: stage.version,
    note: `样帧已看（${by}）${review.note ? `：${review.note}` : ''}`,
  })
  project.save()
  return review
}

/** 读当前素材单版本的样帧查看记录（没看过返回 null）。 */
export function readSampleReview(project) {
  const dir = latestAssetSpecDir(project)
  if (!dir) return null
  return readJson(join(dir, 'sample-review.json'), null)
}
