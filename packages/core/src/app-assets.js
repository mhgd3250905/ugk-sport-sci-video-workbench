/**
 * app 手部动画（Wrist Trainer 的 flex / ext）——照 Hark 的 `prep_assets.py::wrist_clips()` 移植。
 *
 * 输入：ugk-wrist 仓库里的 `assets/videos/wrist_flexion.mp4` / `wrist_extension.mp4`（用 git show 取）
 * 处理：每 2 帧取 1（15 fps）→ 绿幕抠像（二次曲面拟合背景 + 距离阈值 + 3×3 中值）→ WebP q85
 * 输出：`assets/app/<flex|ext>/NNN.webp` + `app.json`（frames / fps / 宽高）
 *
 * 这是 C2 渲染机素材的「app 手部动画」那一路；阈值与 prep_assets.py 完全一致，不自己改。
 */
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson, writeJson } from './atomic.js'
import { runProcess } from './exec.js'
import { gitShowToFile } from './import-assets.js'
import { formatShanghaiFull } from './time.js'

/** app 动画的默认规格（Hark 给的对照值：51 帧 / 15 fps / 960×720）。 */
export const APP_ASSETS = Object.freeze({
  fps: 15,
  step: 2,
  quality: 85,
  expected: Object.freeze({ flex: { frames: 51, width: 960, height: 720 }, ext: { frames: 51, width: 960, height: 720 } }),
})

/**
 * 导入 app 手部动画。
 *
 * @param {object} options
 * @param {string} options.repo ugk-wrist 仓库路径
 * @param {string} options.ref commit（如 1c67233）
 * @param {string} [options.dir] 视频目录（默认 assets/videos）
 * @param {string} options.assetsDir 目标 assets 目录
 * @param {Record<string, string>} [options.clips] 名字 → 文件名（默认 flex=wrist_flexion.mp4 / ext=wrist_extension.mp4）
 * @param {string} [options.stagingDir]
 * @param {string} [options.ffmpeg]
 * @param {any} [options.roots]
 * @param {(line: string) => void} [options.onLog]
 */
export async function importAppClips(options) {
  const ffmpeg = options.ffmpeg ?? 'ffmpeg'
  const dir = options.dir ?? 'assets/videos'
  const step = Number(options.step) || APP_ASSETS.step
  const fps = Number(options.fps) || APP_ASSETS.fps
  const staging = options.stagingDir ?? join(options.assetsDir, '.app-staging')
  mkdirSync(staging, { recursive: true })
  const clips = options.clips ?? { flex: 'wrist_flexion.mp4', ext: 'wrist_extension.mp4' }
  /** @type {Record<string, {frames: number, fps: number, width: number, height: number, revision: string}>} */
  const appJson = readJson(join(options.assetsDir, 'app.json'), {}) ?? {}

  for (const [name, fileName] of Object.entries(clips)) {
    const video = join(staging, `${name}.mp4`)
    await gitShowToFile(options.repo, options.ref, `${dir}/${fileName}`, video)
    if (!existsSync(video) || readFileSync(video).length === 0) throw new Error(`取不到视频：${dir}/${fileName}`)
    options.onLog?.(`[app/${name}] 抽帧（每 ${step} 帧取 1，播放 ${fps} fps）→ 绿幕抠像 → WebP q${APP_ASSETS.quality}`)
    const result = await keyAppClip({ video, name, assetsDir: options.assetsDir, staging, ffmpeg, roots: options.roots, step })
    appJson[name] = {
      frames: result.frames,
      fps,
      width: result.width,
      height: result.height,
      revision: `${options.repoName ?? 'ugk-wrist'} ${options.ref} ${dir}/${fileName}（源 30fps 204 帧，step ${step}，${fps} fps 播放${step === 4 ? '（2 倍速，与 EP.05 一致）' : ''}）`,
      alpha: true,
    }
    options.onLog?.(`[app/${name}] ✓ ${result.frames} 帧 · ${result.width}×${result.height} · ${fps} fps`)
    rmSync(video, { force: true })
  }

  writeJson(join(options.assetsDir, 'app.json'), appJson)
  return { appJson, createdAt: formatShanghaiFull() }
}

