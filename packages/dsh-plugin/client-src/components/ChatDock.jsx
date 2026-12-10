/**
 * UI v2 · 底部对话坞（P1 / P1.1）。
 *
 * 形态（docs/UI-V2.md §2 / §3 / §6）：
 *   [@L1] [@L3]  [清空]            ← 选中对象 = 引用标签
 *   [阶段/动作小条] 输入框  [发送]
 *
 *  - 打开 / 切阶段时 `GET /chat/history?stage=` 恢复历史消息（刷新 / 重启后仍在）；
 *  - 发送时把「阶段 + 选中 @id + 用户要求」拼成 prompt 调 `POST /projects/<slug>/model`，
 *    用户消息与 AI 回复都 `POST /chat/message` 落盘（AI 回复的 meta 带 vwb-card / vwb-patch 原始块）；
 *  - AI 回复：普通文本原样渲染；```vwb-card 渲染选题卡（「定题」按钮 = 人点 approve）；
 *    ```vwb-patch 渲染 PatchDiffCard，并**先走 chat/preview 服务端校验**再给按钮；
 *  - 普通回复从文本里抽 ```vwb-patch 再送服务端预览；只有 Host 确认口播已存成新版时，
 *    才显示纯文本并刷新画布（不再把同一轮当补丁采用）；
 *  - 补丁「采用」成功：立即标「已采用」；刷新后从 history 的 kind:'patch-adopted' 恢复该状态；
 *  - 历史加载失败不崩：消息区给原因 + 「重试」；
 *  - AI 回复里的关卡动作一律忽略，关卡按钮只有画布/阶段条上的人点按钮。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from './Icons.jsx'
import PatchDiffCard from './PatchDiffCard.jsx'
// 动作条按阶段过滤：动作目录 / 每阶段可用动作抽在 lib/chat-actions.js（纯 JS，可单测）。
import ModelPicker from './ModelPicker.jsx'
import { ACTION_BY_ID, actionsForStage, defaultActionForStage } from '../lib/chat-actions.js'

const STAGE_SHORT = {
  topic: '选题',
  script: '口播稿',
  storyboard: '分镜',
  preview: '分镜预览',
  produce: '出片',
}

const STAGE_SKILL = {
  topic: 'skills/topic.md · 只聊选题，最后出选题卡',
  script: 'skills/script.md · 只改被 @ 到的句子',
  storyboard: 'skills/storyboard.md · 只改被 @ 到的镜',
  preview: 'skills/preview.md · 只改被 @ 到的镜，改完回待审',
  produce: 'skills/produce.md · 出片问题定位，不改上游',
}

const SUGGESTIONS = {
  topic: ['给我一张选题卡', '先聊聊这个选题的受众和钩子'],
  script: ['把选中的句子改口语一点', '审一下现在的口播稿'],
  storyboard: ['把选中的镜画面描述改紧凑', '把定稿口播拆成分镜'],
  preview: ['这几镜的检查结果怎么样', '把选中的镜画面改清楚'],
  produce: ['这次出片失败的原因是什么', '帮我看下 QC 摘要'],
}

const BAD_PATCH_CHIP = '演示：给一条 before 对不上的坏补丁'

import { parseFieldMentions, latestTopicCard, mergeTopicCard, changedTopicFields, TOPIC_FIELD_LABEL } from '../lib/topic-edit.js'

const FENCE_RE = /```(vwb-card|vwb-patch)\s*\r?\n([\s\S]*?)```/g

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function parseJson(raw) {
  try {
    return { value: JSON.parse(String(raw ?? '')), error: '' }
  } catch (cause) {
    return { value: null, error: `JSON 解析失败：${messageOf(cause)}` }
  }
}

function makeCardBlock(raw) {
  const { value, error } = parseJson(raw)
  return { type: 'card', raw, value, error }
}

/** 补丁块：previewStatus='loading' 是刚解析出来要送服务端校验；'idle' 是历史恢复（采用时再校验）。 */
function makePatchBlock(raw, selected = [], previewStatus = 'idle') {
  const { value, error } = parseJson(raw)
  const patches = Array.isArray(value) ? value : value?.patches
  return {
    type: 'patch',
    raw,
    value,
    error,
    patches: Array.isArray(patches) ? patches : [],
    preview: { status: previewStatus },
    applying: false,
    ignored: false,
    result: null,
    applyError: '',
    selected: Array.isArray(selected) ? selected.map(String) : [],
  }
}

/**
 * 把 AI 正文切成「文本 / vwb-card / vwb-patch」块。
 * 解析失败只标红，不阻塞其它块。
 */
/**
 * 输出被截断（没收尾的 ``` 或 JSON 写到一半，EP.947 分镜第一版实测）：补上收尾，
 * patches 只留写完整的那几条，剩下的段落盘时按「漏段建空行」处理。
 */
function closeTruncated(text) {
  const open = text.lastIndexOf('```vwb-patch')
  if (open < 0) return text
  const rest = text.slice(open + '```vwb-patch'.length)
  if (rest.includes('```')) return text
  let body = rest.trim()
  try {
    JSON.parse(body)
    return `${text.slice(0, open)}\`\`\`vwb-patch\n${body}\n\`\`\``
  } catch {
    /* 截断，下面修 */
  }
  // 退到最后一个完整的补丁对象：从后往前找 `}` 试着补 `]}`
  for (let i = body.lastIndexOf('}'); i > 0; i = body.lastIndexOf('}', i - 1)) {
    const candidate = `${body.slice(0, i + 1)}]}`
    try {
      const value = JSON.parse(candidate)
      if (Array.isArray(value?.patches) && value.patches.length > 0) {
        return `${text.slice(0, open)}\`\`\`vwb-patch\n${candidate}\n\`\`\``
      }
    } catch {
      /* 继续往前 */
    }
  }
  return text
}

function parseBlocks(raw) {
  const text = closeTruncated(String(raw ?? ''))
  const blocks = []
  let cursor = 0
  let match = FENCE_RE.exec(text)
  while (match) {
    const before = text.slice(cursor, match.index).trim()
    if (before) blocks.push({ type: 'text', text: before })
    const kind = match[1]
    const body = match[2].trim()
    if (kind === 'vwb-card') {
      blocks.push(makeCardBlock(body))
    } else {
      const block = makePatchBlock(body, [], 'loading')
      // 审稿类回复常带一个空补丁（patches: []）：没东西可改就不出卡、不送校验，免得红字「patches 为空」
      if (block.error || block.patches.length > 0) blocks.push(block)
    }
    cursor = match.index + match[0].length
    match = FENCE_RE.exec(text)
  }
  const tail = text.slice(cursor).trim()
  if (tail) blocks.push({ type: 'text', text: tail })
  if (blocks.length === 0) blocks.push({ type: 'text', text })
  return blocks
}

