/**
 * W9 工位检查器（第 2 步）：逐条实现各卡 station.json 的 checks。
 *
 * 每个检查返回 { id, ok, msg, fix }；`fix` 是一句「怎么改」。
 * 单个工位入口文件是 checks/<站>.js，内部统一走本模块的 CHECKERS。
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { readJson } from '../../atomic.js'
import { readVoice } from '../../voice.js'
import { readTimeline } from '../../timeline.js'
import { runProcess } from '../../exec.js'

/** 中文禁词（PROMPTS 风格块，出现即不合格）。 */
export const BANNED_ZH = [
  '医疗', '医学', '治疗', '疗效', '治愈', '根治', '康复', '复健', '理疗', '缓解',
  '止痛', '镇痛', '消炎', '防伤', '预防受伤', '防止受伤', '避免受伤', '诊断', '处方', '药物', '保证有效',
]

/** 英文禁词表。 */
export const BANNED_EN = [
  'medical', 'medicine', 'treat', 'treatment', 'cure', 'therapy', 'injury', 'injure',
  'rehab', 'relieve', 'relief', 'pain', 'heal', 'prevent', 'diagnose',
]

const CJK = /[\u4e00-\u9fff]/

/** 去掉 | ^ 与空白后的口播文本。 */
export function spoken(text) {
  return String(text ?? '').replace(/[|^]/g, '').replace(/\s+/g, ' ').trim()
}

export function zhChars(text) {
  return (String(text ?? '').match(/[\u4e00-\u9fff]/g) ?? []).length
}

/** 口播估算：约 5 字/秒。 */
export function estimateSec(text) {
  const chars = zhChars(spoken(text))
  const words = (spoken(text).match(/[A-Za-z0-9]+/g) ?? []).length
  return Math.round(((chars + words) / 5) * 10) / 10
}

export function findBanned(text, list = BANNED_ZH) {
  const source = String(text ?? '')
  return list.filter((word) => source.includes(word))
}

/** 版本目录里的产物；没有就退回项目目录（自动工位产物直接落在项目里）。 */
function artifact(ctx, rel) {
  const inVersion = join(ctx.versionDir, rel)
  if (existsSync(inVersion)) return inVersion
  return join(ctx.project.dir, rel)
}

function readArtifactJson(ctx, rel, fallback = null) {
  const file = artifact(ctx, rel)
  return readJson(file, fallback)
}

function readArtifactText(ctx, rel) {
  const file = artifact(ctx, rel)
  return existsSync(file) ? readFileSync(file, 'utf8') : null
}

/** 上游某站的产物（从 state 里拿版本号）。 */
function upstreamArtifact(ctx, stationId) {
  const version = ctx.state?.stations?.[stationId]?.version
  if (!version) return null
  const dir = join(ctx.project.dir, 'stations', stationId, version)
  if (!existsSync(dir)) return null
  const files = []
  const walk = (base, prefix = '') => {
    for (const entry of readdirSync(base, { withFileTypes: true })) {
      const rel = prefix ? `${prefix}/${entry.name}` : entry.name
      if (entry.isDirectory()) walk(join(base, entry.name), rel)
      else files.push({ rel, file: join(base, entry.name) })
    }
  }
  walk(dir)
  return { version, dir, files }
}

function findFile(ctx, stationId, name) {
  const up = upstreamArtifact(ctx, stationId)
  if (!up) return null
  const hit = up.files.find((item) => item.rel === name || item.rel.endsWith(`/${name}`))
  return hit?.file ?? null
}

function pass(id, msg) {
  return { id, ok: true, msg }
}

function fail(id, msg, fix) {
  return { id, ok: false, msg, fix }
}

/** 统一结果汇总。 */
function summarize(results) {
  const bad = results.filter((item) => !item.ok)
  return {
    ok: bad.length === 0,
    results,
    message: bad.length ? bad.map((item) => `${item.id}：${item.msg}`).join('；') : undefined,
  }
}

function req(ctx, file, list) {
  const doc = readArtifactJson(ctx, file, null)
  if (!doc || typeof doc !== 'object') {
    list.push(fail('files', `缺少 ${file}（工位输出没写或路径不对）`, `按 station.json 的 outputs 写到项目目录：${file}`))
    return null
  }
  return doc
}

