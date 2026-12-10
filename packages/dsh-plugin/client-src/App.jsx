/**
 * 出片工作台 · App
 *
 * 视图由 hash 决定（UI v2：进项目默认落到「阶段工作台」= 画布 + 底部对话坞；
 * 14 站列表与旧页都收在「高级」折叠里）：
 *   #/projects         项目列表
 *   #/p/<slug>         阶段工作台（= #/p/<slug>/stage）
 *   #/p/<slug>/board   旧看板（高级）
 *   #/p/<slug>/pipeline 流水线（14 个工位：领工位 / 交件 / 检查 / 确认）
 *   #/p/<slug>/copy    文案编辑器
 *   #/p/<slug>/storyboard 分镜表
 *   #/p/<slug>/voice   配音
 *   #/p/<slug>/timeline 时间线
 *   #/p/<slug>/assets  素材
 *   #/p/<slug>/final   成片（含渲染队列）
 *   #/p/<slug>/versions 版本历史
 *   #/p/<slug>/chat    旧对话页（P1 之前）
 *   #/p/<slug>/gates   4 个确认点完整版（通过 / 退回写原因）
 *   #/settings         设置
 *
 * 只监听 `hashchange`，切视图就改 `window.location.hash`；无效 hash 用 replaceState 回落
 * 到 #/projects。刷新保持、浏览器前进/后退都走浏览器自己的历史。
 * 新建向导不是契约里的独立路由，属于项目列表的子页面，用内部状态表示。
 *
 * 数据全部来自 /video-workbench/*（mock 模式下走 dev/mock.js）；每个页面各包 ErrorBoundary。
 * `openMedia(payload)` 由宿主（index.jsx）注入右栏媒体预览；独立预览页没有右栏，
 * 这里退化成一个只写 console + toast 的实现，保证页面按钮不因缺 prop 而报错。
 */
import React, { useCallback, useEffect, useRef, useState } from 'react'
import * as api from './api.js'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import Icon from './components/Icons.jsx'
import { ToastViewport } from './components/Toast.jsx'
import ProjectTabs from './components/ProjectTabs.jsx'
import ProjectListPage from './pages/ProjectList.jsx'
import WizardPage from './pages/WizardPage.jsx'
import BoardPage from './pages/BoardPage.jsx'
import StagePage from './pages/StagePage.jsx'
import ChatPage from './pages/ChatPage.jsx'
import PipelinePage from './pages/PipelinePage.jsx'
import CopyEditorPage from './pages/CopyEditorPage.jsx'
import StoryboardPage from './pages/StoryboardPage.jsx'
import VoicePage from './pages/VoicePage.jsx'
import TimelinePage from './pages/TimelinePage.jsx'
import AssetsPage from './pages/AssetsPage.jsx'
import FinalPage from './pages/FinalPage.jsx'
import VersionsPage from './pages/VersionsPage.jsx'
import SettingsPage from './pages/SettingsPage.jsx'
import { ConfirmGatesPage } from './components/ConfirmGates.jsx'
import MediaOverlay from './MediaOverlay.jsx'
import { AppConfirmHost } from './components/AppConfirm.jsx'

/**
 * mock / 示例数据判定必须**在渲染时**做，不能放模块顶层：
 * dev/preview.jsx 是 `import App` 之后才写 `window.__VWB_MOCK__`（ES import 先于模块体执行），
 * 模块顶层判会永远是 false —— 顶栏就看不到「演示数据 · sample」角标。
 */
function mockFlags() {
  const mock = api.isMockMode()
  return { mock, sample: mock && Boolean(typeof window !== 'undefined' && window.__VWB_MOCK__?.sample) }
}

const DEFAULT_ROUTE = { name: 'projects' }

const TABS = new Set([
  'stage',
  'board',
  'pipeline',
  'copy',
  'storyboard',
  'voice',
  'timeline',
  'assets',
  'final',
  'versions',
  'chat',
  'gates',
])

/** 二级页面 → 页面标题（ErrorBoundary 的 label 与 main 的 aria-label 用）。 */
const TAB_LABEL = {
  stage: '阶段工作台',
  board: '阶段看板',
  pipeline: '流水线',
  copy: '文案编辑器',
  storyboard: '分镜表',
  voice: '配音',
  timeline: '时间线',
  assets: '素材',
  final: '成片',
  versions: '版本历史',
  chat: '旧对话页',
  gates: '确认点',
}

