/**
 * 分镜素材清单 + 刷新素材（Hark 2026-12-09，开哥：素材不一定在 DS Harness 里做，
 * 可能找 Codex、别的 agent 或自己手做——工作台只负责说清楚「每镜要什么、放哪、叫什么」，
 * 做好放进投放目录，点「刷新素材」就导入）。
 *
 * 约定（不依赖分镜行的 asset 是否填写）：
 *  - 每镜一个素材槽，id 固定 `shot-<key>`（key = 分镜行 scene，如 hook）
 *  - 投放目录固定 `<项目目录>/materials/inbox/`
 *  - 命名（同一镜放了多个时按这个顺序取第一个）：
 *      1. `<key>.rgb-alpha.mp4`（720×1440，上半 RGB、下半 alpha，30 fps）+ 可选 `<key>.kp.json`
 *      2. `<key>/000.webp, 001.webp…`（已抠好的透明 webp 序列，30 fps）
 *      3. `<key>.mp4`（实拍/普通视频，不透明，整画面用）
 *      4. `<key>.png | .jpg | .jpeg | .webp`（静图，单帧）
 *  - 导入到 `<项目>/assets/pose/shot-<key>/NNN.webp` + `assets/pose.json` 条目
 *  - 状态记在 `<项目>/materials/state.json`
 */
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { runProcess } from './exec.js'
import { ASSET_IMPORT, importRgbAlphaClip, importWebpSequence } from './import-assets.js'
import { isoShanghai } from './time.js'

export const SHOT_MATERIALS = Object.freeze({
  inboxRel: 'materials/inbox',
  stateRel: 'materials/state.json',
  stagingRel: 'materials/.staging',
  fps: 30,
  /** 导入后 15 fps（隔帧取） */
  step: 2,
  size: 640,
  kinds: Object.freeze([
    { kind: 'rgb-alpha', label: '3D 动作（RGB+alpha 视频）', pattern: '<key>.rgb-alpha.mp4' },
    { kind: 'webp-seq', label: '已抠好的透明 webp 序列', pattern: '<key>/000.webp, 001.webp…' },
    { kind: 'video', label: '实拍/普通视频（不透明）', pattern: '<key>.mp4' },
    { kind: 'still', label: '静图（单帧）', pattern: '<key>.png / .jpg / .webp' },
  ]),
})

export const MATERIAL_STATUS_LABEL = Object.freeze({
  missing: '缺素材',
  inbox: '已投放待刷新',
  stale: '投放文件有更新，待刷新',
  ready: '已到素材',
})

/** 分镜 key → 素材槽 id。 */
export function materialSlotId(key) {
  return `shot-${safeKey(key)}`
}

