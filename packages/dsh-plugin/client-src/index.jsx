/**
 * 插件前端入口（宿主侧维护，页面实现见 App.jsx / pages/*）。
 *
 * 只做三件事：
 *  1. 把 `styles.css` 以 <style> 注入（构建时 css 被读成文本，避免额外资源文件）；
 *  2. 在 `sidebar.panellist` 注册侧栏入口「出片工作台」（id 与 main 面板 key 同名）；
 *  3. 在 `main` 注册整页工作台。
 *
 * DSH 硬规矩：注册必须包在 `ctx.slots.inject(ownerKey, ...)` 里；资源用
 * `ctx.effect` 注册并返回清理；不 require 任何 `@deepseek-ai/dsh-client-*`。
 */
import React from 'react'
import styles from './styles.css'
import App from './App.jsx'
import SlotBoundary from './SlotBoundary.jsx'

export const inject = ['slots']

/** 侧栏入口 id 必须与 main 面板 key 完全一致，侧栏才会把这个面板打开。 */
const PANEL_ID = 'pose-video'
const PANEL_LABEL = '出片工作台'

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

  ctx.slots.inject('sidebar.panellist', () =>
    ctx.slots.register(
      { name: 'sidebar.panellist', id: PANEL_ID, order: 40, label: PANEL_LABEL },
      (props) => (
        <SlotBoundary name={`侧栏入口 ${PANEL_LABEL}`}>
          <WorkbenchIcon {...props} />
        </SlotBoundary>
      ),
    ),
  )

  ctx.slots.inject('main', () =>
    ctx.slots.register(
      { name: 'main', key: PANEL_ID },
      () => (
        <SlotBoundary name={PANEL_LABEL}>
          <App />
        </SlotBoundary>
      ),
    ),
  )
}
