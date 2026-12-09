/**
 * 项目列表：每期一张卡（期号 / 标题 / 下一步 / 分段进度 / 更新时间）。
 * 卡片整张是可点击的 <button>，键盘 Tab + Enter 都能打开看板。
 */
import React from 'react'
import Icon from '../components/Icons.jsx'
import { SegmentedBar } from '../components/ProgressBar.jsx'
import EmptyState, { ErrorPanel } from '../components/EmptyState.jsx'
import { ProjectGridSkeleton } from '../components/Skeleton.jsx'
import { percent } from '../components/Utils.jsx'
import { deleteProjects, restoreProjects, listTrash } from '../api.js'

function ProjectCard({ project, selected, onOpen, selectMode = false, checked = false, onToggle, onDelete, busy = false }) {
  const [confirming, setConfirming] = React.useState(false)
  const v2 = project.v2 ?? null
  const counts = v2?.counts ?? project.progress?.counts ?? {}
  const done = v2?.done ?? project.progress?.done ?? 0
  const total = v2?.total ?? project.progress?.total ?? 14
  const pendingCount = counts.needs_review ?? 0
  const failed = counts.failed ?? 0
  const delivered = v2 ? v2.delivered : total > 0 && done === total
  const nextText = v2?.nextText ?? (project.nextStage ? `下一步：${project.nextStage.title}` : '暂无阶段数据')
  const when = project.updatedAtLabel ?? project.updatedAt ?? ''

  return (
    <div className="vwb-project-cell" data-select-mode={selectMode ? 'true' : 'false'} data-checked={checked ? 'true' : 'false'}>
    <button
      type="button"
      className="vwb-project-card"
      data-selected={selected ? 'true' : 'false'}
      data-checked={checked ? 'true' : 'false'}
      aria-pressed={selectMode ? checked : undefined}
      aria-label={
        selectMode
          ? `${checked ? '取消选择' : '选择'} ${project.episode || '未编号'}「${project.title}」`
          : `打开 ${project.episode || '未编号'}「${project.title}」的看板`
      }
      onClick={() => (selectMode ? onToggle?.(project) : onOpen(project))}
    >
      {selectMode ? (
        <span className="vwb-card-check" aria-hidden="true">
          {checked ? <Icon name="check" size={12} /> : null}
        </span>
      ) : null}
      <span className="vwb-card-top">
        <span className="vwb-ep">{project.episode || '未编号'}</span>
        <span className="vwb-card-time" title="最后更新时间">
          {when}
        </span>
      </span>

      <span className="vwb-card-title">{project.title}</span>

      <span className="vwb-card-next" data-tone={delivered ? 'ok' : pendingCount > 0 ? 'warn' : failed > 0 ? 'bad' : 'idle'}>
        <span className="vwb-card-next-label">{delivered ? '已完成' : pendingCount > 0 ? '等你点' : failed > 0 ? '有失败' : '下一步'}</span>
        <span className="vwb-card-next-text">
          {delivered ? '6 个阶段已定，可以归档' : String(nextText).replace(/^(下一步|等你点)[:：]\s*/, '')}
        </span>
      </span>

      <span className="vwb-card-foot">
        <span className="vwb-card-meter">
          <SegmentedBar counts={counts} total={total} />
        </span>
        <span className="vwb-card-pct">{total > 0 ? `${percent(done, total)}%` : ''}</span>
      </span>
    </button>
    {!selectMode && onDelete ? (
      confirming ? (
        <div className="vwb-card-confirm" role="alertdialog" aria-label="确认删除">
          <span>删除这期？可在「最近删除」恢复</span>
          <button type="button" className="vwb-btn vwb-btn--xs vwb-btn--danger" disabled={busy} onClick={() => { setConfirming(false); onDelete(project) }}>
            删除
          </button>
          <button type="button" className="vwb-btn vwb-btn--xs" onClick={() => setConfirming(false)}>
            取消
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="vwb-card-delete"
          title="删除这期"
          aria-label={`删除 ${project.episode || ''}「${project.title}」`}
          onClick={() => setConfirming(true)}
        >
          <Icon name="trash" size={14} />
        </button>
      )
    ) : null}
    </div>
  )
}

