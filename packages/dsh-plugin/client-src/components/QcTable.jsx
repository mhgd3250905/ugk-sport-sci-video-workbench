/**
 * 成片质检表（契约 §10.1，GET /final 里的 qc 字段）
 *
 *  - 逐项一行：检查项（分组 + id）/ 期望 / 实际 / 结果（✅ ⚠️ ❌）。
 *  - 判定优先看服务端给的 errors / warnings id 名单，其次看 check.ok + level；
 *    不通过按 level 上色：error 红、warn 黄（提醒不挡交付，所以结论仍可能是「通过」）。
 *  - 「打开报告」用 window.open(qc.url)：真实 Host 返回的是 md 报告的字节流地址；
 *    url 为空时按钮禁用并说明原因，不假装能打开。
 */
import React from 'react'

const GROUP_LABEL = {
  video: '画面',
  audio: '声音',
  file: '文件',
  timeline: '时间线',
}

const TONE_MARK = { ok: '✅', warn: '⚠️', bad: '❌' }
const TONE_LABEL = { ok: '通过', warn: '提醒', bad: '不合格' }

/** 一项的判定：errors / warnings 名单优先，其次看 check 自己的 ok + level。 */
function toneOf(qc, check) {
  const id = String(check?.id ?? '')
  const errors = Array.isArray(qc?.errors) ? qc.errors : []
  const warnings = Array.isArray(qc?.warnings) ? qc.warnings : []
  if (errors.includes(id)) return 'bad'
  if (warnings.includes(id)) return 'warn'
  if (check?.ok === false) return check.level === 'warn' ? 'warn' : 'bad'
  return 'ok'
}

/** 打开 md 报告（新标签页；不往 document.body 塞任何东西）。 */
function openReport(url) {
  const target = String(url ?? '')
  if (target === '') return
  window.open(target, '_blank', 'noopener,noreferrer')
}

export default function QcTable({ qc }) {
  const exists = qc?.exists === true
  const checks = Array.isArray(qc?.checks) ? qc.checks : []
  const errors = Array.isArray(qc?.errors) ? qc.errors : []
  const warnings = Array.isArray(qc?.warnings) ? qc.warnings : []
  const passed = Number.isFinite(Number(qc?.passed))
    ? Number(qc.passed)
    : checks.filter((check) => check?.ok !== false).length
  const total = Number.isFinite(Number(qc?.total))
    ? Number(qc.total)
    : checks.length
  const verdictTone = !exists ? 'todo' : qc.ok === true ? 'ok' : 'bad'
  const reportUrl = String(qc?.url ?? '')

  return (
    <section className="vwb-panel vwb-qc" aria-label="成片质检">
      <div className="vwb-panel-head">
        <h3 className="vwb-panel-title">
          成片质检
          <span className="vwb-panel-count">
            {exists ? `${passed}/${total} 项通过` : '还没有报告'}
          </span>
        </h3>
        <div className="vwb-qc-head-right">
          {exists ? (
            <span className="vwb-qc-verdict" data-tone={verdictTone}>
              {qc.ok === true ? '通过' : '不合格'}
            </span>
          ) : null}
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => openReport(reportUrl)}
            disabled={!exists || reportUrl === ''}
            aria-label="在新标签页打开质检报告"
            title={
              reportUrl === ''
                ? '这次没有可打开的报告文件（演示数据里没有真实的 md 报告）'
                : '在新标签页打开 md 报告'
            }
          >
            打开报告
          </button>
        </div>
      </div>

      {!exists ? (
        <p className="vwb-qc-empty">
          还没有质检报告：成片渲完后点「跑质检」，会跑 21 项检查（规格 / 响度 / 时长 / 抽帧 / 时间线），
          并写一份 md 报告。
        </p>
      ) : (
        <>
          <div className="vwb-qc-summary">
            <span>
              通过{' '}
              <strong data-tone={verdictTone}>
                {passed}/{total}
              </strong>
            </span>
            {qc.createdAt ? <span>报告时间 {qc.createdAt}</span> : null}
            {errors.length > 0 ? (
              <span className="vwb-qc-bad">不合格 {errors.length} 项</span>
            ) : null}
            {warnings.length > 0 ? (
              <span className="vwb-qc-warn">提醒 {warnings.length} 项</span>
            ) : null}
          </div>

          {errors.length > 0 || warnings.length > 0 ? (
            <ul className="vwb-qc-issues" aria-label="不通过的检查项">
              {checks
                .filter((check) => toneOf(qc, check) !== 'ok')
                .map((check) => {
                  const tone = toneOf(qc, check)
                  const id = String(check?.id ?? check?.label ?? '')
                  return (
                    <li key={id} data-tone={tone}>
                      <span className="vwb-qc-mark" data-tone={tone} aria-hidden="true">
                        {TONE_MARK[tone]}
                      </span>
                      <span className="vwb-qc-issue-label">{check?.label || id}</span>
                      <span className="vwb-qc-issue-detail">
                        期望 {check?.expected ?? '—'} · 实际 {check?.actual ?? '—'}
                      </span>
                    </li>
                  )
                })}
            </ul>
          ) : null}

          <div className="vwb-qc-scroll">
            <table className="vwb-qc-table">
              <thead>
                <tr>
                  <th scope="col">检查项</th>
                  <th scope="col">期望</th>
                  <th scope="col">实际</th>
                  <th scope="col">结果</th>
                </tr>
              </thead>
              <tbody>
                {checks.map((check) => {
                  const tone = toneOf(qc, check)
                  const id = String(check?.id ?? check?.label ?? '')
                  return (
                    <tr className="vwb-qc-row" data-tone={tone} key={id}>
                      <td className="vwb-qc-item">
                        <span className="vwb-qc-label">{check?.label || id}</span>
                        <span className="vwb-qc-meta">
                          <span className="vwb-chip">
                            {GROUP_LABEL[check?.group] ?? check?.group ?? '其他'}
                          </span>
                          <span className="vwb-mono">{id}</span>
                        </span>
                      </td>
                      <td className="vwb-qc-expected">{check?.expected ?? '—'}</td>
                      <td className="vwb-qc-actual">{check?.actual ?? '—'}</td>
                      <td className="vwb-qc-result">
                        <span
                          className="vwb-qc-mark"
                          data-tone={tone}
                          role="img"
                          aria-label={TONE_LABEL[tone]}
                          title={TONE_LABEL[tone]}
                        >
                          {TONE_MARK[tone]}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          <p className="vwb-qc-legend">
            <span data-tone="ok">✅ 通过</span>
            <span data-tone="warn">⚠️ 提醒（不挡交付）</span>
            <span data-tone="bad">❌ 不合格（必须修）</span>
          </p>
        </>
      )}
    </section>
  )
}