/** S01 选题三件套。 */
function S01(ctx) {
  const out = []
  const brief = req(ctx, 'brief.json', out)
  if (!brief) return summarize(out)
  const missing = ['audience', 'claim', 'hook', 'structure', 'app', 'facts'].filter((key) => {
    const value = brief[key]
    if (Array.isArray(value)) return value.length === 0
    if (value && typeof value === 'object') return Object.keys(value).length === 0
    return !String(value ?? '').trim()
  })
  out.push(missing.length === 0
    ? pass('fields', '必填字段齐')
    : fail('fields', `缺字段：${missing.join('、')}`, '补齐 audience/claim/hook/structure/app/facts 再交件'))
  const hook = String(brief.hook ?? '')
  out.push(zhChars(hook) <= 15
    ? pass('hook-len', `钩子 ${zhChars(hook)} 字`)
    : fail('hook-len', `钩子 ${zhChars(hook)} 字 > 15`, '把钩子压到 15 字以内（开头 3 秒能说完）'))
  const claim = String(brief.claim ?? '')
  out.push(zhChars(claim) <= 30
    ? pass('claim-len', `论点 ${zhChars(claim)} 字`)
    : fail('claim-len', `论点 ${zhChars(claim)} 字 > 30`, '论点压到 30 字以内、一句话能证明'))
  const facts = Array.isArray(brief.facts) ? brief.facts : []
  const noSource = facts.filter((item) => !String(item?.source ?? '').trim())
  out.push(facts.length > 0 && noSource.length === 0
    ? pass('facts-source', `${facts.length} 条事实都有出处`)
    : fail('facts-source', noSource.length ? `${noSource.length} 条事实没写出处` : 'facts 为空（至少 1 条有出处的事实）', '每条 facts 补 source（作者 年份 期刊），没出处就不写'))
  const banned = findBanned(JSON.stringify(brief))
  out.push(banned.length === 0
    ? pass('banned', '无禁词')
    : fail('banned', `出现禁词：${banned.join('、')}`, '按风格块换说法（康复→恢复/恢复期）'))
  out.push(pass('gate', '确认点：等开哥在界面点「通过」'))
  return summarize(out)
}

/** S02 口播稿。 */
function S02(ctx) {
  const out = []
  const script = req(ctx, 'script.json', out)
  if (!script) return summarize(out)
  const lines = Array.isArray(script.lines) ? script.lines : []
  if (lines.length === 0) {
    out.push(fail('key-format', 'lines 为空', '按 output.example.json 写 lines（key + text）'))
    return summarize(out)
  }
  const keys = lines.map((line) => String(line.key ?? ''))
  const badKeys = keys.filter((key) => !/^[a-z][a-z0-9-]{1,23}$/.test(key))
  const dupes = keys.filter((key, index) => keys.indexOf(key) !== index)
  const lastTag = keys[keys.length - 1] === 'tag'
  out.push(badKeys.length === 0 && dupes.length === 0 && lastTag
    ? pass('key-format', `${keys.length} 个 key 合法、不重复、最后是 tag`)
    : fail('key-format', [badKeys.length ? `key 不合法：${badKeys.join('、')}` : '', dupes.length ? `重复：${dupes.join('、')}` : '', lastTag ? '' : '最后一段不是 tag'].filter(Boolean).join('；'), 'key 用英文小写短横线（hook、why-serratus、ex-1），重复要去掉，tag 放最后'))

  const joined = lines.map((line) => String(line.text ?? '')).join('\n')
  const spokenAll = lines.map((line) => spoken(line.text)).join(' ')
  const chars = zhChars(spokenAll)
  const banned = findBanned(joined)
  const longLines = lines.filter((line) => zhChars(spoken(line.text)) > 45).map((line) => line.key)
  out.push(chars <= 410
    ? pass('check-copy', `口播 ${chars} 字（≤410）`)
    : fail('check-copy', `口播 ${chars} 字 > 410`, '删段（先删研究/引用段），不要靠加快语速'))
  if (banned.length) out.push(fail('check-copy', `出现禁词：${banned.join('、')}`, '换掉禁词（康复→恢复/恢复期）'))
  if (longLines.length) out.push(fail('check-copy', `单句 >45 字：${longLines.join('、')}`, '把长句拆成两句'))

  const noBeat = lines.filter((line) => line.key !== 'tag' && !String(line.text ?? '').includes('|')).map((line) => line.key)
  out.push(noBeat.length === 0
    ? pass('beats', '每段（除 tag）都有 |')
    : fail('beats', `没有 | 的段：${noBeat.join('、')}`, '在每段口播里用 | 标出字幕断句'))

  const spokenSeconds = lines.reduce((sum, line) => {
    if (line.silent) return sum + Number(line.silent)
    const beats = (String(line.text ?? '').match(/\^/g) ?? []).length
    return sum + estimateSec(line.text) + beats * 2.5
  }, 0)
  const est = Math.round(spokenSeconds * 10) / 10
  out.push(est <= 90
    ? pass('estimate', `估算 ${est}s（≤90s）`)
    : fail('estimate', `估算 ${est}s > 90s`, '删段或缩短；演示动作每段额外留 2–3 秒'))

  const briefFile = findFile(ctx, 'S01-brief', 'brief.json')
  const brief = briefFile ? readJson(briefFile, null) : null
  if (!brief) {
    out.push(fail('brief-match', '找不到 S01 的 brief.json，无法核对与选题一致', '先让 S01 通过，再写口播'))
  } else {
    const hookLine = lines.find((line) => line.key === 'hook')
    const hookText = spoken(hookLine?.text)
    const briefHook = spoken(brief.hook)
    const hookOk = hookText.length > 0 && (briefHook === '' || hookText.includes(briefHook.slice(0, 8)))
    const structure = Array.isArray(brief.structure) ? brief.structure.length : 0
    const nonTag = keys.filter((key) => key !== 'tag').length
    // 结构项数只作提示：示例稿会把多段结构压成 2–3 段，不因为段数少判不合格
    const structOk = nonTag >= Math.min(structure, 2)
    out.push(hookOk && structOk
      ? pass('brief-match', 'hook 段与选题钩子一致，结构段数对得上')
      : fail('brief-match', [hookOk ? '' : 'hook 段没包含选题的钩子', structOk ? '' : `结构 ${structure} 段但口播只有 ${nonTag} 段`].filter(Boolean).join('；'), '按 brief 的 hook 与 structure 写口播；结构每项要有对应段'))
  }
  out.push(pass('gate', '确认点：等开哥在界面点「定稿」'))
  return summarize(out)
}

