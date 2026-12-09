/**
 * 素材导入（看板 04/05 的正式功能）：把渲染机的**标准交付格式**转成模板可用的
 * `assets/pose/<id>/NNN.webp` + `assets/pose.json`（以及 slots / app / kp）。
 *
 * 输入（以后每一集都走这个格式，Hark 2026-12-08 定）：
 *  - `<id>.rgb-alpha.mp4`：720×1440，**上半 720×720 是 RGB，下半 720×720 是 alpha**
 *  - `index.json` / `manifest.json`：里面的 `sha256` 用来校验，不一致直接停
 *  - 可选 `<id>.kp.json`：像素坐标（top 720×720 RGB 半区），换算成 0..1
 *
 * 输出规则：
 *  - RGB / alpha 还原（alpha ≤ 0.02 视为透明），按 `step` 抽帧（slot 用 2 → 15 fps）
 *  - 缩到 `size=640`，存 WebP q88
 *  - `pose.json`：frames / fps / step / box（所有帧 alpha>20 外框并集，按 720 归一化）/ revision
 *  - 已经抠好的 webp 序列直接拷贝、box 照算（`importWebpSequence`）
 */
import { createHash } from 'node:crypto'
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { runProcess } from './exec.js'
import { formatShanghaiFull } from './time.js'

/** 交付格式与输出规格（写进文档，改这里要同步 HANDOFF）。 */
export const ASSET_IMPORT = Object.freeze({
  sourceWidth: 720,
  sourceHeight: 1440,
  /** 上半 RGB */
  rgbHeight: 720,
  size: 640,
  /** slot 用 2（= 15 fps），其它默认 2 */
  step: 2,
  fps: 30,
  alphaCut: 0.02,
  /** 算 box 时 alpha 门限（0-255） */
  boxAlpha: 20,
  websQuality: 88,
})

/** sha256（十六进制）。 */
export function sha256OfFile(file) {
  const hash = createHash('sha256')
  hash.update(readFileSync(file))
  return hash.digest('hex')
}

/**
 * 校验交付清单里的 sha256。
 *
 * @param {{clips?: {id: string, file: string, sha256?: string}[]}} index
 * @param {string} file 本地文件
 * @param {string} fileName 清单里的文件名
 */
export function verifyAgainstIndex(index, file, fileName) {
  const entry = (index?.clips ?? []).find((clip) => clip.file === fileName)
  if (!entry) return { ok: true, note: '清单里没有这一条，跳过校验' }
  if (!entry.sha256) return { ok: true, note: '清单没有 sha256，跳过校验' }
  const actual = sha256OfFile(file)
  return { ok: actual === entry.sha256, expected: entry.sha256, actual, entry }
}

/**
 * 导入一个 RGB-alpha 视频为一个 pose 序列。
 *
 * @param {object} options
 * @param {string} options.id 目标 id（写进 pose.json 的 key）
 * @param {string} options.video 本地 mp4
 * @param {string} options.assetsDir 目标 assets 目录
 * @param {string} [options.kpFile] keypoints json
 * @param {string} [options.revision] 来源描述（分支+commit+文件名）
 * @param {number} [options.step]
 * @param {number} [options.startFrame] 起始源帧（库动作按 (start, count, step) 取段）
 * @param {number} [options.count] 取多少帧（与 step 一起决定结束帧）
 * @param {boolean} [options.hands] 是否算支撑手位置（移植 prep_assets.py 的 skin()/hands()）
 * @param {string} [options.ffmpeg]
 * @param {any} [options.roots]
 * @param {(line: string) => void} [options.onLog]
 */
