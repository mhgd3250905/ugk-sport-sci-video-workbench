/**
 * UI v2 · 阶段条（P1）。
 *
 * 6 格：选题 → 口播稿 → 分镜 → 分镜预览 → 出片 → 成片确认；下面一行是 4 个开哥确认点
 * （选题 / 口播定稿 / 新素材样帧 / 成片）。
 *
 * 两条硬规则（docs/UI-V2.md §1 / §6）：
 *  1. 阶段状态只从服务端数据映射，不在界面上编。
 *  2. **只有人点按钮能通过关卡**：通过按钮直接调 POST /projects/<slug>/approve；
 *     AI 回复里的「通过 / 退回 / 切阶段」一律不生效。界面上写清楚这一点。
 *
 * 纯展示组件：数据由 StagePage 组装，动作（切阶段 / 通过）由上层执行。
 */
import React from 'react'
import Icon from './Icons.jsx'

/** 站状态 → 中文 / 色调（同 host service 的 stageStates 状态值）。 */
const STAGE_STATUS = {
  open: { label: '待定', tone: 'todo' },
  active: { label: '进行中', tone: 'run' },
  awaiting_confirm: { label: '待开哥确认', tone: 'warn' },
  passed: { label: '已定', tone: 'ok' },
  rejected: { label: '出错', tone: 'bad' },
  expired: { label: '需重看', tone: 'warn' },
}

/** 14 阶段模型 state → 关卡状态文字。 */
const GATE_STATE = {
  done: { label: '已通过', tone: 'ok' },
  needs_review: { label: '待开哥确认', tone: 'warn' },
  running: { label: '进行中', tone: 'run' },
  failed: { label: '阶段失败', tone: 'bad' },
  todo: { label: '未到确认点', tone: 'todo' },
}

function statusMeta(status) {
  return STAGE_STATUS[status] ?? STAGE_STATUS.open
}

function gateMeta(state) {
  return GATE_STATE[state] ?? GATE_STATE.todo
}

export default function StageBar({
  stages = [],
  current = '',
  onSelect,
  gates = [],
  gateBusy = '',
  onApproveGate,
  onOpenConfirmPage,
}) {
  return (
    <section className="vwb-stagebar" aria-label="阶段与关卡">
      <ol className="vwb-stagebar-track">
        {stages.map((stage, index) => {
          const active = stage.key === current
          const meta = statusMeta(stage.status)
          return (
            <li key={stage.key} className="vwb-stagebar-item">
              <button
                type="button"
                className="vwb-stagebar-step"
                data-current={active ? 'true' : 'false'}
                data-status={stage.status ?? 'open'}
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelect?.(stage.key)}
                title={`${stage.label}：${meta.label}${
                  stage.version ? ` · ${stage.version}` : ''
                }${stage.hint ? ` · ${stage.hint}` : ''}`}
              >
                <span className="vwb-stagebar-no" aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="vwb-stagebar-name">
                  <strong>{stage.label}</strong>
                  <span className="vwb-stagebar-status" data-tone={meta.tone}>
                    {meta.label}
                    {stage.version ? <span className="vwb-mono"> · {stage.version}</span> : null}
                  </span>
                </span>
              </button>
              {index < stages.length - 1 ? (
                <span
                  className="vwb-stagebar-link"
                  data-done={stage.status === 'passed' ? 'true' : 'false'}
                  aria-hidden="true"
                >
                  →
                </span>
              ) : null}
            </li>
          )
        })}
      </ol>

      <div className="vwb-stagebar-gates" role="group" aria-label="4 个确认点（只能人点）">
        <span className="vwb-stagebar-gate-note" title="docs/UI-V2.md §1：AI 永远不能替开哥点关卡按钮">
          <Icon name="shield" size={12} />
          关卡只认人点 · <strong>AI 不能过关卡</strong>
        </span>
        {gates.map((gate) => {
          const meta = gateMeta(gate.state)
          const canApprove = gate.state === 'needs_review'
          const busy = gateBusy === gate.id
          return (
            <span className="vwb-stagebar-gate" data-tone={meta.tone} key={gate.id}>
              <span className="vwb-stagebar-gate-dot" aria-hidden="true" />
              <span className="vwb-stagebar-gate-name">{gate.label}</span>
              <span className="vwb-stagebar-gate-state">{meta.label}</span>
              {canApprove ? (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--primary vwb-btn--xs"
                  disabled={busy}
                  onClick={() => onApproveGate?.(gate)}
                  aria-label={`通过确认点「${gate.label}」`}
                  title={`通过「${gate.label}」：只有你点这个按钮才会调 approve`}
                >
                  {busy ? '提交中…' : '人点通过'}
                </button>
              ) : (
                <span className="vwb-stagebar-gate-hint">
                  {gate.state === 'done'
                    ? gate.version || '✓'
                    : gate.state === 'todo'
                      ? '先产出内容'
                      : gate.state === 'failed'
                        ? '先修失败'
                        : '等状态变化'}
                </span>
              )}
            </span>
          )
        })}
        {onOpenConfirmPage ? (
          <button
            type="button"
            className="vwb-stagebar-more"
            onClick={onOpenConfirmPage}
            title="打开旧「确认点」页（可写退回原因）"
          >
            确认点旧页
          </button>
        ) : null}
      </div>
    </section>
  )
}
