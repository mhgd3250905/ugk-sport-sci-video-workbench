// W9 工位检查器：S09-review（按 stations/S09-review/STATION.md §6.1 的机器检查逐条实现）
//
// 输入：
//  - review.json：只从 ctx.versionDir 读（模型工位产物快照）
//  - 拼图帧清单：keyframes.txt（版本目录 → 项目目录）；没有就看 review.times / review.meta.frames
//  - boxes.json（⊕ 引擎 debug 导出）：版本目录 → 项目目录；没有时几何项 warn 并说明
//  - 上游 S08 shots.json（核 fix.path）、S08 handoff.json / S04 assets.json（判要不要开哥看）
//
// 检查项（卡 §6.1 顺序）：每帧有判定 / 3D 检出 / 占位检出 / 文字框越界⊕ / 文字框互压⊕ /
// 锚点偏移⊕ / 人物外框⊕ / 缺字 / fail 必带改法 / pass 一致 / 开哥确认。
//
// 大改动（S08 handoff.firstUse 非空，或本期 S04 有新做素材第一次进拼图）→ 检查结果带
// needsConfirm/needsConfirmReason，让状态机进「待开哥确认」。
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { readJson } from '../../atomic.js'
import { applyLevels, fail, pass, summarize, upstreamJson, warn } from './_shared.js'

export const stationId = 'S09-review'

/** 5.3 问题类型词表（14 个，多了 无 3D / 手绘 / 太静）。 */
const ISSUE_TYPES = new Set([
  '方向错', '差异不够明显', '与口播不一致', '关节反折或不自然', '穿模', '主体出画或被截断硬边',
  '位置越界', '字幕遮挡', '字出框或缺字', '箭头没对准', '占位未替换', '无 3D', '手绘', '太静',
])
/** fix.station 的合法工位（含编卡时的简写）。 */
const FIX_STATIONS = new Map([
  ['S08', 'S08-shots'], ['S08-shots', 'S08-shots'],
  ['S04', 'S04-assets'], ['S04-assets', 'S04-assets'],
  ['S05', 'S05-import'], ['S05-import', 'S05-import'],
  ['S07', 'S07-timeline'], ['S07-timeline', 'S07-timeline'],
  ['S02', 'S02-script'], ['S02-script', 'S02-script'],
  ['S10', 'S10-render'], ['S10-render', 'S10-render'],
  ['S13', 'S13-english'], ['S13-english', 'S13-english'],
])
/** 叠加文字框安全区（字幕自己除外：y ≥ 1272 那条）。 */
const TEXT_BOX = { x0: 24, x1: 940, y0: 220, y1: 1272 }
/** 人物 alpha 外框安全区（渐隐后不透明度 > 0.5 的部分）。 */
const FIG_BOX = { y0: 560, y1: 1290 }
/** ring / arc-arrow 锚点到关节屏幕坐标的允许偏差。 */
const ANCHOR_TOL = 40
/** 文字框互压：重叠 > 15% 小框面积。 */
const OVERLAP_RATIO = 0.15
/** 3D 检出：非背景像素占比 < 0.02 = 没 3D。 */
const DIM_RATIO = 0.02
const PLACEHOLDER_RE = /待渲染|NOT\s*RENDERED|占位素材|占位框/i

const CHECK_IDS = ['frames', '3d', 'placeholder', 'text-out', 'text-overlap', 'anchor', 'subject', 'glyph', 'fix', 'pass', 'kaige']
const CHECK_LABEL = {
  frames: '每帧有判定且对齐拼图帧',
  '3d': '3D 检出（无 3D 帧必须判 fail）',
  placeholder: '占位检出（待渲染必须判 fail）',
  'text-out': '叠加文字框在 x24–940 / y220–1272',
  'text-overlap': '文字框互压 ≤15% 小框面积',
  anchor: 'ring/arc-arrow 锚点偏差 ≤40 px',
  subject: '人物 alpha 外框 y 560–1290',
  glyph: '缺字（□/方块）有对应 fail',
  fix: '每条 fail 带 type/issue/fix.station/改法',
  pass: 'pass = 全部帧 ok 且 extraFrames 为空',
  kaige: '大改动要开哥确认',
}

/**
 * 检查器入口。
 * @param {{project: import('../../project.js').Project, station: any, version: string, versionDir: string, state: any}} ctx
 */
export function runChecks(ctx) {
  const state = createState()
  const review = readVersionJson(ctx, 'review.json')
  if (!review || typeof review !== 'object') {
    state.fail('frames', '版本目录里没有 review.json（或不是合法 JSON）', '按 S09 卡写 review.json 到项目根后再交件')
    return state.done()
  }
  const rawFrames = Array.isArray(review.frames) ? review.frames.filter((frame) => frame && typeof frame === 'object') : []
  const frames = rawFrames.map((raw, index) => ({
    index,
    raw,
    t: toNumber(raw.t ?? raw.at ?? raw.time),
    key: String(raw.key ?? ''),
    ok: raw.ok === true,
    type: String(raw.type ?? ''),
    issue: String(raw.issue ?? ''),
    fix: raw.fix && typeof raw.fix === 'object' ? raw.fix : null,
    checks: String(raw.checks ?? ''),
  }))
  const shots = upstreamJson(ctx, 'S08-shots', 'shots.json')
  const shotsKeys = shotsKeyIndex(shots)
  const keyframes = readKeyframes(ctx)
  const boxes = readBoxes(ctx)
  const boxesFrames = indexBoxesFrames(boxes)
  const auto = review.auto && typeof review.auto === 'object' ? review.auto : {}

  checkFrameList(state, review, frames, keyframes, shotsKeys)
  check3d(state, review, frames, auto)
  checkPlaceholders(state, review, frames, auto, boxes, boxesFrames)
  const geometry = collectGeometry(state, review, frames, boxes, boxesFrames)
  checkTextOut(state, geometry)
  checkTextOverlap(state, geometry)
  checkAnchors(state, geometry)
  checkSubject(state, geometry)
  checkGlyphs(state, review, geometry, boxes)
  checkFixes(state, frames, shotsKeys)
  checkPass(state, review, frames)
  const bigChange = detectBigChange(ctx, state)
  checkKaige(state, review, bigChange)

  const result = state.done()
  if (result.ok && bigChange.big) {
    result.needsConfirm = true
    result.needsConfirmReason = '大改动，关键帧需开哥看一眼'
  }
  return result
}