/**
 * 单条 app 视频：抽帧 → 背景建模 → 抠像 → 写 webp 序列。
 *
 * @param {{video: string, name: string, assetsDir: string, staging: string, ffmpeg: string, roots?: any}} options
 */
async function keyAppClip(options) {
  const { video, name, assetsDir, staging, ffmpeg } = options
  const step = Number(options.step) || APP_ASSETS.step
  const probe = await runProcess({
    file: ffmpeg,
    args: ['-hide_banner', '-i', video],
    roots: options.roots,
    timeoutMs: 60 * 1000,
  })
  const size = /(\d{2,5})x(\d{2,5})/.exec(String(probe.stderr))
  if (!size) throw new Error(`[app/${name}] 读不出视频尺寸`)
  const width = Number(size[1])
  const height = Number(size[2])
  const frameBytes = width * height * 3

  const rawFile = join(staging, `${name}.rgb.raw`)
  const extract = await runProcess({
    file: ffmpeg,
    args: [
      '-y', '-loglevel', 'error',
      '-i', video,
      '-vf', `select=not(mod(n\\,${step}))`,
      '-vsync', '0',
      '-f', 'rawvideo',
      '-pix_fmt', 'rgb24',
      rawFile,
    ],
    roots: options.roots,
    timeoutMs: 10 * 60 * 1000,
  })
  if (extract.code !== 0) throw new Error(`[app/${name}] 抽帧失败：${String(extract.stderr).slice(-300)}`)
  const rgb = readFileSync(rawFile)
  const frames = Math.floor(rgb.length / frameBytes)
  if (frames === 0) throw new Error(`[app/${name}] 没有帧`)

  const rgba = Buffer.alloc(frames * width * height * 4)
  for (let frame = 0; frame < frames; frame += 1) {
    const base = frame * frameBytes
    const outBase = frame * width * height * 4
    const alpha = keyFrameAlpha(rgb, base, width, height)
    for (let i = 0; i < width * height; i += 1) {
      rgba[outBase + i * 4] = rgb[base + i * 3]
      rgba[outBase + i * 4 + 1] = rgb[base + i * 3 + 1]
      rgba[outBase + i * 4 + 2] = rgb[base + i * 3 + 2]
      rgba[outBase + i * 4 + 3] = alpha[i]
    }
  }
  const rgbaFile = join(staging, `${name}.rgba.raw`)
  writeFileSync(rgbaFile, rgba)

  const outDir = join(assetsDir, 'app', name)
  rmSync(outDir, { recursive: true, force: true })
  mkdirSync(outDir, { recursive: true })
  const encode = await runProcess({
    file: ffmpeg,
    args: [
      '-y', '-loglevel', 'error',
      '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${width}x${height}`, '-r', String(options.fps ?? APP_ASSETS.fps),
      '-i', rgbaFile,
      '-c:v', 'libwebp',
      '-quality', String(APP_ASSETS.quality),
      '-pix_fmt', 'yuva420p',
      '-start_number', '0',
      join(outDir, '%03d.webp'),
    ],
    roots: options.roots,
    timeoutMs: 10 * 60 * 1000,
  })
  if (encode.code !== 0) throw new Error(`[app/${name}] 编码 webp 失败：${String(encode.stderr).slice(-300)}`)
  rmSync(rawFile, { force: true })
  rmSync(rgbaFile, { force: true })
  return { frames, width, height }
}

/**
 * 单帧绿幕抠像：二次曲面拟合背景 → 距离 → alpha → 3×3 中值。
 * 与 prep_assets.py 的 wrist_clips() 完全对应（阈值不改）。
 *
 * @param {Buffer} rgb
 * @param {number} base
 * @param {number} width
 * @param {number} height
 * @returns {Buffer} 每像素 alpha（0-255）
 */
