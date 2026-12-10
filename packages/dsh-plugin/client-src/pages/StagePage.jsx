/**
 * UI v2 · 阶段工作台（P1 / P1.1）：上方画布 + 底部对话坞（docs/UI-V2.md §1–§3）。
 *
 *  - 顶部 StageBar：6 个阶段 + 5 个关卡（定题 / 口播定稿 / 分镜定稿 / 预览通过 / 成片通过，
 *    关卡状态只认 GET /chat 的 gates）；通过按钮只调 POST /projects/<slug>/approve（人点）。
 *  - ④预览通过：GET /chat/progress 的 allPassed 全过才让点，点了进 ⑤出片。
 *  - 画布：按阶段渲染 `GET /chat?stage=` 的 refs.items（口播=句卡片，分镜=镜卡片，选题=字段卡片）；
 *    单击 / Ctrl·⌘ 多选 / Shift 连选 / 拖拽框选；选中项挂 @ 标签，变化写 `POST /chat/state`。
 *  - 底部 ChatDock：输入 + 消息流 + ```vwb-card / ```vwb-patch 渲染；补丁先 preview 再 apply；
 *    对话历史走 GET/POST chat/history + chat/message（刷新后仍在）。
 *  - 出片页复用 RearProgress（P4 占位）；成片确认页展示成片路径 + 「成片通过」（人点 approve）。
 *  - 版本：口播从 GET /copy 重读版本列表；切换版本沿用 POST /versions。
 */
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from '../components/Icons.jsx'
import StageBar, { GateAction } from '../components/StageBar.jsx'
import ChatDock from '../components/ChatDock.jsx'
import ProducePage from './ProducePage.jsx'
import FinalConfirm from './FinalConfirm.jsx'
import { derivePreviewProgress, shotStateLabel } from '../lib/preview-gate.js'
import { countNeedsReview, shotSayLabel } from '../lib/shot-flags.js'
import { readScriptVersions } from '../lib/script-versions.js'
import SelectionHint from '../components/SelectionHint.jsx'
import RearProgress from '../components/RearProgress.jsx'
import { ErrorPanel } from '../components/EmptyState.jsx'
import { PageLoading } from '../components/Skeleton.jsx'
import Modal from '../components/Modal.jsx'
import { TemplateChip } from '../components/TemplatePicker.jsx'
import ShotNotes from '../components/ShotNotes.jsx'
import ScriptExternalPanel from '../components/ScriptExternalPanel.jsx'
import ModelPicker from '../components/ModelPicker.jsx'
import { askConfirm } from '../components/AppConfirm.jsx'

/** 6 个界面阶段；chat = 后端 CHAT_STAGES 的键（成片确认复用 produce 的 refs）。 */
const UI_STAGES = [
  { key: 'topic', chat: 'topic', label: '选题', hint: '标准对话流：AI 给选题卡，你点「定题」才往下走' },
  { key: 'script', chat: 'script', label: '口播稿', hint: '每句一张卡；选中 @ 给 AI，只改这几句' },
  { key: 'storyboard', chat: 'storyboard', label: '分镜', heading: '画面草稿', hint: '画面草稿·成片时 AI 再导演：每镜只定内容骨架（台词/画面要点/素材/意图），仅供参考，不约束成片；批注写给导演' },
  { key: 'preview', chat: 'preview', label: '分镜预览', hint: '画面草稿·成片时 AI 再导演：逐镜卡（样帧 / 口播 / 字幕 / 时长），样帧是简单草稿画法，仅供参考' },
  { key: 'produce', chat: 'produce', label: '出片', hint: '配音 → 时间线 → 样片 → 终稿；样片=草稿动起来看节奏，终稿=AI 按制作包重新制作' },
  { key: 'final', chat: 'produce', label: '成片确认', hint: '成片通过 → 归档；只有人点才生效' },
]

/**
 * 5 个关卡（P1.1，键与后端 chat.gates 一致）：
 *  - stateId：人点通过时调 POST /projects/<slug>/approve 的阶段 id；
 *  - chatKey：读 chat.stages 里对应阶段状态（决定「等状态变化 / 待开哥确认」）；
 *  - preview：独立关卡，按钮只认 GET /chat/progress 的 allPassed。
 */
/** V3：每个阶段页标题栏下的一句话任务说明（这一页要你做什么）。 */
const STAGE_TASK = {
  topic: '和 AI 聊出选题卡，满意后点「定题」',
  script: '逐句看口播，要改就选中句子让 AI 改；满意后点「口播定稿」',
  storyboard: '逐镜看画面与口播对应；满意后点「分镜定稿」',
  preview: '逐镜看样帧，一镜一镜点通过；全过后点「预览通过」',
  produce: '配音 → 时间线 → 画面 → 合成，跑完去成片确认',
  final: '看成片和质检，没问题点「成片通过」',
}
const GATE_OF_STAGE = { topic: 'topic', script: 'script', storyboard: 'storyboard', preview: 'preview', final: 'film' }

const GATE_DEFS = [
  { key: 'topic', label: '定题', stateId: 'brief', chatKey: 'topic' },
  { key: 'script', label: '口播定稿', stateId: 'copy', chatKey: 'script' },
  { key: 'storyboard', label: '分镜定稿', stateId: 'storyboard', chatKey: 'storyboard' },
  { key: 'preview', label: '预览通过', stateId: '', chatKey: 'preview', preview: true },
  { key: 'film', label: '成片通过', stateId: 'qc', chatKey: 'produce' },
]

/** 后端 station/阶段状态 → 关卡展示状态。 */
function gateStateOf(passed, status, isPreview) {
  if (passed) return 'done'
  if (isPreview) return 'waiting'
  if (status === 'awaiting_confirm') return 'needs_review'
  if (status === 'active') return 'running'
  if (status === 'rejected') return 'failed'
  return 'todo'
}

const STAGE_BY_KEY = UI_STAGES.reduce((acc, item) => {
  acc[item.key] = item
  return acc
}, {})

const TOPIC_LABEL = {
  title: '标题',
  audience: '受众',
  hook: '钩子',
  claim: '论点',
  structure: '结构',
  app: '片尾 App',
  style: '语言风格',
}

/** 从 GET /projects/<slug> 的阶段状态推「进项目该去哪个阶段」（UI-V2 §4）。 */
function deriveUiStage(project) {
  const next = project?.nextStage?.id ?? ''
  if (next === 'brief') return 'topic'
  if (next === 'copy') return 'script'
  if (next === 'storyboard') return 'storyboard'
  if (next === 'asset-spec' || next === 'scaffold') return 'preview'
  if (['voice', 'timeline', 'compose', 'contact-sheet', 'render', 'mux', 'qc'].includes(next)) {
    return 'produce'
  }
  return 'final'
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

/**
 * 句 / 镜 / 选题字段卡。
 *
 *  - 口播句：文字 + 估时（**服务端唯一口径**：refs.items[].seconds，来自 core S02 checkCopy，前端不再自算公式）；
 *  - 镜卡：key、口播句、画面、素材、时长；素材空 / demo- / new- 开头标「需新做素材」；
 *    `needsReview` 命中（本页从 lastPatch 或对话历史算出来）才标「需重看」，其它镜不动；
 *  - 内联编辑：口播句「改字」、镜「改画面」，都保存 `onInlineSave` → POST /chat/apply（单条补丁），
 *    失败把服务端原文红字显示，成功由调用方刷新 refs 并给出新版本号。
 */
function RefCard({ item, index, stage, version, selected, onSelect, onInlineSave, slug, pushToast, frameState }) {
  const kind = stage === 'storyboard' || stage === 'preview' ? 'shot' : stage === 'topic' ? 'field' : 'line'
  const label = kind === 'field' ? TOPIC_LABEL[item.id] ?? item.label ?? item.id : item.label ?? item.id
  const silent = Number(item.silent)
  const [editing, setEditing] = React.useState(false)
  const [draft, setDraft] = React.useState(String(item.text ?? ''))
  const [saving, setSaving] = React.useState(false)
  const [saveError, setSaveError] = React.useState('')
  React.useEffect(() => {
    setDraft(String(item.text ?? ''))
  }, [item.text])
  const kindAllowsEdit =
    Boolean(onInlineSave) &&
    ((stage === 'script' && kind === 'line') || (stage === 'storyboard' && kind === 'shot') || (stage === 'topic' && kind === 'field'))
  const editLabel = kind === 'shot' ? '改画面' : kind === 'field' ? '✎ 改' : '改字'
  const editAria = kind === 'shot' ? '内联改画面' : kind === 'field' ? `直接改${label}` : '内联改字'
  const lineProblems = Array.isArray(item.problems) ? item.problems : []
  const assetText = String(item.asset ?? '').trim()
  const needsNewAsset = kind === 'shot' && (assetText === '' || /^(demo-|new-)/i.test(assetText))
  const shotSeconds = Number(item.seconds)
  const [specOpen, setSpecOpen] = React.useState(false)
  // 「改」按钮放在选中浮条里（SelectionHint），点它会往这张卡派发 vwb-edit 事件
  const cardRef = React.useRef(null)
  React.useEffect(() => {
    const el = cardRef.current
    if (!el || !kindAllowsEdit) return undefined
    const open = () => setEditing(true)
    el.addEventListener('vwb-edit', open)
    return () => el.removeEventListener('vwb-edit', open)
  }, [kindAllowsEdit])
  const commit = async () => {
    setSaving(true)
    setSaveError('')
    try {
      const result = await onInlineSave(item, draft, kind === 'shot' ? 'storyboard' : kind === 'field' ? 'topic' : 'script')
      if (result?.ok) {
        setEditing(false)
      } else {
        setSaveError((result?.problems ?? []).join('；') || result?.error || '保存失败')
      }
    } finally {
      setSaving(false)
    }
  }
  return (
    <article
      ref={cardRef}
      className="vwb-ref-card"
      data-vwb-ref={item.id}
      data-editable={kindAllowsEdit && !editing ? 'true' : 'false'}
      data-edit-label={editLabel}
      data-kind={kind}
      data-selected={selected ? 'true' : 'false'}
      data-stage={stage}
      data-needs-review={kind === 'shot' && item.needsReview ? 'true' : 'false'}
      data-problem={lineProblems.length > 0 ? 'true' : 'false'}
      role="option"
      aria-selected={selected}
      tabIndex={0}
      onClick={(event) => onSelect(event, item, index)}
      onDoubleClick={(event) => {
        if (kind === 'field' && kindAllowsEdit && !editing) {
          event.stopPropagation()
          setEditing(true)
        }
      }}
      onKeyDown={(event) => {
        if (editing) return
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onSelect(event, item, index)
        }
      }}
    >
      <header className="vwb-ref-card-head">
        <span className="vwb-ref-card-no" aria-hidden="true">
          {String(index + 1).padStart(2, '0')}
        </span>
        <span className="vwb-ref-card-title">{label}</span>
        {silent > 0 ? <span className="vwb-chip">静音 {silent} s</span> : null}
        {kind === 'shot' && item.needsReview ? (
          <span className="vwb-chip vwb-chip--need" title="上游改过引用这一镜的口播句（命中才标黄）">
            需重看
          </span>
        ) : null}
        {needsNewAsset ? (
          <span className="vwb-chip vwb-chip--warn" title="素材为空或 demo-/new- 前缀：这一镜的素材还没做">
            需新做素材
          </span>
        ) : null}
        {item.version && item.version !== version ? (
          <span className="vwb-ref-card-version vwb-mono" title="这一条的版本和整份不同">
            {item.version}
          </span>
        ) : null}
        {kind === 'shot' && String(item.notes ?? '').trim() ? (
          <span className="vwb-ref-card-memo" title={`批注：${item.notes}`} aria-label="有批注">✎</span>
        ) : null}
        <code className="vwb-ref-card-id">@{item.id}</code>
      </header>

      {editing ? (
        <div className="vwb-inline-edit" onClick={(event) => event.stopPropagation()}>
          <textarea
            className="vwb-textarea"
            rows={kind === 'field' ? Math.min(8, Math.max(3, Math.ceil(String(draft).length / 22))) : 3}
            value={draft}
            autoFocus
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              event.stopPropagation()
              if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                event.preventDefault()
                commit()
              } else if (event.key === 'Escape') {
                setEditing(false)
                setDraft(String(item.text ?? ''))
                setSaveError('')
              }
            }}
            aria-label={editAria}
          />
          <div className="vwb-inline-actions">
            <button type="button" className="vwb-btn vwb-btn--xs" onClick={commit} disabled={saving}>
              {saving ? '保存中…' : '保存'}
            </button>
            <button
              type="button"
              className="vwb-btn vwb-btn--xs"
              onClick={() => {
                setEditing(false)
                setDraft(String(item.text ?? ''))
                setSaveError('')
              }}
              disabled={saving}
            >
              取消
            </button>
            {saveError ? <span className="vwb-inline-error">{saveError}</span> : null}
          </div>
          <span className="vwb-muted vwb-inline-note">
            {kind === 'field'
              ? '只改这一项，其余不动；Ctrl+Enter 保存，Esc 取消。'
              : '保存走 POST /chat/apply：服务端校验 before 与当前文本一致，成功才生成新版本。'}
          </span>
        </div>
      ) : kind === 'shot' ? (
        <>
          {stage === 'storyboard' && slug ? (
            item.frameRel ? (
              <figure className="vwb-preview-frame vwb-shot-frame" data-has-frame="true">
                <a className="vwb-preview-frame-link" href={api.mediaUrl(slug, item.frameRel)} target="_blank" rel="noreferrer" title="点开看原图">
                  <img className="vwb-preview-frame-img vwb-shot-frame-img" src={api.mediaUrl(slug, item.frameRel)} alt={`${item.id} 的草稿图`} loading="lazy" />
                </a>
              </figure>
            ) : (
              <div className="vwb-preview-frame vwb-shot-frame" data-empty="true">
                <span className="vwb-preview-frame-empty">
                  {frameState?.error ? `草稿图没出来：${frameState.error}` : frameState?.busy ? '草稿图生成中…' : '等待生成草稿图'}
                </span>
              </div>
            )
          ) : null}
          {item.sayChanged ? (
            <p className="vwb-ref-card-say vwb-ref-card-say--changed">
              <span className="vwb-ref-card-tag">口播已变</span>
              <s className="vwb-muted">{item.sayOld}</s>
              <span> → {item.say}</span>
            </p>
          ) : (
            <p className="vwb-ref-card-say">
              <span className="vwb-ref-card-tag">口播</span>
              {item.say || <span className="vwb-muted">（这一镜没有口播句）</span>}
            </p>
          )}
          <p className="vwb-ref-card-text">
            <span className="vwb-ref-card-tag">画面</span>
            <span className="vwb-ref-card-picture" data-clamped={stage === 'storyboard' && !specOpen ? 'true' : 'false'}>
              {item.text || <span className="vwb-muted">（还没有画面描述）</span>}
            </span>
            {stage === 'storyboard' && String(item.text ?? '').length > 60 ? (
              <button
                type="button"
                className="vwb-btn vwb-btn--ghost vwb-btn--xs"
                onClick={(event) => {
                  event.stopPropagation()
                  setSpecOpen((open) => !open)
                }}
              >
                {specOpen ? '收起规格' : '展开给渲染机的规格'}
              </button>
            ) : null}
          </p>
          <p className="vwb-ref-card-meta">
            <span className="vwb-ref-card-tag">素材</span>
            {assetText ? <code>{assetText}</code> : <span className="vwb-muted">（缺，需新做）</span>}
            <span className="vwb-ref-card-tag">时长</span>
            {Number.isFinite(shotSeconds) && shotSeconds > 0 ? (
              <span className="vwb-mono">{item.secondsEstimated ? `约 ${shotSeconds} s` : `${shotSeconds} s`}</span>
            ) : (
              <span className="vwb-muted">（还没口播）</span>
            )}
          </p>
          {item.actual && String(item.actual.text ?? '').trim() ? (
            <div className="vwb-ref-card-actual" title={`样片 ${item.actual.version} 里 AI 导演实际做的画面`}>
              <span className="vwb-ref-card-tag vwb-ref-card-tag--actual">样片里</span>
              <span className="vwb-ref-card-actual-text">{item.actual.text}</span>
              {stage === 'storyboard' && onInlineSave && String(item.actual.text).trim() !== String(item.text ?? '').trim() ? (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--ghost vwb-btn--xs"
                  title="把样片里的画面写进这一镜的画面描述（出新版，可回退）"
                  onClick={async (event) => {
                    event.stopPropagation()
                    const result = await onInlineSave(item, item.actual.text, 'storyboard')
                    if (!result?.ok) pushToast?.((result?.problems ?? []).join('；') || '没写进去', 'err')
                  }}
                >
                  用作画面
                </button>
              ) : null}
            </div>
          ) : null}
          {slug ? <ShotNotes slug={slug} item={item} pushToast={pushToast} /> : null}
        </>
      ) : (
        <p className="vwb-ref-card-text">
          {item.text || <span className="vwb-muted">（空，等 AI 或你补）</span>}
          {kind === 'line' &&
          silent <= 0 &&
          Number.isFinite(Number(item.seconds)) &&
          Number(item.seconds) > 0 ? (
            <span className="vwb-ref-card-est" title="服务端 core S02 checkCopy 的逐句估时（前端不自算）">
              {' '}
              ≈ {Number(item.seconds).toFixed(1)} s
            </span>
          ) : null}
          {lineProblems.length > 0 ? (
            <span className="vwb-inline-error"> {lineProblems.join('；')}</span>
          ) : null}
        </p>
      )}
    </article>
  )
}

