/**
 * 一期 · 流水线（W9 第 4 步，路由 `#/p/<slug>/pipeline`）
 *
 * 14 个工位纵向排开，一眼能看到「哪站过了、哪站进行中、哪站待开哥确认、哪站过期」。
 * 点一行展开详情：工位卡（STATION.md 简版 Markdown）、输入文件链接、输出与已交版本、
 * 任务包（复制）、检查结果（✓/✗ + 怎么改），以及按工位类型给的操作按钮：
 *  - 模型工位：领工位（生成任务包）/ 交件
 *  - 自动工位：运行（直接调现有配音 / 渲染 / 混音 / 质检队列）
 *  - 确认点且「待开哥确认」：通过 / 退回 + 备注
 *  - 自动 + 模型（S07/S12）：运行 + 领工位 + 交件
 *
 * 接口全在 api.js：getStations / getStation / claimStation / submitStation /
 * checkStation / rejectStation / approveStation / runStation。所有失败（400/500）
 * 都把 Host 给的 message 原样放在红条里（长消息可展开），不改写成「操作失败」。
 *
 * Markdown 渲染是自己写的极小实现（只认 # 标题 / 列表 / 代码块 / 表格转 pre / 引用），
 * 不引第三方库：工位卡是给模型和开哥看的说明，能读清楚就够。
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import * as api from '../api.js'
import Icon from '../components/Icons.jsx'
import { ErrorPanel } from '../components/EmptyState.jsx'
import { InlineSkeleton } from '../components/Skeleton.jsx'
import { copyText } from '../components/Utils.jsx'

/** 工位状态 → 语义色（.vwb-pill 的 data-tone）。 */
const STATUS_TONE = {
  open: 'todo',
  active: 'run',
  checking: 'warn',
  awaiting_confirm: 'warn',
  passed: 'ok',
  rejected: 'bad',
  expired: 'warn',
}

const STATUS_LABEL_FALLBACK = {
  open: '待接',
  active: '进行中',
  checking: '待检',
  awaiting_confirm: '待开哥确认',
  passed: '通过',
  rejected: '退回',
  expired: '过期',
}

/** 顶部汇总顺序：通过 / 进行中 / 待确认 / 退回 / 过期 / 待接（另带待检）。 */
const SUMMARY_KEYS = [
  { key: 'passed', label: '通过', tone: 'ok' },
  { key: 'active', label: '进行中', tone: 'run' },
  { key: 'checking', label: '待检', tone: 'warn' },
  { key: 'awaiting_confirm', label: '待确认', tone: 'warn' },
  { key: 'rejected', label: '退回', tone: 'bad' },
  { key: 'expired', label: '过期', tone: 'warn' },
  { key: 'open', label: '待接', tone: 'todo' },
]

const KIND_META = {
  model: { icon: '🤖', label: '模型工位' },
  auto: { icon: '⚙️', label: '自动工位' },
  'auto+model': { icon: '⚙️🤖', label: '自动 + 模型' },
}

/** 工位 → 现有工具页（详情里的「去对应工具页」链接；没列出的工位没有工具页）。 */
const TOOL_TABS = {
  'S02-script': 'copy',
  'S03-storyboard': 'storyboard',
  'S05-import': 'assets',
  'S06-voice': 'voice',
  'S07-timeline': 'timeline',
  'S10-render': 'final',
  'S11-mix': 'final',
  'S12-qc': 'final',
}

const TAB_LABEL = {
  copy: '文案',
  storyboard: '分镜',
  assets: '素材',
  voice: '配音',
  timeline: '时间线',
  final: '成片',
}

const ACTION_TITLE = {
  claim: '领工位',
  submit: '交件',
  check: '跑检查',
  run: '运行',
  approve: '通过',
  reject: '退回',
}

const ACTION_FAIL_TITLE = {
  claim: '领工位没有成功',
  submit: '交件没有成功',
  check: '检查没有跑完',
  run: '运行没有成功',
  approve: '通过没有成功',
  reject: '退回没有成功',
}

function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause)
}

function kindMeta(kind) {
  return KIND_META[kind] ?? KIND_META.model
}

function statusLabelOf(station) {
  return station?.statusLabel || STATUS_LABEL_FALLBACK[station?.status] || station?.status || '待接'
}

function statusToneOf(station) {
  return STATUS_TONE[station?.status] ?? 'todo'
}

/**
 * 编号显示：Host 卡里的 number 是 "01"（原样透传），界面统一显示 S01。
 * 优先用 id 前缀（S01-brief → S01），没有前缀再按 number 补。
 */
function stationLabel(station) {
  const fromId = /^(S\d+)/i.exec(String(station?.id ?? ''))
  if (fromId) return fromId[1].toUpperCase()
  const number = String(station?.number ?? '').trim().toUpperCase()
  if (number === '') return String(station?.id ?? '')
  if (number.startsWith('S')) return number
  return `S${number.replace(/^0+(?=\d)/, '').padStart(2, '0')}`
}

/** 确认点说明（true / only-if-new / if-big-change 三种）。 */
function confirmHint(confirm) {
  if (confirm === true) return '开哥确认点：点「通过」才算过'
  if (confirm === 'only-if-new') return '条件确认点：只有新做素材时开哥看样帧'
  if (confirm === 'if-big-change') return '条件确认点：改动大时开哥看关键帧'
  return ''
}

/** 是不是确认点（true 或条件确认字符串都算）。 */
function isConfirmStation(station) {
  return Boolean(station?.confirm)
}