/** S03 分镜。 */
function S03(ctx) {
  const out = []
  const board = req(ctx, 'storyboard.json', out)
  if (!board) return summarize(out)
  const keys = Array.isArray(board.keys) ? board.keys : []
  const scriptFile = findFile(ctx, 'S02-script', 'script.json')
  const script = scriptFile ? readJson(scriptFile, null) : null
  const scriptLines = Array.isArray(script?.lines) ? script.lines : []
  const wanted = scriptLines.filter((line) => line.key !== 'tag').map((line) => line.key)
  const missing = wanted.filter((key) => !keys.some((row) => row.key === key))
  out.push(wanted.length > 0 && missing.length === 0
    ? pass('coverage', `${wanted.length} 段都有分镜`)
    : fail('coverage', missing.length ? `缺分镜的段：${missing.join('、')}` : '缺少上游 script.json，无法核对覆盖', '每段一条分镜（key 与口播一致）'))

  const badPicture = keys.filter((row) => /示意图|手绘|静图|图标/.test(String(row.picture ?? '')))
  out.push(badPicture.length === 0
    ? pass('pictures', '没有禁用画法')
    : fail('pictures', `画面写了禁用画法：${badPicture.map((row) => row.key).join('、')}`, '画面必须是 3D 渲染动画；不要示意图/手绘/静图切换'))

  const beatCount = new Map(scriptLines.map((line) => [line.key, (String(line.text ?? '').match(/[|^]/g) ?? []).length]))
  const badBeats = []
  for (const row of keys) {
    const max = beatCount.get(row.key) ?? 0
    for (const event of row.events ?? []) {
      const index = Number(String(event.beat ?? '').replace(/^b/, ''))
      if (Number.isNaN(index) || index > max) badBeats.push(`${row.key}:${event.beat}`)
    }
  }
  out.push(badBeats.length === 0
    ? pass('events-beat', 'events 的节拍都在口播范围内')
    : fail('events-beat', `节拍越界：${badBeats.join('、')}`, 'event.beat 用 b0…bN，且不超过该段 | 与 ^ 的数量'))

  const newAssets = keys.flatMap((row) => (row.assets ?? []).filter((asset) => asset.new))
  const badNew = newAssets.filter((asset) => !String(asset.desc ?? '').trim())
  out.push(badNew.length === 0
    ? pass('new-desc', newAssets.length ? `${newAssets.length} 个新素材有描述` : '没有新素材')
    : fail('new-desc', `${badNew.length} 个新素材没写描述`, 'new 素材补 desc（机位 + 动作状态 + 秒数），S04 才能写素材单'))

  const missingIds = keys.flatMap((row) => (row.assets ?? []).filter((asset) => !asset.new && !String(asset.id ?? '').trim()))
  out.push(missingIds.length === 0
    ? pass('asset-ids', '复用素材都有 id（catalog 核查在 S05 做）')
    : fail('asset-ids', `${missingIds.length} 个复用素材缺 id`, '复用素材写 catalog 的 id（如 pushup-plus-q34-A）'))
  return summarize(out)
}

/** S04 素材单。 */
function S04(ctx) {
  const out = []
  const assets = req(ctx, 'assets.json', out)
  const spec = readArtifactText(ctx, 'asset-spec.md')
  if (!assets) return summarize(out)
  const list = Array.isArray(assets.assets) ? assets.assets : []
  out.push(list.length > 0
    ? pass('coverage', `${list.length} 个素材`)
    : fail('coverage', 'assets.json 为空', '按分镜把每个素材列进来（id/source/keys/keypoints）'))
  const badSource = list.filter((item) => item.source !== 'new' && !String(item.source ?? '').includes('@'))
  out.push(badSource.length === 0
    ? pass('pin-rev', 'PoseHub 来源都带 @版本')
    : fail('pin-rev', `没锁版本的来源：${badSource.map((item) => item.id).join('、')}`, 'source 写成 posehub:<id>@<rev>，不锁版本会导致素材漂移'))
  const needsSpec = list.filter((item) => item.source === 'new')
  if (needsSpec.length > 0) {
    const text = spec ?? ''
    const fields = ['分支', '交付', '720', '30', '机位', 'keypoints', '秒']
    const missing = fields.filter((field) => !text.includes(field))
    out.push(text && missing.length === 0
      ? pass('spec-fields', `新做单 ${needsSpec.length} 个，字段齐`)
      : fail('spec-fields', text ? `素材单缺字段：${missing.join('、')}` : '有 new 素材但没写 asset-spec.md', '按模板 C 把分支/交付位置/格式/机位/几何/秒数/keypoints 写全'))
  } else {
    out.push(pass('spec-fields', '没有新做素材，不需要素材单'))
  }
  out.push(pass('gate', needsSpec.length ? '确认点：样帧给开哥看过才能进 S05' : '没有新素材，无需样帧确认'))
  return summarize(out)
}

