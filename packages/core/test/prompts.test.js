/** 提示词仓库：模板齐全、风格块自动拼上、循环变量替换。 */
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { PROMPT_NAMES, buildPrompt, fillPrompt, loadPrompt, parseNumberedLines } from '../src/prompts.js'

test('五个模板都在，且能读到非空内容', () => {
  assert.deepEqual([...PROMPT_NAMES], ['style', 'write-copy', 'review-copy', 'storyboard', 'asset-spec'])
  for (const name of PROMPT_NAMES) {
    const text = loadPrompt(name)
    assert.ok(text.length > 100, `${name} 太短，可能没读到`)
  }
  assert.throws(() => loadPrompt('nope'), /没有这个提示词模板/)
})

test('buildPrompt：自动拼风格块，并替换 {{变量}}', () => {
  const prompt = buildPrompt('write-copy', {
    N: 4,
    NN: '06',
    题目: '俯卧撑+',
    受众: '练 1–2 年的 bboy',
  })
  assert.match(prompt, /BREAKING 科普/, '必须带风格块')
  assert.match(prompt, /写口播稿 v4/, '{{N}} 要替换')
  assert.match(prompt, /EP\.06 俯卧撑\+ 口播 v4/, '{{NN}}/{{题目}} 要替换')
  assert.match(prompt, /练 1–2 年的 bboy/)
  assert.ok(!prompt.includes('{{STYLE}}'), '风格占位符要被替换掉')
  // 没给值的占位符原样保留，方便人看到"还缺什么"
  assert.match(prompt, /\{\{结构\}\}/)
})

test('fillPrompt：未提供的变量保持原样，提供了空串才清空', () => {
  assert.equal(fillPrompt('a {{x}} b {{y}}', { x: '1' }), 'a 1 b {{y}}')
  assert.equal(fillPrompt('a {{x}}', { x: '' }), 'a ')
  assert.equal(fillPrompt('没有变量'), '没有变量')
  assert.equal(fillPrompt('{{带 空格}}', { '带 空格': 'v' }), 'v')
})

test('parseNumberedLines：宽松解析编号行（. 、 ) 都认）', () => {
  const text = ['# 标题', '1. 第一句', '2、第二句', '3) 第三句', '', '字数：30', '4.第四句'].join('\n')
  const lines = parseNumberedLines(text)
  assert.deepEqual(lines.map((line) => line.text), ['第一句', '第二句', '第三句', '第四句'])
  assert.equal(lines[0].key, 'L1')
  assert.equal(lines[3].key, 'L4')
})

test('parseNumberedLines：空文本不炸', () => {
  assert.deepEqual(parseNumberedLines(''), [])
  assert.deepEqual(parseNumberedLines(null), [])
})