/** hash → 路由对象；不认识的返回 null（调用方回落到 #/projects）。 */
function readRoute() {
  const raw = String(typeof window !== 'undefined' ? window.location.hash : '').replace(/^#/, '')
  const segments = raw.split('/').filter(Boolean)
  if (segments.length === 0) return { ...DEFAULT_ROUTE }
  if (segments.length === 1 && segments[0] === 'projects') return { ...DEFAULT_ROUTE }
  if (segments.length === 1 && segments[0] === 'settings') return { name: 'settings' }
  if (segments[0] === 'p' && segments[1]) {
    const slug = decodeURIComponent(segments[1])
    // UI v2：进项目默认落到「阶段工作台」（画布 + 对话坞）；旧页都在「高级」里。
    const tab = segments[2] ?? 'stage'
    if (TABS.has(tab) && segments.length <= 3) {
      return { name: 'project', slug, tab }
    }
  }
  return null
}

/** 路由对象 → hash（阶段工作台用短形式 #/p/<slug>，和契约一致）。 */
function hashOf(route) {
  if (!route || route.name === 'projects') return '#/projects'
  if (route.name === 'settings') return '#/settings'
  const base = `#/p/${encodeURIComponent(route.slug)}`
  return route.tab && route.tab !== 'stage' ? `${base}/${route.tab}` : base
}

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

export default function App({ openMedia }) {
  const [route, setRoute] = useState(() => readRoute() ?? { ...DEFAULT_ROUTE })
  const [wizardOpen, setWizardOpen] = useState(false)
  const [boot, setBoot] = useState({ status: 'loading', data: null, error: '' })
  const [projects, setProjects] = useState([])
  const [toasts, setToasts] = useState([])
  const [boundaryRetry, setBoundaryRetry] = useState(0)
  const { mock: MOCK, sample: SAMPLE } = mockFlags()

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

  /**
   * 右栏媒体预览：宿主（index.jsx）会传 openMedia 进来。
   * 独立预览页（dev/preview.html）没有右侧栏，退化成一个只写 console + toast 的实现，
   * 这样页面里的「预览」按钮不会因为缺 prop 而报错或点了没反应。
   */
  const fallbackOpenMedia = useCallback(
    (payload) => {
      if (payload && typeof payload === 'object') {
        console.info('[video-workbench] openMedia（独立预览没有右侧栏）', payload)
      }
      pushToast?.(
        '已请求右栏预览：独立预览页没有右侧栏，正式环境里会打开「媒体预览」页签。',
        'info',
      )
    },
    [pushToast],
  )
  const openMediaFn = typeof openMedia === 'function' ? openMedia : fallbackOpenMedia

  useEffect(
    () => () => {
      for (const timer of toastTimers.current.values()) window.clearTimeout(timer)
      toastTimers.current.clear()
    },
    [],
  )

  // ── hash 路由：只监听 hashchange；无效 hash 回落 #/projects ─────────────
  useEffect(() => {
    const sync = () => {
      const next = readRoute()
      if (!next) {
        window.history.replaceState(null, '', '#/projects')
        setRoute({ ...DEFAULT_ROUTE })
        setWizardOpen(false)
      } else {
        setRoute(next)
        // EP.103 #1：路由落到「项目列表」时不关新建向导——
        // 右上「新建一期」在别的页面点一下会先把 hash 同步成 #/projects，
        // 紧跟的 hashchange 不能把刚打开的向导关掉（否则要连点两下）。
        if (next.name !== 'projects') setWizardOpen(false)
      }
    }
    window.addEventListener('hashchange', sync)
    if (!readRoute()) window.history.replaceState(null, '', '#/projects')
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  const navigate = useCallback((next) => {
    if (!next) return
    const hash = hashOf(next)
    if (window.location.hash === hash) {
      // 已经是这个页面：不写历史，但保证状态同步（比如看板当前也是短 hash）。
      setRoute(next.name === 'project' ? { ...next } : next)
      setWizardOpen(false)
      return
    }
    window.location.hash = hash
  }, [])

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

  const handleCreated = useCallback(
    async (result) => {
      const project = result?.project
      setWizardOpen(false)
      if (project?.slug) navigate({ name: 'project', slug: project.slug, tab: 'stage' })
      // 列表在后台刷新；失败也不该挡住进看板。
      try {
        const data = await api.listProjects()
        setProjects(Array.isArray(data.projects) ? data.projects : [])
      } catch {
        // 看板自己会拉数据，列表稍后可手动刷新
      }
      pushToast(
        `${project?.episode ? `${project.episode} ` : ''}「${project?.title ?? '新一期'}」已创建，从 ① 选题开始和 AI 聊。`,
        'ok',
      )
    },
    [navigate, pushToast],
  )
  // UI-V2 §新建：一键新建 → 直接进 ① 选题的空白对话（期号自动编，标题先叫「待定题」，定题时用选题卡回填）。
  const [creating, setCreating] = useState(false)
  const quickCreate = useCallback(async () => {
    if (creating) return
    setCreating(true)
    try {
      const episode =
        projects.length > 0 ? suggestEpisode(projects) : boot.data?.defaults?.episode ?? suggestEpisode(projects)
      const payload = { draft: true, episode, fromTemplate: true }
      const templateSrc = String(boot.data?.defaults?.templateSrc ?? '').trim()
      if (templateSrc !== '') payload.templateSrc = templateSrc
      const result = await api.createProject(payload)
      await handleCreated(result)
    } catch (cause) {
      pushToast?.(`新建失败：${cause instanceof Error ? cause.message : String(cause)}`, 'bad')
    } finally {
      setCreating(false)
    }
  }, [boot.data, creating, handleCreated, projects, pushToast])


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

  const openProject = useCallback(
    (project) => {
      const slug = typeof project === 'string' ? project : project?.slug
      if (!slug) return
      navigate({ name: 'project', slug, tab: 'stage' })
    },
    [navigate],
  )

  const selectedSlug = route.name === 'project' ? route.slug : ''
  const selectedProject = projects.find((project) => project.slug === selectedSlug) ?? null
  const navKey =
    route.name === 'settings' ? 'settings' : route.name === 'project' ? 'board' : 'list'
  const pageLabel =
    route.name === 'projects'
      ? wizardOpen
        ? '新建一期'
        : '项目列表'
      : route.name === 'settings'
        ? '设置'
        : TAB_LABEL[route.tab] ?? TAB_LABEL.board
  const pageKey = `${route.name}:${route.name === 'project' ? `${route.slug}:${route.tab}` : ''}:${
    wizardOpen ? 'new' : ''
  }:${boundaryRetry}`

  let content
  if (route.name === 'projects') {
    content = wizardOpen ? (
      <WizardPage
        defaults={{
          projectsRoot: boot.data?.defaults?.projectsRoot ?? '',
          episode:
            projects.length > 0
              ? suggestEpisode(projects)
              : boot.data?.defaults?.episode ?? suggestEpisode(projects),
        }}
        projects={projects}
        onCancel={() => setWizardOpen(false)}
        onCreated={handleCreated}
      />
    ) : (
      <ProjectListPage
        projects={projects}
        loading={boot.status === 'loading'}
        error={boot.status === 'error' ? boot.error : ''}
        selectedSlug={selectedSlug}
        onRetry={loadBootstrap}
        onOpenProject={openProject}
        onNewProject={quickCreate}
        onProjectsChanged={(list) => setProjects(Array.isArray(list) ? list : [])}
        pushToast={pushToast}
      />
    )
  } else if (route.name === 'settings') {
    content = <SettingsPage pushToast={pushToast} />
  } else {
    content = (
      <>
        <ProjectTabs
          slug={route.slug}
          tab={route.tab}
          project={selectedProject}
          onNavigate={navigate}
        />
        <ErrorBoundary key={pageKey} label={pageLabel} onRetry={handleBoundaryRetry}>
          {route.tab === 'stage' ? (
            <StagePage
              key={route.slug}
              slug={route.slug}
              pushToast={pushToast}
              onNavigate={navigate}
              onProjectUpdated={handleProjectUpdated}
            />
          ) : route.tab === 'chat' ? (
            <ChatPage
              key={route.slug}
              slug={route.slug}
              pushToast={pushToast}
              onProjectUpdated={handleProjectUpdated}
            />
          ) : route.tab === 'gates' ? (
            <ConfirmGatesPage
              key={route.slug}
              slug={route.slug}
              pushToast={pushToast}
              onProjectUpdated={handleProjectUpdated}
            />
          ) : route.tab === 'pipeline' ? (
            <PipelinePage
              key={route.slug}
              slug={route.slug}
              pushToast={pushToast}
              onNavigate={navigate}
            />
          ) : route.tab === 'copy' ? (
            <CopyEditorPage key={route.slug} slug={route.slug} pushToast={pushToast} />
          ) : route.tab === 'storyboard' ? (
            <StoryboardPage key={route.slug} slug={route.slug} pushToast={pushToast} />
          ) : route.tab === 'voice' ? (
            <VoicePage
              key={route.slug}
              slug={route.slug}
              pushToast={pushToast}
              openMedia={openMediaFn}
            />
          ) : route.tab === 'timeline' ? (
            <TimelinePage
              key={route.slug}
              slug={route.slug}
              pushToast={pushToast}
              openMedia={openMediaFn}
            />
          ) : route.tab === 'assets' ? (
            <AssetsPage
              key={route.slug}
              slug={route.slug}
              pushToast={pushToast}
              openMedia={openMediaFn}
            />
          ) : route.tab === 'final' ? (
            <FinalPage
              key={route.slug}
              slug={route.slug}
              pushToast={pushToast}
              openMedia={openMediaFn}
            />
          ) : route.tab === 'versions' ? (
            <VersionsPage key={route.slug} slug={route.slug} pushToast={pushToast} />
          ) : (
            <BoardPage
              key={route.slug}
              slug={route.slug}
              onBack={() => navigate({ name: 'projects' })}
              onProjectUpdated={handleProjectUpdated}
              pushToast={pushToast}
            />
          )}
        </ErrorBoundary>
      </>
    )
  }

  return (
    <div className="vwb-app" data-view={pageLabel}>
      <header className="vwb-topbar">
        <div className="vwb-brand">
          <span className="vwb-brand-mark" aria-hidden="true">
            <Icon name="logo" size={22} />
          </span>
          <span className="vwb-brand-text">
            <span className="vwb-brand-title">BREAKING 科普 · 出片工作台</span>
            <span className="vwb-brand-sub">6 个阶段 · 5 个关卡 · 版本永不覆盖</span>
          </span>
        </div>

        <nav className="vwb-nav" role="tablist" aria-label="工作台视图">
          <button
            type="button"
            role="tab"
            className="vwb-nav-btn"
            aria-selected={navKey === 'list'}
            aria-controls="vwb-main"
            onClick={() => navigate({ name: 'projects' })}
          >
            <Icon name="film" size={13} />
            项目列表
          </button>
          <button
            type="button"
            role="tab"
            className="vwb-nav-btn"
            aria-selected={navKey === 'board'}
            aria-controls="vwb-main"
            onClick={() =>
              navigate(selectedSlug ? { name: 'project', slug: selectedSlug, tab: 'stage' } : { name: 'projects' })
            }
            title={selectedSlug ? `打开 ${selectedSlug} 的阶段工作台（画布 + 对话坞）` : '先在项目列表里选一期'}
          >
            <Icon name="spark" size={13} />
            工作台
            {selectedProject ? <span className="vwb-nav-chip">{selectedProject.episode || '工作台'}</span> : null}
          </button>
          <button
            type="button"
            role="tab"
            className="vwb-nav-btn"
            aria-selected={navKey === 'settings'}
            aria-controls="vwb-main"
            onClick={() => navigate({ name: 'settings' })}
          >
            <Icon name="settings" size={13} />
            设置
          </button>
        </nav>

        <div className="vwb-topbar-actions">
          {MOCK ? (
            <span
              className="vwb-mock-chip"
              data-sample={SAMPLE ? 'true' : 'false'}
              title={
                SAMPLE
                  ? '示例数据（dev/mock.js sample:true）：手写样例，不连 Host；点到「采用」也只改演示内存'
                  : '独立预览页使用 dev/mock.js 的手写数据，不连 Host'
              }
            >
              {SAMPLE ? '示例数据' : '预览数据'}
            </span>
          ) : null}
          {route.name === 'projects' ? <button
            type="button"
            className="vwb-btn vwb-btn--primary"
            onClick={quickCreate}
            disabled={creating}
          >
            <Icon name="plus" size={14} />
            {creating ? '新建中…' : '新建一期'}
          </button> : null}
        </div>
      </header>

      <main className="vwb-main" id="vwb-main" aria-label={pageLabel}>
        <ErrorBoundary key={pageKey} label={pageLabel} onRetry={handleBoundaryRetry}>
          {content}
        </ErrorBoundary>
      </main>

      <AppConfirmHost />
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      {/* 右栏不可用（工作台整页时没有会话表面）时的页内预览兜底 */}
      <MediaOverlay />
    </div>
  )
}
