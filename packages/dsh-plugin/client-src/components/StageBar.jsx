/**
 * UI v2 · 阶段条（P1 / P1.1）。
 *
 * 6 格：选题 → 口播稿 → 分镜 → 分镜预览 → 出片 → 成片确认；下面一行是 5 个关卡
 * （定题 / 口播定稿 / 分镜定稿 / 预览通过 / 成片通过，数据只认 GET /chat 的 chat.gates）。
 *
 * 两条硬规则（docs/UI-V2.md §1 / §6）：
 *  1. 阶段状态只从服务端数据映射，不在界面上编。
 *  2. **只有人点按钮能通过关卡**：通过按钮直接调 POST /projects/<slug>/approve；
 *     AI 回复里的「通过 / 退回 / 切阶段」一律不生效。界面上写清楚这一点。
 *  3. ④「预览通过」是独立关卡：`GET /chat/progress` 的 allPassed !== true 时按钮禁用，
 *     提示「逐镜全部通过后才可点」；全过后点了才进 ⑤出片（出片接口服务端还会再拦一次）。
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
  waiting: { label: '等逐镜通过', tone: 'warn' },
}

function statusMeta(status) {
  return STAGE_STATUS[status] ?? STAGE_STATUS.open
}

function gateMeta(state) {
  return GATE_STATE[state] ?? GATE_STATE.todo
}

/** ④预览关卡的进度摘要：「9/12 逐镜通过」。 */
function previewProgressText(progress) {
  if (!progress) return '进度读取失败'
  const total = Number(progress.total) || 0
  const passed = Number(progress.passed) || 0
  if (total === 0) return '还没有分镜'
  return `${passed}/${total} 逐镜通过`
}

/**
 * V3 层级：阶段条只做「在哪一步」——6 个步骤 + 每步状态；关卡按钮不再横排 5 个，
 * 改由 <GateAction> 放进当前阶段标题栏右侧，作为这一页唯一的主按钮。
 */
export default function StageBar({ stages = [], current = '', onSelect, gates = [] }) {
  const gateByStage = { topic: 'topic', script: 'script', storyboard: 'storyboard', preview: 'preview', final: 'film' }
  return (
    <nav className="vwb-stagebar" aria-label="阶段">
      <ol className="vwb-stagebar-track">
        {stages.map((stage, index) => {
          const active = stage.key === current
          const meta = statusMeta(stage.status)
          const gate = gates.find((entry) => entry.key === gateByStage[stage.key])
          const gateDone = gate?.state === 'done'
          const gateWaiting = gate?.state === 'needs_review'
          return (
            <li key={stage.key} className="vwb-stagebar-item" data-current={active ? 'true' : 'false'}>
              <button
                type="button"
                className="vwb-stagebar-step"
                data-current={active ? 'true' : 'false'}
                data-status={stage.status ?? 'open'}
                aria-current={active ? 'step' : undefined}
                onClick={() => onSelect?.(stage.key)}
                title={`${stage.label}：${meta.label}${stage.version ? ` · ${stage.version}` : ''}${
                  gate ? ` · 关卡「${gate.label}」${gateMeta(gate.state).label}` : ''
                }`}
              >
                <span className="vwb-stagebar-no" aria-hidden="true">
                  {gateDone ? <Icon name="check" size={11} /> : index + 1}
                </span>
                <span className="vwb-stagebar-name">
                  <strong>{stage.label}</strong>
                  <span className="vwb-stagebar-status" data-tone={gateWaiting ? 'warn' : meta.tone}>
                    {gateWaiting ? '等你点' : meta.label}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

/**
 * 当前阶段的关卡主按钮（只有人点才生效）。④「预览通过」逐镜未全过时禁用。
 * produce 没有关卡；final 的「成片通过」在成片确认页里（依赖 QC），这里只显示状态。
 */
export function GateAction({ gate, busy = false, progressError = '', onApprove, onPassPreview, showButton = true }) {
  if (!gate) return null
  const meta = gateMeta(gate.state)
  const isPreview = gate.preview === true || gate.key === 'preview'
  const done = gate.state === 'done'
  const allPassed = Boolean(gate.progress?.allPassed)
  const canClick = isPreview ? allPassed && !done : gate.state === 'needs_review'
  const reason = isPreview
    ? progressError
      ? `预览进度读取失败（${progressError}）`
      : allPassed
        ? '逐镜全过，点了才算过'
        : `${previewProgressText(gate.progress)}，全部通过后才可点`
    : meta.label
  return (
    <div className="vwb-sgate" data-gate={gate.key} data-tone={meta.tone} data-passed={gate.passed ? 'true' : 'false'}>
      {done ? (
        <span className="vwb-sgate-done">
          <Icon name="check" size={13} />
          {gate.label} · 已通过
          {gate.version ? <span className="vwb-mono"> {gate.version}</span> : null}
        </span>
      ) : (
        <>
          <span className="vwb-sgate-reason">{reason}</span>
          {showButton ? (
            <button
              type="button"
              className="vwb-btn vwb-btn--primary vwb-sgate-btn"
              disabled={!canClick || busy}
              aria-disabled={!canClick || busy}
              onClick={() => (isPreview ? onPassPreview?.(gate) : onApprove?.(gate))}
              aria-label={`通过关卡「${gate.label}」`}
              title={`关卡「${gate.label}」：只有你点这个按钮才生效，AI 不能替你点`}
            >
              <Icon name="shield" size={13} />
              {busy ? '提交中…' : gate.label}
            </button>
          ) : null}
        </>
      )}
    </div>
  )
}
