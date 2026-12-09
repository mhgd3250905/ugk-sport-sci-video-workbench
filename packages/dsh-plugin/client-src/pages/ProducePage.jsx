/**
 * ⑤ 出片页（P4-A）：4 个子页签（配音 / 时间线 / 画面 / 合成）。
 * 门控：④「预览通过」未点 → 只显示提示，不进入任务。
 */
/** @jsx h */
import { createElement as h, useCallback, useEffect, useMemo, useState } from 'react'
import * as api from '../api.js'
import { PRODUCE_TABS, canEnterProduce, canStartTask, hasActiveJob, tabStatus } from '../lib/produce.js'

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause ?? '未知错误')
}

function PlayButton({ url, label }) {
  const [playing, setPlaying] = useState(false)
  if (!url) return <span className="vwb-muted">（还没音频）</span>
  return (
    <button
      type="button"
      className="vwb-btn vwb-btn--xs"
      onClick={() => setPlaying((value) => !value)}
      aria-label={playing ? `暂停 ${label}` : `播放 ${label}`}
    >
      {playing ? '暂停' : '播放'}
    </button>
  )
}

export default function ProducePage({ slug, project, chat, selected, onSelectedChange, pushToast }) {
  const allowed = canEnterProduce(chat)
  const [tab, setTab] = useState('voice')
  const [voice, setVoice] = useState(null)
  const [preview, setPreview] = useState(null)
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    if (!slug) return
    setLoading(true)
    setError('')
    try {
      const [voiceData, previewChat, queue] = await Promise.all([
        api.getVoice(slug),
        api.getChat(slug, 'preview'),
        api.getQueue().catch(() => ({ jobs: [] })),
      ])
      setVoice(voiceData ?? null)
      setPreview(previewChat ?? null)
      setJobs(Array.isArray(queue?.jobs) ? queue.jobs : [])
    } catch (cause) {
      setError(messageOf(cause))
    } finally {
      setLoading(false)
    }
  }, [slug])

  useEffect(() => {
    load()
  }, [load])

  const voiceLines = voice?.voice?.lines ?? []
  const renderRows = preview?.refs?.items ?? []
  const voiceJobs = jobs.filter((job) => String(job.stage ?? '') === 'voice')

  const toggleSelect = useCallback(
    (id) => {
      const list = Array.isArray(selected) ? selected.slice() : []
      const index = list.indexOf(id)
      if (index >= 0) list.splice(index, 1)
      else list.push(id)
      onSelectedChange?.(list)
    },
    [onSelectedChange, selected],
  )

  const redubOne = useCallback(
    async (line) => {
      if (!canStartTask(jobs, 'voice')) {
        pushToast?.('已有一个配音任务在跑（一次只跑一个重任务），等它结束再点。', 'warn')
        return
      }
      setBusy(`voice:${line.key}`)
      try {
        const result = await api.startVoice(slug, { keys: [line.key], force: true })
        pushToast?.(`已排队重配 @${line.key}：${result?.job?.label ?? '配音任务'}`, 'ok')
        await load()
      } catch (cause) {
        pushToast?.(`单句重配失败：${messageOf(cause)}`, 'bad')
      } finally {
        setBusy('')
      }
    },
    [jobs, load, pushToast, slug],
  )

  const rerenderOne = useCallback(
    async (shot) => {
      if (busy === `render:${shot.id}`) return
      setBusy(`render:${shot.id}`)
      try {
        const result = await api.renderPreviewFrame(slug, shot.id)
        pushToast?.(
          result?.frameRel ? `已重渲 @${shot.id}：${result.message ?? result.frameRel}` : `@${shot.id} 已入渲染队列`,
          'ok',
        )
        await load()
      } catch (cause) {
        pushToast?.(`单镜重渲失败：${messageOf(cause)}`, 'bad')
      } finally {
        setBusy('')
      }
    },
    [busy, load, pushToast, slug],
  )

  const tabs = useMemo(
    () =>
      PRODUCE_TABS.map((item) => ({
        ...item,
        status: tabStatus(project, item.stage),
      })),
    [project],
  )

  if (!allowed) {
    return (
      <div className="vwb-produce vwb-produce--locked">
        <p>⑤ 出片要等 ④「预览通过」后才开。</p>
        <p className="vwb-muted">回到「分镜预览」把每一镜都通过，再由开哥点「预览通过」。</p>
      </div>
    )
  }

  return (
    <div className="vwb-produce">
      <nav className="vwb-produce-tabs" role="tablist" aria-label="出片子页">
        {tabs.map((item) => (
          <button
            key={item.key}
            type="button"
            role="tab"
            aria-selected={tab === item.key}
            data-active={tab === item.key ? 'true' : 'false'}
            className="vwb-produce-tab"
            onClick={() => setTab(item.key)}
          >
            {item.label}
            <span className={`vwb-chip vwb-chip--${item.status.tone}`}>{item.status.label}</span>
          </button>
        ))}
      </nav>

      {error ? <p className="vwb-inline-error">{error}</p> : null}
      {Array.isArray(selected) && selected.length > 0 ? (
        <p className="vwb-muted">
          已引用（@）：{selected.map((id) => `@${id}`).join('、')}
        </p>
      ) : null}

      {tab === 'voice' ? (
        <div className="vwb-produce-list" role="list">
          {voiceLines.map((line) => (
            <article
              key={line.key}
              className="vwb-produce-row"
              role="listitem"
              data-kind="voice"
              data-vwb-ref={line.key}
              data-selected={selected?.includes(line.key) ? 'true' : 'false'}
            >
              <input
                type="checkbox"
                aria-label={`选中 @${line.key}`}
                checked={Boolean(selected?.includes(line.key))}
                onChange={() => toggleSelect(line.key)}
              />
              <code className="vwb-mono">@{line.key}</code>
              <span className="vwb-produce-text">{line.text || '（静音）'}</span>
              <span className="vwb-muted">
                {Number(line.durationSeconds) > 0 ? `${Number(line.durationSeconds).toFixed(2)} s` : '待配'}
              </span>
              <PlayButton url={line.url} label={line.key} />
              <button
                type="button"
                className="vwb-btn vwb-btn--xs"
                disabled={busy === `voice:${line.key}` || !canStartTask(jobs, 'voice')}
                onClick={() => redubOne(line)}
              >
                {busy === `voice:${line.key}` ? '排队中…' : '单句重配'}
              </button>
            </article>
          ))}
          {voiceLines.length === 0 && !loading ? <p className="vwb-muted">还没有配音数据。</p> : null}
          {hasActiveJob(voiceJobs, 'voice') ? <p className="vwb-muted">配音任务在跑/排队中（一次一个重任务）。</p> : null}
        </div>
      ) : null}

      {tab === 'render' ? (
        <div className="vwb-produce-list" role="list">
          {renderRows.map((shot) => (
            <article
              key={shot.id}
              className="vwb-produce-row"
              role="listitem"
              data-kind="render"
              data-vwb-ref={shot.id}
              data-selected={selected?.includes(shot.id) ? 'true' : 'false'}
            >
              <input
                type="checkbox"
                aria-label={`选中 @${shot.id}`}
                checked={Boolean(selected?.includes(shot.id))}
                onChange={() => toggleSelect(shot.id)}
              />
              <code className="vwb-mono">@{shot.id}</code>
              {shot.frameRel ? (
                <img className="vwb-produce-thumb" src={api.mediaUrl(slug, shot.frameRel)} alt={`${shot.id} 样帧`} title={shot.frameRel} />
              ) : (
                <span className="vwb-produce-thumb vwb-produce-thumb--empty">未生成样帧</span>
              )}
              <span className="vwb-muted">{shot.frameRel ? '已有样帧' : '待渲'}</span>
              <button
                type="button"
                className="vwb-btn vwb-btn--xs"
                disabled={busy === `render:${shot.id}`}
                onClick={() => rerenderOne(shot)}
              >
                {busy === `render:${shot.id}` ? '渲染中…' : '单镜重渲'}
              </button>
            </article>
          ))}
          {renderRows.length === 0 && !loading ? <p className="vwb-muted">还没有分镜数据。</p> : null}
        </div>
      ) : null}

      {tab === 'timeline' || tab === 'mix' ? (
        <div className="vwb-produce-placeholder">
          <p>{tab === 'timeline' ? '时间线' : '合成'}子页在 P4-B 实现。</p>
          <p className="vwb-muted">当前状态：{tabs.find((item) => item.key === tab)?.status.label}</p>
        </div>
      ) : null}
    </div>
  )
}