// ════════════════════════════════════════════════════════════════════════
// 结果收集
// ════════════════════════════════════════════════════════════════════════
function createState() {
  const fails = new Map()
  const warns = new Map()
  const push = (map, id, msg, fix) => {
    if (!map.has(id)) map.set(id, { msgs: [], fix: '' })
    const bucket = map.get(id)
    if (bucket.msgs.length < 8) bucket.msgs.push(msg)
    if (!bucket.fix && fix) bucket.fix = fix
  }
  return {
    fail: (id, msg, fix) => push(fails, id, msg, fix),
    warn: (id, msg, fix) => push(warns, id, msg, fix),
    done: () => {
      const results = []
      for (const id of CHECK_IDS) {
        if (fails.has(id)) {
          const bucket = fails.get(id)
          const more = bucket.msgs.length >= 8 ? '（还有更多）' : ''
          results.push(fail(id, `${bucket.msgs.join('；')}${more}`, bucket.fix || `按 S09 卡「${CHECK_LABEL[id]}」逐帧改`))
        } else if (warns.has(id)) {
          const bucket = warns.get(id)
          results.push(warn(id, bucket.msgs.join('；'), bucket.fix || `S09 人眼看拼图：${CHECK_LABEL[id]}`))
        } else {
          results.push(pass(id, `${CHECK_LABEL[id]}：通过`))
        }
      }
      // LEVELS.json 运行时读：后段 S06–S14 的 hard id 即使检查器给 WARN 也按 FAIL（Hark 审）
      return summarize(applyLevels(stationId, results))
    },
  }
}

