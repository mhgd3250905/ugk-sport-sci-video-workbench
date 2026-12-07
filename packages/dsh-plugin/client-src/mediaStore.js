/**
 * 右栏媒体预览的最小状态：
 *
 * 为什么不走 tab 参数：`useTabInfo()` 是 sidebar-right 包内部注入的钩子，第三方包
 * 不能 import 它（也不允许 require 任何 `@deepseek-ai/dsh-client-*`）。所以这里用
 * 一个**模块级小 store**：页面调 `openMedia(payload)` → 写 store → 让右栏打开已注册的
 * 页签；页签 body 订阅同一个 store 拿数据。两者在同一个 bundle 里，共享模块作用域。
 */

/** @type {{payload: object|null, listeners: Set<Function>}} */
const state = { payload: null, listeners: new Set() }

/**
 * @param {{project?: string, rel?: string, title?: string, kind?: string}} payload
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

/** @param {(payload: object|null) => void} listener */
export function subscribeMedia(listener) {
  state.listeners.add(listener)
  return () => state.listeners.delete(listener)
}
