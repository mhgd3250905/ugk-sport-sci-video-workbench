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

function ProjectCard({ project, selected, onOpen }) {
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
    <button
      type="button"
      className="vwb-project-card"
      data-selected={selected ? 'true' : 'false'}
      aria-label={`打开 ${project.episode || '未编号'}「${project.title}」的看板`}
      onClick={() => onOpen(project)}
    >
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
}) {
  const [todoOpen, setTodoOpen] = React.useState(false)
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
      </div>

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
            />
          ))}
        </div>
      )}
    </div>
  )
}
