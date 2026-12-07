/**
 * 文案自检（阶段 2 的自动检查）。
 *
 * 这是 TEMPLATE/tools/check_copy.py 的等价 JS 实现，规则逐条对齐：
 *  - 计数：汉字 1 字；英文单词或一串数字 1 字；标点不计；`|`（字幕切点）与 `^`（画面节拍）不计。
 *  - 时长：口播秒 = 字数 / CPS（默认 5）；总长 = 口播 + 每句停顿 0.35s + 片尾 Tag（默认 3s）。
 *  - 预算：总长 ≤ 90s，全稿 ≤ 410 字。
 *  - 禁词即 FAIL；风格警告只提示。
 *
 * 之所以要在 core 里重写而不是调 python：这样 CLI/插件/测试三处行为一致，
 * 且不依赖 python 是否可用；python 版仍是权威口径，改动要两边同步（见 test 里的对拍）。
 */
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { formatShanghaiFull } from '../time.js'

/** 硬禁词：出现即 FAIL（医疗/疗效类，平台审核 + 开哥规定）。 */
export const BANNED = Object.freeze([
  '医疗', '医学', '治疗', '疗效', '治愈', '根治', '康复', '复健', '理疗', '缓解', '止痛', '镇痛', '消炎',
  '防伤', '预防受伤', '防止受伤', '避免受伤', '预防损伤', '修复损伤', '诊断', '处方', '药物', '保证有效', '包治',
])

/** 软警告：不一定错，但要人工确认。 */
export const WARNINGS = Object.freeze({
  横叉: 'bboy 语境说「开胯」，不说横叉/一字马',
  一字马: 'bboy 语境说「开胯」，不说横叉/一字马',
  研究表明: '研究/引用段最先删；保留时必须有出处且数字核实',
  据统计: '同上：数字必须有出处',
  众所周知: '套话，删',
  值得注意的是: '书面腔，删或改口语',
  总而言之: '书面腔，删',
  综上: '书面腔，删',
  进化: '夸张修辞（AG 稿踩过「进化成」），确认开哥是否接受',
  秒懂: '营销腔',
  拉满: '营销腔',
  吃饱: '比喻含糊（AG 稿「它一直没吃饱」被嫌莫名其妙）',
  叫醒: '比喻含糊，能直说就直说',
  往左: '动作名必须用标准名；往左/往右/往前只当方向提示',
  往右: '同上',
  '——': '破折号读出来不自然，改逗号或拆句',
  '！': '感叹号多了显得喊，确认',
})

export const DEFAULT_OPTIONS = Object.freeze({
  cps: 5,
  maxSec: 90,
  tag: 3,
  maxChars: 410,
  pause: 0.35,
  demoChars: 0,
  maxLineChars: 45,
  /** 每个示范动作额外占用的秒数（HANDBOOK 阶段 2：示范动作 +2–3 s/个）。 */
  demoSec: 2.5,
  /** 示范动作个数；null = 从 lines 的 key 自动识别（ex1/ex2/… 或 demo*）。 */
  demoActions: null,
})

/**
 * 自动识别示范动作条数：key 形如 `ex1`、`ex2`、`demo-a`。
 * @param {{key: string, silent?: number|null}[]} lines
 */
export function detectDemoActions(lines) {
  return lines.filter((line) => /^(ex|demo)[-_]?\d*/i.test(String(line.key ?? ''))).length
}

/**
 * 计字。与 python 版完全一致：
 * 汉字按字计；拉丁字母串（含内部连字符/撇号）与数字串各计 1；标点与 `|` `^` 不计。
 * @param {string} text
 */
export function countChars(text) {
  const cleaned = String(text ?? '').replace(/[|^]/g, '')
  const han = (cleaned.match(/[\u4e00-\u9fff]/g) ?? []).length
  const latin = (cleaned.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+(?:\.\d+)?/g) ?? []).length
  return han + latin
}

/**
 * 从 JSON 读定稿：`[{ key, text, silent? }]`。
 * @param {string} file
 */
