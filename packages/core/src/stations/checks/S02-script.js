/**
 * W9 工位检查器：S02-script（口播稿）。
 *
 * 逐条实现 stations/S02-script/STATION.md §6.1 的机器检查（id 与卡一致）。
 * 计数规则同 check_copy.py：汉字 1、英文词/数字串 1、标点与 | ^ 不计。
 * 估算公式按卡 §2 第 3 步：estSec = 字数/5 + 0.35×行数(不含 tag) + 2.6(tag) + 2.25×演示行数。
 * 产物只从 ctx.versionDir（交件快照）读；上游 S01 的 brief.json 走 upstreamJson。
 */
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import {
  applyLevels,
  countChars,
  spoken,
  stripPunct,
  sentences,
  captionBlocks,
  beatCount,
  upstreamJson,
  findBannedZh,
  pass,
  fail,
  warn,
  summarize,
} from './_shared.js'

export const stationId = 'S02-script'

const KEY_RE = /^[a-z][a-z0-9-]{1,23}$/
const BBOY_WORDS = ['横叉', '一字马']
const VAGUE_WORDS = ['叫醒', '吃饱', '进化成', '往天上送', '值得注意的是', '综上', '众所周知', '研究表明', '据统计', '秒懂', '拉满']
const RESEARCH_WORDS = ['研究', '实验', '调查', '数据', '%', '倍']
const RATE_VALUES = ['+12%', '+22%']
const MAX_CHARS = 410
const MAX_SEC = 90
const WARN_SEC = 86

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

function versionNumber(ctx) {
  const fromCtx = /^v(\d+)$/.exec(String(ctx.version ?? ''))
  if (fromCtx) return Number(fromCtx[1])
  const fromDir = ctx.versionDir ? /^v(\d+)$/.exec(basename(ctx.versionDir)) : null
  return fromDir ? Number(fromDir[1]) : null
}

/** 上一版（version 号更小的最近版本）里的同名产物；没有就 null。 */
function readPreviousVersion(ctx, rel) {
  if (!ctx.versionDir) return null
  const current = versionNumber(ctx)
  if (current === null) return null
  const base = dirname(ctx.versionDir)
  let entries = []
  try {
    entries = readdirSync(base, { withFileTypes: true })
  } catch {
    return null
  }
  const candidates = []
  for (const entry of entries) {
    if (!entry.isDirectory()) continue
    const match = /^v(\d+)$/.exec(entry.name)
    if (match) candidates.push({ name: entry.name, number: Number(match[1]) })
  }
  const previous = candidates.filter((item) => item.number < current).sort((a, b) => b.number - a.number)[0]
  if (!previous) return null
  const file = join(base, previous.name, rel)
  if (!existsSync(file)) return null
  try {
    const data = JSON.parse(readFileSync(file, 'utf8'))
    return data && typeof data === 'object' && !Array.isArray(data) ? { name: previous.name, data } : null
  } catch {
    return null
  }
}

function normalizeLine(line) {
  const source = line && typeof line === 'object' && !Array.isArray(line) ? line : {}
  return {
    key: String(source.key ?? ''),
    text: typeof source.text === 'string' ? source.text : '',
    part: typeof source.part === 'string' ? source.part : null,
    demo: source.demo === true,
    rate: source.rate,
    facts: Array.isArray(source.facts) ? source.facts : null,
    silent: source.silent,
  }
}

function round1(value) {
  return Math.round(value * 10) / 10
}