/** 落盘时只留能还原界面的字段（运行态 preview/applying/result 不写历史）。 */
function serializeBlock(block) {
  if (!block) return null
  if (block.type === 'text') return { type: 'text', text: block.text }
  if (block.type === 'card') return { type: 'card', raw: block.raw, changed: block.changed ?? [], before: block.before ?? undefined, dismissed: block.dismissed || undefined }
  return { type: 'patch', raw: block.raw, selected: block.selected ?? [] }
}

function serializeBlocks(blocks) {
  return (Array.isArray(blocks) ? blocks : []).map(serializeBlock).filter(Boolean)
}

/** 历史里的 AI 回复优先用 meta.blocks 还原；没有就退回解析原文。 */
function restoreBlocks(entry) {
  const stored = Array.isArray(entry?.meta?.blocks) ? entry.meta.blocks : []
  if (stored.length > 0) {
    const blocks = stored
      .map((block) => {
        if (block?.type === 'text') return { type: 'text', text: String(block.text ?? '') }
        if (block?.type === 'card') return { ...makeCardBlock(block.raw), changed: Array.isArray(block.changed) ? block.changed : [], before: block.before && typeof block.before === 'object' ? block.before : undefined, dismissed: Boolean(block.dismissed) }
        if (block?.type === 'patch') return makePatchBlock(block.raw, block.selected, 'idle')
        return null
      })
      .filter(Boolean)
    if (blocks.length > 0) return blocks
  }
  return parseBlocks(entry?.text ?? '')
}

function sameIds(left, right) {
  if (left.length !== right.length) return false
  const a = [...left].sort()
  const b = [...right].sort()
  return a.every((id, index) => id === b[index])
}

/**
 * 历史 → 消息列表。
 * kind:'patch-adopted' 是补丁采用记录：把它前面最近一条 AI 补丁块标成「已采用」，
 * 刷新 / 重启后按钮仍是「已采用」。
 */
function restoreHistory(entries) {
  const list = []
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || typeof entry !== 'object') continue
    const id = String(entry.id ?? '') || `history-${list.length + 1}`
    if (entry.kind === 'patch-adopted') {
      const ids = Array.isArray(entry.meta?.ids) ? entry.meta.ids.map(String) : []
      for (let index = list.length - 1; index >= 0; index -= 1) {
        const message = list[index]
        if (message.role !== 'ai') continue
        const block = (message.blocks ?? []).find(
          (item) =>
            item.type === 'patch' &&
            !item.result &&
            item.patches.length > 0 &&
            sameIds(
              item.patches.map((patch) => String(patch?.id ?? '')),
              ids,
            ),
        )
        if (!block) continue
        block.result = {
          version: String(entry.meta?.version ?? ''),
          downstream: Array.isArray(entry.meta?.downstream) ? entry.meta.downstream : [],
          affectedShots: Array.isArray(entry.meta?.affectedShots)
            ? entry.meta.affectedShots.map(String)
            : [],
          applied: [],
          restored: true,
        }
        block.preview = { status: 'done', data: { ok: true, results: [] } }
        break
      }
      continue
    }
    if (entry.role === 'user') {
      list.push({
        id,
        role: 'user',
        text: String(entry.text ?? ''),
        tags: Array.isArray(entry.meta?.tags) ? entry.meta.tags.map(String) : [],
        action: String(entry.meta?.action ?? ''),
        state: 'done',
        restored: true,
      })
      continue
    }
    if (entry.role === 'assistant') {
      // 2026-12-09 真机修复：空回复（模型返回为空）不渲染成「已恢复」假成功，直接跳过并给提示行。
      const rawText = String(entry.text ?? '')
      const restoredBlocks = restoreBlocks(entry)
      if (rawText.trim() === '' && restoredBlocks.length === 0) {
        list.push({
          id,
          role: 'ai',
          stage: String(entry.meta?.stage ?? ''),
          action: String(entry.meta?.action ?? ''),
          state: 'error',
          error: '模型返回为空（历史记录）；请重试',
          restored: true,
        })
        continue
      }
      list.push({
        id,
        role: 'ai',
        stage: String(entry.meta?.stage ?? ''),
        action: String(entry.meta?.action ?? ''),
        state: 'done',
        blocks: restoredBlocks,
        raw: rawText,
        restored: true,
      })
    }
  }
  return list
}

function buildPrompt(stage, stageLabel, selected, text) {
  return [
    `阶段：${stageLabel}（${stage}）`,
    selected.length > 0
      ? `引用（只改这些，不要动别的）：${selected.map((id) => `@${id}`).join('、')}`
      : '引用：（没有选中对象；可以整体给建议，但修改仍要用补丁返回）',
    `开哥要求：${text}`,
  ].join('\n')
}

/** 普通文本只做最小格式：**加粗** + 保留换行（不引第三方 markdown）。 */
function Inline({ text }) {
  const parts = String(text ?? '').split(/(\*\*[^*]+\*\*)/g)
  return (
    <>
      {parts.map((part, index) =>
        part.startsWith('**') && part.endsWith('**') && part.length > 4 ? (
          <strong key={index}>{part.slice(2, -2)}</strong>
        ) : (
          <React.Fragment key={index}>{part}</React.Fragment>
        ),
      )}
    </>
  )
}

/** 字段值转可读文字：对象取名称类字段，数组逐项拼接——不让卡片出现 [object Object]。 */
export function fieldText(value) {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)
  if (Array.isArray(value)) return value.map(fieldText).filter(Boolean).join('、')
  if (typeof value === 'object') {
    const name = value.name ?? value.title ?? value.label ?? value.id ?? ''
    const extra = [value.store, value.platform, value.note].map(fieldText).filter(Boolean)
    if (name) return extra.length ? `${fieldText(name)}（${extra.join(' · ')}）` : fieldText(name)
    return Object.values(value).map(fieldText).filter(Boolean).join(' · ')
  }
  return String(value)
}

/** 选题卡（```vwb-card）：字段 + 「定题」按钮（人点才调 approve）。 */
const TOPIC_CARD_FIELDS = [
  ['title', '标题'],
  ['audience', '受众'],
  ['hook', '钩子'],
  ['claim', '论点'],
  ['structure', '结构'],
  ['app', '片尾 App'],
]