function safeKey(key) {
  return String(key ?? '').trim().replace(/[\\/:*?"<>|\s]+/g, '-').replace(/^-+|-+$/g, '') || 'shot'
}

/** 口播字数估秒数（中文配音约 4.5 字/秒），至少 2 秒（与 dsh-plugin 草稿镜头一致）。 */
export function estimateShotSeconds(text) {
  const count = String(text ?? '').replace(/[|^\s，。！？、,.!?：:；;“”"「」『』（）()…—-]/g, '').length
  return Math.max(2, Math.round((count / 4.5) * 10) / 10)
}

export function materialPaths(projectDir) {
  return {
    inbox: join(projectDir, ...SHOT_MATERIALS.inboxRel.split('/')),
    state: join(projectDir, ...SHOT_MATERIALS.stateRel.split('/')),
    staging: join(projectDir, ...SHOT_MATERIALS.stagingRel.split('/')),
    assets: join(projectDir, 'assets'),
  }
}

export function readMaterialState(projectDir) {
  const state = readJson(materialPaths(projectDir).state, null)
  return state && typeof state === 'object' && state.shots ? state : { shots: {} }
}

/**
 * 找某镜在 inbox 里的投放（按优先级）。
 * @returns {{kind: string, file: string, name: string, kp?: string, candidates: string[]} | null}
 */
export function findInboxMaterial(inboxDir, key) {
  if (!existsSync(inboxDir)) return null
  const k = safeKey(key)
  let names = []
  try {
    names = readdirSync(inboxDir)
  } catch {
    return null
  }
  const lower = new Map(names.map((name) => [name.toLowerCase(), name]))
  const pick = (name) => lower.get(name.toLowerCase())
  const candidates = []
  const hits = []
  const rgba = pick(`${k}.rgb-alpha.mp4`)
  if (rgba) hits.push({ kind: 'rgb-alpha', name: rgba, kp: pick(`${k}.kp.json`) })
  const dir = pick(k)
  if (dir && isDir(join(inboxDir, dir)) && webpFiles(join(inboxDir, dir)).length > 0) hits.push({ kind: 'webp-seq', name: dir })
  for (const ext of ['mp4', 'mov']) {
    const video = pick(`${k}.${ext}`)
    if (video) {
      hits.push({ kind: 'video', name: video })
      break
    }
  }
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const still = pick(`${k}.${ext}`)
    if (still) {
      hits.push({ kind: 'still', name: still })
      break
    }
  }
  if (hits.length === 0) return null
  for (const hit of hits) candidates.push(hit.name)
  const top = hits[0]
  return {
    kind: top.kind,
    name: top.name,
    file: join(inboxDir, top.name),
    ...(top.kp ? { kp: join(inboxDir, top.kp) } : {}),
    candidates,
  }
}

function isDir(file) {
  try {
    return statSync(file).isDirectory()
  } catch {
    return false
  }
}

function webpFiles(dir) {
  try {
    return readdirSync(dir).filter((name) => /\.webp$/i.test(name)).sort()
  } catch {
    return []
  }
}

/** 投放物指纹：文件 sha256；序列目录按文件名+内容整体算；rgb-alpha 连同 kp 一起算。 */
export function materialSha(found) {
  const hash = createHash('sha256')
  if (found.kind === 'webp-seq') {
    for (const name of webpFiles(found.file)) {
      hash.update(name)
      hash.update(readFileSync(join(found.file, name)))
    }
  } else {
    hash.update(readFileSync(found.file))
    if (found.kp && existsSync(found.kp)) hash.update(readFileSync(found.kp))
  }
  return hash.digest('hex')
}

/** 指纹缓存：大小+修改时间没变就沿用 state 里的 sha（GET 清单时不反复读大文件）。 */
function fingerprint(found) {
  const files = found.kind === 'webp-seq' ? webpFiles(found.file).map((name) => join(found.file, name)) : [found.file, ...(found.kp ? [found.kp] : [])]
  let size = 0
  let mtime = 0
  for (const file of files) {
    try {
      const st = statSync(file)
      size += st.size
      mtime = Math.max(mtime, Math.round(st.mtimeMs))
    } catch {
      /* ignore */
    }
  }
  return `${files.length}:${size}:${mtime}`
}

function poseHas(projectDir, id) {
  for (const dir of [join(projectDir, 'assets'), join(projectDir, 'render', 'template', 'assets'), join(projectDir, 'src', 'assets')]) {
    const doc = readJson(join(dir, 'pose.json'), null)
    if (doc?.actions?.[id] && existsSync(join(dir, 'pose', id))) return true
  }
  return false
}

/**
 * 某镜素材状态：missing / inbox / stale / ready。
 */
export function materialStatus(projectDir, key, state = readMaterialState(projectDir)) {
  const paths = materialPaths(projectDir)
  const found = findInboxMaterial(paths.inbox, key)
  const record = state.shots?.[key] ?? null
  const imported = Boolean(record) && poseHas(projectDir, materialSlotId(key))
  if (!found) return { status: imported ? 'ready' : 'missing', found: null, record }
  if (!imported) return { status: 'inbox', found, record }
  const fp = fingerprint(found)
  let sha = record.fingerprint === fp && record.file === found.name ? record.sha256 : null
  if (!sha) {
    try {
      sha = materialSha(found)
    } catch {
      sha = ''
    }
  }
  return { status: sha === record.sha256 && record.file === found.name ? 'ready' : 'stale', found, record, sha }
}

function normalizeRowsInput(project, options) {
  if (Array.isArray(options.rows)) return options.rows
  return []
}

/**
 * 每镜素材清单（纯读，不改文件）。
 *
 * @param {{dir: string, data?: any}} project
 * @param {{key?: string, rows?: any[], copyLines?: Map<string,string>}} [options]
 *   rows / copyLines 由调用方读好传入（plugin 里用 readStoryboard / readCopy）
 */
export function buildMaterialList(project, options = {}) {
  const projectDir = project.dir
  const paths = materialPaths(projectDir)
  const state = readMaterialState(projectDir)
  const copyLines = options.copyLines instanceof Map ? options.copyLines : new Map()
  const rows = normalizeRowsInput(project, options)
  const shots = []
  let index = 0
  for (const row of rows) {
    const key = String(row?.scene ?? row?.key ?? '').trim()
    if (!key) continue
    index += 1
    if (options.key && options.key !== key) continue
    const voice = String(copyLines.get(key) ?? row?.copy ?? row?.text ?? '')
    const given = Number(row?.seconds) > 0 ? Number(row.seconds) : 0
    const seconds = given || estimateShotSeconds(voice)
    const k = safeKey(key)
    const st = materialStatus(projectDir, key, state)
    const asset = String(row?.asset ?? '').trim()
    shots.push({
      key,
      index,
      slot: materialSlotId(key),
      seconds: Math.round(seconds * 10) / 10,
      secondsEstimated: !given,
      frames: Math.round(seconds * SHOT_MATERIALS.fps),
      picture: String(row?.picture ?? '').trim(),
      voice: voice.replace(/[|^]/g, '').trim(),
      asset,
      poseHubHint: asset ? `可用 Pose-Hub 动作 ${asset}，也可自做` : '',
      inboxDir: paths.inbox,
      inboxRel: SHOT_MATERIALS.inboxRel,
      files: {
        rgbAlpha: `${k}.rgb-alpha.mp4`,
        keypoints: `${k}.kp.json`,
        sequence: `${k}/000.webp`,
        video: `${k}.mp4`,
        still: `${k}.png`,
      },
      recommended: join(paths.inbox, `${k}.rgb-alpha.mp4`),
      status: st.status,
      statusLabel: MATERIAL_STATUS_LABEL[st.status],
      delivered: st.found ? { kind: st.found.kind, name: st.found.name, others: st.found.candidates.slice(1) } : null,
      imported: st.record ? { file: st.record.file, kind: st.record.kind, frames: st.record.frames, importedAt: st.record.importedAt } : null,
    })
  }
  return {
    project: { dir: projectDir, episode: String(project.data?.episode ?? ''), title: String(project.data?.title ?? '') },
    inboxDir: paths.inbox,
    inboxRel: SHOT_MATERIALS.inboxRel,
    fps: SHOT_MATERIALS.fps,
    only: options.key ?? null,
    shots,
  }
}

/** 人读、可直接复制给别的 agent 的中文清单。 */
export function renderMaterialListMarkdown(list) {
  const head = [list.project.episode, list.project.title].filter(Boolean).join(' ')
  const lines = []
  lines.push(`# 素材制作清单${head ? `｜${head}` : ''}${list.only ? `（只含 @${list.only}）` : ''}`)
  lines.push('')
  lines.push('## 交付规格（每镜通用）')
  lines.push('')
  lines.push(`- 放到这个文件夹：\`${list.inboxDir}\``)
  lines.push('- 文件名用分镜的 key（下面每节标题里 @ 后面那个词），不要加别的前后缀。')
  lines.push('- 四种做法任选一种，同一镜放了多个时按这个顺序只取第一个：')
  lines.push('  1. 3D 动作（首选）：`<key>.rgb-alpha.mp4`，720×1440，上半 720×720 是画面（RGB），下半 720×720 是透明度（白=人，黑=空），30 fps，长度不少于建议秒数；可选同名关节点 `<key>.kp.json`。')
  lines.push('  2. 已抠好的序列：文件夹 `<key>/`，里面 `000.webp, 001.webp…`，带透明背景，30 fps，方形画布最好。')
  lines.push('  3. 实拍/普通视频：`<key>.mp4`，不透明，整个画面直接用；竖屏或方形都行，导入时等比放进方框。')
  lines.push('  4. 静图：`<key>.png` / `.jpg` / `.webp`，单张。')
  lines.push('- 画面里不要放字幕和标题，工作台会自己加。')
  lines.push('- 做完放进文件夹就行，工作台点「刷新素材」会自动导入；改了再放一次同名文件覆盖即可。')
  lines.push('')
  for (const shot of list.shots) {
    lines.push(`## ${String(shot.index).padStart(2, '0')} @${shot.key} · 约 ${shot.seconds.toFixed(1)} s · ${shot.frames} 帧`)
    lines.push('')
    lines.push(`- 要做什么：${shot.picture || '（分镜没写画面，按口播意思做）'}`)
    if (shot.voice) lines.push(`- 这段口播：${shot.voice}`)
    lines.push(`- 时长：约 ${shot.seconds.toFixed(1)} 秒（30 fps ≈ ${shot.frames} 帧）${shot.secondsEstimated ? '，按口播字数估的' : ''}；动作能首尾接上循环更好。`)
    if (shot.poseHubHint) lines.push(`- 现成动作：${shot.poseHubHint}。`)
    lines.push(`- 放哪：\`${shot.inboxDir}\``)
    lines.push(`- 叫什么：\`${shot.files.rgbAlpha}\`（首选，可加 \`${shot.files.keypoints}\`）；或 \`${shot.key}/000.webp…\`、\`${shot.files.video}\`、\`${shot.files.still}\``)
    lines.push(`- 首选完整路径：\`${shot.recommended}\``)
    lines.push(`- 现在状态：${shot.statusLabel}${shot.delivered ? `（收到 ${shot.delivered.name}）` : ''}`)
    lines.push('')
  }
  if (list.shots.length === 0) {
    lines.push('（分镜里没有这一镜）')
    lines.push('')
  }
  return lines.join('\n')
}

/**
 * 扫 inbox，导入新的或变了的投放。
 *
 * @param {{dir: string}} project
 * @param {{key?: string, keys?: string[], rows?: any[], ffmpeg?: string, force?: boolean, roots?: any, onLog?: (line: string) => void}} [options]
 *   keys：要处理的镜（默认 rows 里全部）；key 只处理这一镜
 * @returns {Promise<{results: {key: string, slot: string, result: 'imported'|'unchanged'|'missing'|'error', file?: string, kind?: string, frames?: number, reason?: string}[], imported: string[], message: string}>}
 */
export async function refreshMaterials(project, options = {}) {
  const projectDir = project.dir
  const paths = materialPaths(projectDir)
  mkdirSync(paths.inbox, { recursive: true })
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  let keys = options.key ? [options.key] : options.keys ?? (options.rows ?? []).map((row) => String(row?.scene ?? row?.key ?? '').trim()).filter(Boolean)
  keys = [...new Set(keys)]
  const results = []
  for (const key of keys) {
    const slot = materialSlotId(key)
    const state = readMaterialState(projectDir)
    const found = findInboxMaterial(paths.inbox, key)
    if (!found) {
      results.push({ key, slot, result: state.shots[key] && poseHas(projectDir, slot) ? 'unchanged' : 'missing' })
      continue
    }
    let sha
    try {
      sha = materialSha(found)
    } catch (cause) {
      results.push({ key, slot, result: 'error', file: found.name, reason: `读不了投放文件：${cause?.message ?? cause}` })
      continue
    }
    const record = state.shots[key]
    if (!options.force && record && record.sha256 === sha && record.file === found.name && poseHas(projectDir, slot)) {
      results.push({ key, slot, result: 'unchanged', file: found.name, kind: found.kind, frames: record.frames })
      continue
    }
    const staging = join(paths.staging, `${safeKey(key)}-${Date.now()}`)
    try {
      mkdirSync(staging, { recursive: true })
      const imported = await importOne({ found, slot, staging, ffmpeg, roots: options.roots, onLog: options.onLog })
      commitImport(paths.assets, staging, slot, imported.entry)
      const next = readMaterialState(projectDir)
      next.shots[key] = {
        slot,
        file: found.name,
        kind: found.kind,
        sha256: sha,
        fingerprint: fingerprint(found),
        frames: imported.entry.frames,
        importedAt: isoShanghai(),
      }
      writeJson(paths.state, next)
      results.push({ key, slot, result: 'imported', file: found.name, kind: found.kind, frames: imported.entry.frames })
    } catch (cause) {
      results.push({ key, slot, result: 'error', file: found.name, kind: found.kind, reason: String(cause?.message ?? cause).slice(0, 400) })
    } finally {
      rmSync(staging, { recursive: true, force: true })
    }
  }
  const imported = results.filter((item) => item.result === 'imported').map((item) => item.key)
  return { results, imported, message: summarize(results) }
}

function summarize(results) {
  const count = (kind) => results.filter((item) => item.result === kind)
  const parts = []
  const imported = count('imported')
  if (imported.length) parts.push(`导入 ${imported.length} 镜（${imported.map((item) => `@${item.key} ${item.frames} 帧`).join('、')}）`)
  const unchanged = count('unchanged')
  if (unchanged.length) parts.push(`${unchanged.length} 镜没变`)
  const missing = count('missing')
  if (missing.length) parts.push(`${missing.length} 镜还没放素材`)
  const errors = count('error')
  if (errors.length) parts.push(`${errors.length} 镜导入失败：${errors.map((item) => `@${item.key} ${item.reason}`).join('；')}`)
  return parts.join('，') || '没有要处理的镜'
}

/** 在 staging/assets 下导入，成功才搬进正式 assets。 */
async function importOne({ found, slot, staging, ffmpeg, roots, onLog }) {
  const stageAssets = join(staging, 'assets')
  mkdirSync(stageAssets, { recursive: true })
  const revision = `materials/inbox/${found.name}`
  if (found.kind === 'rgb-alpha') {
    const result = await importRgbAlphaClip({ id: slot, video: found.file, kpFile: found.kp, assetsDir: stageAssets, step: SHOT_MATERIALS.step, revision, ffmpeg, roots, onLog })
    return { entry: { ...result.entry, source: 'materials' } }
  }
  if (found.kind === 'webp-seq') {
    const result = importWebpSequence({ id: slot, srcDir: found.file, assetsDir: stageAssets, step: webpFiles(found.file).length > 1 ? SHOT_MATERIALS.step : 1, revision, onLog })
    if (result.entry.step === 1) result.entry.fps = SHOT_MATERIALS.fps
    return { entry: { ...result.entry, source: 'materials' } }
  }
  // 不透明视频 / 静图：等比缩进 640 方框、四周透明补边（引擎按方框画）
  const outDir = join(stageAssets, 'pose', slot)
  mkdirSync(outDir, { recursive: true })
  const size = SHOT_MATERIALS.size
  const fit = `scale=${size}:${size}:force_original_aspect_ratio=decrease:flags=lanczos,format=rgba,pad=${size}:${size}:(ow-iw)/2:(oh-ih)/2:color=0x00000000`
  const isVideo = found.kind === 'video'
  const args = ['-y', '-loglevel', 'error', '-i', found.file]
  if (isVideo) args.push('-vf', `select='not(mod(n\\,${SHOT_MATERIALS.step}))',${fit}`, '-vsync', '0', '-start_number', '0')
  else args.push('-vf', fit, '-frames:v', '1', '-start_number', '0')
  args.push('-c:v', 'libwebp', '-quality', String(ASSET_IMPORT.websQuality), '-pix_fmt', 'yuva420p', join(outDir, '%03d.webp'))
  const run = await runProcess({ file: ffmpeg, args, roots, timeoutMs: 20 * 60 * 1000 })
  if (run.code !== 0) throw new Error(`ffmpeg 转换失败：${String(run.stderr ?? '').trim().slice(-300) || `退出码 ${run.code}`}`)
  const frames = webpFiles(outDir).length
  if (frames === 0) throw new Error('ffmpeg 没产出任何帧')
  const box = await opaqueBox(found.file, ffmpeg, roots)
  return {
    entry: {
      frames,
      fps: isVideo ? SHOT_MATERIALS.fps / SHOT_MATERIALS.step : SHOT_MATERIALS.fps,
      step: isVideo ? SHOT_MATERIALS.step : 1,
      box,
      revision,
      opaque: true,
      source: 'materials',
    },
  }
}

/** 不透明素材等比放进方框后的外框（0..1）。 */
async function opaqueBox(file, ffmpeg, roots) {
  try {
    const probe = await runProcess({ file: ffmpeg, args: ['-hide_banner', '-i', file], roots, timeoutMs: 60000 })
    const match = String(probe.stderr ?? '').match(/Video:.*?(\d{2,5})x(\d{2,5})/)
    if (!match) return [0, 0, 1, 1]
    const w = Number(match[1])
    const h = Number(match[2])
    const r4 = (v) => Math.round(v * 10000) / 10000
    if (w >= h) {
      const k = h / w
      return [0, r4((1 - k) / 2), 1, r4((1 + k) / 2)]
    }
    const k = w / h
    return [r4((1 - k) / 2), 0, r4((1 + k) / 2), 1]
  } catch {
    return [0, 0, 1, 1]
  }
}

/** staging 里的 pose/<slot>（+ kp）搬进正式 assets，再改 pose.json（只动这一条）。 */
function commitImport(assetsDir, staging, slot, entry) {
  const stageAssets = join(staging, 'assets')
  const from = join(stageAssets, 'pose', slot)
  if (!existsSync(from)) throw new Error('导入没产出帧目录')
  mkdirSync(join(assetsDir, 'pose'), { recursive: true })
  const target = join(assetsDir, 'pose', slot)
  // 先读 pose.json，读坏了就停（不覆盖别人的条目）
  const poseFile = join(assetsDir, 'pose.json')
  let doc = { actions: {} }
  if (existsSync(poseFile)) {
    doc = readJson(poseFile, null)
    if (!doc || typeof doc !== 'object') throw new Error('assets/pose.json 读不了，没动它；先修好再刷新')
    if (!doc.actions) doc.actions = {}
  }
  const old = `${target}.old-${Date.now()}`
  if (existsSync(target)) renameSync(target, old)
  try {
    try {
      renameSync(from, target)
    } catch {
      cpSync(from, target, { recursive: true })
    }
  } catch (cause) {
    if (existsSync(old)) renameSync(old, target)
    throw cause
  }
  rmSync(old, { recursive: true, force: true })
  const kpStage = join(stageAssets, `kp-${slot}.json`)
  const kpTarget = join(assetsDir, `kp-${slot}.json`)
  if (existsSync(kpStage)) cpSync(kpStage, kpTarget, { force: true })
  doc.actions[slot] = entry
  writeJson(poseFile, doc)
}
