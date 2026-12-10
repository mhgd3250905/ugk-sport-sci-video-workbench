/**
 * 一期 · 对话页（2026-12-08 晚定稿的主界面）。
 *
 *  - 顶部：4 个确认点（ConfirmGates，紧凑版），未过的直接能通过 / 退回；
 *  - 中间：一个聊天面板。用户说题目/要求，前端调 `POST /projects/<slug>/model`，草稿作为 AI 消息进对话流；
 *  - 草稿旁：「采用并保存」走现有保存接口（write-copy → /copy，storyboard → /storyboard），
 *    「让 AI 按我的意见改」把意见塞进 `input.note` 再调 review-copy（Host 当前只收 action，见 docs/gaps.md）；
 *  - 数据只来自 getProject / runModel / saveCopy / saveStoryboard / approve / reject，不造新后端。
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from '../components/Icons.jsx'
import ConfirmGates from '../components/ConfirmGates.jsx'
import { ErrorPanel } from '../components/EmptyState.jsx'
import { PageLoading } from '../components/Skeleton.jsx'
import { copyText } from '../components/Utils.jsx'

const ACTIONS = [
  { id: 'write-copy', label: '写口播', hint: '按题目 / 要求写一版口播草稿（不自动保存）' },
  { id: 'review-copy', label: '审文案', hint: '逐句挑问题，不重写整篇' },
  { id: 'storyboard', label: '写分镜', hint: '把定稿口播拆成分镜素材表' },
  { id: 'asset-spec', label: '写素材单', hint: '把需新做的素材写成派单' },
]

const ACTION_LABEL = ACTIONS.reduce((acc, item) => {
  acc[item.id] = item.label
  return acc
}, {})

const SUGGESTIONS = [
  '手腕一撑地就响，讲讲怎么练稳支撑，面向练 1–2 年的 bboy',
  '俯卧撑顶端总塌，有没有办法多推一下',
  '久坐一天腰背发紧，讲讲臀和髋怎么重新动起来',
]

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function linesOf(message) {
  const lines = message?.proposal?.lines
  return Array.isArray(lines) ? lines : []
}

function rowsOf(message) {
  const rows = message?.proposal?.rows
  return Array.isArray(rows) ? rows : []
}

function canAdopt(message) {
  if (!message || message.state !== 'done') return false
  if (message.action === 'write-copy') return linesOf(message).length > 0
  if (message.action === 'storyboard') return rowsOf(message).length > 0
  return false
}

function proposalSummary(message) {
  if (message.action === 'write-copy') {
    const lines = linesOf(message)
    if (lines.length === 0) return ''
    const metrics = message.proposal?.metrics ?? {}
    const chars = Number(metrics.chars)
    const seconds = Number(metrics.estimatedSeconds)
    return `可保存 ${lines.length} 句${Number.isFinite(chars) ? ` · ${chars} 字` : ''}${
      Number.isFinite(seconds) ? ` · 估 ${seconds.toFixed(1)} s` : ''
    }`
  }
  if (message.action === 'storyboard') {
    const rows = rowsOf(message)
    return rows.length > 0 ? `解析出 ${rows.length} 行分镜` : ''
  }
  return ''
}

function ChatMessage({ message, busy, onCopy, onAdopt, onRevise }) {
  const isUser = message.role === 'user'
  const streaming = message.state === 'streaming'
  const isNote = message.kind === 'note'
  const actionLabel = ACTION_LABEL[message.action] ?? ''
  return (
    <article
      className="vwb-chat-msg"
      data-role={isUser ? 'user' : 'ai'}
      data-state={message.state ?? 'done'}
      aria-label={isUser ? '我' : 'AI'}
    >
      {!isUser ? (
        <header className="vwb-chat-msg-head">
          <span className="vwb-chat-avatar" aria-hidden="true">
            <Icon name="spark" size={13} />
          </span>
          <span className="vwb-chat-msg-name">
            {isNote ? '写稿助手' : `${actionLabel || 'AI'}草稿`}
          </span>
          {streaming ? <span className="vwb-chat-live">正在写…</span> : null}
          {message.revised ? <span className="vwb-chat-tag">按你的意见复审</span> : null}
          {message.savedVersion ? (
            <span className="vwb-chip vwb-chip--brand">已保存 {message.savedVersion}</span>
          ) : null}
        </header>
      ) : null}

      <div className="vwb-chat-bubble">
        {message.text ? (
          <p className="vwb-chat-text">{message.text}</p>
        ) : streaming ? (
          <p className="vwb-chat-text vwb-muted">AI 正在写第一句…</p>
        ) : (
          <p className="vwb-chat-text vwb-muted">（空回复）</p>
        )}

        {message.state === 'error' ? (
          <p className="vwb-chat-error">
            <Icon name="alert" size={13} />
            {message.text}
          </p>
        ) : null}

        {!isUser && message.state === 'done' && proposalSummary(message) ? (
          <p className="vwb-chat-proposal">{proposalSummary(message)}</p>
        ) : null}

        {message.proposalNote ? <p className="vwb-chat-note">{message.proposalNote}</p> : null}

        {!isUser && !isNote && message.state === 'done' ? (
          <div className="vwb-chat-msg-actions">
            <button
              type="button"
              className="vwb-btn vwb-btn--sm"
              onClick={() => onCopy(message)}
              aria-label="复制这条 AI 回复"
            >
              <Icon name="copy" size={12} />
              复制
            </button>
            {canAdopt(message) ? (
              <button
                type="button"
                className="vwb-btn vwb-btn--primary vwb-btn--sm"
                onClick={() => onAdopt(message)}
                disabled={busy}
              >
                <Icon name="check" size={12} />
                {message.savedVersion ? '已保存' : '采用并保存'}
              </button>
            ) : null}
            <button
              type="button"
              className="vwb-btn vwb-btn--sm"
              onClick={() => onRevise(message)}
              disabled={busy}
              title="把你的意见塞进下一轮请求（Host 当前只收 action，意见先随 input.note 提交）"
            >
              让 AI 按我的意见改
            </button>
          </div>
        ) : null}
      </div>
    </article>
  )
}

export default function ChatPage({ slug, pushToast, onProjectUpdated }) {
  const uid = useId()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')

  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [action, setAction] = useState('write-copy')
  const [busy, setBusy] = useState(false)
  const [reviseFor, setReviseFor] = useState('')
  const [reviseText, setReviseText] = useState('')

  const messageSeq = useRef(0)
  const greetedFor = useRef('')
  const logEndRef = useRef(null)

  const nextMessageId = () => {
    messageSeq.current += 1
    return `m-${messageSeq.current}`
  }

  const load = useCallback(
    async (options = {}) => {
      if (!slug) return
      const silent = Boolean(options.silent)
      if (silent) setRefreshing(true)
      else setLoading(true)
      setError('')
      try {
        const data = await api.getProject(slug)
        setDetail({ project: data.project, history: data.history ?? [] })
      } catch (cause) {
        const message = messageOf(cause)
        if (silent) pushToast?.(`刷新失败：${message}`, 'bad')
        else setError(message)
      } finally {
        if (silent) setRefreshing(false)
        else setLoading(false)
      }
    },
    [pushToast, slug],
  )

  useEffect(() => {
    load()
  }, [load])

  // 第一次读到项目时给一句欢迎；不发请求、不写假消息。
  useEffect(() => {
    const project = detail?.project
    if (!project || greetedFor.current === project.slug) return
    greetedFor.current = project.slug
    const title = project.episode ? `${project.episode}《${project.title}》` : `《${project.title}》`
    setMessages((list) =>
      list.length > 0
        ? list
        : [
            {
              id: nextMessageId(),
              role: 'ai',
              kind: 'note',
              state: 'done',
              text:
                `我是${title}的写稿助手。直接说题目或要求，我调模型写口播草稿；` +
                '写分镜 / 素材单 / 审文案就切下面的动作。草稿不会自动保存，你点「采用并保存」才算数。',
            },
          ],
    )
  }, [detail])

  useEffect(() => {
    const node = logEndRef.current
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest' })
    }
  }, [messages.length, busy])

  const patchMessage = useCallback((id, patch) => {
    setMessages((list) =>
      list.map((message) => (message.id === id ? { ...message, ...patch } : message)),
    )
  }, [])

  const runModelOnce = useCallback(
    async (messageOpts) => {
      const { prompt, actionId, revised, revisedFrom } = messageOpts
      const actionName = ACTION_LABEL[actionId] ?? actionId
      const userMessage = {
        id: nextMessageId(),
        role: 'user',
        state: 'done',
        text: prompt,
        action: actionId,
      }
      const aiId = nextMessageId()
      setMessages((list) => [
        ...list,
        userMessage,
        {
          id: aiId,
          role: 'ai',
          action: actionId,
          state: 'streaming',
          text: '',
          proposal: null,
          usage: null,
          revised,
        },
      ])
      setBusy(true)
      try {
        const result = await api.runModel(
          slug,
          actionId,
          revised ? { note: prompt, draft: revisedFrom } : {},
          {
            onStream: (partial) => {
              patchMessage(aiId, { text: partial })
            },
          },
        )
        patchMessage(aiId, {
          text: result?.text ?? '',
          state: 'done',
          proposal: result?.proposal ?? null,
          usage: result?.usage ?? null,
          proposalNote: revised
            ? '意见已随 input.note 提交；Host 当前只收 action，意见字段要等后端支持才会进模型提示（docs/gaps.md）。'
            : '',
        })
        return result
      } catch (cause) {
        const message = messageOf(cause)
        patchMessage(aiId, {
          state: 'error',
          text: `${actionName}没成功：${message}`,
        })
        pushToast?.(`${actionName}失败：${message}`, 'bad')
        return null
      } finally {
        setBusy(false)
      }
    },
    [patchMessage, pushToast, slug],
  )

  const send = useCallback(async () => {
    const text = input.trim()
    if (text === '' || busy || !slug) return
    setInput('')
    await runModelOnce({ prompt: text, actionId: action, revised: false })
  }, [action, busy, input, runModelOnce, slug])

  const submitRevise = useCallback(
    async (message) => {
      const opinion = reviseText.trim()
      if (opinion === '' || busy) return
      setReviseFor('')
      setReviseText('')
      await runModelOnce({
        prompt: opinion,
        actionId: 'review-copy',
        revised: true,
        revisedFrom: message.text,
      })
    },
    [busy, reviseText, runModelOnce],
  )

  const onCopy = useCallback(
    async (message) => {
      const ok = await copyText(message.text)
      pushToast?.(ok ? '已复制到剪贴板。' : '复制失败，请手动选中文字复制。', ok ? 'ok' : 'warn')
    },
    [pushToast],
  )

  const onAdopt = useCallback(
    async (message) => {
      if (!slug || busy) return
      try {
        if (message.action === 'write-copy') {
          const data = await api.saveCopy(slug, linesOf(message), '对话页采用 AI 草稿')
          const version = data?.copy?.version ?? '新版本'
          patchMessage(message.id, { savedVersion: version })
          pushToast?.(`草稿已保存为文案 ${version}；口播定稿确认点在顶部。`, 'ok')
        } else if (message.action === 'storyboard') {
          const data = await api.saveStoryboard(slug, rowsOf(message), '对话页采用 AI 分镜')
          const version = data?.storyboard?.version ?? '新版本'
          patchMessage(message.id, { savedVersion: version })
          pushToast?.(`分镜表已保存为 ${version}。`, 'ok')
        } else {
          pushToast?.('这个动作的产物暂时没有保存接口，去「高级」里的旧页处理。', 'info')
          return
        }
        await load({ silent: true })
      } catch (cause) {
        pushToast?.(`保存失败：${messageOf(cause)}`, 'bad')
      }
    },
    [busy, load, patchMessage, pushToast, slug],
  )

  const onGatesUpdated = useCallback(
    (result) => {
      if (!result?.project) return
      setDetail({ project: result.project, history: result.history ?? [] })
      onProjectUpdated?.(result.project)
    },
    [onProjectUpdated],
  )

  const project = detail?.project ?? null
  const stages = project?.stages ?? []
  const history = detail?.history ?? []
  const selectedAction = ACTIONS.find((item) => item.id === action) ?? ACTIONS[0]

  if (loading) {
    return (
      <div className="vwb-page">
        <PageLoading label={`正在读取 ${slug} 的对话…`} />
      </div>
    )
  }

  if (error && !project) {
    return (
      <div className="vwb-page">
        <ErrorPanel
          title="对话没加载出来"
          message={error}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      </div>
    )
  }

  return (
    <div className="vwb-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">对话</h2>
          <p className="vwb-page-sub">
            {project?.episode ? `${project.episode} · ` : ''}
            {project?.title ?? slug}：说题目/要求 → AI 出草稿 → 你决定「采用并保存」。14 个阶段收在「高级」里。
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={refreshing || busy}
            aria-label="刷新对话页状态"
          >
            <Icon name="refresh" size={13} className={refreshing ? 'vwb-spin' : ''} />
            {refreshing ? '刷新中…' : '刷新'}
          </button>
        </div>
      </div>

      <ConfirmGates
        slug={slug}
        stages={stages}
        history={history}
        pushToast={pushToast}
        onUpdated={onGatesUpdated}
      />

      <section className="vwb-chat" aria-label="AI 对话">
        <div className="vwb-chat-head">
          <h3 className="vwb-chat-title">
            <Icon name="spark" size={14} />
            和 AI 一起出片
          </h3>
          <span className="vwb-chat-head-hint">
            当前动作：{selectedAction.label} · {selectedAction.hint}
          </span>
        </div>

        <div className="vwb-chat-log" role="log" aria-live="polite">
          {messages.map((message) => (
            <React.Fragment key={message.id}>
              <ChatMessage
                message={message}
                busy={busy}
                onCopy={onCopy}
                onAdopt={onAdopt}
                onRevise={(target) => {
                  setReviseFor(target.id)
                  setReviseText('')
                }}
              />
              {reviseFor === message.id ? (
                <form
                  className="vwb-chat-revise"
                  onSubmit={(event) => {
                    event.preventDefault()
                    submitRevise(message)
                  }}
                >
                  <label className="vwb-field-label" htmlFor={`${uid}-revise`}>
                    让 AI 按你的意见改
                  </label>
                  <textarea
                    id={`${uid}-revise`}
                    className="vwb-textarea"
                    rows={3}
                    value={reviseText}
                    onChange={(event) => setReviseText(event.target.value)}
                    placeholder="例如：第二句太书面，改成口语；钩子直接说「手腕一响」"
                    aria-label="修改意见"
                  />
                  <div className="vwb-chat-revise-actions">
                    <button
                      type="button"
                      className="vwb-btn vwb-btn--sm"
                      onClick={() => {
                        setReviseFor('')
                        setReviseText('')
                      }}
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="vwb-btn vwb-btn--primary vwb-btn--sm"
                      disabled={busy || reviseText.trim() === ''}
                    >
                      {busy ? '提交中…' : '提交意见'}
                    </button>
                  </div>
                </form>
              ) : null}
            </React.Fragment>
          ))}
          <div ref={logEndRef} />
        </div>

        <div className="vwb-chat-suggestions">
          <span>试一句：</span>
          {SUGGESTIONS.map((text) => (
            <button
              type="button"
              key={text}
              onClick={() => setInput(text)}
              disabled={busy}
              title="点一下填进输入框，可再改"
            >
              {text}
            </button>
          ))}
        </div>

        <div className="vwb-chat-composer">
          <div className="vwb-chat-actions" role="group" aria-label="选择要调的动作">
            {ACTIONS.map((item) => (
              <button
                type="button"
                key={item.id}
                className="vwb-chat-action"
                aria-pressed={action === item.id}
                title={item.hint}
                onClick={() => setAction(item.id)}
                disabled={busy}
              >
                {item.label}
              </button>
            ))}
          </div>
          <div className="vwb-chat-input-row">
            <textarea
              className="vwb-textarea vwb-chat-ta"
              rows={3}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (
                  event.key === 'Enter' &&
                  !event.shiftKey &&
                  !event.nativeEvent?.isComposing
                ) {
                  event.preventDefault()
                  send()
                }
              }}
              placeholder={`说题目或要求，按「${selectedAction.label}」出草稿；Enter 发送，Shift+Enter 换行`}
              aria-label="对话输入"
              disabled={busy}
            />
            <div className="vwb-chat-send">
              <button
                type="button"
                className="vwb-btn vwb-btn--primary"
                onClick={send}
                disabled={busy || input.trim() === ''}
              >
                {busy ? 'AI 在写…' : '发送'}
              </button>
              <span className="vwb-chat-send-hint">Enter 发送 · Shift+Enter 换行</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