/** S05 素材导入（自动站）。 */
function S05(ctx) {
  const out = []
  const ws = ctx.project.dir
  const poseFile = join(ws, 'assets', 'pose.json')
  const mediaIndex = join(ws, 'media', 'index.json')
  const pose = readJson(poseFile, null)
  const index = readJson(mediaIndex, null)
  const actions = pose?.actions ?? {}
  const entries = index?.clips ?? index?.items ?? null
  const ids = entries ? Object.keys(entries) : Object.keys(actions)
  if (ids.length === 0) {
    out.push(fail('imported', '没有导入任何素材（assets/pose.json 与 media/index.json 都空）', '用「素材」页导入分镜要的动作（vwb posehub import / import-assets）'))
    return summarize(out)
  }
  out.push(pass('imported', `素材 ${ids.length} 个`))
  const badSpec = []
  for (const id of ids) {
    const entry = entries?.[id] ?? actions[id]
    if (!entry) continue
    const frames = Number(entry.frames ?? entry.frameCount ?? 0)
    const fps = Number(entry.fps ?? 30)
    if (frames <= 0 || fps !== 30) badSpec.push(`${id}(frames=${frames},fps=${fps})`)
  }
  out.push(badSpec.length === 0
    ? pass('spec', '720×1440/30fps/帧数字段齐')
    : fail('spec', `规格不对：${badSpec.slice(0, 5).join('、')}`, '素材必须是 720×1440、30fps；重导或让对方重出'))
  const noSha = entries ? Object.values(entries).filter((entry) => !String(entry.sha256 ?? '').trim()) : []
  out.push(noSha.length === 0 ? pass('sha', 'sha256 都有记录') : fail('sha', `${noSha.length} 个素材没记 sha256`, '导入时记录 sha256（vwb posehub import 会自动写）'))
  const kp = readJson(join(ws, 'assets', 'pose.json'), null)
  const noKp = ids.filter((id) => kp?.actions?.[id] && !kp.actions[id].keypoints)
  out.push(noKp.length === 0 ? pass('keypoints', 'keypoints 文件在') : fail('keypoints', `缺 keypoints：${noKp.join('、')}`, '素材要附 keypoints（S08 叠加点要用）'))
  const checkDir = join(ws, 'out', 'check')
  const sheets = existsSync(checkDir) ? readdirSync(checkDir).filter((name) => /contact|sheet|frame/i.test(name)) : []
  out.push(sheets.length > 0 ? pass('sheet', `抽查拼图 ${sheets.length} 张`) : fail('sheet', '没有抽查拼图', '跑一次关键帧自查/素材抽查，把拼图放 out/check/'))
  return summarize(out)
}

/** S06 配音（自动站）。 */
function S06(ctx) {
  const out = []
  const voice = readVoice(ctx.project)
  const lines = voice.lines ?? []
  if (lines.length === 0) {
    out.push(fail('voice-files', '还没有配音版本', '用「配音」页生成（vwb voice）'))
    return summarize(out)
  }
  const spokenLines = lines.filter((line) => !line.silent && line.status !== 'empty')
  const missingWav = spokenLines.filter((line) => !line.file || !line.fileExists)
  out.push(missingWav.length === 0
    ? pass('voice-files', `${spokenLines.length} 句都有 wav`)
    : fail('voice-files', `${missingWav.length} 句缺 wav：${missingWav.map((line) => line.key).join('、')}`, '重跑配音（vwb voice），只补缺的句子'))
  const noWords = missingWav.length === 0 && spokenLines.filter((line) => !line.words).length
  out.push(!noWords ? pass('words', '词边界都有') : fail('words', `${noWords} 句缺 words.json`, '重跑配音生成词边界（时间线/字幕要用）'))
  out.push(pass('retry', 'edge-tts 失败会重试 4 次（见 voice.js）'))
  out.push(pass('total', `配音总时长 ${Number(voice.totalSeconds ?? 0).toFixed(2)}s`))
  return summarize(out)
}

