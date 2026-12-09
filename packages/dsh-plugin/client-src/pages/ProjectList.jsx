/**
 * 项目列表：每期一张卡（期号 / 标题 / 进度环 / 下一步 / 更新时间）。
 * 卡片整张是可点击的 <button>，键盘 Tab + Enter 都能打开看板。
 */
import React from 'react'
import Icon from '../components/Icons.jsx'
import ProgressRing from '../components/ProgressRing.jsx'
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

      <span className="vwb-card-main">
        <span style={{ minWidth: 0 }}>
          <span className="vwb-card-title" style={{ display: 'block' }}>
            {project.title}
          </span>
          <span className="vwb-card-slug" style={{ display: 'block' }}>
            {project.slug}
          </span>
        </span>
        <span className="vwb-card-progress">
          <ProgressRing done={done} total={total} />
        </span>
      </span>

      <SegmentedBar counts={counts} total={total} />

      <span className="vwb-card-foot">
        <span className="vwb-next">
          {delivered ? (
            <>
              <strong>6 个阶段已定</strong> · 可以归档
            </>
          ) : (
            <>
              <strong>{nextText}</strong>
              {total > 0 ? <span className="vwb-muted"> · {percent(done, total)}%</span> : null}
            </>
          )}
        </span>
        <span className="vwb-badges">
          {pendingCount > 0 ? (
            <span className="vwb-badge vwb-badge--warn">待确认 {pendingCount}</span>
          ) : null}
          {failed > 0 ? <span className="vwb-badge vwb-badge--bad">失败 {failed}</span> : null}
          {delivered ? <span className="vwb-badge vwb-badge--ok">已交付</span> : null}
        </span>
      </span>
    </button>
  )
}

export default function ProjectListPage({
  projects = [],
  loading = false,
  error = '',
  selectedSlug = '',
  onRetry,
  onOpenProject,
  onNewProject,
}) {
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
        <div className="vwb-banner">
          <span className="vwb-banner-icon" aria-hidden="true">
            ⏸
          </span>
          <span className="vwb-banner-text">待开哥确认：</span>
          <div className="vwb-banner-list">
            {pending.map((project) => (
              <button
                key={project.slug}
                type="button"
                className="vwb-banner-link"
                onClick={() => onOpenProject(project)}
                title={`打开 ${project.episode} 看板去处理`}
              >
                {project.episode || project.slug} · {project.v2?.waitingGate || `${project.progress?.counts?.needs_review ?? 0} 个阶段`}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="vwb-btn vwb-btn--sm"
            onClick={() => onOpenProject(pending[0])}
          >
            去处理 →
          </button>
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
          text="选题由开哥定——点「新建一期」，填题目和受众就能开始。建好后工作台会从 TEMPLATE 复制工程骨架，并把选题三件套置为「待开哥确认」。"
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
