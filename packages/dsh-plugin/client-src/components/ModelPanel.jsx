/**
 * 模型助手面板（契约 §3.3）。
 *
 *  - 挂载时 GET /model 判断可用性；不可用时按钮全禁用 + 中文原因 + 「去设置」链接。
 *  - 4 个动作：写文案 / 审文案 / 写分镜表 / 写素材单；跑的时候显示最后 400 字流式文本
 *    （接口如果一次性返回、没有流，就只显示「正在生成」行）。
 *  - 完成后显示结果摘要 + 「已保存为 v00N」或「仅供参考（未保存）」；只产出草稿，
 *    真正落盘由编辑器里的「保存为新版本」负责。
 */
import React, { useCallback, useEffect, useId, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from './Icons.jsx'
import { copyText } from './Utils.jsx'

const STREAM_TAIL = 400

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

export default function ModelPanel({
  slug,
  pushToast,
  seedAction = '',
  seedSeq = 0,
  onApplyProposal,
}) {
  const titleId = useId()
  const [status, setStatus] = useState({ loading: true, data: null, error: '' })
  const [running, setRunning] = useState(null)
  const [elapsed, setElapsed] = useState(0)
  const [result, setResult] = useState(null)
  const [runError, setRunError] = useState('')
  const runSeq = useRef(0)
  const seedHandled = useRef(0)
  const startedAt = useRef(0)

  const loadStatus = useCallback(async () => {
    setStatus({ loading: true, data: null, error: '' })
    try {
      const data = await api.getModelStatus()
      setStatus({ loading: false, data: data.model ?? null, error: '' })
    } catch (cause) {
      setStatus({ loading: false, data: null, error: messageOf(cause) })
    }
  }, [])

  useEffect(() => {
    loadStatus()
  }, [loadStatus])

  // 运行计时：只在一次运行的 seq 变化时重置，流式文本更新不会打断计时。
  useEffect(() => {
    if (!running) {
      setElapsed(0)
      return undefined
    }
    startedAt.current = Date.now()
    setElapsed(0)
    const timer = window.setInterval(() => {
      setElapsed((Date.now() - startedAt.current) / 1000)
    }, 200)
    return () => window.clearInterval(timer)
  }, [running?.seq])

  const actions = Array.isArray(status.data?.actions) ? status.data.actions : []
  const available = Boolean(status.data?.available)

  const labelOf = useCallback(
    (actionId) => actions.find((item) => item.id === actionId)?.label ?? actionId,
    [actions],
  )

  const run = useCallback(
    async (actionId) => {
      if (!status.data?.available || running) return
      const seq = runSeq.current + 1
      runSeq.current = seq
      setRunning({ action: actionId, text: '', seq })
      setResult(null)
      setRunError('')
      try {
        const data = await api.runModel(slug, actionId, {}, {
          onStream: (text) => {
            if (runSeq.current !== seq) return
            setRunning((current) => (current && current.seq === seq ? { ...current, text } : current))
          },
        })
        if (runSeq.current !== seq) return
        setRunning(null)
        setResult(data)
        const savedVersion = data?.savedVersion || (data?.saved ? data?.version : '') || ''
        pushToast?.(
          savedVersion
            ? `${labelOf(actionId)}完成，已保存为 ${savedVersion}。`
            : `${labelOf(actionId)}完成：仅供参考，还没保存成版本。`,
          'ok',
        )
      } catch (cause) {
        if (runSeq.current !== seq) return
        setRunning(null)
        setRunError(messageOf(cause))
        if (cause && cause.code === 'model-unavailable') loadStatus()
      }
    },
    [labelOf, loadStatus, pushToast, running, slug, status.data],
  )

  // 空态里的「从模型写一版」：页面把 seq + 动作传进来，这里负责真正触发一次。
  useEffect(() => {
    if (!seedSeq || seedSeq <= seedHandled.current) return
    if (status.loading) return
    seedHandled.current = seedSeq
    if (available && !running) {
      run(seedAction || 'write-copy')
    } else if (!available) {
      pushToast?.('模型暂不可用：先去设置里检查模型配置，再回来试。', 'warn')
    }
  }, [available, pushToast, run, running, seedAction, seedSeq, status.loading])

  const onCopyResult = async () => {
    if (!result?.text) return
    const ok = await copyText(result.text)
    pushToast?.(ok ? '模型结果已复制。' : '复制失败，展开「查看完整结果」手动选中复制。', ok ? 'ok' : 'warn')
  }

  const proposalLines = result?.proposal?.lines
  const proposalRows = result?.proposal?.rows
  const proposalCount = Array.isArray(proposalLines)
    ? `${proposalLines.length} 句`
    : Array.isArray(proposalRows)
      ? `${proposalRows.length} 行`
      : ''
  const canApply = Boolean(onApplyProposal) && Boolean(proposalCount)
  const usage = result?.usage ?? {}
  const savedVersion = result?.savedVersion || (result?.saved ? result?.version : '') || ''

  return (
    <section className="vwb-panel vwb-model" aria-labelledby={titleId}>
      <header className="vwb-panel-head">
        <h3 className="vwb-panel-title" id={titleId}>
          <Icon name="spark" size={13} />
          模型助手
        </h3>
        <span
          className="vwb-model-state"
          data-available={status.loading ? 'checking' : available ? 'yes' : 'no'}
          title={status.data?.reason || ''}
        >
          {status.loading
            ? '检查中…'
            : status.error
              ? '状态未知'
              : available
                ? `${status.data.provider ?? '模型'} / ${status.data.model ?? ''}`
                : '不可用'}
        </span>
      </header>

      {status.loading ? (
        <p className="vwb-muted vwb-model-line">正在检查模型是否可用…</p>
      ) : status.error ? (
        <div className="vwb-model-off">
          <p className="vwb-model-reason" role="alert">
            <Icon name="alert" size={13} />
            读不到模型状态：{status.error}
          </p>
          <button type="button" className="vwb-btn vwb-btn--sm" onClick={loadStatus}>
            重新检查
          </button>
        </div>
      ) : !available ? (
        <div className="vwb-model-off">
          <p className="vwb-model-reason" role="status">
            <Icon name="alert" size={13} />
            {status.data?.reason || '模型暂不可用：宿主没有配置可用的模型。'}
          </p>
          <p className="vwb-model-hint">
            按钮先禁用。模型 key / 供应商由 DSH 宿主侧配置，去设置页可以检查运行环境。
            <a className="vwb-link" href="#/settings">
              去设置
            </a>
            <button type="button" className="vwb-btn vwb-btn--sm" onClick={loadStatus}>
              重新检查
            </button>
          </p>
          <div className="vwb-model-actions">
            {actions.map((item) => (
              <button
                key={item.id}
                type="button"
                className="vwb-btn vwb-btn--sm"
                disabled
                title={status.data?.reason || item.description}
                aria-label={`${item.label}（不可用）`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          <p className="vwb-model-line vwb-muted">
            只产出草稿，不自动落盘；用「填入编辑器」再自己保存新版本。
          </p>
          <div className="vwb-model-actions">
            {actions.map((item) => (
              <button
                key={item.id}
                type="button"
                className="vwb-btn vwb-btn--sm"
                onClick={() => run(item.id)}
                disabled={Boolean(running)}
                title={item.description}
                aria-label={`${item.label}：${item.description}`}
              >
                <Icon name="spark" size={12} />
                {item.label}
              </button>
            ))}
          </div>
        </>
      )}

      {runError ? (
        <div className="vwb-form-error" role="alert">
          <Icon name="alert" size={13} />
          <span>{runError}</span>
        </div>
      ) : null}

      {running ? (
        <div className="vwb-model-running" role="status" aria-live="polite">
          <p className="vwb-model-running-line">
            <span className="vwb-dot vwb-dot--pulse" aria-hidden="true" />
            正在{labelOf(running.action)}… 已用 {elapsed.toFixed(1)} s
          </p>
          {running.text ? (
            <pre className="vwb-model-stream" aria-hidden="true">
              {running.text.slice(-STREAM_TAIL)}
            </pre>
          ) : (
            <p className="vwb-muted vwb-model-line">
              模型正在生成；接口一次性返回时，这里先显示这行，结果出来后展开看全文。
            </p>
          )}
        </div>
      ) : null}

      {result ? (
        <div className="vwb-model-result" role="status" aria-live="polite">
          <div className="vwb-model-result-head">
            <strong>{labelOf(result.action)}完成</strong>
            <span className={`vwb-badge ${savedVersion ? 'vwb-badge--ok' : 'vwb-badge--dim'}`}>
              {savedVersion ? `已保存为 ${savedVersion}` : '仅供参考（未保存）'}
            </span>
          </div>
          <p className="vwb-model-result-meta">
            {result.model ? `模型 ${result.model}` : ''}
            {usage.totalTokens ? `${result.model ? ' · ' : ''}${usage.totalTokens} tokens` : ''}
            {proposalCount ? ` · 提案 ${proposalCount}` : ''}
          </p>
          {proposalCount ? (
            <p className="vwb-model-line vwb-muted">
              草稿还没写进页面：点「填入编辑器」检查后再保存成新版本。
            </p>
          ) : null}
          <details className="vwb-report">
            <summary>查看完整结果（{String(result.text ?? '').length} 字）</summary>
            <pre className="vwb-report-text">{result.text}</pre>
          </details>
          <div className="vwb-btn-row">
            {canApply ? (
              <button
                type="button"
                className="vwb-btn vwb-btn--sm vwb-btn--primary"
                onClick={() => onApplyProposal?.(result)}
              >
                填入编辑器
              </button>
            ) : null}
            <button type="button" className="vwb-btn vwb-btn--sm" onClick={onCopyResult}>
              复制结果
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