/**
 * 口播稿总估时条：**只读服务端 refs.metrics**（core S02 checkCopy 的唯一口径：
 * estimatedSeconds / maxSec），前端不自写公式、不出现第二套数字。
 * 进度条宽度 = estimatedSeconds / maxSec；≤ maxSec 绿、> maxSec 红。
 */
/** P3 分镜预览：逐镜卡（样帧 / 口播 / 字幕 / 时长）+ 逐镜通过/要改 + 进度条。 */
/** 素材状态 → chip 文案与色调（缺素材 / 已投放待刷新 / 已到素材）。 */
const MATERIAL_CHIP = {
  missing: { text: '缺素材', tone: '' },
  inbox: { text: '已投放待刷新', tone: 'vwb-chip--warn' },
  stale: { text: '有更新待刷新', tone: 'vwb-chip--warn' },
  ready: { text: '已到素材', tone: 'vwb-chip--ok' },
}

async function copyText(text) {
  try {
    if (navigator?.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* 退回老办法 */
  }
  try {
    const area = document.createElement('textarea')
    area.value = text
    area.setAttribute('readonly', '')
    area.style.position = 'fixed'
    area.style.opacity = '0'
    document.body.appendChild(area)
    area.select()
    const ok = document.execCommand('copy')
    area.remove()
    return ok
  } catch {
    return false
  }
}

function downloadText(name, text) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.appendChild(link)
  link.click()
  link.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 素材清单弹窗：Markdown 原文 + 复制 / 下载 + 投放路径。 */
function MaterialListModal({ data, onClose, pushToast }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    const ok = await copyText(data.markdown)
    setCopied(ok)
    pushToast?.(ok ? '清单已复制，可以直接发给别的 agent' : '复制没成功，手动全选复制一下', ok ? 'ok' : 'warn')
  }
  return (
    <Modal
      title={data.title}
      description="做好按这个命名放进投放目录，回来点「刷新素材」就会导入。"
      onClose={onClose}
      footer={
        <>
          {data.download ? (
            <button type="button" className="vwb-btn vwb-btn--sm" onClick={() => downloadText(data.download, data.markdown)}>
              下载 .md
            </button>
          ) : null}
          <button type="button" className="vwb-btn vwb-btn--sm" onClick={onClose}>
            关闭
          </button>
          <button type="button" className="vwb-btn vwb-btn--sm vwb-btn--primary" data-autofocus onClick={copy}>
            {copied ? '已复制 ✓' : '复制'}
          </button>
        </>
      }
    >
      <div className="vwb-materials-modal">
        <p className="vwb-materials-path">
          <span className="vwb-ref-card-tag">投放到</span>
          <code className="vwb-mono">{data.inboxDir}</code>
        </p>
        <textarea className="vwb-textarea vwb-materials-md" readOnly value={data.markdown} rows={16} onFocus={(event) => event.target.select()} />
      </div>
    </Modal>
  )
}

/** 派给 PoseHub 的确认框：这一单做哪几镜、用哪个 AI（只管这一单，不改别的环节）、守什么规矩。 */
let lastPoseHubRoute // 这次打开页面里上一单选的 AI，下一单默认沿用
function PoseHubDispatchModal({ ask, busy, onConfirm, onClose }) {
  const [route, setRoute] = useState(lastPoseHubRoute)
  const [error, setError] = useState('')
  const go = async () => {
    setError('')
    try {
      lastPoseHubRoute = route
      await onConfirm(route)
    } catch (cause) {
      setError(String(cause?.message ?? cause))
    }
  }
  return (
    <Modal
      title={`派给 PoseHub 做 ${ask.keys.length} 镜素材`}
      description="在 PoseHub 目录开一个 DSH 会话，基于 PoseHub 已有的动作做素材。"
      onClose={onClose}
      busy={busy}
      footer={
        <>
          <button type="button" className="vwb-btn vwb-btn--sm" onClick={onClose} disabled={busy}>
            先不
          </button>
          <button type="button" className="vwb-btn vwb-btn--sm vwb-btn--primary" onClick={go} disabled={busy} data-autofocus>
            {busy ? '派单中…' : '派单'}
          </button>
        </>
      }
    >
      <div className="vwb-posehub-ask">
        <div className="vwb-posehub-ask-row">
          <span className="vwb-posehub-ask-label">做哪几镜</span>
          <span className="vwb-posehub-ask-keys">
            {ask.keys.map((k) => (
              <code key={k} className="vwb-mono">{k}</code>
            ))}
          </span>
        </div>
        <div className="vwb-posehub-ask-row">
          <span className="vwb-posehub-ask-label">这一单用的 AI</span>
          <ModelPicker stage="posehub" stageLabel="这一单" placement="down" disabled={busy} value={route} onChange={setRoute} />
        </div>
        <ul className="vwb-posehub-ask-rules">
          <li>PoseHub 已有的东西一点不改</li>
          <li>新增素材只存独立分支，不合主线、不上传</li>
        </ul>
        {error ? (
          <p className="vwb-dialog-error" role="alert">
            派单失败：{error}
          </p>
        ) : null}
      </div>
    </Modal>
  )
}

