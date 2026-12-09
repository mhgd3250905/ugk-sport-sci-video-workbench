/**
 * W9 工位检查器：S01-brief（选题三件套）。
 *
 * 逐条实现 stations/S01-brief/STATION.md §6.1 的机器检查（id 与卡一致）。
 * 产物只从 ctx.versionDir（交件快照）读，不回落到项目目录——否则会检到没交上来的旧文件。
 * 每条检查返回 { id, ok, msg, fix }；WARN 用 warn()（ok:true + level:'warn'）。
 */
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import {applyLevels,  countChars, stripPunct, findBannedZh, pass, fail, summarize } from './_shared.js'

export const stationId = 'S01-brief'

const FIELDS = ['topic', 'slug', 'audience', 'claim', 'hook', 'structure', 'style', 'app', 'facts', 'questions']
const SLUG_RE = /^[a-z][a-z0-9]*(-[a-z0-9]+){0,2}$/
const GENERIC_AUDIENCE = ['breaking爱好者', 'bboy', 'bgirl', '舞者', '练托马斯的人', '练breaking的人', '初学者']
const STAGE_WORDS = ['还', '没', '不', '总', '卡', '难', '疼', '酸', '僵', '紧', '费劲', '塌']
const ABSOLUTE_WORDS = ['一定', '绝对', '100%', '完全没事', '根本不', '没事，']
const STYLES = ['常规', '甩卖腔']
const APP_NAMES = ['Flare', '手腕训练助手', 'HipLab', '无']
const BBOY_WORDS = ['横叉', '一字马']

/**
 * 严格读本工位产物：只认 versionDir，不回落项目目录。
 * 返回 { ok, data, reason }。
 */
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

/** brief 里所有会进文案的字段文本（banned / bboy-words 用；_why_* 之类元数据不算）。 */
function textsOf(brief) {
  const out = []
  const push = (value) => {
    if (typeof value === 'string') out.push(value)
  }
  push(brief.topic)
  push(brief.slug)
  push(brief.audience)
  push(brief.claim)
  push(brief.hook)
  push(brief.style)
  if (Array.isArray(brief.structure)) for (const item of brief.structure) push(item)
  if (brief.app && typeof brief.app === 'object') {
    push(brief.app.name)
    push(brief.app.feature)
  }
  if (Array.isArray(brief.facts)) {
    for (const fact of brief.facts) {
      if (fact && typeof fact === 'object') {
        push(fact.text)
        push(fact.source)
      }
    }
  }
  if (Array.isArray(brief.questions)) {
    for (const question of brief.questions) {
      if (typeof question === 'string') push(question)
      else if (question && typeof question === 'object') push(question.text)
    }
  }
  return out
}