/** AI 消息标题：@ 改字段的回复叫「改 受众」，不再沿用快捷按钮名「给我一张选题卡」。 */
function aiHeadLabel(message) {
  const blocks = Array.isArray(message?.blocks) ? message.blocks : []
  const changed = []
  for (const block of blocks) {
    if (block?.type === 'card' && Array.isArray(block.changed)) {
      for (const key of block.changed) {
        const label = TOPIC_CARD_FIELDS.find(([k]) => k === key)?.[1]
        if (label && !changed.includes(label)) changed.push(label)
      }
    }
  }
  if (changed.length > 0) return `改 ${changed.join('、')}`
  return ACTION_BY_ID[message?.action]?.label ?? '回复'
}

const norm = (value) => String(value ?? '').replace(/\s+/g, ' ').trim()

/** 选题卡里能同步到画布的字段 → 文本（画布 brief 按字符串存）。 */
export function cardFieldsText(card, keys) {
  const out = {}
  for (const key of keys) {
    const text = fieldText(card?.[key]).trim()
    if (text !== '') out[key] = text
  }
  return out
}

/**
 * 对话里的选题卡 = AI 的建议，画布上的字段卡才是选题稿（Hark 2026-12-09，开哥）：
 *  - @ 了某几项 → 只列这几项「原来 → 改成」，下面「同意」「不要」；同意才同步到画布；
 *  - 第一张整卡（画布还空）自动落到画布；画布已有内容时整卡也要点「采用到卡片」；
 *  - 定题在画布标题栏，对话里不放定题。
 */
function TopicCard({ block, busy, canvas, onMention, onAdopt, onDismiss }) {
  const card = block.value && typeof block.value === 'object' ? block.value : {}
  const changedKeys = (Array.isArray(block.changed) ? block.changed : []).filter((key) =>
    TOPIC_CARD_FIELDS.some(([k]) => k === key),
  )
  const suggestion = changedKeys.length > 0
  const keys = suggestion ? changedKeys : TOPIC_CARD_FIELDS.map(([k]) => k)
  const labelOf = (key) => TOPIC_CARD_FIELDS.find(([k]) => k === key)?.[1] ?? key
  const canvasReady = canvas && typeof canvas === 'object'
  const synced =
    canvasReady && keys.every((key) => norm(canvas[key]) === norm(fieldText(card[key])) || norm(fieldText(card[key])) === '')
  const assets = Array.isArray(card.assets) ? card.assets : []
  const questions = Array.isArray(card.questions) ? card.questions : []
  const [adopting, setAdopting] = useState(false)
  const [error, setError] = useState('')
  const adopt = async () => {
    setAdopting(true)
    setError('')
    try {
      await onAdopt?.(cardFieldsText(card, keys))
    } catch (cause) {
      setError(messageOf(cause))
    } finally {
      setAdopting(false)
    }
  }

  if (block.error) {
    return (
      <section className="vwb-topic-card" aria-label="选题卡">
        <p className="vwb-topic-card-error" role="alert">
          <Icon name="alert" size={12} />
          {block.error}
        </p>
      </section>
    )
  }

  return (
    <section
      className="vwb-topic-card"
      data-mode={suggestion ? 'suggestion' : 'full'}
      data-synced={synced ? 'true' : 'false'}
      data-dismissed={block.dismissed ? 'true' : 'false'}
      aria-label={suggestion ? '修改建议' : '选题卡'}
    >
      <header className="vwb-topic-card-head">
        <span className="vwb-topic-card-title">
          <Icon name="spark" size={12} />
          {suggestion ? `修改建议 · ${changedKeys.map(labelOf).join('、')}` : '选题卡'}
        </span>
      </header>

      <dl className="vwb-topic-card-fields">
        {keys.map((key) => {
          const label = labelOf(key)
          const next = fieldText(card[key])
          const before = suggestion
            ? fieldText(block.before?.[key] ?? '') || (canvasReady && !synced ? String(canvas[key] ?? '') : '')
            : ''
          return (
            <div className="vwb-topic-card-field" key={key} data-changed={suggestion ? 'true' : undefined}>
              <dt>
                <button
                  type="button"
                  className="vwb-topic-card-at"
                  onClick={() => onMention?.(key)}
                  title={`只改「${label}」：点一下在输入框里 @${label}`}
                >
                  {label}
                </button>
              </dt>
              <dd>
                {suggestion && before && norm(before) !== norm(next) ? (
                  <span className="vwb-topic-card-before">
                    <s>{before}</s>
                  </span>
                ) : null}
                <span className="vwb-topic-card-after">{next || <span className="vwb-muted">（空）</span>}</span>
              </dd>
            </div>
          )
        })}
      </dl>

      {!suggestion && assets.length > 0 ? (
        <div className="vwb-topic-card-assets">
          <span className="vwb-topic-card-sub">动作库素材</span>
          {assets.map((asset, index) => (
            <span className="vwb-chip" key={`${asset?.id ?? index}`}>
              <span className="vwb-mono">{asset?.id ?? '?'}</span>
              <span className="vwb-muted">{asset?.status ?? ''}</span>
            </span>
          ))}
        </div>
      ) : null}

      {!suggestion && questions.length > 0 ? (
        <ul className="vwb-topic-card-questions">
          {questions.map((question, index) => (
            <li key={index}>{String(question)}</li>
          ))}
        </ul>
      ) : null}

      <div className="vwb-topic-card-actions">
        {synced ? (
          <p className="vwb-topic-card-ok">
            <Icon name="check" size={13} />
            {suggestion ? '已同意，左边卡片已更新' : '已在左边卡片上'}
          </p>
        ) : block.dismissed ? (
          <p className="vwb-topic-card-note">已忽略这条建议。</p>
        ) : (
          <>
            <button
              type="button"
              className="vwb-btn vwb-btn--primary vwb-btn--sm"
              onClick={adopt}
              disabled={busy || adopting || !canvasReady}
            >
              <Icon name="check" size={12} />
              {adopting ? '同步中…' : suggestion ? '同意' : '采用到卡片'}
            </button>
            {suggestion ? (
              <button type="button" className="vwb-btn vwb-btn--ghost vwb-btn--sm" onClick={() => onDismiss?.()} disabled={adopting}>
                不要
              </button>
            ) : null}
            <span className="vwb-topic-card-note">
              {suggestion ? `同意后只改左边的${changedKeys.length === 1 ? '这一项' : '这几项'}，其余不动。` : '采用后会覆盖左边卡片的这几项。'}
            </span>
          </>
        )}
      </div>
      {error ? (
        <p className="vwb-topic-card-error" role="alert">
          <Icon name="alert" size={12} />
          同步失败：{error}
        </p>
      ) : null}
    </section>
  )
}

