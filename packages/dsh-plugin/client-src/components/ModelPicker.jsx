/**
 * 各环节的 AI 选择器（开哥 2026-12-09：「希望可以设置各个环节干活的 AI，就像默认对话可以选择工作的 AI 一样」）。
 *
 * 外形照 DSH 自己的模型选择器：一颗小 chip「模型名 · 推理等级 ▾」，点开是
 *  模型 ›（按提供方分组的列表，顶上一项「跟随 DSH 默认」）
 *  推理等级 ›（这个模型支持的档位）
 * 选了立即保存到工作台设置（settings.stageModels[stage]），下次进来还是它。
 *
 * 目录 + 各环节当前选择由 useStageModels() 统一拉一次，对话坞和设置页共用。
 */
import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import * as api from '../api.js'

let cache = null
let inflight = null
const listeners = new Set()

function publish(next) {
  cache = next
  for (const fn of listeners) fn(next)
}

// 选择序号：每次 choose +1。读目录要好几秒（逐模型探推理等级），慢的 GET 回来时若期间已换过，
// 就不拿它的 stageModels 覆盖刚选的（DS r18/r19：换模型/等级后 chip 跳回旧值）。
let seq = 0

/** 新目录里某模型推理等级没探到（偶发超时）而旧目录有，就沿用旧的，不让「推理等级」突然变灰。 */
function keepEfforts(next, prev) {
  if (!prev?.providers?.length) return next
  const old = new Map()
  for (const p of prev.providers) for (const m of p.models ?? []) if (m.efforts?.length) old.set(`${p.id}/${m.id}`, m.efforts)
  return {
    ...next,
    providers: (next.providers ?? []).map((p) => ({
      ...p,
      models: (p.models ?? []).map((m) => (m.efforts?.length ? m : { ...m, efforts: old.get(`${p.id}/${m.id}`) ?? m.efforts ?? [] })),
    })),
  }
}