function sameArray(a, b) {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

/** brief.app.feature 与 app 段是否至少共享 2 个连续汉字。 */
function sharesTwoCjk(feature, text) {
  const source = stripPunct(feature)
  const target = stripPunct(text)
  for (let index = 0; index < source.length - 1; index += 1) {
    const pair = source.slice(index, index + 2)
    if (/^[\u4e00-\u9fff]{2}$/.test(pair) && target.includes(pair)) return true
  }
  return false
}

export function runChecks(ctx) {
  const results = []

  const loaded = readOutput(ctx, 'script.json')
  if (!loaded.ok) {
    results.push(fail('files', `读不到 script.json：${loaded.reason}`, '按 stations/S02-script/output.example.json 把 script.json 写到项目根目录再交件'))
    return summarize(applyLevels(stationId, results))
  }
  const script = loaded.data
  if (!Array.isArray(script.lines) || script.lines.length === 0) {
    results.push(fail('files', 'script.json 没写 lines（或为空）', '按 output.example.json 写 lines：每段 {key, part, text}，最后一段是 tag'))
    return summarize(results)
  }
  const lines = script.lines.map(normalizeLine)
  const keys = lines.map((line) => line.key)
  const nonTag = lines.filter((line) => line.key !== 'tag')

  // 上游：S01 的 brief.json
  const brief = upstreamJson(ctx, 'S01-brief', 'brief.json')
  const briefOk = brief && typeof brief === 'object' && !Array.isArray(brief)
  if (!briefOk) results.push(fail('upstream', '缺 S01 的产物 brief.json', '先让 S01 通过再交 S02'))

  // key-format：key 合法、不重复，最后一段固定 tag
  const badKeys = keys.filter((key) => !KEY_RE.test(key))
  const dupes = [...new Set(keys.filter((key, index) => keys.indexOf(key) !== index))]
  const last = lines[lines.length - 1]
  const tagOk = last.key === 'tag' && last.text === '' && Number(last.silent) === 2.6
  const keyProblems = []
  if (badKeys.length) keyProblems.push(`key 不合法：${badKeys.join('、')}`)
  if (dupes.length) keyProblems.push(`key 重复：${dupes.join('、')}`)
  if (!tagOk) keyProblems.push('最后一段不是 {"key":"tag","text":"","silent":2.6}')
  results.push(
    keyProblems.length === 0
      ? pass('key-format', `${keys.length} 个 key 合法、不重复，最后是 tag`)
      : fail('key-format', keyProblems.join('；'), 'key 用英文小写（hook、load、ex1）；不许重复；最后一段固定 {"key":"tag","text":"","silent":2.6}'),
  )

  // key-stable：改稿时上一版的 key 顺序不变（可删、可插新 key）
  const previous = readPreviousVersion(ctx, 'script.json')
  if (!previous) {
    results.push(pass('key-stable', '第一版（没有上一版可比）'))
  } else {
    const previousKeys = (Array.isArray(previous.data.lines) ? previous.data.lines : []).map((line) => String(line?.key ?? ''))
    const previousSet = new Set(previousKeys)
    const currentSet = new Set(keys)
    const actual = keys.filter((key) => previousSet.has(key))
    const expected = previousKeys.filter((key) => currentSet.has(key))
    results.push(
      sameArray(actual, expected)
        ? pass('key-stable', `上一版的 ${previousKeys.length} 个 key 顺序没变`)
        : fail('key-stable', `key 顺序变了：上一版 ${expected.join(' → ')}，这一版是 ${actual.join(' → ')}`, '恢复原 key 名和顺序；只能删段或插新 key'),
    )
  }

  // part：每段（除 tag）有 part ∈ brief.structure；每项都被用到；序号不递减
  if (briefOk) {
    const structure = Array.isArray(brief.structure) ? brief.structure.map((item) => String(item ?? '')) : []
    // Hark 12-10 开哥：选题取消「结构」卡，段落怎么排由口播对话定；没有 structure 就不核对 part（老项目有也只提示）
    if (structure.length === 0) results.push(pass('part', '选题没有结构卡，段名由口播自定'))
    const problems = []
    const used = new Set()
    let lastIndex = -1
    for (const line of nonTag) {
      if (!line.part) {
        problems.push(`${line.key} 缺 part`)
        continue
      }
      const index = structure.indexOf(line.part)
      if (index < 0) {
        problems.push(`${line.key} 的 part「${line.part}」不在 brief.structure`)
        continue
      }
      used.add(index)
      if (index < lastIndex) problems.push(`${line.key} 的 part 顺序倒退（${line.part}）`)
      else lastIndex = index
    }
    structure.forEach((item, index) => {
      if (!used.has(index)) problems.push(`brief.structure 第 ${index + 1} 项「${item}」没有段用到`)
    })
    if (structure.length) results.push(
      problems.length === 0
        ? pass('part', `${nonTag.length} 段都按 brief.structure 分段、顺序对`)
        : fail('part', problems.slice(0, 6).join('；') + (problems.length > 6 ? `；…共 ${problems.length} 处` : ''), '仅提示：老项目的结构卡，段落可按对话自由调整'),
    )
    const hookLine = lines.find((line) => line.key === 'hook')
    const briefHook = typeof brief.hook === 'string' ? brief.hook : ''
    const wantedHook = stripPunct(briefHook)
    if (!hookLine) {
      results.push(fail('hook', '没有 key=hook 的段', '把 brief.hook 原句写成 key=hook 的段'))
    } else if (!wantedHook) {
      results.push(pass('hook', 'brief.hook 为空（跳过核对）'))
    } else {
      const actualHook = stripPunct(spoken(hookLine.text))
      results.push(
        actualHook.includes(wantedHook)
          ? pass('hook', 'hook 段用了 brief 的钩子原句')
          : fail('hook', `hook 段没包含 brief.hook：${briefHook}`, '仅提示：钩子只定方向，口播里可以换说法'),
      )
    }
  }

  // chars / est / est-field：卡 §2 第 3 步公式
  const totalChars = nonTag.reduce((sum, line) => sum + countChars(spoken(line.text)), 0)
  const demoCount = nonTag.filter((line) => line.demo).length
  const est = round1(totalChars / 5 + 0.35 * nonTag.length + 2.6 + 2.25 * demoCount)

  results.push(
    totalChars <= MAX_CHARS
      ? pass('chars', `全稿 ${totalChars} 字（≤${MAX_CHARS}）`)
      : fail('chars', `全稿 ${totalChars} 字 > ${MAX_CHARS}`, '按卡 §2 第 3 步顺序删：研究/引用段 → 重复解释 → 演示段只留一句做法'),
  )

  if (est > MAX_SEC) {
    results.push(fail('est', `估算 ${est}s > 90s`, '删段；不要靠「语速快一点」'))
  } else if (est >= WARN_SEC) {
    results.push(warn('est', `估算 ${est}s（86–90 秒，接近上限）`, '能删就删一段，并把「estSec 接近上限」写进 handoff.notes'))
  } else {
    results.push(pass('est', `估算 ${est}s（≤90s）`))
  }

  const fieldChars = Number(script.chars)
  const fieldEst = Number(script.estSec)
  const estFieldOk =
    Number.isFinite(fieldChars) && Number.isFinite(fieldEst) && fieldChars === totalChars && Math.abs(fieldEst - est) <= 0.5
  results.push(
    estFieldOk
      ? pass('est-field', `chars=${fieldChars}、estSec=${fieldEst} 与检查器一致`)
      : fail('est-field', `script.json 写的 chars=${script.chars}、estSec=${script.estSec}，检查器算的是 chars=${totalChars}、estSec=${est}`, '用检查器的数（字数不含 tag；estSec 差要 ≤0.5）'),
  )

  // sentence-len：每句 ≤45 字
  const longSentences = []
  for (const line of lines) {
    for (const sentence of sentences(line.text)) {
      const length = countChars(sentence)
      if (length > 45) longSentences.push(`${line.key}（${length} 字）`)
    }
  }
  results.push(
    longSentences.length === 0
      ? pass('sentence-len', '每句都 ≤45 字')
      : fail('sentence-len', `句子 >45 字：${longSentences.slice(0, 5).join('、')}`, '拆成两句，用连接词接上'),
  )

  // caption-len：字幕块 ≤13；14–15 WARN；≥16 FAIL
  const criticalBlocks = []
  const warnBlocks = []
  for (const line of lines) {
    for (const block of captionBlocks(line.text)) {
      const length = countChars(block)
      if (length >= 16) criticalBlocks.push(`${line.key}「${block}」${length} 字`)
      else if (length >= 14) warnBlocks.push(`${line.key}「${block}」${length} 字`)
    }
  }
  if (criticalBlocks.length) {
    results.push(fail('caption-len', `字幕块 ≥16 字：${criticalBlocks.slice(0, 5).join('、')}`, '在逗号处加 | 切开，一块 ≤13 字'))
  } else if (warnBlocks.length) {
    results.push(warn('caption-len', `字幕块 14–15 字：${warnBlocks.slice(0, 5).join('、')}`, '顺手再切一刀；字幕块实测 5–8 字最舒服'))
  } else {
    results.push(pass('caption-len', '字幕块都 ≤13 字'))
  }

  // line-len：每段 ≤100 字
  const longLines = nonTag.filter((line) => countChars(spoken(line.text)) > 100).map((line) => line.key)
  results.push(
    longLines.length === 0
      ? pass('line-len', '每段都 ≤100 字')
      : fail('line-len', `段 >100 字：${longLines.join('、')}`, '拆成两段（一段只讲一件事）'),
  )

  // beats-min（硬）：每段（除 tag）至少 1 个 |
  const noBar = nonTag.filter((line) => !line.text.includes('|')).map((line) => line.key)
  results.push(
    noBar.length === 0
      ? pass('beats-min', '每段都有 |')
      : fail('beats-min', `没有 | 的段：${noBar.join('、')}`, '给每段口播补 |（字幕断句 + 画面拍）'),
  )

  // beats-demo（软）：演示段拍数 ≥3
  const fewBeats = nonTag.filter((line) => line.demo && beatCount(line.text) < 3).map((line) => `${line.key}（${beatCount(line.text)} 拍）`)
  results.push(
    fewBeats.length === 0
      ? pass('beats-demo', '演示段拍数 ≥3')
      : fail('beats-demo', `演示段拍数 <3：${fewBeats.join('、')}`, '演示段至少「名字 / 开始 / 回来」3 拍'),
  )

  // marker-adjacent：禁止 |^ ^| || ^^，不能以 |/^ 开头或结尾
  const badMarkers = lines
    .filter((line) => /(\|\^|\^\||\|\||\^\^)/.test(line.text) || /^[|^]/.test(line.text) || /[|^]$/.test(line.text))
    .map((line) => line.key)
  results.push(
    badMarkers.length === 0
      ? pass('marker-adjacent', '没有相邻/首尾标记')
      : fail('marker-adjacent', `标记相邻或在首尾：${badMarkers.join('、')}`, '| 和 ^ 二选一；时间线会把相邻标记并成一拍，S03/S08 的 bN 会错位'),
  )

  // banned / bboy-words
  const allText = lines.map((line) => line.text).join('\n')
  const banned = findBannedZh(allText).filter((word) => !BBOY_WORDS.includes(word))
  results.push(
    banned.length === 0
      ? pass('banned', '无禁词')
      : fail('banned', `出现禁词：${banned.join('、')}`, '换说法（康复 → 恢复/恢复期）'),
  )
  const bboyHits = BBOY_WORDS.filter((word) => allText.includes(word))
  results.push(
    bboyHits.length === 0
      ? pass('bboy-words', '没用「横叉」「一字马」')
      : fail('bboy-words', `出现 bboy 不用词：${bboyHits.join('、')}`, '改说「开胯」'),
  )

  // dash：不用破折号
  const dashLines = lines.filter((line) => /—/.test(line.text)).map((line) => line.key)
  results.push(
    dashLines.length === 0
      ? pass('dash', '没有破折号')
      : fail('dash', `出现破折号：${dashLines.join('、')}`, '改逗号或拆句'),
  )

  // exclaim：不含 ！！；style=常规 时全稿 ！≤2
  const style = typeof script.style === 'string' ? script.style : typeof brief?.style === 'string' ? brief.style : '常规'
  const doubleBang = allText.includes('！！')
  const bangCount = (allText.match(/！/g) ?? []).length
  const exclaimProblems = []
  if (doubleBang) exclaimProblems.push('出现「！！」')
  if (style !== '甩卖腔' && bangCount > 2) exclaimProblems.push(`style=${style} 但全稿有 ${bangCount} 个「！」（≤2）`)
  results.push(
    exclaimProblems.length === 0
      ? pass('exclaim', style === '甩卖腔' ? '甩卖腔允许感叹号' : `感叹号 ${bangCount} 个（≤2）`)
      : fail('exclaim', exclaimProblems.join('；'), '改句号；连续感叹号只有甩卖腔能用'),
  )

  // direction-name：不许「第一个，往左…」把方向词当动作名
  const directionProblems = []
  for (const line of lines) {
    const match = /第[一二三四五六七八九十]个[，,]\s*[|^]?\s*往[左右前后里外上下]/.exec(line.text)
    if (match) directionProblems.push(`${line.key}：${match[0]}`)
  }
  results.push(
    directionProblems.length === 0
      ? pass('direction-name', '没有把方向词当动作名')
      : fail('direction-name', `方向词当动作名：${directionProblems.slice(0, 5).join('、')}`, '「第一个，<标准动作名>。」方向词放后面解释怎么做'),
  )

  // arabic-digit：口播 text 不含阿拉伯数字
  const digitLines = lines.filter((line) => /[0-9]/.test(line.text)).map((line) => line.key)
  results.push(
    digitLines.length === 0
      ? pass('arabic-digit', '口播没有阿拉伯数字')
      : fail('arabic-digit', `出现阿拉伯数字：${digitLines.join('、')}`, '写汉字：「五秒」「两秒」「三十秒」'),
  )

  // vague：含糊比喻/套话（WARN，要在 handoff.notes 说明）
  const vagueHits = VAGUE_WORDS.filter((word) => allText.includes(word))
  results.push(
    vagueHits.length === 0
      ? pass('vague', '没有含糊比喻/套话')
      : warn('vague', `出现含糊词：${vagueHits.join('、')}`, '直说；实在要留，在 handoff.notes 逐个说明为什么保留'),
  )

  // research-src：含研究/实验/调查/数据/%/倍 的段必须有 facts 下标数组
  const researchLines = nonTag.filter(
    (line) => RESEARCH_WORDS.some((word) => line.text.includes(word)) && !(line.facts && line.facts.length > 0),
  )
  results.push(
    researchLines.length === 0
      ? pass('research-src', '研究/数字相关的段都标了出处')
      : fail('research-src', `含研究/数据但没标 facts：${researchLines.map((line) => line.key).join('、')}`, '标 brief.facts 下标（如 "facts":[0]），或删掉这段'),
  )

  // self-praise：不说「我们设计/独创/研发」
  const selfPraise = ['我们设计', '我们独创', '我们研发'].filter((word) => allText.includes(word))
  results.push(
    selfPraise.length === 0
      ? pass('self-praise', '没有自夸')
      : fail('self-praise', `出现自夸：${selfPraise.join('、')}`, '改「今天分享」「我们建议」'),
  )

  // app-line：app.name=无 时不许提 App；否则 app 段与 brief.app.feature 至少共享 2 个连续汉字
  if (briefOk) {
    const appObject = brief.app && typeof brief.app === 'object' && !Array.isArray(brief.app) ? brief.app : null
    const appName = appObject ? String(appObject.name ?? '') : ''
    const feature = appObject && typeof appObject.feature === 'string' ? appObject.feature : ''
    if (!appObject || !appName) {
      results.push(fail('app-line', '上游 brief.app 不完整，无法核对 App 句', '先让 S01 把 app.name / app.feature 改对'))
    } else if (appName === '无') {
      results.push(
        /app/i.test(allText)
          ? fail('app-line', 'brief.app.name=无 但稿里出现 App', '删掉 App 相关句子')
          : pass('app-line', 'app.name=无，稿里没提 App'),
      )
    } else {
      const appLine = lines.find((line) => line.key === 'app')
      if (!appLine) {
        results.push(pass('app-line', '没有 key=app 的段（跳过）'))
      } else if (!feature.trim()) {
        results.push(fail('app-line', 'brief.app.feature 为空，app 段没功能可说', '让 S01 补 app.feature（只写真有的功能）'))
      } else {
        results.push(
          sharesTwoCjk(feature, appLine.text)
            ? pass('app-line', 'app 段用了 brief.app.feature 里的功能')
            : fail('app-line', `app 段与 brief.app.feature 没有 2 个连续汉字相同：feature=「${feature}」`, '只说 App 真有的功能，照 brief.app.feature 写'),
        )
      }
    }
  }

  // rate：常规不许 rate；甩卖腔 rate ∈ {+12%, +22%}
  const rated = lines.filter((line) => line.rate !== undefined && line.rate !== null)
  const badRates = rated.filter((line) => !RATE_VALUES.includes(String(line.rate)))
  const rateProblems = []
  if (style === '甩卖腔') {
    if (badRates.length) rateProblems.push(`rate 不合法：${badRates.map((line) => `${line.key}=${line.rate}`).join('、')}`)
  } else if (rated.length) {
    rateProblems.push(`style=${style} 却有 rate：${rated.map((line) => `${line.key}=${line.rate}`).join('、')}`)
  }
  results.push(
    rateProblems.length === 0
      ? pass('rate', style === '甩卖腔' ? '甩卖腔 rate 都合法' : '常规稿没有 rate')
      : fail('rate', rateProblems.join('；'), style === '甩卖腔' ? 'rate 只能是 "+12%" 或 "+22%"' : '删掉 rate'),
  )

  // title：非空 ≤16 字
  const title = typeof script.title === 'string' ? script.title : ''
  const titleChars = countChars(title)
  results.push(
    titleChars >= 1 && titleChars <= 16
      ? pass('title', `title ${titleChars} 字（≤16）`)
      : fail('title', `title ${titleChars ? `${titleChars} 字（>16）` : '为空'}`, '压缩钩子，≤16 字'),
  )

  // changes：改稿时每条 key 存在、before 等于上一版、未列的段逐字不变
  if (!previous) {
    results.push(pass('changes', '第一版（没有上一版可比）'))
  } else {
    const previousLines = (Array.isArray(previous.data.lines) ? previous.data.lines : []).map(normalizeLine)
    const previousMap = new Map(previousLines.map((line) => [line.key, line.text]))
    const currentMap = new Map(lines.map((line) => [line.key, line.text]))
    const changedKeys = [...currentMap.keys()].filter((key) => previousMap.has(key) && previousMap.get(key) !== currentMap.get(key))
    const addedKeys = [...currentMap.keys()].filter((key) => !previousMap.has(key))
    const removedKeys = [...previousMap.keys()].filter((key) => !currentMap.has(key))
    if (changedKeys.length === 0 && addedKeys.length === 0 && removedKeys.length === 0) {
      results.push(pass('changes', '与上一版逐字相同，不需要 changes'))
    } else {
      const changes = Array.isArray(script.changes) ? script.changes : []
      const problems = []
      if (changes.length === 0) problems.push('改了段但 changes 为空')
      const listed = new Set()
      changes.forEach((change, index) => {
        if (!change || typeof change !== 'object') {
          problems.push(`第 ${index + 1} 条 change 不是对象`)
          return
        }
        const key = String(change.key ?? '')
        if (!currentMap.has(key)) {
          problems.push(`change.key「${key}」不在这一版`)
          return
        }
        listed.add(key)
        if (!previousMap.has(key) || String(change.before ?? '') !== previousMap.get(key)) {
          problems.push(`change.key「${key}」的 before 与上一版不一致`)
        }
      })
      for (const key of changedKeys) {
        if (!listed.has(key)) problems.push(`${key} 改了但没列进 changes`)
      }
      results.push(
        problems.length === 0
          ? pass('changes', `${changes.length} 条改动都列对了，未列的段逐字未动`)
          : fail('changes', problems.slice(0, 6).join('；'), '只改开哥点到的句子；每条 {key,before,after,why} 写进 changes，别的段一个字都不动'),
      )
    }
  }

  return summarize(applyLevels(stationId, results))
}