export function runChecks(ctx) {
  const results = []

  const loaded = readOutput(ctx, 'brief.json')
  if (!loaded.ok) {
    results.push(fail('files', `读不到 brief.json：${loaded.reason}`, '按 stations/S01-brief/output.example.json 把 brief.json 写到项目根目录再交件'))
    return summarize(applyLevels(stationId, results))
  }
  const brief = loaded.data

  // fields：10 个字段都在；topic/audience/claim/hook 非空字符串；structure 非空数组；facts/questions 数组
  const missing = FIELDS.filter((field) => !Object.prototype.hasOwnProperty.call(brief, field))
  const wrongType = []
  for (const field of ['topic', 'audience', 'claim', 'hook']) {
    if (!missing.includes(field) && !(typeof brief[field] === 'string' && brief[field].trim())) {
      wrongType.push(`${field} 不是非空字符串`)
    }
  }
  if (!missing.includes('structure') && (!Array.isArray(brief.structure) || brief.structure.length === 0)) {
    wrongType.push('structure 不是非空数组')
  }
  for (const field of ['facts', 'questions']) {
    if (!missing.includes(field) && !Array.isArray(brief[field])) wrongType.push(`${field} 不是数组`)
  }
  results.push(
    missing.length === 0 && wrongType.length === 0
      ? pass('fields', `${FIELDS.length} 个字段齐、类型对`)
      : fail(
          'fields',
          [missing.length ? `缺字段：${missing.join('、')}` : '', wrongType.join('；')].filter(Boolean).join('；'),
          '补齐缺的字段，字段名与 stations/S01-brief/output.example.json 一致',
        ),
  )

  // slug：1–3 个英文小写词，短横线连接
  const slug = String(brief.slug ?? '')
  results.push(
    SLUG_RE.test(slug)
      ? pass('slug', `slug=${slug}`)
      : fail('slug', `slug 不合法：${JSON.stringify(brief.slug ?? null)}`, '改成 1–3 个英文小写词，短横线连接（如 flare-hip、sit-fig4）'),
  )

  // audience-len：按 check_copy 计数规则 12–45
  const audience = typeof brief.audience === 'string' ? brief.audience : ''
  const audienceChars = countChars(audience)
  results.push(
    audienceChars >= 12 && audienceChars <= 45
      ? pass('audience-len', `audience ${audienceChars} 字（12–45）`)
      : fail('audience-len', `audience ${audienceChars} 字，不在 12–45 之间`, '写成「正在做什么 + 卡在哪一步 + 什么感受/表现」，20–40 字最稳'),
  )

  // audience-generic：不是泛人群，且写出「还卡在哪」
  const normalized = stripPunct(audience)
  const genericHit = GENERIC_AUDIENCE.includes(normalized)
  const stageHit = STAGE_WORDS.filter((word) => normalized.includes(word))
  const genericProblems = []
  if (genericHit) genericProblems.push(`audience 是泛人群（${normalized}）`)
  if (stageHit.length === 0) genericProblems.push('没写出这个人还没做到什么/卡在哪')
  results.push(
    genericProblems.length === 0
      ? pass('audience-generic', `受众写到了阶段（${stageHit.join('、')}）`)
      : fail('audience-generic', genericProblems.join('；'), '写出这个人还没做到什么（能不能转起来、有没有压开、疼在哪）'),
  )

  // claim-len / hook-len
  const claim = typeof brief.claim === 'string' ? brief.claim : ''
  const claimChars = countChars(claim)
  results.push(
    claimChars <= 30
      ? pass('claim-len', `claim ${claimChars} 字（≤30）`)
      : fail('claim-len', `claim ${claimChars} 字 > 30`, '删成一句话（「X 所以 Y」），一个 3D 动作或错/对画面能证明'),
  )

  const hook = typeof brief.hook === 'string' ? brief.hook : ''
  const hookChars = countChars(hook)
  results.push(
    hookChars <= 20
      ? pass('hook-len', `hook ${hookChars} 字（≤20）`)
      : fail('hook-len', `hook ${hookChars} 字 > 20`, '删到 4 秒能说完（≤20 字）'),
  )

  // absolute：claim / hook 不出现绝对说法
  const absoluteHits = ABSOLUTE_WORDS.filter((word) => claim.includes(word) || hook.includes(word))
  results.push(
    absoluteHits.length === 0
      ? pass('absolute', 'claim/hook 没有绝对说法')
      : fail('absolute', `claim/hook 出现绝对说法：${absoluteHits.join('、')}`, '改成「尤其」「多半」「可能」，不写「一定」「绝对」「根本不」'),
  )

  // style：只能二选一
  results.push(
    STYLES.includes(String(brief.style))
      ? pass('style', `style=${brief.style}`)
      : fail('style', `style 不合法：${JSON.stringify(brief.style ?? null)}`, '只能填「常规」或「甩卖腔」'),
  )

  // app：name 四选一；不是「无」时 feature 非空
  const app = brief.app && typeof brief.app === 'object' && !Array.isArray(brief.app) ? brief.app : null
  const appName = app ? String(app.name ?? '') : ''
  const appProblems = []
  if (!app) appProblems.push('缺 app 对象')
  else if (!APP_NAMES.includes(appName)) appProblems.push(`app.name 不合法：${JSON.stringify(app.name ?? null)}`)
  else if (appName !== '无' && !(typeof app.feature === 'string' && app.feature.trim())) {
    appProblems.push('app.feature 为空')
  }
  results.push(
    appProblems.length === 0
      ? pass('app', appName === '无' ? 'app.name=无' : `app.name=${appName}，feature=${app.feature}`)
      : fail('app', appProblems.join('；'), '按卡 §2 第 6 步选 App；feature 只写真有的功能'),
  )

  // facts-source：每条 facts 有非空 text + source
  const facts = Array.isArray(brief.facts) ? brief.facts : null
  if (!facts) {
    results.push(fail('facts-source', 'facts 不是数组', 'facts 写成数组，没有就写 []'))
  } else {
    const badFacts = facts
      .map((fact, index) => ({ fact, index }))
      .filter(({ fact }) => !fact || typeof fact !== 'object' || !String(fact.text ?? '').trim() || !String(fact.source ?? '').trim())
      .map(({ index }) => `第 ${index + 1} 条`)
    results.push(
      badFacts.length === 0
        ? pass('facts-source', facts.length ? `${facts.length} 条事实都有出处` : '没有口播事实（facts=[]）')
        : fail('facts-source', `${badFacts.join('、')}事实缺 text 或 source`, '补「作者 年份 期刊」；补不到出处就删掉这条'),
    )
  }

  // banned / bboy-words：全字段文本（横叉/一字马 由 bboy-words 单独管，不重复报）
  const allText = textsOf(brief).join('\n')
  const banned = findBannedZh(allText).filter((word) => !BBOY_WORDS.includes(word))
  results.push(
    banned.length === 0
      ? pass('banned', '无禁词')
      : fail('banned', `出现禁词：${banned.join('、')}`, '换说法（康复 → 恢复/恢复期；治疗 → 训练/改善）'),
  )
  const bboyHits = BBOY_WORDS.filter((word) => allText.includes(word))
  results.push(
    bboyHits.length === 0
      ? pass('bboy-words', '没用「横叉」「一字马」')
      : fail('bboy-words', `出现 bboy 不用词：${bboyHits.join('、')}`, '改说「开胯」'),
  )

  // questions-max：≤3 条，每条带建议/推荐
  // 缺 questions 视作 []（golden 口径：没有要问的就通过）
  const questions = Array.isArray(brief.questions) ? brief.questions : []
  {
    const problems = []
    if (questions.length > 3) problems.push(`questions ${questions.length} 条 > 3`)
    questions.forEach((question, index) => {
      const text = typeof question === 'string' ? question : ''
      if (!text.trim()) problems.push(`第 ${index + 1} 条不是非空字符串`)
      else if (!text.includes('建议') && !text.includes('推荐')) problems.push(`第 ${index + 1} 条没写建议/推荐`)
    })
    results.push(
      problems.length === 0
        ? pass('questions-max', questions.length ? `${questions.length} 条问题都带推荐` : '没有问题')
        : fail('questions-max', problems.join('；'), '合并到 ≤3 条，每条括号写「我建议…」'),
    )
  }

  // kai-structure：任务包给了开哥结构时，structure 必须逐项相等
  const kaiStructureRaw = ctx.inputs?.kaiStructure
  const kaiStructure = Array.isArray(kaiStructureRaw)
    ? kaiStructureRaw.map((item) => String(item ?? '').trim()).filter(Boolean)
    : typeof kaiStructureRaw === 'string' && kaiStructureRaw.trim()
      ? [kaiStructureRaw.trim()]
      : []
  if (kaiStructure.length === 0) {
    results.push(pass('kai-structure', '本期没有给结构'))
  } else {
    const structure = Array.isArray(brief.structure) ? brief.structure.map((item) => String(item ?? '').trim()) : []
    const same = structure.length === kaiStructure.length && structure.every((item, index) => item === kaiStructure[index])
    results.push(
      same
        ? pass('kai-structure', `structure 与开哥给的结构逐项相同（${kaiStructure.length} 项）`)
        : fail('kai-structure', `structure 与开哥给的结构不一致：给的「${kaiStructure.join(' → ')}」，写的是「${structure.join(' → ')}」`, '原样照抄开哥的结构：不合并、不拆、不调顺序'),
    )
  }

  // kai-hook：任务包给了开哥钩子时，hook 去标点后包含它
  const kaiHook = typeof ctx.inputs?.kaiHook === 'string' ? ctx.inputs.kaiHook.trim() : ''
  const wantedHook = stripPunct(kaiHook)
  if (!wantedHook) {
    results.push(pass('kai-hook', '本期没有给钩子'))
  } else {
    const actualHook = stripPunct(hook)
    results.push(
      actualHook.includes(wantedHook)
        ? pass('kai-hook', 'hook 用了开哥给的句子')
        : fail('kai-hook', `hook 里没有开哥给的句子：${kaiHook}`, '逐字用开哥的钩子，只允许去掉「大概这个意思」这类口头话'),
    )
  }

  return summarize(applyLevels(stationId, results))
}
