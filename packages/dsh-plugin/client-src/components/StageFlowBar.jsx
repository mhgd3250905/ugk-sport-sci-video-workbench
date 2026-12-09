/**
 * 机器阶段流程条（W8 P0-2）：04 素材单之后的 05 工程搭建 → 08 画面合成 → 09 关键帧自查。
 *
 * 真实用户在界面上找不到这些阶段的执行入口，渲染因此永远被闸门挡住。这里把三步摆成一条
 * 有顺序的流程：走完的步显示 ✓，没走完的给「执行」按钮，走完的给「重跑」。
 *
 * 只负责展示与派发点击；请求、错误、结果都留在页面里（成片页持有 TEMPLATE src 与状态）。
 */
import React from 'react'
import Icon from './Icons.jsx'

/**
 * 当前项目 → 流水线页的 hash（`#/p/<slug>/pipeline`）。
 * StageFlowBar 不接 slug prop（成片页持有项目状态，这里只加一个入口链接，不动页面），
 * 所以直接从当前 hash 里取；不在项目路由里就返回 ''（不渲染链接）。
 */
function pipelineHash() {
  if (typeof window === 'undefined') return ''
  const match = /^#\/p\/([^/]+)/.exec(String(window.location.hash || ''))
  return match ? `#/p/${match[1]}/pipeline` : ''
}

/**
 * @param {{
 *   steps: Array<{
 *     id: string,
 *     title: string,
 *     hint?: string,
 *     state?: string,
 *     done: boolean,
 *     stale?: boolean,   // 上游改过 → 这步需要重跑（W8 第二轮），按钮高亮
 *     actionLabel?: string,
 *     busy?: boolean,
 *     disabled?: boolean,
 *     disabledHint?: string,
 *     onClick?: () => void,
 *   }>,
 *   busyId?: string,
 *   title?: string,
 *   note?: React.ReactNode,
 * }} props
 */
export default function StageFlowBar({ steps, busyId = '', title = '机器阶段：把渲染前置补上', note }) {
  const busy = busyId !== ''
  return (
    <section className="vwb-flow" aria-label={title}>
      <div className="vwb-flow-head">
        <h3 className="vwb-flow-title">
          <Icon name="spark" size={13} />
          {title}
        </h3>
        <span className="vwb-flow-sub">按 05 → 08 → 09 顺序走；09 没过闸门，渲染会被挡住</span>
        {pipelineHash() ? (
          <a className="vwb-flow-link" href={pipelineHash()} title="打开这一期的「流水线」页，看 14 个工位">
            去流水线看 14 个工位
            <Icon name="right" size={11} />
          </a>
        ) : null}
      </div>

      <ol className="vwb-flow-steps">
        {steps.map((step, index) => {
          const stepBusy = busyId === step.id
          const actionLabel = stepBusy ? '执行中…' : step.actionLabel ?? (step.done ? '重跑' : '执行')
          return (
            <li
              className="vwb-flow-step"
              key={step.id}
              data-done={step.done ? 'true' : 'false'}
              data-state={step.state ?? 'todo'}
              data-stale={step.stale ? 'true' : 'false'}
            >
              <span
                className="vwb-flow-index"
                aria-hidden="true"
                title={step.done ? '这一步已经跑过' : '这一步还没跑'}
              >
                {step.done ? '✓' : index + 1}
              </span>
              <div className="vwb-flow-main">
                <span className="vwb-flow-step-title">
                  {step.title}
                  {step.done ? <span className="vwb-badge vwb-badge--ok">已做</span> : null}
                  {step.stale ? <span className="vwb-badge vwb-badge--warn">过期，需重跑</span> : null}
                </span>
                {step.hint ? <span className="vwb-flow-step-hint">{step.hint}</span> : null}
              </div>
              <button
                type="button"
                className={`vwb-btn vwb-btn--sm${step.done ? '' : ' vwb-btn--primary'}${
                  step.stale ? ' vwb-btn--stale' : ''
                }`}
                data-stale={step.stale ? 'true' : 'false'}
                onClick={step.onClick}
                disabled={stepDisabled(step, busy)}
                aria-label={step.disabledHint || `${step.title}：${actionLabel}`}
                title={step.disabledHint || step.hint || step.title}
              >
                {stepBusy ? <Icon name="refresh" size={12} className="vwb-spin" /> : null}
                {actionLabel}
              </button>
            </li>
          )
        })}
      </ol>

      {note ? <div className="vwb-flow-note">{note}</div> : null}
    </section>
  )
}

/** 任一步在跑时全条禁用（防连点，包括正在跑的那一步自己）。 */
function stepDisabled(step, busy) {
  return Boolean(step.disabled) || busy
}
