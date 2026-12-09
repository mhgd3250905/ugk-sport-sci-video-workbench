/**
 * W9 工位检查器：S05-import（建工程与素材导入，自动站）。
 *
 * 逐条实现 `stations/S05-import/STATION.md` §6.1 的机器检查：
 *  lines-exact / stale-keys / sha256 / spec / alpha / file-key / keypoints /
 *  kp-name / box / edges / refit / step / sheet / placeholder-gate / prev-untouched。
 *
 * 口径：
 *  - 自动站：产物在项目里（`media/index.json`、`src/assets/pose/`、`src/lines/zh.json`、
 *    `handoff.json`），也兼容 core 老结构 `assets/pose.json` + `assets/kp-<id>.json`。
 *  - S04 的 `assets.json` 用 `upstreamJson(ctx, 'S04-assets', 'assets.json')` 读，
 *    用来核对 real/占位与 keypoints 要求。
 *  - 上游缺失 → 返回一条 `upstream` fail，不崩。
 */
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { basename, join, relative } from 'node:path'
import { readJson } from '../../atomic.js'
import { runProcess } from '../../exec.js'
import { fail, pass, readOut, summarize, upstreamJson, warn } from './_shared.js'

export const stationId = 'S05-import'

const KEY_SCAN_EXTS = new Set(['.py', '.js', '.mjs', '.cjs', '.json', '.html', '.htm', '.css', '.txt', '.md'])
const STALE_PATTERNS = [
  { re: /S\[['"]([\w-]+)['"]\]/g, label: 'S[键]' },
  { re: /B\[['"]([\w-]+)['"]\]/g, label: 'B[键]' },
  { re: /key\s*===?\s*['"]([\w-]+)['"]/g, label: 'key===' },
  { re: /scene\w*\(t,\s*['"]([\w-]+)['"]\)/g, label: 'scene(t,键)' },
  { re: /(?:LEAD|TAIL|MINAFTER)\s*=\s*\{([\s\S]*?)\n\}/g, label: 'LEAD/TAIL/MINAFTER' },
  { re: /"(?:LEAD|TAIL|MINAFTER)"\s*:\s*\{([^{}]*)\}/g, label: 'LEAD/TAIL/MINAFTER(json)' },
]

function textOf(file) {
  try {
    return existsSync(file) ? readFileSync(file, 'utf8') : null
  } catch {
    return null
  }
}

function sha256OfFile(file) {
  try {
    return createHash('sha256').update(readFileSync(file)).digest('hex')
  } catch {
    return null
  }
}

function walkFiles(root, options = {}) {
  const maxDepth = options.maxDepth ?? 6
  const filter = options.filter ?? (() => true)
  const skip = new Set(options.skip ?? ['node_modules', '.git', '__pycache__', 'voice', 'stages', 'stations'])
  const files = []
  const walk = (dir, depth) => {
    if (depth > maxDepth) return
    let entries
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const entry of entries) {
      const full = join(dir, entry.name)
      if (entry.isDirectory()) {
        if (skip.has(entry.name) || entry.name.startsWith('.')) continue
        walk(full, depth + 1)
      } else if (filter(full)) {
        files.push(full)
      }
    }
  }
  if (existsSync(root)) walk(root, 0)
  return files
}

/** media/index.json 与 assets/pose.json 归一成 clips。 */
function normalizeClips(indexDoc, poseDoc) {
  const clips = []
  if (indexDoc) {
    const raw = Array.isArray(indexDoc.clips)
      ? indexDoc.clips
      : indexDoc.items && typeof indexDoc.items === 'object'
        ? Object.entries(indexDoc.items).map(([id, item]) => ({ id, ...item }))
        : []
    for (const clip of raw) if (clip && clip.id) clips.push({ ...clip, id: String(clip.id), _from: 'index' })
  }
  if (clips.length === 0 && poseDoc?.actions && typeof poseDoc.actions === 'object') {
    for (const [id, entry] of Object.entries(poseDoc.actions)) {
      clips.push({ id, _from: 'pose', ...entry })
    }
  }
  return clips
}

function isReal(clip) {
  return String(clip?.status ?? 'real') !== 'placeholder'
}

function sourceSizeOf(clip) {
  if (Array.isArray(clip?.size) && clip.size.length >= 2) return clip.size.slice(0, 2).map(Number)
  if (Number.isFinite(Number(clip?.width)) && Number.isFinite(Number(clip?.height))) {
    return [Number(clip.width), Number(clip.height)]
  }
  return null
}

function sourceFpsOf(clip) {
  if (Number.isFinite(Number(clip?.fps))) return Number(clip.fps)
  if (Number.isFinite(Number(clip?.importedFps)) && Number.isFinite(Number(clip?.step))) {
    return Number(clip.importedFps) * Number(clip.step)
  }
  return null
}

/** 找素材视频文件（media/ 或项目根）。 */
function mediaFileOf(project, clip) {
  const file = String(clip?.file ?? '')
  const candidates = []
  if (file) {
    candidates.push(join(project.dir, 'media', file), join(project.dir, file))
  }
  return candidates.find((item) => existsSync(item)) ?? null
}

/** 找 keypoints 文件。 */
function keypointsFileOf(ctx, clip) {
  const candidates = []
  const declared = String(clip?.keypoints ?? '')
  if (declared) {
    candidates.push(join(ctx.project.dir, declared), join(ctx.versionDir, declared), join(ctx.project.dir, 'media', declared))
  }
  if (clip?._from === 'pose') candidates.push(join(ctx.project.dir, 'assets', `kp-${clip.id}.json`))
  return candidates.find((item) => existsSync(item)) ?? null
}

/** 找 0/中/末帧拼图。 */
function sheetFileOf(ctx, clip) {
  const id = String(clip?.id ?? '')
  const candidates = [
    clip?.sheet ? join(ctx.project.dir, String(clip.sheet)) : null,
    clip?.sheet ? join(ctx.versionDir, String(clip.sheet)) : null,
    join(ctx.project.dir, 'out', 'check', 'import', `${id}-sheet.jpg`),
    join(ctx.versionDir, 'out', 'check', 'import', `${id}-sheet.jpg`),
  ].filter(Boolean)
  return candidates.find((item) => existsSync(item)) ?? null
}

/** ffmpeg 量第 0 帧 alpha 半幅均值（0..1，按 limited-range 归一）。 */
async function probeAlphaMean(file) {
  const tmp = join(tmpdir(), `vwb-alpha-${process.pid}-${Date.now()}.gray`)
  try {
    const result = await runProcess({
      file: 'ffmpeg',
      args: [
        '-v', 'error', '-y',
        '-i', file,
        '-vf', "select=eq(n\\,0),crop=iw:ih/2:0:ih/2,format=gray",
        '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'gray',
        tmp,
      ],
      timeoutMs: 8000,
    })
    if (result.code !== 0 || !existsSync(tmp)) return null
    const buffer = readFileSync(tmp)
    if (buffer.length === 0) return null
    let sum = 0
    for (const value of buffer) sum += value
    const mean = sum / buffer.length
    // mp4 是 limited-range（16..235）：黑=0、白=1
    return Math.min(1, Math.max(0, (mean - 16) / 219))
  } catch {
    return null
  } finally {
    try {
      rmSync(tmp, { force: true })
    } catch {
      /* 临时文件删不掉不影响检查 */
    }
  }
}

function refClipsOf(ctx) {
  const refs = []
  for (const rel of ['media/index-delivered.json', 'index-delivered.json']) {
    const doc = readOut(ctx, rel)
    const clips = Array.isArray(doc?.clips) ? doc.clips : []
    for (const clip of clips) if (clip && (clip.file || clip.id)) refs.push(clip)
  }
  return refs
}

export async function runChecks(ctx) {
  const results = []
  const upstreamProblems = []

  const indexDoc = readOut(ctx, 'media/index.json')
  const poseDoc = readOut(ctx, 'assets/pose.json')
  const clips = normalizeClips(indexDoc, poseDoc)
  const assetsDoc = upstreamJson(ctx, 'S04-assets', 'assets.json')
  const script = upstreamJson(ctx, 'S02-script', 'script.json')
  if (!assetsDoc) {
    upstreamProblems.push('S04 的 assets.json（state 里没有通过的 S04-assets 版本，或文件坏了）')
  }
  if (!script) upstreamProblems.push('S02 的 script.json（state 里没有通过的 S02-script 版本，或文件坏了）')
  if (clips.length === 0) {
    results.push(
      fail(
        'spec',
        '没有任何导入产物（media/index.json 与 assets/pose.json 都没有素材）',
        '跑素材导入（vwb posehub import / import-assets），把本节素材取进来',
      ),
    )
  }
  const assetsById = new Map(
    (Array.isArray(assetsDoc?.assets) ? assetsDoc.assets : []).filter((item) => item?.id).map((item) => [String(item.id), item]),
  )
  const realClips = clips.filter(isReal)
  const placeholders = clips.filter((clip) => !isReal(clip))

  // ── lines-exact ─────────────────────────────────────────────────────────
  const linesDoc = readOut(ctx, 'src/lines/zh.json') ?? readOut(ctx, 'lines/zh.json')
  const lines = Array.isArray(linesDoc) ? linesDoc : Array.isArray(linesDoc?.lines) ? linesDoc.lines : null
  if (!lines) {
    results.push(
      fail('lines-exact', '没有 src/lines/zh.json（或 JSON 坏了）', '按卡 §2.1-2 由 script.json 生成 lines/zh.json 再交件'),
    )
  } else if (!script || !Array.isArray(script.lines)) {
    results.push(fail('lines-exact', '找不到上游 script.json，无法核对 lines 是否逐字一致', '先让 S02-script 通过'))
  } else {
    const strip = (value) => String(value ?? '').replace(/[|^]/g, '').trim()
    const diffs = []
    if (lines.length !== script.lines.length) diffs.push(`句数 ${lines.length} ≠ 定稿 ${script.lines.length}`)
    const limit = Math.min(lines.length, script.lines.length)
    for (let index = 0; index < limit; index += 1) {
      const line = lines[index] ?? {}
      const source = script.lines[index] ?? {}
      if (String(line.key ?? '') !== String(source.key ?? '')) {
        diffs.push(`第 ${index} 句 key ${line.key} ≠ ${source.key}`)
        continue
      }
      if (strip(line.text) !== strip(source.text)) diffs.push(`${line.key} 文字与定稿不同`)
    }
    const last = lines[lines.length - 1] ?? {}
    if (String(last.key ?? '') !== 'tag') diffs.push('最后一条不是 tag')
    else if (String(last.text ?? '') !== '') diffs.push('tag 的 text 不是空串')
    else if (Number(last.silent) !== 2.6) diffs.push(`tag silent=${last.silent} ≠ 2.6`)
    results.push(
      diffs.length === 0
        ? pass('lines-exact', `${lines.length} 句与定稿逐字一致，片尾 tag 2.6`)
        : fail('lines-exact', `lines 与定稿不一致：${diffs.slice(0, 6).join('、')}`, 'lines 必须逐字等于定稿（去掉 | ^ 后与 script.json 相同）'),
    )
  }

  // ── stale-keys ──────────────────────────────────────────────────────────
  const currentKeys = new Set()
  for (const key of Array.isArray(indexDoc?.keys) ? indexDoc.keys : []) currentKeys.add(String(key))
  for (const line of lines ?? []) if (line?.key) currentKeys.add(String(line.key))
  for (const line of Array.isArray(script?.lines) ? script.lines : []) if (line?.key) currentKeys.add(String(line.key))
  currentKeys.add('tag')
  if (currentKeys.size <= 1) {
    results.push(warn('stale-keys', '拿不到本期 key 集合（media/index.json.keys 与 lines/zh.json 都空），跳过残留键扫描'))
  } else {
    const scanFiles = []
    const srcRoot = join(ctx.project.dir, 'src')
    for (const file of walkFiles(srcRoot, { filter: (item) => KEY_SCAN_EXTS.has(`.${basename(item).split('.').pop()}`) })) {
      scanFiles.push(file)
    }
    for (const rel of ['timing.json', 'shots.json']) {
      const file = join(ctx.project.dir, rel)
      if (existsSync(file)) scanFiles.push(file)
    }
    const stale = []
    for (const file of scanFiles) {
      const text = textOf(file)
      if (!text || text.length > 2 * 1024 * 1024) continue
      const linesOfFile = text.split(/\r?\n/)
      for (const { re } of STALE_PATTERNS) {
        re.lastIndex = 0
        let match
        while ((match = re.exec(text)) !== null) {
          const captured = match[1] ?? ''
          const keys = captured.includes(':') || /['"]\s*:/.test(captured)
            ? [...captured.matchAll(/['"]([\w-]+)['"]\s*:/g)].map((item) => item[1])
            : [captured]
          const lineNo = text.slice(0, match.index).split(/\r?\n/).length
          for (const key of keys) {
            if (!key || currentKeys.has(key)) continue
            const snippet = linesOfFile[lineNo - 1]?.trim().slice(0, 60) ?? ''
            stale.push({ rel: relative(ctx.project.dir, file).split('\\').join('/'), line: lineNo, key, snippet })
          }
        }
      }
    }
    results.push(
      stale.length === 0
        ? pass('stale-keys', `扫了 ${scanFiles.length} 个文件，没有上期键残留`)
        : fail(
            'stale-keys',
            `${stale.length} 处上期键：${stale
              .slice(0, 6)
              .map((item) => `${item.rel}:${item.line} ${item.key}`)
              .join('、')}`,
            `报错停下改掉（不许静默跳过）：${stale[0]?.rel}:${stale[0]?.line} 还有上期键 ${stale[0]?.key}`,
          ),
    )
  }

  // ── sha256 ──────────────────────────────────────────────────────────────
  const refs = refClipsOf(ctx)
  const shaProblems = []
  let unverified = 0
  for (const clip of realClips) {
    if (clip._from === 'pose') continue
    const sha = String(clip.sha256 ?? '').trim()
    if (!sha) {
      shaProblems.push(`${clip.id}(没有 sha256)`)
      continue
    }
    if (!/^[0-9a-f]{64}$/i.test(sha)) {
      shaProblems.push(`${clip.id}(sha256 不是 64 位十六进制)`)
      continue
    }
    const source = String(clip.shaSource ?? '')
    if (source === 'local') continue // 历史 pack 没官方 sha：本地自算，跳过比对但必须有值
    const ref = refs.find((item) => String(item.file ?? '') === String(clip.file ?? '')) ??
      refs.find((item) => String(item.id ?? '') === String(clip.id ?? ''))
    if (!ref?.sha256) {
      unverified += 1
      continue
    }
    if (sha !== String(ref.sha256)) shaProblems.push(`${clip.id}(sha256 与交付清单不一致)`)
  }
  if (realClips.some((clip) => clip._from === 'pose') && realClips.every((clip) => clip._from === 'pose')) {
    results.push(warn('sha256', '只有 assets/pose.json（老结构，没有 sha256 字段），跳过 sha 比对'))
  } else if (refs.length === 0) {
    results.push(
      shaProblems.length
        ? fail('sha256', `sha256 不合规：${shaProblems.slice(0, 6).join('、')}`, '重新取货，按交付 index.json 记 sha256')
        : warn('sha256', '没有交付清单（index-delivered.json），没法比对来源 sha；本地 sha256 已记录', '把交付原件 index.json 存成 index-delivered.json'),
    )
  } else {
    results.push(
      shaProblems.length === 0
        ? pass('sha256', `${realClips.length} 个 real 素材 sha256 合规${unverified ? `（${unverified} 个本地无来源值）` : ''}`)
        : fail('sha256', `sha 不一致：${shaProblems.slice(0, 6).join('、')}`, '重新取货（sha256 = 交付 index.json 的值）'),
    )
  }

  // ── spec ────────────────────────────────────────────────────────────────
  const specProblems = []
  for (const clip of realClips) {
    if (clip._from === 'pose') {
      const step = Number(clip.step ?? 0)
      const importedFps = Number(clip.fps ?? 0)
      if (!(Number.isFinite(step) && step >= 1)) specProblems.push(`${clip.id}(缺 step)`)
      else if (Math.abs(importedFps * step - 30) > 1e-6) {
        specProblems.push(`${clip.id}(导入帧率 ${importedFps}×step=${step} ≠ 30)`)
      }
      if (!(Number(clip.frames) > 0)) specProblems.push(`${clip.id}(frames 不是正数)`)
      continue
    }
    const size = sourceSizeOf(clip)
    if (!size || size[0] !== 720 || size[1] !== 1440) {
      specProblems.push(`${clip.id}(size=${JSON.stringify(clip.size ?? null)} ≠ [720,1440])`)
    }
    if (sourceFpsOf(clip) !== 30) specProblems.push(`${clip.id}(fps=${clip.fps} ≠ 30)`)
    const frames = Number(clip.frames)
    if (!Number.isInteger(frames) || frames <= 0) {
      specProblems.push(`${clip.id}(frames=${JSON.stringify(clip.frames ?? null)} 不是正整数)`)
    } else {
      const ref = refs.find((item) => String(item.file ?? '') === String(clip.file ?? '')) ??
        refs.find((item) => String(item.id ?? '') === String(clip.id ?? ''))
      if (ref && Number.isFinite(Number(ref.frames)) && Number(ref.frames) !== frames) {
        specProblems.push(`${clip.id}(frames=${frames} ≠ 来源 ${ref.frames})`)
      }
    }
  }
  results.push(
    specProblems.length === 0
      ? pass('spec', `${realClips.length} 个 real 素材 720×1440 / 30fps / 帧数对得上`)
      : fail('spec', `素材规格不对：${specProblems.slice(0, 6).join('、')}`, '素材规格不对，退 S04；720×1440、30fps、frames = 来源 index'),
  )

  // ── alpha ───────────────────────────────────────────────────────────────
  if (realClips.length > 0 && realClips.every((clip) => clip._from === 'pose')) {
    results.push(warn('alpha', '只有 assets/pose.json（已是 WebP 序列），没有 RGB-alpha 源视频可量，跳过 alpha 实测'))
  } else {
    const alphaProblems = []
    const alphaNotes = []
    let probed = 0
    for (const clip of realClips) {
      if (!isReal(clip)) continue
      const recorded = Number(clip.alphaMean)
      if (Number.isFinite(recorded)) {
        if (recorded < 0.02) alphaProblems.push(`${clip.id}(alpha 均值 ${recorded} < 0.02：全黑/没 alpha)`)
        else if (recorded > 0.98) alphaProblems.push(`${clip.id}(alpha 均值 ${recorded} > 0.98：没抠底)`)
        continue
      }
      const file = mediaFileOf(ctx.project, clip)
      if (!file) {
        alphaProblems.push(`${clip.id}(找不到素材视频 ${clip.file ?? '(缺 file)'})`)
        continue
      }
      if (probed >= 8) {
        alphaNotes.push(`${clip.id} 未实测（>8 条，控制检查时长）`)
        continue
      }
      const mean = await probeAlphaMean(file)
      probed += 1
      if (mean === null) {
        alphaNotes.push(`${clip.id} ffmpeg 没量出来`)
        continue
      }
      if (mean < 0.02) alphaProblems.push(`${clip.id}(alpha 均值 ${mean.toFixed(3)} < 0.02：全黑/没 alpha)`)
      else if (mean > 0.98) alphaProblems.push(`${clip.id}(alpha 均值 ${mean.toFixed(3)} > 0.98：没抠底)`)
    }
    results.push(
      alphaProblems.length === 0
        ? pass('alpha', `第 0 帧 alpha 均值都在 0.02–0.98${alphaNotes.length ? `（${alphaNotes.length} 条未量）` : ''}`)
        : fail('alpha', `alpha 不合格：${alphaProblems.slice(0, 6).join('、')}`, '没有 alpha 或没抠底：重导素材（下半 720×720 必须是 alpha 灰度）'),
    )
  }

  // ── file-key ────────────────────────────────────────────────────────────
  const fileSeen = new Map()
  const fileProblems = []
  for (const clip of clips) {
    if (clip._from === 'pose') continue
    if (!isReal(clip)) continue
    const file = String(clip.file ?? '').trim()
    if (!file) {
      fileProblems.push(`${clip.id}(缺 file)`)
      continue
    }
    if (fileSeen.has(file)) fileProblems.push(`${file}（${fileSeen.get(file)} 与 ${clip.id} 重复）`)
    else fileSeen.set(file, clip.id)
  }
  results.push(
    fileProblems.length === 0
      ? pass('file-key', `${fileSeen.size} 个 file 唯一`)
      : fail('file-key', `file 不唯一/缺失：${fileProblems.slice(0, 6).join('、')}`, '按 file 对账去重（A/B 两条 id 可能相同，只靠 file 区分）'),
  )

  // ── keypoints / kp-name ─────────────────────────────────────────────────
  const keypointProblems = []
  const kpNameProblems = []
  let kpChecked = 0
  if (indexDoc) {
    for (const file of walkFiles(join(ctx.project.dir, 'media'), { maxDepth: 5 })) {
      if (basename(file).endsWith('.kp.json')) kpNameProblems.push(relative(ctx.project.dir, file).split('\\').join('/'))
    }
  }
  for (const clip of realClips) {
    const entry = assetsById.get(String(clip.id)) ?? null
    const required = [
      ...new Set([
        ...(Array.isArray(entry?.keypoints) ? entry.keypoints : []),
        ...(Array.isArray(clip.joints) ? clip.joints : []),
      ]),
    ].map(String)
    if (required.length === 0) continue
    const kpFile = keypointsFileOf(ctx, clip)
    if (!kpFile) {
      keypointProblems.push(`${clip.id}(缺 keypoints 文件)`)
      continue
    }
    const doc = readJson(kpFile, null)
    const joints = Array.isArray(doc?.joints) ? doc.joints.map(String) : []
    const frames = Array.isArray(doc?.frames) ? doc.frames : []
    kpChecked += 1
    const missing = required.filter((joint) => !joints.includes(joint))
    if (missing.length) keypointProblems.push(`${clip.id}(缺 ${missing.slice(0, 4).join('/')})`)
    const sourceFrames = clip._from === 'pose' ? null : Number(clip.frames)
    if (sourceFrames && frames.length !== sourceFrames) {
      keypointProblems.push(`${clip.id}(kp frames=${frames.length} ≠ 源帧数 ${sourceFrames})`)
    }
    let outOfRange = 0
    for (const frame of frames) {
      for (const point of Array.isArray(frame) ? frame : []) {
        if (!Array.isArray(point) || point.length < 2) continue
        const [x, y] = point
        if (!(Number(x) >= 0 && Number(x) <= 720 && Number(y) >= 0 && Number(y) <= 720)) outOfRange += 1
      }
    }
    if (outOfRange) keypointProblems.push(`${clip.id}(${outOfRange} 个坐标不在 0..720)`)
  }
  results.push(
    keypointProblems.length === 0
      ? pass('keypoints', kpChecked ? `${kpChecked} 个素材 keypoints 齐、帧数对、坐标在 0..720` : '没有要 keypoints 的素材')
      : fail('keypoints', `keypoints 不合格：${keypointProblems.slice(0, 6).join('、')}`, '补 <joint> 或修帧数/坐标（px，坐标系 = 上半 720×720 RGB）'),
  )
  results.push(
    kpNameProblems.length === 0
      ? pass('kp-name', 'media 目录没有 *.kp.json')
      : fail('kp-name', `还剩 *.kp.json：${kpNameProblems.slice(0, 4).join('、')}`, '改名 <id>.keypoints.json（prep_assets 只认这个名）'),
  )

  // ── box / edges / refit ─────────────────────────────────────────────────
  const boxProblems = []
  const edgeProblems = []
  const refitProblems = []
  const boxOk = (box) =>
    Array.isArray(box) &&
    box.length === 4 &&
    box.every((value) => Number.isFinite(Number(value))) &&
    Number(box[0]) >= 0 &&
    Number(box[0]) < Number(box[2]) &&
    Number(box[2]) <= 1 &&
    Number(box[1]) >= 0 &&
    Number(box[1]) < Number(box[3]) &&
    Number(box[3]) <= 1 &&
    (Number(box[2]) - Number(box[0])) * (Number(box[3]) - Number(box[1])) >= 0.02
  for (const clip of realClips) {
    if (!boxOk(clip.box)) boxProblems.push(`${clip.id}(box=${JSON.stringify(clip.box ?? null)})`)
    if (clip._from === 'pose') continue
    if (!clip.edges || typeof clip.edges !== 'object') {
      edgeProblems.push(`${clip.id}(缺 edges)`)
    } else if (boxOk(clip.box)) {
      const [x0, y0, x1, y1] = clip.box.map(Number)
      const expected = { left: x0 < 0.02, top: y0 < 0.02, right: x1 > 0.98, bottom: y1 > 0.98 }
      const mismatched = Object.keys(expected).filter((side) => Boolean(clip.edges[side]) !== expected[side])
      if (mismatched.length) edgeProblems.push(`${clip.id}(edges.${mismatched.join('/')} 与 box 重算不一致)`)
      else {
        const anyEdge = Object.values(expected).some(Boolean)
        const fade = Number(clip.edgeFade)
        if (anyEdge && fade !== 0.2) edgeProblems.push(`${clip.id}(有截断边但 edgeFade=${clip.edgeFade} ≠ 0.2)`)
        if (!anyEdge && fade !== 0) edgeProblems.push(`${clip.id}(没截断边但 edgeFade=${clip.edgeFade} ≠ 0)`)
      }
    }
    if (clip.prevBox !== undefined && clip.prevBox !== null) {
      if (!boxOk(clip.prevBox)) {
        refitProblems.push(`${clip.id}(prevBox 不是合法外框：${JSON.stringify(clip.prevBox)})`)
      } else if (boxOk(clip.box)) {
        const delta = Math.max(...clip.box.map((value, index) => Math.abs(Number(value) - Number(clip.prevBox[index]))))
        const recorded = Number(clip.boxDelta)
        if (!Number.isFinite(recorded) || Math.abs(recorded - delta) > 1e-3) {
          refitProblems.push(`${clip.id}(boxDelta=${clip.boxDelta} ≠ 重算 ${delta.toFixed(4)})`)
        }
        const refit = Boolean(clip.refit)
        if (refit !== delta > 0.02) {
          refitProblems.push(`${clip.id}(refit=${refit} 但 boxDelta=${delta.toFixed(4)} ${delta > 0.02 ? '>' : '≤'} 0.02)`)
        }
      }
    }
  }
  results.push(
    boxProblems.length === 0
      ? pass('box', `${realClips.length} 个 real 素材 box 合法`)
      : fail('box', `box 不对：${boxProblems.slice(0, 6).join('、')}`, 'prep 失败或素材全透明：重跑 prep'),
  )
  results.push(
    edgeProblems.length === 0
      ? pass('edges', 'edges 与 box 重算一致，edgeFade 0.2/0')
      : fail('edges', `edges 不一致：${edgeProblems.slice(0, 6).join('、')}`, '按 box 的 0.02/0.98 阈值重算 edges；任一边为真 edgeFade=0.2'),
  )
  results.push(
    refitProblems.length === 0
      ? pass('refit', 'boxDelta 与 refit 一致')
      : fail('refit', `refit 不一致：${refitProblems.slice(0, 6).join('、')}`, 'boxDelta 按 max 绝对差重算；refit = boxDelta > 0.02'),
  )

  // ── step ────────────────────────────────────────────────────────────────
  const stepProblems = []
  for (const clip of realClips) {
    if (clip._from === 'pose') continue
    const step = Number(clip.step)
    const frames = Number(clip.frames)
    const importedFrames = Number(clip.importedFrames)
    const importedFps = Number(clip.importedFps)
    if (!Number.isInteger(step) || step < 1) {
      stepProblems.push(`${clip.id}(step=${clip.step})`)
      continue
    }
    if (!Number.isFinite(frames)) continue
    const expectedFrames = Math.ceil(frames / step)
    if (importedFrames !== expectedFrames) stepProblems.push(`${clip.id}(importedFrames=${clip.importedFrames} ≠ ceil(${frames}/${step})=${expectedFrames})`)
    const expectedFps = 30 / step
    if (!Number.isFinite(importedFps) || Math.abs(importedFps - expectedFps) > 1e-6) {
      stepProblems.push(`${clip.id}(importedFps=${clip.importedFps} ≠ 30/${step}=${expectedFps})`)
    }
  }
  results.push(
    stepProblems.length === 0
      ? pass('step', '抽帧步长/导入帧率/帧数一致')
      : fail('step', `抽帧算错：${stepProblems.slice(0, 6).join('、')}`, 'importedFrames = ceil(frames/step)，importedFps = 30/step'),
  )

  // ── sheet ───────────────────────────────────────────────────────────────
  const sheetProblems = []
  for (const clip of realClips) {
    if (clip._from === 'pose') continue
    if (!sheetFileOf(ctx, clip)) sheetProblems.push(`${clip.id}(缺 out/check/import/${clip.id}-sheet.jpg)`)
  }
  if (realClips.length > 0 && realClips.every((clip) => clip._from === 'pose')) {
    results.push(warn('sheet', '只有 assets/pose.json（老结构，没写 media/index.json 的拼图字段），跳过拼图核对'))
  } else {
    results.push(
      sheetProblems.length === 0
        ? pass('sheet', `${realClips.length} 个 real 素材都有 0/中/末帧拼图`)
        : fail('sheet', `缺拼图：${sheetProblems.slice(0, 6).join('、')}`, '补 out/check/import/<id>-sheet.jpg（0/中/末帧上半 RGB）'),
    )
  }

  // ── placeholder-gate ────────────────────────────────────────────────────
  if (clips.length > 0 && realClips.length === 0) {
    results.push(warn('placeholder-gate', '素材全是占位，跳过占位闸门核对'))
  } else {
    const handoff = readOut(ctx, 'handoff.json') ?? readOut(ctx, 'src/handoff.json')
    const notes = String(handoff?.notes ?? '')
    const notesSaid = /S10\s*不得开始/.test(notes)
    const s10 = ctx.state?.stations?.['S10-render']
    const s10Busy = ['active', 'checking', 'awaiting_confirm'].includes(String(s10?.status ?? ''))
    const problems = []
    const declared = Number(indexDoc?.placeholders)
    if (Number.isFinite(declared) && declared !== placeholders.length) {
      problems.push(`media/index.json.placeholders=${declared} ≠ 实际 ${placeholders.length}`)
    }
    if (placeholders.length > 0) {
      if (!notesSaid) problems.push(`有 ${placeholders.length} 个占位，但 handoff.notes 没写「S10 不得开始」`)
      if (s10Busy) problems.push(`有占位但 S10 状态是「${s10?.status}」（不许开始渲整片）`)
    }
    // S04 的 real/占位口径：只导 status 为 reuse 或 checked 的，其余必须按占位导入
    if (assetsDoc) {
      for (const clip of clips) {
        const entry = assetsById.get(String(clip.id ?? ''))
        const status = String(entry?.status ?? '')
        if (isReal(clip)) {
          if (!entry) problems.push(`${clip.id}(media 标 real，但 S04 assets.json 没有这条)`)
          else if (!['reuse', 'checked'].includes(status)) {
            problems.push(`${clip.id}(media 标 real，但 S04 状态是 ${status || '(空)'}，只能导 reuse/checked)`)
          }
        } else if (entry && ['reuse', 'checked'].includes(status)) {
          problems.push(`${clip.id}(S04 已 ${status}，media 里却还是 placeholder)`)
        }
      }
    }
    results.push(
      problems.length === 0
        ? pass('placeholder-gate', placeholders.length ? `${placeholders.length} 个占位已拦住 S10` : '没有占位')
        : fail('placeholder-gate', problems.join('；'), '有占位不许渲整片：handoff.notes 写「n 个占位，S10 不得开始」'),
    )
  }

  // ── prev-untouched ──────────────────────────────────────────────────────
  const baselineFile = ['prev-manifest.json', 'src/prev-manifest.json', 'stations/S05-import/prev-manifest.json']
    .map((rel) => join(ctx.project.dir, rel))
    .find((file) => existsSync(file))
  if (!baselineFile) {
    results.push(
      warn(
        'prev-untouched',
        '没有上一期基线（prev-manifest.json），没法核对上一期 src/ 没被改（本站应只读）',
        '首次建工程时把上一期 src/ 的 sha 清单存成 prev-manifest.json，下次就能核',
      ),
    )
  } else {
    const baseline = readJson(baselineFile, null)
    const entries = Array.isArray(baseline?.files)
      ? baseline.files
      : Object.entries(baseline ?? {}).map(([rel, sha256]) => ({ rel, sha256 }))
    const changed = []
    for (const entry of entries) {
      if (!entry?.rel) continue
      const file = join(ctx.project.dir, 'src', String(entry.rel))
      if (!existsSync(file)) {
        changed.push(`${entry.rel}(不见了)`)
        continue
      }
      const actual = sha256OfFile(file)
      if (entry.sha256 && actual !== String(entry.sha256)) changed.push(`${entry.rel}(sha 变了)`)
    }
    results.push(
      changed.length === 0
        ? pass('prev-untouched', `上一期 ${entries.length} 个文件没动`)
        : fail('prev-untouched', `上一期文件被改：${changed.slice(0, 6).join('、')}`, '不许改上一期文件：复制后在本期改'),
    )
  }

  if (upstreamProblems.length) {
    results.unshift(fail('upstream', `上游缺失：${upstreamProblems.join('；')}`, '先让上游工位通过（S02 定稿、S04 素材单）再跑本站'))
  }
  return summarize(results)
}