/** 过期行的一行原因：优先用接口给的 reason，否则按上游状态现拼。 */
function expiredReason(station, byId) {
  if (station.reason) return station.reason
  const changed = (station.deps ?? []).filter((dep) => dep.status !== 'passed')
  if (changed.length > 0) {
    return `上游 ${changed
      .map((dep) => `${dep.id}（${byId.get(dep.id) ? statusLabelOf(byId.get(dep.id)) : STATUS_LABEL_FALLBACK[dep.status] ?? dep.status}）`)
      .join('、')} 有变化`
  }
  return station.version
    ? `上游出了新版本，这站上一版 ${station.version} 作废`
    : '上游出了新版本，这站需要重做'
}

/** 行内上游提示：S07 通过 · S05 通过 … */
function depsHint(station, byId) {
  const deps = station.deps ?? []
  if (deps.length === 0) return '起点站（无上游）'
  return `上游 ${deps
    .map((dep) => `${dep.id.split('-')[0]} ${byId.get(dep.id) ? statusLabelOf(byId.get(dep.id)) : STATUS_LABEL_FALLBACK[dep.status] ?? dep.status}`)
    .join(' · ')}`
}

/** 行内下游提示：按全量工位的 deps 反推。 */
function downstreamHint(station, stations) {
  const downstream = stations
    .filter((item) => (item.deps ?? []).some((dep) => dep.id === station.id))
    .map((item) => item.id.split('-')[0])
  return downstream.length > 0 ? `下游 ${downstream.join('·')}` : '终点站'
}

// ── 极简 Markdown ─────────────────────────────────────────────────────────
//
// 只服务 STATION.md 摘要：标题 / 列表 / 代码块 / 表格（转 pre）/ 引用 / 分隔线 /
// 段落内 **粗体**、`代码`、[链接](url)。不引第三方库，也不用 dangerouslySetInnerHTML。

const INLINE_RE = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g

function inlineNodes(text) {
  const nodes = []
  let last = 0
  let match
  INLINE_RE.lastIndex = 0
  while ((match = INLINE_RE.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index))
    if (match[1]) nodes.push(<strong key={`b${match.index}`}>{match[1]}</strong>)
    else if (match[2])
      nodes.push(
        <code className="vwb-pipe-md-code-inline" key={`c${match.index}`}>
          {match[2]}
        </code>,
      )
    else
      nodes.push(
        <a href={match[4]} target="_blank" rel="noreferrer" key={`a${match.index}`}>
          {match[3]}
        </a>,
      )
    last = INLINE_RE.lastIndex
  }
  if (last < text.length) nodes.push(text.slice(last))
  return nodes
}

const LIST_RE = /^\s*([-*+]|\d+\.)\s+(.*)$/

function renderMarkdown(source) {
  const text = String(source ?? '')
  if (text.trim() === '') return null
  const lines = text.split(/\r?\n/)
  const blocks = []
  let index = 0
  while (index < lines.length) {
    const line = lines[index]
    if (/^\s*$/.test(line)) {
      index += 1
      continue
    }
    const key = `md-${index}`

    // 代码块
    if (/^\s*```/.test(line)) {
      const lang = line.trim().slice(3).trim()
      const body = []
      index += 1
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        body.push(lines[index])
        index += 1
      }
      index += 1
      blocks.push(
        <pre className="vwb-pipe-md-pre" data-lang={lang || 'text'} key={key}>
          {body.join('\n')}
        </pre>,
      )
      continue
    }

    // 表格：不拆列，整块原样放进 pre（工位卡的阈值表这样读最稳）
    if (/^\s*\|/.test(line)) {
      const body = []
      while (index < lines.length && /^\s*\|/.test(lines[index])) {
        body.push(lines[index].trim())
        index += 1
      }
      blocks.push(
        <pre className="vwb-pipe-md-pre vwb-pipe-md-table" key={key}>
          {body.join('\n')}
        </pre>,
      )
      continue
    }

    // 标题
    const heading = /^(#{1,6})\s+(.*)$/.exec(line)
    if (heading) {
      const level = Math.min(6, heading[1].length + 2)
      const Tag = `h${level}`
      blocks.push(
        <Tag className="vwb-pipe-md-heading" data-level={heading[1].length} key={key}>
          {inlineNodes(heading[2])}
        </Tag>,
      )
      index += 1
      continue
    }

    // 分隔线
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push(<hr className="vwb-pipe-md-hr" key={key} />)
      index += 1
      continue
    }

    // 引用
    if (/^>\s?/.test(line)) {
      const body = []
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        body.push(lines[index].replace(/^>\s?/, ''))
        index += 1
      }
      blocks.push(
        <blockquote className="vwb-pipe-md-quote" key={key}>
          {inlineNodes(body.join(' '))}
        </blockquote>,
      )
      continue
    }

    // 列表（- / * / 1.），中间允许缩进续行
    const listMatch = LIST_RE.exec(line)
    if (listMatch) {
      const ordered = /^\s*\d+\./.test(line)
      const items = []
      while (index < lines.length) {
        const hit = LIST_RE.exec(lines[index])
        if (!hit) {
          if (/^\s{2,}\S/.test(lines[index]) && items.length > 0) {
            items[items.length - 1] += ` ${lines[index].trim()}`
            index += 1
            continue
          }
          break
        }
        items.push(hit[2])
        index += 1
      }
      const Tag = ordered ? 'ol' : 'ul'
      blocks.push(
        <Tag className="vwb-pipe-md-list" key={key}>
          {items.map((item, itemIndex) => (
            <li key={`${key}-${itemIndex}`}>{inlineNodes(item)}</li>
          ))}
        </Tag>,
      )
      continue
    }

    // 段落
    const body = [line.trim()]
    index += 1
    while (
      index < lines.length &&
      !/^\s*$/.test(lines[index]) &&
      !/^\s*(#{1,6})\s/.test(lines[index]) &&
      !/^\s*```/.test(lines[index]) &&
      !/^\s*\|/.test(lines[index]) &&
      !LIST_RE.test(lines[index]) &&
      !/^>\s?/.test(lines[index]) &&
      !/^\s*(-{3,}|\*{3,})\s*$/.test(lines[index])
    ) {
      body.push(lines[index].trim())
      index += 1
    }
    blocks.push(
      <p className="vwb-pipe-md-p" key={key}>
        {inlineNodes(body.join(' '))}
      </p>,
    )
  }
  return blocks
}