export function keyFrameAlpha(rgb, base, width, height) {
  // 1) 背景候选（暗绿偏色）；前 8 行/列强制当背景（对应 bgm[:8]=True / bgm[:,:8]=True）
  const samples = []
  const isBackdrop = (x, y) => {
    if (y < 8 || x < 8) return true
    const i = base + (y * width + x) * 3
    const r = rgb[i]
    const g = rgb[i + 1]
    const b = rgb[i + 2]
    return (g - r) > 8 && (g - b) > 4 && g < 80 && r < 60
  }
  // 每 7 个背景像素取一个（对应 sel_idx = nonzero(sel)[::7]）
  let seen = 0
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (!isBackdrop(x, y)) continue
      if (seen % 7 === 0) samples.push([x / width, y / height, y * width + x])
      seen += 1
    }
  }
  const coef = fitQuadratic(samples, rgb, base)
  // 2) 背景图 + 距离 + alpha
  const alpha = Buffer.alloc(width * height)
  const raw = new Float64Array(width * height)
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const px = x / width
      const py = y / height
      const features = [1, px, py, px * px, py * py, (x * y) / (width * height)]
      const index = y * width + x
      const i = base + index * 3
      let dist = 0
      for (let c = 0; c < 3; c += 1) {
        let bg = 0
        for (let k = 0; k < 6; k += 1) bg += features[k] * coef[k][c]
        dist += Math.abs(rgb[i + c] - bg)
      }
      raw[index] = Math.max(0, Math.min(1, (dist - 12) / 26))
    }
  }
  // 3) 3×3 中值
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const values = []
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = Math.min(width - 1, Math.max(0, x + dx))
          const ny = Math.min(height - 1, Math.max(0, y + dy))
          values.push(raw[ny * width + nx])
        }
      }
      values.sort((a, b) => a - b)
      alpha[y * width + x] = Math.round(values[4] * 255)
    }
  }
  return alpha
}

/**
 * 最小二乘拟合：features(6) → RGB(3)。用正规方程 + 高斯消元，不引第三方库。
 *
 * @param {number[][]} samples [px, py, pixelIndex]
 * @param {Buffer} rgb
 * @param {number} base
 * @param {number} pixelCount
 */
function fitQuadratic(samples, rgb, base) {
  const size = 6
  const ata = Array.from({ length: size }, () => new Float64Array(size))
  const atb = Array.from({ length: size }, () => new Float64Array(3))
  for (const [px, py, pixelIndex] of samples) {
    const f = [1, px, py, px * px, py * py, px * py]
    const i = base + pixelIndex * 3
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) ata[row][col] += f[row] * f[col]
      atb[row][0] += f[row] * rgb[i]
      atb[row][1] += f[row] * rgb[i + 1]
      atb[row][2] += f[row] * rgb[i + 2]
    }
  }
  const a = ata.map((row) => Array.from(row))
  const b = atb.map((row) => Array.from(row))
  for (let col = 0; col < size; col += 1) {
    let pivot = col
    for (let row = col + 1; row < size; row += 1) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    if (Math.abs(a[pivot][col]) < 1e-9) continue
    ;[a[col], a[pivot]] = [a[pivot], a[col]]
    ;[b[col], b[pivot]] = [b[pivot], b[col]]
    const div = a[col][col]
    for (let j = col; j < size; j += 1) a[col][j] /= div
    for (let c = 0; c < 3; c += 1) b[col][c] /= div
    for (let row = 0; row < size; row += 1) {
      if (row === col) continue
      const factor = a[row][col]
      if (factor === 0) continue
      for (let j = col; j < size; j += 1) a[row][j] -= factor * a[col][j]
      for (let c = 0; c < 3; c += 1) b[row][c] -= factor * b[col][c]
    }
  }
  return b.map((row) => [row[0], row[1], row[2]])
}