function AiBlocks({ message, stage, busy, handlers, canvas }) {
  return (
    <div className="vwb-dock-blocks">
      {(message.blocks ?? []).map((block, index) => {
        if (block.type === 'text') {
          return (
            <p className="vwb-dock-text" key={`t-${index}`}>
              <Inline text={block.text} />
            </p>
          )
        }
        if (block.type === 'card') {
          return (
            <TopicCard
              key={`c-${index}`}
              block={block}
              busy={busy}
              canvas={canvas}
              onMention={handlers.mentionField}
              onAdopt={handlers.adoptTopic}
              onDismiss={() => handlers.dismissCard(stage, message.id, index)}
            />
          )
        }
        if (block.type === 'patch') {
          return (
            <PatchDiffCard
              key={`p-${index}`}
              block={block}
              busy={busy}
              onAdopt={(target) => handlers.adopt(stage, message.id, index, target)}
              onDiscard={(flag) => handlers.discard(stage, message.id, index, flag)}
              onRevise={(patch) => handlers.revise(patch)}
            />
          )
        }
        return null
      })}
    </div>
  )
}


/** 等待计时：让「正在写…」看得出在动，挂住时也知道等了多久（Hark 2026-12-09）。 */
function ElapsedSeconds({ since }) {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!since) return undefined
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [since])
  if (!since) return null
  const seconds = Math.max(0, Math.floor((now - since) / 1000))
  return seconds >= 3 ? <> {seconds} 秒</> : null
}