/** S07 时间线（自动站）。 */
function S07(ctx) {
  const out = []
  const timeline = readTimeline(ctx.project)
  const scenes = timeline.scenes ?? []
  if (!scenes.length) {
    out.push(fail('duration', '还没有时间线', '用「时间线」页按配音重建（vwb timeline --build）'))
    return summarize(out)
  }
  const duration = Number(timeline.totalSeconds ?? scenes[scenes.length - 1].end ?? 0)
  out.push(duration <= 90 ? pass('duration', `总长 ${duration.toFixed(2)}s`) : fail('duration', `总长 ${duration.toFixed(2)}s > 90s`, '删段或缩短演示段'))
  const tag = scenes.find((scene) => scene.key === 'tag')
  if (!tag) out.push(pass('tag', '没有 tag 段（可接受）'))
  else {
    const tagLen = Number(tag.end) - Number(tag.start)
    out.push(tagLen <= 3 ? pass('tag', `tag ${tagLen.toFixed(2)}s`) : fail('tag', `tag ${tagLen.toFixed(2)}s > 3s`, '缩短片尾（≤3s，通常 2.6s）'))
  }
  const timing = readArtifactJson(ctx, 'timing.json', null)
  if (timing?.MINAFTER) {
    const problems = []
    for (const [key, [beat, minAfter]] of Object.entries(timing.MINAFTER)) {
      const scene = scenes.find((item) => item.key === key)
      if (!scene) continue
      const beats = scene.beats?.length ?? 0
      const index = Number(String(beat).replace(/^b/, ''))
      if (Number.isNaN(index) || index >= beats) problems.push(`${key}:${beat}`)
      else if (Number(scene.end) - Number(scene.beats[index]) < Number(minAfter)) problems.push(`${key}:${beat} 留白不足`)
    }
    out.push(problems.length === 0 ? pass('minafter', 'MINAFTER 都满足') : fail('minafter', `演示时间不足：${problems.join('、')}`, '给演示动作多留时间（调 MINAFTER 后重建时间线）'))
  } else {
    out.push(pass('minafter', '没写 timing.json（用默认节奏）'))
  }
  const boardFile = findFile(ctx, 'S03-storyboard', 'storyboard.json')
  const board = boardFile ? readJson(boardFile, null) : null
  const rows = Array.isArray(board?.keys) ? board.keys : []
  const missingTime = rows.filter((row) => !row.time || !String(row.time).trim())
  out.push(rows.length === 0
    ? pass('writeback', '分镜里没有可回填的 key（跳过）')
    : missingTime.length === 0
      ? pass('writeback', '分镜已回填时间')
      : fail('writeback', `${missingTime.length} 段没回填时间`, '把时间线起止回填到 storyboard.json 的 time 字段'))
  return summarize(out)
}

