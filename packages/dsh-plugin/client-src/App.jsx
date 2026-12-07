/**
 * 出片工作台 · App
 *
 * 视图：项目列表 / 一期看板 / 设置 / 新建向导（向导是列表的子页面，不算独立导航项）。
 * 选中项目放在 useState 里；数据全部来自 /video-workbench/*（mock 模式下走 dev/mock.js）。
 * 每个页面各自包一层 ErrorBoundary：一页崩了不白屏，也不影响其他页。
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as api from './api.js'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Icon from './components/Icons.jsx'
import EmptyState from './components/EmptyState.jsx'
import { ToastViewport } from './components/Toast.jsx'
import ProjectListPage from './pages/ProjectList.jsx'
import WizardPage from './pages/WizardPage.jsx'
import BoardPage from './pages/BoardPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'

const MOCK = api.isMockMode()

const NAV = [
  { key: 'list', label: '项目列表', icon: 'film' },
  { key: 'board', label: '看板', icon: 'spark' },
  { key: 'settings', label: '设置', icon: 'settings' },
]

/** 从 ProjectDetail 里挑出 ProjectBrief 字段，避免把 stages 塞回项目列表。 */
function briefFrom(project) {
  return {
    slug: project.slug,
    title: project.title,
    episode: project.episode,
    createdAt: project.createdAt,
    createdAtLabel: project.createdAtLabel,
    updatedAt: project.updatedAt,
    updatedAtLabel: project.updatedAtLabel,
    progress: project.progress,
    nextStage: project.nextStage,
  }
}

/** 向导默认期号：现有最大 EP 号 +1；项目列表变化后也不至于给出重复期号。 */
function suggestEpisode(projects) {
  let max = 0
  for (const project of projects ?? []) {
    const match = /^EP\.(\d{1,3})$/.exec(String(project.episode ?? ''))
    if (match) max = Math.max(max, Number(match[1]))
  }
  return `EP.${String(max + 1).padStart(2, '0')}`
}