export async function importRgbAlphaClip(options) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const spec = ASSET_IMPORT
  const step = Number(options.step) || spec.step
  const startFrame = Number.isFinite(options.startFrame) ? Math.max(0, Math.round(options.startFrame)) : null
  const count = Number.isFinite(options.count) ? Math.max(1, Math.round(options.count)) : null
  const outDir = join(options.assetsDir, 'pose', options.id)
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })

  options.onLog?.(
    `[${options.id}] 还原 RGB/alpha → 抽帧（step=${step}${startFrame !== null ? `，start=${startFrame}，count=${count}` : ''}）→ ${spec.size}px WebP q${spec.websQuality}`,
  )
  // 库动作按 (start, count, step) 取段；没给 start 就整段每 step 帧取一帧
  const selectExpr = startFrame === null
    ? `not(mod(n\\,${step}))`
    : `between(n\\,${startFrame}\\,${startFrame + count * step - 1})*not(mod(n-${startFrame}\\,${step}))`
  // 注意：filter_complex 里每一段都要用标签连起来，否则 select 接不到 alphamerge 的输出
  const filter = [
    '[0:v]split=2[top][bottom]',
    `[top]crop=${spec.sourceWidth}:${spec.rgbHeight}:0:0[rgb]`,
    `[bottom]crop=${spec.sourceWidth}:${spec.rgbHeight}:0:${spec.rgbHeight}[lum]`,
    '[rgb][lum]alphamerge[merged]',
    `[merged]select='${selectExpr}'[picked]`,
    `[picked]scale=${spec.size}:${spec.size}:flags=lanczos[out]`,
  ].join(';')
  const encode = await runProcess({
    file: ffmpeg,
    args: [
      '-y', '-loglevel', 'error',
      '-i', options.video,
      '-filter_complex', filter,
      '-map', '[out]',
      '-vsync', '0',
      // 模板按 000.webp 起索引；ffmpeg image2 默认从 001 开始，必须显式从 0 起
      '-start_number', '0',
      '-c:v', 'libwebp',
      '-quality', String(spec.websQuality),
      '-pix_fmt', 'yuva420p',
      join(outDir, '%03d.webp'),
    ],
    roots: options.roots,
    timeoutMs: 30 * 60 * 1000,
  })
  if (encode.code !== 0) throw new Error(`[${options.id}] 转 WebP 失败：${String(encode.stderr).slice(-300)}`)

  const frames = readdirSync(outDir).filter((file) => file.endsWith('.webp')).length
  if (frames === 0) throw new Error(`[${options.id}] 没产出任何帧`)

  const box = await computeAlphaBox(options.video, ffmpeg, options.roots, options.onLog)
  const kp = options.kpFile ? convertKeypoints(options.kpFile, options.id) : null
  if (kp) {
    writeJson(join(options.assetsDir, `kp-${options.id}.json`), kp)
  }
  const hands = options.hands ? await computeHands(options.video, ffmpeg, filter, options.roots, frames, options.onLog) : null

  return {
    id: options.id,
    entry: {
      frames,
      fps: spec.fps / step,
      step,
      box,
      revision: options.revision ?? '',
      ...(hands ? { hands } : {}),
    },
    kp: kp ? { joints: kp.joints.length, frames: kp.frames.length } : null,
    dir: outDir,
  }
}

/**
 * 算每帧的「支撑手」位置（移植 Hark 的 prep_assets.py：skin() + hands()，阈值不改）。
 *
 * 做法：用与抽帧完全相同的 filter 再跑一遍 ffmpeg，输出 rawvideo RGBA，在 JS 里判像素：
 *  - skin: r>180, g>140, b>110, 30<r-b<100, 8<g-b<45, 15<r-g<60
 *  - 只留下 alpha>200 的皮肤像素；没到 20 个就当这帧没有手
 *  - 取最底部 5% 的像素，按最大 x 间隙分成左右两簇，各簇 ≥6 个点就算一只手
 *  - 手位 = [mean(x)/640, (min(y) - 640*0.012)/640]
 *
 * @param {string} video
 * @param {string} ffmpeg
 * @param {string} filter 与抽帧相同的 filter_complex
 * @param {any} roots
 * @param {number} expectFrames
 * @param {(line: string) => void} [onLog]
 */