export function loadJsonLines(file) {
  const raw = JSON.parse(readFileSyncUtf8(file))
  if (!Array.isArray(raw)) throw new Error('lines JSON 必须是数组')
  return raw.map((item, index) => {
    if (!item || typeof item.key !== 'string') {
      throw new Error(`第 ${index + 1} 条缺 key`)
    }
    return {
      key: item.key,
      text: typeof item.text === 'string' ? item.text : '',
      silent: typeof item.silent === 'number' ? item.silent : null,
    }
  })
}

/**
 * 从 Markdown 稿读：每行形如 `1. 口播句`。
 * @param {string} file
 */
export function loadMarkdownLines(file) {
  const lines = readFileSyncUtf8(file).split(/\r?\n/)
  /** @type {{key: string, text: string, silent: number|null}[]} */
  const out = []
  for (const line of lines) {
    const match = /^\s*(\d+)[.、)]\s*(.+)/.exec(line)
    if (match) out.push({ key: `L${match[1]}`, text: match[2].trim(), silent: null })
  }
  return out
}

/**
 * 跑自检。
 * @param {{key: string, text: string, silent: number|null}[]} lines
 * @param {Partial<typeof DEFAULT_OPTIONS>} [options]
 */
export function checkCopy(lines, options = {}) {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  /** @type {{key: string, chars: number, seconds: number, problems: string[], silent: number|null}[]} */
  const rows = []
  let failed = false
  let totalChars = 0
  let spokenSeconds = 0
  let spokenLines = 0

  for (const line of lines) {
    if (line.silent) {
      rows.push({ key: line.key, chars: 0, seconds: line.silent, problems: [], silent: line.silent })
      continue
    }
    const chars = countChars(line.text)
    const seconds = chars / opts.cps
    totalChars += chars
    spokenLines += 1
    spokenSeconds += seconds

    /** @type {string[]} */
    const problems = []
    for (const word of BANNED) {
      if (line.text.includes(word)) {
        problems.push(`禁词「${word}」`)
        failed = true
      }
    }
    for (const [word, why] of Object.entries(WARNINGS)) {
      if (line.text.includes(word)) problems.push(`注意「${word}」：${why}`)
    }
    if (/\d/.test(line.text)) problems.push('含数字：确认有出处且核实过')
    if (chars > opts.maxLineChars) {
      problems.push(`单句 ${chars} 字偏长（>${opts.maxLineChars}），听感容易绕，考虑拆句`)
    }
    rows.push({ key: line.key, chars, seconds, problems, silent: null })
  }

  const demoActions =
    opts.demoActions === null || opts.demoActions === undefined
      ? detectDemoActions(lines)
      : Math.max(0, Math.trunc(Number(opts.demoActions) || 0))

  const estimatedSeconds =
    spokenSeconds + spokenLines * opts.pause + opts.tag + demoActions * opts.demoSec
  if (totalChars > opts.maxChars) {
    failed = true
  }
  if (estimatedSeconds > opts.maxSec) {
    failed = true
  }

  return {
    ok: !failed,
    options: opts,
    rows,
    demoActions,
    totals: {
      chars: totalChars,
      spokenLines,
      demoActions,
      spokenSeconds: round1(spokenSeconds),
      demoSeconds: round1(demoActions * opts.demoSec),
      estimatedSeconds: round1(estimatedSeconds),
      overChars: Math.max(0, totalChars - opts.maxChars),
      overSeconds: round1(Math.max(0, estimatedSeconds - opts.maxSec)),
    },
  }
}

/**
 * 把检查结果渲染成人看的文本（CLI 与 Markdown 报告共用）。
 * @param {ReturnType<typeof checkCopy>} result
 */