function PreviewPanel({ slug, items, progress, busyKey, onPass, onReject, onWithdraw, onAskAi, onFrameReady, pushToast }) {
  const derived = derivePreviewProgress(progress)
  const [rejecting, setRejecting] = useState('')
  const [rejectNote, setRejectNote] = useState('')
  const [frameBusy, setFrameBusy] = useState('')
  const [frameError, setFrameError] = useState({})
  const [frameNote, setFrameNote] = useState({})
  const [frameEstimated, setFrameEstimated] = useState({})
  const [materials, setMaterials] = useState({})
  const [materialsError, setMaterialsError] = useState('')
  const [materialBusy, setMaterialBusy] = useState('')
  const [materialModal, setMaterialModal] = useState(null)
  const [frameTick, setFrameTick] = useState({})
  const [specOpen, setSpecOpen] = useState({})
  // 开哥 12-10：进预览页就自动给没图的镜出草稿图（只走草稿帧，不排整片渲染），每镜每次进页只试一次
  const autoTried = useRef(new Set())
  useEffect(() => {
    if (!slug) return undefined
    const missing = items.filter((item) => item?.id && !item.frameRel && !autoTried.current.has(`${slug}:${item.id}`))
    if (!missing.length) return undefined
    let cancelled = false
    ;(async () => {
      let made = 0
      for (const item of missing) {
        if (cancelled) break
        autoTried.current.add(`${slug}:${item.id}`)
        setFrameBusy(item.id)
        try {
          const result = await api.renderPreviewFrame(slug, item.id, { draftOnly: true })
          if (result?.frameRel) {
            made += 1
            setFrameEstimated((previous) => ({ ...previous, [item.id]: true }))
          } else if (result?.error) setFrameError((previous) => ({ ...previous, [item.id]: result.error }))
        } catch (cause) {
          setFrameError((previous) => ({ ...previous, [item.id]: messageOf(cause) }))
        }
      }
      setFrameBusy('')
      if (!cancelled && made) onFrameReady?.({})
    })()
    return () => {
      cancelled = true
    }
  }, [slug, items, onFrameReady])

  /** 素材状态（每镜一个槽，按 materials/inbox 与已导入记录算）。 */
  const loadMaterials = useCallback(async () => {
    if (!slug) return
    try {
      const result = await api.getMaterials(slug)
      const next = {}
      for (const shot of result?.list?.shots ?? []) next[shot.key] = shot
      setMaterials(next)
      setMaterialsError('')
    } catch (cause) {
      setMaterialsError(messageOf(cause))
    }
  }, [slug])

  useEffect(() => {
    loadMaterials()
  }, [loadMaterials, items.length])

  const openMaterialList = useCallback(
    async (key = '') => {
      if (!slug || materialBusy) return
      setMaterialBusy(key ? 'list:' + key : 'list:*')
      try {
        const result = await api.getMaterials(slug, key)
        setMaterialModal({
          title: key ? `@${key} 素材制作清单` : '全部素材制作清单',
          markdown: String(result?.markdown ?? ''),
          inboxDir: String(result?.list?.inboxDir ?? ''),
          download: key ? '' : `素材清单-${slug}.md`,
        })
      } catch (cause) {
        pushToast?.('清单没拿到：' + messageOf(cause), 'bad')
      } finally {
        setMaterialBusy('')
      }
    },
    [materialBusy, pushToast, slug],
  )

  /** 派给 PoseHub 做素材（开哥 12-10）：key 空 = 所有缺素材的镜。先弹工作台自己的确认框，框里临时选这一单用的 AI。 */
  const [poseHubAsk, setPoseHubAsk] = useState(null) // { key, keys: ['@a', ...] }
  const dispatchPoseHubFor = useCallback(
    (key = '') => {
      if (!slug || materialBusy) return
      const missing = Object.values(materials).filter((shot) => shot.status === 'missing').map((shot) => '@' + shot.key)
      if (!key && missing.length === 0) {
        pushToast?.('没有缺素材的镜', 'warn')
        return
      }
      setPoseHubAsk({ key, keys: key ? ['@' + key] : missing })
    },
    [materialBusy, materials, pushToast, slug],
  )
  const confirmPoseHub = useCallback(
    async (route) => {
      const ask = poseHubAsk
      if (!ask) return
      setMaterialBusy(ask.key ? 'posehub:' + ask.key : 'posehub:*')
      try {
        const result = await api.dispatchPoseHub(slug, ask.key ? [ask.key] : [], route)
        pushToast?.(result?.message ?? '已派给 PoseHub', 'ok')
        setPoseHubAsk(null)
      } catch (cause) {
        throw new Error(messageOf(cause))
      } finally {
        setMaterialBusy('')
      }
    },
    [poseHubAsk, pushToast, slug],
  )

  const refreshMaterialsFor = useCallback(
    async (key = '') => {
      if (!slug || materialBusy) return
      setMaterialBusy(key ? 'refresh:' + key : 'refresh:*')
      try {
        const result = await api.refreshMaterials(slug, key)
        const redone = (result?.frames ?? []).filter((entry) => entry.frameRel).map((entry) => entry.key)
        if (redone.length) {
          const now = Date.now()
          setFrameTick((previous) => ({ ...previous, ...Object.fromEntries(redone.map((k) => [k, now])) }))
        }
        const failed = (result?.results ?? []).some((entry) => entry.result === 'error')
        pushToast?.((key ? `@${key} ` : '') + (result?.message ?? '刷新完了'), failed ? 'warn' : 'ok')
        await loadMaterials()
        onFrameReady?.(result)
      } catch (cause) {
        pushToast?.('刷新素材失败：' + messageOf(cause), 'bad')
      } finally {
        setMaterialBusy('')
      }
    },
    [loadMaterials, materialBusy, onFrameReady, pushToast, slug],
  )

  /** 生成样帧：Host 逐镜引擎 → 成片抽帧 → 现有渲染队列；成功由父级刷新卡片。 */
  const generateFrame = useCallback(
    async (item) => {
      if (!slug || !item || frameBusy) return
      setFrameBusy(item.id)
      setFrameError((previous) => ({ ...previous, [item.id]: '' }))
      setFrameNote((previous) => ({ ...previous, [item.id]: '' }))
      try {
        const result = await api.renderPreviewFrame(slug, item.id)
        if (result?.frameRel) {
          if (result.estimated === true) setFrameEstimated((previous) => ({ ...previous, [item.id]: true }))
          pushToast?.(`已生成 @${item.id} 样帧：${result.message ?? result.frameRel}`, 'ok')
          onFrameReady?.(result)
        } else {
          setFrameNote((previous) => ({ ...previous, [item.id]: result?.message ?? '已入队，等渲完再刷新。' }))
          onFrameReady?.(result)
        }
      } catch (cause) {
        setFrameError((previous) => ({ ...previous, [item.id]: messageOf(cause) }))
      } finally {
        setFrameBusy('')
      }
    },
    [frameBusy, onFrameReady, pushToast, slug],
  )

  const frameSrc = (item) => {
    const url = api.mediaUrl(slug, item.frameRel)
    const tick = frameTick[item.id]
    return tick && url.includes('?') ? `${url}&t=${tick}` : url
  }

  const submitReject = useCallback(
    async (item) => {
      await onReject?.(item, rejectNote.trim())
      setRejecting('')
      setRejectNote('')
    },
    [onReject, rejectNote],
  )

  return (
    <div className="vwb-preview-page">
      <div className="vwb-estbar" data-tone={derived.allPassed ? 'ok' : 'progress'} aria-label="逐镜预览进度">
        <div className="vwb-estbar-head">
          <span>逐镜通过</span>
          <span className="vwb-mono vwb-preview-count">{derived.label}</span>
          <span className="vwb-muted">
            {derived.total === 0
              ? '还没有分镜：先去「分镜」页产出分镜'
              : derived.allPassed
                ? '✓ 全部通过，可以点「预览通过」'
                : `还差 ${derived.pending} 镜，全部通过后「预览通过」才可点`}
          </span>
        </div>
        <div className="vwb-estbar-track">
          <div
            className="vwb-estbar-fill"
            style={{ width: (derived.total ? Math.round((derived.passed / derived.total) * 100) : 0) + '%' }}
          />
        </div>
      </div>
      <div className="vwb-materials-bar" aria-label="分镜素材">
        <span className="vwb-materials-bar-label">素材</span>
        <span className="vwb-muted vwb-materials-bar-sum">
          {materialsError
            ? '素材状态没读到：' + materialsError
            : (() => {
                const all = Object.values(materials)
                const ready = all.filter((shot) => shot.status === 'ready').length
                const waiting = all.filter((shot) => shot.status === 'inbox' || shot.status === 'stale').length
                return all.length ? `已到 ${ready}/${all.length}${waiting ? ` · ${waiting} 镜待刷新` : ''}` : '还没有分镜'
              })()}
        </span>
        <button type="button" className="vwb-btn vwb-btn--xs" disabled={Boolean(materialBusy)} onClick={() => openMaterialList('')} title="每镜要什么素材、放哪、叫什么；可复制发给别的 agent，或下载 .md">
          {materialBusy === 'list:*' ? '整理中…' : '导出全部素材清单'}
        </button>
        <button type="button" className="vwb-btn vwb-btn--xs" disabled={Boolean(materialBusy)} onClick={() => refreshMaterialsFor('')} title="扫投放目录，把新放的素材导入">
          {materialBusy === 'refresh:*' ? '刷新中…' : '全部刷新'}
        </button>
        <span className="vwb-materials-bar-posehub">
          <button type="button" className="vwb-btn vwb-btn--xs vwb-btn--primary" disabled={Boolean(materialBusy)} onClick={() => dispatchPoseHubFor('')} title="在 PoseHub 目录开 DSH 会话，基于 PoseHub 已有动作把缺的素材做出来">
            {materialBusy === 'posehub:*' ? '派单中…' : '缺的派给 PoseHub'}
          </button>
        </span>
      </div>
      {poseHubAsk ? <PoseHubDispatchModal ask={poseHubAsk} busy={materialBusy.startsWith('posehub:')} onConfirm={confirmPoseHub} onClose={() => setPoseHubAsk(null)} /> : null}
      {materialModal ? <MaterialListModal data={materialModal} onClose={() => setMaterialModal(null)} pushToast={pushToast} /> : null}
      <div className="vwb-v2-grid" role="list" aria-label="逐镜检查">
        {items.map((item, index) => {
          const shot = progress?.shots?.[item.id] ?? null
          const state = shot?.ok === true ? 'pass' : shot?.ok === false ? 'reject' : 'pending'
          const reason = state === 'reject' ? String(shot?.note ?? '').trim() : ''
          const caption = shotSayLabel(item).silent ? '（静音）' : String(item.say ?? '').replace(/[|^]/g, '').trim()
          const busy = busyKey === item.id
          const material = materials[item.id] ?? null
          const materialChip = MATERIAL_CHIP[material?.status] ?? null
          return (
            <article className="vwb-ref-card vwb-preview-card" data-state={state} data-vwb-ref={item.id} key={item.id}>
              <header className="vwb-ref-card-head">
                <span className="vwb-ref-card-no">{String(index + 1).padStart(2, '0')}</span>
                <code className="vwb-ref-card-id">@{item.id}</code>
                <span className={'vwb-chip ' + (state === 'pass' ? 'vwb-chip--ok' : state === 'reject' ? 'vwb-chip--warn' : '')}>
                  {state === 'pass' ? '已通过 ✓' : shotStateLabel(shot)}
                </span>
                {item.id === 'tag' ? <span className="vwb-chip">片尾 Tag</span> : null}
                {frameEstimated[item.id] ? <span className="vwb-chip vwb-chip--warn">估算位置</span> : null}
                {Number(item.seconds) > 0 ? <span className="vwb-muted">{Number(item.seconds).toFixed(1)} s</span> : null}
                {String(item.notes ?? '').trim() ? <span className="vwb-ref-card-memo" title={`批注：${item.notes}`} aria-label="有批注">✎</span> : null}
              </header>

              {item.frameRel ? (
                <>
                  <figure className="vwb-preview-frame" data-has-frame="true">
                    <a className="vwb-preview-frame-link" href={frameSrc(item)} target="_blank" rel="noreferrer" title="点开看原图">
                      <img
                        className="vwb-preview-frame-img"
                        src={frameSrc(item)}
                        alt={`${item.id} 的关键帧 / 样帧`}
                        loading="lazy"
                      />
                    </a>
                    {frameNote[item.id] ? <figcaption className="vwb-muted vwb-preview-frame-note">{frameNote[item.id]}</figcaption> : null}
                  </figure>
                </>
              ) : (
                <div className="vwb-preview-frame" data-empty="true">
                  <span className="vwb-preview-frame-empty">未生成样帧</span>
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--xs"
                    disabled={frameBusy === item.id}
                    onClick={() => generateFrame(item)}
                    aria-label={`生成 @${item.id} 的样帧`}
                    title="配音前按分镜秒数出草稿样帧；配音、镜头数据生成后出正式帧"
                  >
                    {frameBusy === item.id ? '生成中…' : '生成样帧'}
                  </button>
                  {frameError[item.id] ? <span className="vwb-inline-error">{frameError[item.id]}</span> : null}
                  {!frameError[item.id] && frameNote[item.id] ? (
                    <span className="vwb-muted vwb-preview-frame-note">{frameNote[item.id]}</span>
                  ) : null}
                </div>
              )}

              <p className="vwb-ref-card-say">
                <span className="vwb-ref-card-tag">口播</span>
                {shotSayLabel(item).text}
              </p>
              <p className="vwb-ref-card-text">
                <span className="vwb-ref-card-tag">画面</span>
                <span className="vwb-ref-card-picture" data-clamped={specOpen[item.id] ? 'false' : 'true'}>{item.text || '（无画面描述）'}</span>
                {String(item.text ?? '').length > 60 ? (
                  <button type="button" className="vwb-btn vwb-btn--ghost vwb-btn--xs" onClick={() => setSpecOpen((previous) => ({ ...previous, [item.id]: !previous[item.id] }))}>
                    {specOpen[item.id] ? '收起规格' : '展开给渲染机的规格'}
                  </button>
                ) : null}
              </p>
              <div className="vwb-material-row" data-status={material?.status ?? 'unknown'}>
                <span className="vwb-ref-card-tag">素材</span>
                {materialChip ? <span className={'vwb-chip ' + materialChip.tone}>{materialChip.text}</span> : <span className="vwb-muted">—</span>}
                {material?.delivered && material.status !== 'ready' ? (
                  <span className="vwb-muted vwb-material-file" title={material.delivered.name}>{material.delivered.name}</span>
                ) : null}
                <span className="vwb-material-actions">
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--xs"
                    disabled={Boolean(materialBusy)}
                    onClick={() => openMaterialList(item.id)}
                    aria-label={`@${item.id} 素材制作清单`}
                  >
                    {materialBusy === 'list:' + item.id ? '整理中…' : '制作清单'}
                  </button>
                  <button
                    type="button"
                    className="vwb-btn vwb-btn--xs"
                    disabled={Boolean(materialBusy)}
                    onClick={() => refreshMaterialsFor(item.id)}
                    aria-label={`刷新 @${item.id} 的素材`}
                  >
                    {materialBusy === 'refresh:' + item.id ? '刷新中…' : '刷新素材'}
                  </button>
                  {material?.status === 'missing' ? (
                    <button
                      type="button"
                      className="vwb-btn vwb-btn--xs"
                      disabled={Boolean(materialBusy)}
                      onClick={() => dispatchPoseHubFor(item.id)}
                      aria-label={`@${item.id} 派给 PoseHub 做`}
                    >
                      {materialBusy === 'posehub:' + item.id ? '派单中…' : '派给 PoseHub'}
                    </button>
                  ) : null}
                </span>
              </div>
              {caption && caption !== String(shotSayLabel(item).text ?? '').trim() ? (
                <p className="vwb-ref-card-meta">
                  <span className="vwb-ref-card-tag">字幕</span>
                  {caption}
                </p>
              ) : null}
              {state === 'reject' ? (
                <p className="vwb-preview-reason">
                  <span className="vwb-ref-card-tag">要改原因</span>
                  {reason || '（没写原因，点「@ 给 AI 改」补一句哪里不对）'}
                </p>
              ) : null}

              {rejecting === item.id ? (
                <div className="vwb-inline-edit">
                  <textarea
                    className="vwb-textarea"
                    rows={2}
                    placeholder="哪里不对？写清楚（会存进 preview-state，并一起交给 AI）"
                    value={rejectNote}
                    onChange={(event) => setRejectNote(event.target.value)}
                    autoFocus
                  />
                  <div className="vwb-inline-actions">
                    <button type="button" className="vwb-btn vwb-btn--xs vwb-btn--primary" disabled={busy} onClick={() => submitReject(item)}>
                      提交要改
                    </button>
                    <button type="button" className="vwb-btn vwb-btn--xs" onClick={() => setRejecting('')}>
                      取消
                    </button>
                  </div>
                </div>
              ) : (
                <div className="vwb-inline-actions">
                  {state === 'pass' ? (
                    <>
                      <button type="button" className="vwb-btn vwb-btn--xs" disabled={busy} onClick={() => onWithdraw?.(item)}>
                        撤回
                      </button>
                    </>
                  ) : state === 'reject' ? (
                    <>
                      <button type="button" className="vwb-btn vwb-btn--xs" disabled={busy} onClick={() => onPass?.(item)}>
                        重新通过
                      </button>
                      <button
                        type="button"
                        className="vwb-btn vwb-btn--xs"
                        onClick={() => onAskAi?.(item)}
                        title="把这一镜放进对话坞引用（@id），直接在下面说要改什么"
                      >
                        @ 给 AI 改
                      </button>
                    </>
                  ) : (
                    <>
                      <button type="button" className="vwb-btn vwb-btn--xs" disabled={busy} onClick={() => onPass?.(item)}>
                        通过
                      </button>
                      <button
                        type="button"
                        className="vwb-btn vwb-btn--xs"
                        disabled={busy}
                        onClick={() => {
                          setRejecting(item.id)
                          setRejectNote('')
                        }}
                      >
                        要改
                      </button>
                    </>
                  )}
                </div>
              )}
              <ShotNotes slug={slug} item={item} pushToast={pushToast} />
            </article>
          )
        })}
      </div>
    </div>
  )
}


