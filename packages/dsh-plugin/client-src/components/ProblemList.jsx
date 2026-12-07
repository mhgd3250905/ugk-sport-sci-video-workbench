/**
 * 文案问题清单（契约 §3.1 右侧栏）：禁词=红 / 数字=黄 / 长句=黄 / 风格=灰。
 *
 * 每条是一个按钮：点一下跳到对应句并高亮（定位逻辑在 CopyEditorPage，这里只负责展示与回调）。
 * 排序：error 在前，同级按 禁词 > 数字 > 长句 > 风格。
 */
import React, { useId } from 'react'

const CODE_TONE = {
  banned: 'error',
  number: 'warn',
  'long-line': 'warn',
  style: 'style',
}

const CODE_RANK = { banned: 0, number: 1, 'long-line': 2, style: 3 }

const CODE_LABEL = {
  banned: '禁词',
  number: '数字',
  'long-line': '长句',
  style: '风格',
}

const LEVEL_RANK = { error: 0, warn: 1 }

function sortProblems(problems) {
  return [...problems].sort((left, right) => {
    const level = (LEVEL_RANK[left.level] ?? 9) - (LEVEL_RANK[right.level] ?? 9)
    if (level !== 0) return level
    return (CODE_RANK[left.code] ?? 9) - (CODE_RANK[right.code] ?? 9)
  })
}

export default function ProblemList({ problems = [], activeKey = '', analyzing = false, onJump }) {
  const titleId = useId()
  const sorted = sortProblems(problems)
  const errors = sorted.filter((problem) => problem.code === 'banned').length
  const warnings = sorted.length - errors

  return (
    <section className="vwb-panel vwb-problems" aria-labelledby={titleId}>
      <header className="vwb-panel-head">
        <h3 className="vwb-panel-title" id={titleId}>
          问题清单
        </h3>
        <span className="vwb-panel-count">
          {sorted.length === 0 ? '无问题' : `${warnings + errors} 条`}
        </span>
      </header>

      {sorted.length === 0 ? (
        <p className="vwb-problems-empty">
          没有发现问题：禁词 0、数字都有出处、句子没超长。保存前再通读一遍语气就行。
        </p>
      ) : (
        <ul className="vwb-problem-list">
          {sorted.map((problem, index) => (
            <li key={`${problem.key}-${problem.code}-${index}`}>
              <button
                type="button"
                className="vwb-problem"
                data-tone={CODE_TONE[problem.code] ?? 'style'}
                data-active={activeKey === problem.key ? 'true' : 'false'}
                onClick={() => onJump?.(problem.key)}
                title={`跳到 ${problem.key} 句`}
              >
                <span className="vwb-problem-key">{problem.key}</span>
                <span className="vwb-problem-body">
                  <span className="vwb-problem-label">{CODE_LABEL[problem.code] ?? '提示'}</span>
                  <span className="vwb-problem-message">{problem.message}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      <p className="vwb-problem-legend">
        <span>
          <span className="vwb-legend-dot" data-tone="bad" aria-hidden="true" />
          禁词
        </span>
        <span>
          <span className="vwb-legend-dot" data-tone="warn" aria-hidden="true" />
          数字 / 长句
        </span>
        <span>
          <span className="vwb-legend-dot" data-tone="todo" aria-hidden="true" />
          风格
        </span>
        {analyzing ? <span className="vwb-muted">检查中…</span> : null}
      </p>
    </section>
  )
}
