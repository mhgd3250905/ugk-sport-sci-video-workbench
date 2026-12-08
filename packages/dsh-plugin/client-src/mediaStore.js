/**
 * 右栏媒体预览的最小状态（含"右栏不可用"时的页内浮层兜底）。
 *
 * 为什么需要兜底：`sidebar.right.pane.tab` 是**会话作用域**的座位，而工作台是
 * `main` 整页——真机上打开工作台时没有挂载会话表面，`sidebarRight.openTab` 会抛
 * 「no session surface is mounted」。这时退回成工作台内的浮层预览，用户照样能看能听。
 *
 * 为什么不走 tab 参数：`useTabInfo()` 是 sidebar-right 包内部注入的钩子，第三方包
 * 不能 import 它（也不允许 require 任何 `@deepseek-ai/dsh-client-*`）。
 */

/** @type {{payload: object|null, listeners: Set<Function>}} */
const state = { payload: null, listeners: new Set() }

/**
 * @param {{project?: string, rel?: string, title?: string, kind?: string, inline?: boolean}|null} payload
 */
export function setMedia(payload) {
  state.payload = payload && typeof payload === 'object' ? payload : null
  for (const listener of [...state.listeners]) {
    try {
      listener(state.payload)
    } catch (error) {
      console.error('[video-workbench] media listener failed', error)
    }
  }
}

export function getMedia() {
  return state.payload
}

export function closeMedia() {
  setMedia(null)
}

/** @param {(payload: object|null) => void} listener */
export function subscribeMedia(listener) {
  state.listeners.add(listener)
  return () => state.listeners.delete(listener)
}