export async function computeHands(video, ffmpeg, filter, roots, expectFrames, onLog) {
  const SIZE = ASSET_IMPORT.size
  const dir = join(ASSET_IMPORT_TMP_ROOT(), 'hands')
  mkdirSync(dir, { recursive: true })
  const rawFile = join(dir, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.raw`)
  try {
    const pass = await runProcess({
      file: ffmpeg,
      args: [
        '-y', '-loglevel', 'error',
        '-i', video,
        '-filter_complex', filter.replace(`scale=${SIZE}:${SIZE}:flags=lanczos[out]`, `scale=${SIZE}:${SIZE}:flags=lanczos[out]`),
        '-map', '[out]',
        '-vsync', '0',
        '-f', 'rawvideo',
        '-pix_fmt', 'rgba',
        rawFile,
      ],
      roots,
      timeoutMs: 30 * 60 * 1000,
    })
    if (pass.code !== 0) {
      onLog?.('⚠️ hands 原始帧提取失败，hands 用空数组')
      return []
    }
    const buffer = readFileSync(rawFile)
    const frameBytes = SIZE * SIZE * 4
    const total = Math.floor(buffer.length / frameBytes)
    if (total === 0) return []
    /** @type {number[][]} */
    const out = []
    for (let frame = 0; frame < Math.min(total, expectFrames); frame += 1) {
      out.push(handsOfFrame(buffer, frame * frameBytes, SIZE))
    }
    return out
  } finally {
    rmSync(rawFile, { force: true })
  }
}

/** 放在 E 盘临时根下（避免往 C 盘写）。 */
function ASSET_IMPORT_TMP_ROOT() {
  const base = process.env.VWB_TMP_DIR || join(process.cwd(), '.vwb-tmp')
  return join(base, 'asset-import')
}

/** 单帧 hands（见 computeHands 的文档）。 */
export function handsOfFrame(buffer, offset, size) {
  const xs = []
  const ys = []
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = offset + (y * size + x) * 4
      const r = buffer[i]
      const g = buffer[i + 1]
      const b = buffer[i + 2]
      const a = buffer[i + 3]
      if (a > 200 && r > 180 && g > 140 && b > 110
        && (r - b) > 30 && (r - b) < 100
        && (g - b) > 8 && (g - b) < 45
        && (r - g) > 15 && (r - g) < 60) {
        xs.push(x)
        ys.push(y)
      }
    }
  }
  if (ys.length < 20) return []
  const ymax = Math.max(...ys)
  const threshold = ymax - size * 0.05
  /** @type {[number, number][]} */
  const bottom = []
  for (let i = 0; i < ys.length; i += 1) if (ys[i] > threshold) bottom.push([xs[i], ys[i]])
  bottom.sort((a, b) => a[0] - b[0])
  /** @type {[number, number][][]} */
  let groups = [bottom]
  let maxGap = 0
  let gapIndex = -1
  for (let i = 1; i < bottom.length; i += 1) {
    const gap = bottom[i][0] - bottom[i - 1][0]
    if (gap > maxGap) {
      maxGap = gap
      gapIndex = i
    }
  }
  if (maxGap > size * 0.04 && gapIndex > 0) groups = [bottom.slice(0, gapIndex), bottom.slice(gapIndex)]
  /** @type {number[][]} */
  const out = []
  for (const group of groups) {
    if (group.length < 6) continue
    const meanX = group.reduce((sum, point) => sum + point[0], 0) / group.length
    const minY = group.reduce((min, point) => Math.min(min, point[1]), Number.POSITIVE_INFINITY)
    out.push([round4(meanX / size), round4((minY - size * 0.012) / size)])
  }
  return out
}

/**
 * 算 alpha 外框：取所有帧 alpha>20 的包围盒并集，按源图 720 归一化。
 *
 * 用 ffmpeg 的 `bbox` 滤镜在 alpha 半区上逐帧量，再求并集（不用把帧读进内存）。
 *
 * @param {string} video
 * @param {string} ffmpeg
 * @param {any} roots
 * @param {(line: string) => void} [onLog]
 * @returns {Promise<number[]>} [x0, y0, x1, y1]（0..1）
 */
export async function computeAlphaBox(video, ffmpeg, roots, onLog) {
  const result = await runProcess({
    file: ffmpeg,
    args: [
      '-hide_banner', '-nostats', '-loglevel', 'info',
      '-i', video,
      '-vf', `crop=${ASSET_IMPORT.sourceWidth}:${ASSET_IMPORT.rgbHeight}:0:${ASSET_IMPORT.rgbHeight},bbox=min_val=${ASSET_IMPORT.boxAlpha}`,
      '-f', 'null', '-',
    ],
    roots,
    timeoutMs: 30 * 60 * 1000,
  })
  const text = `${result.stderr ?? ''}`
  const boxes = [...text.matchAll(/x1:(-?\d+)\s+x2:(-?\d+)\s+y1:(-?\d+)\s+y2:(-?\d+)/g)].map((match) => ({
    x1: Number(match[1]),
    x2: Number(match[2]),
    y1: Number(match[3]),
    y2: Number(match[4]),
  }))
  if (boxes.length === 0) {
    onLog?.('⚠️ bbox 没量到（可能全透明），box 用整帧')
    return [0, 0, 1, 1]
  }
  const width = ASSET_IMPORT.sourceWidth
  const height = ASSET_IMPORT.rgbHeight
  const union = boxes.reduce(
    (acc, box) => ({
      x1: Math.min(acc.x1, box.x1),
      x2: Math.max(acc.x2, box.x2),
      y1: Math.min(acc.y1, box.y1),
      y2: Math.max(acc.y2, box.y2),
    }),
    { x1: Number.POSITIVE_INFINITY, x2: 0, y1: Number.POSITIVE_INFINITY, y2: 0 },
  )
  return [
    round4(Math.max(0, union.x1) / width),
    round4(Math.max(0, union.y1) / height),
    round4(Math.min(width, union.x2) / width),
    round4(Math.min(height, union.y2) / height),
  ]
}

/**
 * 把交付的 `<id>.kp.json` 转成模板格式：`{ joints: [名字], frames: [[[x,y], ...]] }`，坐标 0..1。
 *
 * @param {string} kpFile
 * @param {string} id
 */
export function convertKeypoints(kpFile, id) {
  const raw = readJson(kpFile, null)
  if (!raw || !Array.isArray(raw.frames)) throw new Error(`[${id}] keypoints 格式不认识：${kpFile}`)
  const imageSize = Array.isArray(raw.imageSize) ? raw.imageSize : [ASSET_IMPORT.sourceWidth, ASSET_IMPORT.rgbHeight]
  const [width, height] = imageSize
  // 交付格式 joints 是"本 clip 用到的关节名数组"，frames[i].kp 是 {关节名: [x,y]}
  const joints = Array.isArray(raw.joints) ? raw.joints.map((item) => (typeof item === 'string' ? item : item?.name)) : []
  const frames = raw.frames.map((frame) => {
    const map = frame?.kp ?? frame ?? {}
    return joints.map((joint) => {
      const point = map[joint]
      if (!Array.isArray(point) || point.length < 2) return null
      return [round4(point[0] / width), round4(point[1] / height)]
    })
  })
  return {
    joints,
    frames,
    source: {
      format: raw.format ?? '',
      clip: raw.clip ?? id,
      fps: raw.fps ?? ASSET_IMPORT.fps,
      framesCount: raw.frames_count ?? frames.length,
      coords: raw.coords ?? '',
    },
  }
}

/**
 * 直接导入"已抠好的 webp 序列"（frog / handstand / sidehold / thomas 这种）。
 *
 * @param {{id: string, srcDir: string, assetsDir: string, step?: number, revision?: string, onLog?: (line: string) => void}} options
 */
export function importWebpSequence(options) {
  const spec = ASSET_IMPORT
  if (!existsSync(options.srcDir)) throw new Error(`[${options.id}] 序列目录不存在：${options.srcDir}`)
  const files = readdirSync(options.srcDir).filter((file) => /\.(webp|png)$/i.test(file)).sort()
  if (files.length === 0) throw new Error(`[${options.id}] 序列目录里没有图：${options.srcDir}`)
  const outDir = join(options.assetsDir, 'pose', options.id)
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })
  const step = Number(options.step) || spec.step
  const kept = files.filter((file, index) => index % step === 0)
  kept.forEach((file, index) => {
    cpSync(join(options.srcDir, file), join(outDir, `${String(index).padStart(3, '0')}.webp`))
  })
  options.onLog?.(`[${options.id}] 拷贝序列 ${kept.length} 帧（step=${step}）`)
  return {
    id: options.id,
    entry: {
      frames: kept.length,
      fps: spec.fps / step,
      step,
      // 已抠好的序列没有 alpha 通道可量（webp 里是透明像素），box 先给整帧，后面用模板渲一帧校准
      box: [0, 0, 1, 1],
      revision: options.revision ?? '',
      boxFrom: 'sequence-default',
    },
    dir: outDir,
  }
}

/**
 * 把一批导入结果写进 `assets/pose.json`（合并，不覆盖别的 id）。
 *
 * @param {string} assetsDir
 * @param {{id: string, entry: object}[]} results
 */
export function updatePoseManifest(assetsDir, results) {
  const file = join(assetsDir, 'pose.json')
  const current = readJson(file, null) ?? { actions: {} }
  if (!current.actions) current.actions = {}
  for (const result of results) current.actions[result.id] = result.entry
  writeJson(file, current)
  return current
}

/**
 * 把 slot 别名写进 `slots.json` 并在 `pose/` 下建同名目录（模板按 id 找 `pose/<id>/NNN.webp`）。
 *
 * @param {string} assetsDir
 * @param {Record<string, string>} aliases slot 名 → 已导入的 pose id
 */
export function linkSlots(assetsDir, aliases) {
  const poseJson = readJson(join(assetsDir, 'pose.json'), { actions: {} })
  const slots = readJson(join(assetsDir, 'slots.json'), {}) ?? {}
  for (const [slotId, sourceId] of Object.entries(aliases ?? {})) {
    const source = poseJson.actions?.[sourceId]
    if (!source) continue
    const sourceDir = join(assetsDir, 'pose', sourceId)
    const targetDir = join(assetsDir, 'pose', slotId)
    rmSync(targetDir, { recursive: true, force: true })
    cpSync(sourceDir, targetDir, { recursive: true })
    // 模板的 SLOT 图读的是 assets/slots/<slot>/NNN.webp（与 pose 目录分开）
    const slotDir = join(assetsDir, 'slots', slotId)
    rmSync(slotDir, { recursive: true, force: true })
    cpSync(sourceDir, slotDir, { recursive: true })
    poseJson.actions[slotId] = { ...source, slotOf: sourceId }
    slots[slotId] = { frames: source.frames, step: source.step ?? ASSET_IMPORT.step, slotOf: sourceId }
  }
  writeJson(join(assetsDir, 'pose.json'), poseJson)
  writeJson(join(assetsDir, 'slots.json'), slots)
  return { pose: poseJson, slots }
}

/**
 * 给已导入的 pose 建别名（EP.05 的 episode.json 用 `handstand`/`sidehold`/`frog`，
 * 而 PoseHub 的 id 是 `t-wall-handstand-hold` 这类）。别名表由调用方传入，不写死。
 *
 * @param {string} assetsDir
 * @param {Record<string, string>} aliases 别名 → 已导入的 pose id
 */
export function linkPoseAliases(assetsDir, aliases) {
  const poseJson = readJson(join(assetsDir, 'pose.json'), { actions: {} })
  const linked = []
  for (const [alias, sourceId] of Object.entries(aliases ?? {})) {
    const source = poseJson.actions?.[sourceId]
    if (!source) throw new Error(`链接别名失败：pose.json 里没有 ${sourceId}`)
    const sourceDir = join(assetsDir, 'pose', sourceId)
    const targetDir = join(assetsDir, 'pose', alias)
    rmSync(targetDir, { recursive: true, force: true })
    cpSync(sourceDir, targetDir, { recursive: true })
    poseJson.actions[alias] = { ...source, aliasOf: sourceId }
    linked.push({ alias, sourceId })
  }
  writeJson(join(assetsDir, 'pose.json'), poseJson)
  return linked
}

/** 导入报告（给 CLI/界面显示 frames + box 清单）。 */
export function renderImportReport(results, meta = {}) {
  const lines = [
    `# 素材导入报告`,
    ``,
    `- 时间：${meta.createdAt ?? formatShanghaiFull()}`,
    `- 来源：${meta.source ?? ''}`,
    `- 目标：${meta.assetsDir ?? ''}`,
    ``,
    `| id | frames | fps | step | box (x0,y0,x1,y1) | revision |`,
    `|---|---|---|---|---|---|`,
  ]
  for (const result of results) {
    lines.push(
      `| ${result.id} | ${result.entry.frames} | ${result.entry.fps} | ${result.entry.step} | ${result.entry.box.map((v) => v.toFixed(3)).join(', ')} | ${result.entry.revision ?? ''} |`,
    )
  }
  lines.push('')
  return lines.join('\n')
}

