/**
 * W9 工位检查器：S03-storyboard（分镜素材表）。
 *
 * 逐条实现 stations/S03-storyboard/STATION.md §6.1 的机器检查（id 与卡一致）。
 * 产物只从 ctx.versionDir（交件快照）读；上游 S02 的 script.json 走 upstreamJson。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {applyLevels,  spoken, stripPunct, beatTexts, upstreamJson, findBannedZh, pass, fail, summarize } from './_shared.js'

export const stationId = 'S03-storyboard'

const KINDS = new Set(['body', 'prop'])
const CAMERAS = new Set(['q34', 'side', 'front', 'back', 'top', 'turntable'])
const MODES = new Set(['主动', '被动', '-'])
const BBOY_WORDS = ['横叉', '一字马']
const PICTURE_BANNED = ['示意图', '示意', '手绘', '图标', '火柴人', '静图', '静帧切换', '定帧', '文字卡', '幻灯']
const LITERAL_TRIGGERS = [
  '撑', '趴', '坐', '站', '跪', '躺', '抬', '压', '倒', '转', '推', '拉',
  '往左', '往右', '往前', '往后', '朝上', '朝前', '被动', '主动',
  '凳子', '桌子', '哑铃', '扫帚',
]
const HOLDS = /静止|停在/

/** 严格读本工位产物：只认 versionDir，不回落项目目录。 */
function readOutput(ctx, rel) {
  if (!ctx.versionDir) return { ok: false, reason: '没有交件版本目录' }
  const file = join(ctx.versionDir, rel)
  if (!existsSync(file)) return { ok: false, reason: `版本目录里没有 ${rel}` }
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'))
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      return { ok: false, reason: `${rel} 不是 JSON 对象` }
    }
    return { ok: true, data }
  } catch (error) {
    return { ok: false, reason: `${rel} 不是合法 JSON（${error.message}）` }
  }
}

function isObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function nonEmpty(value) {
  return typeof value === 'string' && value.trim().length > 0
}

function assetsOf(row) {
  return Array.isArray(row?.assets) ? row.assets.filter(isObject) : []
}

function eventsOf(row) {
  return Array.isArray(row?.events) ? row.events.filter(isObject) : []
}

/** 任务包给了素材清单时，取出已知 id（没给就无法核 id，只核 from）。 */
function knownAssetIds(ctx) {
  const known = new Set()
  const inputs = isObject(ctx.inputs) ? ctx.inputs : {}
  const sources = [inputs.catalog, inputs.catalogIds, inputs.mediaIds, inputs.priorMedia]
  for (const source of sources) {
    if (Array.isArray(source)) {
      for (const item of source) {
        if (typeof item === 'string' && item.trim()) known.add(item.trim())
        else if (isObject(item) && typeof item.id === 'string' && item.id.trim()) known.add(item.id.trim())
      }
    } else if (isObject(source)) {
      for (const key of Object.keys(source)) if (key.trim()) known.add(key.trim())
    }
  }
  return known
}

/** 新素材规格缺什么（new-spec 与 asset-see 共用）。 */
function specProblems(asset) {
  const problems = []
  const kind = String(asset.kind ?? '')
  if (!KINDS.has(kind)) problems.push('kind 不是 body/prop')
  if (!CAMERAS.has(String(asset.camera ?? ''))) problems.push('camera 不合法')
  if (!nonEmpty(asset.state)) problems.push('缺 state')
  if (!nonEmpty(asset.timing)) problems.push('缺 timing')
  else if (!/\d/.test(asset.timing) || !/(s|帧)/.test(asset.timing)) problems.push('timing 要含数字和「s」或「帧」')
  if (!nonEmpty(asset.onlyMoves)) problems.push('缺 onlyMoves')
  if (kind === 'body') {
    const geometry = isObject(asset.geometry) ? asset.geometry : {}
    const side = nonEmpty(geometry.side) ? geometry.side.trim() : ''
    const front = nonEmpty(geometry.front) ? geometry.front.trim() : ''
    if (!side || !front) problems.push('body 要同时写 geometry.side 和 geometry.front（不适用写 -）')
    else if (side === '-' && front === '-') problems.push('geometry.side/front 不能都是 -')
    if (!MODES.has(String(asset.mode ?? ''))) problems.push('mode 不是 主动/被动/-')
  }
  if (!Array.isArray(asset.keypoints)) problems.push('keypoints 不是数组')
  return problems
}

