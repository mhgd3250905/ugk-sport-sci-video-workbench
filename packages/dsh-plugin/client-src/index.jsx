/**
 * 插件前端入口（宿主侧维护，页面实现见 App.jsx / pages/*）。
 *
 * 只做四件事：
 *  1. 把 `styles.css` 以 <style> 注入（构建时 css 被读成文本，避免额外资源文件）；
 *  2. 在 `sidebar.panellist` 注册侧栏入口「出片工作台」（id 与 main 面板 key 同名）；
 *  3. 在 `main` 注册整页工作台；
 *  4. **hash 深链兜底**：带着 `#/p/<slug>/copy` 这类地址打开/刷新页面时，侧栏入口
 *     常驻组件负责把工作台面板选出来——否则页面停在会话视图，hash 里的页面永远不渲染。
 *
 * DSH 硬规矩：注册必须包在 `ctx.slots.inject(ownerKey, ...)` 里；资源用
 * `ctx.effect` 注册并返回清理；不 require 任何 `@deepseek-ai/dsh-client-*`。
 */
import React from 'react'
import styles from './styles.css'
import App from './App.jsx'
import SlotBoundary from './SlotBoundary.jsx'
import MediaPreviewTab from './MediaPreviewTab.jsx'
import { setMedia } from './mediaStore.js'

export const inject = ['slots', 'layout', 'sidebarRight', 'sidebarRightTabs']

/** 侧栏入口 id 必须与 main 面板 key 完全一致，侧栏才会把这个面板打开。 */
const PANEL_ID = 'pose-video'
const PANEL_LABEL = '出片工作台'

/** 右栏「媒体预览」页签的类型 id（也是 body 注册的 key）。 */
const MEDIA_TAB_ID = '@local/dsh-video-workbench/media'

/** 属于工作台的 hash 路由：命中就把面板选出来。 */
const WORKBENCH_HASH = /^#\/(projects|settings|p\/)/

/** 侧栏图标：原创几何（胶片框 + 播放三角），不用品牌素材。 */
function WorkbenchIcon(props) {
  const active = Boolean(props?.active)
  return (
    <svg
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      style={{ display: 'block', opacity: active ? 1 : 0.85 }}
    >
      <rect
        x="2.5"
        y="4.5"
        width="19"
        height="15"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
      />
      <path d="M10 9.2l5 2.8-5 2.8z" fill="currentColor" />
      <circle cx="6.2" cy="7.6" r="0.9" fill="currentColor" />
      <circle cx="6.2" cy="16.4" r="0.9" fill="currentColor" />
    </svg>
  )
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export function apply(ctx) {
  ctx.effect(() => {
    const element = document.createElement('style')
    element.dataset.vwb = 'video-workbench'
    element.textContent = styles
    document.head.appendChild(element)
    return () => element.remove()
  })

  // ── 右栏「媒体预览」页签 ─────────────────────────────────────────────
  // 类型 + body 都在这里注册；页面通过 openMedia(payload) 打开它。
  ctx.effect(() => {
    try {
      return ctx.sidebarRightTabs.register({
        id: MEDIA_TAB_ID,
        kind: 'vwb-media',
        title: () => '媒体预览',
      })
    } catch (error) {
      console.error('[video-workbench] 注册右栏媒体预览类型失败', error)
      return () => {}
    }
  }, 'video-workbench: media tab type')

  ctx.slots.inject('sidebar.right.pane.tab', () =>
    ctx.slots.register({ name: 'sidebar.right.pane.tab', key: MEDIA_TAB_ID }, MediaPreviewTab),
  )

  /**
   * 打开预览：优先右栏页签；工作台整页时没有会话表面，右栏会抛
   * 「no session surface is mounted」→ 退回页内浮层（MediaOverlay）。
   * @param {{project?: string, rel?: string, kind?: string, title?: string}} payload
   */
  const openMedia = (payload) => {
    setMedia({ ...payload, inline: true })
    try {
      ctx.sidebarRight.openTab('vwb-media')
      // 右栏接管了：撤掉页内浮层，避免两份同时显示
      setMedia({ ...payload, inline: false })
    } catch (error) {
      console.warn(
        '[video-workbench] 右栏预览不可用，改用页内浮层：',
        error instanceof Error ? error.message : error,
      )
    }
  }

  /** 把 hash 深链翻译成"打开工作台面板"。 */  const syncPanelWithHash = () => {
    const hash = window.location.hash || ''
    if (!WORKBENCH_HASH.test(hash)) return
    // 注意：Cordis 客户端里访问没在 inject 里声明的服务会直接抛
    // 「cannot get property "layout" without inject」，所以整段都要包在 try 里。
    try {
      const layout = ctx.layout
      if (!layout || typeof layout.selectPanel !== 'function') {
        console.error('[video-workbench] ctx.layout.selectPanel 不可用，hash 深链无法自动开面板', { hash })
        return
      }
      if (layout.panelInfo?.get?.()?.activePanelId !== PANEL_ID) {
        layout.selectPanel(PANEL_ID)
      }
    } catch (error) {
      console.error('[video-workbench] selectPanel 失败', error)
    }
  }

  /** 侧栏入口：常驻挂载，顺带负责深链兜底。 */
  function WorkbenchEntry(props) {
    React.useEffect(() => {
      syncPanelWithHash()
      const onHashChange = () => syncPanelWithHash()
      window.addEventListener('hashchange', onHashChange)
      return () => window.removeEventListener('hashchange', onHashChange)
      // 只在挂载时接一次；ctx 是闭包里的稳定对象
    }, [])
    return (
      <SlotBoundary name={`侧栏入口 ${PANEL_LABEL}`}>
        <WorkbenchIcon {...props} />
      </SlotBoundary>
    )
  }

  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      { name: 'sidebar.panellist', id: PANEL_ID, order: 40, label: PANEL_LABEL },
      WorkbenchEntry,
    ),
  )

  ctx.slots.inject('main', () =>
    ctx.slots.register(
      { name: 'main', key: PANEL_ID },
      () => (
        <SlotBoundary name={PANEL_LABEL}>
          <App openMedia={openMedia} />
        </SlotBoundary>
      ),
    ),
  )
}