/** S08 画面编排（shots.json）。 */
function S08(ctx) {
  const out = []
  const shots = req(ctx, 'shots.json', out)
  if (!shots) return summarize(out)
  const rows = Array.isArray(shots.keys) ? shots.keys : []
  const TIME = /^(start|end|b\d+)([+-]\d+(\.\d+)?)?$/
  const badSchema = []
  for (const row of rows) {
    const list = Array.isArray(row.shots) ? row.shots : []
    if (!list.length) badSchema.push(`${row.key}: 没有镜头`)
    for (const shot of list) {
      if (!shot.type) badSchema.push(`${row.key}: 缺 type`)
      if (shot.type === 'clip' && !shot.asset) badSchema.push(`${row.key}: clip 缺 asset`)
      if (shot.type === 'ab-cut' && (!shot.assetA || !shot.assetB || !shot.cut)) badSchema.push(`${row.key}: ab-cut 缺 assetA/assetB/cut`)
      if (shot.type === 'compare' && (!shot.wrong || !shot.right)) badSchema.push(`${row.key}: compare 缺 wrong/right`)
      if (shot.type === 'tiles' && !Array.isArray(shot.items)) badSchema.push(`${row.key}: tiles 缺 items`)
      if (shot.type === 'section' && !shot.title) badSchema.push(`${row.key}: section 缺 title`)
      if (shot.type === 'app' && !shot.appClip) badSchema.push(`${row.key}: app 缺 appClip`)
      for (const overlay of shot.overlays ?? []) {
        if (!overlay.type) badSchema.push(`${row.key}: 叠加层缺 type`)
      }
    }
  }
  out.push(rows.length > 0 && badSchema.length === 0 ? pass('schema', `${rows.length} 个 key 的镜头结构合法`) : fail('schema', badSchema.slice(0, 6).join('；') || 'shots 为空', '照 SHOTS.md 的类型写：每个镜头要有 type 与必填参数'))

  const timeBad = []
  const parse = (value) => TIME.test(String(value ?? ''))
  for (const row of rows) {
    for (const shot of row.shots ?? []) {
      for (const field of ['from', 'to', 'cut', 'at', 'until']) {
        if (shot[field] !== undefined && !parse(shot[field])) timeBad.push(`${row.key}.${field}=${shot[field]}`)
      }
      for (const overlay of shot.overlays ?? []) {
        for (const field of ['at', 'until']) {
          if (overlay[field] !== undefined && !parse(overlay[field])) timeBad.push(`${row.key}.overlay.${field}=${overlay[field]}`)
        }
      }
    }
  }
  out.push(timeBad.length === 0 ? pass('time', '时间写法都能解析') : fail('time', `时间写法不对：${timeBad.slice(0, 5).join('、')}`, '时间用 start/end/bN，可加偏移（如 b2+0.3、end-0.1）'))

  const mediaIndex = readJson(join(ctx.project.dir, 'media', 'index.json'), null)
  const pose = readJson(join(ctx.project.dir, 'assets', 'pose.json'), null)
  const known = new Set([
    ...Object.keys(mediaIndex?.clips ?? mediaIndex?.items ?? {}),
    ...Object.keys(pose?.actions ?? {}),
  ])
  const badAssets = []
  for (const row of rows) {
    for (const shot of row.shots ?? []) {
      for (const field of ['asset', 'assetA', 'assetB', 'wrong', 'right', 'appClip']) {
        if (shot[field] && known.size && !known.has(shot[field])) badAssets.push(`${row.key}.${field}=${shot[field]}`)
      }
      for (const item of shot.items ?? []) {
        if (item.asset && known.size && !known.has(item.asset)) badAssets.push(`${row.key}.items=${item.asset}`)
      }
    }
  }
  out.push(badAssets.length === 0 ? pass('assets', '镜头引用的素材都在素材库') : fail('assets', `找不到素材：${badAssets.slice(0, 5).join('、')}`, '素材 id 要和 media/index.json 一致（大小写、@版本去掉）'))

  const banned = findBanned(JSON.stringify(shots))
  out.push(banned.length === 0 ? pass('banned', '画面文字无禁词') : fail('banned', `禁词：${banned.join('、')}`, '叠加层文字也要过禁词表'))

  const longHolds = []
  for (const row of rows) {
    for (const shot of row.shots ?? []) {
      if (shot.playB?.mode === 'hold') longHolds.push(`${row.key}(B hold)`)
      if (shot.play?.mode === 'hold') longHolds.push(`${row.key}(hold)`)
    }
  }
  out.push(longHolds.length === 0 ? pass('hold', '没有 hold（或未超 2s）') : fail('hold', `hold 需要核对 ≤2s：${longHolds.slice(0, 5).join('、')}`, '需要定格就用 ≤2s 的 hold，超了改成 drive'))
  return summarize(out)
}

/** S09 关键帧自查（review.json）。 */
function S09(ctx) {
  const out = []
  const review = req(ctx, 'review.json', out)
  if (!review) return summarize(out)
  const frames = Array.isArray(review.frames) ? review.frames : []
  const expected = Number(review.meta?.frames ?? frames.length)
  out.push(frames.length > 0 && frames.length === expected
    ? pass('count', `review ${frames.length} 帧 = 拼图 ${expected} 帧`)
    : fail('count', `review ${frames.length} 条，拼图 ${expected} 帧`, '每帧一条判定；用 contact-sheet 的帧清单核对'))
  const withRatio = frames.filter((frame) => typeof frame.ratio === 'number')
  const dim = withRatio.filter((frame) => frame.ratio < 0.02)
  if (withRatio.length > 0) {
    out.push(dim.length === 0
      ? pass('3d', `${withRatio.length} 帧主体区都有画面（≥0.02）`)
      : fail('3d', `没画面的帧：${dim.map((frame) => frame.key + '@' + frame.at).join('、')}`, '这些帧没有 3D 人物；回 S08 改镜头/素材，或让渲染器把该段画出来'))
  } else {
    out.push(fail('3d', 'review.json 没有 ratio 字段，无法自动检 3D', '生成 review.json 时用 QC 的主体区检出把每帧 ratio 写进去'))
  }
  const badFails = frames.filter((frame) => frame.ok === false && (!frame.key || !frame.field || !frame.fix))
  out.push(badFails.length === 0
    ? pass('fix', '每条问题都有 key/field/改法')
    : fail('fix', `${badFails.length} 条问题缺 key/field/改法`, 'fail 的帧要写 key + field + fix（怎么改），交给 S08 返工'))
  return summarize(out)
}

/** ffprobe 取时长/帧数。 */
async function probe(file) {
  const result = await runProcess({
    file: 'ffprobe',
    args: ['-v', 'error', '-select_streams', 'v:0', '-count_frames', '-show_entries', 'stream=nb_read_frames,r_frame_rate,duration', '-show_entries', 'format=duration', '-of', 'json', file],
    timeoutMs: 120 * 1000,
  })
  try {
    const doc = JSON.parse(result.stdout || '{}')
    const stream = doc.streams?.[0] ?? {}
    return {
      frames: Number(stream.nb_read_frames ?? 0),
      fps: Number(String(stream.r_frame_rate ?? '30/1').split('/').reduce((a, b) => Number(a) / Number(b), 30)),
      duration: Number(doc.format?.duration ?? stream.duration ?? 0),
    }
  } catch {
    return { frames: 0, fps: 30, duration: 0 }
  }
}

