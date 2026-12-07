/**
 * 提示词仓库：所有提示词都是文件，不在代码里散写。
 *
 * 来源：仓库根 `PROMPTS.md`（Hark 维护）。改提示词 = 改这里的 .md，代码不用动；
 * 每个模板前的「风格块」（style.md）自动拼上，避免某个阶段忘了带风格约束。
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const PROMPTS_DIR = join(import.meta.dirname, '..', 'prompts')

/** 可用的模板名。 */
export const PROMPT_NAMES = Object.freeze(['style', 'write-copy', 'review-copy', 'storyboard', 'asset-spec'])

/**
 * 读一个模板原文（未替换变量）。
 * @param {string} name
 */
export function loadPrompt(name) {
  if (!PROMPT_NAMES.includes(name)) throw new Error(`没有这个提示词模板：${name}`)
  return readFileSync(join(PROMPTS_DIR, `${name}.md`), 'utf8')
}

/**
 * 替换 `{{变量}}`。未提供值的占位符原样保留，方便人工看到"还缺什么"，
 * 而不是被悄悄替换成空串。
 * @param {string} template
 * @param {Record<string, unknown>} [vars]
 */
export function fillPrompt(template, vars = {}) {
  return String(template).replace(/\{\{([^{}]+)\}\}/g, (raw, key) => {
    const name = String(key).trim()
    if (Object.prototype.hasOwnProperty.call(vars, name)) {
      const value = vars[name]
      return value === undefined || value === null ? '' : String(value)
    }
    return raw
  })
}

/**
 * 组装一个阶段的完整提示词：`STYLE + 模板`，并替换变量。
 * @param {Exclude<(typeof PROMPT_NAMES)[number], 'style'>} name
 * @param {Record<string, unknown>} [vars]
 */
export function buildPrompt(name, vars = {}) {
  const style = loadPrompt('style')
  const template = loadPrompt(name).replace('{{STYLE}}', style)
  return fillPrompt(template, vars)
}

/**
 * 从模型输出里抽「1. 口播句」这样的编号行。
 * 模型不一定守格式，所以这里宽松解析：编号 + `.`/`、`/`)` 都认，空行忽略。
 * @param {string} text
 * @returns {{key: string, text: string}[]}
 */
export function parseNumberedLines(text) {
  /** @type {{key: string, text: string}[]} */
  const out = []
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const match = /^\s*(\d{1,3})\s*[.、)]\s*(.+)$/.exec(raw)
    if (match) {
      const value = match[2].trim()
      if (value !== '') out.push({ key: `L${match[1]}`, text: value })
    }
  }
  return out
}
