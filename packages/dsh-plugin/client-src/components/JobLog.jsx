/**
 * 队列任务的「失败原因 + 最后日志」折叠块（W8 P0-1）。
 *
 * 真实用户点渲染失败时只看到「任务状态：failed」，不知道缺什么、也没法重试。这里统一：
 *  - 头部一行给队列自己写的 `job.error`（有的话），没有就退化成 stdout 的最后一行；
 *  - 「看日志」展开 `exitSummary.stderrTail` / `stdoutTail` 的**最后 20 行**（默认收起）；
 *  - `job.canResume` 为 true 时给「重试」按钮，请求由父级发（POST /queue {action:'resume'}）。
 *
 * 只做展示，不自己发请求：成片页的渲染队列与「当前任务」卡片复用同一块。
 */
import React, { useState } from 'react'
import Icon from './Icons.jsx'

/** 日志尾部最多展示多少行（契约：失败原因要看得到，但不把整份日志糊到界面上）。 */
export const TAIL_LINES = 20

/** 取一段日志的最后 N 行；空日志返回 []（界面据此不渲染对应段）。 */
export function tailLines(text, limit = TAIL_LINES) {
  const raw = String(text ?? '').replace(/\r\n?/g, '\n')
  if (raw.trim() === '') return []
  const lines = raw.split('\n')
  return lines.slice(Math.max(0, lines.length - limit))
}

/** 这个任务有没有可展开的失败详情（error / stderr / stdout 任一非空）。 */
export function hasJobDetail(job) {
  if (!job) return false
  return Boolean(
    String(job.error ?? '').trim() !== '' ||
      String(job.exitSummary?.stderrTail ?? '').trim() !== '' ||
      String(job.exitSummary?.stdoutTail ?? '').trim() !== '',
  )
}

/** 队列 error 里是英文标记（core 写的 'cancelled'），界面上要翻成中文。 */
const ERROR_LABEL = {
  cancelled: '任务被取消：没有跑到最后，已产出的文件保留',
  'cancelled before start': '排队中就取消了：没有开始跑',
}

/** 一句话原因：队列 reason 优先，其次 stderr 最后一行，最后 stdout 最后一行。 */
export function jobReason(job) {
  const error = String(job?.error ?? '').trim()
  const mapped = ERROR_LABEL[error]
  if (mapped) return mapped
  if (error !== '') return error
  const stderr = tailLines(job?.exitSummary?.stderrTail, 1)[0]
  if (stderr) return stderr.trim()
  const stdout = tailLines(job?.exitSummary?.stdoutTail, 1)[0]
  if (stdout) return stdout.trim()
  return ''
}

export default function JobLog({
  job,
  onRetry,
  retrying = false,
  variant = 'list',
  retryLabel = '重试',
}) {
  const [open, setOpen] = useState(false)
  const canResume = Boolean(job?.canResume) && typeof onRetry === 'function'
  const stderrTail = tailLines(job?.exitSummary?.stderrTail)
  const stdoutTail = tailLines(job?.exitSummary?.stdoutTail)
  const error = String(job?.error ?? '').trim()
  const reason = jobReason(job)
  const expandable = error !== '' || stderrTail.length > 0 || stdoutTail.length > 0

  if (!expandable && !canResume) return null

  // 取消是黄色（「已取消」），只有 failed / interrupted 才用红色，取消不跟失败混。
  const tone = job?.status === 'cancelled' ? 'warn' : 'bad'

  return (
    <div
      className={`vwb-joblog vwb-joblog--${variant}`}
      data-open={open ? 'true' : 'false'}
      data-tone={tone}
    >
      <div className="vwb-joblog-head">
        {reason !== '' ? (
          <span className="vwb-joblog-reason" title={reason}>
            <Icon name="alert" size={12} />
            <span>{reason}</span>
          </span>
        ) : (
          <span className="vwb-joblog-reason vwb-joblog-reason--dim">任务没有留下日志尾部</span>
        )}
        {expandable ? (
          <button
            type="button"
            className="vwb-btn vwb-btn--sm vwb-joblog-toggle"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-label={open ? `收起任务 ${job?.id ?? ''} 的日志` : `查看任务 ${job?.id ?? ''} 的日志`}
          >
            {open ? '收起日志' : '看日志'}
          </button>
        ) : null}
        {canResume ? (
          <button
            type="button"
            className="vwb-btn vwb-btn--sm vwb-joblog-retry"
            onClick={() => onRetry(job)}
            disabled={retrying}
            aria-label={`重试任务 ${job?.id ?? ''}（重新入队）`}
            title="重新入队：失败 / 被中断 / 已取消的任务都可以再跑一次"
          >
            {retrying ? <Icon name="refresh" size={12} className="vwb-spin" /> : null}
            {retrying ? '重试中…' : retryLabel}
          </button>
        ) : null}
      </div>

      {open ? (
        <div className="vwb-joblog-body">
          {error !== '' ? (
            <section className="vwb-joblog-section">
              <span className="vwb-joblog-label">队列原因</span>
              <pre className="vwb-joblog-pre">{error}</pre>
            </section>
          ) : null}
          {stderrTail.length > 0 ? (
            <section className="vwb-joblog-section">
              <span className="vwb-joblog-label">stderr 最后 {stderrTail.length} 行</span>
              <pre className="vwb-joblog-pre">{stderrTail.join('\n')}</pre>
            </section>
          ) : null}
          {stdoutTail.length > 0 ? (
            <section className="vwb-joblog-section">
              <span className="vwb-joblog-label">stdout 最后 {stdoutTail.length} 行</span>
              <pre className="vwb-joblog-pre">{stdoutTail.join('\n')}</pre>
            </section>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
