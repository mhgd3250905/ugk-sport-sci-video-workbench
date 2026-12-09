/**
 * 终稿交接（Hark 2026-12-10 开哥）：样片合成后，把「完整设计稿 + 各种材料」交给 AI 做终稿。两条路，同一个交接包：
 *  1) 工作台内派给负责的 AI（DSH 新会话，见 dsh-plugin/host/final-agent.js）；
 *  2) 导出交接包（说明文件 HANDOFF.md + 材料），开哥发给外部 AI；成片放回收件箱，工作台自动导入并质检。
 *
 * 目录：
 *   stages/final/handoff/h###/   交接包（只增不删）：HANDOFF.md、handoff.json、brief.md、manifest.json、
 *                                mix-zh.wav、subtitles.srt、sample.mp4（样片，参考节奏）、assets/（参考素材，按大小决定拷贝或列路径）
 *   stages/final/inbox/          收件箱：AI 把终稿 mp4 放这里；导入后移到 inbox/imported/
 *   stages/final/v###/           已导入的终稿（final-import.js）
 *
 * 定死的只有台词与配音时间轴（音轨 + 字幕时间）；画面草稿、意图、批注、模板、导演稿、样片都是参考。
 */
import { copyFileSync, cpSync, existsSync, mkdirSync, readdirSync, renameSync, statSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { exportFilmBrief } from './template.js'
import { readMix } from './mix.js'
import { readVoice } from './voice.js'
import { readTimeline } from './timeline.js'
import { readFinal } from './render.js'
import { finalDir, importFinalCut } from './final-import.js'
import { isoShanghai, formatShanghaiShort } from './time.js'

/** 参考素材总量超过这个就只列路径不拷贝（外部 AI 需要时开哥再单独发）。 */
export const ASSET_COPY_LIMIT_BYTES = 400 * 1024 * 1024
/** 收件箱文件最后修改超过这么久才算「写完了」，避免导入半截文件。 */
export const INBOX_SETTLE_MS = 15 * 1000

export const handoffRoot = (project) => join(finalDir(project), 'handoff')
export const inboxDir = (project) => join(finalDir(project), 'inbox')

export function listHandoffs(project) {
  const root = handoffRoot(project)
  if (!existsSync(root)) return []
  return readdirSync(root).filter((n) => /^h\d{3,}$/.test(n) && existsSync(join(root, n, 'handoff.json'))).sort()
}

/** 读一份交接记录；不给 id = 最新。没有 = null。 */
export function readHandoff(project, id) {
  const list = listHandoffs(project)
  const pick = id ?? list[list.length - 1]
  if (!pick || !list.includes(pick)) return null
  const dir = join(handoffRoot(project), pick)
  const record = readJson(join(dir, 'handoff.json'), null)
  if (!record) return null
  return { ...record, id: pick, dir }
}

/** 更新交接记录（只合并给定字段）。 */
export function updateHandoff(project, id, patch) {
  const current = readHandoff(project, id)
  if (!current) throw new Error(`找不到交接包 ${id}`)
  const { dir, ...rest } = current
  const next = { ...rest, ...patch, updatedAt: isoShanghai() }
  writeJson(join(dir, 'handoff.json'), next)
  return { ...next, dir }
}

function srtTime(seconds) {
  const ms = Math.max(0, Math.round(Number(seconds) * 1000))
  const h = Math.floor(ms / 3600000)
  const m = Math.floor((ms % 3600000) / 60000)
  const s = Math.floor((ms % 60000) / 1000)
  const r = ms % 1000
  const p = (n, w = 2) => String(n).padStart(w, '0')
  return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`
}

function dirSize(path) {
  try {
    const st = statSync(path)
    if (st.isFile()) return st.size
    if (!st.isDirectory()) return 0
    let total = 0
    for (const name of readdirSync(path)) total += dirSize(join(path, name))
    return total
  } catch {
    return 0
  }
}

/**
 * 交接前自检：必败项（没配音/时间线/混音、混音过期、配音比时间线新）直接拦。返回 { ok, problems[] }。
 * 和合成前自检同口径：只查会让终稿必然对不上的东西。
 */
export function handoffPreflight(project, { lang = 'zh' } = {}) {
  const problems = []
  const voice = readVoice(project, { lang })
  const timeline = readTimeline(project, { lang })
  const mix = readMix(project)
  if (!voice.version) problems.push('还没有配音：先到「配音」配完。')
  if (!timeline.version || !timeline.scenes?.length) problems.push('还没有时间线：先到「时间线」按配音排好。')
  else if (timeline.voiceVersion && voice.version && timeline.voiceVersion !== voice.version) problems.push(`时间线按旧配音（${timeline.voiceVersion}）排的，当前配音 ${voice.version}：先到「时间线」按配音重建。`)
  if (!mix.exists) problems.push('还没有混音：先跑一次「样片·合成」（混音是终稿唯一的音轨）。')
  else if (mix.stale) problems.push('混音和当前时间线对不上：先重新合成样片，再交接。')
  else if (mix.voiceVersion && voice.version && mix.voiceVersion !== voice.version) problems.push(`混音用的是旧配音（${mix.voiceVersion}）：先重新合成样片。`)
  return { ok: problems.length === 0, problems, voice, timeline, mix }
}

/**
 * 生成交接包。target: 'agent'（工作台内派给 AI）| 'external'（导出给外部 AI）。
 * @returns {Promise<{id: string, dir: string, handoffFile: string, record: any}>}
 */
export async function createFinalHandoff(project, options = {}) {
  const lang = options.lang ?? 'zh'
  const target = options.target === 'agent' ? 'agent' : 'external'
  const check = handoffPreflight(project, { lang })
  if (!check.ok) throw new Error(`交接前自检没过：${check.problems.join(' ')}`)
  const { voice, timeline, mix } = check

  const brief = await exportFilmBrief(project, { ...options, lang })
  const list = listHandoffs(project)
  const n = list.length ? Number(list[list.length - 1].slice(1)) + 1 : 1
  const id = 'h' + String(n).padStart(3, '0')
  const dir = join(handoffRoot(project), id)
  mkdirSync(dir, { recursive: true })
  const inbox = inboxDir(project)
  mkdirSync(inbox, { recursive: true })

  copyFileSync(brief.brief, join(dir, 'brief.md'))
  copyFileSync(brief.manifest, join(dir, 'manifest.json'))
  const manifest = readJson(brief.manifest, {}) ?? {}
  const mixSrc = join(project.dir, 'out', `mix-${lang}.wav`)
  if (existsSync(mixSrc)) copyFileSync(mixSrc, join(dir, `mix-${lang}.wav`))

  // 字幕：逐句时间 = 定死的部分（文字一字不改）
  const subs = []
  for (const shot of manifest.shots ?? []) for (const sub of shot.subs ?? []) subs.push(sub)
  subs.sort((a, b) => a.start - b.start)
  writeFileSync(join(dir, 'subtitles.srt'), subs.map((sub, i) => `${i + 1}\n${srtTime(sub.start)} --> ${srtTime(sub.end)}\n${sub.text}\n`).join('\n'), 'utf8')

  // 样片：只作节奏参考
  const sample = readFinal(project)
  let sampleName = null
  if (sample?.exists && sample.file) {
    const src = join(project.dir, sample.file)
    if (existsSync(src)) { sampleName = 'sample.mp4'; copyFileSync(src, join(dir, sampleName)) }
  }

  // 参考素材：总量小就拷进包里，大就只列原路径
  const assetPaths = [...new Set((manifest.shots ?? []).map((s) => s.asset?.path).filter(Boolean))]
  const assetBytes = assetPaths.reduce((sum, p) => sum + dirSize(p), 0)
  const copyAssets = assetPaths.length > 0 && assetBytes <= (options.assetLimitBytes ?? ASSET_COPY_LIMIT_BYTES)
  const assets = []
  for (const p of assetPaths) {
    const name = basename(p)
    if (copyAssets) {
      try { cpSync(p, join(dir, 'assets', name), { recursive: true }); assets.push({ id: name, rel: `assets/${name}`, source: p }) } catch { assets.push({ id: name, rel: null, source: p }) }
    } else assets.push({ id: name, rel: null, source: p })
  }

  const finalName = `${(project.data.episode || project.slug).replace(/[^\w.-]+/g, '')}-final-${id}.mp4`
  const record = {
    kind: 'vwb-final-handoff', id, target, createdAt: isoShanghai(), status: 'waiting',
    project: { slug: project.slug, dir: project.dir, episode: project.data.episode ?? '', title: project.data.title ?? '' },
    fixed: { voiceVersion: voice.version, timelineVersion: timeline.version, mixVersion: mix.version ?? null, durationSeconds: Number(timeline.totalSeconds) },
    briefVersion: brief.version,
    files: { handoff: 'HANDOFF.md', brief: 'brief.md', manifest: 'manifest.json', mix: existsSync(join(dir, `mix-${lang}.wav`)) ? `mix-${lang}.wav` : null, subtitles: 'subtitles.srt', sample: sampleName },
    assets, assetsCopied: copyAssets, assetBytes,
    inbox, expectedFile: finalName,
    agent: null, imported: null,
  }
  writeJson(join(dir, 'handoff.json'), record)
  writeFileSync(join(dir, 'HANDOFF.md'), renderHandoffMd(record, manifest), 'utf8')
  project.recordHistory?.({ action: 'export', stage: 'final', version: id, note: `终稿交接包 ${id}（${target === 'agent' ? '工作台内 AI' : '外部 AI'}）` })
  project.save?.()
  return { id, dir, handoffFile: join(dir, 'HANDOFF.md'), record: { ...record, dir } }
}

/** 说明文件：给拿到交接包的 AI 看的完整任务书（自包含，不依赖工作台）。 */
export function renderHandoffMd(record, manifest = {}) {
  const fmt = (x) => Number(x).toFixed(2)
  const out = manifest.output ?? { width: 1080, height: 1920, fps: 30 }
  const md = []
  md.push(`# 终稿任务书 · ${record.project.episode} ${record.project.title}`.trim(), '')
  md.push(`> 交接包 ${record.id}，生成于 ${formatShanghaiShort()}。你是负责这一期终稿的 AI：按本说明从头制作成片，不是修补样片。`, '')
  md.push('## 你要交付什么', '')
  md.push(`- 一个 mp4：${out.width}×${out.height} 竖屏，${out.fps} fps，H.264 yuv420p + AAC 48k，总时长 ${fmt(record.fixed.durationSeconds)} 秒（误差 ≤ 1 帧）。`)
  md.push(`- 文件名：\`${record.expectedFile}\``)
  md.push(`- 放到收件箱：\`${record.inbox}\``)
  md.push('  - 外部 AI 拿不到这台机器时：把 mp4 交还给开哥，开哥放进上面这个文件夹即可。')
  md.push('  - 先写到别的文件名，写完再改成 .mp4 放进去（工作台看到 .mp4 且 15 秒没再变化就会自动导入并质检）。')
  md.push('', '## 定死的部分（不得改动）', '')
  md.push(`- 音轨：直接用包里的 \`${record.files.mix ?? '（缺混音）'}\`，不剪、不变速、不重新配音。`)
  md.push('- 字幕：`subtitles.srt` 逐句的文字和出现时间都不能改（字幕样式、位置、动效可以自己设计）。')
  md.push(`- 版本：配音 ${record.fixed.voiceVersion}、时间线 ${record.fixed.timelineVersion}${record.fixed.mixVersion ? `、混音 ${record.fixed.mixVersion}` : ''}。`)
  md.push('', '## 参考（不约束成片，可以做得更好）', '')
  md.push('- `brief.md`：每个镜头的台词时间、画面草稿要点、意图、开哥批注原文、模板视觉语言、内置导演建议。**批注是开哥的原话，优先满足。**')
  md.push('- `manifest.json`：同一份内容的结构化数据（shots[].start/end/subs/draft/asset/director）。')
  if (record.files.sample) md.push('- `sample.mp4`：样片（画面草稿配上配音动起来），只看节奏和镜头分配，画面质量不是标准。')
  if (record.assets.length) {
    md.push(record.assetsCopied ? '- `assets/`：3D 动作参考素材（webp 序列），按 manifest 里每镜的 asset 对应。' : '- 3D 动作参考素材（体积较大没拷进包，在本机这些路径；外部 AI 没有就按画面草稿自己做）：')
    if (!record.assetsCopied) for (const a of record.assets) md.push(`  - ${a.id}：\`${a.source}\``)
  }
  const missing = (manifest.shots ?? []).filter((s) => !s.asset).map((s) => s.key)
  if (missing.length) md.push(`- 这些镜头没有参考素材，需要你自己制作画面：${missing.join('、')}。`)
  md.push('', '## 规则', '')
  md.push(`- 禁词（字幕、贴纸、标题、画面文字都不能出现）：${(manifest.bannedWords ?? []).join('、') || '见 brief.md'}`)
  md.push('- 说「开胯」不说「横叉 / 一字马」。')
  if (manifest.app?.name) md.push(`- 片尾最后约 2.6 秒留给 App Tag：${manifest.app.name}${manifest.app.sub ? ' · ' + manifest.app.sub : ''}。`)
  md.push('- 不得出现黑场或静帧超过 1 秒；字幕不出画、不被遮挡；缺素材不得用纯字幕糊过去。')
  md.push('', '## 交付前自查', '')
  md.push('1. ffprobe 看分辨率、帧率、时长（和上面一致）。')
  md.push('2. 音轨就是包里的混音（时长一致、没变速）。')
  md.push('3. 每 2 秒抽一帧拼成联系表自己看一遍：字幕对、无禁词、无黑场。')
  md.push('4. 放进收件箱后，在会话里回一句：文件名、时长、用了哪些素材、哪些镜头是自己做的画面。')
  md.push('', '工作台导入后会自动质检；「成片确认」只由开哥点，你不要替他确认。', '')
  return md.join('\n')
}

/** 收件箱里待导入的 mp4（已写完的才算 ready）。 */
export function scanFinalInbox(project, { now = Date.now(), settleMs = INBOX_SETTLE_MS } = {}) {
  const dir = inboxDir(project)
  if (!existsSync(dir)) return []
  const seen = readJson(join(dir, '.imported.json'), {}) ?? {}
  return readdirSync(dir)
    .filter((name) => /\.mp4$/i.test(name))
    .filter((name) => {
      const prev = seen[name]
      if (!prev) return true
      try { return statSync(join(dir, name)).mtimeMs !== prev.mtimeMs } catch { return false }
    })
    .map((name) => {
      const file = join(dir, name)
      const st = statSync(file)
      return { name, file, bytes: st.size, mtimeMs: st.mtimeMs, ready: st.isFile() && st.size > 0 && now - st.mtimeMs >= settleMs }
    })
    .sort((a, b) => a.mtimeMs - b.mtimeMs)
}

/**
 * 导入收件箱里写完的终稿：逐个 importFinalCut（复制到 v### + QC），原件移到 inbox/imported/。
 * 等待中的交接记录（按文件名里的 h### 匹配，否则最新一份）标记 imported。
 */
export async function importFinalInbox(project, options = {}) {
  const ready = scanFinalInbox(project, options).filter((f) => f.ready)
  const results = []
  for (const item of ready) {
    const m = /-(h\d{3,})\.mp4$/i.exec(item.name)
    const handoff = (m && readHandoff(project, m[1].toLowerCase())) || readHandoff(project)
    const result = await importFinalCut(project, { ...options, file: item.file, note: `收件箱 ${item.name}${handoff ? `（交接 ${handoff.id}）` : ''}` })
    const doneDir = join(inboxDir(project), 'imported')
    mkdirSync(doneDir, { recursive: true })
    let moved = item.file
    try { moved = join(doneDir, `${result.version}-${item.name}`); renameSync(item.file, moved) } catch {
      // 被占用移不走：记下来，同一文件（mtime 不变）下次不再导入
      moved = item.file
      const seenFile = join(inboxDir(project), '.imported.json')
      const seen = readJson(seenFile, {}) ?? {}
      seen[item.name] = { mtimeMs: item.mtimeMs, version: result.version }
      writeJson(seenFile, seen)
    }
    if (handoff && handoff.status !== 'imported') updateHandoff(project, handoff.id, { status: 'imported', imported: { version: result.version, file: item.name, qcOk: result.qc.ok, at: isoShanghai() } })
    results.push({ name: item.name, version: result.version, qc: result.qc, handoff: handoff?.id ?? null, movedTo: moved })
  }
  return results
}