/** 段落之间的「＋ 加段落」：起名后把选中的句子放进新段，没选就加一句空的（开哥 EP.947 21:42）。 */
function SectionDivider({ selectedCount, busy, onCreate }) {
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('过渡')
  if (!open) {
    return (
      <div className="vwb-seg-divider">
        <button type="button" className="vwb-seg-add" disabled={busy} onClick={() => setOpen(true)} title="在这两段之间加一个段落">
          ＋ 加段落
        </button>
      </div>
    )
  }
  const submit = async (event) => {
    event?.preventDefault?.()
    const clean = name.trim()
    if (!clean) return
    const ok = await onCreate(clean)
    if (ok) setOpen(false)
  }
  return (
    <form className="vwb-seg-divider vwb-seg-divider-open" onSubmit={submit}>
      <span className="vwb-muted">新段落名</span>
      <input
        className="vwb-seg-input"
        value={name}
        maxLength={16}
        autoFocus
        onChange={(event) => setName(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false)
        }}
      />
      <button type="submit" className="vwb-btn vwb-btn--xs vwb-btn--primary" disabled={busy || !name.trim()}>
        {selectedCount > 0 ? `把选中的 ${selectedCount} 句放进来` : '加一句空的'}
      </button>
      <button type="button" className="vwb-btn vwb-btn--ghost vwb-btn--xs" onClick={() => setOpen(false)}>
        取消
      </button>
    </form>
  )
}

function EstimateBar({ metrics }) {
  const total = Number(metrics?.estimatedSeconds ?? 0)
  const maxSec = Number(metrics?.maxSec ?? 90)
  const tone = total <= maxSec ? 'ok' : 'over'
  const ratio = Math.min(100, Math.round((total / Math.max(1, maxSec)) * 100))
  return (
    <div className="vwb-estbar" data-tone={tone} aria-label="总估时">
      <div className="vwb-estbar-head">
        <span>总估时</span>
        <span className="vwb-mono">
          {total.toFixed(1)} s / {maxSec} s
        </span>
        <span className="vwb-muted">{tone === 'ok' ? '✓ 在上限内' : '超过上限，需要删句'}</span>
      </div>
      <div className="vwb-estbar-track">
        <div className="vwb-estbar-fill" style={{ width: ratio + '%' }} />
      </div>
    </div>
  )
}

/** 成片确认（P4 只读占位）：成片路径 + QC 摘要 + 「成片通过」（人点 approve stage=qc）。 */
function FinalPanel({ items, project, busy, onApprove, onRefresh }) {
  const finalItem = (items ?? []).find((item) => item.id === 'final') ?? null
  const qcItem = (items ?? []).find((item) => item.id === 'qc') ?? null
  const qcStage = (project?.stages ?? []).find((stage) => stage.id === 'qc') ?? null
  const checks = Array.isArray(qcItem?.checks) ? qcItem.checks : []
  const canApprove = qcStage?.state === 'needs_review'
  return (
    <div className="vwb-final">
      <section className="vwb-final-card">
        <h4 className="vwb-final-card-title">
          <Icon name="film" size={13} />
          成片
        </h4>
        {finalItem ? (
          <p className="vwb-final-ok">
            <Icon name="check" size={13} />
            <code>{finalItem.text || '（接口没给路径）'}</code>
          </p>
        ) : (
          <p className="vwb-final-wait">
            还没有成片：去「出片」页按 配音 → 时间线 → 画面 → 合成 跑完（失败会停在当期步并写原因）。
          </p>
        )}
        <div className="vwb-final-actions">
          <button type="button" className="vwb-btn vwb-btn--sm" onClick={onRefresh}>
            <Icon name="refresh" size={12} />
            刷新
          </button>
        </div>
      </section>

      <section className="vwb-final-card">
        <h4 className="vwb-final-card-title">
          <Icon name="shield" size={13} />
          质检摘要
        </h4>
        {qcItem ? (
          <p className="vwb-final-qc">
            QC {qcItem.text}
            {checks.length > 0 ? ` · ${checks.length} 项检查` : ''}
          </p>
        ) : (
          <p className="vwb-final-wait">还没跑质检：出片页最后一步「QC」。</p>
        )}
        {canApprove ? (
          <button
            type="button"
            className="vwb-btn vwb-btn--primary"
            onClick={() => onApprove?.(qcStage)}
            disabled={busy}
            title="只有人点才会调 POST /projects/<slug>/approve（stage=qc）"
          >
            <Icon name="check" size={13} />
            {busy ? '提交中…' : '成片通过'}
          </button>
        ) : (
          <p className="vwb-final-rule">
            {qcStage?.state === 'done'
              ? `成片已通过${qcStage.version ? `（${qcStage.version}）` : ''}，可以归档。`
              : '「成片通过」只在质检停在「待开哥确认」时可点。'}
          </p>
        )}
        <p className="vwb-final-rule">
          <Icon name="shield" size={12} />
          关卡只认人点：AI 不能替你点「成片通过」。
        </p>
      </section>
    </div>
  )
}