// ── 文件路径识别（输入 / 输出里的「打开」链接）──────────────────────────────

const FILE_RE =
  /[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+|\b[A-Za-z0-9_.-]+\.(?:json|md|txt|mp4|mov|wav|h264|png|jpe?g|srt)\b/

/**
 * 从卡片里的输入 / 输出描述里抠出一个能交给 /media 的项目相对路径。
 * 模板占位（out/<name>.mp4、voice/zh/NN-key.wav）和目录（src/assets/pose/）不算，
 * 返回 '' 时界面按灰字「无文件路径」显示——不拼一个必然 404 的链接。
 */
function filePathOf(raw) {
  const match = FILE_RE.exec(String(raw ?? ''))
  if (!match) return ''
  const path = match[0]
  if (path.includes('<') || path.includes('>') || path.includes('*') || /(^|\/)NN-/.test(path)) return ''
  if (!/\.(json|md|txt|mp4|mov|wav|h264|png|jpe?g|srt|h264)$/i.test(path)) return ''
  return path
}

// ── 小部件 ────────────────────────────────────────────────────────────────

/** 红条：Host 的 message 原样放进来；长消息可展开（不截断成一句话）。 */
function ErrorBanner({ title = '操作没有完成', message, onDismiss }) {
  const [expanded, setExpanded] = useState(false)
  const text = String(message ?? '')
  const canFold = text.length > 40 || text.includes('\n')
  return (
    <div className="vwb-pipe-error" role="alert">
      <span className="vwb-pipe-error-icon" aria-hidden="true">
        <Icon name="alert" size={14} />
      </span>
      <div className="vwb-pipe-error-body">
        <span className="vwb-pipe-error-title">{title}</span>
        <p
          className={`vwb-pipe-error-text${
            canFold && !expanded ? ' vwb-pipe-error-text--clamp' : ''
          }`}
        >
          {text}
        </p>
      </div>
      {canFold ? (
        <button
          type="button"
          className="vwb-btn vwb-btn--sm"
          onClick={() => setExpanded((value) => !value)}
          aria-expanded={expanded}
        >
          {expanded ? '收起' : '展开全文'}
        </button>
      ) : null}
      {onDismiss ? (
        <button
          type="button"
          className="vwb-btn vwb-btn--icon"
          onClick={onDismiss}
          aria-label="关掉这条错误"
        >
          ×
        </button>
      ) : null}
    </div>
  )
}

/** 操作结果条（入队 / 交件 / 检查 / 通过退回）。 */
function NoticeBanner({ tone = 'ok', title, text, onDismiss }) {
  return (
    <div className="vwb-pipe-notice" data-tone={tone} role="status">
      <span className="vwb-pipe-notice-icon" aria-hidden="true">
        {tone === 'bad' ? '✗' : tone === 'warn' ? '!' : '✓'}
      </span>
      <div className="vwb-pipe-notice-body">
        <span className="vwb-pipe-notice-title">{title}</span>
        {text ? <p className="vwb-pipe-notice-text">{text}</p> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          className="vwb-btn vwb-btn--icon"
          onClick={onDismiss}
          aria-label="关掉这条提示"
        >
          ×
        </button>
      ) : null}
    </div>
  )
}

/** 输入 / 输出的一行：能认出路径就给「打开」（/media?project=&rel=），认不出灰字。 */
function FileRow({ slug, raw }) {
  const path = filePathOf(raw)
  return (
    <li className="vwb-pipe-file" data-dim={path ? 'false' : 'true'}>
      <span className="vwb-pipe-file-label">{raw}</span>
      {path ? (
        <a
          className="vwb-pipe-open"
          href={api.mediaUrl(slug, path)}
          target="_blank"
          rel="noreferrer"
          title={`打开 ${path}`}
        >
          打开
          <Icon name="right" size={10} />
        </a>
      ) : (
        <span className="vwb-pipe-file-dim">无文件路径</span>
      )}
    </li>
  )
}

/** 检查结果逐条：✓/✗ + msg + fix（✗ 红字，fix 用「怎么改：」）；检查器的 level=warn 用 ⚠ 黄字。 */
function ChecksList({ checks }) {
  return (
    <ul className="vwb-doctor-list vwb-pipe-checks" aria-label="工位检查结果">
      {checks.map((check, index) => {
        const warn = Boolean(check.ok) && check.level === 'warn'
        return (
          <li
            className="vwb-check"
            data-ok={check.ok ? 'true' : 'false'}
            data-level={warn ? 'warn' : undefined}
            key={`${check.id ?? 'check'}-${index}`}
          >
            <span className="vwb-check-icon" aria-hidden="true">
              {check.ok ? (warn ? '⚠' : '✓') : '✗'}
            </span>
            <span className="vwb-check-name">
              {check.id || `check-${index + 1}`}
              <span className="vwb-visually-hidden">
                {check.ok ? (warn ? '：提醒' : '：通过') : '：未通过'}
              </span>
            </span>
            <span className="vwb-check-detail">{check.msg}</span>
            {(warn || !check.ok) && check.fix ? (
              <span className="vwb-check-fix">{check.fix}</span>
            ) : null}
          </li>
        )
      })}
    </ul>
  )
}

