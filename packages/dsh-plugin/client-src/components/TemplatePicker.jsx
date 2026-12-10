/**
 * 视频模板（Hark 2026-12-09）：页头「模板」chip + 模板库弹窗 + AI 新建。
 *
 * 开哥：成熟模板是一种经验，可以复用但不是必须照做；也要能用 AI 做新模板再选用。
 *  - chip 显示本期当前模板名；有样帧因换模板过期时带「N 镜过期」。
 *  - 弹窗：卡片网格（9:16 整帧缩略图、名称、成熟/AI、经验摘要、选用）+ 末尾「AI 新建模板」卡。
 *  - AI 新建：一句话 → 生成 → 3 张试帧 + 配色/字体 →「再改一句」「存入模板库并选用」「放弃」。
 *  - 分镜已定稿时切换要二次确认（只确认换模板，不碰任何关卡按钮）。
 */
import React, { useCallback, useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import * as api from '../api.js'
import Modal from './Modal.jsx'

const SWATCH_KEYS = ['white', 'coral', 'teal', 'yellow', 'green']

function fontLabel(fonts, kind, id) {
  return (fonts?.[kind] ?? []).find((f) => f.id === id)?.label ?? id ?? ''
}

function Swatches({ style }) {
  const pal = style?.palette ?? {}
  return (
    <span className="vwb-tpl-swatches" aria-label="配色">
      <span className="vwb-tpl-swatch" style={{ background: style?.bg }} title={`背景 ${style?.bg}`} />
      {SWATCH_KEYS.map((key) => (pal[key] ? <span key={key} className="vwb-tpl-swatch" style={{ background: pal[key] }} title={`${key} ${pal[key]}`} /> : null))}
    </span>
  )
}

/** 弹窗挂到插件根（.vwb-app）下：画布有自己的滚动/裁切，挂在里面会被框住。 */
function portalToApp(node) {
  const host = typeof document !== 'undefined' ? document.querySelector('.vwb-app') ?? document.body : null
  return host ? createPortal(node, host) : node
}

/** 页头 chip：本期模板名，点开模板库。 */
export function TemplateChip({ slug, pushToast, onChanged }) {
  const [view, setView] = useState(null)
  const [open, setOpen] = useState(false)
  const load = useCallback(async () => {
    if (!slug) return
    try {
      setView(await api.listVideoTemplates(slug))
    } catch {
      setView(null)
    }
  }, [slug])
  useEffect(() => {
    load()
  }, [load])
  const [making, setMaking] = useState('')
  useEffect(() => {
    if (!slug) return undefined
    const run = api.resumeTemplateRun(slug)
    if (!run) {
      setMaking('')
      return undefined
    }
    const sync = (r) => setMaking(r.state === 'running' ? 'running' : r.state === 'done' ? 'done' : '')
    sync(run)
    run.listeners.add(sync)
    return () => run.listeners.delete(sync)
  }, [slug, open])
  const stale = view?.staleKeys?.length ?? 0
  return (
    <>
      <button
        type="button"
        className="vwb-btn vwb-btn--ghost vwb-btn--xs vwb-tpl-chip"
        onClick={() => setOpen(true)}
        title="本期用的视频模板（风格包）：配色、字体、页头、字幕样式。点开换模板或用 AI 做新的"
      >
        <span className="vwb-tpl-chip-k">模板</span>
        <span className="vwb-tpl-chip-v">{view?.current?.name ?? '…'}</span>
        {stale ? <span className="vwb-tpl-chip-stale">{stale} 镜过期</span> : null}
        {making === 'running' ? <span className="vwb-tpl-chip-stale">做模板中…</span> : making === 'done' ? <span className="vwb-tpl-chip-stale">新模板好了</span> : null}
      </button>
      {open ? portalToApp(
        <TemplateLibraryModal
          slug={slug}
          initial={view}
          startCreate={Boolean(api.peekTemplateRun(slug))}
          pushToast={pushToast}
          onClose={() => setOpen(false)}
          onChanged={(next) => {
            setView(next)
            onChanged?.(next)
          }}
        />,
      ) : null}
    </>
  )
}

/** 模板库弹窗（含 AI 新建视图）。 */
export function TemplateLibraryModal({ slug, initial = null, onClose, onChanged, pushToast, startCreate = false }) {
  const [view, setView] = useState(initial)
  const [busy, setBusy] = useState('')
  const [confirmFor, setConfirmFor] = useState(null)
  const [mode, setMode] = useState(startCreate ? 'create' : 'list')
  const [base, setBase] = useState(() => (startCreate ? api.peekTemplateRun(slug)?.base ?? null : null))
  const [rerender, setRerender] = useState(null)

  useEffect(() => {
    let alive = true
    api.listVideoTemplates(slug).then((next) => alive && setView(next)).catch(() => {})
    return () => {
      alive = false
    }
  }, [slug])

  const apply = (next) => {
    setView(next)
    onChanged?.(next)
  }

  const choose = async (tpl, confirm = false) => {
    setBusy('select:' + tpl.id)
    try {
      const result = await api.selectVideoTemplate(slug, tpl.id, { confirm })
      if (result.needsConfirm) {
        setConfirmFor(tpl)
        return
      }
      setConfirmFor(null)
      apply(result)
      pushToast?.(result.message, 'ok')
    } catch (error) {
      pushToast?.(error.message, 'error')
    } finally {
      setBusy('')
    }
  }

  const redoFrames = async () => {
    const keys = view?.staleKeys ?? []
    if (!keys.length) return
    setRerender({ done: 0, total: keys.length, failed: [] })
    const failed = []
    for (let i = 0; i < keys.length; i++) {
      try {
        const result = await api.renderPreviewFrame(slug, keys[i])
        if (!result?.frameRel) failed.push(keys[i])
      } catch {
        failed.push(keys[i])
      }
      setRerender({ done: i + 1, total: keys.length, failed: failed.slice() })
    }
    const next = await api.listVideoTemplates(slug).catch(() => null)
    if (next) apply(next)
    pushToast?.(failed.length ? `重出完了，${failed.length} 镜没出来：${failed.join('、')}` : '已用新模板重出全部过期样帧', failed.length ? 'warn' : 'ok')
  }

  if (mode === 'create') {
    return (
      <AiTemplateCreator
        slug={slug}
        base={base}
        fonts={view?.fonts}
        pushToast={pushToast}
        onBack={() => {
          setBase(null)
          setMode('list')
        }}
        onClose={onClose}
        onSaved={(next) => {
          apply(next)
          setBase(null)
          setMode('list')
        }}
      />
    )
  }

  const stale = view?.staleKeys ?? []
  return (
    <Modal
      title="视频模板"
      description="模板 = 视觉语言（配色/字体/页头/字幕）+ 动效倾向（可用构图、字幕动效、镜头运动、转场、装饰）。每镜构图由成片导演按内容决定，模板只给倾向。"
      onClose={onClose}
      busy={Boolean(busy)}
      footer={
        <button type="button" className="vwb-btn vwb-btn--sm" onClick={onClose} data-autofocus>
          关闭
        </button>
      }
    >
      <div className="vwb-tpl-lib">
        {confirmFor ? (
          <div className="vwb-tpl-confirm" role="alert">
            <span>分镜已定稿，换成「{confirmFor.name}」会让成片画面变化。确定要换吗？</span>
            <button type="button" className="vwb-btn vwb-btn--xs" onClick={() => setConfirmFor(null)}>
              先不换
            </button>
            <button type="button" className="vwb-btn vwb-btn--xs vwb-btn--primary" disabled={Boolean(busy)} onClick={() => choose(confirmFor, true)}>
              确定换
            </button>
          </div>
        ) : null}
        {stale.length ? (
          <div className="vwb-tpl-stale">
            <span>
              换模板后 {stale.length} 镜样帧过期了{rerender ? `（${rerender.done}/${rerender.total}）` : ''}
            </span>
            <button type="button" className="vwb-btn vwb-btn--xs vwb-btn--primary" disabled={Boolean(rerender && rerender.done < rerender.total)} onClick={redoFrames}>
              {rerender && rerender.done < rerender.total ? '重出中…' : '用新模板重出样帧'}
            </button>
          </div>
        ) : null}
        <div className="vwb-tpl-grid" role="list">
          {(view?.templates ?? []).map((tpl) => {
            const current = tpl.id === view?.currentId
            const img = api.templateImageUrl(tpl)
            return (
              <article className="vwb-tpl-card" data-current={current ? 'true' : 'false'} role="listitem" key={tpl.id}>
                <div className="vwb-tpl-thumb">{img ? <img src={img} alt={`${tpl.name} 样帧`} loading="lazy" /> : <span className="vwb-muted">还没有样帧</span>}</div>
                <div className="vwb-tpl-meta">
                  <div className="vwb-tpl-name">
                    <span>{tpl.name}</span>
                    <span className="vwb-tpl-kind" data-kind={tpl.kind}>
                      {tpl.kind === 'mature' ? '成熟' : 'AI'}
                    </span>
                  </div>
                  <Swatches style={tpl.style} />
                  {tpl.summary ? <p className="vwb-tpl-summary" data-testid="tpl-summary">{tpl.summary}</p> : null}
                  <p className="vwb-tpl-guide" title={tpl.guidance}>
                    {tpl.guidanceSummary || tpl.description}
                  </p>
                  <button
                    type="button"
                    className={'vwb-btn vwb-btn--xs' + (current ? '' : ' vwb-btn--primary')}
                    disabled={current || Boolean(busy)}
                    onClick={() => choose(tpl)}
                  >
                    {current ? '本期在用' : busy === 'select:' + tpl.id ? '切换中…' : '选用'}
                  </button>
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--xs vwb-btn--ghost"
                    disabled={Boolean(busy)}
                    title="在这个模板基础上让 AI 改，存为新模板，原版不动"
                    onClick={() => {
                      setBase(tpl)
                      setMode('create')
                    }}
                  >
                    让 AI 改
                  </button>
                </div>
              </article>
            )
          })}
          <button type="button" className="vwb-tpl-card vwb-tpl-new" onClick={() => setMode('create')}>
            <span className="vwb-tpl-new-plus" aria-hidden="true">
              ＋
            </span>
            <span className="vwb-tpl-name">AI 新建模板</span>
            <span className="vwb-muted">一句话说想要什么感觉，先出 3 张试帧看看</span>
          </button>
        </div>
      </div>
    </Modal>
  )
}

/** AI 新建：一句话 → 草稿 + 3 张试帧 → 再改 / 存入并选用 / 放弃。 */
function AiTemplateCreator({ slug, base = null, fonts, onBack, onClose, onSaved, pushToast }) {
  const [text, setText] = useState('')
  const [refImage, setRefImage] = useState('')
  const [draft, setDraft] = useState(null)
  const [fixes, setFixes] = useState([])
  const [trials, setTrials] = useState([])
  const [busy, setBusy] = useState('')
  const [confirmSave, setConfirmSave] = useState(false)

  const runTrials = async (next, keys) => {
    const list = keys.map((key) => ({ key, state: 'busy' }))
    setTrials(list.slice())
    for (let i = 0; i < keys.length; i++) {
      try {
        const result = await api.renderTemplateTrial(slug, { key: keys[i], draftId: next.draftId })
        list[i] = result.frameRel ? { key: keys[i], state: 'ok', frameRel: result.frameRel, url: result.url } : { key: keys[i], state: 'error', error: result.error }
      } catch (error) {
        list[i] = { key: keys[i], state: 'error', error: error.message }
      }
      setTrials(list.slice())
    }
  }

  // 会话在做时弹窗可以关：任务在后台继续，做好了再打开模板就接着出试帧。
  const mounted = React.useRef(true)
  const takeRun = React.useCallback(
    async (run) => {
      api.clearTemplateRun(slug, run)
      if (run.state === 'error') {
        pushToast?.(run.error?.message ?? '模板没做出来', 'error')
        setBusy('')
        return
      }
      const result = run.result
      setDraft(result.draft)
      setFixes(result.fixes ?? [])
      setText('')
      setBusy('trial')
      try {
        await runTrials(result.draft, result.trialKeys ?? [])
      } finally {
        if (mounted.current) setBusy('')
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slug],
  )
  const watch = React.useCallback(
    (run) => {
      if (run.state !== 'running') return takeRun(run)
      setBusy('gen')
      const done = (r) => {
        run.listeners.delete(done)
        if (mounted.current) takeRun(r)
      }
      run.listeners.add(done)
      return undefined
    },
    [takeRun],
  )
  useEffect(() => {
    mounted.current = true
    const run = api.resumeTemplateRun(slug)
    if (run) watch(run)
    return () => {
      mounted.current = false
    }
  }, [slug, watch])

  const generate = () => {
    const description = text.trim()
    if (!description) return
    const run = api.startTemplateRun(slug, { description, refImage: refImage.trim(), previousId: draft?.draftId ?? null, baseTemplateId: draft ? null : base?.id ?? null, base })
    run.listeners.add((r) => {
      if (!mounted.current) pushToast?.(r.state === 'done' ? '新模板做好了，点页头「模板」看试帧' : r.error?.message ?? '模板没做出来', r.state === 'done' ? 'ok' : 'error')
    })
    watch(run)
  }

  const save = async (confirm = false) => {
    setBusy('save')
    try {
      const result = await api.saveVideoTemplate(slug, { draftId: draft.draftId, select: true, confirm })
      if (result.needsConfirm && !confirm) {
        setConfirmSave(true)
        return
      }
      pushToast?.(result.message, 'ok')
      onSaved?.(result)
    } catch (error) {
      pushToast?.(error.message, 'error')
    } finally {
      setBusy('')
    }
  }

  const discard = async () => {
    if (draft) await api.discardTemplateDraft(slug, draft.draftId).catch(() => {})
    onBack?.()
  }

  const style = draft?.style
  return (
    <Modal
      title={base ? (base.name ? `让 AI 改「${base.name}」` : '让 AI 改模板') : 'AI 新建模板'}
      description={
        busy === 'gen'
          ? '已交给本期「对话·模板」会话在做。可以先关掉弹窗去会话里看或干别的，做好了页头「模板」会提示，再点开自动出 3 张试帧。'
          : draft
            ? '看看试帧，满意就存进模板库（另存新模板，不覆盖原版）；不满意再说一句怎么改。'
            : base
              ? '说一句想怎么改，比如「字幕换宋体，背景暖一点」。改完另存新模板，原版不动。'
              : '一句话说想要什么感觉，比如「暖色复古胶片，字幕用宋体」。'
      }
      onClose={onClose}
      busy={Boolean(busy) && busy !== 'gen'}
      footer={
        busy === 'gen' ? (
          <button type="button" className="vwb-btn vwb-btn--sm vwb-btn--primary" onClick={onClose} data-autofocus>
            先关掉，做好再看
          </button>
        ) : draft ? (
          <>
            <button type="button" className="vwb-btn vwb-btn--sm vwb-btn--ghost" disabled={Boolean(busy)} onClick={discard}>
              放弃
            </button>
            <button type="button" className="vwb-btn vwb-btn--sm vwb-btn--primary" disabled={Boolean(busy)} onClick={() => save(confirmSave)}>
              {busy === 'save' ? '存入中…' : confirmSave ? '确定存入并换模板' : '存入模板库并选用'}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="vwb-btn vwb-btn--sm" disabled={Boolean(busy)} onClick={onBack}>
              返回模板库
            </button>
            <button type="button" className="vwb-btn vwb-btn--sm vwb-btn--primary" disabled={!text.trim() || Boolean(busy)} onClick={generate}>
              {busy === 'gen' ? '会话在做…' : '生成'}
            </button>
          </>
        )
      }
    >
      <div className="vwb-tpl-ai">
        {draft ? (
          <>
            <div className="vwb-tpl-ai-head">
              <strong>{draft.name}</strong>
              <Swatches style={style} />
              <span className="vwb-muted">
                {fontLabel(fonts, 'cn', style?.fonts?.cn)} · {fontLabel(fonts, 'en', style?.fonts?.en)}
              </span>
              {draft.summary ? <span className="vwb-tpl-summary">{draft.summary}</span> : null}
            </div>
            <div className="vwb-tpl-trials">
              {trials.map((trial) => (
                <figure className="vwb-tpl-trial" key={trial.key} data-state={trial.state}>
                  <div className="vwb-tpl-thumb">
                    {trial.state === 'ok' ? (
                      <img src={trial.url || api.mediaUrl(slug, trial.frameRel)} alt={`${trial.key} 试帧`} />
                    ) : trial.state === 'busy' ? (
                      <span className="vwb-muted">出帧中…</span>
                    ) : (
                      <span className="vwb-muted" title={trial.error}>
                        没出来
                      </span>
                    )}
                  </div>
                  <figcaption className="vwb-mono">@{trial.key}</figcaption>
                </figure>
              ))}
            </div>
            {draft.guidance ? <p className="vwb-tpl-guide-full">{draft.guidance}</p> : null}
            {fixes.length ? (
              <details className="vwb-tpl-fixes">
                <summary>自动纠正了 {fixes.length} 处</summary>
                <ul>
                  {fixes.map((fix, i) => (
                    <li key={i}>{fix}</li>
                  ))}
                </ul>
              </details>
            ) : null}
            {confirmSave ? <p className="vwb-tpl-confirm">分镜已定稿，存入后换模板会让成片画面变化；再点一次「确定存入并换模板」。</p> : null}
            <div className="vwb-tpl-ai-input">
              <input
                className="vwb-input"
                value={text}
                placeholder="再改一句，比如「字幕再大一点，背景别那么紫」"
                onChange={(event) => setText(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.isComposing) generate()
                }}
                disabled={Boolean(busy)}
              />
              <button type="button" className="vwb-btn vwb-btn--sm" disabled={!text.trim() || Boolean(busy)} onClick={generate}>
                {busy === 'gen' ? '改中…' : busy === 'trial' ? '出帧中…' : '再改'}
              </button>
            </div>
          </>
        ) : (
          <>
            <textarea
              className="vwb-input vwb-tpl-ai-text"
              rows={3}
              value={text}
              data-autofocus
              placeholder="想要什么感觉？配色、字体、氛围都可以说"
              onChange={(event) => setText(event.target.value)}
              disabled={Boolean(busy)}
            />
            <input
              className="vwb-input"
              value={refImage}
              placeholder="参考图路径（可选）"
              onChange={(event) => setRefImage(event.target.value)}
              disabled={Boolean(busy)}
            />
          </>
        )}
      </div>
    </Modal>
  )
}

export default TemplateChip