// ════════════════════════════════════════════════════════════════════════
// 输入读取
// ════════════════════════════════════════════════════════════════════════
function readVersionJson(ctx, rel) {
  const dir = ctx?.versionDir ? String(ctx.versionDir) : ''
  if (!dir) return null
  const file = join(dir, rel)
  if (!existsSync(file)) return null
  try {
    return JSON.parse(readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

function readProjectText(ctx, rel) {
  const file = join(ctx.project.dir, rel)
  return existsSync(file) ? readFileSync(file, 'utf8') : null
}

/** keyframes.txt：版本目录优先，再项目目录（out/check/）。 */
function readKeyframes(ctx) {
  const candidates = [
    join(ctx.versionDir, 'keyframes.txt'),
    join(ctx.project.dir, 'keyframes.txt'),
    join(ctx.project.dir, 'out', 'check', 'keyframes.txt'),
  ]
  for (const file of candidates) {
    if (!existsSync(file)) continue
    const times = []
    for (const token of readFileSync(file, 'utf8').split(/[\s,，]+/)) {
      const value = Number(token)
      if (Number.isFinite(value)) times.push(value)
    }
    if (times.length > 0) return times
  }
  return null
}

/** boxes.json（⊕ 引擎 debug 导出）：版本目录优先，再项目目录。 */
function readBoxes(ctx) {
  const candidates = [
    join(ctx.versionDir, 'boxes.json'),
    join(ctx.project.dir, 'boxes.json'),
    join(ctx.project.dir, 'out', 'check', 'boxes.json'),
  ]
  for (const file of candidates) {
    if (!existsSync(file)) continue
    try {
      return JSON.parse(readFileSync(file, 'utf8'))
    } catch {
      /* 文件坏了按不存在处理（几何项会 warn） */
    }
  }
  return null
}

function shotsKeyIndex(shots) {
  const map = new Map()
  if (!shots || !Array.isArray(shots.keys)) return map
  for (const [index, row] of shots.keys.entries()) {
    if (!row || typeof row !== 'object') continue
    map.set(String(row.key ?? ''), { row, index })
  }
  return map
}

// ════════════════════════════════════════════════════════════════════════
// 每帧有判定 + 对齐拼图帧
// ════════════════════════════════════════════════════════════════════════
function checkFrameList(state, review, frames, keyframes, shotsKeys) {
  if (frames.length === 0) {
    state.fail('frames', 'review.frames 是空的（每帧都要一条判定）', '按 keyframes.txt 每帧写一条 {t,key,ok,…}')
    return
  }
  for (const frame of frames) {
    const where = frame.t !== null ? `t=${frame.t.toFixed(2)}s` : `frames[${frame.index}]`
    if (frame.t === null) state.fail('frames', `${where} 没有数字 t`, '每帧写 t（拼图左下角黄字的时间，秒）')
    if (!frame.key) state.fail('frames', `${where} 没写 key（这帧属于哪段）`, '每帧写 key（S02 定的段名）')
    else if (shotsKeys.size > 0 && !shotsKeys.has(frame.key)) {
      state.fail('frames', `${where} 的 key=${frame.key} 不在 S08 shots.json 的 keys 里`, 'key 和 S08 的 shots[].key 对齐')
    }
    if (typeof frame.raw.ok !== 'boolean') state.fail('frames', `${where} 没有布尔 ok（每帧都要判定）`, '每帧写 ok: true/false')
    if (!frame.checks && frame.ok) state.warn('frames', `${where} 判 ok 但没写 checks（看了哪些项）`, 'ok 帧也写一句 checks，防止只看「好不好看」')
    if ((frame.raw.beat === undefined || frame.raw.say === undefined) && frame.ok) {
      state.warn('frames', `${where} 没写 beat / say（5.2 的对照表）`, '每帧写 beat（bN±秒）和 say（那一刻正在说的字）')
    }
  }
  // 拼图帧数 / 时间对齐
  const times = Array.isArray(review.times) ? review.times.map(Number).filter((value) => Number.isFinite(value)) : []
  if (times.length > 0) {
    if (frames.length !== times.length) {
      state.fail('frames', `review ${frames.length} 帧 ≠ times ${times.length} 帧`, '每帧一条判定，和 review.times / keyframes.txt 一一对应')
    }
    for (const [index, time] of times.entries()) {
      const frame = frames[index]
      if (!frame) continue
      if (frame.t === null || Math.abs(frame.t - time) > 0.01) {
        state.fail('frames', `第 ${index + 1} 帧 t=${frame.t === null ? '?' : frame.t.toFixed(2)} 和 times[${index}]=${time.toFixed(2)} 对不上（差 >0.01 s）`, 't 照 keyframes.txt / times 写')
      }
    }
    return
  }
  if (keyframes && keyframes.length > 0) {
    if (frames.length > keyframes.length) {
      state.fail('frames', `review ${frames.length} 帧 > 拼图 ${keyframes.length} 帧`, '每帧一条判定，不超过 keyframes.txt 的帧数')
    }
    for (const frame of frames) {
      if (frame.t === null) continue
      const hit = keyframes.some((time) => Math.abs(time - frame.t) <= 0.01)
      if (!hit) {
        state.fail('frames', `t=${frame.t.toFixed(2)}s 不在 keyframes.txt 里（差 >0.01 s）`, 't 照 keyframes.txt 照抄；没抽到的帧写 extraFrames 补渲')
      }
    }
    return
  }
  const expected = toNumber(review.meta?.frames)
  if (expected !== null && expected > 0) {
    if (frames.length !== expected) {
      state.fail('frames', `review ${frames.length} 帧 ≠ meta.frames ${expected}`, '每帧一条判定；帧数用 contact-sheet 的帧清单核对')
    }
    return
  }
  state.warn('frames', '没有 keyframes.txt / review.times / meta.frames：帧数和 t 只能核到「每帧有 t/key/ok」', '工作台导出 keyframes.txt，或 review.times 写全')
}

// ════════════════════════════════════════════════════════════════════════
// 3D 检出
// ════════════════════════════════════════════════════════════════════════
function check3d(state, review, frames, auto) {
  const withRatio = frames.filter((frame) => {
    const value = frame.raw.ratio ?? frame.raw.subjectRatio ?? frame.raw['3d']
    return typeof value === 'number' && Number.isFinite(value)
  })
  if (withRatio.length > 0) {
    for (const frame of withRatio) {
      const ratio = frame.raw.ratio ?? frame.raw.subjectRatio ?? frame.raw['3d']
      const where = `t=${frame.t === null ? `frames[${frame.index}]` : `${frame.t.toFixed(2)}s`}`
      if (ratio < DIM_RATIO) {
        const dimTyped = frame.ok === false && (frame.type === '无 3D' || frame.type === '占位未替换')
        if (!dimTyped) {
          state.fail('3d', `${where} 主体区占比 ${ratio.toFixed(3)} < 0.02（没有 3D 人物），但判 ${frame.ok ? 'ok' : `fail（type=${frame.type || '空'}）`}`, '该帧判 ok:false、type:"无 3D"；画面退回 S08/S04 补 3D')
        }
      } else if (frame.ok === false && frame.type === '无 3D') {
        state.warn('3d', `${where} 判了「无 3D」，但 ratio=${ratio.toFixed(3)} ≥ 0.02`, '复核一下：3D 在人但位置/尺寸不对应判具体类型')
      }
    }
    if (withRatio.length < frames.length) {
      state.warn('3d', `${frames.length - withRatio.length} 帧没写 ratio，3D 只核了 ${withRatio.length} 帧`, 'QC 主体区检出写进每帧 ratio')
    }
    return
  }
  // 没有逐帧 ratio：看 auto 摘要
  const summary = pickAuto3d(auto)
  if (summary) {
    const dimCount = summary.dim
    if (dimCount > 0) {
      const accounted = frames.filter((frame) => frame.ok === false && (frame.type === '无 3D' || frame.type === '占位未替换')).length
      if (accounted < dimCount) {
        state.fail('3d', `auto 报 ${dimCount} 帧没有 3D（${summary.text}），但 review 只有 ${accounted} 条「无 3D / 占位未替换」的 fail`, '每帧没有 3D 人物都要判 ok:false（type:"无 3D"），不许整段判 pass')
      }
      if (review.pass === true) state.fail('3d', `auto 报 ${dimCount} 帧没有 3D，review 却 pass=true`, '没有 3D 的画面不许 pass（EP.109 静默降级事故）')
    }
    return
  }
  state.warn('3d', 'review 没写逐帧 ratio，auto 里也没有可读的「3D检出」：3D 人物只能人眼看拼图', '把 QC 主体区检出写进 frames[].ratio（≥0.02 = 有 3D）')
}

/** 解析 auto["3D检出"]：支持 "12/12 ≥ 0.02"、"0/4（占位框不算 3D）"、"≥12 帧 < 0.02"。 */
function pickAuto3d(auto) {
  const entry = Object.entries(auto ?? {}).find(([key]) => /3d|3D/.test(key))
  if (!entry) return null
  const text = String(entry[1] ?? '')
  const fraction = /(\d+)\s*\/\s*(\d+)/.exec(text)
  if (fraction) {
    const good = Number(fraction[1])
    const total = Number(fraction[2])
    if (total > 0 && good <= total) return { dim: Math.max(0, total - good), text }
  }
  const dim = /(\d+)\s*帧\s*[<＜]\s*0?\.02/.exec(text)
  if (dim) return { dim: Number(dim[1]), text }
  if (/无\s*3D|整段无|没有\s*3D/i.test(text)) return { dim: 1, text }
  return null
}

// ════════════════════════════════════════════════════════════════════════
// 占位检出
// ════════════════════════════════════════════════════════════════════════
function checkPlaceholders(state, review, frames, auto, boxes, boxesFrames) {
  /** @type {{t:number|null,index:number|null,where:string,text:string}[]} */
  const hits = []
  const scan = (where, text, t = null, index = null) => {
    if (typeof text !== 'string' || !PLACEHOLDER_RE.test(text)) return
    hits.push({ where, text: text.slice(0, 60), t, index })
  }
  for (const frame of frames) {
    const where = `t=${frame.t === null ? `frames[${frame.index}]` : frame.t.toFixed(2)}s`
    if (frame.raw.placeholder === true) scan(where, 'placeholder: true', frame.t, frame.index)
    scan(where, frame.issue, frame.t, frame.index)
    scan(where, frame.say, frame.t, frame.index)
    scan(where, frame.checks, frame.t, frame.index)
    scan(where, frame.raw.text, frame.t, frame.index)
    for (const text of stringsOf(frame.raw.texts)) scan(where, text, frame.t, frame.index)
    for (const text of stringsOf(frame.raw.labels)) scan(where, text, frame.t, frame.index)
  }
  // boxes.json 的文字层里也会带「待渲染：<file>」
  for (const entry of boxesFrames) {
    const where = `boxes t=${entry.t === null ? entry.index : entry.t.toFixed(2)}`
    for (const box of entry.texts) scan(where, box.text, entry.t, entry.index)
  }
  for (const hit of hits.slice(0, 8)) {
    const frame = hit.t !== null
      ? frames.find((item) => item.t !== null && Math.abs(item.t - hit.t) <= 0.05) ?? frames[hit.index]
      : frames[hit.index]
    const typed = Boolean(frame && frame.ok === false && frame.type === '占位未替换')
    if (!typed) state.fail('placeholder', `${hit.where} 有「${hit.text}」占位，但没判 ok:false / type:"占位未替换"`, '占位帧判 fail、type:"占位未替换"，fix.station 退 S05-import（没导入）或 S04-assets（没做）')
  }
  // auto 待渲染计数
  const autoEntry = Object.entries(auto ?? {}).find(([key]) => /待渲染|占位|placeholder/i.test(key))
  if (autoEntry) {
    const count = Number(String(autoEntry[1]).match(/\d+/)?.[0] ?? 0)
    if (count > 0) {
      const accounted = frames.filter((frame) => frame.ok === false && frame.type === '占位未替换').length
      if (accounted < count) {
        state.fail('placeholder', `auto 报 ${count} 处待渲染，review 只有 ${accounted} 条「占位未替换」的 fail`, '每处占位都要判 fail、type:"占位未替换"；占位不许进 S10')
      }
    }
  }
  if (hits.length === 0 && !autoEntry && boxesFrames.length === 0) {
    state.warn('placeholder', '没有 boxes.json、review 里也没有文字层数据：占位（待渲染 / NOT RENDERED）只能人眼看拼图', '引擎 debug 导出 boxes.json 后这里能机器核')
  }
  void review
  void boxes
}

// ════════════════════════════════════════════════════════════════════════
// ⊕ 几何：文字框 / 锚点 / 人物外框 / 缺字
// ════════════════════════════════════════════════════════════════════════
function collectGeometry(state, review, frames, boxes, boxesFrames) {
  const geometry = []
  const source = boxes ? 'boxes.json' : (frames.some(hasInlineGeometry) ? 'review.json' : null)
  if (!source) {
    // 没有几何数据：对应项在各自的 check 里 warn 并说明
    return geometry
  }
  for (const frame of frames) {
    const boxEntry = matchBoxesEntry(boxesFrames, frame)
    const texts = []
    for (const raw of [
      ...arrayOf(frame.raw.boxes),
      ...arrayOf(frame.raw.texts),
      ...arrayOf(frame.raw.textBoxes),
      ...arrayOf(boxEntry?.texts),
      ...arrayOf(boxEntry?.boxes),
    ]) {
      const box = normalizeTextBox(raw)
      if (box) texts.push(box)
    }
    const anchors = []
    for (const raw of [...arrayOf(frame.raw.anchors), ...arrayOf(boxEntry?.anchors)]) {
      const anchor = normalizeAnchor(raw)
      if (anchor) anchors.push(anchor)
    }
    const subject = normalizeSubject(frame.raw.subject ?? frame.raw.figure ?? frame.raw.alphaBox ?? boxEntry?.subject ?? boxEntry?.figure)
    const glyphs = collectGlyphs(frame, boxEntry)
    geometry.push({ frame, texts, anchors, subject, glyphs, source })
  }
  void review
  return geometry
}

function hasInlineGeometry(frame) {
  return Boolean(frame.raw.boxes || frame.raw.texts || frame.raw.textBoxes || frame.raw.anchors || frame.raw.subject || frame.raw.figure || frame.raw.missingGlyphs)
}

/** boxes.json → [{t,index,texts,anchors,subject,glyphs}]，兼容 frames 数组 / {t:…} 映射 / times+列数组。 */
function indexBoxesFrames(boxes) {
  if (!boxes || typeof boxes !== 'object') return []
  const entries = []
  const list = Array.isArray(boxes) ? boxes : (Array.isArray(boxes.frames) ? boxes.frames : null)
  if (list) {
    list.forEach((raw, index) => {
      if (!raw || typeof raw !== 'object') return
      entries.push({
        index,
        t: toNumber(raw.t ?? raw.time ?? raw.at),
        texts: [...arrayOf(raw.texts), ...arrayOf(raw.boxes), ...arrayOf(raw.textBoxes)],
        anchors: arrayOf(raw.anchors),
        subject: raw.subject ?? raw.figure ?? raw.alphaBox ?? null,
        glyphs: collectGlyphsFrom(raw),
      })
    })
    return entries
  }
  if (boxes.frames && typeof boxes.frames === 'object') {
    for (const [key, raw] of Object.entries(boxes.frames)) {
      if (!raw || typeof raw !== 'object') continue
      entries.push({
        index: entries.length,
        t: toNumber(raw.t ?? raw.time ?? raw.at ?? key),
        texts: [...arrayOf(raw.texts), ...arrayOf(raw.boxes)],
        anchors: arrayOf(raw.anchors),
        subject: raw.subject ?? raw.figure ?? raw.alphaBox ?? null,
        glyphs: collectGlyphsFrom(raw),
      })
    }
    return entries
  }
  if (Array.isArray(boxes.times)) {
    boxes.times.forEach((time, index) => {
      entries.push({
        index,
        t: toNumber(time),
        texts: arrayOf(boxes.texts?.[index]),
        anchors: arrayOf(boxes.anchors?.[index]),
        subject: boxes.subjects?.[index] ?? boxes.figures?.[index] ?? null,
        glyphs: collectGlyphsFrom(boxes.glyphs?.[index] ?? {}),
      })
    })
  }
  // 顶层缺字
  if (entries.length === 0 && (boxes.missingGlyphs || boxes.missingChars)) {
    entries.push({ index: 0, t: null, texts: [], anchors: [], subject: null, glyphs: collectGlyphsFrom(boxes) })
  }
  return entries
}

function matchBoxesEntry(boxesFrames, frame) {
  if (!boxesFrames || boxesFrames.length === 0) return null
  if (frame.t !== null) {
    const hit = boxesFrames.find((entry) => entry.t !== null && Math.abs(entry.t - frame.t) <= 0.05)
    if (hit) return hit
  }
  return boxesFrames[frame.index] ?? null
}

function arrayOf(value) {
  if (Array.isArray(value)) return value
  if (value && typeof value === 'object') return [value]
  return []
}

function stringsOf(value) {
  if (Array.isArray(value)) return value.map((item) => (typeof item === 'string' ? item : String(item?.text ?? item?.label ?? ''))).filter(Boolean)
  if (typeof value === 'string') return [value]
  return []
}

function normalizeTextBox(raw) {
  if (!raw || typeof raw !== 'object') return null
  const kind = String(raw.kind ?? raw.layer ?? raw.type ?? '')
  if (/subtitle|字幕/i.test(kind) || raw.subtitle === true) return null
  const text = String(raw.text ?? raw.label ?? '')
  let x0 = toNumber(raw.x0 ?? raw.left ?? raw.x)
  let x1 = toNumber(raw.x1 ?? raw.right)
  let y0 = toNumber(raw.y0 ?? raw.top ?? raw.y)
  let y1 = toNumber(raw.y1 ?? raw.bottom)
  if (x1 === null && x0 !== null && toNumber(raw.w ?? raw.width) !== null) x1 = x0 + toNumber(raw.w ?? raw.width)
  if (y1 === null && y0 !== null && toNumber(raw.h ?? raw.height) !== null) y1 = y0 + toNumber(raw.h ?? raw.height)
  if (x0 === null || x1 === null || y0 === null || y1 === null) return null
  return { text, x0, y0, x1, y1 }
}

function normalizeAnchor(raw) {
  if (!raw || typeof raw !== 'object') return null
  const type = String(raw.type ?? raw.kind ?? '')
  if (type && !/ring|arc|arrow|circle/i.test(type)) return null
  let distance = toNumber(raw.distance ?? raw.dist ?? raw.offsetPx ?? raw.d ?? raw.error)
  const x = toNumber(raw.x ?? raw.ax ?? raw.anchorX ?? raw.point?.[0])
  const y = toNumber(raw.y ?? raw.ay ?? raw.anchorY ?? raw.point?.[1])
  const jx = toNumber(raw.jointX ?? raw.jx ?? raw.joint?.[0] ?? raw.jointPoint?.[0])
  const jy = toNumber(raw.jointY ?? raw.jy ?? raw.joint?.[1] ?? raw.jointPoint?.[1])
  if (distance === null && x !== null && y !== null && jx !== null && jy !== null) distance = Math.hypot(x - jx, y - jy)
  if (distance === null) return null
  return { type: type || 'ring', joint: String(raw.jointName ?? raw.jointId ?? ''), distance }
}

function normalizeSubject(raw) {
  if (!raw || typeof raw !== 'object') return null
  let top = toNumber(raw.top ?? raw.y0 ?? raw.yTop)
  let bottom = toNumber(raw.bottom ?? raw.y1 ?? raw.yBottom)
  if (top === null && bottom === null) return null
  return { top, bottom }
}

function collectGlyphs(frame, boxEntry) {
  const glyphs = new Set()
  for (const item of arrayOf(frame.raw.missingGlyphs ?? frame.raw.glyphs)) {
    if (typeof item === 'string' && item.trim()) glyphs.add(item.trim())
  }
  for (const item of boxEntry?.glyphs ?? []) glyphs.add(item)
  return glyphs
}

function collectGlyphsFrom(raw) {
  const glyphs = new Set()
  for (const item of arrayOf(raw.missingGlyphs ?? raw.missingChars ?? raw.missing)) {
    if (typeof item === 'string' && item.trim()) glyphs.add(item.trim())
    else if (item && typeof item.text === 'string') glyphs.add(item.text)
  }
  if (raw.missing === true) glyphs.add('缺字')
  return glyphs
}

function checkTextOut(state, geometry) {
  let checked = 0
  for (const entry of geometry) {
    for (const box of entry.texts) {
      checked += 1
      const outX = box.x0 < TEXT_BOX.x0 - 0.5 || box.x1 > TEXT_BOX.x1 + 0.5
      const outY = box.y0 < TEXT_BOX.y0 - 0.5 || box.y1 > TEXT_BOX.y1 + 0.5
      if (!outX && !outY) continue
      if (entry.frame.ok === false) continue // 已经判了 fail，不重复记账
      state.fail('text-out', `${frameWhere(entry.frame)}「${box.text || '文字'}」框 x${Math.round(box.x0)}–${Math.round(box.x1)} y${Math.round(box.y0)}–${Math.round(box.y1)} 出框（安全区 x ${TEXT_BOX.x0}–${TEXT_BOX.x1} / y ${TEXT_BOX.y0}–${TEXT_BOX.y1}）`, '该帧判 fail、type:"字出框或缺字"，fix 改短文字或挪位置')
    }
  }
  if (checked === 0) state.warn('text-out', '没有 boxes.json（引擎 ⊕ debug 导出未接），review 里也没写文字框：文字越界只能人眼看（guides 版 x 24–940）', '引擎 renderAt(t,{debug:true}) 导出 boxes.json 后这里能机器核')
}

function checkTextOverlap(state, geometry) {
  let checked = 0
  for (const entry of geometry) {
    const boxes = entry.texts
    if (boxes.length < 2) continue
    for (let i = 0; i < boxes.length; i += 1) {
      for (let j = i + 1; j < boxes.length; j += 1) {
        checked += 1
        const a = boxes[i]
        const b = boxes[j]
        const width = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)
        const height = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)
        if (width <= 0 || height <= 0) continue
        const overlap = width * height
        const smaller = Math.min((a.x1 - a.x0) * (a.y1 - a.y0), (b.x1 - b.x0) * (b.y1 - b.y0))
        if (smaller <= 0) continue
        const ratio = overlap / smaller
        if (ratio <= OVERLAP_RATIO) continue
        if (entry.frame.ok === false) continue
        state.fail('text-overlap', `${frameWhere(entry.frame)}「${a.text || '文字 A'}」和「${b.text || '文字 B'}」互压 ${(ratio * 100).toFixed(0)}%（>15% 小框面积）`, '该帧判 fail、type:"位置越界"，挪章/缩短文字/让前一个先走')
      }
    }
  }
  if (checked === 0) state.warn('text-overlap', '没有 boxes.json（引擎 ⊕ debug 导出未接），review 里也没写文字框：文字互压只能人眼看拼图', '引擎 renderAt(t,{debug:true}) 导出 boxes.json 后这里能机器核')
}

function checkAnchors(state, geometry) {
  let checked = 0
  for (const entry of geometry) {
    for (const anchor of entry.anchors) {
      checked += 1
      if (anchor.distance <= ANCHOR_TOL + 0.5) continue
      if (entry.frame.ok === false) continue
      state.fail('anchor', `${frameWhere(entry.frame)} ${anchor.type}${anchor.joint ? `（${anchor.joint}）` : ''} 锚点偏关节 ${Math.round(anchor.distance)} px > 40 px`, '该帧判 fail、type:"箭头没对准"，fix 改 overlays[j].joint / on / frame')
    }
  }
  if (checked === 0) state.warn('anchor', '没有 boxes.json（引擎 ⊕ debug 导出未接），review 里也没写锚点：圈/箭头对不准只能人眼看', '引擎 renderAt(t,{debug:true}) 导出 boxes.json 后这里能机器核')
}

function checkSubject(state, geometry) {
  let checked = 0
  for (const entry of geometry) {
    const subject = entry.subject
    if (!subject) continue
    const top = subject.top
    const bottom = subject.bottom
    if (top === null && bottom === null) continue
    checked += 1
    const out = (top !== null && top < FIG_BOX.y0 - 0.5) || (bottom !== null && bottom > FIG_BOX.y1 + 0.5)
    if (!out || entry.frame.ok === false) continue
    state.fail('subject', `${frameWhere(entry.frame)} 人物外框 y ${top === null ? '?' : Math.round(top)}–${bottom === null ? '?' : Math.round(bottom)} 超出 ${FIG_BOX.y0}–${FIG_BOX.y1}`, '该帧判 fail、type:"位置越界" / "主体出画或被截断硬边"，fix 改 dy/scale')
  }
  if (checked === 0) state.warn('subject', '没有 boxes.json（引擎 ⊕ debug 导出未接），review 里也没写人物 alpha 外框：人物出界只能看 guides 版', '引擎 renderAt(t,{debug:true}) 导出 boxes.json 后这里能机器核')
}

function checkGlyphs(state, review, geometry, boxes) {
  const glyphs = new Set()
  for (const entry of geometry) for (const glyph of entry.glyphs) glyphs.add(glyph)
  for (const glyph of collectGlyphsFrom(boxes ?? {})) glyphs.add(glyph)
  if (glyphs.size === 0) {
    if (!boxes) {
      state.warn('glyph', '没有 boxes.json（引擎 ⊕ debug 导出未接）：缺字（□/方块）只能人眼看（slam 入场 0.25 s 内红青错位不算）', 'boxes.json 带 missingGlyphs（fontTools 读 woff2 cmap）后这里能机器核')
    } else {
      state.warn('glyph', 'boxes.json 里没有 missingGlyphs（本期字体子集缺字表）：缺字（□/方块）只能人眼看（slam 入场 0.25 s 内红青错位不算）', '引擎导出 missingGlyphs（fontTools 读 woff2 cmap）后这里能机器核')
    }
    return
  }
  const hasFail = geometry.some((entry) => entry.frame.ok === false && entry.frame.type === '字出框或缺字'
    && normalizeStation(entry.frame.fix?.station) === 'S10-render')
  if (!hasFail) {
    state.fail('glyph', `缺字：${[...glyphs].slice(0, 8).join('、')} 不在本期字体子集里，但没有一条 type:"字出框或缺字"、fix.station:"S10-render" 的 fail`, '加一条 fail：type:"字出框或缺字"、fix.station:"S10-render"、to:"重跑 make_font"')
  }
  void review
}

function frameWhere(frame) {
  return frame.t === null ? `frames[${frame.index}]` : `t=${frame.t.toFixed(2)}s`
}

// ════════════════════════════════════════════════════════════════════════
// fail 必带改法
// ════════════════════════════════════════════════════════════════════════
function checkFixes(state, frames, shotsKeys) {
  for (const frame of frames) {
    if (frame.raw.ok !== false) continue
    const where = frameWhere(frame)
    if (!frame.type) state.fail('fix', `${where} 判 fail 但没写 type`, `type 只能用 5.3 词表：${[...ISSUE_TYPES].join(' / ')}`)
    else if (!ISSUE_TYPES.has(frame.type)) state.fail('fix', `${where} 的 type「${frame.type}」不在 5.3 词表里`, `type 只能用：${[...ISSUE_TYPES].join(' / ')}`)
    if (!frame.issue) state.fail('fix', `${where} 判 fail 但没写 issue（看到什么）`, 'issue 写清「哪一帧、什么现象」')
    if (!frame.fix) {
      state.fail('fix', `${where} 判 fail 但没写 fix（改哪个工位哪个字段）`, 'fix 写 {station, key, path, to}（照 5.4 表）')
      continue
    }
    const station = normalizeStation(frame.fix.station)
    if (!station) state.fail('fix', `${where} 的 fix.station=${JSON.stringify(frame.fix.station)} 不合法`, `fix.station 用 ${[...FIX_STATIONS.values()].filter((v, i, a) => a.indexOf(v) === i).join(' / ')}`)
    const to = frame.fix.to ?? frame.fix.value ?? frame.fix.newValue
    if (!to || String(to).trim() === '') state.fail('fix', `${where} 的 fix 没写 to（改成什么）`, 'fix.to 写具体新值（照 5.4 表，不许写「调整一下」）')
    if (station === 'S08-shots') {
      const key = String(frame.fix.key ?? '')
      const path = String(frame.fix.path ?? '')
      if (!key) {
        state.fail('fix', `${where} 的 fix 退回 S08 但没写 fix.key`, 'fix.key 写 shots.json 里的 key')
      } else if (shotsKeys.size > 0 && !shotsKeys.has(key)) {
        state.fail('fix', `${where} 的 fix.key=${key} 不在 shots.json 里`, 'fix.key 用 shots.json 的 key（S02 定的那组）')
      } else if (shotsKeys.size > 0) {
        const resolved = resolveShotsPath(shotsKeys.get(key).row, path)
        if (!resolved.ok) state.fail('fix', `${where} 的 fix.path「${path}」在 shots.json 里解析不到（${resolved.reason}）`, 'fix.path 写 shots[主镜头序号].字段 或 shots[i].overlays[j].字段，必须在 shots.json 里真的存在')
      } else if (shotsKeys.size === 0) {
        state.warn('fix', `${where} 退回 S08，但上游读不到 S08 shots.json：fix.path 没法核对`, '先让 S08 通过（交件快照里才有 shots.json）')
      }
    }
  }
}

function normalizeStation(value) {
  const raw = String(value ?? '').trim()
  if (!raw) return ''
  return FIX_STATIONS.get(raw) ?? ''
}

/** 解析 fix.path：shots[0].overlays[5].dir / shots[0].playB / shots[0].items[0].at / 通配 items[*]。 */
function resolveShotsPath(row, path) {
  const text = String(path ?? '').trim()
  if (!text) return { ok: false, reason: 'path 是空的' }
  const match = /^shots\[(\d+)\](?:\.(.+))?$/.exec(text)
  if (!match) return { ok: false, reason: '要以 shots[序号] 开头' }
  const shots = Array.isArray(row?.shots) ? row.shots : []
  const index = Number(match[1])
  if (!Number.isInteger(index) || index < 0 || index >= shots.length) {
    return { ok: false, reason: `shots[${index}] 不存在（这个 key 只有 ${shots.length} 个主镜头）` }
  }
  if (!match[2]) return { ok: true }
  let current = shots[index]
  const parts = match[2].split('.')
  for (const part of parts) {
    const fieldMatch = /^([A-Za-z_$][\w$]*)(?:\[(\d+|\*)\])?$/.exec(part)
    if (!fieldMatch) return { ok: false, reason: `看不懂的字段 ${part}` }
    const field = fieldMatch[1]
    if (current === null || typeof current !== 'object' || !(field in current)) {
      return { ok: false, reason: `字段 ${field} 不存在` }
    }
    current = current[field]
    if (fieldMatch[2] !== undefined) {
      if (!Array.isArray(current)) return { ok: false, reason: `${field} 不是数组` }
      if (fieldMatch[2] === '*') {
        if (current.length === 0) return { ok: false, reason: `${field}[*] 是空数组` }
        current = current[0]
      } else {
        const arrayIndex = Number(fieldMatch[2])
        if (!Number.isInteger(arrayIndex) || arrayIndex < 0 || arrayIndex >= current.length) {
          return { ok: false, reason: `${field}[${arrayIndex}] 不存在（只有 ${current.length} 项）` }
        }
        current = current[arrayIndex]
      }
    }
  }
  return { ok: true }
}

// ════════════════════════════════════════════════════════════════════════
// pass 一致
// ════════════════════════════════════════════════════════════════════════
function checkPass(state, review, frames) {
  if (frames.length === 0) return
  const allOk = frames.every((frame) => frame.raw.ok === true)
  const extra = Array.isArray(review.extraFrames) ? review.extraFrames : []
  const expected = allOk && extra.length === 0
  if (typeof review.pass !== 'boolean') {
    state.fail('pass', 'review 没写布尔 pass', 'pass = true 当且仅当所有帧 ok:true 且 extraFrames 为空')
    return
  }
  if (review.pass !== expected) {
    const why = expected
      ? '所有帧都 ok 且 extraFrames 为空，pass 应为 true'
      : `${allOk ? 'extraFrames 还有 ' + extra.length + ' 帧要补渲' : '有帧 ok:false'}，pass 应为 false`
    state.fail('pass', `pass=${review.pass} 和实际不一致：${why}`, 'pass = 所有帧 ok:true 且 extraFrames 为空')
  }
  if (extra.length > 0) {
    state.warn('frames', `还有 ${extra.length} 个 extraFrames 要补渲（补完再审，不要凭没抽到的帧下结论）`, '工作台补渲后重拼图再交')
  }
}

// ════════════════════════════════════════════════════════════════════════
// 开哥确认（大改动）
// ════════════════════════════════════════════════════════════════════════
function detectBigChange(ctx, state) {
  const reasons = []
  // 1) S08 handoff.firstUse：状态机记录 / 上游目录 handoff.json / 项目根 handoff.json
  const firstUses = []
  const stateRecord = ctx.state?.stations?.['S08-shots'] ?? {}
  pushFirstUse(firstUses, stateRecord.firstUse)
  const upstreamHandoff = upstreamJson(ctx, 'S08-shots', 'handoff.json')
  pushFirstUse(firstUses, upstreamHandoff?.firstUse)
  const rootHandoff = readProjectJson(ctx, 'handoff.json')
  pushFirstUse(firstUses, rootHandoff?.firstUse)
  if (firstUses.length > 0) reasons.push(`S08 handoff.firstUse 非空（${firstUses.slice(0, 6).join('、')}）`)

  // 2) 本期 S04 有新做素材，第一次进拼图
  const s04 = upstreamJson(ctx, 'S04-assets', 'assets.json')
  const assets = Array.isArray(s04?.assets) ? s04.assets : []
  const newAssets = assets.filter((asset) => isNewAsset(asset))
  if (newAssets.length > 0) reasons.push(`本期 S04 有新做素材第一次进拼图（${newAssets.slice(0, 6).map((asset) => asset.id ?? '?').join('、')}）`)
  else if (!s04 && firstUses.length === 0) {
    state.warn('kaige', '读不到 S08 handoff.firstUse / S04 assets.json：要不要开哥确认判不了', 'S08 交件时写 handoff.firstUse；S04 输出 assets.json')
  }
  const big = reasons.length > 0
  return { big, reasons }
}

function pushFirstUse(list, value) {
  if (Array.isArray(value)) {
    for (const item of value) if (item && String(item).trim()) list.push(String(item).trim())
  } else if (typeof value === 'string' && value.trim()) {
    list.push(value.trim())
  }
}

function isNewAsset(asset) {
  if (!asset || typeof asset !== 'object') return false
  if (asset.source === 'new') return true
  if (asset.new && typeof asset.new === 'object') return true
  if (['new', 'checked', 'samples-ok', 'samples-approved'].includes(String(asset.status))) return true
  return false
}

function checkKaige(state, review, bigChange) {
  const askKaige = review.askKaige && typeof review.askKaige === 'object' ? review.askKaige : {}
  const questions = Array.isArray(askKaige.questions) ? askKaige.questions.filter((item) => String(item ?? '').trim()) : []
  const needed = askKaige.needed === true
  if (bigChange.big) {
    if (!needed) {
      state.fail('kaige', `${bigChange.reasons.join('；')} → askKaige.needed 必须为 true`, '要开哥看：askKaige.needed=true，questions 1–3 条、每条带推荐')
    }
    if (questions.length < 1 || questions.length > 3) {
      state.fail('kaige', `大改动要开哥看，questions 要 1–3 条（现在 ${questions.length} 条）`, '一条消息 ≤3 个问题，每个问题带你的推荐')
    }
  } else if (needed && (questions.length < 1 || questions.length > 3)) {
    state.fail('kaige', `askKaige.needed=true，questions 要 1–3 条（现在 ${questions.length} 条）`, '一条消息 ≤3 个问题，每个问题带你的推荐')
  }
}

function readProjectJson(ctx, rel) {
  const file = join(ctx.project.dir, rel)
  if (!existsSync(file)) return null
  return readJson(file, null)
}

// ════════════════════════════════════════════════════════════════════════
// 小工具
// ════════════════════════════════════════════════════════════════════════
function toNumber(value) {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}