async function load(force = false) {
  if (cache && !force) return cache
  if (inflight) return inflight
  const mySeq = seq
  inflight = api
    .getStageModels()
    .then((data) => {
      const stageModels = mySeq === seq ? data?.stageModels ?? {} : cache?.stageModels ?? {}
      const next = { catalog: keepEfforts(data?.catalog ?? { default: {}, providers: [] }, cache?.catalog), stageModels, error: '' }
      publish(next)
      return next
    })
    .catch((cause) => {
      const next = { catalog: cache?.catalog ?? { default: {}, providers: [] }, stageModels: cache?.stageModels ?? {}, error: String(cause?.message ?? cause) }
      publish(next)
      return next
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

/** 目录 + 各环节选择（全局一份）。 */
export function useStageModels() {
  const [state, setState] = useState(cache)
  useEffect(() => {
    listeners.add(setState)
    load().then(setState)
    return () => listeners.delete(setState)
  }, [])
  const choose = useCallback(async (stage, selection) => {
    seq += 1
    const mySeq = seq
    const data = await api.setStageModel(stage, selection)
    if (mySeq !== seq) return
    publish({ ...(cache ?? { catalog: { default: {}, providers: [] } }), stageModels: data?.stageModels ?? {}, error: '' })
  }, [])
  const reload = useCallback(() => load(true), [])
  return { state, choose, reload }
}

function findModel(catalog, provider, model) {
  const p = (catalog?.providers ?? []).find((item) => item.id === provider)
  return p?.models?.find((item) => item.id === model) ?? null
}

/** 「DeepSeek V4.1 Flash · Max」这样的显示名。 */
export function describeSelection(catalog, sel) {
  const def = catalog?.default ?? {}
  if (!sel) {
    const m = findModel(catalog, def.provider, def.model)
    return { name: m?.name ?? def.model ?? '默认模型', effort: '', isDefault: true }
  }
  const m = findModel(catalog, sel.provider, sel.model)
  const effortName = sel.effort ? m?.efforts?.find((e) => e.id === sel.effort)?.name ?? sel.effort : ''
  return { name: m?.name ?? sel.model, effort: effortName, isDefault: false }
}

/**
 * 受控用法（传 onChange）：只把选择交回调用方，不存设置——例如派单弹窗里「这次用哪个 AI」。
 *   value: undefined = 用 stage 的已存选择；null = 跟随 DSH 默认；{provider, model, effort}
 * @param {{stage: string, stageLabel?: string, placement?: 'up'|'down', disabled?: boolean, value?: object|null, onChange?: (sel: object|null) => void}} props
 */
export default function ModelPicker({ stage, stageLabel = '', placement = 'up', disabled = false, value, onChange }) {
  const { state, choose } = useStageModels()
  const controlled = typeof onChange === 'function'
  const [open, setOpen] = useState(false)
  const [panel, setPanel] = useState('root') // root | model | effort
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const rootRef = useRef(null)
  const [popStyle, setPopStyle] = useState(null)

  // 弹层用 fixed 定位贴着 chip 右缘，夹在视口内：对话坞有 overflow 裁切，绝对定位时左半边会被切掉（DS r18 截图）
  useLayoutEffect(() => {
    if (!open || !rootRef.current) return undefined
    const place = () => {
      const rect = rootRef.current.getBoundingClientRect()
      const width = Math.min(280, window.innerWidth - 16)
      const left = Math.max(8, Math.min(rect.right - width, window.innerWidth - width - 8))
      const style = { position: 'fixed', left, right: 'auto', width }
      if (placement === 'down') Object.assign(style, { top: rect.bottom + 6, bottom: 'auto', maxHeight: Math.max(160, Math.min(360, window.innerHeight - rect.bottom - 16)) })
      else Object.assign(style, { bottom: window.innerHeight - rect.top + 6, top: 'auto', maxHeight: Math.max(160, Math.min(360, rect.top - 16)) })
      setPopStyle(style)
    }
    place()
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, placement])

  useEffect(() => {
    if (!open) return undefined
    const onDown = (event) => {
      if (rootRef.current && !rootRef.current.contains(event.target)) setOpen(false)
    }
    const onKey = (event) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const catalog = state?.catalog ?? { default: {}, providers: [] }
  const sel = controlled && value !== undefined ? value : state?.stageModels?.[stage] ?? null
  const shown = describeSelection(catalog, sel)
  const current = sel ?? { provider: catalog.default?.provider, model: catalog.default?.model, effort: null }
  const currentModel = findModel(catalog, current.provider, current.model)
  const efforts = currentModel?.efforts ?? []

  const save = async (next) => {
    if (controlled) {
      onChange(next)
      setPanel('root')
      return
    }
    setSaving(true)
    setError('')
    try {
      await choose(stage, next)
      setPanel('root')
    } catch (cause) {
      setError(String(cause?.message ?? cause))
    } finally {
      setSaving(false)
    }
  }

  const providers = catalog.providers ?? []
  const many = providers.length > 1

  return (
    <div className="vwb-model-picker" ref={rootRef} data-open={open ? 'true' : 'false'}>
      <button
        type="button"
        className="vwb-model-chip"
        data-default={shown.isDefault ? 'true' : 'false'}
        onClick={() => {
          if (!open) load(true).catch(() => {})
          setOpen((v) => !v)
          setPanel('root')
        }}
        disabled={disabled}
        title={`${stageLabel || stage}这一步用的 AI${shown.isDefault ? '（跟随 DSH 默认）' : ''}`}
      >
        <span className="vwb-model-chip-name">{shown.name}</span>
        {shown.effort ? <span className="vwb-model-chip-effort">{shown.effort}</span> : null}
        {shown.isDefault ? <span className="vwb-model-chip-effort">默认</span> : null}
        <span className="vwb-model-chip-caret" aria-hidden="true">
          {open ? '▴' : '▾'}
        </span>
      </button>
      {open ? (
        <div className="vwb-model-pop" data-placement={placement} style={popStyle ?? undefined} role="dialog" aria-label={`${stageLabel || stage}用哪个 AI`}>
          {panel === 'root' ? (
            <>
              <p className="vwb-model-pop-title">「{stageLabel || stage}」用的 AI</p>
              <button type="button" className="vwb-model-row" onClick={() => setPanel('model')}>
                <span>模型</span>
                <span className="vwb-model-row-val">
                  {shown.name}
                  {shown.isDefault ? '（默认）' : ''} ›
                </span>
              </button>
              <button
                type="button"
                className="vwb-model-row"
                onClick={() => setPanel('effort')}
                disabled={efforts.length === 0}
                title={efforts.length === 0 ? '这个模型没有推理等级可选' : shown.isDefault ? '选了等级后，这一环节就固定用当前默认模型 + 这个等级' : ''}
              >
                <span>推理等级</span>
                <span className="vwb-model-row-val">{shown.effort || '自动'}{efforts.length > 0 ? ' ›' : ''}</span>
              </button>
              {!shown.isDefault ? (
                <button type="button" className="vwb-model-reset" onClick={() => save(null)} disabled={saving}>
                  恢复跟随 DSH 默认
                </button>
              ) : null}
              {state?.error ? <p className="vwb-model-err">读不到模型列表：{state.error}</p> : null}
              {error ? <p className="vwb-model-err">{error}</p> : null}
            </>
          ) : null}
          {panel === 'model' ? (
            <>
              <button type="button" className="vwb-model-back" onClick={() => setPanel('root')}>
                ‹ 模型
              </button>
              <div className="vwb-model-list">
                <button
                  type="button"
                  className="vwb-model-opt"
                  aria-pressed={shown.isDefault}
                  onClick={() => save(null)}
                  disabled={saving}
                >
                  跟随 DSH 默认
                  <span className="vwb-model-opt-sub">{describeSelection(catalog, null).name}</span>
                </button>
                {providers.map((p) => (
                  <div key={p.id} className="vwb-model-group">
                    {many ? <p className="vwb-model-group-name">{p.name}</p> : null}
                    {p.models.map((m) => {
                      const active = !shown.isDefault && sel?.provider === p.id && sel?.model === m.id
                      return (
                        <button
                          type="button"
                          key={`${p.id}/${m.id}`}
                          className="vwb-model-opt"
                          aria-pressed={active}
                          disabled={saving}
                          onClick={() => {
                            const keep = sel?.effort && m.efforts?.some((e) => e.id === sel.effort) ? sel.effort : null
                            save({ provider: p.id, model: m.id, effort: keep })
                          }}
                        >
                          {m.name}
                          {m.name !== m.id ? <span className="vwb-model-opt-sub">{m.id}</span> : null}
                        </button>
                      )
                    })}
                  </div>
                ))}
                {providers.length === 0 ? <p className="vwb-model-err">没有读到可选模型（需要在 DSH 里打开工作台）</p> : null}
              </div>
            </>
          ) : null}
          {panel === 'effort' ? (
            <>
              <button type="button" className="vwb-model-back" onClick={() => setPanel('root')}>
                ‹ 推理等级
              </button>
              <div className="vwb-model-list">
                <button
                  type="button"
                  className="vwb-model-opt"
                  aria-pressed={!sel?.effort}
                  disabled={saving}
                  onClick={() => save({ ...current, effort: null })}
                >
                  自动<span className="vwb-model-opt-sub">最快一档</span>
                </button>
                {efforts.map((e) => (
                  <button
                    type="button"
                    key={e.id}
                    className="vwb-model-opt"
                    aria-pressed={sel?.effort === e.id}
                    disabled={saving}
                    onClick={() => save({ ...current, effort: e.id })}
                  >
                    {e.name}
                  </button>
                ))}
              </div>
              <p className="vwb-model-note">等级越高越慢；高档最长等 290 秒。</p>
            </>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