export default function StagePage({ slug, pushToast, onNavigate, onProjectUpdated }) {
  const [uiStage, setUiStage] = useState('script')
  const [chat, setChat] = useState(null)
  const [project, setProject] = useState(null)
  const [history, setHistory] = useState([])
  const [progress, setProgress] = useState(null)
  const [progressError, setProgressError] = useState('')
  const [previewBusyKey, setPreviewBusyKey] = useState('')
  // P3：「预览通过」是人的确认动作——逐镜全过不等于关卡已确认（Hark 改单）。
  const [previewConfirmed, setPreviewConfirmed] = useState(false)
  const [selected, setSelected] = useState([])
  const [versions, setVersions] = useState(null)
  const [scriptVersions, setScriptVersions] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [gateBusy, setGateBusy] = useState('')
  const [restoring, setRestoring] = useState(false)
  const [focusToken, setFocusToken] = useState(0)
  const [runRequest, setRunRequest] = useState(null)
  const [dragBox, setDragBox] = useState(null)
  // P2：段头折叠（默认全展开；切阶段时清空） + 对话历史里的 affectedShots 兜底 + 刷新计数。
  const [collapsedSegments, setCollapsedSegments] = useState({})
  const [historyShots, setHistoryShots] = useState({ ids: [], source: '', stage: '', version: '' })
  const [historyShotTick, setHistoryShotTick] = useState(0)

  const canvasRef = useRef(null)
  // P4-F：阶段页高度 = 视口 − 页面顶部，画布自滚、对话坞常驻底部
  const v2PageRef = useRef(null)
  const dragRef = useRef(null)
  const lastIndexRef = useRef(null)
  const bootedFor = useRef('')
  const selectionTimer = useRef(0)
  const activeUiStage = useRef('script')
  const stageLoadSeq = useRef(0)
  const activeSlug = useRef(null)
  // 换项目或离开页面时，不再接收旧对话触发的刷新，也使正在读盘的结果失效。
  useLayoutEffect(() => {
    activeSlug.current = slug
    return () => {
      activeSlug.current = null
      ++stageLoadSeq.current
    }
  }, [slug])

  const stageDef = STAGE_BY_KEY[uiStage] ?? UI_STAGES[1]
  const chatStage = stageDef.chat
  const refs = chat?.refs ?? {}
  const items = Array.isArray(refs.items) ? refs.items : []
  const chatStages = chat?.stages ?? {}
  const chatGates = chat?.gates ?? {}
  const currentVersion = refs.source ?? null
  const lastPatch = chat?.lastPatch ?? refs.lastPatch ?? null
  /**
   * 镜级「需重看」的来源（验收口径）：
   *  1) 先认 GET /chat 的 lastPatch.affectedShots（服务端最近一次采用的结果）；
   *  2) 没有（老 Host / 只落盘了对话历史）就退回 chat/history 里最近一条 kind:'patch-adopted'
   *     的 meta.affectedShots（script / storyboard 两个阶段都看，取时间最新的那条）。
   * 命中才标黄；其它镜不动。
   */
  const patchShotIds = Array.isArray(lastPatch?.affectedShots) ? lastPatch.affectedShots.map(String) : []
  const historyShotIds = Array.isArray(historyShots.ids) ? historyShots.ids : []
  const affectedShots = patchShotIds.length > 0 ? patchShotIds : historyShotIds
  const affectedSource = patchShotIds.length > 0 ? 'lastPatch' : historyShotIds.length > 0 ? `history:${historyShots.stage}` : 'none'
  const needsReview = (id) => affectedShots.includes(String(id))
  // 需重看 = 最近补丁命中的镜 ∪ 口播已变的镜（Hark 2026-12-09）
  const storyboardNeedCount = countNeedsReview(items.map((item) => ({ ...item, needsReview: needsReview(item.id) })))
  /**
   * 口播稿分段的唯一来源是服务端 refs.sections（core 保序连续切分，每条 {name, ids, seconds}）：
   * 前端只负责渲染段头（段名 / 句数 / 段估时）、折叠，以及把 ids 映射回 items；没有 sections 时按「全稿」一段。
   */
  const renderSegments = useMemo(() => {
    const given = Array.isArray(refs.sections) ? refs.sections : []
    if (given.length > 0) {
      return given.map((segment) => ({
        name: segment.name ?? '段',
        ids: Array.isArray(segment.ids) ? segment.ids.map(String) : [],
        seconds: Number(segment.seconds ?? 0),
        // Hark 12-10 开哥「新增的章节误点之后没法删除」：这里原来丢了 start/custom，× 按钮永远不出
        start: segment.start ?? (Array.isArray(segment.ids) ? String(segment.ids[0] ?? '') : ''),
        custom: segment.custom === true,
      }))
    }
    return [{ name: '全稿', ids: items.map((item) => item.id), seconds: Number(refs.metrics?.estimatedSeconds ?? 0) }]
  }, [items, refs.metrics, refs.sections])

  const toggleSegment = useCallback((name) => {
    setCollapsedSegments((previous) => ({ ...previous, [name]: !previous[name] }))
  }, [])

  const [externalOpen, setExternalOpen] = useState(false)
  // 对话坞里打 @ 弹出的节点（Hark 12-10 开哥：像群聊一样 @ 出节点再描述）
  const mentionOptions = useMemo(() => {
    const list = items.length > 0 ? items : uiStage === 'topic' ? Object.keys(TOPIC_LABEL).map((id) => ({ id })) : []
    return list.map((item) => ({
      id: String(item.id),
      label: TOPIC_LABEL[item.id] ?? item.label ?? '',
      hint: String(item.text ?? '').replace(/[|｜]/g, '').slice(0, 28),
    }))
  }, [items, uiStage])
  const [sectionBusy, setSectionBusy] = useState(false)
  const [renaming, setRenaming] = useState({ start: '', name: '' })

  /** 改段名 / 取消手动段头：只动 copy-sections.json，不出新版、不让配音过期。 */
  const saveSectionName = useCallback(
    async (start, name) => {
      if (!slug || !start) return false
      setSectionBusy(true)
      try {
        await api.setCopySection(slug, { key: start, name })
        await loadStageData(uiStage, { silent: true, keepSelection: true })
        pushToast?.(name ? `段名已改为「${name}」` : '已取消这个段头', 'ok')
        return true
      } catch (cause) {
        pushToast?.(messageOf(cause), 'err')
        return false
      } finally {
        setSectionBusy(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slug, uiStage, pushToast],
  )

  /** 删选中的句子（Hark 12-10 开哥：空的、不空的节点都要能删）：存成新版本，「上一版」可找回。 */
  const deleteLines = useCallback(
    async (ids) => {
      if (!slug || ids.length === 0) return
      const byId = new Map(items.map((it) => [String(it.id), it]))
      const filled = ids.filter((id) => String(byId.get(String(id))?.text ?? '').trim() !== '')
      if (ids.length >= items.length) {
        pushToast?.('至少要留一句，不能全删', 'err')
        return
      }
      if (filled.length > 0 && !(await askConfirm({ title: `删掉 ${ids.length} 句？`, message: `其中 ${filled.length} 句有台词：${filled.map((id) => '@' + id).join('、')}\n会存成新版本，点「上一版」能找回。`, confirmLabel: '删掉', tone: 'danger' }))) return
      setSectionBusy(true)
      try {
        const data = await api.getCopy(slug)
        const lines = Array.isArray(data?.copy?.lines) ? data.copy.lines : []
        const drop = new Set(ids.map(String))
        await api.saveCopy(slug, lines.filter((line) => !drop.has(String(line.key))), `删掉 ${ids.map((id) => '@' + id).join('、')}`, { review: true })
        setSelected([])
        await loadStageData(uiStage, { silent: true })
        pushToast?.(`已删掉 ${ids.length} 句`, 'ok')
      } catch (cause) {
        pushToast?.(messageOf(cause), 'err')
      } finally {
        setSectionBusy(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slug, items, uiStage, pushToast],
  )

  /** 删段落：段里只有空句（误点「加段落」加出来的）→ 连空句一起删（出新版）；有台词 → 只删段头。 */
  const removeSection = useCallback(
    async (segment, segmentItems) => {
      const start = segment.start ?? segment.ids[0]
      const emptyKeys = segmentItems.filter((it) => !String(it.text ?? '').trim() && it.id !== 'tag').map((it) => it.id)
      if (emptyKeys.length === 0 || emptyKeys.length !== segmentItems.length) return saveSectionName(start, '')
      if (!slug) return false
      setSectionBusy(true)
      try {
        const data = await api.getCopy(slug)
        const lines = Array.isArray(data?.copy?.lines) ? data.copy.lines : []
        await api.setCopySection(slug, { key: start, name: '' })
        await api.saveCopy(slug, lines.filter((line) => !emptyKeys.includes(line.key)), `删掉段落「${segment.name}」（空句 ${emptyKeys.join('、')}）`, { review: true })
        setSelected([])
        await loadStageData(uiStage, { silent: true })
        pushToast?.(`已删掉段落「${segment.name}」`, 'ok')
        return true
      } catch (cause) {
        pushToast?.(messageOf(cause), 'err')
        return false
      } finally {
        setSectionBusy(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slug, uiStage, pushToast, saveSectionName],
  )

  /**
   * 在第 index 段前面加一个新段落：
   *  - 选中的句子正好贴着这条分界（前一段末尾 / 后一段开头）→ 只加段头，不改台词；
   *  - 选中的在别处 → 挪到分界处（台词顺序变了，出新版）；
   *  - 没选 → 在分界处加一句空的（出新版），再起段头。
   */
  const createSectionAt = useCallback(
    async (index, name) => {
      const segments = renderSegments
      const next = segments[index]
      const prev = segments[index - 1]
      if (!slug || !next || !prev) return false
      const order = items.map((item) => item.id)
      const picked = order.filter((id) => selected.includes(id))
      const pos = (id) => order.indexOf(id)
      const contiguous = picked.length > 0 && pos(picked[picked.length - 1]) - pos(picked[0]) === picked.length - 1
      setSectionBusy(true)
      try {
        if (contiguous && picked[picked.length - 1] === prev.ids[prev.ids.length - 1]) {
          await api.setCopySection(slug, { key: picked[0], name })
        } else if (contiguous && picked[0] === next.ids[0]) {
          const after = order[pos(picked[picked.length - 1]) + 1]
          await api.setCopySection(slug, { key: picked[0], name })
          if (after && next.ids.includes(after)) await api.setCopySection(slug, { key: after, name: next.name })
        } else {
          const data = await api.getCopy(slug)
          const lines = Array.isArray(data?.copy?.lines) ? data.copy.lines : []
          let moved = lines.filter((line) => picked.includes(line.key))
          let rest = lines.filter((line) => !picked.includes(line.key))
          let firstKey = moved[0]?.key
          if (moved.length === 0) {
            const used = new Set(lines.map((line) => line.key))
            let key = 'bridge'
            for (let n = 2; used.has(key); n += 1) key = `bridge${n}`
            moved = [{ key, text: '', silent: null }]
            firstKey = key
          }
          const at = rest.findIndex((line) => line.key === next.ids[0])
          rest.splice(at < 0 ? rest.length : at, 0, ...moved)
          await api.saveCopy(slug, rest, picked.length > 0 ? `新段落「${name}」：挪入 ${picked.join('、')}` : `新段落「${name}」：加一句空的`, { review: true })
          await api.setCopySection(slug, { key: firstKey, name })
        }
        setSelected([])
        await loadStageData(uiStage, { silent: true })
        pushToast?.(`已加段落「${name}」`, 'ok')
        return true
      } catch (cause) {
        pushToast?.(messageOf(cause), 'err')
        return false
      } finally {
        setSectionBusy(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [slug, uiStage, items, selected, renderSegments, pushToast],
  )

  useEffect(() => {
    const fit = () => {
      const page = v2PageRef.current
      if (!page) return
      // 只归零 page 的祖先滚动（DSH 外层容器）；画布/日志/侧栏自己的滚动保持不动
      for (let node = page.parentElement; node; node = node.parentElement) {
        if (node.scrollTop > 0) node.scrollTop = 0
      }
      const top = Math.max(0, page.getBoundingClientRect().top)
      const height = Math.max(420, window.innerHeight - top - 12)
      page.style.height = `${height}px`
    }
    fit()
    const raf = requestAnimationFrame(fit)
    window.addEventListener('resize', fit)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', fit)
    }
  }, [uiStage, loading, project?.slug])

  // 对话历史里的「已采用」记录 → 镜级需重看的兜底来源（两个阶段各取最后一条，再比时间）。
  useEffect(() => {
    if (!slug) return undefined
    let alive = true
    const readLatest = (data, stageKey) => {
      const messages = Array.isArray(data?.messages) ? data.messages : []
      const adopted = messages.filter((entry) => entry?.kind === 'patch-adopted')
      const last = adopted[adopted.length - 1] ?? null
      if (!last) return null
      return {
        stage: stageKey,
        at: String(last.at ?? ''),
        ids: Array.isArray(last.meta?.affectedShots) ? last.meta.affectedShots.map(String) : [],
        version: String(last.meta?.version ?? ''),
      }
    }
    Promise.all([
      api.getChatHistory(slug, 'script').catch(() => null),
      api.getChatHistory(slug, 'storyboard').catch(() => null),
    ]).then(([scriptHistory, boardHistory]) => {
      if (!alive) return
      const candidates = [readLatest(scriptHistory, 'script'), readLatest(boardHistory, 'storyboard')].filter(
        (entry) => entry && entry.ids.length > 0,
      )
      candidates.sort((a, b) => String(a.at).localeCompare(String(b.at)))
      const latest = candidates[candidates.length - 1] ?? null
      setHistoryShots(latest ?? { ids: [], source: '', stage: '', version: '' })
    })
    return () => {
      alive = false
    }
  }, [slug, historyShotTick])

  const loadStageData = useCallback(
    async (nextUi, options = {}) => {
      if (!slug || slug !== activeSlug.current || nextUi !== activeUiStage.current) return
      const loadSeq = ++stageLoadSeq.current
      const def = STAGE_BY_KEY[nextUi] ?? UI_STAGES[1]
      if (options.silent) setRefreshing(true)
      else setLoading(true)
      setError('')
      try {
        const wantsBoard = def.chat === 'storyboard' || def.chat === 'preview'
        const [chatData, detail, progressData, boardData, copyData] = await Promise.all([
          api.getChat(slug, def.chat),
          options.detail ? Promise.resolve(options.detail) : api.getProject(slug),
          // ④预览进度单独读：读不到也不该整页崩（按钮会禁用并提示重试）。
          api.getChatProgress(slug).catch((cause) => ({ __error: messageOf(cause) })),
          // 旧 Host 的 refs.items 只有 key/口播/画面：这里用现成的 GET /projects/<slug>/storyboard
          // （同一份 storyboard.json 的 rows）补 seconds/asset/say，不另算、不编新接口。
          wantsBoard ? api.getStoryboard(slug).catch(() => null) : null,
          def.chat === 'script' ? readScriptVersions(slug).catch((cause) => ({ __error: messageOf(cause) })) : null,
        ])
        // 刷新时切了阶段／触发更新的加载，不用较旧的结果覆盖画布。
        if (loadSeq !== stageLoadSeq.current) return
        if (copyData?.__error) {
          if (options.reportVersionError) pushToast?.(`刷新口播版本失败：${copyData.__error}`, 'bad')
        } else if (copyData) {
          setScriptVersions(copyData)
        }
        setProject(detail?.project ?? null)
        setHistory(Array.isArray(detail?.history) ? detail.history : [])
        if (progressData?.__error) {
          setProgress(null)
          setProgressError(progressData.__error)
        } else {
          setProgress(progressData ?? null)
          setProgressError('')
        }
        onProjectUpdated?.(detail?.project)
        let nextItems = Array.isArray(chatData?.refs?.items) ? chatData.refs.items : []
        const boardRows = Array.isArray(boardData?.storyboard?.rows) ? boardData.storyboard.rows : []
        if (boardRows.length > 0) {
          const byScene = new Map(
            boardRows.map((row) => [String(row.scene ?? row.key ?? '').trim(), row]),
          )
          nextItems = nextItems.map((item) => {
            const row = byScene.get(String(item.id ?? '').trim())
            if (!row) return item
            return {
              ...item,
              // 旧 Host 的 refs.items 没有 seconds/say：这里用 storyboard rows 现成的字段补上
              // （同一份 storyboard.json，不是另算），保证镜卡能显示 key/口播句/画面/素材/时长。
              seconds: item.seconds ?? row.seconds ?? null,
              asset: item.asset || String(row.asset ?? ''),
              say: item.say || String(row.copy ?? row.say ?? row.text ?? ''),
            }
          })
        }
        // 补完字段再入库：直接 setChat(chatData) 会把合并后的 items 丢掉（镜卡会显示「接口没给」）。
        setChat(
          nextItems === (chatData?.refs?.items ?? null)
            ? chatData
            : { ...chatData, refs: { ...(chatData?.refs ?? {}), items: nextItems } },
        )
        setPreviewConfirmed(chatData?.previewConfirmed === true)
        const ids = new Set(nextItems.map((item) => item.id))
        if (options.clearSelection) {
          setSelected([])
        } else {
          setSelected((previous) => {
            const source = options.keepSelection
              ? previous
              : chatData?.refs?.selection ?? chatData?.selection ?? []
            return Array.isArray(source) ? source.filter((id) => ids.has(id)) : []
          })
        }
      } catch (cause) {
        if (loadSeq === stageLoadSeq.current) setError(messageOf(cause))
      } finally {
        if (loadSeq === stageLoadSeq.current) {
          setLoading(false)
          setRefreshing(false)
        }
      }
    },
    [onProjectUpdated, pushToast, slug],
  )

  const boot = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const detail = await api.getProject(slug)
      // 记住上次阶段：先读后端 chat-state，再退回按阶段进度推导
      // 不带 stage 参数：服务端返回 savedStage（chat-state 真写过才有），否则按阶段进度推导
      const saved = await api.getChat(slug, '').catch(() => null)
      const initialUi =
        saved?.savedStage && STAGE_BY_KEY[saved.savedStage] ? saved.savedStage : deriveUiStage(detail.project)
      activeUiStage.current = initialUi
      setUiStage(initialUi)
      await loadStageData(initialUi, { silent: true, detail })
    } catch (cause) {
      setError(messageOf(cause))
      setLoading(false)
    }
  }, [loadStageData, slug])

  useEffect(() => {
    if (!slug || bootedFor.current === slug) return
    bootedFor.current = slug
    boot()
  }, [boot, slug])

  // 其他阶段仍从 GET /versions 读版本记录；口播版本随画布单独加载。
  useEffect(() => {
    if (!slug) return
    let alive = true
    api
      .getVersions(slug)
      .then((data) => {
        if (alive) setVersions(data ?? null)
      })
      .catch(() => {
        if (alive) setVersions(null)
      })
    return () => {
      alive = false
    }
  }, [slug])

  // 选中变化写 chat/state（节流 350ms；服务端补丁校验会读这份 selected）。
  useEffect(() => {
    if (!chat || !slug) return undefined
    window.clearTimeout(selectionTimer.current)
    selectionTimer.current = window.setTimeout(() => {
      api.saveChatState(slug, { stage: chatStage, selected }).catch(() => {})
    }, 350)
    return () => window.clearTimeout(selectionTimer.current)
  }, [chat, chatStage, selected, slug])

  /**
   * 内联编辑（P2）：口播句「改字」/ 镜「改画面」都走同一条单条补丁
   * `POST /chat/apply {stage, selected:[id], patches:[{id,before,after,why}]}`；
   * 服务端校验通过才落盘生成新版本，成功后刷新 refs（版本号 / 卡片文字）并重算镜级需重看。
   * 失败把服务端原文交给卡片红字显示（problems 或错误消息）。
   */
  // ① 选题稿 = 画布字段卡（brief.json）。画布直接改、对话里「同意」都走这里：
  // 以当前画布为底，只换传进来的几项，写一版 brief（Hark 2026-12-09）
  const topicCanvas = useMemo(
    () => (uiStage === 'topic' ? Object.fromEntries(items.map((item) => [item.id, String(item.text ?? '')])) : null),
    [items, uiStage],
  )
  const saveTopicFields = useCallback(
    async (patch = {}) => {
      if (!slug) throw new Error('没有项目')
      const merged = { ...(topicCanvas ?? {}), ...patch }
      const fields = {}
      for (const [key, value] of Object.entries(merged)) {
        const text = String(value ?? '').trim()
        if (text !== '') fields[key] = text
      }
      const result = await api.saveBrief(slug, fields)
      if (result?.project) {
        setProject(result.project)
        onProjectUpdated?.(result.project)
      }
      await loadStageData('topic', { silent: true, keepSelection: true })
      return result
    },
    [loadStageData, onProjectUpdated, slug, topicCanvas],
  )
  const saveInline = useCallback(
    async (item, after, nextStage = 'script') => {
      if (!slug || !item) return { ok: false, problems: ['没有项目或对象'] }
      if (String(after) === String(item.text ?? '')) return { ok: true }
      if (nextStage === 'topic') {
        try {
          await saveTopicFields({ [item.id]: String(after).trim() })
          pushToast?.(`已改${TOPIC_LABEL[item.id] ?? item.id}，其余没动`, 'ok')
          return { ok: true }
        } catch (cause) {
          return { ok: false, problems: [messageOf(cause)] }
        }
      }
      const why = nextStage === 'storyboard' ? '内联改画面' : '内联改字'
      try {
        const data = await api.applyChatPatches(slug, {
          stage: nextStage,
          selected: [item.id],
          patches: [{ id: item.id, before: String(item.text ?? ''), after: String(after), why }],
        })
        await loadStageData(uiStage, { silent: true, keepSelection: true })
        setHistoryShotTick((tick) => tick + 1)
        const lineProblems = Array.isArray(data?.copy?.problems)
          ? data.copy.problems.filter((problem) => problem.key === item.id)
          : []
        if (lineProblems.length > 0) {
          pushToast?.(
            `${item.id}：${lineProblems.map((problem) => problem.message).join('；')}`,
            'warn',
          )
        } else {
          pushToast?.(`已保存 ${item.id}（${why}）：新版本 ${data?.version ?? ''}`, 'ok')
        }
        return { ok: true, version: data?.version, problems: lineProblems.map((problem) => problem.message) }
      } catch (cause) {
        return { ok: false, problems: [messageOf(cause)] }
      }
    },
    [loadStageData, pushToast, saveTopicFields, slug, uiStage],
  )

  /**
   * P3 逐镜通过 / 要改 / 撤回：只调现有 POST /chat/preview-shot
   * （要改带 note 存进 preview-state；撤回 = 删掉这一镜的状态、回到待看）。
   */
  const markShot = useCallback(
    async (item, ok, note = '') => {
      if (!slug || !item || previewBusyKey) return
      setPreviewBusyKey(item.id)
      try {
        const next = await api.markChatPreviewShot(slug, { key: item.id, ok, note })
        setProgress(next ?? null)
        if (!ok) setPreviewConfirmed(false)
        pushToast?.(ok ? `已通过 @${item.id}` : `已标记 @${item.id} 要改${note ? `：${note}` : ''}`, ok ? 'ok' : 'warn')
        await loadStageData(uiStage, { silent: true, keepSelection: true })
        setPreviewBusyKey('')
      } catch (cause) {
        pushToast?.(`逐镜${ok ? '通过' : '要改'}失败：${messageOf(cause)}`, 'bad')
        setPreviewBusyKey('')
      }
    },
    [loadStageData, previewBusyKey, pushToast, slug, uiStage],
  )

  const withdrawShot = useCallback(
    async (item) => {
      if (!slug || !item || previewBusyKey) return
      setPreviewBusyKey(item.id)
      try {
        const next = await api.markChatPreviewShot(slug, { key: item.id, withdraw: true })
        setProgress(next ?? null)
        setPreviewConfirmed(false)
        pushToast?.(`已撤回 @${item.id}：回到待看`, 'ok')
        await loadStageData(uiStage, { silent: true, keepSelection: true })
      } catch (cause) {
        pushToast?.(`撤回失败：${messageOf(cause)}`, 'bad')
      } finally {
        setPreviewBusyKey('')
      }
    },
    [loadStageData, previewBusyKey, pushToast, slug, uiStage],
  )

  /** 「@ 给 AI 改」：把这一镜放进引用（@id）+ 聚焦对话坞输入框。 */
  const askAiForShot = useCallback(
    (item) => {
      setSelected([item.id])
      setFocusToken((token) => token + 1)
      pushToast?.(`已把 @${item.id} 放进引用：直接在对话坞说要改哪里`, 'ok')
    },
    [pushToast],
  )

  /** 生成样帧成功后刷新卡片（frameRel 来自 GET /chat）；入队/失败由卡片自己显示原文。 */
  const refreshAfterFrame = useCallback(() => {
    loadStageData(uiStage, { silent: true, keepSelection: true })
  }, [loadStageData, uiStage])

  // 画面草稿页：缺草稿图的镜自动逐个出图（开哥 12-10：分镜阶段先看图再批注）；每个版本每镜只试一次
  const [shotFrames, setShotFrames] = useState({})
  const triedFrames = useRef(new Set())
  useEffect(() => {
    if (uiStage !== 'storyboard' || !slug) return undefined
    const missing = items.filter((item) => item?.id && !item.frameRel && !triedFrames.current.has(`${slug}:${currentVersion}:${item.id}`))
    if (!missing.length) return undefined
    let cancelled = false
    ;(async () => {
      let made = 0
      for (const item of missing) {
        if (cancelled) break
        triedFrames.current.add(`${slug}:${currentVersion}:${item.id}`)
        setShotFrames((previous) => ({ ...previous, [item.id]: { busy: true } }))
        try {
          const result = await api.renderPreviewFrame(slug, item.id, { draftOnly: true })
          if (result?.frameRel) made += 1
          setShotFrames((previous) => ({ ...previous, [item.id]: result?.frameRel ? {} : { error: result?.error || '没出来' } }))
        } catch (cause) {
          setShotFrames((previous) => ({ ...previous, [item.id]: { error: messageOf(cause) } }))
        }
      }
      if (!cancelled && made) refreshAfterFrame()
    })()
    return () => {
      cancelled = true
    }
  }, [uiStage, slug, currentVersion, items, refreshAfterFrame])

  const switchStage = useCallback(
    (next) => {
      if (!STAGE_BY_KEY[next] || next === activeUiStage.current) return
      activeUiStage.current = next
      setUiStage(next)
      setSelected([])
      setCollapsedSegments({})
      lastIndexRef.current = null
      const def = STAGE_BY_KEY[next]
      api.saveChatState(slug, { stage: def.chat, selected: [] }).catch(() => {})
      loadStageData(next, { silent: true, clearSelection: true })
    },
    [loadStageData, slug],
  )

  const refresh = useCallback(
    (options = {}) => loadStageData(uiStage, { silent: true, keepSelection: true, ...options }),
    [loadStageData, uiStage],
  )

  const refreshSavedCopy = useCallback(
    () => loadStageData('script', { silent: true, keepSelection: true, reportVersionError: true }),
    [loadStageData],
  )

  const reloadVersions = useCallback(() => {
    api
      .getVersions(slug)
      .then((data) => setVersions(data ?? null))
      .catch(() => setVersions(null))
  }, [slug])

  const handleSelect = useCallback(
    (event, item, index) => {
      const additive = Boolean(event.metaKey || event.ctrlKey)
      if (event.shiftKey && lastIndexRef.current !== null) {
        const from = Math.min(lastIndexRef.current, index)
        const to = Math.max(lastIndexRef.current, index)
        setSelected(items.slice(from, to + 1).map((entry) => entry.id))
        return
      }
      lastIndexRef.current = index
      setSelected((previous) => {
        if (additive) {
          return previous.includes(item.id)
            ? previous.filter((id) => id !== item.id)
            : [...previous, item.id]
        }
        return [item.id]
      })
    },
    [items],
  )

  const removeSelected = useCallback((id) => {
    setSelected((previous) => previous.filter((entry) => entry !== id))
  }, [])

  // ── 拖拽框选：只在画布空白处起手，卡片点击不干扰 ─────────────────────────
  const onCanvasPointerDown = useCallback((event) => {
    if (event.button !== 0) return
    const target = event.target
    if (!target || typeof target.closest !== 'function') return
    if (target.closest('[data-vwb-ref]') || target.closest('button, a, input, textarea, select')) return
    const container = canvasRef.current
    if (!container || !container.contains(target)) return
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      additive: Boolean(event.metaKey || event.ctrlKey),
      active: false,
    }
    try {
      container.setPointerCapture(event.pointerId)
    } catch {
      // 指针捕获失败时仍靠容器上的 move/up 收尾
    }
  }, [])

  const onCanvasPointerMove = useCallback((event) => {
    const drag = dragRef.current
    if (!drag) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.active && Math.hypot(dx, dy) < 5) return
    drag.active = true
    setDragBox({
      left: Math.min(drag.startX, event.clientX),
      top: Math.min(drag.startY, event.clientY),
      width: Math.abs(dx),
      height: Math.abs(dy),
    })
  }, [])

  const onCanvasPointerUp = useCallback((event) => {
    const drag = dragRef.current
    dragRef.current = null
    setDragBox(null)
    if (!drag) return
    const dx = event.clientX - drag.startX
    const dy = event.clientY - drag.startY
    if (!drag.active || Math.hypot(dx, dy) < 6) {
      if (!drag.additive) setSelected([])
      lastIndexRef.current = null
      return
    }
    const box = {
      left: Math.min(drag.startX, event.clientX),
      right: Math.max(drag.startX, event.clientX),
      top: Math.min(drag.startY, event.clientY),
      bottom: Math.max(drag.startY, event.clientY),
    }
    const container = canvasRef.current
    const nodes = container ? Array.from(container.querySelectorAll('[data-vwb-ref]')) : []
    const hits = []
    for (const node of nodes) {
      const rect = node.getBoundingClientRect()
      const overlaps =
        rect.right >= box.left &&
        rect.left <= box.right &&
        rect.bottom >= box.top &&
        rect.top <= box.bottom
      if (overlaps) hits.push(node.getAttribute('data-vwb-ref'))
    }
    setSelected((previous) =>
      drag.additive ? Array.from(new Set([...previous, ...hits])) : hits,
    )
    lastIndexRef.current = null
  }, [])

  const onCanvasPointerCancel = useCallback(() => {
    dragRef.current = null
    setDragBox(null)
  }, [])

  // ── 关卡（只有人点按钮能通过）─────────────────────────────────────────────
  const approveGate = useCallback(
    async (gate) => {
      if (!gate?.stateId || gateBusy) return
      setGateBusy(gate.id)
      try {
        const result = await api.approveStage(slug, gate.stateId, '')
        if (result?.project) {
          setProject(result.project)
          setHistory(result.history ?? [])
          onProjectUpdated?.(result.project)
        }
        pushToast?.(
          `已通过「${gate.label}」：${gate.stateId} 记为已定。这一步只有你点了才会调 approve，AI 不能代点。`,
          'ok',
        )
        await loadStageData(uiStage, { silent: true, keepSelection: true })
      } catch (cause) {
        pushToast?.(`通过失败：${messageOf(cause)}`, 'bad')
      } finally {
        setGateBusy('')
      }
    },
    [gateBusy, loadStageData, onProjectUpdated, pushToast, slug, uiStage],
  )

  /** ④「预览通过」：逐镜全过才可点；点了才把这个关卡记成「已确认」→ 进 ⑤出片。 */
  const passPreview = useCallback(async () => {
    const summary = progress ? `${progress.passed}/${progress.total} 逐镜全过` : '逐镜全过'
    if (!progress?.allPassed) return
    try {
      await api.saveChatState(slug, { previewConfirmed: true })
      setPreviewConfirmed(true)
      pushToast?.(`预览通过（${summary}）：关卡已确认，进入出片。出片接口会再检查一次逐镜状态。`, 'ok')
      switchStage('produce')
    } catch (cause) {
      pushToast?.(`记录「预览通过」失败：${messageOf(cause)}`, 'bad')
    }
  }, [progress, pushToast, slug, switchStage])

  // ── 版本切换（只在用户点击后调用现有 POST /versions）──────────────────────────
  const restoreStageId =
    uiStage === 'topic'
      ? 'brief'
      : uiStage === 'script'
        ? 'copy'
        : uiStage === 'storyboard' || uiStage === 'preview'
          ? 'storyboard'
          : ''
  const versionStage = restoreStageId === 'copy'
    ? scriptVersions
    : (versions?.stages ?? []).find((stage) => stage.id === restoreStageId) ?? null
  const versionIndex = versionStage?.versions?.findIndex((item) => item.id === versionStage.current) ?? -1
  const previousVersion = versionIndex >= 0 ? versionStage.versions[versionIndex + 1] : null
  const scriptVersionBadge = restoreStageId === 'copy' && versionIndex >= 0 ? scriptVersions.versions[versionIndex].badge : ''

  const restoreVersion = useCallback(async (id) => {
    if (!restoreStageId || !id || restoring) return
    setRestoring(true)
    try {
      await api.setCurrentVersion(slug, restoreStageId, id)
      pushToast?.(`已把「${stageDef.label}」切换到 ${id}（只挪版本指针，旧文件不删）`, 'ok')
      await loadStageData(uiStage, { silent: true, keepSelection: true })
      if (restoreStageId !== 'copy') reloadVersions()
    } catch (cause) {
      pushToast?.(`切换版本失败：${messageOf(cause)}`, 'bad')
    } finally {
      setRestoring(false)
    }
  }, [loadStageData, pushToast, reloadVersions, restoreStageId, restoring, slug, stageDef.label, uiStage])

  // ── 组装阶段条 / 确认点数据（只从服务端数据映射，不编）──────────────────────
  const projectStages = project?.stages ?? []
  const barStages = useMemo(() => {
    const findStage = (id) => projectStages.find((stage) => stage.id === id) ?? null
    const qc = findStage('qc')
    const qcStatus = qc
      ? qc.state === 'done'
        ? 'passed'
        : qc.state === 'needs_review'
          ? 'awaiting_confirm'
          : qc.state === 'failed'
            ? 'rejected'
            : qc.state === 'running'
              ? 'active'
              : 'open'
      : 'open'
    return UI_STAGES.map((def) => {
      if (def.key === 'final') {
        return {
          key: def.key,
          label: def.label,
          hint: def.hint,
          status: chatGates.film ? 'passed' : qcStatus,
          version: qc?.version ?? null,
        }
      }
      const state = chatStages[def.key]
      return {
        key: def.key,
        label: def.label,
        hint: def.hint,
        status: state?.status ?? 'open',
        version: state?.version ?? null,
      }
    })
  }, [chatGates.film, chatStages, projectStages])

  // ── 组装 5 个关卡（只从 chat.gates / chat.stages / chat/progress 映射，不编）──
  const gates = useMemo(
    () =>
      GATE_DEFS.map((def) => {
        const stationState = chatStages?.[def.chatKey] ?? null
        // ④预览：逐镜全过只让按钮亮；关卡状态要等开哥点「预览通过」才变「已确认」。
        // 已确认也要逐镜仍全过：撤回/退回一镜后立即回到未过，不等后端刷新
        const previewOk = previewConfirmed && progress?.allPassed === true
        const passed = def.preview ? previewOk : chatGates?.[def.key] === true
        const state = def.preview
          ? previewOk
            ? 'done'
            : progress?.allPassed
              ? 'needs_review'
              : 'waiting'
          : gateStateOf(passed, stationState?.status, false)
        return {
          id: def.key,
          key: def.key,
          label: def.label,
          stateId: def.stateId,
          state,
          version: stationState?.version ?? '',
          passed,
          progress: def.preview ? progress : null,
        }
      }),
    [chatGates, chatStages, previewConfirmed, progress],
  )

  const handleRearProjectUpdated = useCallback(
    (nextProject) => {
      if (!nextProject) return
      setProject(nextProject)
      onProjectUpdated?.(nextProject)
    },
    [onProjectUpdated],
  )

  if (loading) {
    return (
      <div className="vwb-page">
        <PageLoading label={`正在读取 ${slug} 的阶段工作台…`} />
      </div>
    )
  }

  if (error && !chat) {
    return (
      <div className="vwb-page">
        <ErrorPanel
          title="阶段工作台没加载出来"
          message={error}
          onRetry={boot}
          retryLabel="重新加载"
        />
      </div>
    )
  }

  const isRefStage = ['topic', 'script', 'storyboard', 'preview'].includes(uiStage)
  const currentGate = gates.find((gate) => gate.key === GATE_OF_STAGE[uiStage]) ?? null
  const canRestore = Boolean(restoreStageId)

  return (
    <div className="vwb-page vwb-v2-page" ref={v2PageRef}>
      <StageBar stages={barStages} current={uiStage} onSelect={switchStage} gates={gates} />

      <div className="vwb-v2-body">
        <section
          className="vwb-v2-canvas"
          data-stage={uiStage}
          aria-label={`${stageDef.label}画布`}
          data-dragging={dragBox ? 'true' : 'false'}
          ref={canvasRef}
          onPointerDown={onCanvasPointerDown}
          onPointerMove={onCanvasPointerMove}
          onPointerUp={onCanvasPointerUp}
          onPointerCancel={onCanvasPointerCancel}
        >
          <header className="vwb-v2-canvas-head">
            <div className="vwb-v2-canvas-row">
              <div className="vwb-v2-canvas-title">
                <h3>{stageDef.heading ?? stageDef.label}</h3>
                <p className="vwb-v2-canvas-sub" title={STAGE_TASK[uiStage] ?? stageDef.hint}>
                  {STAGE_TASK[uiStage] ?? stageDef.hint}
                </p>
              </div>
              {currentGate ? (
                <GateAction
                  gate={currentGate}
                  busy={gateBusy === currentGate.id}
                  progressError={progressError}
                  onApprove={approveGate}
                  onPassPreview={passPreview}
                  showButton={uiStage !== 'final'}
                />
              ) : null}
              {uiStage === 'topic' && currentGate?.state === 'done' ? (
                <button type="button" className="vwb-btn vwb-btn--primary vwb-btn--sm" onClick={() => switchStage('script')}>
                  去写口播稿 →
                </button>
              ) : null}
            </div>
            <div className="vwb-v2-canvas-tools">
              {uiStage === 'storyboard' || uiStage === 'preview' ? (
                <span className="vwb-chip vwb-chip--draft" title="画面草稿：仅供参考，不约束成片；构图、动效、转场在成片时由 AI 再导演">草稿·成片时 AI 再导演</span>
              ) : null}
              <TemplateChip slug={slug} pushToast={pushToast} onChanged={() => uiStage === 'preview' && refresh()} />
              {uiStage === 'storyboard' && onNavigate ? (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--xs"
                  data-testid="edit-storyboard"
                  title="进入可编辑分镜表；定稿后保存会撤回定稿、样帧标过期，需要重新点定稿"
                  onClick={() => onNavigate({ name: 'project', slug, tab: 'storyboard' })}
                >
                  改分镜
                </button>
              ) : null}
              {uiStage === 'script' && scriptVersions?.versions.length > 0 ? (
                <select
                  className="vwb-select vwb-select--sm vwb-script-version-select"
                  aria-label="切换当前口播版本"
                  title="切换当前口播版本，不删除或覆盖任何版本"
                  value={versionIndex >= 0 ? scriptVersions.current : ''}
                  onChange={(event) => restoreVersion(event.target.value)}
                  disabled={refreshing || restoring}
                >
                  {versionIndex < 0 ? <option value="" disabled>选择口播版本</option> : null}
                  {scriptVersions.versions.map((item) => (
                    <option key={item.id} value={item.id} title={item.note}>
                      {item.id}{item.id === scriptVersions.current ? '（当前）' : item.badge ? ` · ${item.badge}` : ''}
                    </option>
                  ))}
                </select>
              ) : isRefStage && currentVersion ? (
                <span className="vwb-chip vwb-mono" title="当前阶段版本（来自 refs.source）">
                  当前 {currentVersion}
                </span>
              ) : null}
              {scriptVersionBadge ? (
                <span className="vwb-ref-card-tag vwb-ref-card-tag--actual" title="DSH 会话改稿">{scriptVersionBadge}</span>
              ) : null}
              {canRestore ? (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--ghost vwb-btn--xs"
                  disabled={!previousVersion || restoring || (uiStage === 'script' && refreshing)}
                  onClick={() => restoreVersion(previousVersion?.id)}
                  title={
                    versionStage == null
                      ? '版本接口没有这一阶段的版本记录（界面只展示现有版本号，不编接口）'
                      : previousVersion == null
                        ? '没有可恢复的上一版'
                        : `恢复 ${versionStage.title ?? stageDef.label} 到 ${previousVersion.id}`
                  }
                >
                  <Icon name="left" size={12} />
                  {restoring
                    ? '恢复中…'
                    : '上一版'}
                </button>
              ) : null}
              {uiStage === 'script' ? (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--ghost vwb-btn--xs"
                  data-testid="script-external-toggle"
                  aria-pressed={externalOpen}
                  title="复制一份说明给别的 AI 写口播稿，写完放回来，在这里选用（存成新版本，不覆盖）"
                  onClick={() => setExternalOpen((v) => !v)}
                >
                  <Icon name="folder" size={12} />
                  外部生成
                </button>
              ) : null}
              <button
                type="button"
                className="vwb-btn vwb-btn--ghost vwb-btn--xs"
                onClick={() => {
                  refresh({ reportVersionError: uiStage === 'script' })
                  if (uiStage !== 'script') reloadVersions()
                }}
                disabled={refreshing || (uiStage === 'script' && restoring)}
                aria-label={uiStage === 'script' ? '刷新口播版本' : '刷新画布'}
              >
                <Icon name="refresh" size={13} className={refreshing ? 'vwb-spin' : ''} />
                {uiStage === 'script' ? '刷新版本' : null}
              </button>
              <span className="vwb-v2-canvas-tools-spacer" aria-hidden="true" />
              {isRefStage && uiStage !== 'preview' ? (
                <span
                  className="vwb-v2-canvas-help"
                  title="点选 / Ctrl·⌘ 多选 / Shift 连选 / 拖拽框选；选中的卡片会挂到 AI 助手的输入框里"
                >
                  {selected.length > 0 ? `已选 ${selected.length} 项` : `${items.length} 项 · 点卡片可选中`}
                </span>
              ) : null}
              {uiStage === 'storyboard' && storyboardNeedCount > 0 ? (
                <span
                  className="vwb-need-source"
                  data-need-source={affectedSource}
                  title={`镜级「需重看」= 最近补丁命中的镜 或 口播已变的镜；来源 ${affectedSource}`}
                >
                  需重看 {storyboardNeedCount} 镜
                </span>
              ) : null}
            </div>
          </header>

          {uiStage === 'script' && externalOpen ? (
            <ScriptExternalPanel
              slug={slug}
              pushToast={pushToast}
              onClose={() => setExternalOpen(false)}
              onImported={() => loadStageData('script', { silent: true })}
            />
          ) : null}
          {uiStage === 'produce' ? (
            <ProducePage
              slug={slug}
              project={project}
              chat={chat}
              selected={selected}
              onSelectedChange={(ids) => setSelected(ids)}
              pushToast={pushToast}
            />
          ) : uiStage === 'final' ? (
            <FinalConfirm
              slug={slug}
              project={project}
              chat={chat}
              pushToast={pushToast}
              onApprove={() => approveGate({ id: 'film', label: '成片通过', stateId: 'qc' })}
              onRefresh={refresh}
              onGoProduce={() => switchStage('produce')}
            />
          ) : items.length === 0 || (uiStage === 'topic' && items.every((item) => !String(item.text ?? '').trim())) ? (
            <div className="vwb-v2-empty">
              <p>
                <Icon name="inbox" size={14} />
                {uiStage === 'topic' ? '新的一期，还没有选题' : `${stageDef.heading ?? stageDef.label}还没有内容`}
              </p>
              <p className="vwb-muted">
                {uiStage === 'topic'
                  ? '从右边 AI 助手开始：说说这期想讲什么，或点「给我一张选题卡」。'
                  : uiStage === 'script'
                    ? '按已定的选题，让 AI 先写出第一版，再逐句改。'
                    : uiStage === 'storyboard'
                      ? '按定稿口播，让 AI 先拆出第一版分镜，再逐镜改。'
                      : '在 AI 助手里让它先产出一版。'}
              </p>
              {uiStage === 'script' || uiStage === 'storyboard' ? (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--primary vwb-v2-empty-cta"
                  onClick={(event) => {
                    event.stopPropagation()
                    setRunRequest(
                      uiStage === 'script'
                        ? { token: Date.now(), action: 'write-copy', text: '按已定的选题写第一版完整口播稿。', autoAdopt: true }
                        : { token: Date.now(), action: 'storyboard', text: '把定稿口播拆成第一版分镜（每镜写画面）。', autoAdopt: true },
                    )
                  }}
                >
                  <Icon name="spark" size={13} />
                  {uiStage === 'script' ? '生成第一版口播稿' : '生成第一版分镜'}
                </button>
              ) : null}
              {uiStage === 'script' && !externalOpen ? (
                <button type="button" className="vwb-btn vwb-btn--ghost vwb-btn--sm" onClick={() => setExternalOpen(true)}>
                  <Icon name="folder" size={12} />
                  用别的 AI 写（外部生成）
                </button>
              ) : null}
            </div>
          ) : uiStage === 'script' ? (
            <div className="vwb-script-page">
              {Number.isFinite(Number(refs.metrics?.estimatedSeconds)) ? (
                <EstimateBar metrics={refs.metrics} />
              ) : (
                <p className="vwb-muted vwb-est-note">
                  估时条：这次 GET /chat 没给 refs.metrics（旧 Host）；重启 Host 后按服务端口径显示
                  estimatedSeconds / maxSec，前端不自算。
                </p>
              )}
              {renderSegments.map((segment, segIndex) => {
                const collapsed = Boolean(collapsedSegments[segment.name])
                const segmentItems = segment.ids
                  .map((id) => items.find((item) => item.id === id))
                  .filter(Boolean)
                const start = segment.start ?? segment.ids[0]
                const isRenaming = renaming.start !== '' && renaming.start === start
                return (
                  <React.Fragment key={`${start}-${segment.name}`}>
                  {segIndex > 0 && renderSegments.length > 1 ? (
                    <SectionDivider
                      selectedCount={selected.length}
                      busy={sectionBusy}
                      onCreate={(name) => createSectionAt(segIndex, name)}
                    />
                  ) : null}
                  <section className="vwb-segment" data-collapsed={collapsed ? 'true' : 'false'}>
                    <div className="vwb-seg-row">
                    {isRenaming ? (
                      <form
                        className="vwb-seg-rename"
                        onSubmit={async (event) => {
                          event.preventDefault()
                          const ok = await saveSectionName(start, renaming.name.trim())
                          if (ok) setRenaming({ start: '', name: '' })
                        }}
                      >
                        <input
                          className="vwb-seg-input"
                          value={renaming.name}
                          maxLength={16}
                          autoFocus
                          onChange={(event) => setRenaming({ start, name: event.target.value })}
                          onKeyDown={(event) => {
                            if (event.key === 'Escape') setRenaming({ start: '', name: '' })
                          }}
                        />
                        <button type="submit" className="vwb-btn vwb-btn--xs vwb-btn--primary" disabled={sectionBusy || !renaming.name.trim()}>
                          保存
                        </button>
                        <button type="button" className="vwb-btn vwb-btn--ghost vwb-btn--xs" onClick={() => setRenaming({ start: '', name: '' })}>
                          取消
                        </button>
                      </form>
                    ) : (
                    <button
                      type="button"
                      className="vwb-seg-head"
                      aria-expanded={!collapsed}
                      onClick={() => toggleSegment(segment.name)}
                      title={collapsed ? '展开这一段' : '收起这一段'}
                    >
                      <span className="vwb-seg-caret" aria-hidden="true">
                        {collapsed ? '▸' : '▾'}
                      </span>
                      <span className="vwb-seg-name">{segment.name}</span>
                      <span className="vwb-muted">
                        {segmentItems.length} 句
                        {Number(segment.seconds) > 0 ? ` · ≈ ${Number(segment.seconds).toFixed(1)} s` : ''}
                      </span>
                      <span className="vwb-seg-keys vwb-mono">{segment.ids.join(' · ')}</span>
                    </button>
                    )}
                    {isRenaming || segment.name === '全稿' ? null : (
                      <span className="vwb-seg-tools">
                        <button
                          type="button"
                          className="vwb-seg-tool"
                          disabled={sectionBusy}
                          title="改段名"
                          onClick={() => setRenaming({ start, name: segment.name })}
                        >
                          ✎
                        </button>
                        {segment.custom ? (
                          <button
                            type="button"
                            className="vwb-seg-tool"
                            disabled={sectionBusy}
                            title={segmentItems.every((it) => !String(it.text ?? '').trim()) ? '删掉这个段落（里面只有空句，一起删掉）' : '删掉这个段头（句子并回上一段，台词不变）'}
                            onClick={() => removeSection(segment, segmentItems)}
                          >
                            ×
                          </button>
                        ) : null}
                      </span>
                    )}
                    </div>
                    {collapsed ? null : (
                      <div
                        className="vwb-v2-grid"
                        role="listbox"
                        aria-multiselectable="true"
                        aria-label={`${segment.name}口播句`}
                      >
                        {segmentItems.map((item) => {
                          const index = items.findIndex((entry) => entry.id === item.id)
                          return (
                            <RefCard
                              key={item.id}
                              item={item}
                              index={index}
                              stage={uiStage}
                              version={currentVersion}
                              selected={selected.includes(item.id)}
                              onSelect={handleSelect}
                              onInlineSave={saveInline}
                            />
                          )
                        })}
                      </div>
                    )}
                  </section>
                  </React.Fragment>
                )
              })}
            </div>
          ) : uiStage === 'preview' ? (
            <PreviewPanel
              slug={slug}
              items={items}
              progress={progress}
              busyKey={previewBusyKey}
              pushToast={pushToast}
              onPass={(item) => markShot(item, true)}
              onReject={(item, note) => markShot(item, false, note)}
              onWithdraw={withdrawShot}
              onAskAi={askAiForShot}
              onFrameReady={refreshAfterFrame}
            />
          ) : (
            <div
              className="vwb-v2-grid"
              role="listbox"
              aria-multiselectable="true"
              aria-label="画布对象"
            >
              {(uiStage === 'storyboard' ? items.map((item) => ({ ...item, needsReview: needsReview(item.id) })) : items).map(
                (item, index) => (
                  <RefCard
                    key={item.id}
                    item={item}
                    index={index}
                    stage={uiStage}
                    version={currentVersion}
                    selected={selected.includes(item.id)}
                    onSelect={handleSelect}
                    onInlineSave={uiStage === 'storyboard' || uiStage === 'topic' ? saveInline : undefined}
                    slug={uiStage === 'storyboard' ? slug : undefined}
                    pushToast={pushToast}
                    frameState={uiStage === 'storyboard' ? shotFrames[item.id] : undefined}
                  />
                ),
              )}
            </div>
          )}

          <SelectionHint
            selected={selected}
            onAsk={() => setFocusToken((token) => token + 1)}
            onClear={() => setSelected([])}
            onDelete={uiStage === 'script' && currentVersion ? deleteLines : undefined}
          />

          {dragBox ? (
            <div
              className="vwb-v2-dragbox"
              style={{
                left: `${dragBox.left}px`,
                top: `${dragBox.top}px`,
                width: `${dragBox.width}px`,
                height: `${dragBox.height}px`,
              }}
              aria-hidden="true"
            />
          ) : null}
        </section>

        <ChatDock
          slug={slug}
          stage={chatStage}
          topicCanvas={topicCanvas}
          onAdoptTopic={async (fields) => {
            await saveTopicFields(fields)
            pushToast?.(`已同步到卡片：${Object.keys(fields).map((key) => TOPIC_LABEL[key] ?? key).join('、')}`, 'ok')
          }}
          stageLabel={stageDef.label}
          mentionOptions={mentionOptions}
          onMention={(id) => setSelected((prev) => (prev.includes(id) ? prev : [...prev, id]))}
          selected={selected}
          onRemoveSelected={removeSelected}
          onClearSelected={() => setSelected([])}
          pushToast={pushToast}
          focusToken={focusToken}
          runRequest={runRequest}
          onSavedCopy={refreshSavedCopy}
          onApplied={() => {
            refresh({ clearSelection: true })
            if (uiStage !== 'script') reloadVersions()
            // 采用后服务端会落一条 patch-adopted：重读对话历史，镜级「需重看」跟着更新。
            setHistoryShotTick((tick) => tick + 1)
          }}
          onGateChanged={(nextProject, nextHistory) => {
            if (nextProject) {
              setProject(nextProject)
              setHistory(Array.isArray(nextHistory) ? nextHistory : [])
              onProjectUpdated?.(nextProject)
            }
          }}
          onAdvanceStage={switchStage}
        />
      </div>

    </div>
  )
}
