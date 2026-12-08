/**
 * UI v2 · 补丁对比卡（P1）。
 *
 * AI 返回的 ```vwb-patch 由对话坞解析后先送 `POST /chat/preview` 做服务端校验，
 * 结果交给这张卡逐条显示：id / 改前 / 改后 / why / problems。
 *
 * 按钮语义（docs/UI-V2.md §3）：
 *  - 「采用」：调 `POST /chat/apply`（带 selected）。成功显示新版本号 + 受影响下游站（黄条）；
 *    失败把服务端 problems / 错误原文红字显示，不在客户端「假装成功」。
 *  - 「不要」：本条不采用，画布不动。
 *  - 「再改」：把这条回填到对话坞输入框，继续 @ AI。
 *
 * 纯展示组件，网络请求都在 ChatDock 里，方便保证「不信任客户端校验」。
 */
import React from 'react'
import Icon from './Icons.jsx'

function previewChip(block) {
  if (block?.result) return { label: '已应用', tone: 'ok' }
  if (block?.applying) return { label: '应用中…', tone: 'run' }
  const preview = block?.preview
  if (!preview || preview.status === 'loading') return { label: '服务端校验中…', tone: 'run' }
  if (preview.status === 'error') return { label: '校验请求失败', tone: 'bad' }
  if (preview.data?.ok) return { label: '服务端校验通过', tone: 'ok' }
  return { label: '服务端校验未通过', tone: 'bad' }
}

export default function PatchDiffCard({ block, onAdopt, onDiscard, onRevise, busy = false }) {
  if (!block) return null
  const patches = Array.isArray(block.patches) ? block.patches : []
  const results = Array.isArray(block.preview?.data?.results) ? block.preview.data.results : []
  const chip = previewChip(block)
  const applied = Boolean(block.result)
  const ignored = Boolean(block.ignored)

  if (ignored && !applied) {
    return (
      <div className="vwb-patch vwb-patch--ignored" role="note">
        <span className="vwb-patch-ignored-text">
          <Icon name="close" size={11} />
          已忽略这组补丁（{patches.length} 处），画布没有改动。
        </span>
        <button type="button" className="vwb-btn vwb-btn--xs" onClick={() => onDiscard?.(false)}>
          恢复
        </button>
      </div>
    )
  }

  return (
    <section className="vwb-patch" aria-label={`补丁对比，共 ${patches.length} 处`}>
      <header className="vwb-patch-head">
        <span className="vwb-patch-title">
          <Icon name="copy" size={12} />
          补丁 · {patches.length} 处
        </span>
        <span className="vwb-patch-chip" data-tone={chip.tone}>
          {chip.label}
        </span>
      </header>

      <ol className="vwb-patch-list">
        {patches.map((patch, index) => {
          const result = results[index] ?? null
          const problems = Array.isArray(result?.problems) ? result.problems : []
          return (
            <li className="vwb-patch-item" key={`${patch.id}-${index}`}>
              <div className="vwb-patch-item-head">
                <code className="vwb-patch-id">@{String(patch.id ?? '')}</code>
                {patch.why ? <span className="vwb-patch-why">{patch.why}</span> : null}
                <button
                  type="button"
                  className="vwb-btn vwb-btn--xs vwb-patch-revise"
                  onClick={() => onRevise?.(patch)}
                  disabled={busy || block.applying || applied}
                  title="把这一条回填到输入框，继续说怎么改"
                >
                  再改这条
                </button>
              </div>
              <div className="vwb-patch-diff">
                <div className="vwb-patch-side" data-kind="before">
                  <span className="vwb-patch-side-label">改前</span>
                  <p>{String(patch.before ?? '') || '（空）'}</p>
                </div>
                <div className="vwb-patch-arrow" aria-hidden="true">
                  →
                </div>
                <div className="vwb-patch-side" data-kind="after">
                  <span className="vwb-patch-side-label">改后</span>
                  <p>{String(patch.after ?? '') || '（空）'}</p>
                </div>
              </div>
              {problems.length > 0 ? (
                <ul className="vwb-patch-problems" role="alert">
                  {problems.map((problem, problemIndex) => (
                    <li key={problemIndex}>
                      <Icon name="alert" size={11} />
                      {problem}
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          )
        })}
      </ol>

      {block.preview?.status === 'error' ? (
        <p className="vwb-patch-error" role="alert">
          <Icon name="alert" size={12} />
          校验请求失败：{block.preview.message || '服务端没给原因'}
        </p>
      ) : null}

      {block.applyError ? (
        <p className="vwb-patch-error" role="alert">
          <Icon name="alert" size={12} />
          采用失败（服务端原文）：{block.applyError}
        </p>
      ) : null}

      {applied ? (
        <div className="vwb-patch-applied" role="status">
          <p className="vwb-patch-applied-line">
            <Icon name="check" size={13} />
            已应用并生成新版本
            {block.result.version ? <strong className="vwb-mono">{block.result.version}</strong> : null}
            {Number.isFinite(block.result.applied?.length)
              ? `（${block.result.applied.filter((item) => item.ok).length} 处）`
              : ''}
          </p>
          {Array.isArray(block.result.downstream) && block.result.downstream.length > 0 ? (
            <p className="vwb-patch-downstream">
              受影响下游站（需重跑，上游改动只让下游退回）：
              {block.result.downstream.map((id) => (
                <code key={id}>{id}</code>
              ))}
            </p>
          ) : (
            <p className="vwb-patch-downstream" data-empty="true">
              没有受影响的下游站。
            </p>
          )}
        </div>
      ) : (
        <footer className="vwb-patch-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--primary vwb-btn--sm"
            onClick={() => onAdopt?.(block)}
            disabled={busy || block.applying || ignored}
            title="采用后调 /chat/apply：服务端会再校验一次，成功才生成新版本"
          >
            <Icon name="check" size={12} />
            {block.applying ? '应用中…' : '采用'}
          </button>
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => onDiscard?.(true)}
            disabled={busy || block.applying}
            title="不采用：画布保持原样"
          >
            不要
          </button>
          <span className="vwb-patch-note">采用 / 不要 / 再改 都是你点才生效</span>
        </footer>
      )}
    </section>
  )
}