function TrashPanel({ items, loading, busy, onRestore, onClose }) {
  return (
    <section className="vwb-trash-panel" aria-label="最近删除">
      <header className="vwb-trash-head">
        <strong>最近删除</strong>
        <span className="vwb-muted">{loading ? '读取中…' : `${items.length} 期 · 文件都还在，点恢复就回到列表`}</span>
        <span className="vwb-trash-spacer" />
        {items.length > 1 ? (
          <button type="button" className="vwb-btn vwb-btn--xs" disabled={busy} onClick={() => onRestore(items.map((item) => item.id))}>
            全部恢复
          </button>
        ) : null}
        <button type="button" className="vwb-btn vwb-btn--xs vwb-btn--ghost" onClick={onClose}>
          收起
        </button>
      </header>
      {items.length === 0 && !loading ? (
        <p className="vwb-muted vwb-trash-empty">没有删除过的期。</p>
      ) : (
        <ul className="vwb-trash-list">
          {items.map((item) => (
            <li key={item.id}>
              <span className="vwb-ep">{item.episode || '未编号'}</span>
              <span className="vwb-trash-title">{item.title}</span>
              <span className="vwb-muted vwb-trash-time">{item.deletedAtLabel ? `删于 ${item.deletedAtLabel}` : ''}</span>
              <button type="button" className="vwb-btn vwb-btn--xs" disabled={busy} onClick={() => onRestore([item.id])}>
                <Icon name="undo" size={12} />
                恢复
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

const TODO_VISIBLE = 5

export default function ProjectListPage({
  projects = [],
  loading = false,
  error = '',
  selectedSlug = '',
  onRetry,
  onOpenProject,
  onNewProject,
  onProjectsChanged,
  pushToast,
}) {
  const [todoOpen, setTodoOpen] = React.useState(false)
  // 删除 / 整理（Hark 2026-12-09：开哥要能删测试期；软删，进「最近删除」可恢复）
  const [selectMode, setSelectMode] = React.useState(false)
  const [checked, setChecked] = React.useState(() => new Set())
  const [confirmBulk, setConfirmBulk] = React.useState(false)
  const [busy, setBusy] = React.useState(false)
  const [undo, setUndo] = React.useState(null) // { ids, count }
  const [trashOpen, setTrashOpen] = React.useState(false)
  const [trash, setTrash] = React.useState({ items: [], loading: false })
  const undoTimer = React.useRef(0)

  const reloadTrash = React.useCallback(async () => {
    setTrash((prev) => ({ ...prev, loading: true }))
    try {
      const data = await listTrash()
      setTrash({ items: Array.isArray(data?.items) ? data.items : [], loading: false })
    } catch {
      setTrash((prev) => ({ ...prev, loading: false }))
    }
  }, [])
  React.useEffect(() => {
    reloadTrash()
  }, [reloadTrash])
  React.useEffect(() => () => window.clearTimeout(undoTimer.current), [])

  const exitSelect = () => {
    setSelectMode(false)
    setChecked(new Set())
    setConfirmBulk(false)
  }
  const toggle = (project) =>
    setChecked((prev) => {
      const next = new Set(prev)
      if (next.has(project.slug)) next.delete(project.slug)
      else next.add(project.slug)
      return next
    })

  const doDelete = async (slugs) => {
    if (slugs.length === 0 || busy) return
    setBusy(true)
    try {
      const data = await deleteProjects(slugs)
      if (Array.isArray(data?.projects)) onProjectsChanged?.(data.projects)
      const deleted = data?.deleted ?? []
      const failed = data?.failed ?? []
      if (deleted.length > 0) {
        window.clearTimeout(undoTimer.current)
        setUndo({ ids: deleted.map((item) => item.id), count: deleted.length })
        undoTimer.current = window.setTimeout(() => setUndo(null), 12000)
      }
      if (failed.length > 0) {
        pushToast?.(`有 ${failed.length} 期没删掉：${failed.map((item) => `${item.slug}（${item.reason}）`).join('、')}`, 'bad')
      }
      exitSelect()
      reloadTrash()
    } catch (cause) {
      pushToast?.(`删除失败：${cause instanceof Error ? cause.message : String(cause)}`, 'bad')
    } finally {
      setBusy(false)
    }
  }

  const doRestore = async (ids) => {
    if (ids.length === 0 || busy) return
    setBusy(true)
    try {
      const data = await restoreProjects(ids)
      if (Array.isArray(data?.projects)) onProjectsChanged?.(data.projects)
      const restored = data?.restored ?? []
      if (restored.length > 0) pushToast?.(`已恢复 ${restored.length} 期`, 'ok')
      if ((data?.failed ?? []).length > 0) pushToast?.(`有 ${data.failed.length} 期没恢复：${data.failed.map((item) => item.reason).join('、')}`, 'bad')
      setUndo(null)
      reloadTrash()
    } catch (cause) {
      pushToast?.(`恢复失败：${cause instanceof Error ? cause.message : String(cause)}`, 'bad')
    } finally {
      setBusy(false)
    }
  }
  const pending = projects.filter((project) => Boolean(project.v2?.waitingGate) || (project.progress?.counts?.needs_review ?? 0) > 0)
  const inProgress = projects.filter((project) => {
    const v2 = project.v2 ?? null
    if (v2) return (v2.counts?.running ?? 0) > 0 || Boolean(v2.waitingGate)
    const counts = project.progress?.counts ?? {}
    return (counts.running ?? 0) > 0 || (counts.needs_review ?? 0) > 0
  })

  return (
    <div className="vwb-page">
      <div className="vwb-page-head">
        <div>
          <h2 className="vwb-page-title">所有期</h2>
          <p className="vwb-page-sub">
            {loading
              ? '正在读取项目目录…'
              : `共 ${projects.length} 期 · 进行中 ${inProgress.length} 期 · 待确认 ${pending.length} 期`}
          </p>
        </div>
        <div className="vwb-page-head-actions">
          <button
            type="button"
            className="vwb-btn vwb-btn--sm vwb-btn--ghost"
            aria-expanded={trashOpen}
            onClick={() => {
              setTrashOpen((open) => !open)
              reloadTrash()
            }}
          >
            <Icon name="trash" size={13} />
            最近删除{trash.items.length > 0 ? ` ${trash.items.length}` : ''}
          </button>
          {projects.length > 0 ? (
            <button
              type="button"
              className="vwb-btn vwb-btn--sm"
              data-active={selectMode ? 'true' : 'false'}
              onClick={() => (selectMode ? exitSelect() : setSelectMode(true))}
            >
              {selectMode ? '完成' : '批量删除'}
            </button>
          ) : null}
        </div>
      </div>

      {undo ? (
        <div className="vwb-undo-bar" role="status">
          <Icon name="check" size={13} />
          <span>已删除 {undo.count} 期，移到了「最近删除」。</span>
          <button type="button" className="vwb-btn vwb-btn--xs" disabled={busy} onClick={() => doRestore(undo.ids)}>
            <Icon name="undo" size={12} />
            撤销
          </button>
        </div>
      ) : null}

      {trashOpen ? (
        <TrashPanel
          items={trash.items}
          loading={trash.loading}
          busy={busy}
          onRestore={doRestore}
          onClose={() => setTrashOpen(false)}
        />
      ) : null}

      {pending.length > 0 ? (
        <div className="vwb-todo-row" role="status">
          <span className="vwb-todo-label">等你确认 {pending.length}</span>
          <div className="vwb-todo-list">
            {(todoOpen ? pending : pending.slice(0, TODO_VISIBLE)).map((project) => (
              <button
                key={project.slug}
                type="button"
                className="vwb-todo-link"
                onClick={() => onOpenProject(project)}
                title={`打开 ${project.episode} 看板去处理`}
              >
                <strong>{project.episode || project.slug}</strong>
                <span>{project.v2?.waitingGate || `${project.progress?.counts?.needs_review ?? 0} 个阶段`}</span>
              </button>
            ))}
            {pending.length > TODO_VISIBLE ? (
              <button
                type="button"
                className="vwb-todo-link vwb-todo-more"
                aria-expanded={todoOpen}
                onClick={() => setTodoOpen((open) => !open)}
              >
                {todoOpen ? '收起' : `还有 ${pending.length - TODO_VISIBLE} 项`}
              </button>
            ) : null}
          </div>
        </div>
      ) : null}

      {error ? (
        <ErrorPanel
          title="项目列表没加载出来"
          message={error}
          onRetry={onRetry}
          retryLabel="重新加载"
        />
      ) : loading ? (
        <ProjectGridSkeleton count={6} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon="film"
          title="还没有任何一期"
          text="点「新建一期」直接进 ① 选题，和 AI 聊出选题卡，满意后点「定题」。"
          actions={
            <button type="button" className="vwb-btn vwb-btn--primary" onClick={onNewProject}>
              <Icon name="plus" size={14} />
              新建一期
            </button>
          }
        />
      ) : (
        <div className="vwb-grid-cards">
          {projects.map((project) => (
            <ProjectCard
              key={project.slug}
              project={project}
              selected={project.slug === selectedSlug}
              onOpen={onOpenProject}
              selectMode={selectMode}
              checked={checked.has(project.slug)}
              onToggle={toggle}
              onDelete={(item) => doDelete([item.slug])}
              busy={busy}
            />
          ))}
        </div>
      )}

      {selectMode ? (
        <div className="vwb-bulk-bar" role="toolbar" aria-label="批量删除">
          <span className="vwb-bulk-count">已选 {checked.size} 期</span>
          <button
            type="button"
            className="vwb-btn vwb-btn--xs vwb-btn--ghost"
            onClick={() =>
              setChecked(checked.size === projects.length ? new Set() : new Set(projects.map((item) => item.slug)))
            }
          >
            {checked.size === projects.length ? '全不选' : '全选'}
          </button>
          <span className="vwb-trash-spacer" />
          {confirmBulk ? (
            <>
              <span className="vwb-bulk-warn">确定删除这 {checked.size} 期？可在「最近删除」恢复</span>
              <button type="button" className="vwb-btn vwb-btn--sm vwb-btn--danger" disabled={busy} onClick={() => doDelete([...checked])}>
                {busy ? '删除中…' : '确定删除'}
              </button>
              <button type="button" className="vwb-btn vwb-btn--sm" onClick={() => setConfirmBulk(false)}>
                再想想
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="vwb-btn vwb-btn--sm vwb-btn--danger"
                disabled={checked.size === 0 || busy}
                onClick={() => setConfirmBulk(true)}
              >
                <Icon name="trash" size={13} />
                删除所选
              </button>
              <button type="button" className="vwb-btn vwb-btn--sm" onClick={exitSelect}>
                取消
              </button>
            </>
          )}
        </div>
      ) : null}
    </div>
  )
}