/** 一行的操作按钮：按工位类型 / 状态决定出现哪些。 */
function StationActions({
  station,
  merged,
  busyKind,
  note,
  onAction,
  onCopyTask,
  toolTab,
  onNavigate,
}) {
  const busy = Boolean(busyKind)
  const canClaim = station.kind === 'model' || station.kind === 'auto+model'
  const canRun = station.kind === 'auto' || station.kind === 'auto+model'
  const hasOutputs = (station.outputs ?? []).length > 0
  const canDecide = isConfirmStation(station) && merged.status === 'awaiting_confirm'
  const claimBlocked = !station.ready
    ? `前置工位还没通过：${(station.blockedBy ?? []).map((dep) => `${dep.id}（${STATUS_LABEL_FALLBACK[dep.status] ?? dep.status}）`).join('、')}`
    : merged.status === 'passed'
      ? '这站已经通过；要重做请先退回'
      : ''
  const button = (kind, label, options = {}) => (
    <button
      type="button"
      className={`vwb-btn vwb-btn--sm${options.primary ? ' vwb-btn--primary' : ''}${
        options.danger ? ' vwb-btn--danger' : ''
      }`}
      onClick={() => onAction(kind, station, note)}
      disabled={busy || Boolean(options.disabled)}
      title={options.title || label}
      key={kind}
    >
      {busyKind === kind ? '处理中…' : label}
    </button>
  )

  return (
    <div className="vwb-pipe-actions">
      {canClaim
        ? button('claim', '领工位', {
            disabled: Boolean(claimBlocked),
            title: claimBlocked || '生成任务包（stations-run/<站>/task.md），状态置进行中',
            primary: !claimBlocked && merged.status !== 'active',
          })
        : null}
      {canRun
        ? button('run', '运行', {
            title: '自动工位：直接调现有工具（入队或同步跑）',
            primary: station.kind === 'auto',
          })
        : null}
      {hasOutputs
        ? button('submit', '交件', {
            title: '把输出快照成新版本并跑检查',
            primary: canClaim && Boolean(claimBlocked) ? false : true,
          })
        : null}
      {button('check', '跑检查', {
        disabled: !merged.version,
        title: merged.version ? '只跑检查，不交件' : '还没交件：没有版本可检查',
      })}
      {canDecide
        ? button('approve', '通过', { primary: true, title: '通过后下游解锁' })
        : null}
      {canDecide
        ? button('reject', '退回', {
            danger: true,
            disabled: note.trim() === '',
            title: note.trim() === '' ? '退回要写原因（在下面备注里写）' : '退回并写进确认记录',
          })
        : null}
      {toolTab ? (
        <button
          type="button"
          className="vwb-pipe-tool"
          onClick={() => onNavigate?.({ name: 'project', slug: station.slug ?? '', tab: toolTab })}
          title={`去「${TAB_LABEL[toolTab] ?? toolTab}」页手动处理这一站`}
        >
          去{TAB_LABEL[toolTab] ?? toolTab}页
          <Icon name="right" size={10} />
        </button>
      ) : null}
      {station.kind !== 'auto' ? (
        <button
          type="button"
          className="vwb-pipe-tool"
          onClick={() => onCopyTask(station)}
          title="复制任务包全文（给接单模型）"
        >
          <Icon name="copy" size={11} />
          复制任务包
        </button>
      ) : null}
    </div>
  )
}
/** 展开的一站：工位卡 + 输入 + 输出 / 版本 + 任务包 + 检查结果 + 操作。 */
function StationDetail({
  slug,
  station,
  detail,
  busyKind,
  note,
  feedback,
  onNote,
  onAction,
  onCopyTask,
  onNavigate,
  onDismissFeedback,
}) {
  const loaded = detail?.data ?? null
  const merged = loaded ? { ...station, ...loaded } : station
  const toolTab = TOOL_TABS[station.id]
  const stationMd = loaded?.stationMd ?? ''
  const example = loaded?.example ?? null
  const task = loaded?.task ?? ''
  const versions = Array.isArray(loaded?.versions) ? loaded.versions : []
  const checks = Array.isArray(merged.checks) ? merged.checks : []
  const passedCount = checks.filter((check) => check.ok).length
  const warnCount = checks.filter((check) => check.ok && check.level === 'warn').length
  const kind = kindMeta(station.kind)
  const confirmText = confirmHint(station.confirm)

  return (
    <div
      className="vwb-pipe-detail"
      id={`pipe-detail-${station.id}`}
      role="region"
      aria-label={`${stationLabel(station)} ${station.name} 工位详情`}
    >
      {detail?.loading && !loaded ? <InlineSkeleton lines={4} /> : null}
      {detail?.error ? <ErrorBanner title="工位详情没加载出来" message={detail.error} /> : null}

      {merged.status === 'expired' ? (
        <div className="vwb-pipe-warn" role="status">
          <span aria-hidden="true">⚠</span>
          <span>
            <strong>上游改过，这站需要重做</strong>
            {station.reason ? `——${station.reason}` : null}
          </span>
        </div>
      ) : null}

      {merged.status === 'rejected' && merged.reason ? (
        <div className="vwb-pipe-danger" role="status">
          <span aria-hidden="true">✗</span>
          <span>这站被退回了：{merged.reason}</span>
        </div>
      ) : null}

      {merged.status === 'awaiting_confirm' && merged.needsConfirmReason ? (
        <div className="vwb-pipe-info" role="status">
          <span aria-hidden="true">🛑</span>
          <span>开哥要确认什么：{merged.needsConfirmReason}</span>
        </div>
      ) : null}

      {feedback && feedback.id === station.id ? (
        feedback.tone === 'bad' ? (
          <ErrorBanner title={feedback.title} message={feedback.message} onDismiss={onDismissFeedback} />
        ) : (
          <NoticeBanner
            tone={feedback.tone}
            title={feedback.title}
            text={feedback.message}
            onDismiss={onDismissFeedback}
          />
        )
      ) : null}

      <div className="vwb-pipe-detail-top">
        <div className="vwb-pipe-detail-meta">
          <span className="vwb-pipe-kind">
            <span aria-hidden="true">{kind.icon}</span>
            {kind.label}
          </span>
          {confirmText ? (
            <span className="vwb-badge vwb-badge--warn" title={confirmText}>
              🛑 {confirmText}
            </span>
          ) : null}
          {merged.flagged ? (
            <span
              className="vwb-badge vwb-badge--bad"
              title="连续 3 次交件检查未过，core 标记为交开哥处理"
            >
              已交 {merged.attempts ?? '?'} 次未过 · 交开哥处理
            </span>
          ) : null}
          <span className="vwb-chip">更新 {merged.updatedAtLabel || '—'}</span>
          <code className="vwb-pipe-taskfile" title={merged.taskFile}>
            {merged.taskFile}
          </code>
        </div>
        <StationActions
          station={{ ...station, slug }}
          merged={merged}
          busyKind={busyKind}
          note={note}
          onAction={onAction}
          onCopyTask={onCopyTask}
          toolTab={toolTab}
          onNavigate={onNavigate}
        />
      </div>

      <label className="vwb-pipe-note">
        <span className="vwb-pipe-note-label">
          备注（退回必填；交件 / 通过可留空）
          <span className="vwb-pipe-note-count">{note.length} / 200</span>
        </span>
        <textarea
          className="vwb-textarea vwb-pipe-note-input"
          rows={2}
          value={note}
          onChange={(event) => onNote(event.target.value.slice(0, 200))}
          placeholder={
            merged.status === 'awaiting_confirm'
              ? '例如：第二句太书面，改成口语；钩子直接说俯卧撑'
              : '例如：按检查器最后一条改完重交'
          }
        />
      </label>

      <div className="vwb-pipe-grid">
        <section className="vwb-pipe-card" aria-label="工位卡">
          <header className="vwb-pipe-card-head">
            <h4 className="vwb-pipe-card-title">工位卡</h4>
            <span className="vwb-muted vwb-mono">{station.id}/STATION.md</span>
          </header>
          <div className="vwb-pipe-md">
            {renderMarkdown(stationMd) ?? (
              <p className="vwb-pipe-dim">
                没读到 STATION.md（Host 的 stationMd 为空）：先确认 stations/{station.id}/STATION.md 在不在。
              </p>
            )}
          </div>
          <p className="vwb-pipe-source">工位说明来自 stations/{station.id}/STATION.md</p>
        </section>

        <div className="vwb-pipe-side">
          <section className="vwb-pipe-card" aria-label="输入">
            <header className="vwb-pipe-card-head">
              <h4 className="vwb-pipe-card-title">输入</h4>
              <span className="vwb-muted">来自上游工位</span>
            </header>
            {(merged.inputs ?? []).length > 0 ? (
              <ul className="vwb-pipe-files">
                {merged.inputs.map((input, index) => (
                  <FileRow slug={slug} raw={input} key={`in-${index}`} />
                ))}
              </ul>
            ) : (
              <p className="vwb-pipe-dim">这一站不读上游文件。</p>
            )}
          </section>

          <section className="vwb-pipe-card" aria-label="输出与已交版本">
            <header className="vwb-pipe-card-head">
              <h4 className="vwb-pipe-card-title">输出</h4>
              <span className="vwb-muted">
                {versions.length > 0 ? `已交 ${versions.length} 版` : '还没交过'}
              </span>
            </header>
            <ul className="vwb-pipe-files">
              {(merged.outputs ?? []).map((output, index) => (
                <FileRow slug={slug} raw={output} key={`out-${index}`} />
              ))}
            </ul>
            <div className="vwb-pipe-versions">
              <span className="vwb-pipe-versions-label">已交版本</span>
              {versions.length > 0 ? (
                versions.map((version) => (
                  <span className="vwb-pipe-verchip" key={version}>
                    {version}
                  </span>
                ))
              ) : (
                <span className="vwb-pipe-dim">还没有版本</span>
              )}
            </div>
          </section>

          <section className="vwb-pipe-card" aria-label="任务包">
            <header className="vwb-pipe-card-head">
              <h4 className="vwb-pipe-card-title">任务包</h4>
              {station.kind !== 'auto' ? (
                <button
                  type="button"
                  className="vwb-btn vwb-btn--sm"
                  onClick={() => onCopyTask(station)}
                  title="复制任务包全文（通用规则 + STATION.md + 输入 + 示例 + 交件方式）"
                >
                  <Icon name="copy" size={11} />
                  复制任务包
                </button>
              ) : null}
            </header>
            {task ? (
              <details className="vwb-pipe-fold">
                <summary>任务包全文（{Math.round(task.length / 1024)} KB，可复制给接单模型）</summary>
                <pre className="vwb-pipe-pre">{task}</pre>
              </details>
            ) : station.kind === 'auto' ? (
              <p className="vwb-pipe-dim">
                自动工位不用任务包：点「运行」让工作台工具直接跑，跑完回来「交件」让检查器核产物。
              </p>
            ) : (
              <p className="vwb-pipe-dim">
                还没有任务包：先点「领工位」生成 stations-run/{station.id}/task.md，再回来复制。
              </p>
            )}
          </section>

          {example ? (
            <details className="vwb-pipe-fold vwb-pipe-card" aria-label="输出示例">
              <summary>输出示例 output.example.json（EP.05 真实结构）</summary>
              <pre className="vwb-pipe-pre">{JSON.stringify(example, null, 2)}</pre>
            </details>
          ) : null}
        </div>
      </div>

      <section className="vwb-pipe-card vwb-pipe-checkcard" aria-label="检查结果">
        <header className="vwb-pipe-card-head">
          <h4 className="vwb-pipe-card-title">检查结果</h4>
          <span className="vwb-muted">
            {checks.length > 0
              ? `${passedCount}/${checks.length} 条通过${
                  warnCount > 0 ? ` · ${warnCount} 条提醒` : ''
                }${passedCount === checks.length ? ' · 全过' : ' · 有 ✗ 按「怎么改」改'}`
              : '还没跑过'}
          </span>
        </header>
        {checks.length > 0 ? (
          <ChecksList checks={checks} />
        ) : (
          <p className="vwb-pipe-dim">
            交件后会自动跑检查；也可以点「跑检查」。检查结果逐条来自检查器（{station.id}），
            带 ✗ 的会写清怎么改。
          </p>
        )}
        <p className="vwb-pipe-source">
          检查项来自检查器（packages/core/src/stations/checks/{station.id}.js），不是工位卡里抄的
        </p>
      </section>
    </div>
  )
}