export default function App() {
  const [view, setView] = useState('list')
  const [selectedSlug, setSelectedSlug] = useState('')
  const [boot, setBoot] = useState({ status: 'loading', data: null, error: '' })
  const [projects, setProjects] = useState([])
  const [toasts, setToasts] = useState([])
  const [boundaryRetry, setBoundaryRetry] = useState(0)

  const toastSeq = useRef(0)
  const toastTimers = useRef(new Map())

  const dismissToast = useCallback((id) => {
    const timer = toastTimers.current.get(id)
    if (timer) {
      window.clearTimeout(timer)
      toastTimers.current.delete(id)
    }
    setToasts((list) => list.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (text, tone = 'ok') => {
      if (!text) return
      const id = ++toastSeq.current
      setToasts((list) => [...list.slice(-3), { id, text, tone }])
      const timer = window.setTimeout(() => dismissToast(id), 4600)
      toastTimers.current.set(id, timer)
    },
    [dismissToast],
  )

  useEffect(
    () => () => {
      for (const timer of toastTimers.current.values()) window.clearTimeout(timer)
      toastTimers.current.clear()
    },
    [],
  )

  const loadBootstrap = useCallback(async () => {
    setBoot((current) => ({ ...current, status: 'loading', error: '' }))
    try {
      const data = await api.getBootstrap()
      setProjects(Array.isArray(data.projects) ? data.projects : [])
      setBoot({ status: 'ready', data, error: '' })
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause)
      setBoot({ status: 'error', data: null, error: message })
    }
  }, [])

  useEffect(() => {
    loadBootstrap()
  }, [loadBootstrap])

  const refreshProjects = useCallback(async () => {
    try {
      const data = await api.listProjects()
      setProjects(Array.isArray(data.projects) ? data.projects : [])
    } catch (cause) {
      pushToast?.(
        `项目列表刷新失败：${cause instanceof Error ? cause.message : String(cause)}`,
        'warn',
      )
    }
  }, [pushToast])

  const openProject = useCallback((project) => {
    const slug = typeof project === 'string' ? project : project?.slug
    if (!slug) return
    setSelectedSlug(slug)
    setView('board')
  }, [])

  const handleCreated = useCallback(
    async (result) => {
      const project = result?.project
      if (project?.slug) setSelectedSlug(project.slug)
      setView('board')
      // 列表在后台刷新；失败也不该挡住进看板。
      try {
        const data = await api.listProjects()
        setProjects(Array.isArray(data.projects) ? data.projects : [])
      } catch {
        // 看板自己会拉数据，列表稍后可手动刷新
      }
      pushToast(
        `${project?.episode ? `${project.episode} ` : ''}「${project?.title ?? '新一期'}」已创建，选题三件套已置为「待开哥确认」。`,
        'ok',
      )
    },
    [pushToast],
  )

  const handleProjectUpdated = useCallback((project) => {
    if (!project?.slug) return
    setProjects((list) => {
      const brief = briefFrom(project)
      const index = list.findIndex((item) => item.slug === project.slug)
      if (index < 0) return [brief, ...list]
      const next = [...list]
      next[index] = { ...next[index], ...brief }
      return next
    })
  }, [])

  const handleBoundaryRetry = useCallback(() => {
    setBoundaryRetry((value) => value + 1)
    if (boot.status === 'error') loadBootstrap()
  }, [boot.status, loadBootstrap])

  const selectedProject = projects.find((project) => project.slug === selectedSlug) ?? null
  const navKey = view === 'new' ? 'list' : view
  const pageLabel =
    view === 'list'
      ? '项目列表'
      : view === 'board'
        ? '阶段看板'
        : view === 'settings'
          ? '设置'
          : '新建一期'

  const pageKey = `${view}:${selectedSlug}:${boundaryRetry}`

  let content
  if (view === 'list') {
    content = (
      <ProjectListPage
        projects={projects}
        loading={boot.status === 'loading'}
        error={boot.status === 'error' ? boot.error : ''}
        selectedSlug={selectedSlug}
        onRetry={loadBootstrap}
        onOpenProject={openProject}
        onNewProject={() => setView('new')}
      />
    )
  } else if (view === 'new') {
    const defaults = {
      projectsRoot: boot.data?.defaults?.projectsRoot ?? '',
      episode:
        projects.length > 0
          ? suggestEpisode(projects)
          : boot.data?.defaults?.episode ?? suggestEpisode(projects),
    }
    content = (
      <WizardPage
        defaults={defaults}
        projects={projects}
        onCancel={() => setView('list')}
        onCreated={handleCreated}
      />
    )
  } else if (view === 'settings') {
    content = <SettingsPage pushToast={pushToast} />
  } else if (view === 'board') {
    content = selectedSlug ? (
      <BoardPage
        key={selectedSlug}
        slug={selectedSlug}
        onBack={() => setView('list')}
        onProjectUpdated={handleProjectUpdated}
        pushToast={pushToast}
      />
    ) : (
      <div className="vwb-page">
        <div className="vwb-page-head">
          <div>
            <h2 className="vwb-page-title">阶段看板</h2>
            <p className="vwb-page-sub">还没有选择一期。</p>
          </div>
        </div>
        <EmptyState
          icon="film"
          title="先选一期"
          text="去项目列表点一张卡片，就能看到这期 14 个阶段的状态、阻塞原因和待开哥确认的按钮。"
          actions={
            <button
              type="button"
              className="vwb-btn vwb-btn--primary"
              onClick={() => setView('list')}
            >
              去项目列表
            </button>
          }
        />
      </div>
    )
  } else {
    content = (
      <ProjectListPage
        projects={projects}
        loading={boot.status === 'loading'}
        error={boot.status === 'error' ? boot.error : ''}
        selectedSlug={selectedSlug}
        onRetry={loadBootstrap}
        onOpenProject={openProject}
        onNewProject={() => setView('new')}
      />
    )
  }

  return (
    <div className="vwb-app" data-view={view}>
      <header className="vwb-topbar">
        <div className="vwb-brand">
          <span className="vwb-brand-mark" aria-hidden="true">
            <Icon name="logo" size={22} />
          </span>
          <span className="vwb-brand-text">
            <span className="vwb-brand-title">BREAKING 科普 · 出片工作台</span>
            <span className="vwb-brand-sub">14 个阶段 · 4 个开哥确认点 · 版本永不覆盖</span>
          </span>
        </div>

        <nav className="vwb-nav" role="tablist" aria-label="工作台视图">
          {NAV.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              className="vwb-nav-btn"
              aria-selected={navKey === item.key}
              aria-controls="vwb-main"
              onClick={() => setView(item.key)}
            >
              <Icon name={item.icon} size={13} />
              {item.label}
              {item.key === 'board' && selectedProject ? (
                <span className="vwb-nav-chip">{selectedProject.episode || '看板'}</span>
              ) : null}
            </button>
          ))}
        </nav>

        <div className="vwb-topbar-actions">
          {MOCK ? (
            <span className="vwb-mock-chip" title="独立预览页使用 dev/mock.js 的手写数据，不连 Host">
              演示数据
            </span>
          ) : null}
          <button
            type="button"
            className="vwb-btn vwb-btn--primary"
            onClick={() => setView('new')}
            disabled={view === 'new'}
          >
            <Icon name="plus" size={14} />
            新建一期
          </button>
        </div>
      </header>

      <main className="vwb-main" id="vwb-main" role="tabpanel" aria-label={pageLabel}>
        <ErrorBoundary key={pageKey} label={pageLabel} onRetry={handleBoundaryRetry}>
          {content}
        </ErrorBoundary>
      </main>

      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}