export default function ChatDock({
  slug,
  stage = 'script',
  stageLabel = '',
  selected = [],
  mentionOptions = [],
  onMention,
  onRemoveSelected,
  onClearSelected,
  pushToast,
  onApplied,
  onSavedCopy,
  onGateChanged,
  onAdvanceStage,
  topicCanvas = null,
  onAdoptTopic,
  focusToken = 0,
  runRequest = null,
}) {
  // P4-F：视口矮时对话坞说明折叠成一行（点开再展开）
  const [introOpen, setIntroOpen] = useState(false)
  const [shortViewport, setShortViewport] = useState(() => typeof window !== 'undefined' && window.innerHeight < 900)
  useEffect(() => {
    const onResize = () => setShortViewport(typeof window !== 'undefined' && window.innerHeight < 900)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])
  // 说明默认折叠成一行（任何视口），点开再看全文，别占输入框上方的位置
  const introCollapsed = !introOpen
  const [messagesByStage, setMessagesByStage] = useState({})
  const [historyState, setHistoryState] = useState({})
  const [input, setInput] = useState('')
  const [action, setAction] = useState(() => defaultActionForStage(stage))
  const [busy, setBusy] = useState(false)
  // 正在跑的那次：{ controller, requestId, stageKey, aiId, text }，「停止」用
  const runRef = useRef(null)
  const textareaRef = useRef(null)
  // @ 弹出菜单：{start: @ 在 input 里的位置, query, index}
  const [mention, setMention] = useState(null)
  const mentionList = useMemo(() => {
    if (!mention) return []
    const q = mention.query.toLowerCase()
    return mentionOptions
      .filter((o) => !q || o.id.toLowerCase().includes(q) || String(o.label).includes(mention.query) || String(o.hint).includes(mention.query))
      .slice(0, 8)
  }, [mention, mentionOptions])
  const syncMention = useCallback(
    (value, caret) => {
      const before = value.slice(0, caret)
      const m = /(^|[\s，。、,；;：:（(])[@＠]([\w\u4e00-\u9fa5-]{0,16})$/.exec(before)
      if (m && mentionOptions.length > 0) setMention((prev) => ({ start: caret - m[2].length - 1, query: m[2], index: prev && prev.start === caret - m[2].length - 1 ? prev.index : 0 }))
      else setMention(null)
    },
    [mentionOptions.length],
  )
  const pickMention = useCallback(
    (option) => {
      if (!mention || !option) return
      const ta = textareaRef.current
      const caret = ta ? ta.selectionStart : input.length
      const next = `${input.slice(0, mention.start)}@${option.id} ${input.slice(caret)}`
      const pos = mention.start + option.id.length + 2
      setInput(next)
      setMention(null)
      onMention?.(option.id)
      requestAnimationFrame(() => {
        ta?.focus()
        ta?.setSelectionRange(pos, pos)
      })
    },
    [input, mention, onMention],
  )
  const logEndRef = useRef(null)
  const seq = useRef(0)
  const loadSeq = useRef({})
  const messages = messagesByStage[stage] ?? []
  const mock = api.isMockMode()
  const stageShort = stageLabel || STAGE_SHORT[stage] || stage
  const stageHistory = historyState[stage] ?? null
  const historyLoading = stageHistory?.status === 'loading'
  const historyError = stageHistory?.status === 'error' ? stageHistory.message : ''

  // 切阶段就把动作切回这一阶段的第一颗（动作条按阶段过滤，不留在上一阶段的动作上）。
  useEffect(() => {
    setAction(defaultActionForStage(stage))
  }, [stage])

  useEffect(() => {
    if (focusToken > 0) textareaRef.current?.focus()
  }, [focusToken])

  // 画布空状态的大按钮（如「生成第一版口播稿」）：切到对应动作并直接发出
  const lastRunToken = useRef(0)
  const sendRef = useRef(null)
  const adoptRef = useRef(null)
  useEffect(() => {
    if (!runRequest || !runRequest.token || runRequest.token === lastRunToken.current) return
    lastRunToken.current = runRequest.token
    if (runRequest.action) setAction(runRequest.action)
    sendRef.current?.({ text: runRequest.text, action: runRequest.action, autoAdopt: Boolean(runRequest.autoAdopt) })
  }, [runRequest])

  // 新消息 / 补丁状态变化后滚到最新：vwb-card 的「定题」、补丁按钮要能直接看到。
  useEffect(() => {
    const node = logEndRef.current
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest' })
    }
  }, [messages, busy])

  // ── 对话历史（P1.1）：打开 / 切阶段时恢复；失败给重试，不整坞崩 ─────────────
  const loadHistory = useCallback(
    async (stageKey) => {
      if (!slug || !stageKey) return
      const token = (loadSeq.current[stageKey] ?? 0) + 1
      loadSeq.current[stageKey] = token
      setHistoryState((previous) => ({ ...previous, [stageKey]: { status: 'loading', message: '' } }))
      try {
        const data = await api.getChatHistory(slug, stageKey)
        if (loadSeq.current[stageKey] !== token) return
        const restored = restoreHistory(data?.messages)
        setMessagesByStage((previous) => ({ ...previous, [stageKey]: restored }))
        setHistoryState((previous) => ({ ...previous, [stageKey]: { status: 'done', message: '' } }))
      } catch (cause) {
        if (loadSeq.current[stageKey] !== token) return
        setHistoryState((previous) => ({
          ...previous,
          [stageKey]: { status: 'error', message: messageOf(cause) },
        }))
      }
    },
    [slug],
  )

  // 打开 / 每次切阶段都读一次：刷新、重启、切回来都以落盘历史为准。
  useEffect(() => {
    loadHistory(stage)
  }, [loadHistory, stage])

  const retryHistory = useCallback(() => {
    loadHistory(stage)
  }, [loadHistory, stage])

  const nextId = () => {
    seq.current += 1
    return `m-${seq.current}`
  }

  const patchMessage = useCallback((stageKey, id, patch) => {
    setMessagesByStage((previous) => {
      const list = previous[stageKey] ?? []
      return {
        ...previous,
        [stageKey]: list.map((message) =>
          message.id === id
            ? typeof patch === 'function'
              ? patch(message)
              : { ...message, ...patch }
            : message,
        ),
      }
    })
  }, [])

  const patchBlock = useCallback((stageKey, messageId, index, updater) => {
    patchMessage(stageKey, messageId, (message) => ({
      ...message,
      blocks: (message.blocks ?? []).map((block, blockIndex) =>
        blockIndex === index ? updater(block) : block,
      ),
    }))
  }, [patchMessage])

  const previewPatch = useCallback(
    async (stageKey, messageId, index, block, snapshot) => {
      try {
        const data = await api.previewChatPatches(slug, {
          stage: stageKey,
          patches: block.patches,
          selected: snapshot,
        })
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          preview: { status: 'done', data },
        }))
        // 第一版（画布还空、校验通过）直接写到画布，不用再找「放到画布」（DS r19 实测找不到按钮）；失败卡片上会出「重试」
        if (data?.firstDraft && data?.ok && (stageKey === 'script' || stageKey === 'storyboard')) {
          adoptRef.current?.(stageKey, messageId, index, block)
        }
      } catch (cause) {
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          preview: { status: 'error', message: messageOf(cause) },
        }))
      }
    },
    [patchBlock, slug],
  )

  /** 落盘一条对话消息；失败只提示，不打断对话（真实后端与 mock 都是同一接口）。 */
  const persistMessage = useCallback(
    (stageKey, payload) => {
      return api
        .appendChatMessage(slug, { stage: stageKey, ...payload })
        .catch((cause) => {
          pushToast?.(`对话记录没保存上：${messageOf(cause)}`, 'warn')
        })
    },
    [pushToast, slug],
  )

  const send = useCallback(async (override) => {
    const ov = override && typeof override === 'object' && typeof override.text === 'string' ? override : null
    const text = (ov ? ov.text : input).trim()
    if (text === '' || busy || historyLoading || !slug) return
    const stageKey = stage
    const typed = mentionOptions.length > 0 ? [...text.matchAll(/[@＠]([\w-]+)/g)].map((m) => m[1]).filter((id) => mentionOptions.some((o) => o.id === id)) : []
    const snapshot = [...new Set([...selected, ...typed])]
    const actionId = ov?.action || action
    const prompt = buildPrompt(stageKey, stageShort, snapshot, text)
    // 选题卡：@字段 = 只改那几项；上一张卡一起带给模型，回来后非 @ 字段用旧卡兜底
    // 当前选题稿 = 画布（开哥在卡片上改的、同意过的）优先，对话里最后一张卡兜底
    const chatCard = stageKey === 'topic' ? latestTopicCard(messagesByStage[stageKey] ?? []) : null
    const canvasFields =
      stageKey === 'topic' && topicCanvas
        ? Object.fromEntries(Object.entries(topicCanvas).filter(([, v]) => String(v ?? '').trim() !== ''))
        : {}
    const currentCard =
      stageKey === 'topic' && (chatCard || Object.keys(canvasFields).length > 0)
        ? { ...(chatCard ?? {}), ...canvasFields }
        : null
    // 开哥在左边卡片上手改过、和对话里最后一张卡不一样的字段（Hark 12-10：@结构「根据我修改的其他节点」却还按旧钩子/论点写）
    const editedFields =
      stageKey === 'topic' && chatCard
        ? Object.keys(canvasFields).filter((key) => TOPIC_FIELD_LABEL[key] && String(fieldText(chatCard[key]) ?? '').replace(/\s+/g, '') !== String(canvasFields[key]).replace(/\s+/g, ''))
        : []
    const focusFields =
      stageKey === 'topic'
        ? [...new Set([...snapshot.filter((id) => TOPIC_FIELD_LABEL[id]), ...parseFieldMentions(text)])]
        : []
    setInput('')
    setBusy(true)

    const userMessage = {
      id: nextId(),
      role: 'user',
      text,
      tags: snapshot,
      action: actionId,
      state: 'done',
    }
    const aiId = nextId()
    setMessagesByStage((previous) => ({
      ...previous,
      [stageKey]: [
        ...(previous[stageKey] ?? []),
        userMessage,
        {
          id: aiId,
          role: 'ai',
          stage: stageKey,
          action: actionId,
          state: 'streaming',
          startedAt: Date.now(),
          blocks: [],
          raw: '',
        },
      ],
    }))
    // 用户消息落盘（role:'user'）；先写历史再调模型，保证 assistant 回复排在这条后面。
    // 最多等 8 秒：落盘接口挂住也不能把模型调用一起卡死（Hark 2026-12-09）。
    await Promise.race([
      persistMessage(stageKey, {
        role: 'user',
        text,
        kind: 'text',
        meta: { tags: snapshot, action: actionId },
      }),
      new Promise((resolve) => setTimeout(resolve, 8000)),
    ])

    const controller = new AbortController()
    const requestId = `chat-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
    runRef.current = { controller, requestId, stageKey, aiId, text }
    try {
      const result = await api.runChatModel(slug, {
        signal: controller.signal,
        requestId,
        stage: stageKey,
        action: actionId,
        prompt,
        selected: snapshot,
        text,
        comment: prompt,
        currentCard: currentCard ?? undefined,
        focusFields: focusFields.length ? focusFields : undefined,
        editedFields: editedFields.length ? editedFields : undefined,
      })
      const savedCopyVersion = stageKey === 'script' && typeof result?.savedCopyVersion === 'string'
        ? result.savedCopyVersion.trim()
        : ''
      const raw = String(result?.text ?? '')
      // 补丁块记住发送时的选中快照：采用时原样带给 /chat/apply（服务端再校验一次）。
      const blocks = (savedCopyVersion ? [{ type: 'text', text: raw }] : parseBlocks(raw)).map((block) => {
        if (block.type === 'patch') return { ...block, selected: snapshot }
        if (block.type === 'card' && currentCard && block.value && !block.error) {
          const merged = focusFields.length ? mergeTopicCard(currentCard, block.value, focusFields) : block.value
          const card = makeCardBlock(JSON.stringify(merged))
          const changed = changedTopicFields(currentCard, merged)
          const before = Object.fromEntries(changed.map((key) => [key, fieldText(currentCard[key])]))
          return { ...card, changed, before }
        }
        return block
      })
      // 画布还空、这是第一张整卡：直接落到画布（没有可覆盖的东西，省开哥一下）
      if (stageKey === 'topic' && Object.keys(canvasFields).length === 0) {
        const firstCard = blocks.find((block) => block.type === 'card' && block.value && !block.error)
        if (firstCard) {
          Promise.resolve(onAdoptTopic?.(cardFieldsText(firstCard.value, TOPIC_CARD_FIELDS.map(([k]) => k)))).catch(() => {})
        }
      }
      patchMessage(stageKey, aiId, {
        state: 'done',
        raw,
        blocks,
        usage: result?.usage ?? null,
        model: result?.model ?? '',
      })
      // AI 回复落盘：meta 记录渲染块，重读历史时存稿轮仍显示纯文本。
      persistMessage(stageKey, {
        role: 'assistant',
        text: raw,
        kind: 'text',
        meta: {
          action: actionId,
          stage: stageKey,
          model: result?.model ?? '',
          selected: snapshot,
          blocks: serializeBlocks(blocks),
        },
      })
      if (savedCopyVersion) {
        onSavedCopy?.()
        return
      }
      blocks.forEach((block, index) => {
        // 页面兜底：AI 只在正文里贴 ```vwb-patch 时，这里抽出来先送服务端 preview。
        if (block.type === 'patch') previewPatch(stageKey, aiId, index, block, snapshot)
      })
      // 从无到有（Hark 2026-12-09 开哥）：第一次产出直接落画布，对话框只管局部改。
      // 判据：按钮带 autoAdopt，或补丁「改前」全空（= 第一版）；服务端再判一次画布确实为空。
      blocks.forEach((block, index) => {
        if (block.type !== 'patch') return
        const list = Array.isArray(block.patches) ? block.patches : []
        const fresh = list.length > 0 && list.every((patch) => String(patch?.before ?? '').trim() === '')
        if (ov?.autoAdopt || fresh) adoptRef.current?.(stageKey, aiId, index, block)
      })
    } catch (cause) {
      if (controller.signal.aborted || cause?.code === 'stopped') {
        patchMessage(stageKey, aiId, { state: 'stopped' })
      } else {
        const reason = messageOf(cause)
        patchMessage(stageKey, aiId, { state: 'error', error: reason })
        pushToast?.(`AI 调用失败：${reason}`, 'bad')
      }
    } finally {
      if (runRef.current?.aiId === aiId) runRef.current = null
      setBusy(false)
    }
  }, [messagesByStage, topicCanvas, onAdoptTopic, onSavedCopy,
    action,
    busy,
    historyLoading,
    input,
    patchMessage,
    persistMessage,
    previewPatch,
    pushToast,
    selected,
    slug,
    stage,
    stageShort,
  ])

  /** 停止（开哥 12-10：写错了发出去了要能中断）：断掉请求、让服务端停模型，原话放回输入框。 */
  const stop = useCallback(() => {
    const run = runRef.current
    if (!run) return
    run.controller.abort()
    api.cancelChatModel(slug, run.requestId)
    setInput((previous) => (previous.trim() ? previous : run.text))
    window.setTimeout(() => textareaRef.current?.focus?.(), 0)
  }, [slug])
  sendRef.current = send

  const adopt = useCallback(
    async (stageKey, messageId, index, block) => {
      if (!block || block.applying || block.result) return
      patchBlock(stageKey, messageId, index, (current) => ({
        ...current,
        applying: true,
        applyError: '',
      }))
      try {
        const data = await api.applyChatPatches(slug, {
          stage: stageKey,
          patches: block.patches,
          selected: block.selected ?? [],
        })
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          applying: false,
          result: data,
        }))
        const affectedShots = Array.isArray(data?.affectedShots) ? data.affectedShots : []
        pushToast?.(
          `补丁已应用${data?.version ? `：新版本 ${data.version}` : ''}${
            Array.isArray(data?.downstream) && data.downstream.length > 0
              ? `；受影响下游 ${data.downstream.length} 站`
              : ''
          }${affectedShots.length > 0 ? `；需重看 ${affectedShots.length} 镜` : ''}`,
          'ok',
        )
        onApplied?.(data)
      } catch (cause) {
        const reason = messageOf(cause)
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          applying: false,
          applyError: reason,
        }))
        pushToast?.(`采用失败：${reason}`, 'bad')
      }
    },
    [onApplied, patchBlock, pushToast, slug],
  )
  adoptRef.current = adopt

  const discard = useCallback(
    (stageKey, messageId, index, flag) => {
      patchBlock(stageKey, messageId, index, (current) => ({ ...current, ignored: Boolean(flag) }))
    },
    [patchBlock],
  )

  const revise = useCallback((patch) => {
    const id = String(patch?.id ?? '')
    setInput(`按 @${id} 再改：${String(patch?.after ?? patch?.before ?? '')} 要求：`)
    textareaRef.current?.focus()
  }, [])

  const approveCard = useCallback(
    async (stageKey, messageId, index, block) => {
      if (block.approving || block.approvedVersion || block.approvedFromGate) return
      patchBlock(stageKey, messageId, index, (current) => ({
        ...current,
        approving: true,
        approveError: '',
      }))
      try {
        // 先把这张选题卡写成 brief 新版本（画布 ① 和项目标题都从它来），再人点定题
        const card = block?.value && typeof block.value === 'object' ? block.value : null
        if (card) {
          const fields = {}
          for (const key of ['title', 'audience', 'hook', 'claim', 'thesis', 'structure', 'app', 'style']) {
            const raw = card[key]
            if (typeof raw === 'string' && raw.trim() !== '') fields[key] = raw.trim()
            else if (Array.isArray(raw) && raw.length > 0) fields[key] = raw.map(String).join(' → ')
          }
          if (Object.keys(fields).length > 0) await api.saveBrief(slug, fields)
        }
        const data = await api.approveStage(slug, 'brief', '选题卡上定题（仅人点）')
        const version =
          (data?.project?.stages ?? []).find((item) => item.id === 'brief')?.version ?? ''
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          approving: false,
          approvedVersion: version,
        }))
        pushToast?.(
          `已定题${version ? `（${version}）` : ''}：进入口播稿阶段。这步只认人点，AI 不能代点。`,
          'ok',
        )
        onGateChanged?.(data?.project, data?.history)
        // 定题后不自动跳走：留在选题，卡上给「去写口播稿 →」，开哥想再改还能接着改（Hark 2026-12-09）
      } catch (cause) {
        const reason = messageOf(cause)
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          approving: false,
          approveError: reason,
        }))
        pushToast?.(`定题失败：${reason}`, 'bad')
      }
    },
    [onAdvanceStage, onGateChanged, patchBlock, pushToast, slug],
  )

  // 选题卡字段点一下 = 在输入框开头插 @字段（已有就不重复）
  const mentionField = useCallback((field) => {
    const tag = `@${TOPIC_FIELD_LABEL[field] ?? field} `
    setInput((previous) => (previous.includes(tag.trim()) ? previous : tag + previous))
    textareaRef.current?.focus()
  }, [])

  // 手改选题卡一个字段：不调 AI，生成一张新卡（只这一项不同、标「已改」），落盘后成为「当前卡」
  const editCardField = useCallback(
    (stageKey, block, field, value) => {
      const base = block?.value && typeof block.value === 'object' ? block.value : null
      if (!base) return Promise.resolve()
      const next = { ...base, [field]: value }
      const card = makeCardBlock(JSON.stringify(next))
      const label = TOPIC_FIELD_LABEL[field] ?? field
      const blocks = [{ ...card, changed: [field] }, { type: 'text', text: `你手改了${label}，其余一字未动。` }]
      const id = `manual-${Date.now()}`
      setMessagesByStage((previous) => ({
        ...previous,
        [stageKey]: [
          ...(previous[stageKey] ?? []),
          { id, role: 'ai', stage: stageKey, action: 'manual-edit', state: 'done', blocks, raw: '' },
        ],
      }))
      return persistMessage(stageKey, {
        role: 'assistant',
        text: '```vwb-card\n' + card.raw + '\n```\n你手改了' + label + '，其余一字未动。',
        kind: 'text',
        meta: { action: 'manual-edit', stage: stageKey, selected: [], blocks: serializeBlocks(blocks) },
      })
    },
    [persistMessage],
  )

  // 同意 / 采用：把建议里的字段同步到画布（选题稿）；不要：只在本地标记忽略
  const adoptTopic = useCallback((fields) => onAdoptTopic?.(fields), [onAdoptTopic])
  const dismissCard = useCallback(
    (stageKey, messageId, index) => patchBlock(stageKey, messageId, index, (current) => ({ ...current, dismissed: true })),
    [patchBlock],
  )

  const advanceAfterTopic = useCallback(() => onAdvanceStage?.('script'), [onAdvanceStage])

  const handlers = { adopt, discard, revise, approveCard, mentionField, editCardField, advanceAfterTopic, adoptTopic, dismissCard }
  const suggestions = SUGGESTIONS[stage] ?? []
  const canPatch = stage === 'script' || stage === 'storyboard' || stage === 'preview'
  // 动作条只显示本阶段那几颗；当前 action 万一不在其中（历史消息/切阶段瞬间）也回落到第一颗。
  const stageActions = actionsForStage(stage)
  const actionMeta =
    stageActions.find((item) => item.id === action) ?? stageActions[0] ?? { id: '', label: '', hint: '' }

  return (
    <section className="vwb-dock" aria-label="对话坞">
      <header className="vwb-dock-head">
        <span className="vwb-dock-head-title">
          <Icon name="spark" size={13} />
          AI 助手
        </span>
        <span className="vwb-dock-head-stage">{stageShort}</span>
        <button
          type="button"
          className="vwb-dock-head-help"
          aria-expanded={introOpen}
          onClick={() => setIntroOpen((open) => !open)}
          title="这一阶段 AI 能做什么"
        >
          {introOpen ? '收起说明' : '说明'}
        </button>
      </header>
      <div className="vwb-dock-log" role="log" aria-live="polite">
        {historyError ? (
          <div className="vwb-dock-history-error" role="alert" data-stage={stage}>
            <span className="vwb-dock-history-error-text">
              <Icon name="alert" size={12} />
              对话历史没读出来：{historyError || '接口没给原因'}
            </span>
            <button
              type="button"
              className="vwb-btn vwb-btn--xs"
              onClick={retryHistory}
              title={`重新 GET /chat/history?stage=${stage}`}
            >
              <Icon name="refresh" size={11} />
              重试
            </button>
          </div>
        ) : null}

        {historyLoading && messages.length === 0 ? (
          <p className="vwb-dock-history" aria-live="polite">
            <Icon name="clock" size={12} />
            正在读取「{stageShort}」的对话记录（GET /chat/history?stage={stage}）…
          </p>
        ) : messages.length === 0 ? (
          introCollapsed ? (
            <p className="vwb-dock-empty">
              说要求就行。想只改某几项，先在左边点选卡片，它们会挂进输入框。
              <br />
              <span className="vwb-dock-empty-rule">
                <Icon name="shield" size={11} />
                关卡只认你点，AI 不能替你过
              </span>
            </p>
          ) : (
            <div className="vwb-dock-intro">
              <p className="vwb-dock-intro-title">
                <Icon name="spark" size={13} />
                {stageShort} · 对话坞
              </p>
              <p>
                {STAGE_SKILL[stage] ?? '按当前阶段和 AI 对话'}。说要求就行；选中哪里 @ 哪里，
                AI 只改引用到的对象（以补丁形式返回，先服务端校验再给你采用）。
              </p>
              <p className="vwb-dock-intro-rule">
                <Icon name="shield" size={12} />
                关卡按钮只有人点才生效，AI 不能替你过关卡。
              </p>
            </div>
          )
        ) : (
          messages.map((message) => {
            if (message.role === 'user') {
              return (
                <article className="vwb-dock-msg" data-role="user" key={message.id}>
                  <div className="vwb-dock-bubble" data-role="user">
                    {message.tags?.length > 0 ? (
                      <div className="vwb-dock-msg-tags">
                        {message.tags.map((id) => (
                          <code key={id}>@{id}</code>
                        ))}
                      </div>
                    ) : null}
                    <p className="vwb-dock-text">{message.text}</p>
                  </div>
                </article>
              )
            }
            const streaming = message.state === 'streaming'
            return (
              <article className="vwb-dock-msg" data-role="ai" key={message.id}>
                <div className="vwb-dock-bubble" data-role="ai">
                  <header className="vwb-dock-msg-head">
                    <span className="vwb-dock-avatar" aria-hidden="true">
                      <Icon name="spark" size={11} />
                    </span>
                    <span className="vwb-dock-msg-name">
                      {message.action === 'manual-edit' ? '你 · 手改' : `AI · ${aiHeadLabel(message)}`}
                    </span>
                    {streaming ? <span className="vwb-dock-live">正在写…<ElapsedSeconds since={message.startedAt} /></span> : null}
                    {message.state === 'error' ? <span className="vwb-dock-live">失败</span> : null}
                    {message.state === 'stopped' ? <span className="vwb-dock-live">已停止</span> : null}
                  </header>
                  {streaming ? (
                    <p className="vwb-dock-text vwb-muted">AI 正在按阶段技能处理…</p>
                  ) : message.state === 'stopped' ? (
                    <p className="vwb-dock-text vwb-muted">已停止，这次没写。原话放回输入框了，改好再发。</p>
                  ) : message.state === 'error' ? (
                    <p className="vwb-dock-error">
                      <Icon name="alert" size={12} />
                      {message.error || 'AI 调用失败（接口没给原因）'}
                    </p>
                  ) : (
                    <AiBlocks message={message} stage={stage} busy={busy} handlers={handlers} canvas={topicCanvas} />
                  )}
                </div>
              </article>
            )
          })
        )}
        <div ref={logEndRef} />
      </div>

      <div className="vwb-dock-suggestions">
        <span>试一句：</span>
        {suggestions.map((suggestion) => (
          <button
            type="button"
            key={suggestion}
            disabled={busy || historyLoading}
            onClick={() => {
              setInput(suggestion)
              textareaRef.current?.focus()
            }}
            title="点一下填进输入框，可再改"
          >
            {suggestion}
          </button>
        ))}
        {mock && canPatch ? (
          <button
            type="button"
            className="vwb-dock-suggestion-bad"
            disabled={busy || historyLoading}
            onClick={() => {
              setInput(BAD_PATCH_CHIP)
              textareaRef.current?.focus()
            }}
            title="演示用：AI 会回一条 before 对不上的补丁，用来看服务端 problems 红字与采用失败"
          >
            {BAD_PATCH_CHIP}
          </button>
        ) : null}
      </div>

      <form
        className="vwb-dock-composer"
        onSubmit={(event) => {
          event.preventDefault()
          send()
        }}
      >
        <div className="vwb-dock-box" data-has-refs={selected.length > 0 ? 'true' : 'false'}>
          {selected.length > 0 ? (
            <div className="vwb-dock-refs" aria-label="引用标签">
              {selected.map((id) => (
                <span className="vwb-dock-tag" key={id}>
                  <span className="vwb-dock-tag-id">@{id}</span>
                  <button
                    type="button"
                    className="vwb-dock-tag-x"
                    onClick={() => onRemoveSelected?.(id)}
                    aria-label={`移除引用 @${id}`}
                    title="从引用里移除"
                  >
                    ×
                  </button>
                </span>
              ))}
              <button type="button" className="vwb-dock-refs-clear" onClick={() => onClearSelected?.()}>
                清空
              </button>
            </div>
          ) : null}
          {mention && mentionList.length > 0 ? (
            <ul className="vwb-mention-menu" role="listbox" aria-label="@ 节点">
              {mentionList.map((option, i) => (
                <li key={option.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={i === mention.index}
                    className="vwb-mention-item"
                    onMouseDown={(event) => {
                      event.preventDefault()
                      pickMention(option)
                    }}
                  >
                    <span className="vwb-mention-id">@{option.id}</span>
                    {option.label ? <span className="vwb-mention-label">{option.label}</span> : null}
                    {option.hint ? <span className="vwb-mention-hint">{option.hint}</span> : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <textarea
            ref={textareaRef}
            className="vwb-dock-ta"
            rows={2}
            value={input}
            onChange={(event) => {
              setInput(event.target.value)
              syncMention(event.target.value, event.target.selectionStart)
            }}
            onClick={(event) => syncMention(event.currentTarget.value, event.currentTarget.selectionStart)}
            onBlur={() => setTimeout(() => setMention(null), 150)}
            onKeyDown={(event) => {
              if (mention && mentionList.length > 0 && !event.nativeEvent?.isComposing) {
                if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
                  event.preventDefault()
                  const d = event.key === 'ArrowDown' ? 1 : -1
                  setMention((prev) => (prev ? { ...prev, index: (prev.index + d + mentionList.length) % mentionList.length } : prev))
                  return
                }
                if (event.key === 'Enter' || event.key === 'Tab') {
                  event.preventDefault()
                  pickMention(mentionList[Math.min(mention.index, mentionList.length - 1)])
                  return
                }
                if (event.key === 'Escape') {
                  event.preventDefault()
                  setMention(null)
                  return
                }
              }
              if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent?.isComposing) {
                event.preventDefault()
                send()
              }
            }}
            placeholder={
              selected.length > 0
                ? `说说 @ 的这几项要怎么改；Enter 发送，Shift+Enter 换行`
                : `在「${stageShort}」说要求；打 @ 选节点，或在画布点卡片引用；Enter 发送`
            }
            aria-label="对话坞输入"
            disabled={busy || historyLoading}
          />
          <div className="vwb-dock-foot">
            <div className="vwb-dock-actions" role="group" aria-label="选择要调的动作" data-stage={stage}>
              {stageActions.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className="vwb-dock-action"
                  aria-pressed={action === item.id}
                  title={`${item.label} · ${item.hint}`}
                  onClick={() => setAction(item.id)}
                  disabled={busy}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <ModelPicker stage={stage} stageLabel={stageShort} placement="up" disabled={busy} />
            {busy ? (
              <button type="button" className="vwb-btn vwb-dock-send-btn vwb-dock-stop-btn" onClick={stop} title="停掉这次，原话放回输入框">
                ■ 停止
              </button>
            ) : (
            <button
              type="button"
              className="vwb-btn vwb-btn--primary vwb-dock-send-btn"
              onClick={() => send()}
              disabled={busy || historyLoading || input.trim() === ''}
              title={`${actionMeta.label} · ${actionMeta.hint}（Enter 发送 · Shift+Enter 换行）`}
            >
              {historyLoading ? '读历史…' : '发送'}
            </button>
            )}
          </div>
        </div>
      </form>
    </section>
  )
}