/** 某 id 的一帧（给"各抽 1 帧拼图"用）。 */
export function poseFrameFile(assetsDir, id, frameIndex = 0) {
  const dir = join(assetsDir, 'pose', id)
  if (!existsSync(dir)) return null
  const files = readdirSync(dir).filter((file) => file.endsWith('.webp')).sort()
  if (files.length === 0) return null
  const index = Math.max(0, Math.min(files.length - 1, Math.round(frameIndex)))
  return join(dir, files[index])
}

/** 目录体积（字节）。 */
export function dirSizeBytes(dir) {
  if (!existsSync(dir)) return 0
  let total = 0
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) total += dirSizeBytes(full)
    else if (statSync(full).isFile()) total += statSync(full).size
  }
  return total
}

function round4(value) {
  return Math.round(Number(value) * 10000) / 10000
}

// ── 从 git 交付目录导入（渲染机标准交付格式）────────────────────────────

import { spawn } from 'node:child_process'
import { closeSync, openSync } from 'node:fs'
import { tmpdir } from 'node:os'

/**
 * 用 `git show <ref>:<path>` 把二进制文件取到本地（不 checkout、不改仓库）。
 * @param {string} repo
 * @param {string} ref
 * @param {string} relPath
 * @param {string} outFile
 */
export function gitShowToFile(repo, ref, relPath, outFile) {
  return new Promise((resolve, reject) => {
    const fd = openSync(outFile, 'w')
    const child = spawn('git', ['-C', repo, 'show', `${ref}:${relPath}`], { stdio: ['ignore', fd, 'pipe'] })
    let stderr = ''
    child.stderr.on('data', (chunk) => {
      stderr += chunk
    })
    child.on('error', (error) => {
      closeSync(fd)
      reject(error)
    })
    child.on('exit', (code) => {
      closeSync(fd)
      if (code === 0) resolve(outFile)
      else reject(new Error(`git show 失败（${relPath}）：${stderr.slice(-300)}`))
    })
  })
}