/** compare 用：素材的 camera/shot；带 see 的从首次出现的完整描述里取。 */
function cameraShotOf(asset, rowByKey) {
  if (!isObject(asset)) return { camera: '', shot: '' }
  const camera = nonEmpty(asset.camera) ? asset.camera.trim() : ''
  const shot = nonEmpty(asset.shot) ? asset.shot.trim() : ''
  if (camera && shot) return { camera, shot }
  const see = nonEmpty(asset.see) ? asset.see.trim() : ''
  const target = see ? rowByKey.get(see) : null
  if (target) {
    const id = String(asset.id ?? '')
    const full = assetsOf(target).find((item) => String(item.id ?? '') === id)
    if (full) {
      return {
        camera: camera || (nonEmpty(full.camera) ? full.camera.trim() : ''),
        shot: shot || (nonEmpty(full.shot) ? full.shot.trim() : ''),
      }
    }
  }
  return { camera, shot }
}

function collectStrings(value, out = []) {
  if (typeof value === 'string') out.push(value)
  else if (Array.isArray(value)) for (const item of value) collectStrings(item, out)
  else if (isObject(value)) for (const item of Object.values(value)) collectStrings(item, out)
  return out
}

function rowKey(row) {
  return String(row?.key ?? '')
}

export function runChecks(ctx) {
  const results = []

  const loaded = readOutput(ctx, 'storyboard.json')
  if (!loaded.ok) {
    results.push(fail('files', `读不到 storyboard.json：${loaded.reason}`, '按 stations/S03-storyboard/output.example.json 把 storyboard.json 写到项目根目录再交件'))
    return summarize(applyLevels(stationId, results))
  }
  const board = loaded.data
  if (!Array.isArray(board.keys) || board.keys.length === 0) {
    results.push(fail('files', 'storyboard.json 没写 keys（或为空）', '按 output.example.json 给每个 key 一条分镜（picture/beatText/assets/events/literal）'))
    return summarize(results)
  }
  const rows = board.keys.filter(isObject)
  const rowByKey = new Map(rows.map((row) => [rowKey(row), row]))

  // 上游：S02 的 script.json
  const script = upstreamJson(ctx, 'S02-script', 'script.json')
  const scriptLines = Array.isArray(script?.lines) ? script.lines.filter(isObject) : []
  const scriptOk = scriptLines.length > 0
  const scriptByKey = new Map(scriptLines.map((line) => [String(line.key ?? ''), line]))
  if (!scriptOk) results.push(fail('upstream', '缺 S02 的产物 script.json', '先让 S02 通过再交 S03'))

  // coverage：script 每个 key（tag 除外）恰好一次、顺序相同、不多出
  if (scriptOk) {
    const expected = scriptLines.map((line) => String(line.key ?? '')).filter((key) => key && key !== 'tag')
    const actual = rows.map(rowKey)
    const problems = []
    const counts = new Map()
    for (const key of actual) counts.set(key, (counts.get(key) ?? 0) + 1)
    for (const key of expected) {
      const count = counts.get(key) ?? 0
      if (count === 0) problems.push(`缺 ${key}`)
      else if (count > 1) problems.push(`${key} 出现 ${count} 次`)
    }
    const expectedSet = new Set(expected)
    for (const key of new Set(actual)) {
      if (!expectedSet.has(key)) problems.push(`多出 ${key || '(空 key)'}`)
    }
    const order = actual.filter((key) => expectedSet.has(key))
    if (order.length === expected.length && order.some((key, index) => key !== expected[index])) problems.push('顺序与 script 不一致')
    results.push(
      problems.length === 0
        ? pass('coverage', `${expected.length} 段都恰好一条分镜、顺序对`)
        : fail('coverage', problems.slice(0, 6).join('；'), '补齐/删多余/按 script 顺序排'),
    )
  }

  // beat-text：beatText 与检查器从 script 算出的完全相同
  if (scriptOk) {
    const problems = []
    for (const row of rows) {
      const line = scriptByKey.get(rowKey(row))
      if (!line) continue
      const expected = beatTexts(line.text)
      const actual = Array.isArray(row.beatText) ? row.beatText.map((item) => String(item ?? '').trim()) : null
      if (!actual) {
        problems.push(`${rowKey(row)} 缺 beatText`)
        continue
      }
      if (actual.length !== expected.length) {
        problems.push(`${rowKey(row)} 抄了 ${actual.length} 拍，应为 ${expected.length} 拍`)
        continue
      }
      const badIndex = actual.findIndex((item, index) => item !== expected[index])
      if (badIndex >= 0) problems.push(`${rowKey(row)} 第 ${badIndex + 1} 拍不一致（${actual[badIndex]} ≠ ${expected[badIndex]}）`)
    }
    results.push(
      problems.length === 0
        ? pass('beat-text', '每段 beatText 与 script 一致')
        : fail('beat-text', problems.slice(0, 5).join('；'), '照卡第 1 步重抄：^ 换成 |，按 | 切开，去掉空块，一块一拍'),
    )
  }

  // beat-range：event.beat 形如 b<整数>，且 < beatText.length
  const beatProblems = []
  for (const row of rows) {
    const length = Array.isArray(row.beatText) ? row.beatText.length : 0
    for (const event of eventsOf(row)) {
      const beat = String(event.beat ?? '')
      const match = /^b(\d+)$/.exec(beat)
      if (!match) beatProblems.push(`${rowKey(row)}:${beat || '(空)'}`)
      else if (Number(match[1]) >= length) beatProblems.push(`${rowKey(row)}:${beat}`)
    }
  }
  results.push(
    beatProblems.length === 0
      ? pass('beat-range', 'events 的 beat 都在本段拍数内')
      : fail('beat-range', `beat 不合法或越界：${beatProblems.slice(0, 6).join('、')}`, '改成存在的节拍（b0…bN，N < beatText.length）'),
  )

  // events-min：每段至少 1 个 event；demo:true 的段至少 3 个
  const eventProblems = []
  for (const row of rows) {
    const count = eventsOf(row).length
    if (count < 1) eventProblems.push(`${rowKey(row)} 没有 event`)
    const line = scriptOk ? scriptByKey.get(rowKey(row)) : null
    if (line && line.demo === true && count < 3) eventProblems.push(`${rowKey(row)}（演示段）只有 ${count} 个 event`)
  }
  results.push(
    eventProblems.length === 0
      ? pass('events-min', '每段都有 event，演示段 ≥3 个')
      : fail('events-min', eventProblems.slice(0, 6).join('；'), '补事件：演示段至少「名字 / 开始 / 回来」3 个'),
  )

  // asset-exists：new:true，或 id 在 catalog/上期 media 清单里且 from 非空；role:app 可 id:null 但 from 非空
  const known = knownAssetIds(ctx)
  const assetProblems = []
  let reused = 0
  for (const row of rows) {
    for (const asset of assetsOf(row)) {
      if (asset.new === true) continue
      const id = nonEmpty(asset.id) ? asset.id.trim() : ''
      const from = nonEmpty(asset.from) ? asset.from.trim() : ''
      const role = String(asset.role ?? '')
      if (role === 'app' && !id) {
        if (!from) assetProblems.push(`${rowKey(row)}:app 素材缺 from`)
        continue
      }
      reused += 1
      if (!id) assetProblems.push(`${rowKey(row)}: 复用素材缺 id`)
      else if (!from) assetProblems.push(`${rowKey(row)}:${id} 缺 from`)
      else if (known.size && !known.has(id)) assetProblems.push(`${rowKey(row)}:${id} 不在素材清单`)
    }
  }
  results.push(
    assetProblems.length === 0
      ? pass('asset-exists', known.size ? `${reused} 个复用素材都在素材清单里` : `${reused} 个复用素材都有 id 和 from（本次没给 catalog 清单，没法核 id）`)
      : fail('asset-exists', assetProblems.slice(0, 6).join('；'), '改成 catalog/上期 media 里真实存在的 id 并写 from，或标 new:true 走需新做'),
  )

  // asset-see：带 see 的素材，see 指向的 key 里有同 id 的完整新素材描述
  const seeProblems = []
  for (const row of rows) {
    for (const asset of assetsOf(row)) {
      const see = nonEmpty(asset.see) ? asset.see.trim() : ''
      if (!see) continue
      const id = String(asset.id ?? '')
      const target = rowByKey.get(see)
      const candidate = target
        ? assetsOf(target).find((item) => String(item.id ?? '') === id && item.new === true && !nonEmpty(item.see) && specProblems(item).length === 0)
        : null
      if (!candidate) seeProblems.push(`${rowKey(row)}:${id || '(无 id)'} → see:${see}`)
    }
  }
  results.push(
    seeProblems.length === 0
      ? pass('asset-see', 'see 都指向完整的首次描述')
      : fail('asset-see', `see 找不到完整描述：${seeProblems.slice(0, 6).join('、')}`, '在首次出现的 key 里把这个 id 的 kind/camera/state/geometry/mode/timing/onlyMoves/keypoints 写全，再在别处用 see'),
  )

  // new-spec：new:true 且无 see 的素材要写全规格
  const specIssues = []
  for (const row of rows) {
    for (const asset of assetsOf(row)) {
      if (asset.new !== true || nonEmpty(asset.see)) continue
      for (const problem of specProblems(asset)) specIssues.push(`${rowKey(row)}:${asset.id ?? '(无 id)'} ${problem}`)
    }
  }
  results.push(
    specIssues.length === 0
      ? pass('new-spec', '新素材规格都写全了')
      : fail('new-spec', specIssues.slice(0, 6).join('；'), '按卡第 4 步补全：kind/camera/state/geometry.side+front/mode/timing/onlyMoves/keypoints'),
  )

  // ab-pair：同前缀 -A/-B 新素材 timing 逐字相同；B 的 state 写同帧对齐
  const fullNew = []
  for (const row of rows) {
    for (const asset of assetsOf(row)) {
      if (asset.new === true && !nonEmpty(asset.see) && nonEmpty(asset.id)) fullNew.push(asset)
    }
  }
  const byId = new Map()
  for (const asset of fullNew) {
    const id = asset.id.trim()
    if (!byId.has(id)) byId.set(id, asset)
  }
  const pairProblems = []
  for (const [id, assetA] of byId) {
    const match = /^(.*)-A$/.exec(id)
    if (!match) continue
    const assetB = byId.get(`${match[1]}-B`)
    if (!assetB) continue
    if (String(assetA.timing ?? '') !== String(assetB.timing ?? '')) pairProblems.push(`${match[1]} A/B 的 timing 不一致`)
    const state = String(assetB.state ?? '')
    if (!/同帧对齐|与 A 同/.test(state)) pairProblems.push(`${match[1]}-B 的 state 没写「同帧对齐」或「与 A 同」`)
  }
  results.push(
    pairProblems.length === 0
      ? pass('ab-pair', 'A/B 新素材都逐帧对齐')
      : fail('ab-pair', pairProblems.slice(0, 6).join('；'), 'A/B 写成同一动作逐帧对齐：timing 一字不差，B 的 state 写「与 A 同帧对齐」'),
  )

  // banned-pictures：picture / event.what / 新素材 state 不允许示意图、手绘、静图、文字卡等
  const pictureEventTexts = []
  const newStateTexts = []
  for (const row of rows) {
    if (typeof row.picture === 'string') pictureEventTexts.push({ where: `${rowKey(row)}.picture`, text: row.picture })
    for (const event of eventsOf(row)) {
      if (typeof event.what === 'string') pictureEventTexts.push({ where: `${rowKey(row)}.event`, text: event.what })
    }
    for (const asset of assetsOf(row)) {
      if (asset.new === true && typeof asset.state === 'string') {
        newStateTexts.push({ where: `${rowKey(row)}:${asset.id ?? 'new'}.state`, text: asset.state })
      }
    }
  }
  const pictureProblems = []
  for (const item of [...pictureEventTexts, ...newStateTexts]) {
    const cleaned = item.text.replace(/App\s*图标/g, '')
    const hits = PICTURE_BANNED.filter((word) => cleaned.includes(word))
    if (hits.length) pictureProblems.push(`${item.where} 写了 ${hits.join('/')}`)
  }
  results.push(
    pictureProblems.length === 0
      ? pass('banned-pictures', '没有示意图/手绘/静图/文字卡')
      : fail('banned-pictures', pictureProblems.slice(0, 6).join('；'), '换成 3D 渲染动画：动作素材、道具转台、推镜；叠加层只做标题/盖章/箭头'),
  )

  // hold-limit：写「静止/停在」的 picture/event 要给出 ≤2 s 的时长
  const holdProblems = []
  for (const item of pictureEventTexts) {
    if (!HOLDS.test(item.text)) continue
    const durations = [...item.text.matchAll(/(?:≤|~|约|＜|<)?\s*(\d+(?:\.\d+)?)\s*s/g)].map((match) => Number(match[1]))
    if (!durations.some((value) => value <= 2)) holdProblems.push(item.where)
  }
  results.push(
    holdProblems.length === 0
      ? pass('hold-limit', '写静止的地方都标了 ≤2 s 的时长')
      : fail('hold-limit', `写了静止/停在但没给 ≤2 s 的时长：${[...new Set(holdProblems)].slice(0, 6).join('、')}`, '写清静止时长（如「A 全景静止 ≤1.7 s」），超过 2 s 要改成动'),
  )

  // literal / literal-say：口播含姿势词时要有字面核对，say 必须是口播原字
  if (scriptOk) {
    const literalProblems = []
    const sayProblems = []
    for (const row of rows) {
      const line = scriptByKey.get(rowKey(row))
      if (!line) continue
      const key = rowKey(row)
      const text = spoken(line.text)
      const literal = Array.isArray(row.literal) ? row.literal : []
      if (LITERAL_TRIGGERS.some((word) => text.includes(word)) && literal.length === 0) {
        literalProblems.push(`${key}（口播有姿势/方向/道具词但没写 literal）`)
      }
      const stripped = stripPunct(text)
      for (const item of literal) {
        if (!isObject(item)) {
          sayProblems.push(`${key} 的 literal 有一条不是对象`)
          continue
        }
        const say = typeof item.say === 'string' ? item.say : ''
        const wanted = stripPunct(say)
        if (!wanted) sayProblems.push(`${key} 的 literal.say 为空`)
        else if (!stripped.includes(wanted)) sayProblems.push(`${key}:「${say}」不在口播里`)
      }
    }
    results.push(
      literalProblems.length === 0
        ? pass('literal', '有姿势词/方向词的段都做了字面核对')
        : fail('literal', literalProblems.slice(0, 6).join('；'), '口播里每个姿势词/方向词/主动被动词/道具词写一条 {say, show}'),
    )
    results.push(
      sayProblems.length === 0
        ? pass('literal-say', 'literal.say 都是口播原字')
        : fail('literal-say', sayProblems.slice(0, 6).join('；'), 'say 照抄口播原字（去标点后要是这一段口播的子串）'),
    )
  }

  // compare：wrong 段或「不是/那可不算/错」的段要有同机位错/对对比，diff 写数字
  if (scriptOk) {
    const compareProblems = []
    for (const row of rows) {
      const line = scriptByKey.get(rowKey(row))
      if (!line) continue
      const text = spoken(line.text)
      const triggered = rowKey(row) === 'wrong' || /不是|那可不算|错/.test(text)
      if (!triggered) continue
      const key = rowKey(row)
      if (!isObject(row.compare)) {
        compareProblems.push(`${key} 缺 compare`)
        continue
      }
      const wrongId = String(row.compare.wrong ?? '')
      const rightId = String(row.compare.right ?? '')
      const assets = assetsOf(row)
      const wrong = assets.find((asset) => String(asset.id ?? '') === wrongId)
      const right = assets.find((asset) => String(asset.id ?? '') === rightId)
      if (!wrong || !right) {
        compareProblems.push(`${key} 的 compare.wrong/right 不在本段 assets`)
        continue
      }
      const wrongInfo = cameraShotOf(wrong, rowByKey)
      const rightInfo = cameraShotOf(right, rowByKey)
      if (!wrongInfo.camera || !wrongInfo.shot || wrongInfo.camera !== rightInfo.camera || wrongInfo.shot !== rightInfo.shot) {
        compareProblems.push(`${key} 的错/对素材 camera/shot 不同`)
      }
      const diff = String(row.compare.diff ?? '')
      if (!diff.includes('只差') || !/\d/.test(diff)) compareProblems.push(`${key} 的 compare.diff 缺「只差」或数字`)
    }
    results.push(
      compareProblems.length === 0
        ? pass('compare', '错/对段都写了同机位对比')
        : fail('compare', compareProblems.slice(0, 6).join('；'), 'compare 写 {wrong,right,diff,sameCamera}：同 camera+shot，diff 写「只差 <部位>：<错> vs <对>」并带数字'),
    )
  }

  // new-count：顶层 newAssets / reuseAssets 与去重后的实际数一致
  const newIds = new Set()
  const reuseIds = new Set()
  for (const row of rows) {
    for (const asset of assetsOf(row)) {
      const id = nonEmpty(asset.id) ? asset.id.trim() : ''
      if (!id) continue
      if (asset.new === true) {
        if (!nonEmpty(asset.see)) newIds.add(id)
      } else {
        reuseIds.add(id)
      }
    }
  }
  const countProblems = []
  if (!Number.isFinite(Number(board.newAssets)) || Number(board.newAssets) !== newIds.size) {
    countProblems.push(`newAssets 写的是 ${JSON.stringify(board.newAssets ?? null)}，实际去重 ${newIds.size}`)
  }
  if (!Number.isFinite(Number(board.reuseAssets)) || Number(board.reuseAssets) !== reuseIds.size) {
    countProblems.push(`reuseAssets 写的是 ${JSON.stringify(board.reuseAssets ?? null)}，实际去重 ${reuseIds.size}`)
  }
  results.push(
    countProblems.length === 0
      ? pass('new-count', `newAssets=${newIds.size}、reuseAssets=${reuseIds.size}`)
      : fail('new-count', countProblems.join('；'), 'newAssets = 去重后 new:true 且无 see 的 id 数；reuseAssets = 去重后非 new 的 id 数（null 不计）'),
  )

  // banned-words：全文（同 S02 列表）
  const allText = collectStrings(board).join('\n')
  const banned = findBannedZh(allText).filter((word) => !BBOY_WORDS.includes(word))
  results.push(
    banned.length === 0
      ? pass('banned-words', '全文无禁词')
      : fail('banned-words', `出现禁词：${banned.join('、')}`, '换说法（康复 → 恢复/恢复期）'),
  )

  return summarize(applyLevels(stationId, results))
}
