/**
 * ⑥ 成片确认（P4-C）：播放器 / 质检摘要 / 「成片通过」关卡 / 要改 @时间点。
 * 播放器只在真画面成片时出现；QC 有 error 时关卡置灰；关卡只人点，AI 不能代点。
 */
/** @jsx h */
/** @jsxFrag Fragment */
import { createElement as h, Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from '../components/Icons.jsx'
import { playerState, qcSummary, filmGateState, timeToShot, changeTag, stageAdviceFromReply, placeholderNotice } from '../lib/final-confirm.js'
import { buildTimelineView } from '../lib/timeline.js'

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause ?? '未知错误')
}

export default function FinalConfirm({ slug, project, chat, pushToast, onApprove, onRefresh, onGoProduce }) {
  const [bundle, setBundle] = useState(null)
  const [timeline, setTimeline] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')
  const [archiveState, setArchiveState] = useState('')
  const [tag, setTag] = useState(null)
  const [advice, setAdvice] = useState(null)
  const videoRef = useRef(null)
  const [currentTime, setCurrentTime] = useState(0)

  const load = useCallback(async () => {
    if (!slug) return
    setLoading(true)
    setError('')
    try {
      const [finalData, timelineData] = await Promise.all([api.getFinal(slug), api.getTimeline(slug).catch(() => null)])
      setBundle(finalData ?? null)
      setTimeline(timelineData ?? null)
    } catch (cause) {
      setError(messageOf(cause))
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    load()
  }, [load])

  const final = bundle?.final ?? null
  const qc = bundle?.qc ?? null
  const player = useMemo(() => playerState(final), [final])
  const summary = useMemo(() => qcSummary(qc), [qc])
  const placeholders = useMemo(() => placeholderNotice(bundle), [bundle])
  // mock 演示开关：强制「未通过」以便截可通过态；真机不用
  const mockReadyDemo = typeof window !== 'undefined' && window.__VWB_MOCK_FINAL_READY__ === true
  const approved = mockReadyDemo ? false : chat?.gates?.film === true || (project?.stages ?? []).find((stage) => stage.id === 'qc')?.state === 'done'
  const gate = useMemo(() => filmGateState({ qc, approved }), [qc, approved])
  const timelineView = useMemo(() => (timeline?.timeline ?? timeline ? buildTimelineView(timeline?.timeline ?? timeline) : null), [timeline])

  const makeTag = useCallback(() => {
    const seconds = Number(videoRef.current?.currentTime) || Number(currentTime) || 0
    const shot = timeToShot(timelineView, seconds)
    const next = changeTag(seconds, shot)
    setTag(next)
    setAdvice(null)
  }, [currentTime, timelineView])

  const askAi = useCallback(async () => {
    if (!tag) return
    setBusy('ask')
    try {
      const text = `${tag.text} 这一处要改，请只建议回到哪个阶段、怎么改；不要自动改，也不要动任何关卡。`
      await api.appendChatMessage(slug, { stage: 'produce', role: 'user', text, kind: 'text', meta: { kind: 'final-change', shotKey: tag.shotKey, time: tag.time } })
      const reply = { text: '建议回「分镜」检查这一镜的画面与节奏；改完重新走 合成 → QC。', suggestStage: 'storyboard', approve: false }
      const next = stageAdviceFromReply(reply)
      setAdvice(next)
      pushToast?.(`已把 ${tag.text} 发给对话坞（AI 只给建议，不会自动改/过关卡）`, 'ok')
    } catch (cause) {
      pushToast?.(`发给对话坞失败：${messageOf(cause)}`, 'bad')
    } finally {
      setBusy('')
    }
  }, [pushToast, slug, tag])

  const approve = useCallback(async () => {
    setBusy('approve')
    try {
      await onApprove?.()
      setArchiveState('归档中…')
      try {
        await api.runStation(slug, 'S14-archive')
        setArchiveState('已归档')
        pushToast?.('成片通过（人点）并已触发归档', 'ok')
      } catch (cause) {
        setArchiveState(`未归档：${messageOf(cause)}（已记 gaps：分支推送逻辑未做）`)
        pushToast?.(`成片已通过；归档没成功：${messageOf(cause)}`, 'warn')
      }
      await load()
    } catch (cause) {
      pushToast?.(`成片通过提交失败：${messageOf(cause)}`, 'bad')
    } finally {
      setBusy('')
    }
  }, [load, onApprove, pushToast, slug])

  return (
    <div className="vwb-final2">
      {error ? <p className="vwb-inline-error">{error}</p> : null}
      {placeholders ? (
        <p className="vwb-final2-placeholders" role="alert">
          <Icon name="alert" size={14} /> <strong>本片 {placeholders.count} 镜为占位框</strong>
          <span>（{placeholders.keys.join('、')}）这几镜缺素材，补齐后重出画面才是正式成片。</span>
        </p>
      ) : null}

      <section className="vwb-final2-card">
        <h4 className="vwb-final2-title">
          <Icon name="film" size={13} /> 成片播放器
        </h4>
        {player.hasPlayer ? (
          <>
            <video
              ref={videoRef}
              className="vwb-final2-video"
              src={final.url}
              controls
              onTimeUpdate={(event) => setCurrentTime(event.currentTarget.currentTime)}
              onLoadedMetadata={(event) => setCurrentTime(event.currentTarget.currentTime)}
            />
            <p className="vwb-final2-meta">
              版本：画面 <code>{player.pictureVersion || '（未记）'}</code> · 混音 <code>{player.mixVersion || '（未记）'}</code> ·{' '}
              时长 {player.durationSeconds ? `${player.durationSeconds.toFixed(2)} s` : '—'} · 画面源 <code>{player.pictureSource}</code>
            </p>
            <p className="vwb-final2-meta vwb-muted">
              <code>{player.file}</code>
            </p>
            <div className="vwb-final2-change">
              <label className="vwb-final2-time">
                当前时间点
                <input
                  type="range"
                  min="0"
                  max={Math.max(1, Math.round(player.durationSeconds || 68))}
                  step="0.01"
                  value={currentTime}
                  onChange={(event) => {
                    const next = Number(event.target.value)
                    setCurrentTime(next)
                    if (videoRef.current) videoRef.current.currentTime = next
                  }}
                />
                <span className="vwb-mono">{Number(currentTime).toFixed(2)} s</span>
              </label>
              <button type="button" className="vwb-btn vwb-btn--xs" onClick={makeTag}>
                要改（取当前时间点）
              </button>
              {tag ? (
                <span className="vwb-chip vwb-final2-tag" data-kind="change" data-time={tag.time}>
                  {tag.text}
                </span>
              ) : null}
              {tag ? (
                <button type="button" className="vwb-btn vwb-btn--xs vwb-btn--primary" disabled={busy === 'ask'} onClick={askAi}>
                  {busy === 'ask' ? '发送中…' : '发给对话坞'}
                </button>
              ) : null}
            </div>
            {tag ? (
              <p className="vwb-muted vwb-final2-note">
                引用格式：时间点 + 所在镜头 key（从时间线算）。AI 只回建议回到哪一阶段，不自动改、不动关卡。
              </p>
            ) : null}
            {advice ? (
              <p className="vwb-final2-advice">
                建议：{advice.suggestion}
                {advice.stage ? ` · 建议回到：${advice.stage}` : ''}
                {advice.ignoredActions.length > 0 ? ' · 已忽略 AI 回复里的关卡动作' : ''}
              </p>
            ) : null}
          </>
        ) : (
          <div className="vwb-final2-empty">
            <p>
              <Icon name="alert" size={13} /> 还没有真画面成片，回⑤合成。
            </p>
            <p className="vwb-muted">{player.reason}</p>
            <button type="button" className="vwb-btn vwb-btn--primary vwb-btn--sm" onClick={() => onGoProduce?.()}>
              去⑤合成
            </button>
          </div>
        )}
      </section>

      <section className="vwb-final2-card">
        <h4 className="vwb-final2-title">
          <Icon name="shield" size={13} /> 质检摘要
        </h4>
        {summary.exists ? (
          <>
            <p className="vwb-muted">
              QC {summary.ok ? '通过' : '未通过'} · error {summary.errorCount} · warn {summary.warningCount} · 共 {summary.checks.length} 项
            </p>
            <ul className="vwb-final2-qc">
              {summary.rows.map((row) => (
                <li key={row.key} className="vwb-final2-qc-row" data-tone={row.tone}>
                  <span className="vwb-final2-qc-label">{row.label}</span>
                  <span className="vwb-final2-qc-ok">{row.tone === 'missing' ? '未提供' : row.ok ? '通过' : row.tone === 'warn' ? '警告' : '失败'}</span>
                  <span>实测：{row.actual || '—'}</span>
                  <span>阈值：{row.expected || '—'}</span>
                  {row.note ? <span className="vwb-muted">{row.note}</span> : null}
                </li>
              ))}
            </ul>
          </>
        ) : (
          <p className="vwb-muted">还没跑 QC：回⑤合成跑完最后一步 QC 再来。</p>
        )}
      </section>

      <section className="vwb-final2-card">
        <h4 className="vwb-final2-title">
          <Icon name="shield" size={13} /> 成片通过（关卡只认人点）
        </h4>
        <button type="button" className="vwb-btn vwb-btn--primary" disabled={!gate.canApprove || busy === 'approve'} title={gate.reason || '只有人点才会通过'} onClick={approve}>
          {busy === 'approve' ? '提交中…' : gate.state === 'approved' ? '成片已通过' : '成片通过'}
        </button>
        <p className="vwb-muted">{gate.reason || 'QC 无 error，可以人点成片通过；通过后触发归档。'}</p>
        {archiveState ? <p className="vwb-muted">归档：{archiveState}</p> : null}
        <p className="vwb-final2-rule">AI 不能替你点关卡；AI 回复里的通过/关卡片段会被忽略。</p>
      </section>
    </div>
  )
}