export function renderCopyReport(result) {
  const { rows, totals, options } = result
  const width = Math.max(8, ...rows.map((row) => row.key.length))
  /** @type {string[]} */
  const out = []
  out.push(`${pad('key', width)}${padLeft('字数', 6)}${padLeft('秒', 8)}  问题`)
  for (const row of rows) {
    if (row.silent) {
      out.push(`${pad(row.key, width)}${padLeft('-', 6)}${padLeft(row.seconds.toFixed(1), 8)}  （静音场景）`)
      continue
    }
    out.push(
      `${pad(row.key, width)}${padLeft(String(row.chars), 6)}${padLeft(row.seconds.toFixed(1), 8)}  ${
        row.problems.length ? row.problems.join('；') : 'ok'
      }`,
    )
  }
  out.push('')
  out.push(
    `合计 ${totals.chars} 字，口播 ≈ ${totals.spokenSeconds.toFixed(1)} s，` +
      `加停顿、示范动作 ${totals.demoActions} 个 × ${options.demoSec} s、Tag ${options.tag} s，` +
      `估算总长 ≈ ${totals.estimatedSeconds.toFixed(1)} s` +
      `（上限 ${options.maxSec} s，字数上限 ${options.maxChars}）`,
  )
  if (totals.overChars > 0) out.push(`超字数 ${totals.overChars} 字：先删研究/引用段`)
  if (totals.overSeconds > 0) out.push(`估算超时 ${totals.overSeconds.toFixed(1)} s`)
  out.push(result.ok ? 'PASS' : 'FAIL')
  return out.join('\n')
}

/** 报告落盘用的 Markdown。 */
export function renderCopyReportMarkdown(result, meta) {
  const lines = [
    `# 文案自检报告`,
    '',
    `- 项目：${meta.project ?? ''}`,
    `- 输入：${meta.input ?? ''}`,
    `- 时间：${formatShanghaiFull()}`,
    `- 参数：CPS ${result.options.cps}、上限 ${result.options.maxSec}s / ${result.options.maxChars} 字、Tag ${result.options.tag}s、停顿 ${result.options.pause}s、示范动作 ${result.options.demoSec}s/个`,
    '',
    `**结论：${result.ok ? 'PASS' : 'FAIL'}**`,
    '',
    '| key | 字数 | 估算秒数 | 问题 |',
    '|---|---|---|---|',
  ]
  for (const row of result.rows) {
    if (row.silent) {
      lines.push(`| ${row.key} | - | ${row.seconds.toFixed(1)} | （静音场景） |`)
      continue
    }
    lines.push(`| ${row.key} | ${row.chars} | ${row.seconds.toFixed(1)} | ${row.problems.join('；') || 'ok'} |`)
  }
  lines.push('')
  lines.push(
    `合计 ${result.totals.chars} 字，口播 ≈ ${result.totals.spokenSeconds.toFixed(1)} s，` +
      `示范动作 ${result.totals.demoActions} 个（+${result.totals.demoSeconds.toFixed(1)} s），` +
      `估算总长 ≈ ${result.totals.estimatedSeconds.toFixed(1)} s。`,
  )
  if (result.totals.overChars > 0) lines.push(`- 超字数：${result.totals.overChars} 字`)
  if (result.totals.overSeconds > 0) lines.push(`- 估算超时：${result.totals.overSeconds.toFixed(1)} s`)
  lines.push('')
  return lines.join('\n')
}

/**
 * 在一个目录里找文案输入：优先 lines/*.json，其次 *.md（script-vN-lines.md）。
 * @param {string} dir
 * @returns {string[]}
 */
export function findCopyInputs(dir) {
  /** @type {string[]} */
  const found = []
  const linesDir = join(dir, 'lines')
  if (existsSync(linesDir)) {
    for (const name of readdirSync(linesDir).sort()) {
      if (name.endsWith('.json')) found.push(join(linesDir, name))
    }
  }
  if (existsSync(dir)) {
    for (const name of readdirSync(dir).sort()) {
      if (statSync(join(dir, name)).isFile() && /^script-.*\.md$/.test(name)) found.push(join(dir, name))
    }
  }
  return found
}

/**
 * 按扩展名选择 loader。
 * @param {string} file
 */
export function loadCopyFile(file) {
  return file.endsWith('.json') ? loadJsonLines(file) : loadMarkdownLines(file)
}

function readFileSyncUtf8(file) {
  return readFileSync(file, 'utf8')
}

function pad(text, width) {
  return String(text).padEnd(width)
}

function padLeft(text, width) {
  return String(text).padStart(width)
}

function round1(value) {
  return Math.round(value * 10) / 10
}