// ── 页面 ──────────────────────────────────────────────────────────────────

export default function PipelinePage({ slug, pushToast, onNavigate }) {
  const [list, setList] = useState({ status: 'loading', stations: [], summary: null, error: '' })
  const [refreshing, setRefreshing] = useState(false)
  const [openId, setOpenId] = useState('')
  const [details, setDetails] = useState({})
  const [busyKey, setBusyKey] = useState('')
  const [notes, setNotes] = useState({})
  const [feedback, setFeedback] = useState(null)

  const openIdRef = useRef(openId)
  openIdRef.current = openId
  const detailsRef = useRef(details)
  detailsRef.current = details

  const load = useCallback(
    async (options = {}) => {
      const silent = Boolean(options.silent)
      if (!slug) return
      if (silent) setRefreshing(true)
      else setList({ status: 'loading', stations: [], summary: null, error: '' })
      try {
        const data = await api.getStations(slug)
        setList({
          status: 'ready',
          stations: Array.isArray(data.stations) ? data.stations : [],
          summary: data.summary ?? null,
          error: '',
        })
        const current = openIdRef.current
        if (current) {
          try {
            const detail = await api.getStation(slug, current)
            setDetails((rest) => ({
              ...rest,
              [current]: { loading: false, error: '', data: detail },
            }))
          } catch {
            // 详情错误由详情自己显示，不拖垮列表
          }
        }
      } catch (cause) {
        const message = messageOf(cause)
        if (silent) pushToast?.(`刷新流水线失败：${message}`, 'bad')
        else setList({ status: 'error', stations: [], summary: null, error: message })
      } finally {
        if (silent) setRefreshing(false)
      }
    },
    [pushToast, slug],
  )

  useEffect(() => {
    load()
  }, [load])

  // 换项目：收起详情、清空动作反馈
  useEffect(() => {
    setOpenId('')
    setDetails({})
    setNotes({})
    setFeedback(null)
  }, [slug])

  const loadDetail = useCallback(
    async (stationId) => {
      setDetails((rest) => ({
        ...rest,
        [stationId]: { ...(rest[stationId] ?? {}), loading: true, error: '' },
      }))
      try {
        const detail = await api.getStation(slug, stationId)
        setDetails((rest) => ({ ...rest, [stationId]: { loading: false, error: '', data: detail } }))
      } catch (cause) {
        setDetails((rest) => ({
          ...rest,
          [stationId]: { loading: false, error: messageOf(cause), data: rest[stationId]?.data ?? null },
        }))
      }
    },
    [slug],
  )

  const toggleRow = useCallback(
    (stationId) => {
      if (openIdRef.current === stationId) {
        setOpenId('')
        return
      }
      setOpenId(stationId)
      setFeedback(null)
      const current = detailsRef.current[stationId]
      if (!current?.data) loadDetail(stationId)
    },
    [loadDetail],
  )

  /** 动作后统一重读列表 + 当前详情（Host 返回的 view 只是快照，任务包 / 版本要重读）。 */
  const refreshOne = useCallback(
    async (stationId) => {
      try {
        const data = await api.getStations(slug)
        setList({
          status: 'ready',
          stations: Array.isArray(data.stations) ? data.stations : [],
          summary: data.summary ?? null,
          error: '',
        })
      } catch (cause) {
        setList((rest) => ({ ...rest, error: messageOf(cause) }))
      }
      try {
        const detail = await api.getStation(slug, stationId)
        setDetails((rest) => ({ ...rest, [stationId]: { loading: false, error: '', data: detail } }))
      } catch (cause) {
        setDetails((rest) => ({
          ...rest,
          [stationId]: {
            loading: false,
            error: messageOf(cause),
            data: rest[stationId]?.data ?? null,
          },
        }))
      }
    },
    [slug],
  )

  const describeResult = useCallback((kind, station, result) => {
    if (!result) return '完成。'
    if (kind === 'claim') {
      return `任务包已生成：${result.taskFile ?? ''}（复制给接单模型；写完点「交件」）。`
    }
    if (kind === 'submit') {
      const version = result.version ? `${result.version} ` : ''
      if (result.status === 'rejected') {
        return `交件完成（${version}）但检查未过：${result.reason || '看下面的检查结果'}`
      }
      if (result.status === 'awaiting_confirm') {
        return `交件完成（${version}），确认点：等开哥点「通过」或「退回」。`
      }
      return `交件完成（${version}），检查全过，下游解锁。`
    }
    if (kind === 'check') {
      return `检查通过（${result.version ?? ''}，${(result.results ?? []).length} 条）。`
    }
    if (kind === 'run') {
      if (result.queued) {
        return `已入队：${result.job?.label ?? '任务'}（排队中）。到「成片」页能看队列进度；跑完回来「交件」。`
      }
      return result.message || '运行完成。'
    }
    if (kind === 'approve') return `已通过 ${station.id}，下游解锁。`
    if (kind === 'reject') return `已退回 ${station.id}，原因写进确认记录，下一轮按它改。`
    return '完成。'
  }, [])

  const handleAction = useCallback(
    async (kind, station, note) => {
      if (!station?.id || busyKey) return
      const key = `${station.id}:${kind}`
      setBusyKey(key)
      setFeedback(null)
      try {
        let result = null
        if (kind === 'claim') result = await api.claimStation(slug, station.id, { by: 'model' })
        else if (kind === 'submit') result = await api.submitStation(slug, station.id, { note })
        else if (kind === 'check') result = await api.checkStation(slug, station.id)
        else if (kind === 'run') result = await api.runStation(slug, station.id)
        else if (kind === 'approve') result = await api.approveStation(slug, station.id, note)
        else if (kind === 'reject') result = await api.rejectStation(slug, station.id, note)
        if (result === null) return
        const text = describeResult(kind, station, result)
        const tone =
          kind === 'reject' ? 'warn' : kind === 'submit' && result.status === 'rejected' ? 'warn' : 'ok'
        setFeedback({ id: station.id, tone, title: `${ACTION_TITLE[kind]}完成`, message: text })
        pushToast?.(text, tone)
        // 只有退回 / 交件失败时保留备注（下一轮还要按它改），成功就清空
        if (kind !== 'submit' || result.status !== 'rejected') {
          setNotes((rest) => ({ ...rest, [station.id]: '' }))
        }
      } catch (cause) {
        const message = messageOf(cause)
        setFeedback({
          id: station.id,
          tone: 'bad',
          title: ACTION_FAIL_TITLE[kind] ?? '操作没有完成',
          message,
        })
      } finally {
        setBusyKey('')
        await refreshOne(station.id)
      }
    },
    [busyKey, describeResult, pushToast, refreshOne, slug],
  )

  const handleCopyTask = useCallback(
    async (station) => {
      const task = String(detailsRef.current[station.id]?.data?.task ?? '')
      if (task.trim() === '') {
        setFeedback({
          id: station.id,
          tone: 'warn',
          title: '还没有任务包',
          message:
            station.kind === 'auto'
              ? '自动工位没有任务包：点「运行」让工作台工具直接跑。'
              : `先点「领工位」生成任务包（stations-run/${station.id}/task.md），再回来复制。`,
        })
        return
      }
      const ok = await copyText(task)
      if (ok) {
        pushToast?.(
          `任务包已复制（${stationLabel(station)} ${station.name}，${Math.round(task.length / 1024)} KB）。`,
          'ok',
        )
        setFeedback({
          id: station.id,
          tone: 'ok',
          title: '任务包已复制',
          message: '粘贴给接单模型即可；模型只需要看这一份，不用看别的工位卡。',
        })
      } else {
        setFeedback({
          id: station.id,
          tone: 'bad',
          title: '复制失败',
          message: '浏览器不允许写剪贴板：展开下面的「任务包全文」，手动选中复制。',
        })
      }
    },
    [pushToast],
  )

  const stations = list.stations
  const byId = useMemo(() => new Map(stations.map((station) => [station.id, station])), [stations])
  const total = stations.length > 0 ? stations.length : 14
  const counts = list.summary?.counts ?? {}
  const countsComputed = useMemo(() => {
    const result = {}
    for (const station of stations) result[station.status] = (result[station.status] ?? 0) + 1
    return result
  }, [stations])
  const summaryCounts = Object.keys(counts).length > 0 ? counts : countsComputed
  const openStation = stations.find((station) => station.id === openId) ?? null

  if (list.status === 'loading') {
    return (
      <div className="vwb-page vwb-pipe">
        <div className="vwb-page-head">
          <div>
            <h2 className="vwb-page-title">流水线</h2>
            <p className="vwb-page-sub">正在读取 14 个工位的状态…</p>
          </div>
        </div>
        <div className="vwb-pipe-list" aria-hidden="true">
          {Array.from({ length: 8 }, (_, index) => (
            <div className="vwb-skel vwb-pipe-skel" key={index} />
          ))}
        </div>
      </div>
    )
  }

  if (list.status === 'error') {
    return (
      <div className="vwb-page vwb-pipe">
        <div className="vwb-page-head">
          <div>
            <h2 className="vwb-page-title">流水线</h2>
            <p className="vwb-page-sub">项目：{slug || '未选择'}</p>
          </div>
        </div>
        <ErrorPanel
          title="流水线没加载出来"
          message={list.error}
          onRetry={() => load()}
          retryLabel="重新加载"
        />
      </div>
    )
  }

  return (
    <div className="vwb-page vwb-pipe">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">流水线</h2>
          <p className="vwb-page-sub">
            14 个工位一站一站做：模型领任务包写产物，自动站一键跑，4 个确认点等开哥点头；上游出新版本会把下游标成「过期」。
          </p>
        </div>
        <div className="vwb-page-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => load({ silent: true })}
            disabled={refreshing}
            aria-label="刷新流水线状态"
          >
            <Icon name="refresh" size={13} className={refreshing ? 'vwb-spin' : ''} />
            {refreshing ? '刷新中…' : '刷新'}
          </button>
        </div>
      </div>

      <section className="vwb-pipe-summary" aria-label="14 站进度汇总">
        <div className="vwb-pipe-counts">
          {SUMMARY_KEYS.map((item) => (
            <span className="vwb-pipe-count" data-tone={item.tone} key={item.key}>
              <span className="vwb-pipe-count-num">{summaryCounts[item.key] ?? 0}</span>
              {item.label}
            </span>
          ))}
        </div>
        <span className="vwb-pipe-total">
          共 <strong>{total}</strong> 站 · 通过 <strong>{summaryCounts.passed ?? 0}</strong>/{total}
        </span>
      </section>

      {list.error ? (
        <div className="vwb-pipe-error" role="alert">
          <span className="vwb-pipe-error-icon" aria-hidden="true">
            <Icon name="alert" size={14} />
          </span>
          <div className="vwb-pipe-error-body">
            <span className="vwb-pipe-error-title">刷新失败（列表还是上一次的）</span>
            <p className="vwb-pipe-error-text">{list.error}</p>
          </div>
        </div>
      ) : null}

      <ol className="vwb-pipe-list">
        {stations.map((station) => {
          const open = openId === station.id
          const kind = kindMeta(station.kind)
          const tone = statusToneOf(station)
          const confirmText = confirmHint(station.confirm)
          return (
            <li
              className="vwb-pipe-row"
              data-status={station.status}
              data-open={open ? 'true' : 'false'}
              key={station.id}
            >
              <button
                type="button"
                className="vwb-pipe-rowhead"
                onClick={() => toggleRow(station.id)}
                aria-expanded={open}
                aria-controls={`pipe-detail-${station.id}`}
                title={`${station.id} ${station.name}：${statusLabelOf(station)}`}
              >
                <span className="vwb-pipe-icon" aria-hidden="true" title={kind.label}>
                  {kind.icon}
                </span>
                <span className="vwb-pipe-num">{stationLabel(station)}</span>
                <span className="vwb-pipe-name">
                  {station.name}
                  {isConfirmStation(station) ? (
                    <span className="vwb-pipe-gate" title={confirmText || '确认点'}>
                      🛑
                    </span>
                  ) : null}
                  {station.flagged ? (
                    <span className="vwb-badge vwb-badge--bad" title="连续 3 次交件检查未过，交开哥处理">
                      交开哥
                    </span>
                  ) : null}
                </span>
                <span className="vwb-pill" data-tone={tone}>
                  <span className="vwb-pill-dot" aria-hidden="true" />
                  {statusLabelOf(station)}
                </span>
                <span className="vwb-pipe-version vwb-mono">{station.version || '—'}</span>
                <span className="vwb-pipe-by" title={`接单人：${station.claimedBy || '还没人接'}`}>
                  {station.claimedBy || '未接单'}
                </span>
                <span className="vwb-pipe-deps">{depsHint(station, byId)}</span>
                <span className="vwb-pipe-down">{downstreamHint(station, stations)}</span>
                <span className="vwb-pipe-chev" aria-hidden="true">
                  {open ? '▾' : '▸'}
                </span>
              </button>

              {station.status === 'expired' ? (
                <div className="vwb-pipe-reason" role="note">
                  <span aria-hidden="true">⚠</span>
                  <span>{expiredReason(station, byId)}</span>
                </div>
              ) : null}

              {open ? (
                <StationDetail
                  slug={slug}
                  station={station}
                  detail={details[station.id]}
                  busyKind={busyKey.startsWith(`${station.id}:`) ? busyKey.slice(station.id.length + 1) : ''}
                  note={notes[station.id] ?? ''}
                  feedback={feedback}
                  onNote={(value) => setNotes((rest) => ({ ...rest, [station.id]: value }))}
                  onAction={handleAction}
                  onCopyTask={handleCopyTask}
                  onNavigate={onNavigate}
                  onDismissFeedback={() => setFeedback(null)}
                />
              ) : null}
            </li>
          )
        })}
      </ol>

      {openStation ? null : (
        <p className="vwb-pipe-hint">
          点任意一行展开：工位卡 / 输入 / 输出 / 任务包 / 检查结果 / 操作按钮。
        </p>
      )}
    </div>
  )
}
