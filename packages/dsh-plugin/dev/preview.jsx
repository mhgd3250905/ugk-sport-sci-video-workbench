/**
 * 独立预览入口（无 DSH 环境也能开）。
 *
 * 这个文件只在 `node packages/dsh-plugin/build.mjs --preview` 时打包，
 * 所以可以（且必须）把 react-dom/client 带进来；真正的宿主产物里不会用到它。
 */
import React from 'react'
import { createRoot } from 'react-dom/client'
import styles from '../client-src/styles.css'
import App from '../client-src/App.jsx'
import mock from './mock.js'

// api.js 看到这个全局变量就完全走 mock，一个网络请求都不发。
window.__VWB_MOCK__ = mock

// 正式入口由宿主 index.jsx 注入样式；独立预览这里自己注入同一份 CSS。
const style = document.createElement('style')
style.dataset.vwb = 'preview'
style.textContent = styles
document.head.appendChild(style)

const container = document.getElementById('root')
if (!container) {
  throw new Error('preview.html 缺少 #root 容器')
}

createRoot(container).render(<App />)