/**
 * 从渲染机交付目录导入一组 RGB-alpha clip（Hark 2026-12-08 定的正式入口）。
 *
 * @param {object} options
 * @param {string} options.repo 仓库路径
 * @param {string} options.ref 分支或 commit（如 fd841453）
 * @param {string} options.dir 交付目录（如 deliver/ep05-wrist）
 * @param {string} options.assetsDir 目标 assets 目录（写到 TEMPLATE/src/assets 或项目的 src/template/assets）
 * @param {string[]} [options.ids] 只导入这些 id；不传=清单里全部
 * @param {Record<string,string>} [options.slotAliases] slot 名 → 交付 id（如 hook-handstand → intro-handstand-A）
 * @param {boolean} [options.withKp] 是否同时转换 kp json（默认 true）
 * @param {number} [options.step]
 * @param {string} [options.ffmpeg]
 * @param {any} [options.roots]
 * @param {string} [options.stagingDir] 临时目录（默认系统 tmp，注意 C 盘；建议传 E 盘路径）
 * @param {(line: string) => void} [options.onLog]
 */
export async function importDeliveryClips(options) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const assetsDir = options.assetsDir
  if (!assetsDir) throw new Error('缺少目标 assets 目录（assetsDir）')
  mkdirSync(assetsDir, { recursive: true })
  const staging = options.stagingDir ?? join(tmpdir(), 'vwb-asset-import')
  mkdirSync(staging, { recursive: true })

  // 交付清单里的 sha256（有就校验）
  let index = { clips: [] }
  const indexFile = join(staging, 'index.json')
  try {
    await gitShowToFile(options.repo, options.ref, `${options.dir}/index.json`, indexFile)
    index = readJson(indexFile, { clips: [] })
  } catch {
    try {
      await gitShowToFile(options.repo, options.ref, `${options.dir}/manifest.json`, indexFile)
      index = readJson(indexFile, { clips: [] })
    } catch {
      index = { clips: [] }
    }
  }
  const clips = Array.isArray(index?.clips) ? index.clips : []
  /** 交付清单里的文件名 → 元数据 */
  const byFile = new Map(clips.map((clip) => [clip.file, clip]))
  const ids = options.ids?.length
    ? options.ids
    : clips
        .map((clip) => String(clip.file ?? '').replace(/\.rgb-alpha\.mp4$/, ''))
        .filter(Boolean)

  /** @type {{id: string, entry: any, dir: string, frames: number}[]} */
  const results = []
  for (const id of ids) {
    const fileName = `${id}.rgb-alpha.mp4`
    const kpName = `${id}.kp.json`
    const meta = byFile.get(fileName)
    if (meta && Array.isArray(meta.size) && (meta.size[0] !== ASSET_IMPORT.sourceWidth || meta.size[1] !== ASSET_IMPORT.sourceHeight)) {
      throw new Error(`[${id}] 尺寸不对：清单写 ${meta.size.join('×')}，导入器只认 ${ASSET_IMPORT.sourceWidth}×${ASSET_IMPORT.sourceHeight}`)
    }
    const videoFile = join(staging, `${id}.mp4`)
    await gitShowToFile(options.repo, options.ref, `${options.dir}/${fileName}`, videoFile)
    const verify = verifyAgainstIndex(index, videoFile, fileName)
    if (!verify.ok) {
      throw new Error(`[${id}] sha256 不一致，已停下：期望 ${verify.expected}，实际 ${verify.actual}`)
    }
    let kpFile = null
    if (options.withKp !== false) {
      try {
        kpFile = join(staging, `${id}.kp.json`)
        await gitShowToFile(options.repo, options.ref, `${options.dir}/${kpName}`, kpFile)
      } catch {
        kpFile = null
      }
    }
    const revision = `${options.repoName ?? 'delivery'} ${options.ref} ${options.dir}/${fileName}`
    const result = await importRgbAlphaClip({
      id,
      video: videoFile,
      kpFile,
      assetsDir,
      step: options.step,
      revision,
      ffmpeg,
      roots: options.roots,
      onLog: options.onLog,
    })
    results.push(result)
    options.onLog?.(`[${id}] ✓ ${result.entry.frames} 帧 · box ${result.entry.box.map((v) => v.toFixed(3)).join(', ')}${result.kp ? ` · kp ${result.kp.frames}×${result.kp.joints}` : ''}`)
    rmSync(videoFile, { force: true })
  }

  const pose = updatePoseManifest(assetsDir, results)
  let slots = null
  if (options.slotAliases && Object.keys(options.slotAliases).length) {
    const linked = linkSlots(assetsDir, options.slotAliases)
    slots = linked.slots
    options.onLog?.(`slot 别名：${Object.entries(options.slotAliases).map(([slot, id]) => `${slot}→${id}`).join('、')}`)
  }
  const report = {
    createdAt: formatShanghaiFull(),
    source: `${options.repo} ${options.ref} ${options.dir}`,
    assetsDir,
    clips: results.map((result) => ({ id: result.id, ...result.entry, kp: result.kp })),
    slots,
    bytes: dirSizeBytes(assetsDir),
  }
  return { results, pose, slots, report, assetsDir }
}