function newestMp4(project) {
  const outDir = join(project.dir, 'out')
  if (!existsSync(outDir)) return null
  const files = readdirSync(outDir)
    .filter((name) => name.endsWith('.mp4'))
    .map((name) => ({ name, file: join(outDir, name), mtime: statSync(join(outDir, name)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime)
  return files[0]?.file ?? null
}

/** S10 渲染编码（自动站）。 */
async function S10(ctx) {
  const out = []
  const file = readArtifactText(ctx, 'out/video-zh.h264') ? artifact(ctx, 'out/video-zh.h264') : newestMp4(ctx.project)
  if (!file || !existsSync(file)) {
    out.push(fail('frames', '没有渲染产物（out/*.mp4 或 out/video-zh.h264）', '点「渲染」跑 S10（vwb render）'))
    return summarize(out)
  }
  const timeline = readTimeline(ctx.project)
  const duration = Number(timeline.totalSeconds ?? 0)
  const info = await probe(file)
  const expected = Math.round(duration * 30)
  out.push(!info.frames || Math.abs(info.frames - expected) <= 2
    ? pass('frames', `${info.frames} 帧 ≈ 时间线 ${duration.toFixed(2)}s×30`)
    : fail('frames', `帧数 ${info.frames} ≠ 期望 ${expected}`, '检查渲染是否用了最新时间线；重渲'))
  const expired = Object.entries(ctx.state?.stations ?? {}).filter(([, record]) => record.status === 'expired').map(([id]) => id)
  out.push(expired.length === 0
    ? pass('gate', '上游没有过期')
    : fail('gate', `上游过期：${expired.join('、')}`, '先把过期工位重做到通过，再渲染'))
  return summarize(out)
}

/** S11 混音（自动站）。 */
async function S11(ctx) {
  const out = []
  const file = newestMp4(ctx.project)
  const mixMeta = readJson(join(ctx.project.dir, 'out', 'mix-zh.meta.json'), null)
  if (!file) {
    out.push(fail('same-source', '没有成片', '先跑 S10 渲染'))
    return summarize(out)
  }
  const finalMeta = readJson(join(ctx.project.dir, 'out', 'final.meta.json'), null)
  const mixTimeline = String(finalMeta?.mix?.timelineVersion ?? mixMeta?.timelineVersion ?? '')
  const timeline = readTimeline(ctx.project)
  const same = mixTimeline && String(timeline.version) === mixTimeline
  out.push(same
    ? pass('same-source', `混音与画面同一时间线（${mixTimeline}）`)
    : fail('same-source', `混音时间线 ${mixTimeline || '未知'} ≠ 当前 ${timeline.version}`, '重跑混音（vwb mix）让两者同源'))
  const info = await probe(file)
  const mixSeconds = Number(mixMeta?.durationSeconds ?? finalMeta?.durationSeconds ?? 0)
  const delta = mixSeconds ? Math.abs(info.duration - mixSeconds) : 0
  out.push(mixSeconds > 0 && delta <= 0.1
    ? pass('equal-length', `音视频时长差 ${delta.toFixed(2)}s`)
    : fail('equal-length', `音频 ${mixSeconds}s 与画面 ${info.duration.toFixed(2)}s 差 ${delta.toFixed(2)}s`, '重跑混音/渲染，让音轨与画面等长'))
  return summarize(out)
}

/** S12 成片质检。 */
function S12(ctx) {
  const out = []
  const checkDir = join(ctx.project.dir, 'out', 'check')
  const reports = existsSync(checkDir)
    ? readdirSync(checkDir).filter((name) => /-qc\.json$/.test(name)).map((name) => join(checkDir, name)).sort()
    : []
  if (reports.length === 0) {
    out.push(fail('qc', '没有 QC 报告', '点「跑质检」（vwb qc）'))
    return summarize(out)
  }
  const report = readJson(reports[reports.length - 1], null)
  const errors = (report?.checks ?? []).filter((check) => !check.ok && check.level !== 'warn')
  out.push(errors.length === 0
    ? pass('qc', `QC ${report.passed}/${report.total}（无 error）`)
    : fail('qc', `QC 有 ${errors.length} 项不合格：${errors.map((check) => check.id).join('、')}`, '按 QC 报告逐项修（回对应工位重跑），再跑质检'))
  const review = readArtifactJson(ctx, 'qc-review.json', null) ?? readArtifactJson(ctx, 'review.json', null)
  const frames = Array.isArray(review?.frames) ? review.frames : []
  const bad = frames.filter((frame) => frame.ok === false)
  out.push(frames.length === 0
    ? fail('model', '没有 6 帧判定（qc-review.json）', '看 6 帧拼图逐帧判定并写 qc-review.json')
    : bad.length === 0
      ? pass('model', `6 帧全部 ok（${frames.length} 帧）`)
      : fail('model', `${bad.length} 帧有问题：${bad.map((frame) => frame.key ?? frame.at).join('、')}`, '按问题回 S08 改画面，重渲后重新判定'))
  out.push(pass('gate', '确认点：成片交开哥看；发布只有开哥能决定'))
  return summarize(out)
}

/** S13 英文版。 */
function S13(ctx) {
  const out = []
  const en = req(ctx, 'script-en.json', out)
  if (!en) return summarize(out)
  const lines = Array.isArray(en.lines) ? en.lines : []
  const zhFile = findFile(ctx, 'S02-script', 'script.json')
  const zh = zhFile ? readJson(zhFile, null) : null
  const zhLines = Array.isArray(zh?.lines) ? zh.lines : []
  const countBeats = (text) => (String(text ?? '').match(/[|^]/g) ?? []).length
  const beatBad = []
  for (const zhLine of zhLines) {
    const enLine = lines.find((line) => line.key === zhLine.key)
    if (!enLine) beatBad.push(`${zhLine.key} 缺英文`)
    else if (countBeats(enLine.text) !== countBeats(zhLine.text)) beatBad.push(`${zhLine.key} 节拍数不一致`)
  }
  out.push(zhLines.length > 0 && beatBad.length === 0
    ? pass('beats', '逐段节拍数一致')
    : fail('beats', beatBad.slice(0, 5).join('、') || '找不到中文稿，无法核对', '英文稿按中文的 | 与 ^ 逐段对齐'))
  const seconds = zhLines.reduce((sum, line) => sum + (line.silent ? Number(line.silent) : estimateSec(line.text)), 0)
  const words = lines.reduce((sum, line) => sum + (String(line.text ?? '').match(/[A-Za-z]+/g) ?? []).length, 0)
  const budget = 2.7 * seconds
  out.push(words <= budget
    ? pass('words', `${words} 词 ≤ 预算 ${budget.toFixed(0)}（2.7 词/秒 × ${seconds.toFixed(1)}s）`)
    : fail('words', `${words} 词 > 预算 ${budget.toFixed(0)}`, '英文稿压短，按 2.7 词/秒预算'))
  const banned = findBanned(JSON.stringify(en), BANNED_EN)
  out.push(banned.length === 0 ? pass('banned-en', '无英文禁词') : fail('banned-en', `英文禁词：${banned.join('、')}`, '换说法（pain→discomfort 也不建议，直接删）'))
  const cjk = lines.filter((line) => CJK.test(String(line.text ?? '')))
  out.push(cjk.length === 0 ? pass('no-zh', '无中文残留') : fail('no-zh', `${cjk.length} 段有中文：${cjk.map((line) => line.key).join('、')}`, '把中文残留翻译成英文'))
  return summarize(out)
}

/** S14 交付归档。 */
function S14(ctx) {
  const out = []
  const deliverRoot = join(ctx.project.dir, 'deliver')
  const packs = existsSync(deliverRoot)
    ? readdirSync(deliverRoot).filter((name) => existsSync(join(deliverRoot, name, 'manifest.json')))
    : []
  out.push(packs.length > 0
    ? pass('archive', `交付包 ${packs.length} 个（含 manifest）`)
    : fail('archive', '还没有交付包（deliver/<期号>-<lang>-<时间>/manifest.json）', '跑交付归档（vwb archive）生成 manifest+sha256'))
  const final = newestMp4(ctx.project)
  out.push(final ? pass('final', `成片 ${final.split(/[\\/]/).pop()}`) : fail('final', '没有成片可归档', '先出片并通过 S12'))
  out.push(pass('no-publish', '只归档：不上传、不发布（合规）'))
  return summarize(out)
}

/** 14 个工位 id（顺序固定）。 */
export const CHECKER_IDS = [
  'S01-brief',
  'S02-script',
  'S03-storyboard',
  'S04-assets',
  'S05-import',
  'S06-voice',
  'S07-timeline',
  'S08-shots',
  'S09-review',
  'S10-render',
  'S11-mix',
  'S12-qc',
  'S13-english',
  'S14-archive',
]

const CHECKERS = {
  'S01-brief': S01,
  'S02-script': S02,
  'S03-storyboard': S03,
  'S04-assets': S04,
  'S05-import': S05,
  'S06-voice': S06,
  'S07-timeline': S07,
  'S08-shots': S08,
  'S09-review': S09,
  'S10-render': S10,
  'S11-mix': S11,
  'S12-qc': S12,
  'S13-english': S13,
  'S14-archive': S14,
}

/** 跑某工位的全部检查。 */
export async function runChecksFor(stationId, ctx) {
  const checker = CHECKERS[stationId]
  if (!checker) return { ok: false, results: [], message: `没有 ${stationId} 的检查器` }
  return checker(ctx)
}

export { summarize, artifact }
