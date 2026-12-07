/* @local/dsh-video-workbench · 由 packages/dsh-plugin/build.mjs 生成，请勿手改 */
window.__ModuleLoader__.load({
  id: "@local/dsh-video-workbench",
  factory(require) {
    const module = { exports: {} };
    const exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// packages/dsh-plugin/client-src/index.jsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react24 = __toESM(require("react"), 1);

// packages/dsh-plugin/client-src/styles.css
var styles_default = "/*\n * 出片工作台 · 样式\n *\n * 规矩（见 docs/UI-CONTRACT.md §3）：\n *  1. 组件只用 --vwb-* 语义变量；--vwb-* 集中在 :root 映射到 DSH 的 --dsw-alias-* token。\n *  2. 不写死颜色、不判断深浅色：宿主切主题时 token 自动变，这里的派生色用 color-mix 算。\n *  3. 类名一律 vwb- 前缀，避免和外宿主样式互相影响。\n */\n\n:root {\n  --vwb-bg: var(--dsw-alias-bg-base, #fff);\n  --vwb-surface: var(--dsw-alias-bg-layer-1, #fff);\n  --vwb-text: var(--dsw-alias-label-primary, #111);\n  --vwb-text-dim: var(--dsw-alias-label-secondary, #666);\n  --vwb-border: var(--dsw-alias-border-l2, #e5e5e5);\n  --vwb-brand: var(--dsw-alias-brand-primary, #247bbf);\n  --vwb-ok: var(--dsw-alias-state-success-primary, #12a150);\n  --vwb-warn: var(--dsw-alias-state-warning-primary, #d98e00);\n  --vwb-bad: var(--dsw-alias-state-error-primary, #d93a3a);\n\n  /* 派生变量：全部由上面 9 个语义色 + 透明混合得到，不引入新的写死颜色。 */\n  --vwb-hairline: color-mix(in srgb, var(--vwb-text) 12%, transparent);\n  --vwb-hairline-strong: color-mix(in srgb, var(--vwb-text) 20%, transparent);\n  --vwb-surface-2: color-mix(in srgb, var(--vwb-text) 4%, var(--vwb-surface));\n  --vwb-surface-3: color-mix(in srgb, var(--vwb-text) 8%, var(--vwb-surface));\n  --vwb-brand-soft: color-mix(in srgb, var(--vwb-brand) 14%, transparent);\n  --vwb-ok-soft: color-mix(in srgb, var(--vwb-ok) 14%, transparent);\n  --vwb-warn-soft: color-mix(in srgb, var(--vwb-warn) 16%, transparent);\n  --vwb-bad-soft: color-mix(in srgb, var(--vwb-bad) 14%, transparent);\n  --vwb-on-brand: var(--dsw-alias-label-primary-inverted, #fff);\n  --vwb-scrim: var(--dsw-alias-bg-mask-3, rgba(0, 0, 0, 0.48));\n  --vwb-shadow:\n    0 1px 2px color-mix(in srgb, var(--vwb-text) 8%, transparent),\n    0 10px 28px -16px color-mix(in srgb, var(--vwb-text) 28%, transparent);\n  --vwb-shadow-modal:\n    0 2px 6px color-mix(in srgb, var(--vwb-text) 10%, transparent),\n    0 24px 64px -20px color-mix(in srgb, var(--vwb-text) 40%, transparent);\n\n  --vwb-radius: 14px;\n  --vwb-radius-sm: 9px;\n  --vwb-mono: ui-monospace, 'Cascadia Code', 'SF Mono', Consolas, 'Liberation Mono', monospace;\n  --vwb-ease: cubic-bezier(0.2, 0.7, 0.3, 1);\n}\n\n/* ── 基础 ─────────────────────────────────────────────────────────────── */\n\n.vwb-app {\n  box-sizing: border-box;\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  min-height: 100%;\n  padding: 22px 26px 48px;\n  background: var(--vwb-bg);\n  color: var(--vwb-text);\n  font-family: inherit;\n  font-size: 14px;\n  line-height: 1.55;\n  container-type: inline-size;\n  -webkit-font-smoothing: antialiased;\n}\n\n.vwb-app *,\n.vwb-app *::before,\n.vwb-app *::after {\n  box-sizing: border-box;\n}\n\n.vwb-app :focus-visible {\n  outline: 2px solid var(--vwb-brand);\n  outline-offset: 2px;\n}\n\n.vwb-app h1,\n.vwb-app h2,\n.vwb-app h3,\n.vwb-app h4,\n.vwb-app p {\n  margin: 0;\n}\n\n.vwb-mono {\n  font-family: var(--vwb-mono);\n  font-size: 0.92em;\n}\n\n.vwb-muted {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-visually-hidden {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  margin: -1px;\n  padding: 0;\n  overflow: hidden;\n  clip: rect(0 0 0 0);\n  white-space: nowrap;\n  border: 0;\n}\n\n/* ── 按钮 ─────────────────────────────────────────────────────────────── */\n\n.vwb-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 8px 14px;\n  border: 1px solid var(--vwb-border);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: 13px;\n  font-weight: 560;\n  line-height: 1.3;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background 0.15s var(--vwb-ease), border-color 0.15s var(--vwb-ease),\n    color 0.15s var(--vwb-ease), transform 0.1s var(--vwb-ease), opacity 0.15s var(--vwb-ease);\n}\n\n.vwb-btn:hover:not(:disabled) {\n  background: var(--vwb-surface-2);\n  border-color: var(--vwb-hairline-strong);\n}\n\n.vwb-btn:active:not(:disabled) {\n  transform: translateY(1px);\n}\n\n.vwb-btn:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n}\n\n.vwb-btn--primary {\n  background: var(--vwb-brand);\n  border-color: transparent;\n  color: var(--vwb-on-brand);\n}\n\n.vwb-btn--primary:hover:not(:disabled) {\n  background: color-mix(in srgb, var(--vwb-brand) 88%, var(--vwb-text));\n  border-color: transparent;\n}\n\n.vwb-btn--ghost {\n  background: transparent;\n}\n\n.vwb-btn--danger {\n  background: transparent;\n  border-color: color-mix(in srgb, var(--vwb-bad) 42%, transparent);\n  color: var(--vwb-bad);\n}\n\n.vwb-btn--danger:hover:not(:disabled) {\n  background: var(--vwb-bad-soft);\n  border-color: var(--vwb-bad);\n}\n\n.vwb-btn--sm {\n  padding: 5px 10px;\n  font-size: 12px;\n  border-radius: 7px;\n}\n\n.vwb-btn--icon {\n  padding: 6px;\n  width: 30px;\n  height: 30px;\n  border-radius: 8px;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-btn--icon:hover:not(:disabled) {\n  color: var(--vwb-text);\n}\n\n.vwb-btn-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  align-items: center;\n}\n\n/* ── 顶栏 / 视图切换 ──────────────────────────────────────────────────── */\n\n.vwb-topbar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px 18px;\n  padding-bottom: 16px;\n  border-bottom: 1px solid var(--vwb-hairline);\n}\n\n.vwb-brand {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n\n.vwb-brand-mark {\n  display: grid;\n  place-items: center;\n  width: 34px;\n  height: 34px;\n  flex: none;\n  border-radius: 10px;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-brand-text {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  line-height: 1.25;\n}\n\n.vwb-brand-title {\n  font-size: 15px;\n  font-weight: 680;\n  letter-spacing: 0.01em;\n  white-space: nowrap;\n}\n\n.vwb-brand-sub {\n  font-size: 11.5px;\n  color: var(--vwb-text-dim);\n  white-space: nowrap;\n}\n\n.vwb-nav {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  padding: 3px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-nav-btn {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 6px 13px;\n  border: 0;\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: 13px;\n  font-weight: 560;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background 0.15s var(--vwb-ease), color 0.15s var(--vwb-ease);\n}\n\n.vwb-nav-btn:hover {\n  color: var(--vwb-text);\n}\n\n.vwb-nav-btn[aria-selected='true'] {\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n  box-shadow: 0 1px 2px color-mix(in srgb, var(--vwb-text) 12%, transparent);\n}\n\n.vwb-nav-chip {\n  padding: 0 6px;\n  border-radius: 999px;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n  font-weight: 700;\n  letter-spacing: 0.02em;\n}\n\n.vwb-topbar-actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.vwb-mock-chip {\n  padding: 2px 8px;\n  border: 1px dashed color-mix(in srgb, var(--vwb-warn) 55%, transparent);\n  border-radius: 999px;\n  color: var(--vwb-warn);\n  font-size: 10.5px;\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n/* ── 页面骨架 ─────────────────────────────────────────────────────────── */\n\n.vwb-main {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  flex: 1;\n  min-width: 0;\n}\n\n.vwb-page {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  min-width: 0;\n  animation: vwb-fade-in 0.22s var(--vwb-ease);\n}\n\n.vwb-page-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-end;\n  justify-content: space-between;\n  gap: 12px 16px;\n}\n\n.vwb-page-title {\n  font-size: 20px;\n  font-weight: 680;\n  letter-spacing: 0.01em;\n}\n\n.vwb-page-sub {\n  margin-top: 2px;\n  color: var(--vwb-text-dim);\n  font-size: 12.5px;\n}\n\n.vwb-page-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  align-items: center;\n}\n\n/* ── 提示条 ───────────────────────────────────────────────────────────── */\n\n.vwb-banner {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px 12px;\n  padding: 10px 14px;\n  border: 1px solid color-mix(in srgb, var(--vwb-warn) 32%, transparent);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-banner-icon {\n  display: grid;\n  place-items: center;\n  width: 22px;\n  height: 22px;\n  flex: none;\n  border-radius: 50%;\n  background: color-mix(in srgb, var(--vwb-warn) 22%, transparent);\n  color: var(--vwb-warn);\n  font-size: 12px;\n  font-weight: 700;\n}\n\n.vwb-banner-text {\n  font-size: 12.5px;\n  font-weight: 560;\n}\n\n.vwb-banner-list {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  flex: 1;\n  min-width: 0;\n}\n\n.vwb-banner-link {\n  padding: 2px 8px;\n  border: 1px solid color-mix(in srgb, var(--vwb-warn) 34%, transparent);\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: 11.5px;\n  font-weight: 560;\n  cursor: pointer;\n}\n\n.vwb-banner-link:hover {\n  background: color-mix(in srgb, var(--vwb-warn) 18%, transparent);\n}\n\n/* ── 项目卡片 ─────────────────────────────────────────────────────────── */\n\n.vwb-grid-cards {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(256px, 1fr));\n  gap: 14px;\n}\n\n.vwb-project-card {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 16px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n  color: inherit;\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n  transition: transform 0.16s var(--vwb-ease), border-color 0.16s var(--vwb-ease),\n    box-shadow 0.16s var(--vwb-ease);\n}\n\n.vwb-project-card:hover {\n  transform: translateY(-2px);\n  border-color: color-mix(in srgb, var(--vwb-brand) 38%, var(--vwb-border));\n  box-shadow: var(--vwb-shadow);\n}\n\n.vwb-project-card[data-selected='true'] {\n  border-color: var(--vwb-brand);\n  box-shadow: 0 0 0 1px var(--vwb-brand) inset;\n}\n\n.vwb-card-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.vwb-ep {\n  padding: 2px 7px;\n  border-radius: 6px;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: 11px;\n  font-weight: 700;\n  letter-spacing: 0.04em;\n}\n\n.vwb-card-time {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n  white-space: nowrap;\n}\n\n.vwb-card-main {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  min-width: 0;\n}\n\n.vwb-card-title {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  min-height: 2.7em;\n  overflow: hidden;\n  font-size: 15px;\n  font-weight: 640;\n  line-height: 1.35;\n  overflow-wrap: anywhere;\n}\n\n.vwb-card-slug {\n  margin-top: 3px;\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-card-progress {\n  display: flex;\n  flex: none;\n  align-items: center;\n  gap: 10px;\n}\n\n/* 进度环（SVG，stroke-dasharray 驱动） */\n.vwb-ring {\n  position: relative;\n  display: grid;\n  place-items: center;\n  flex: none;\n}\n\n.vwb-ring svg {\n  display: block;\n  transform: rotate(-90deg);\n}\n\n.vwb-ring-track {\n  fill: none;\n  stroke: var(--vwb-surface-3);\n}\n\n.vwb-ring-value {\n  fill: none;\n  stroke: var(--vwb-brand);\n  stroke-linecap: round;\n  transition: stroke-dashoffset 0.5s var(--vwb-ease), stroke 0.2s linear;\n}\n\n.vwb-ring-value[data-tone='ok'] {\n  stroke: var(--vwb-ok);\n}\n\n.vwb-ring-center {\n  position: absolute;\n  inset: 0;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0;\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-variant-numeric: tabular-nums;\n  line-height: 1;\n  pointer-events: none;\n}\n\n.vwb-ring-center strong {\n  font-size: 12.5px;\n  font-weight: 700;\n  line-height: 1;\n}\n\n.vwb-ring-center span {\n  color: var(--vwb-text-dim);\n  font-size: 10px;\n  line-height: 1;\n}\n\n/* 14 段进度条 */\n.vwb-segbar {\n  display: flex;\n  gap: 2px;\n  height: 6px;\n  border-radius: 999px;\n  overflow: hidden;\n  background: var(--vwb-surface-3);\n}\n\n.vwb-seg {\n  flex-grow: 1;\n  flex-basis: 0;\n  min-width: 2px;\n  border-radius: 2px;\n  background: var(--vwb-surface-3);\n}\n\n.vwb-seg[data-tone='ok'] {\n  background: var(--vwb-ok);\n}\n\n.vwb-seg[data-tone='run'] {\n  background: var(--vwb-brand);\n}\n\n.vwb-seg[data-tone='warn'] {\n  background: var(--vwb-warn);\n}\n\n.vwb-seg[data-tone='bad'] {\n  background: var(--vwb-bad);\n}\n\n.vwb-card-foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.vwb-next {\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-next strong {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n.vwb-badges {\n  display: flex;\n  flex: none;\n  gap: 5px;\n}\n\n.vwb-badge {\n  padding: 2px 7px;\n  border-radius: 999px;\n  font-size: 10.5px;\n  font-weight: 650;\n  white-space: nowrap;\n}\n\n.vwb-badge--warn {\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n}\n\n.vwb-badge--bad {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-badge--ok {\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-badge--brand {\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-badge--dim {\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n}\n\n/* ── 空态 / 错误 / 加载 ───────────────────────────────────────────────── */\n\n.vwb-empty {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 10px;\n  padding: 52px 24px;\n  border: 1px dashed var(--vwb-hairline-strong);\n  border-radius: 16px;\n  text-align: center;\n}\n\n.vwb-empty-icon {\n  display: grid;\n  place-items: center;\n  width: 48px;\n  height: 48px;\n  margin-bottom: 2px;\n  border-radius: 14px;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-empty-title {\n  font-size: 16px;\n  font-weight: 660;\n}\n\n.vwb-empty-text {\n  max-width: 460px;\n  color: var(--vwb-text-dim);\n  font-size: 12.5px;\n  line-height: 1.7;\n}\n\n.vwb-empty-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  justify-content: center;\n  margin-top: 6px;\n}\n\n.vwb-error-panel {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 18px 20px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 30%, transparent);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-error-title {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  font-size: 13.5px;\n  font-weight: 650;\n  color: var(--vwb-bad);\n}\n\n.vwb-error-detail {\n  color: var(--vwb-text);\n  font-size: 12.5px;\n  overflow-wrap: anywhere;\n}\n\n.vwb-skel {\n  border-radius: 8px;\n  background: linear-gradient(\n    100deg,\n    var(--vwb-surface-2) 20%,\n    var(--vwb-surface-3) 42%,\n    var(--vwb-surface-2) 64%\n  );\n  background-size: 240% 100%;\n  animation: vwb-shimmer 1.3s linear infinite;\n}\n\n.vwb-skel--card {\n  height: 172px;\n  border-radius: var(--vwb-radius);\n  border: 1px solid var(--vwb-hairline);\n}\n\n.vwb-skel-page {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(256px, 1fr));\n  gap: 14px;\n}\n\n.vwb-skel-line {\n  height: 12px;\n}\n\n/* ── 看板 ─────────────────────────────────────────────────────────────── */\n\n.vwb-board {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  min-width: 0;\n}\n\n.vwb-board-head {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 18px 20px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-board-title-row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px 16px;\n}\n\n.vwb-board-heading {\n  display: flex;\n  align-items: baseline;\n  flex-wrap: wrap;\n  gap: 8px 10px;\n  min-width: 0;\n}\n\n.vwb-board-heading h2 {\n  font-size: 19px;\n  font-weight: 680;\n  line-height: 1.35;\n  overflow-wrap: anywhere;\n}\n\n.vwb-chip {\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  font-weight: 560;\n  white-space: nowrap;\n}\n\n.vwb-chip--brand {\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-board-actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.vwb-board-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px 12px;\n  font-size: 12px;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-current {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n}\n\n.vwb-current strong {\n  color: var(--vwb-text);\n  font-weight: 640;\n}\n\n.vwb-dir {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  padding: 5px 8px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 7px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10.8px;\n}\n\n.vwb-dir code {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  min-width: 0;\n}\n\n.vwb-progress-row {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n\n.vwb-progress-row .vwb-segbar {\n  flex: 1;\n  height: 8px;\n}\n\n.vwb-progress-label {\n  flex: none;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 11px;\n}\n\n.vwb-progress-label strong {\n  color: var(--vwb-text);\n  font-size: 13px;\n}\n\n.vwb-legend {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px 14px;\n  font-size: 11.5px;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-legend-item {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n}\n\n.vwb-legend-dot {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: var(--vwb-text-dim);\n}\n\n.vwb-legend-dot[data-tone='run'] {\n  background: var(--vwb-brand);\n}\n.vwb-legend-dot[data-tone='warn'] {\n  background: var(--vwb-warn);\n}\n.vwb-legend-dot[data-tone='ok'] {\n  background: var(--vwb-ok);\n}\n.vwb-legend-dot[data-tone='bad'] {\n  background: var(--vwb-bad);\n}\n\n.vwb-groups {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n}\n\n.vwb-group {\n  display: flex;\n  flex-direction: column;\n  gap: 9px;\n  min-width: 0;\n}\n\n.vwb-group-head {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n}\n\n.vwb-group-title {\n  font-size: 13.5px;\n  font-weight: 660;\n  letter-spacing: 0.02em;\n}\n\n.vwb-group-count {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n}\n\n.vwb-group-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(238px, 1fr));\n  gap: 10px;\n}\n\n.vwb-stage {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 12px 13px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-border);\n  border-radius: 11px;\n  background: var(--vwb-surface);\n  transition: border-color 0.15s var(--vwb-ease), background 0.15s var(--vwb-ease);\n}\n\n.vwb-stage:hover {\n  background: var(--vwb-surface-2);\n}\n\n.vwb-stage[data-tone='run'] {\n  border-left-color: var(--vwb-brand);\n}\n.vwb-stage[data-tone='warn'] {\n  border-left-color: var(--vwb-warn);\n}\n.vwb-stage[data-tone='ok'] {\n  border-left-color: var(--vwb-ok);\n}\n.vwb-stage[data-tone='bad'] {\n  border-left-color: var(--vwb-bad);\n}\n.vwb-stage[data-tone='todo'] {\n  border-left-color: var(--vwb-hairline-strong);\n}\n\n.vwb-stage-head {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.vwb-stage-order {\n  min-width: 18px;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n}\n\n.vwb-stage-title {\n  flex: 1;\n  min-width: 84px;\n  font-size: 13px;\n  font-weight: 620;\n  line-height: 1.35;\n}\n\n.vwb-gate {\n  padding: 0 5px;\n  border: 1px solid color-mix(in srgb, var(--vwb-warn) 36%, transparent);\n  border-radius: 5px;\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n  font-size: 9.5px;\n  font-weight: 650;\n  line-height: 16px;\n  white-space: nowrap;\n}\n\n/* 状态 pill */\n.vwb-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  padding: 1px 7px;\n  border-radius: 999px;\n  font-size: 10.5px;\n  font-weight: 620;\n  line-height: 17px;\n  white-space: nowrap;\n}\n\n.vwb-pill-dot {\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: currentColor;\n}\n\n.vwb-pill[data-tone='todo'] {\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n}\n\n.vwb-pill[data-tone='run'] {\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-pill[data-tone='warn'] {\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n}\n\n.vwb-pill[data-tone='ok'] {\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-pill[data-tone='bad'] {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-pill[data-tone='run'] .vwb-pill-dot {\n  animation: vwb-pulse 1.4s ease-in-out infinite;\n}\n\n.vwb-stage-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n.vwb-stage-version {\n  padding: 1px 6px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 5px;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10px;\n  line-height: 16px;\n}\n\n.vwb-stage-updated {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 9.8px;\n}\n\n.vwb-stage-note {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-stage[data-tone='bad'] .vwb-stage-note {\n  color: color-mix(in srgb, var(--vwb-bad) 72%, var(--vwb-text));\n}\n\n.vwb-blocked {\n  padding: 5px 8px;\n  border-radius: 6px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.vwb-blocked::before {\n  content: '🔒 ';\n}\n\n.vwb-stage-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  padding-top: 2px;\n}\n\n.vwb-stage-actions:empty {\n  display: none;\n}\n\n/* ── 最近确认 ─────────────────────────────────────────────────────────── */\n\n.vwb-history {\n  display: flex;\n  flex-direction: column;\n  padding: 16px 18px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-history-head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 4px;\n}\n\n.vwb-history-title {\n  font-size: 13.5px;\n  font-weight: 660;\n}\n\n.vwb-history-count {\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n}\n\n.vwb-hist-list {\n  display: flex;\n  flex-direction: column;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-hist-item {\n  display: grid;\n  grid-template-columns: 9px minmax(0, 1fr) auto;\n  gap: 10px;\n  align-items: start;\n  padding: 10px 0;\n  border-bottom: 1px solid var(--vwb-hairline);\n}\n\n.vwb-hist-item:last-child {\n  border-bottom: 0;\n  padding-bottom: 0;\n}\n\n.vwb-hist-dot {\n  width: 7px;\n  height: 7px;\n  margin-top: 6px;\n  border-radius: 50%;\n  background: var(--vwb-text-dim);\n}\n\n.vwb-hist-dot[data-tone='ok'] {\n  background: var(--vwb-ok);\n}\n.vwb-hist-dot[data-tone='warn'] {\n  background: var(--vwb-warn);\n}\n.vwb-hist-dot[data-tone='bad'] {\n  background: var(--vwb-bad);\n}\n.vwb-hist-dot[data-tone='run'] {\n  background: var(--vwb-brand);\n}\n\n.vwb-hist-body {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.vwb-hist-line {\n  font-size: 12.5px;\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-hist-line strong {\n  font-weight: 650;\n}\n\n.vwb-hist-line .vwb-muted {\n  margin-left: 5px;\n}\n\n.vwb-hist-note {\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.vwb-by {\n  margin-left: 6px;\n  padding: 0 5px;\n  border-radius: 4px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: 10px;\n}\n\n.vwb-hist-time {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n  white-space: nowrap;\n}\n\n/* ── 新建向导 ─────────────────────────────────────────────────────────── */\n\n.vwb-wizard {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  max-width: 780px;\n  width: 100%;\n  margin: 0 auto;\n  padding: 22px 24px 24px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 16px;\n  background: var(--vwb-surface);\n}\n\n.vwb-stepper {\n  display: flex;\n  flex-wrap: wrap;\n  margin: 0;\n  padding: 0;\n  gap: 4px 0;\n  list-style: none;\n}\n\n.vwb-step {\n  display: flex;\n  flex: 1;\n  align-items: center;\n  gap: 8px;\n  min-width: 140px;\n  color: var(--vwb-text-dim);\n  font-size: 12px;\n}\n\n.vwb-step:not(:last-child)::after {\n  content: '';\n  flex: 1;\n  height: 1px;\n  margin: 0 10px;\n  background: var(--vwb-hairline);\n}\n\n.vwb-step-num {\n  display: grid;\n  place-items: center;\n  width: 22px;\n  height: 22px;\n  flex: none;\n  border: 1px solid var(--vwb-hairline-strong);\n  border-radius: 50%;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 11px;\n  font-weight: 700;\n}\n\n.vwb-step[data-state='current'] {\n  color: var(--vwb-text);\n  font-weight: 620;\n}\n\n.vwb-step[data-state='current'] .vwb-step-num {\n  border-color: var(--vwb-brand);\n  background: var(--vwb-brand);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-step[data-state='done'] {\n  color: var(--vwb-text);\n}\n\n.vwb-step[data-state='done'] .vwb-step-num {\n  border-color: color-mix(in srgb, var(--vwb-ok) 45%, transparent);\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-wizard-body {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-height: 210px;\n}\n\n.vwb-wizard-title {\n  font-size: 16px;\n  font-weight: 660;\n}\n\n.vwb-wizard-desc {\n  margin-top: 2px;\n  color: var(--vwb-text-dim);\n  font-size: 12px;\n  line-height: 1.6;\n}\n\n.vwb-field-grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 14px;\n}\n\n.vwb-field {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  min-width: 0;\n}\n\n.vwb-field--wide {\n  grid-column: 1 / -1;\n}\n\n.vwb-field-label {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  font-size: 12.5px;\n  font-weight: 600;\n}\n\n.vwb-field-label .vwb-req {\n  margin-left: 4px;\n  color: var(--vwb-bad);\n  font-size: 11px;\n  font-weight: 600;\n}\n\n.vwb-field-count {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n  font-weight: 400;\n}\n\n.vwb-field-count[data-over='true'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-field-hint {\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  line-height: 1.55;\n}\n\n.vwb-field-error {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  color: var(--vwb-bad);\n  font-size: 11px;\n  line-height: 1.45;\n}\n\n.vwb-input,\n.vwb-select,\n.vwb-textarea {\n  width: 100%;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-border);\n  border-radius: 8px;\n  background: var(--vwb-bg);\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: 13px;\n  line-height: 1.45;\n  transition: border-color 0.15s var(--vwb-ease), box-shadow 0.15s var(--vwb-ease);\n}\n\n.vwb-input::placeholder,\n.vwb-textarea::placeholder {\n  color: color-mix(in srgb, var(--vwb-text-dim) 72%, transparent);\n}\n\n.vwb-input:focus,\n.vwb-select:focus,\n.vwb-textarea:focus {\n  outline: none;\n  border-color: var(--vwb-brand);\n  box-shadow: 0 0 0 3px var(--vwb-brand-soft);\n}\n\n.vwb-input--mono {\n  font-family: var(--vwb-mono);\n  font-size: 12px;\n}\n\n.vwb-textarea {\n  min-height: 84px;\n  resize: vertical;\n}\n\n.vwb-input[aria-invalid='true'],\n.vwb-textarea[aria-invalid='true'],\n.vwb-select[aria-invalid='true'] {\n  border-color: var(--vwb-bad);\n}\n\n.vwb-select {\n  appearance: none;\n  padding-right: 28px;\n  background-image: linear-gradient(45deg, transparent 50%, var(--vwb-text-dim) 50%),\n    linear-gradient(135deg, var(--vwb-text-dim) 50%, transparent 50%);\n  background-position: calc(100% - 15px) 55%, calc(100% - 10px) 55%;\n  background-size: 5px 5px, 5px 5px;\n  background-repeat: no-repeat;\n}\n\n.vwb-note-box {\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: 8px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n  line-height: 1.65;\n}\n\n.vwb-summary {\n  display: grid;\n  grid-template-columns: 104px minmax(0, 1fr);\n  gap: 0;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 10px;\n  overflow: hidden;\n}\n\n.vwb-summary-row {\n  display: contents;\n}\n\n.vwb-summary-key {\n  padding: 8px 12px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n}\n\n.vwb-summary-value {\n  padding: 8px 12px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  font-size: 12.5px;\n  overflow-wrap: anywhere;\n}\n\n.vwb-summary-row:last-child .vwb-summary-key,\n.vwb-summary-row:last-child .vwb-summary-value {\n  border-bottom: 0;\n}\n\n.vwb-summary-value[data-empty='true'] {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-form-error {\n  display: flex;\n  align-items: flex-start;\n  gap: 6px;\n  padding: 8px 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 30%, transparent);\n  border-radius: 8px;\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n  font-size: 12px;\n  line-height: 1.5;\n}\n\n.vwb-wizard-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding-top: 14px;\n  border-top: 1px solid var(--vwb-hairline);\n}\n\n.vwb-wizard-actions-right {\n  display: flex;\n  gap: 8px;\n  margin-left: auto;\n}\n\n/* ── 设置 ─────────────────────────────────────────────────────────────── */\n\n.vwb-settings {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  max-width: 900px;\n  width: 100%;\n}\n\n.vwb-section {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  padding: 16px 18px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-section-head {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n\n.vwb-section-title {\n  font-size: 13.5px;\n  font-weight: 660;\n}\n\n.vwb-section-desc {\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n  line-height: 1.6;\n}\n\n.vwb-form-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n  padding-top: 2px;\n}\n\n.vwb-dirty-hint {\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n}\n\n.vwb-doctor {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.vwb-doctor-summary {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n  font-size: 12.5px;\n}\n\n.vwb-doctor-summary strong {\n  font-weight: 660;\n}\n\n.vwb-doctor-list {\n  display: flex;\n  flex-direction: column;\n  margin: 0;\n  padding: 0;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 10px;\n  list-style: none;\n  overflow: hidden;\n}\n\n.vwb-check {\n  display: grid;\n  grid-template-columns: 22px minmax(0, 1fr);\n  gap: 2px 8px;\n  padding: 9px 12px;\n  border-bottom: 1px solid var(--vwb-hairline);\n}\n\n.vwb-check:last-child {\n  border-bottom: 0;\n}\n\n.vwb-check[data-ok='false'] {\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-check-icon {\n  display: grid;\n  place-items: center;\n  width: 18px;\n  height: 18px;\n  margin-top: 2px;\n  border-radius: 50%;\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n  font-size: 11px;\n  font-weight: 700;\n}\n\n.vwb-check[data-ok='false'] .vwb-check-icon {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-check-name {\n  font-family: var(--vwb-mono);\n  font-size: 12px;\n  font-weight: 640;\n}\n\n.vwb-check-detail {\n  grid-column: 2;\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.vwb-check-fix {\n  grid-column: 2;\n  color: var(--vwb-warn);\n  font-size: 11.5px;\n  line-height: 1.55;\n}\n\n.vwb-check-fix::before {\n  content: '↳ 修复：';\n  font-weight: 600;\n}\n\n/* ── 模态框 ───────────────────────────────────────────────────────────── */\n\n.vwb-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 80;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 20px;\n  background: var(--vwb-scrim);\n  animation: vwb-fade-in 0.15s var(--vwb-ease);\n}\n\n.vwb-modal {\n  display: flex;\n  flex-direction: column;\n  width: min(440px, 100%);\n  max-height: calc(100vh - 40px);\n  padding: 18px 20px 20px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 14px;\n  background: var(--vwb-surface);\n  box-shadow: var(--vwb-shadow-modal);\n  animation: vwb-pop 0.18s var(--vwb-ease);\n}\n\n.vwb-modal-head {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.vwb-modal-title {\n  font-size: 15px;\n  font-weight: 660;\n  line-height: 1.4;\n}\n\n.vwb-modal-desc {\n  color: var(--vwb-text-dim);\n  font-size: 12px;\n  line-height: 1.6;\n}\n\n.vwb-modal-body {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin: 14px 0 4px;\n  overflow-y: auto;\n}\n\n.vwb-modal-actions {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n  margin-top: 16px;\n}\n\n.vwb-modal-error {\n  margin-top: 10px;\n}\n\n/* ── Toast ───────────────────────────────────────────────────────────── */\n\n.vwb-toasts {\n  position: fixed;\n  right: 20px;\n  bottom: 20px;\n  z-index: 90;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  width: min(360px, calc(100vw - 32px));\n  pointer-events: none;\n}\n\n.vwb-toast {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: 10px;\n  background: var(--vwb-surface);\n  box-shadow: var(--vwb-shadow);\n  color: var(--vwb-text);\n  font-size: 12.5px;\n  line-height: 1.55;\n  pointer-events: auto;\n  animation: vwb-toast-in 0.2s var(--vwb-ease);\n}\n\n.vwb-toast[data-tone='ok'] {\n  border-left-color: var(--vwb-ok);\n}\n.vwb-toast[data-tone='warn'] {\n  border-left-color: var(--vwb-warn);\n}\n.vwb-toast[data-tone='bad'] {\n  border-left-color: var(--vwb-bad);\n}\n\n.vwb-toast-body {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.vwb-toast-close {\n  flex: none;\n  padding: 0;\n  border: 0;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: 15px;\n  line-height: 1;\n  cursor: pointer;\n}\n\n.vwb-toast-close:hover {\n  color: var(--vwb-text);\n}\n\n/* ── 崩溃兜底（ErrorBoundary / 宿主 SlotBoundary 共用） ─────────────── */\n\n.vwb-crash {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  margin: 16px;\n  padding: 16px 18px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 34%, transparent);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-text);\n  font-family: inherit;\n  font-size: 13px;\n}\n\n.vwb-crash-title {\n  color: var(--vwb-bad);\n  font-size: 14px;\n  font-weight: 680;\n}\n\n.vwb-crash-body {\n  font-size: 12.5px;\n  line-height: 1.65;\n}\n\n.vwb-crash-detail {\n  max-width: 100%;\n  padding: 6px 8px;\n  border-radius: 6px;\n  background: var(--vwb-surface);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 11px;\n  overflow-wrap: anywhere;\n}\n\n/* ── 动效 ─────────────────────────────────────────────────────────────── */\n\n@keyframes vwb-fade-in {\n  from {\n    opacity: 0;\n    transform: translateY(3px);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n\n@keyframes vwb-pop {\n  from {\n    opacity: 0;\n    transform: scale(0.97) translateY(4px);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n\n@keyframes vwb-toast-in {\n  from {\n    opacity: 0;\n    transform: translateY(8px);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n\n@keyframes vwb-shimmer {\n  from {\n    background-position: 140% 0;\n  }\n  to {\n    background-position: -40% 0;\n  }\n}\n\n@keyframes vwb-pulse {\n  0%,\n  100% {\n    opacity: 1;\n  }\n  50% {\n    opacity: 0.35;\n  }\n}\n\n.vwb-spin {\n  display: inline-block;\n  animation: vwb-spin 0.9s linear infinite;\n}\n\n@keyframes vwb-spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .vwb-app *,\n  .vwb-app *::before,\n  .vwb-app *::after {\n    animation-duration: 0.001ms !important;\n    animation-iteration-count: 1 !important;\n    transition-duration: 0.001ms !important;\n  }\n}\n\n/* ── 窄容器（侧栏面板 / 小窗口） ─────────────────────────────────────── */\n\n@container (max-width: 680px) {\n  .vwb-app {\n    padding: 16px 16px 40px;\n  }\n\n  .vwb-brand-sub,\n  .vwb-mock-chip {\n    display: none;\n  }\n\n  .vwb-field-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-summary {\n    grid-template-columns: 88px minmax(0, 1fr);\n  }\n\n  .vwb-hist-item {\n    grid-template-columns: 8px minmax(0, 1fr);\n  }\n\n  .vwb-hist-time {\n    grid-column: 2;\n    grid-row: 2;\n    margin-top: 2px;\n  }\n\n  .vwb-wizard {\n    padding: 18px 16px;\n  }\n}\n\n@container (max-width: 460px) {\n  .vwb-topbar {\n    align-items: stretch;\n  }\n\n  .vwb-nav {\n    order: 3;\n    width: 100%;\n    justify-content: space-between;\n  }\n\n  .vwb-nav-btn {\n    flex: 1;\n    justify-content: center;\n    padding: 6px 8px;\n  }\n\n  .vwb-topbar-actions {\n    margin-left: auto;\n  }\n\n  .vwb-grid-cards {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-group-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-step {\n    min-width: 100%;\n  }\n\n  .vwb-step:not(:last-child)::after {\n    display: none;\n  }\n\n  .vwb-progress-row {\n    flex-wrap: wrap;\n  }\n}\n\n/* ════════════════════════════════════════════════════════════════════════\n * W3：hash 路由二级导航 / 文案编辑器 / 分镜表 / 模型助手\n *\n * 新增类一律 vwb- 前缀，颜色只用 --vwb-*（派生色用 color-mix），不改上面已有规则。\n * ════════════════════════════════════════════════════════════════════════ */\n\n/* ── 一期内的二级导航（看板 / 文案 / 分镜） ───────────────────────────── */\n\n.vwb-project-shell {\n  min-width: 0;\n}\n\n.vwb-project-bar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px 16px;\n  padding: 10px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-project-id {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n\n.vwb-project-name {\n  font-size: 16px;\n  font-weight: 660;\n  letter-spacing: 0.01em;\n}\n\n.vwb-subnav {\n  display: inline-flex;\n  align-items: center;\n  gap: 2px;\n  padding: 3px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-subnav-btn {\n  padding: 5px 15px;\n  border: 0;\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: 12.5px;\n  font-weight: 600;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background 0.15s var(--vwb-ease), color 0.15s var(--vwb-ease);\n}\n\n.vwb-subnav-btn:hover {\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n}\n\n.vwb-subnav-btn[aria-current='page'] {\n  background: var(--vwb-brand);\n  color: var(--vwb-on-brand);\n  box-shadow: 0 1px 2px color-mix(in srgb, var(--vwb-text) 14%, transparent);\n}\n\n/* ── 文案实时指标条 ───────────────────────────────────────────────────── */\n\n.vwb-metrics {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: stretch;\n  gap: 1px;\n  overflow: hidden;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-metric {\n  display: flex;\n  flex: 1 1 0;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 132px;\n  padding: 10px 14px;\n  border-right: 1px solid var(--vwb-hairline);\n}\n\n.vwb-metric:last-child {\n  border-right: 0;\n}\n\n.vwb-metric--status {\n  flex: 1.5 1 240px;\n  flex-direction: row;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-metric-label {\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  letter-spacing: 0.02em;\n}\n\n.vwb-metric-value {\n  display: flex;\n  align-items: baseline;\n  gap: 5px;\n}\n\n.vwb-metric-value strong {\n  font-size: 20px;\n  font-weight: 680;\n  font-variant-numeric: tabular-nums;\n  line-height: 1.15;\n}\n\n.vwb-metric-unit {\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  white-space: nowrap;\n}\n\n.vwb-metrics[data-over='true'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 42%, transparent);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-metrics[data-over='true'] .vwb-metric-value strong {\n  color: var(--vwb-bad);\n}\n\n.vwb-metric-badge {\n  padding: 4px 10px;\n  border-radius: 999px;\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n  font-size: 11.5px;\n  font-weight: 650;\n  white-space: nowrap;\n}\n\n.vwb-metric-badge[data-over='true'] {\n  background: var(--vwb-bad);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-metric-analyzing {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  white-space: nowrap;\n}\n\n.vwb-dot {\n  display: inline-block;\n  width: 7px;\n  height: 7px;\n  flex: none;\n  border-radius: 50%;\n  background: var(--vwb-brand);\n}\n\n.vwb-dot--pulse {\n  animation: vwb-pulse 1.1s ease-in-out infinite;\n}\n\n/* ── 文案编辑器：两栏布局 ─────────────────────────────────────────────── */\n\n.vwb-copy-layout,\n.vwb-sb-layout {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) 302px;\n  gap: 16px;\n  align-items: start;\n}\n\n.vwb-copy-main,\n.vwb-sb-main {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n.vwb-copy-side,\n.vwb-sb-side {\n  position: sticky;\n  top: 12px;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.vwb-lines {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-line {\n  padding: 8px 10px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  transition: border-color 0.15s var(--vwb-ease), box-shadow 0.15s var(--vwb-ease);\n}\n\n.vwb-line:hover {\n  border-color: var(--vwb-hairline-strong);\n}\n\n.vwb-line[data-silent='true'] {\n  border-style: dashed;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-line[data-active='true'] {\n  border-color: var(--vwb-brand);\n  box-shadow: 0 0 0 3px var(--vwb-brand-soft);\n}\n\n.vwb-line-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  margin-bottom: 6px;\n}\n\n.vwb-line-key {\n  padding: 1px 7px;\n  border-radius: 6px;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: 11px;\n  font-weight: 700;\n}\n\n.vwb-line-stat {\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-line-flag {\n  padding: 1px 7px;\n  border-radius: 999px;\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n  font-size: 10.5px;\n  font-weight: 600;\n}\n\n.vwb-line-flag[data-tone='error'] {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-line-actions {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  margin-left: auto;\n}\n\n.vwb-line-silent-toggle {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  cursor: pointer;\n}\n\n.vwb-line-silent-toggle input {\n  accent-color: var(--vwb-brand);\n}\n\n.vwb-line-seconds {\n  width: 64px;\n  padding: 3px 6px;\n  font-size: 11px;\n}\n\n.vwb-line-input {\n  width: 100%;\n  padding: 7px 9px;\n  border: 1px solid transparent;\n  border-radius: 8px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: 13.5px;\n  line-height: 1.6;\n  overflow: hidden;\n  resize: none;\n  transition: border-color 0.15s var(--vwb-ease), box-shadow 0.15s var(--vwb-ease);\n}\n\n.vwb-line-input:hover {\n  border-color: var(--vwb-hairline-strong);\n}\n\n.vwb-line-input:focus {\n  outline: none;\n  border-color: var(--vwb-brand);\n  background: var(--vwb-surface);\n  box-shadow: 0 0 0 3px var(--vwb-brand-soft);\n}\n\n.vwb-line-readonly {\n  padding: 4px 2px;\n  font-size: 13.5px;\n  line-height: 1.65;\n  overflow-wrap: anywhere;\n}\n\n.vwb-add-line {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 9px;\n  border: 1px dashed var(--vwb-hairline-strong);\n  border-radius: var(--vwb-radius-sm);\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: 12.5px;\n  cursor: pointer;\n  transition: border-color 0.15s var(--vwb-ease), color 0.15s var(--vwb-ease),\n    background 0.15s var(--vwb-ease);\n}\n\n.vwb-add-line:hover {\n  border-color: var(--vwb-brand);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-banner--info {\n  border-color: color-mix(in srgb, var(--vwb-brand) 32%, transparent);\n  background: var(--vwb-brand-soft);\n}\n\n/* ── 右侧面板 / 问题清单 ──────────────────────────────────────────────── */\n\n.vwb-panel {\n  display: flex;\n  flex-direction: column;\n  gap: 9px;\n  padding: 12px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-panel-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.vwb-panel-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 13px;\n  font-weight: 660;\n}\n\n.vwb-panel-count {\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-problems-empty {\n  color: var(--vwb-text-dim);\n  font-size: 12px;\n  line-height: 1.6;\n}\n\n.vwb-problem-list,\n.vwb-missing-list {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  max-height: 420px;\n  margin: 0;\n  padding: 0;\n  overflow: auto;\n  list-style: none;\n}\n\n.vwb-problem {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  width: 100%;\n  padding: 7px 8px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-text-dim);\n  border-radius: 8px;\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: 12px;\n  text-align: left;\n  cursor: pointer;\n  transition: background 0.15s var(--vwb-ease), border-color 0.15s var(--vwb-ease);\n}\n\n.vwb-problem:hover {\n  background: var(--vwb-surface-2);\n}\n\n.vwb-problem[data-active='true'] {\n  border-color: var(--vwb-brand);\n  box-shadow: 0 0 0 2px var(--vwb-brand-soft);\n}\n\n.vwb-problem[data-tone='error'] {\n  border-left-color: var(--vwb-bad);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-problem[data-tone='warn'] {\n  border-left-color: var(--vwb-warn);\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-problem[data-tone='style'] {\n  border-left-color: var(--vwb-text-dim);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-problem-key {\n  flex: none;\n  margin-top: 1px;\n  padding: 1px 5px;\n  border-radius: 5px;\n  background: color-mix(in srgb, var(--vwb-text) 10%, transparent);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n  font-weight: 700;\n}\n\n.vwb-problem-body {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.vwb-problem-label {\n  color: var(--vwb-text-dim);\n  font-size: 10.5px;\n  font-weight: 650;\n}\n\n.vwb-problem-message {\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-problem[data-tone='error'] .vwb-problem-label {\n  color: var(--vwb-bad);\n}\n\n.vwb-problem[data-tone='warn'] .vwb-problem-label {\n  color: var(--vwb-warn);\n}\n\n.vwb-problem-legend {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 10px;\n  color: var(--vwb-text-dim);\n  font-size: 10.5px;\n}\n\n.vwb-problem-legend > span {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n}\n\n.vwb-mini-list {\n  display: flex;\n  flex-direction: column;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-mini-list li {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 4px 0;\n  border-bottom: 1px dashed var(--vwb-hairline);\n  font-size: 12px;\n}\n\n.vwb-mini-list li:last-child {\n  border-bottom: 0;\n}\n\n.vwb-mini-list span {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-mini-list strong {\n  font-weight: 600;\n  text-align: right;\n  overflow-wrap: anywhere;\n}\n\n.vwb-mini-list strong[data-tone='bad'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-mini-list strong[data-tone='warn'] {\n  color: var(--vwb-warn);\n}\n\n.vwb-mini-list strong[data-tone='ok'] {\n  color: var(--vwb-ok);\n}\n\n/* ── 底部操作条 ───────────────────────────────────────────────────────── */\n\n.vwb-actionbar {\n  position: sticky;\n  bottom: 0;\n  z-index: 5;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px 14px;\n  padding: 10px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n  box-shadow: var(--vwb-shadow);\n}\n\n.vwb-version-pick {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n}\n\n.vwb-version-label {\n  color: var(--vwb-text-dim);\n  font-size: 12px;\n  font-weight: 600;\n}\n\n.vwb-version-pick .vwb-select {\n  width: auto;\n  min-width: 258px;\n  max-width: 100%;\n  padding: 6px 28px 6px 10px;\n  font-size: 12px;\n}\n\n.vwb-actionbar-right {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  margin-left: auto;\n}\n\n.vwb-actionbar-state {\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n}\n\n/* ── 版本对比（diff） ─────────────────────────────────────────────────── */\n\n.vwb-diff {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n\n.vwb-diff-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px 16px;\n  padding: 12px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-diff-title {\n  font-size: 15px;\n  font-weight: 660;\n}\n\n.vwb-diff-summary {\n  margin-top: 2px;\n  color: var(--vwb-text-dim);\n  font-size: 12px;\n}\n\n.vwb-diff-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-diff-row {\n  display: grid;\n  grid-template-columns: 58px minmax(0, 1fr) minmax(0, 1fr);\n  gap: 10px;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-diff-key {\n  padding-top: 2px;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 11px;\n  font-weight: 700;\n}\n\n.vwb-diff-side {\n  min-width: 0;\n  padding: 6px 8px;\n  border-radius: 8px;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-diff-tag {\n  color: var(--vwb-text-dim);\n  font-size: 10px;\n  font-weight: 650;\n  letter-spacing: 0.04em;\n}\n\n.vwb-diff-text {\n  margin-top: 2px;\n  font-size: 12.5px;\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.vwb-diff-empty {\n  color: var(--vwb-text-dim);\n  font-style: italic;\n}\n\n.vwb-diff-row[data-change='changed'] {\n  border-color: color-mix(in srgb, var(--vwb-warn) 42%, transparent);\n}\n\n.vwb-diff-row[data-change='changed'] .vwb-diff-side[data-side='to'] {\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-diff-row[data-change='added'] {\n  border-color: color-mix(in srgb, var(--vwb-ok) 42%, transparent);\n}\n\n.vwb-diff-row[data-change='added'] .vwb-diff-side[data-side='to'] {\n  background: var(--vwb-ok-soft);\n}\n\n.vwb-diff-row[data-change='removed'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 42%, transparent);\n}\n\n.vwb-diff-row[data-change='removed'] .vwb-diff-side[data-side='from'] {\n  background: var(--vwb-bad-soft);\n}\n\n/* ── 自检报告（折叠） ─────────────────────────────────────────────────── */\n\n.vwb-report-card {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.vwb-report {\n  padding: 8px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-report summary {\n  font-size: 12.5px;\n  font-weight: 600;\n  cursor: pointer;\n}\n\n.vwb-report summary strong[data-verdict='ok'] {\n  color: var(--vwb-ok);\n}\n\n.vwb-report summary strong[data-verdict='bad'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-report-text {\n  max-height: 360px;\n  margin: 8px 0 0;\n  padding: 10px;\n  overflow: auto;\n  border-radius: 8px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-size: 11px;\n  line-height: 1.6;\n  white-space: pre-wrap;\n}\n\n.vwb-report-files {\n  margin-top: 6px;\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n}\n\n/* ── 模型助手面板 ─────────────────────────────────────────────────────── */\n\n.vwb-model {\n  gap: 10px;\n}\n\n.vwb-model-state {\n  max-width: 152px;\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10px;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-model-state[data-available='yes'] {\n  color: var(--vwb-ok);\n}\n\n.vwb-model-state[data-available='no'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-model-line {\n  font-size: 11.5px;\n  line-height: 1.55;\n}\n\n.vwb-model-actions {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 6px;\n}\n\n.vwb-model-actions .vwb-btn {\n  width: 100%;\n}\n\n.vwb-model-off {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.vwb-model-reason {\n  display: flex;\n  align-items: flex-start;\n  gap: 6px;\n  padding: 8px 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 26%, transparent);\n  border-radius: 8px;\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n  font-size: 12px;\n  line-height: 1.55;\n}\n\n.vwb-model-reason svg {\n  margin-top: 2px;\n}\n\n.vwb-model-hint {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n  line-height: 1.6;\n}\n\n.vwb-link {\n  color: var(--vwb-brand);\n  text-decoration: underline;\n  text-underline-offset: 2px;\n}\n\n.vwb-link:hover {\n  text-decoration-thickness: 2px;\n}\n\n.vwb-model-running {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px 10px;\n  border: 1px dashed var(--vwb-hairline-strong);\n  border-radius: 8px;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-model-running-line {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 11.5px;\n  font-weight: 600;\n}\n\n.vwb-model-stream {\n  max-height: 150px;\n  margin: 0;\n  padding: 8px;\n  overflow: auto;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 6px;\n  background: var(--vwb-surface);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n  line-height: 1.55;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-model-result {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-ok) 30%, transparent);\n  border-radius: 8px;\n  background: var(--vwb-ok-soft);\n}\n\n.vwb-model-result-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.vwb-model-result-head strong {\n  font-size: 12.5px;\n}\n\n.vwb-model-result-meta {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 10.5px;\n}\n\n.vwb-model-result .vwb-report {\n  background: var(--vwb-surface);\n}\n\n/* ── 分镜表 ───────────────────────────────────────────────────────────── */\n\n.vwb-sb-summary {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px 18px;\n  padding: 10px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n  font-size: 12.5px;\n}\n\n.vwb-sb-summary strong {\n  font-size: 15px;\n  font-weight: 680;\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-sb-summary [data-missing='true'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-sb-summary-warn {\n  color: var(--vwb-bad);\n  font-weight: 600;\n}\n\n.vwb-sb-summary-right {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  margin-left: auto;\n  color: var(--vwb-text-dim);\n  font-size: 11.5px;\n}\n\n.vwb-sb-scroll {\n  overflow-x: auto;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-sb-table {\n  width: 100%;\n  min-width: 880px;\n  border-collapse: collapse;\n  font-size: 12.5px;\n}\n\n.vwb-sb-table th {\n  position: sticky;\n  top: 0;\n  z-index: 1;\n  padding: 8px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: 11px;\n  font-weight: 650;\n  text-align: left;\n  white-space: nowrap;\n}\n\n.vwb-sb-table td {\n  padding: 6px 8px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  vertical-align: top;\n}\n\n.vwb-sb-table tbody tr:last-child td {\n  border-bottom: 0;\n}\n\n.vwb-sb-row[data-missing='true'] {\n  background: color-mix(in srgb, var(--vwb-bad) 5%, transparent);\n}\n\n.vwb-sb-row[data-missing='true'] td:first-child {\n  box-shadow: inset 3px 0 0 var(--vwb-bad);\n}\n\n.vwb-sb-row[data-invalid='true'] {\n  background: color-mix(in srgb, var(--vwb-warn) 7%, transparent);\n}\n\n.vwb-sb-col-index {\n  width: 78px;\n}\n\n.vwb-sb-col-seconds {\n  width: 104px;\n}\n\n.vwb-sb-col-flag {\n  width: 74px;\n}\n\n.vwb-sb-rownum {\n  display: block;\n  margin-bottom: 3px;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: 11px;\n  font-weight: 700;\n}\n\n.vwb-sb-rowbtns {\n  display: flex;\n  gap: 2px;\n}\n\n.vwb-sb-rowbtns .vwb-btn--icon {\n  padding: 2px 5px;\n  font-size: 11px;\n  line-height: 1.2;\n}\n\n.vwb-sb-input {\n  padding: 5px 7px;\n  font-size: 12px;\n}\n\n.vwb-sb-textarea {\n  min-height: 44px;\n  padding: 5px 7px;\n  font-size: 12px;\n  line-height: 1.5;\n  resize: vertical;\n}\n\n.vwb-sb-seconds {\n  width: 72px;\n  padding: 5px 7px;\n  font-size: 12px;\n}\n\n.vwb-version-view {\n  max-width: 720px;\n}\n\n/* ── W3 响应式（容器宽度，不是视口） ─────────────────────────────────── */\n\n@container (max-width: 920px) {\n  .vwb-copy-layout,\n  .vwb-sb-layout {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-copy-side,\n  .vwb-sb-side {\n    position: static;\n  }\n\n  .vwb-metric {\n    min-width: 116px;\n  }\n}\n\n@container (max-width: 620px) {\n  .vwb-project-bar {\n    align-items: flex-start;\n    flex-direction: column;\n  }\n\n  .vwb-subnav {\n    width: 100%;\n    justify-content: space-between;\n  }\n\n  .vwb-subnav-btn {\n    flex: 1;\n    text-align: center;\n  }\n\n  .vwb-metrics {\n    flex-direction: column;\n  }\n\n  .vwb-metric {\n    border-right: 0;\n    border-bottom: 1px solid var(--vwb-hairline);\n  }\n\n  .vwb-metric:last-child {\n    border-bottom: 0;\n  }\n\n  .vwb-actionbar {\n    position: static;\n  }\n\n  .vwb-version-pick {\n    width: 100%;\n  }\n\n  .vwb-version-pick .vwb-select {\n    flex: 1;\n    min-width: 0;\n  }\n\n  .vwb-actionbar-right {\n    width: 100%;\n  }\n\n  .vwb-diff-row {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-diff-key {\n    display: none;\n  }\n\n  .vwb-model-actions {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n";

// packages/dsh-plugin/client-src/App.jsx
var import_react21 = __toESM(require("react"), 1);

// packages/dsh-plugin/client-src/api.js
var PREFIX = "/video-workbench";
var MOCK_KEY = "__VWB_MOCK__";
function isMockMode() {
  return typeof window !== "undefined" && Boolean(window[MOCK_KEY]);
}
async function request(path, { method = "GET", body } = {}) {
  const init = { method, headers: { accept: "application/json" } };
  if (body !== void 0) {
    init.headers["content-type"] = "application/json";
    init.body = JSON.stringify(body);
  }
  let response;
  try {
    response = await fetch(PREFIX + path, init);
  } catch {
    throw new Error(
      "连不上工作台服务（网络请求失败）。请确认「出片工作台」插件已启用，然后刷新页面再试。"
    );
  }
  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`工作台服务返回了无法解析的内容（HTTP ${response.status}）。请刷新页面后重试。`);
  }
  if (!payload || payload.ok !== true) {
    const message = payload && typeof payload.message === "string" && payload.message.trim() !== "" ? payload.message : `工作台服务返回错误（HTTP ${response.status}）。`;
    const error = new Error(message);
    if (payload && typeof payload.code === "string") error.code = payload.code;
    error.status = response.status;
    throw error;
  }
  return payload;
}
var STATE_LABEL = {
  todo: "待定",
  running: "进行中",
  needs_review: "待开哥确认",
  done: "已定",
  failed: "失败"
};
function clone(value) {
  if (value === void 0) return void 0;
  if (typeof structuredClone === "function") return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}
function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
async function offline(work) {
  await delay(120 + Math.floor(Math.random() * 160));
  return work();
}
function mockState() {
  const state2 = typeof window !== "undefined" ? window[MOCK_KEY] : null;
  if (!state2) throw new Error("演示数据不可用（window.__VWB_MOCK__ 不存在）。");
  if (!state2.details) state2.details = {};
  return state2;
}
function pad2(value) {
  return String(value).padStart(2, "0");
}
function shanghaiLabel(date = /* @__PURE__ */ new Date()) {
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1e3);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())} ${pad2(shifted.getUTCHours())}:${pad2(shifted.getUTCMinutes())}`;
}
function nowStamp() {
  const date = /* @__PURE__ */ new Date();
  return { at: date.toISOString(), atLabel: shanghaiLabel(date) };
}
function refreshProject(project, stamp) {
  const byId = new Map(project.stages.map((stage) => [stage.id, stage]));
  for (const stage of project.stages) {
    const missing = (stage.dependsOn ?? []).filter((id) => byId.get(id)?.state !== "done");
    stage.ready = missing.length === 0;
    stage.blockedReason = stage.ready ? "" : `前置阶段未定：${missing.map((id) => `${id}(${STATE_LABEL[byId.get(id)?.state] ?? "待定"})`).join("、")}`;
  }
  const counts = { todo: 0, running: 0, needs_review: 0, done: 0, failed: 0 };
  for (const stage of project.stages) {
    counts[stage.state] = (counts[stage.state] ?? 0) + 1;
  }
  const next = project.stages.find((stage) => stage.state !== "done") ?? null;
  project.progress = {
    done: counts.done,
    total: project.stages.length,
    counts
  };
  project.nextStage = next ? { id: next.id, title: next.title } : null;
  const at = stamp ?? nowStamp();
  project.updatedAt = at.at;
  project.updatedAtLabel = at.atLabel;
  return project;
}
function pickBrief(project) {
  return {
    slug: project.slug,
    title: project.title,
    episode: project.episode,
    createdAt: project.createdAt,
    createdAtLabel: project.createdAtLabel,
    updatedAt: project.updatedAt,
    updatedAtLabel: project.updatedAtLabel,
    progress: clone(project.progress),
    nextStage: clone(project.nextStage)
  };
}
function syncBriefList(state2, project) {
  const index = state2.projects.findIndex((item) => item.slug === project.slug);
  const brief = pickBrief(project);
  if (index >= 0) state2.projects[index] = brief;
  else state2.projects.unshift(brief);
}
function findInternalDetail(slug) {
  const state2 = mockState();
  const existing = state2.details[slug];
  if (existing?.project) return existing;
  const brief = state2.projects.find((item) => item.slug === slug);
  if (!brief) throw new Error(`找不到项目「${slug}」。`);
  const project = emptyProject(state2, brief.slug, brief.title, brief.episode);
  refreshProject(project);
  const entry = { project, history: [] };
  state2.details[slug] = entry;
  syncBriefList(state2, project);
  return entry;
}
function emptyProject(state2, slug, title, episode) {
  const root = String(state2.defaults?.projectsRoot ?? "").replace(/[\\/]+$/, "");
  const stamp = nowStamp();
  const stages = (state2.stageDefs ?? []).map((def) => ({
    id: def.id,
    order: def.order,
    title: def.title,
    group: def.group,
    gate: Boolean(def.gate),
    description: def.description ?? "",
    state: "todo",
    stateLabel: STATE_LABEL.todo,
    version: null,
    note: "",
    ready: (def.dependsOn ?? []).length === 0,
    blockedReason: "",
    dependsOn: clone(def.dependsOn ?? []),
    updatedAtLabel: ""
  }));
  return {
    slug,
    title,
    episode,
    createdAt: stamp.at,
    createdAtLabel: stamp.atLabel,
    updatedAt: stamp.at,
    updatedAtLabel: stamp.atLabel,
    progress: { done: 0, total: stages.length, counts: { todo: stages.length, running: 0, needs_review: 0, done: 0, failed: 0 } },
    nextStage: stages.length ? { id: stages[0].id, title: stages[0].title } : null,
    dir: root ? `${root}\\${slug}` : slug,
    spec: { width: 1080, height: 1920, fps: 30, maxSec: 90 },
    stages
  };
}
function mockSlug(title, episode) {
  const ascii = String(title ?? "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);
  if (ascii) return ascii;
  const match = /^EP\.(\d{1,3})$/i.exec(String(episode ?? ""));
  return match ? `ep-${String(Number(match[1])).padStart(2, "0")}` : "ep";
}
function mockBootstrap() {
  const state2 = mockState();
  return {
    settings: clone(state2.settings),
    projects: clone(state2.projects),
    defaults: clone(state2.defaults)
  };
}
function mockCreateProject(input = {}) {
  const state2 = mockState();
  const title = String(input.title ?? "").trim();
  if (title === "") throw new Error("标题不能为空。");
  const episode = String(input.episode ?? "").trim();
  if (episode !== "" && !/^EP\.\d{1,3}$/.test(episode)) {
    throw new Error("期号格式应为 EP.05 这种（EP. + 数字）。");
  }
  if (state2.projects.some((item) => item.episode === episode && episode !== "") && episode !== "") {
    throw new Error(`期号 ${episode} 已存在，换一个期号再试。`);
  }
  let slug = mockSlug(title, episode);
  if (state2.projects.some((item) => item.slug === slug)) slug = `${slug}-2`;
  const project = emptyProject(state2, slug, title, episode);
  const stamp = nowStamp();
  project.createdAt = stamp.at;
  project.createdAtLabel = stamp.atLabel;
  const briefFields = input.brief && typeof input.brief === "object" ? input.brief : {};
  const filled = Object.values(briefFields).some(
    (value) => typeof value === "string" && value.trim() !== ""
  );
  if (filled) {
    const briefStage = project.stages.find((stage) => stage.id === "brief");
    if (briefStage) {
      briefStage.state = "needs_review";
      briefStage.stateLabel = STATE_LABEL.needs_review;
      briefStage.version = "v001";
      briefStage.note = [
        briefFields.audience ? `受众：${briefFields.audience}` : "",
        briefFields.thesis ? `论点：${briefFields.thesis}` : ""
      ].filter(Boolean).join("；");
      briefStage.updatedAtLabel = stamp.atLabel;
    }
  }
  refreshProject(project, stamp);
  state2.projects.unshift(pickBrief(project));
  state2.details[slug] = {
    project,
    history: [
      {
        at: stamp.at,
        atLabel: stamp.atLabel,
        action: "create",
        stage: "brief",
        version: null,
        note: `从 TEMPLATE 创建 ${slug}`,
        by: "工作台"
      },
      ...filled ? [
        {
          at: stamp.at,
          atLabel: stamp.atLabel,
          action: "run",
          stage: "brief",
          version: "v001",
          note: "新建向导写入选题三件套，等开哥确认",
          by: "工作台"
        }
      ] : []
    ]
  };
  return { project: clone(project), seeded: input.fromTemplate !== false };
}
function mockApprove(slug, stageId, note) {
  const state2 = mockState();
  const entry = findInternalDetail(slug);
  const stage = entry.project.stages.find((item) => item.id === stageId);
  if (!stage) throw new Error(`项目里没有阶段「${stageId}」。`);
  if (stage.state === "todo") {
    throw new Error(`阶段「${stage.title}」还没开始，不能通过（先产出内容再确认）。`);
  }
  const stamp = nowStamp();
  const cleanNote = typeof note === "string" ? note.trim() : "";
  const fresh = stage.state !== "done";
  if (fresh) {
    stage.state = "done";
    stage.stateLabel = STATE_LABEL.done;
    stage.note = cleanNote || "开哥已确认通过";
    stage.updatedAtLabel = stamp.atLabel;
  }
  refreshProject(entry.project, stamp);
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: "approve",
    stage: stageId,
    version: stage.version,
    note: cleanNote || (fresh ? "通过" : "重复通过（幂等）"),
    by: "开哥"
  });
  syncBriefList(state2, entry.project);
  return { project: clone(entry.project), history: clone(entry.history.slice(0, 20)) };
}
function mockReject(slug, stageId, note) {
  const state2 = mockState();
  const entry = findInternalDetail(slug);
  const stage = entry.project.stages.find((item) => item.id === stageId);
  if (!stage) throw new Error(`项目里没有阶段「${stageId}」。`);
  if (stage.state === "todo") {
    throw new Error(`阶段「${stage.title}」还没开始，没有可退回的内容。`);
  }
  const cleanNote = typeof note === "string" ? note.trim() : "";
  if (cleanNote === "") throw new Error("退回必须写原因，否则下一轮不知道要改什么。");
  const stamp = nowStamp();
  stage.state = "running";
  stage.stateLabel = STATE_LABEL.running;
  stage.note = cleanNote;
  stage.updatedAtLabel = stamp.atLabel;
  refreshProject(entry.project, stamp);
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: "reject",
    stage: stageId,
    version: stage.version,
    note: cleanNote,
    by: "开哥"
  });
  syncBriefList(state2, entry.project);
  return { project: clone(entry.project), history: clone(entry.history.slice(0, 20)) };
}
function mockGetProject(slug) {
  const entry = findInternalDetail(slug);
  return { project: clone(entry.project), history: clone(entry.history.slice(0, 20)) };
}
function mockSettingsUpdate(patch = {}) {
  const state2 = mockState();
  const next = { ...state2.settings };
  for (const [key, value] of Object.entries(patch)) {
    if (key in next && value !== void 0 && value !== null && value !== "") next[key] = value;
  }
  next.width = Math.min(4096, Math.max(320, Math.round(Number(next.width) || 1080)));
  next.height = Math.min(4096, Math.max(320, Math.round(Number(next.height) || 1920)));
  next.fps = Math.min(120, Math.max(1, Math.round(Number(next.fps) || 30)));
  next.encoder = next.encoder === "nvenc" ? "nvenc" : "x264";
  state2.settings = next;
  return { settings: clone(next) };
}
function mockAnalyze(lines) {
  const state2 = mockState();
  if (typeof state2.analyzeCopy !== "function") {
    throw new Error("演示数据缺少 analyzeCopy（dev/mock.js 版本不一致，重新构建预览页再试）。");
  }
  return clone(state2.analyzeCopy(lines));
}
function mockNormalizeLines(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((item, index) => {
    const source = item && typeof item === "object" ? item : { text: item };
    const key = typeof source.key === "string" && source.key.trim() !== "" ? source.key.trim() : `L${index + 1}`;
    return {
      key,
      text: typeof source.text === "string" ? source.text : "",
      silent: typeof source.silent === "number" && source.silent > 0 ? source.silent : null
    };
  });
}
function mockNextVersionId(history) {
  const max = Object.keys(history).reduce((acc, id) => {
    const number = Number.parseInt(String(id).replace(/^v/i, ""), 10);
    return Number.isFinite(number) ? Math.max(acc, number) : acc;
  }, 0);
  return `v${String(max + 1).padStart(3, "0")}`;
}
function mockCopyEntry(slug) {
  const state2 = mockState();
  if (!state2.copy || typeof state2.copy !== "object") state2.copy = {};
  let entry = state2.copy[slug];
  if (!entry) {
    const analysis = mockAnalyze([]);
    entry = {
      doc: {
        version: null,
        lines: [],
        metrics: analysis.metrics,
        problems: analysis.problems,
        updatedAtLabel: ""
      },
      versions: [],
      history: {},
      labels: {},
      notes: {}
    };
    state2.copy[slug] = entry;
  }
  if (!entry.history) entry.history = {};
  if (!entry.labels) entry.labels = {};
  if (!entry.notes) entry.notes = {};
  return entry;
}
function mockRebuildCopyVersions(entry) {
  const ids = Object.keys(entry.history).sort();
  entry.versions = ids.slice().reverse().map((id) => {
    const analysis = mockAnalyze(entry.history[id]);
    return {
      id,
      current: entry.doc?.version === id,
      createdAtLabel: entry.labels[id] ?? "",
      chars: analysis.metrics.chars,
      lines: analysis.metrics.lines,
      ok: analysis.metrics.ok,
      note: entry.notes[id] ?? ""
    };
  });
}
function mockGetCopy(slug) {
  const entry = mockCopyEntry(slug);
  return { copy: clone(entry.doc), versions: clone(entry.versions) };
}
function mockSaveCopy(slug, lines, note) {
  const entry = mockCopyEntry(slug);
  const normalized = mockNormalizeLines(lines);
  const analysis = mockAnalyze(normalized);
  const version = mockNextVersionId(entry.history);
  const label = shanghaiLabel();
  entry.history[version] = normalized;
  entry.labels[version] = label;
  entry.notes[version] = typeof note === "string" && note.trim() !== "" ? note.trim() : "工作台保存文案";
  entry.doc = {
    version,
    lines: clone(normalized),
    metrics: analysis.metrics,
    problems: analysis.problems,
    updatedAtLabel: label
  };
  mockRebuildCopyVersions(entry);
  return { copy: clone(entry.doc), versions: clone(entry.versions) };
}
function mockRunCopyCheck(slug) {
  const entry = mockCopyEntry(slug);
  const lines = entry.history[entry.doc.version] ?? entry.doc.lines ?? [];
  const analysis = mockAnalyze(lines);
  const report = buildMockCopyReport(entry.doc, analysis);
  return {
    ok: analysis.metrics.ok,
    report,
    files: entry.doc.version ? [`stages/copy/${entry.doc.version}/copy-check.md`] : [],
    copy: clone(entry.doc),
    versions: clone(entry.versions)
  };
}
function buildMockCopyReport(doc, analysis) {
  const out = [];
  out.push(`文案自检报告（${doc.version ?? "无版本"} · 演示数据）`);
  out.push("key      字数      秒  问题");
  for (const row of analysis.rows) {
    if (row.silent) {
      out.push(`${String(row.key).padEnd(8)}   -  ${row.seconds.toFixed(1).padStart(6)}  （静音场景）`);
      continue;
    }
    out.push(
      `${String(row.key).padEnd(8)}${String(row.chars).padStart(5)}${row.seconds.toFixed(1).padStart(7)}  ${row.problems.length ? row.problems.join("；") : "ok"}`
    );
  }
  const metrics = analysis.metrics;
  out.push("");
  out.push(
    `合计 ${metrics.chars} 字，口播 ≈ ${metrics.spokenSeconds.toFixed(1)} s，示范动作 ${metrics.demoActions} 个 × ${metrics.demoSec} s，Tag 3 s，估算总长 ≈ ${metrics.estimatedSeconds.toFixed(1)} s（上限 ${metrics.maxSec} s，字数上限 ${metrics.maxChars}）`
  );
  if (metrics.overChars > 0) out.push(`超字数 ${metrics.overChars} 字：先删研究/引用段`);
  if (metrics.overSeconds > 0) out.push(`估算超时 ${metrics.overSeconds.toFixed(1)} s`);
  out.push(metrics.ok ? "PASS" : "FAIL");
  return out.join("\n");
}
function mockGetCopyDiff(slug, fromArg, toArg) {
  const entry = mockCopyEntry(slug);
  const state2 = mockState();
  const ids = Object.keys(entry.history).sort();
  if (ids.length < 2) throw new Error("只有一版文案，没有可对比的上一版。");
  const sorted = ids.slice().reverse();
  const to = toArg || entry.doc.version || sorted[0];
  const from = fromArg || sorted.find((id) => id !== to) || ids[Math.max(0, ids.length - 2)];
  if (!(from in entry.history)) throw new Error(`读不到版本 ${from} 的文案`);
  if (!(to in entry.history)) throw new Error(`读不到版本 ${to} 的文案`);
  const result = state2.diffCopy(entry.history[from], entry.history[to]);
  return { from, to, rows: clone(result.rows), summary: clone(result.summary) };
}
function mockStoryboardEntry(slug) {
  const state2 = mockState();
  if (!state2.storyboard || typeof state2.storyboard !== "object") state2.storyboard = {};
  let entry = state2.storyboard[slug];
  if (!entry) {
    entry = {
      doc: { version: null, rows: [], missingAssets: [], totalSeconds: 0, updatedAtLabel: "" },
      versions: [],
      history: {},
      labels: {},
      notes: {}
    };
    state2.storyboard[slug] = entry;
  }
  if (!entry.history) entry.history = {};
  if (!entry.labels) entry.labels = {};
  if (!entry.notes) entry.notes = {};
  return entry;
}
function mockNormalizeStoryboardRows(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.map((row, index) => {
    const seconds = Number(row?.seconds);
    return {
      index: index + 1,
      scene: String(row?.scene ?? "").trim(),
      copy: String(row?.copy ?? "").trim(),
      picture: String(row?.picture ?? "").trim(),
      asset: String(row?.asset ?? "").trim(),
      seconds: Number.isFinite(seconds) && seconds > 0 ? Math.round(seconds * 100) / 100 : 0
    };
  });
}
function mockRebuildStoryboardVersions(entry) {
  const state2 = mockState();
  const ids = Object.keys(entry.history).sort();
  entry.versions = ids.slice().reverse().map((id) => {
    const analysis = state2.analyzeStoryboard(entry.history[id]);
    return {
      id,
      current: entry.doc?.version === id,
      createdAtLabel: entry.labels[id] ?? "",
      rows: analysis.rows.length,
      seconds: analysis.totalSeconds,
      missing: analysis.missingAssets.length,
      note: entry.notes[id] ?? ""
    };
  });
}
function mockGetStoryboard(slug) {
  const entry = mockStoryboardEntry(slug);
  return { storyboard: clone(entry.doc), versions: clone(entry.versions) };
}
function mockSaveStoryboard(slug, rows, note) {
  const entry = mockStoryboardEntry(slug);
  const state2 = mockState();
  const normalized = state2.analyzeStoryboard(mockNormalizeStoryboardRows(rows));
  const version = mockNextVersionId(entry.history);
  const label = shanghaiLabel();
  entry.history[version] = normalized.rows;
  entry.labels[version] = label;
  entry.notes[version] = typeof note === "string" && note.trim() !== "" ? note.trim() : "工作台保存分镜";
  entry.doc = {
    version,
    rows: clone(normalized.rows),
    missingAssets: [...normalized.missingAssets],
    totalSeconds: normalized.totalSeconds,
    updatedAtLabel: label
  };
  mockRebuildStoryboardVersions(entry);
  return { storyboard: clone(entry.doc), versions: clone(entry.versions) };
}
var MOCK_MODEL_TEXT = {
  "write-copy": [
    "1. 手腕一撑地就响，你是不是也以为自己废了？先别急。",
    "2. 多数时候不是关节有问题，是支撑姿势不对，压力全压在手腕上。",
    "3. 我是开哥，跳了十年 breaking，手腕的坑我踩过太多次。",
    "4. 今天三个动作，把支撑练稳：内旋、外旋、前压抬起。",
    "5. 第一个，内旋压腕。手掌撑地，前臂固定，慢慢把重心压到拇指根部。",
    "6. 十次一组，每次停两秒，内侧有拉伸感就对了，别压到疼。",
    "7. 第二个，外旋。手背贴地，肘伸直，肩慢慢往前送。",
    "8. 这个动作练的是小臂外侧，撑地不稳的人这里通常没力。",
    "9. 第三个，前压抬起。跪坐，手背贴地，指尖朝前，用体重慢慢压。",
    "10. 记住：疼就停，麻就退，别硬扛。",
    "11. 练两周，你会感觉撑地那一下稳很多。片尾「手腕训练助手」有跟练版。"
  ].join("\n"),
  "review-copy": [
    "逐句看下来，三个问题必须先处理：",
    "",
    "1. 第 10 句「预防受伤」是硬禁词，平台审核会卡，改成「让撑地更稳」。",
    "2. 第 11 句同时有研究结论和两个数字，但没有出处：补出处，或者整句删掉。",
    "3. 第 12 句 46 字偏长，建议拆成两句，中间留一个 0.3 秒停顿。",
    "",
    "另外「——」读出来不自然，换成逗号；第 4 句的示范动作 key 顺序没问题。",
    "",
    "结论：改完上面三处再跑一次自检，预计 68 s 左右，预算内。"
  ].join("\n"),
  storyboard: [
    "| # | 场景 | 口播 | 画面 | 素材 | 时长（秒） |",
    "|---|---|---|---|---|---|",
    "| 1 | 开场钩子 | 手腕一撑地就响 | 手腕撑地特写 + 声音波纹 | scene-hook | 4.2 |",
    "| 2 | 常见误区 | 多数时候不是关节坏了 | 骨骼图标注「不是关节问题」 | scene-myth | 6.5 |",
    "| 3 | 自我介绍 | 我是开哥 | 开哥出镜 |  | 3.5 |",
    "| 4 | 三动作预告 | 今天三个动作 | 三个动作九宫格点亮 | scene-intro | 5 |",
    "| 5 | 动作一 内旋 | 第一个，内旋压腕 | 侧面机位 + 手腕角度高亮 | clip-pronation | 8 |",
    "| 6 | 次数提示 | 做十次，每次停两秒 | 数字字卡 10 × 2 s | card-reps-1 | 4 |",
    "| 7 | 动作二 外旋 | 第二个，外旋 | 顶视角手背贴地 | clip-supination | 8 |",
    "| 8 | 静音示范 |  | 小臂外侧慢镜头 | clip-forearm-close | 4 |",
    "| 9 | 动作三 前压 | 第三个，前压抬起 | 正面机位 | clip-extensor | 8.5 |",
    "| 10 | 错误示范 | 塌腕、耸肩 | 错误姿势红叉对比 |  | 5 |",
    "| 11 | 进度对比 | 练两周就稳很多 | 前后对比各 3 秒 | clip-progress | 6 |",
    "| 12 | 收尾 | 片尾有跟练版 | 片尾卡片 + 二维码 | card-cta | 5 |"
  ].join("\n"),
  "asset-spec": [
    "需新做的素材（2 条）：",
    "",
    "1. 素材 id：scene-myth",
    "   用途：解释「不是关节坏了」的误区，对应第 2 句口播。",
    "   画面：骨骼示意图 + 文字标注，几何正面，无人物动作。",
    "   时长建议：6.5 s，循环 1 次。",
    "",
    "2. 素材 id：clip-progress",
    "   用途：两周前后对比，对应第 11 句口播。",
    "   画面：左右分屏，各 3 s 支撑画面，keypoints 标注手腕角度。",
    "   机位：side 与 q34 各一版，帧率 30。",
    "",
    "其余行素材现成可复用：scene-hook、scene-intro、clip-pronation、clip-supination、clip-extensor、card-reps-1、card-cta。"
  ].join("\n")
};
var MOCK_MODEL_USAGE = {
  "write-copy": { promptTokens: 812, completionTokens: 396, totalTokens: 1208 },
  "review-copy": { promptTokens: 934, completionTokens: 268, totalTokens: 1202 },
  storyboard: { promptTokens: 1046, completionTokens: 512, totalTokens: 1558 },
  "asset-spec": { promptTokens: 1180, completionTokens: 454, totalTokens: 1634 }
};
function mockModelTextToLines(text, existing = []) {
  const parsed = [];
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const match = /^\s*(\d{1,3})\s*[.、)]\s*(.+)$/.exec(raw);
    if (match) parsed.push(match[2].trim());
  }
  return parsed.map((value, index) => ({
    key: existing[index]?.key ?? `L${index + 1}`,
    text: value,
    silent: null
  }));
}
function mockModelTableToRows(text) {
  const rows = [];
  let header = null;
  for (const raw of String(text ?? "").split(/\r?\n/)) {
    const line = raw.trim();
    if (!line.startsWith("|")) continue;
    const cells = line.replace(/^\|/, "").replace(/\|$/, "").split("|").map((cell) => cell.trim());
    if (cells.every((cell) => /^:?-{2,}:?$/.test(cell) || cell === "")) continue;
    if (!header) {
      header = cells;
      continue;
    }
    const numbers = /-?\d+(?:\.\d+)?/.exec(cells[5] ?? "");
    rows.push({
      index: rows.length + 1,
      scene: cells[1] ?? "",
      copy: cells[2] ?? "",
      picture: cells[3] ?? "",
      asset: cells[4] ?? "",
      seconds: numbers ? Number(numbers[0]) : 0
    });
  }
  return rows;
}
function mockGetModel() {
  const state2 = mockState();
  if (!state2.model) throw new Error("演示数据缺少 model（dev/mock.js 版本不一致）。");
  return { model: clone(state2.model) };
}
async function mockRunModel(slug, action, input = {}, options = {}) {
  const state2 = mockState();
  const status = state2.model;
  if (!status || !status.available) {
    const error = new Error(status?.reason || "模型暂不可用：宿主没有配置可用的模型。");
    error.code = "model-unavailable";
    throw error;
  }
  const def = (status.actions ?? []).find((item) => item.id === action);
  if (!def) throw new Error(`未知的模型动作：${action}`);
  const full = MOCK_MODEL_TEXT[action];
  if (!full) throw new Error(`这个动作（${action}）在演示数据里没有输出。`);
  const onStream = typeof options.onStream === "function" ? options.onStream : null;
  if (onStream) {
    for (let end = 40; end < full.length; end += 40) {
      await delay(160);
      onStream(full.slice(0, Math.min(end, full.length)));
    }
    await delay(120);
    onStream(full);
  } else {
    await delay(900);
  }
  const result = {
    ok: true,
    action,
    text: full,
    usage: clone(MOCK_MODEL_USAGE[action] ?? {}),
    model: status.model,
    saved: false
  };
  if (action === "write-copy") {
    const lines = mockModelTextToLines(full, mockCopyEntry(slug).doc.lines);
    result.proposal = { lines, metrics: mockAnalyze(lines).metrics };
  } else if (action === "storyboard") {
    result.proposal = { rows: mockModelTableToRows(full) };
  }
  return result;
}
async function getBootstrap() {
  if (isMockMode()) return offline(mockBootstrap);
  return request("/bootstrap");
}
async function listProjects() {
  if (isMockMode()) return offline(() => ({ projects: clone(mockState().projects) }));
  return request("/projects");
}
async function createProject(input = {}) {
  if (isMockMode()) return offline(() => mockCreateProject(input));
  return request("/projects", { method: "POST", body: input });
}
async function getProject(slug) {
  if (isMockMode()) return offline(() => mockGetProject(slug));
  return request(`/projects/${encodeURIComponent(slug)}`);
}
async function approveStage(slug, stage, note) {
  if (isMockMode()) return offline(() => mockApprove(slug, stage, note));
  return request(`/projects/${encodeURIComponent(slug)}/approve`, {
    method: "POST",
    body: note ? { stage, note } : { stage }
  });
}
async function rejectStage(slug, stage, note) {
  if (isMockMode()) return offline(() => mockReject(slug, stage, note));
  return request(`/projects/${encodeURIComponent(slug)}/reject`, {
    method: "POST",
    body: { stage, note }
  });
}
async function getSettings() {
  if (isMockMode()) return offline(() => ({ settings: clone(mockState().settings) }));
  return request("/settings");
}
async function saveSettings(patch) {
  if (isMockMode()) return offline(() => mockSettingsUpdate(patch));
  return request("/settings", { method: "POST", body: patch });
}
async function runDoctor() {
  if (isMockMode()) return offline(() => clone(mockState().doctor));
  return request("/doctor");
}
async function getCopy(slug) {
  if (isMockMode()) return offline(() => mockGetCopy(slug));
  return request(`/projects/${encodeURIComponent(slug)}/copy`);
}
async function saveCopy(slug, lines, note) {
  if (isMockMode()) return offline(() => mockSaveCopy(slug, lines, note));
  const body = { lines };
  if (typeof note === "string" && note.trim() !== "") body.note = note.trim();
  return request(`/projects/${encodeURIComponent(slug)}/copy`, { method: "POST", body });
}
async function analyzeCopyDraft(slug, lines) {
  if (isMockMode()) return offline(() => mockAnalyze(lines));
  return request(`/projects/${encodeURIComponent(slug)}/copy/analyze`, {
    method: "POST",
    body: { lines }
  });
}
async function runCopyCheck(slug) {
  if (isMockMode()) return offline(() => mockRunCopyCheck(slug));
  return request(`/projects/${encodeURIComponent(slug)}/copy/check`, { method: "POST", body: {} });
}
async function getCopyDiff(slug, from, to) {
  if (isMockMode()) return offline(() => mockGetCopyDiff(slug, from, to));
  const query = new URLSearchParams();
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  const suffix = query.toString() ? `?${query.toString()}` : "";
  return request(`/projects/${encodeURIComponent(slug)}/copy/diff${suffix}`);
}
async function getStoryboard(slug) {
  if (isMockMode()) return offline(() => mockGetStoryboard(slug));
  return request(`/projects/${encodeURIComponent(slug)}/storyboard`);
}
async function saveStoryboard(slug, rows, note) {
  if (isMockMode()) return offline(() => mockSaveStoryboard(slug, rows, note));
  const body = { rows };
  if (typeof note === "string" && note.trim() !== "") body.note = note.trim();
  return request(`/projects/${encodeURIComponent(slug)}/storyboard`, { method: "POST", body });
}
async function getModelStatus() {
  if (isMockMode()) return offline(() => mockGetModel());
  return request("/model");
}
async function runModel(slug, action, input = {}, options = {}) {
  if (isMockMode()) return offline(() => mockRunModel(slug, action, input, options));
  const body = { action };
  if (input && typeof input === "object" && Object.keys(input).length > 0) body.input = input;
  return request(`/projects/${encodeURIComponent(slug)}/model`, { method: "POST", body });
}

// packages/dsh-plugin/client-src/components/ErrorBoundary.jsx
var import_react = __toESM(require("react"), 1);
var ErrorBoundary = class extends import_react.default.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error("[video-workbench] 页面崩溃", error, info);
  }
  retry = () => {
    this.setState({ error: null });
    this.props.onRetry?.();
  };
  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return /* @__PURE__ */ import_react.default.createElement("div", { className: "vwb-crash", role: "alert" }, /* @__PURE__ */ import_react.default.createElement("div", { className: "vwb-crash-title" }, "这一页没能显示出来"), /* @__PURE__ */ import_react.default.createElement("div", { className: "vwb-crash-body" }, this.props.label ? `${this.props.label}：` : "", "界面渲染时出错，但项目数据没有丢，可以点「重试」重新加载；如果反复失败，去设置页跑一次「运行环境自检」。"), /* @__PURE__ */ import_react.default.createElement("div", { className: "vwb-crash-detail" }, String(error?.message ?? error)), /* @__PURE__ */ import_react.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--primary", onClick: this.retry }, "重试"));
  }
};

// packages/dsh-plugin/client-src/components/Icons.jsx
var import_react2 = __toESM(require("react"), 1);
var PATHS = {
  logo: /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("rect", { x: "2.6", y: "4.6", width: "18.8", height: "14.8", rx: "3", fill: "none", stroke: "currentColor", strokeWidth: "1.7" }), /* @__PURE__ */ import_react2.default.createElement("path", { d: "M9.8 9.1l5.1 2.9-5.1 2.9z", fill: "currentColor" }), /* @__PURE__ */ import_react2.default.createElement("circle", { cx: "6.3", cy: "7.5", r: "0.9", fill: "currentColor" }), /* @__PURE__ */ import_react2.default.createElement("circle", { cx: "6.3", cy: "16.5", r: "0.9", fill: "currentColor" })),
  plus: /* @__PURE__ */ import_react2.default.createElement("path", { d: "M12 5v14M5 12h14", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round" }),
  refresh: /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement(
    "path",
    {
      d: "M20 11a8 8 0 1 0-2.3 5.7",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      strokeLinecap: "round"
    }
  ), /* @__PURE__ */ import_react2.default.createElement("path", { d: "M20 4.5V11h-6.2", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round", strokeLinejoin: "round" })),
  folder: /* @__PURE__ */ import_react2.default.createElement(
    "path",
    {
      d: "M3.5 7.2a2 2 0 0 1 2-2h4l2 2.2h7a2 2 0 0 1 2 2v7.4a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinejoin: "round"
    }
  ),
  copy: /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("rect", { x: "8.5", y: "8.5", width: "11", height: "11", rx: "2", fill: "none", stroke: "currentColor", strokeWidth: "1.7" }), /* @__PURE__ */ import_react2.default.createElement("path", { d: "M15.5 5.5h-9a2 2 0 0 0-2 2v9", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinecap: "round" })),
  check: /* @__PURE__ */ import_react2.default.createElement("path", { d: "M5 12.5l4.2 4L19 7", fill: "none", stroke: "currentColor", strokeWidth: "2", strokeLinecap: "round", strokeLinejoin: "round" }),
  close: /* @__PURE__ */ import_react2.default.createElement("path", { d: "M6 6l12 12M18 6L6 18", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round" }),
  left: /* @__PURE__ */ import_react2.default.createElement("path", { d: "M14.5 5.5L8 12l6.5 6.5", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round" }),
  right: /* @__PURE__ */ import_react2.default.createElement("path", { d: "M9.5 5.5L16 12l-6.5 6.5", fill: "none", stroke: "currentColor", strokeWidth: "1.9", strokeLinecap: "round", strokeLinejoin: "round" }),
  spark: /* @__PURE__ */ import_react2.default.createElement(
    "path",
    {
      d: "M12 3.5l1.9 5.1 5.1 1.9-5.1 1.9L12 17.5l-1.9-5.1L5 10.5l5.1-1.9z",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.6",
      strokeLinejoin: "round"
    }
  ),
  alert: /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("path", { d: "M12 4.2l8.6 15.2H3.4z", fill: "none", stroke: "currentColor", strokeWidth: "1.7", strokeLinejoin: "round" }), /* @__PURE__ */ import_react2.default.createElement("path", { d: "M12 9.4v4.1M12 16.4v.2", fill: "none", stroke: "currentColor", strokeWidth: "1.8", strokeLinecap: "round" })),
  inbox: /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("path", { d: "M4 7.2a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9.6a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z", fill: "none", stroke: "currentColor", strokeWidth: "1.6" }), /* @__PURE__ */ import_react2.default.createElement("path", { d: "M4 13h4.2l1.5 2.2h4.6l1.5-2.2H20", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round", strokeLinejoin: "round" })),
  clock: /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("circle", { cx: "12", cy: "12", r: "8", fill: "none", stroke: "currentColor", strokeWidth: "1.6" }), /* @__PURE__ */ import_react2.default.createElement("path", { d: "M12 7.6V12l3 1.8", fill: "none", stroke: "currentColor", strokeWidth: "1.6", strokeLinecap: "round" })),
  shield: /* @__PURE__ */ import_react2.default.createElement(
    "path",
    {
      d: "M12 3.6l7 2.6v5.1c0 4-2.9 7.3-7 9.1-4.1-1.8-7-5.1-7-9.1V6.2z",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.7",
      strokeLinejoin: "round"
    }
  ),
  film: /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("rect", { x: "3.4", y: "5", width: "17.2", height: "14", rx: "2.4", fill: "none", stroke: "currentColor", strokeWidth: "1.6" }), /* @__PURE__ */ import_react2.default.createElement("path", { d: "M8 5v14M16 5v14M3.4 9.5h4.6M16 9.5h4.6M3.4 14.5h4.6M16 14.5h4.6", fill: "none", stroke: "currentColor", strokeWidth: "1.2" })),
  settings: /* @__PURE__ */ import_react2.default.createElement(import_react2.default.Fragment, null, /* @__PURE__ */ import_react2.default.createElement("circle", { cx: "12", cy: "12", r: "3.1", fill: "none", stroke: "currentColor", strokeWidth: "1.6" }), /* @__PURE__ */ import_react2.default.createElement(
    "path",
    {
      d: "M12 3.8v2M12 18.2v2M20.2 12h-2M5.8 12h-2M17.6 6.4l-1.4 1.4M7.8 16.2l-1.4 1.4M17.6 17.6l-1.4-1.4M7.8 7.8L6.4 6.4",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.5",
      strokeLinecap: "round"
    }
  ))
};
function Icon({ name, size = 16, className = "", title }) {
  const path = PATHS[name] ?? PATHS.spark;
  return /* @__PURE__ */ import_react2.default.createElement(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: size,
      height: size,
      className,
      "aria-hidden": title ? void 0 : true,
      role: title ? "img" : void 0,
      focusable: "false",
      style: { display: "block", flex: "none" }
    },
    title ? /* @__PURE__ */ import_react2.default.createElement("title", null, title) : null,
    path
  );
}

// packages/dsh-plugin/client-src/components/Toast.jsx
var import_react3 = __toESM(require("react"), 1);
var TONE_ICON = { ok: "check", bad: "alert", warn: "alert", info: "spark" };
function ToastViewport({ toasts, onDismiss }) {
  return /* @__PURE__ */ import_react3.default.createElement("div", { className: "vwb-toasts", role: "status", "aria-live": "polite", "aria-atomic": "false" }, toasts.map((toast) => /* @__PURE__ */ import_react3.default.createElement("div", { className: "vwb-toast", "data-tone": toast.tone ?? "ok", key: toast.id }, /* @__PURE__ */ import_react3.default.createElement("span", { style: { marginTop: 1, color: "currentColor" }, "aria-hidden": "true" }, /* @__PURE__ */ import_react3.default.createElement(Icon, { name: TONE_ICON[toast.tone] ?? "spark", size: 14 })), /* @__PURE__ */ import_react3.default.createElement("div", { className: "vwb-toast-body" }, toast.text), /* @__PURE__ */ import_react3.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-toast-close",
      onClick: () => onDismiss(toast.id),
      "aria-label": "关闭这条提示"
    },
    "×"
  ))));
}

// packages/dsh-plugin/client-src/components/ProjectTabs.jsx
var import_react4 = __toESM(require("react"), 1);
var PROJECT_TABS = [
  { key: "board", label: "看板", hint: "14 个阶段与开哥确认点" },
  { key: "copy", label: "文案", hint: "逐句编辑、实时自检、版本对比" },
  { key: "storyboard", label: "分镜", hint: "12 行分镜素材表" }
];
function ProjectTabs({ slug, tab, project, onNavigate }) {
  return /* @__PURE__ */ import_react4.default.createElement("div", { className: "vwb-project-shell" }, /* @__PURE__ */ import_react4.default.createElement("div", { className: "vwb-project-bar" }, /* @__PURE__ */ import_react4.default.createElement("div", { className: "vwb-project-id" }, /* @__PURE__ */ import_react4.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => onNavigate?.({ name: "projects" }),
      "aria-label": "返回项目列表"
    },
    /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "left", size: 12 }),
    "项目列表"
  ), /* @__PURE__ */ import_react4.default.createElement("span", { className: "vwb-ep" }, project?.episode || "未编号"), /* @__PURE__ */ import_react4.default.createElement("h2", { className: "vwb-project-name" }, project?.title || slug), /* @__PURE__ */ import_react4.default.createElement("span", { className: "vwb-chip vwb-mono" }, slug)), /* @__PURE__ */ import_react4.default.createElement("nav", { className: "vwb-subnav", "aria-label": "这一期的页面" }, PROJECT_TABS.map((item) => {
    const current = item.key === tab;
    return /* @__PURE__ */ import_react4.default.createElement(
      "button",
      {
        key: item.key,
        type: "button",
        className: "vwb-subnav-btn",
        "aria-current": current ? "page" : void 0,
        title: item.hint,
        onClick: () => onNavigate?.({ name: "project", slug, tab: item.key })
      },
      item.label
    );
  }))));
}

// packages/dsh-plugin/client-src/pages/ProjectList.jsx
var import_react9 = __toESM(require("react"), 1);

// packages/dsh-plugin/client-src/components/ProgressRing.jsx
var import_react5 = __toESM(require("react"), 1);

// packages/dsh-plugin/client-src/components/Utils.jsx
var GROUP_ORDER = ["内容", "素材", "声音", "画面", "产出", "收尾"];
var ACTION_LABEL = {
  approve: "通过",
  reject: "退回",
  run: "执行",
  create: "创建",
  seed: "播种",
  import: "导入",
  note: "记录"
};
var ACTION_TONE = {
  approve: "ok",
  reject: "bad",
  run: "run",
  create: "dim",
  seed: "dim",
  import: "run",
  note: "dim"
};
function percent(done, total) {
  if (!total || total <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(done / total * 100)));
}
function groupStages(stages) {
  const list = Array.isArray(stages) ? [...stages] : [];
  list.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const map = /* @__PURE__ */ new Map();
  for (const group of GROUP_ORDER) map.set(group, []);
  for (const stage of list) {
    const key = stage.group || "其他";
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(stage);
  }
  return [...map.entries()].filter(([, items]) => items.length > 0).map(([group, items]) => ({ group, stages: items }));
}
function summarizeStates(stages) {
  const counts = { todo: 0, running: 0, needs_review: 0, done: 0, failed: 0 };
  for (const stage of stages ?? []) {
    counts[stage.state] = (counts[stage.state] ?? 0) + 1;
  }
  return counts;
}
function currentStage(stages) {
  const list = [...stages ?? []].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return list.find((stage) => stage.state === "needs_review") || list.find((stage) => stage.state === "failed") || list.find((stage) => stage.state === "running") || list.find((stage) => stage.state !== "done") || null;
}
function nextActionHint(stage) {
  if (!stage) return "14 个阶段都已定，可以归档或开下一期。";
  switch (stage.state) {
    case "needs_review":
      return "等开哥确认：通过或退回。";
    case "failed":
      return "阶段失败，需要处理后再继续。";
    case "running":
      return "工作台正在做，完成后会变成「待开哥确认」或「已定」。";
    default:
      return stage.ready ? "可以执行。" : "等前置阶段定稿。";
  }
}
function actionLabel(action) {
  return ACTION_LABEL[action] ?? action ?? "记录";
}
function actionTone(action) {
  return ACTION_TONE[action] ?? "dim";
}
async function copyText(text) {
  const value = String(text ?? "");
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(value);
      return true;
    }
  } catch {
  }
  try {
    const area = document.createElement("textarea");
    area.value = value;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

// packages/dsh-plugin/client-src/components/ProgressRing.jsx
function ProgressRing({ done = 0, total = 0, size = 56 }) {
  const value = Math.max(0, Math.min(Number(done) || 0, Number(total) || 0));
  const sum = Math.max(0, Number(total) || 0);
  const ratio = sum > 0 ? value / sum : 0;
  const radius = 23;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference * (1 - ratio);
  const tone = sum > 0 && value === sum ? "ok" : "brand";
  const pct = percent(value, sum);
  return /* @__PURE__ */ import_react5.default.createElement(
    "div",
    {
      className: "vwb-ring",
      role: "img",
      "aria-label": sum > 0 ? `已完成 ${value} / ${sum} 个阶段（${pct}%）` : "还没有阶段数据"
    },
    /* @__PURE__ */ import_react5.default.createElement("svg", { width: size, height: size, viewBox: "0 0 56 56", "aria-hidden": "true" }, /* @__PURE__ */ import_react5.default.createElement("circle", { className: "vwb-ring-track", cx: "28", cy: "28", r: radius, strokeWidth: "4.6" }), /* @__PURE__ */ import_react5.default.createElement(
      "circle",
      {
        className: "vwb-ring-value",
        "data-tone": tone === "ok" ? "ok" : void 0,
        cx: "28",
        cy: "28",
        r: radius,
        strokeWidth: "4.6",
        strokeDasharray: `${circumference} ${circumference}`,
        strokeDashoffset: offset
      }
    )),
    /* @__PURE__ */ import_react5.default.createElement("span", { className: "vwb-ring-center", "aria-hidden": "true" }, /* @__PURE__ */ import_react5.default.createElement("strong", null, value), /* @__PURE__ */ import_react5.default.createElement("span", null, "/", sum))
  );
}

// packages/dsh-plugin/client-src/components/ProgressBar.jsx
var import_react6 = __toESM(require("react"), 1);
var TONES = ["done", "needs_review", "running", "failed", "todo"];
var TONE_CLASS = { done: "ok", needs_review: "warn", running: "run", failed: "bad", todo: "todo" };
function SegmentedBar({ counts = {}, total = 0, label }) {
  const sum = Object.values(counts).reduce((acc, value) => acc + (Number(value) || 0), 0);
  const segments = TONES.map((key) => ({ key, value: Number(counts[key]) || 0 })).filter(
    (item) => item.value > 0
  );
  const aria = label ?? `进度：已定 ${counts.done ?? 0}，待确认 ${counts.needs_review ?? 0}，进行中 ${counts.running ?? 0}，失败 ${counts.failed ?? 0}，待定 ${counts.todo ?? 0}（共 ${total || sum} 个阶段）`;
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "vwb-segbar", role: "img", "aria-label": aria }, segments.length === 0 ? /* @__PURE__ */ import_react6.default.createElement("span", { className: "vwb-seg", "data-tone": "todo" }) : null, segments.map((segment) => /* @__PURE__ */ import_react6.default.createElement(
    "span",
    {
      key: segment.key,
      className: "vwb-seg",
      "data-tone": TONE_CLASS[segment.key],
      style: { flexGrow: segment.value }
    }
  )));
}
function StageStrip({ stages = [] }) {
  const ordered = [...stages].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const done = ordered.filter((stage) => stage.state === "done").length;
  return /* @__PURE__ */ import_react6.default.createElement(
    "div",
    {
      className: "vwb-segbar",
      role: "img",
      "aria-label": `14 阶段进度：已完成 ${done} / ${ordered.length}（${percent(done, ordered.length)}%）`
    },
    ordered.map((stage) => /* @__PURE__ */ import_react6.default.createElement(
      "span",
      {
        key: stage.id,
        className: "vwb-seg",
        "data-tone": TONE_CLASS[stage.state] ?? "todo",
        title: `${stage.order} ${stage.title} · ${stage.stateLabel ?? ""}`
      }
    ))
  );
}

// packages/dsh-plugin/client-src/components/EmptyState.jsx
var import_react7 = __toESM(require("react"), 1);
function EmptyState({ icon = "inbox", title, text, actions, tone = "brand" }) {
  const iconTone = tone === "bad" ? "var(--vwb-bad)" : void 0;
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-empty" }, /* @__PURE__ */ import_react7.default.createElement(
    "span",
    {
      className: "vwb-empty-icon",
      "aria-hidden": "true",
      style: iconTone ? { color: iconTone, background: "var(--vwb-bad-soft)" } : void 0
    },
    /* @__PURE__ */ import_react7.default.createElement(Icon, { name: icon, size: 22 })
  ), /* @__PURE__ */ import_react7.default.createElement("h3", { className: "vwb-empty-title" }, title), text ? /* @__PURE__ */ import_react7.default.createElement("p", { className: "vwb-empty-text" }, text) : null, actions ? /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-empty-actions" }, actions) : null);
}
function ErrorPanel({ title = "没能加载出来", message, onRetry, retryLabel = "重试" }) {
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-error-panel", role: "alert" }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-error-title" }, /* @__PURE__ */ import_react7.default.createElement(Icon, { name: "alert", size: 15 }), title), /* @__PURE__ */ import_react7.default.createElement("p", { className: "vwb-error-detail" }, message), onRetry ? /* @__PURE__ */ import_react7.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: onRetry }, retryLabel) : null);
}

// packages/dsh-plugin/client-src/components/Skeleton.jsx
var import_react8 = __toESM(require("react"), 1);
function ProjectGridSkeleton({ count = 6 }) {
  return /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-skel-page", "aria-hidden": "true" }, Array.from({ length: count }, (_, index) => /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-skel vwb-skel--card", key: index })));
}
function InlineSkeleton({ lines = 3 }) {
  return /* @__PURE__ */ import_react8.default.createElement("div", { "aria-hidden": "true", style: { display: "flex", flexDirection: "column", gap: 10 } }, Array.from({ length: lines }, (_, index) => /* @__PURE__ */ import_react8.default.createElement(
    "div",
    {
      className: "vwb-skel vwb-skel-line",
      key: index,
      style: { width: `${88 - index * 12}%` }
    }
  )));
}
function BoardSkeleton() {
  return /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-board", "aria-hidden": "true" }, /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-skel", style: { height: 132, borderRadius: 14 } }), /* @__PURE__ */ import_react8.default.createElement(InlineSkeleton, { lines: 2 }), /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-skel-page" }, Array.from({ length: 8 }, (_, index) => /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-skel", key: index, style: { height: 118, borderRadius: 11 } }))));
}
function SettingsSkeleton() {
  return /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-settings", "aria-hidden": "true" }, [0, 1, 2].map((index) => /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-skel", key: index, style: { height: 180, borderRadius: 14 } })));
}

// packages/dsh-plugin/client-src/pages/ProjectList.jsx
function ProjectCard({ project, selected, onOpen }) {
  const counts = project.progress?.counts ?? {};
  const done = project.progress?.done ?? 0;
  const total = project.progress?.total ?? 14;
  const pendingCount = counts.needs_review ?? 0;
  const failed = counts.failed ?? 0;
  const delivered = total > 0 && done === total;
  const when = project.updatedAtLabel ?? project.updatedAt ?? "";
  return /* @__PURE__ */ import_react9.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-project-card",
      "data-selected": selected ? "true" : "false",
      "aria-label": `打开 ${project.episode || "未编号"}「${project.title}」的看板`,
      onClick: () => onOpen(project)
    },
    /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-card-top" }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-ep" }, project.episode || "未编号"), /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-card-time", title: "最后更新时间" }, when)),
    /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-card-main" }, /* @__PURE__ */ import_react9.default.createElement("span", { style: { minWidth: 0 } }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-card-title", style: { display: "block" } }, project.title), /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-card-slug", style: { display: "block" } }, project.slug)), /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-card-progress" }, /* @__PURE__ */ import_react9.default.createElement(ProgressRing, { done, total }))),
    /* @__PURE__ */ import_react9.default.createElement(SegmentedBar, { counts, total }),
    /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-card-foot" }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-next" }, delivered ? /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, /* @__PURE__ */ import_react9.default.createElement("strong", null, "14 个阶段已定"), " · 可以归档") : project.nextStage ? /* @__PURE__ */ import_react9.default.createElement(import_react9.default.Fragment, null, "下一步：", /* @__PURE__ */ import_react9.default.createElement("strong", null, project.nextStage.title), total > 0 ? /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-muted" }, " · ", percent(done, total), "%") : null) : "暂无阶段数据"), /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-badges" }, pendingCount > 0 ? /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-badge vwb-badge--warn" }, "待确认 ", pendingCount) : null, failed > 0 ? /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-badge vwb-badge--bad" }, "失败 ", failed) : null, delivered ? /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-badge vwb-badge--ok" }, "已交付") : null))
  );
}
function ProjectListPage({
  projects = [],
  loading = false,
  error = "",
  selectedSlug = "",
  onRetry,
  onOpenProject,
  onNewProject
}) {
  const pending = projects.filter((project) => (project.progress?.counts?.needs_review ?? 0) > 0);
  const inProgress = projects.filter((project) => {
    const counts = project.progress?.counts ?? {};
    return (counts.running ?? 0) > 0 || (counts.needs_review ?? 0) > 0;
  });
  return /* @__PURE__ */ import_react9.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react9.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react9.default.createElement("div", null, /* @__PURE__ */ import_react9.default.createElement("h2", { className: "vwb-page-title" }, "所有期"), /* @__PURE__ */ import_react9.default.createElement("p", { className: "vwb-page-sub" }, loading ? "正在读取项目目录…" : `共 ${projects.length} 期 · 进行中 ${inProgress.length} 期 · 待确认 ${pending.length} 期`))), pending.length > 0 ? /* @__PURE__ */ import_react9.default.createElement("div", { className: "vwb-banner" }, /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "⏸"), /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-banner-text" }, "待开哥确认："), /* @__PURE__ */ import_react9.default.createElement("div", { className: "vwb-banner-list" }, pending.map((project) => /* @__PURE__ */ import_react9.default.createElement(
    "button",
    {
      key: project.slug,
      type: "button",
      className: "vwb-banner-link",
      onClick: () => onOpenProject(project),
      title: `打开 ${project.episode} 看板去处理`
    },
    project.episode || project.slug,
    " · ",
    project.progress.counts.needs_review,
    " 个阶段"
  ))), /* @__PURE__ */ import_react9.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => onOpenProject(pending[0])
    },
    "去处理 →"
  )) : null, error ? /* @__PURE__ */ import_react9.default.createElement(
    ErrorPanel,
    {
      title: "项目列表没加载出来",
      message: error,
      onRetry,
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react9.default.createElement(ProjectGridSkeleton, { count: 6 }) : projects.length === 0 ? /* @__PURE__ */ import_react9.default.createElement(
    EmptyState,
    {
      icon: "film",
      title: "还没有任何一期",
      text: "选题由开哥定——点「新建一期」，填题目和受众就能开始。建好后工作台会从 TEMPLATE 复制工程骨架，并把选题三件套置为「待开哥确认」。",
      actions: /* @__PURE__ */ import_react9.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--primary", onClick: onNewProject }, /* @__PURE__ */ import_react9.default.createElement(Icon, { name: "plus", size: 14 }), "新建一期")
    }
  ) : /* @__PURE__ */ import_react9.default.createElement("div", { className: "vwb-grid-cards" }, projects.map((project) => /* @__PURE__ */ import_react9.default.createElement(
    ProjectCard,
    {
      key: project.slug,
      project,
      selected: project.slug === selectedSlug,
      onOpen: onOpenProject
    }
  ))));
}

// packages/dsh-plugin/client-src/pages/WizardPage.jsx
var import_react11 = __toESM(require("react"), 1);

// packages/dsh-plugin/client-src/components/FormField.jsx
var import_react10 = __toESM(require("react"), 1);
function Field({
  id,
  label,
  required = false,
  hint,
  error,
  count,
  max,
  wide = false,
  children
}) {
  const countText = typeof max === "number" && typeof count === "number" ? `${count} / ${max} 字` : null;
  const over = typeof max === "number" && typeof count === "number" && count > max;
  return /* @__PURE__ */ import_react10.default.createElement("div", { className: `vwb-field${wide ? " vwb-field--wide" : ""}` }, /* @__PURE__ */ import_react10.default.createElement("label", { className: "vwb-field-label", htmlFor: id }, /* @__PURE__ */ import_react10.default.createElement("span", null, label, required ? /* @__PURE__ */ import_react10.default.createElement("span", { className: "vwb-req", "aria-hidden": "true" }, "*") : null), countText ? /* @__PURE__ */ import_react10.default.createElement("span", { className: "vwb-field-count", "data-over": over ? "true" : "false" }, countText) : null), children, hint ? /* @__PURE__ */ import_react10.default.createElement("p", { className: "vwb-field-hint" }, hint) : null, error ? /* @__PURE__ */ import_react10.default.createElement("p", { className: "vwb-field-error", role: "alert" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "alert", size: 12 }), error) : null);
}

// packages/dsh-plugin/client-src/pages/WizardPage.jsx
var STEPS = [
  { key: 1, label: "期号与标题" },
  { key: 2, label: "选题三件套" },
  { key: 3, label: "确认创建" }
];
var APP_OPTIONS = [
  { value: "", label: "请选择片尾 App（可后补）" },
  { value: "Flare", label: "Flare" },
  { value: "手腕训练助手", label: "手腕训练助手" },
  { value: "HipLab", label: "HipLab" },
  { value: "其他", label: "其他（手动填写）" }
];
function WizardPage({ defaults, projects = [], onCancel, onCreated }) {
  const uid = (0, import_react11.useId)();
  const headingRef = (0, import_react11.useRef)(null);
  const [step, setStep] = (0, import_react11.useState)(1);
  const [episode, setEpisode] = (0, import_react11.useState)(defaults?.episode ?? "EP.07");
  const [title, setTitle] = (0, import_react11.useState)("");
  const [audience, setAudience] = (0, import_react11.useState)("");
  const [thesis, setThesis] = (0, import_react11.useState)("");
  const [hook, setHook] = (0, import_react11.useState)("");
  const [appChoice, setAppChoice] = (0, import_react11.useState)("");
  const [appOther, setAppOther] = (0, import_react11.useState)("");
  const [showErrors, setShowErrors] = (0, import_react11.useState)(false);
  const [submitting, setSubmitting] = (0, import_react11.useState)(false);
  const [submitError, setSubmitError] = (0, import_react11.useState)("");
  (0, import_react11.useEffect)(() => {
    headingRef.current?.focus();
  }, [step]);
  const app = appChoice === "其他" ? appOther.trim() : appChoice;
  const episodeValue = episode.trim();
  const usedEpisodes = new Set(
    (projects ?? []).map((project) => String(project.episode ?? "").trim()).filter(Boolean)
  );
  const stepOneErrors = {
    episode: !episodeValue ? "期号不能为空。" : !/^EP\.\d{1,3}$/.test(episodeValue) ? "期号格式应为 EP.05 这种（EP. + 数字）。" : usedEpisodes.has(episodeValue) ? `期号 ${episodeValue} 已被使用，换一个期号。` : "",
    title: !title.trim() ? "题目不能为空。" : title.trim().length > 40 ? "题目超过 40 字，短一点更像一期标题。" : ""
  };
  const stepTwoErrors = {
    audience: !audience.trim() ? "受众必填：越具体越少返工。" : audience.trim().length > 60 ? "受众超过 60 字，压到一句里。" : "",
    thesis: thesis.trim().length > 40 ? "核心论点建议压到 40 字以内。" : "",
    hook: hook.trim().length > 30 ? "钩子要 3 秒内说完，建议压到 30 字以内。" : "",
    app: appChoice === "其他" && !appOther.trim() ? "选了「其他」就写一下 App 名字。" : appOther.trim().length > 20 ? "App 名字超过 20 字。" : ""
  };
  const currentErrors = step === 1 ? stepOneErrors : step === 2 ? stepTwoErrors : {};
  const hasError = Object.values(currentErrors).some(Boolean);
  const focusFirstInvalid = () => {
    const firstKey = Object.keys(currentErrors).find((key) => currentErrors[key]);
    if (!firstKey) return;
    const map = {
      episode: "episode",
      title: "title",
      audience: "audience",
      thesis: "thesis",
      hook: "hook",
      app: "app-other"
    };
    const id = `${uid}-${map[firstKey]}`;
    window.setTimeout(() => document.getElementById(id)?.focus(), 0);
  };
  const goNext = () => {
    if (hasError) {
      setShowErrors(true);
      focusFirstInvalid();
      return;
    }
    setShowErrors(false);
    setStep((value) => Math.min(3, value + 1));
  };
  const goBack = () => {
    setShowErrors(false);
    setSubmitError("");
    setStep((value) => Math.max(1, value - 1));
  };
  const submit = async () => {
    if (submitting) return;
    if (hasError) {
      setShowErrors(true);
      focusFirstInvalid();
      return;
    }
    const brief = {};
    if (audience.trim()) brief.audience = audience.trim();
    if (thesis.trim()) brief.thesis = thesis.trim();
    if (hook.trim()) brief.hook = hook.trim();
    if (app) brief.app = app;
    setSubmitting(true);
    setSubmitError("");
    try {
      const result = await createProject({
        title: title.trim(),
        episode: episodeValue,
        fromTemplate: true,
        brief
      });
      onCreated?.(result);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : String(error));
      setSubmitting(false);
    }
  };
  const onSubmit = (event) => {
    event.preventDefault();
    if (submitting) return;
    if (step < 3) goNext();
    else submit();
  };
  const summaryRows = [
    ["期号", episodeValue || "（空）"],
    ["题目", title.trim() || "（空）"],
    ["受众", audience.trim() || "（未填，创建后可在看板补登）"],
    ["核心论点", thesis.trim() || "（未填）"],
    ["钩子", hook.trim() || "（未填）"],
    ["片尾 App", app || "（未填）"],
    ["工程来源", "从 TEMPLATE 复制（fromTemplate: true）"],
    ["初始状态", "选题三件套 = 待开哥确认"]
  ];
  return /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react11.default.createElement("div", null, /* @__PURE__ */ import_react11.default.createElement("h2", { className: "vwb-page-title" }, "新建一期"), /* @__PURE__ */ import_react11.default.createElement("p", { className: "vwb-page-sub" }, "三步建好目录与选题三件套，创建后直接进看板。项目会建在", " ", /* @__PURE__ */ import_react11.default.createElement("span", { className: "vwb-mono" }, defaults?.projectsRoot ?? "项目根目录"))), /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react11.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--ghost", onClick: onCancel }, /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "left", size: 13 }), "返回项目列表"))), /* @__PURE__ */ import_react11.default.createElement("form", { className: "vwb-wizard", onSubmit, noValidate: true, "aria-label": "新建一期向导" }, /* @__PURE__ */ import_react11.default.createElement("ol", { className: "vwb-stepper" }, STEPS.map((item) => /* @__PURE__ */ import_react11.default.createElement(
    "li",
    {
      key: item.key,
      className: "vwb-step",
      "data-state": step === item.key ? "current" : step > item.key ? "done" : "todo",
      "aria-current": step === item.key ? "step" : void 0
    },
    /* @__PURE__ */ import_react11.default.createElement("span", { className: "vwb-step-num", "aria-hidden": "true" }, step > item.key ? "✓" : item.key),
    /* @__PURE__ */ import_react11.default.createElement("span", null, item.label)
  ))), /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-wizard-body" }, /* @__PURE__ */ import_react11.default.createElement("div", null, /* @__PURE__ */ import_react11.default.createElement("h3", { className: "vwb-wizard-title", tabIndex: -1, ref: headingRef }, "第 ", step, " 步 · ", STEPS[step - 1].label), /* @__PURE__ */ import_react11.default.createElement("p", { className: "vwb-wizard-desc" }, step === 1 ? "期号默认取现有最大期号 +1，可以改。题目用开哥给的原话，别自己加戏。" : step === 2 ? "受众、核心论点、钩子、片尾 App：这四项决定后面整稿方向，能填就填清楚。" : "确认无误后点「创建并进入看板」。创建后选题三件套自动进入「待开哥确认」。")), step === 1 ? /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-field-grid" }, /* @__PURE__ */ import_react11.default.createElement(
    Field,
    {
      id: `${uid}-episode`,
      label: "期号",
      required: true,
      hint: "格式：EP. + 数字，例如 EP.07。默认已按现有最大期号 +1。",
      error: showErrors ? stepOneErrors.episode : ""
    },
    /* @__PURE__ */ import_react11.default.createElement(
      "input",
      {
        id: `${uid}-episode`,
        className: "vwb-input vwb-input--mono",
        value: episode,
        onChange: (event) => setEpisode(event.target.value),
        placeholder: "EP.07",
        autoComplete: "off",
        spellCheck: false,
        "aria-invalid": showErrors && Boolean(stepOneErrors.episode)
      }
    )
  ), /* @__PURE__ */ import_react11.default.createElement(
    Field,
    {
      id: `${uid}-title`,
      label: "中文题目",
      required: true,
      count: title.trim().length,
      max: 40,
      hint: "例如「俯卧撑+：顶端多推一下」。目录 slug 由题目/期号自动生成。",
      error: showErrors ? stepOneErrors.title : ""
    },
    /* @__PURE__ */ import_react11.default.createElement(
      "input",
      {
        id: `${uid}-title`,
        className: "vwb-input",
        value: title,
        onChange: (event) => setTitle(event.target.value),
        placeholder: "俯卧撑+：顶端多推一下",
        autoComplete: "off",
        "aria-invalid": showErrors && Boolean(stepOneErrors.title)
      }
    )
  )) : null, step === 2 ? /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-field-grid" }, /* @__PURE__ */ import_react11.default.createElement(
    Field,
    {
      id: `${uid}-audience`,
      label: "受众（处在哪个阶段）",
      required: true,
      wide: true,
      count: audience.trim().length,
      max: 60,
      hint: "具体到阶段，不要写「健身爱好者」。例：「还没压开、还在练开胯的初学者」。",
      error: showErrors ? stepTwoErrors.audience : ""
    },
    /* @__PURE__ */ import_react11.default.createElement(
      "textarea",
      {
        id: `${uid}-audience`,
        className: "vwb-textarea",
        value: audience,
        onChange: (event) => setAudience(event.target.value),
        placeholder: "例：练了 1–2 年、开始练 powermove，但手腕一直没专门练过的 bboy",
        "aria-invalid": showErrors && Boolean(stepTwoErrors.audience)
      }
    )
  ), /* @__PURE__ */ import_react11.default.createElement(
    Field,
    {
      id: `${uid}-thesis`,
      label: "核心论点（一句话）",
      count: thesis.trim().length,
      max: 40,
      hint: "EP.06 例：「俯卧撑顶端再推一下，练到前锯肌，撑地更稳」。",
      error: showErrors ? stepTwoErrors.thesis : ""
    },
    /* @__PURE__ */ import_react11.default.createElement(
      "input",
      {
        id: `${uid}-thesis`,
        className: "vwb-input",
        value: thesis,
        onChange: (event) => setThesis(event.target.value),
        placeholder: "一句话说清这期要证明什么",
        autoComplete: "off"
      }
    )
  ), /* @__PURE__ */ import_react11.default.createElement(
    Field,
    {
      id: `${uid}-hook`,
      label: "钩子（开头 3 秒）",
      count: hook.trim().length,
      max: 30,
      hint: "要能 3 秒说完。例：「兄弟们，俯卧撑稍微改一下，就是 B-Boy 专用俯卧撑」。",
      error: showErrors ? stepTwoErrors.hook : ""
    },
    /* @__PURE__ */ import_react11.default.createElement(
      "input",
      {
        id: `${uid}-hook`,
        className: "vwb-input",
        value: hook,
        onChange: (event) => setHook(event.target.value),
        placeholder: "开头第一句说什么",
        autoComplete: "off"
      }
    )
  ), /* @__PURE__ */ import_react11.default.createElement(
    Field,
    {
      id: `${uid}-app`,
      label: "片尾 App",
      count: appChoice === "其他" ? appOther.trim().length : 0,
      max: appChoice === "其他" ? 20 : void 0,
      hint: "片尾 Tag ≤ 3 秒，图标、名称、商店徽章在工程里配置。",
      error: showErrors ? stepTwoErrors.app : ""
    },
    /* @__PURE__ */ import_react11.default.createElement(
      "select",
      {
        id: `${uid}-app`,
        className: "vwb-select",
        value: appChoice,
        onChange: (event) => setAppChoice(event.target.value)
      },
      APP_OPTIONS.map((option) => /* @__PURE__ */ import_react11.default.createElement("option", { key: option.value, value: option.value }, option.label))
    )
  ), appChoice === "其他" ? /* @__PURE__ */ import_react11.default.createElement(
    Field,
    {
      id: `${uid}-app-other`,
      label: "App 名称",
      count: appOther.trim().length,
      max: 20,
      hint: "填官方名称，不要写缩写。",
      error: showErrors ? stepTwoErrors.app : ""
    },
    /* @__PURE__ */ import_react11.default.createElement(
      "input",
      {
        id: `${uid}-app-other`,
        className: "vwb-input",
        value: appOther,
        onChange: (event) => setAppOther(event.target.value),
        placeholder: "例如：髋部训练助手",
        autoComplete: "off"
      }
    )
  ) : null) : null, step === 3 ? /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-summary", role: "group", "aria-label": "新建一期汇总" }, summaryRows.map(([key, value]) => /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-summary-row", key }, /* @__PURE__ */ import_react11.default.createElement("span", { className: "vwb-summary-key" }, key), /* @__PURE__ */ import_react11.default.createElement(
    "span",
    {
      className: "vwb-summary-value",
      "data-empty": String(value).startsWith("（") ? "true" : "false"
    },
    key === "工程来源" || key === "期号" ? /* @__PURE__ */ import_react11.default.createElement("span", { className: "vwb-mono" }, value) : value
  )))), /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-note-box" }, "创建动作会做三件事：建项目目录并写 project.json；从 TEMPLATE 复制工程骨架； 把上面填的选题三件套写成 brief v001 并置为「待开哥确认」。旧版本一律不覆盖。")) : null, showErrors && hasError ? /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react11.default.createElement("span", null, "有 ", Object.values(currentErrors).filter(Boolean).length, " 项需要先改：见字段下方红字。")) : null, submitError ? /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react11.default.createElement("span", null, submitError)) : null), /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-wizard-actions" }, /* @__PURE__ */ import_react11.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--ghost", onClick: onCancel, disabled: submitting }, "取消"), /* @__PURE__ */ import_react11.default.createElement("div", { className: "vwb-wizard-actions-right" }, step > 1 ? /* @__PURE__ */ import_react11.default.createElement("button", { type: "button", className: "vwb-btn", onClick: goBack, disabled: submitting }, /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "left", size: 13 }), "上一步") : null, /* @__PURE__ */ import_react11.default.createElement("button", { type: "submit", className: "vwb-btn vwb-btn--primary", disabled: submitting }, submitting ? /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }), "创建中…") : step < 3 ? /* @__PURE__ */ import_react11.default.createElement(import_react11.default.Fragment, null, "下一步", /* @__PURE__ */ import_react11.default.createElement(Icon, { name: "right", size: 13 })) : "创建并进入看板")))));
}

// packages/dsh-plugin/client-src/pages/BoardPage.jsx
var import_react14 = __toESM(require("react"), 1);

// packages/dsh-plugin/client-src/components/StatusPill.jsx
var import_react12 = __toESM(require("react"), 1);
var STATE_META = {
  todo: { label: "待定", tone: "todo" },
  running: { label: "进行中", tone: "run" },
  needs_review: { label: "待开哥确认", tone: "warn" },
  done: { label: "已定", tone: "ok" },
  failed: { label: "失败", tone: "bad" }
};
function StatusPill({ state: state2, label, className = "" }) {
  const meta = STATE_META[state2] ?? STATE_META.todo;
  return /* @__PURE__ */ import_react12.default.createElement(
    "span",
    {
      className: `vwb-pill ${className}`,
      "data-tone": meta.tone,
      title: `状态：${label || meta.label}`
    },
    /* @__PURE__ */ import_react12.default.createElement("span", { className: "vwb-pill-dot", "aria-hidden": "true" }),
    label || meta.label
  );
}

// packages/dsh-plugin/client-src/components/Modal.jsx
var import_react13 = __toESM(require("react"), 1);
var FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function Modal({
  title,
  description,
  children,
  footer,
  onClose,
  busy = false,
  autofocusSelector = "[data-autofocus]"
}) {
  const titleId = (0, import_react13.useId)();
  const descId = (0, import_react13.useId)();
  const panelRef = (0, import_react13.useRef)(null);
  const onCloseRef = (0, import_react13.useRef)(onClose);
  const busyRef = (0, import_react13.useRef)(busy);
  onCloseRef.current = onClose;
  busyRef.current = busy;
  (0, import_react13.useEffect)(() => {
    const previous = document.activeElement;
    const panel = panelRef.current;
    if (panel) {
      const target = panel.querySelector(autofocusSelector) || panel.querySelector(FOCUSABLE) || panel;
      window.setTimeout(() => target?.focus?.(), 0);
    }
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !busyRef.current) {
        event.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (event.key !== "Tab" || !panel) return;
      const nodes = [...panel.querySelectorAll(FOCUSABLE)].filter(
        (node) => node.offsetParent !== null || node === document.activeElement
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (previous && typeof previous.focus === "function") previous.focus();
    };
  }, [autofocusSelector]);
  return /* @__PURE__ */ import_react13.default.createElement(
    "div",
    {
      className: "vwb-modal-backdrop",
      onMouseDown: (event) => {
        if (event.target === event.currentTarget && !busy) onClose?.();
      }
    },
    /* @__PURE__ */ import_react13.default.createElement(
      "div",
      {
        className: "vwb-modal",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": titleId,
        "aria-describedby": description ? descId : void 0,
        ref: panelRef
      },
      /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-modal-head" }, /* @__PURE__ */ import_react13.default.createElement("h2", { className: "vwb-modal-title", id: titleId }, title), description ? /* @__PURE__ */ import_react13.default.createElement("p", { className: "vwb-modal-desc", id: descId }, description) : null),
      /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-modal-body" }, children),
      /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-modal-actions" }, footer)
    )
  );
}

// packages/dsh-plugin/client-src/pages/BoardPage.jsx
var LEGEND = [
  { key: "todo", label: "待定" },
  { key: "running", label: "进行中" },
  { key: "needs_review", label: "待开哥确认" },
  { key: "done", label: "已定" },
  { key: "failed", label: "失败" }
];
var LEGEND_TONE = { todo: "todo", running: "run", needs_review: "warn", done: "ok", failed: "bad" };
function StageCard({ stage, onApprove, onReject }) {
  const canDecide = Boolean(stage.gate) && stage.state === "needs_review";
  return /* @__PURE__ */ import_react14.default.createElement(
    "article",
    {
      className: "vwb-stage",
      "data-tone": LEGEND_TONE[stage.state] ?? "todo",
      "aria-label": `阶段 ${stage.order} ${stage.title}，${stage.stateLabel || ""}`
    },
    /* @__PURE__ */ import_react14.default.createElement("header", { className: "vwb-stage-head" }, /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-stage-order", "aria-hidden": "true" }, String(stage.order).padStart(2, "0")), /* @__PURE__ */ import_react14.default.createElement("h4", { className: "vwb-stage-title" }, stage.title), stage.gate ? /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-gate", title: "开哥确认点：需要开哥通过才能继续" }, "🛑 确认点") : null, /* @__PURE__ */ import_react14.default.createElement(StatusPill, { state: stage.state, label: stage.stateLabel })),
    /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-stage-meta" }, stage.version ? /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-stage-version", title: "当前版本" }, stage.version) : /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-stage-version", title: "还没有产出" }, "无版本"), stage.updatedAtLabel ? /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-stage-updated" }, stage.updatedAtLabel) : null),
    stage.note ? /* @__PURE__ */ import_react14.default.createElement("p", { className: "vwb-stage-note", title: stage.note }, stage.note) : null,
    !stage.ready && stage.blockedReason && stage.state !== "done" && stage.state !== "needs_review" ? /* @__PURE__ */ import_react14.default.createElement("p", { className: "vwb-blocked", title: stage.blockedReason }, stage.blockedReason) : null,
    canDecide ? /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-stage-actions" }, /* @__PURE__ */ import_react14.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--primary vwb-btn--sm",
        onClick: () => onApprove(stage),
        "aria-label": `通过阶段「${stage.title}」`
      },
      /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "check", size: 12 }),
      "通过"
    ), /* @__PURE__ */ import_react14.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--danger vwb-btn--sm",
        onClick: () => onReject(stage),
        "aria-label": `退回阶段「${stage.title}」，需要填写原因`
      },
      "退回"
    )) : null
  );
}
function BoardPage({ slug, onBack, onProjectUpdated, pushToast }) {
  const uid = (0, import_react14.useId)();
  const [detail, setDetail] = (0, import_react14.useState)(null);
  const [loading, setLoading] = (0, import_react14.useState)(true);
  const [refreshing, setRefreshing] = (0, import_react14.useState)(false);
  const [error, setError] = (0, import_react14.useState)("");
  const [decision, setDecision] = (0, import_react14.useState)(null);
  const [note, setNote] = (0, import_react14.useState)("");
  const [decisionBusy, setDecisionBusy] = (0, import_react14.useState)(false);
  const [decisionError, setDecisionError] = (0, import_react14.useState)("");
  const load = (0, import_react14.useCallback)(
    async (options = {}) => {
      const silent = Boolean(options.silent);
      if (!slug) return;
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const data = await getProject(slug);
        setDetail({ project: data.project, history: data.history ?? [] });
      } catch (cause) {
        const message = cause instanceof Error ? cause.message : String(cause);
        if (silent) pushToast?.(`刷新失败：${message}`, "bad");
        else setError(message);
      } finally {
        if (silent) setRefreshing(false);
        else setLoading(false);
      }
    },
    [pushToast, slug]
  );
  (0, import_react14.useEffect)(() => {
    load();
  }, [load]);
  const project = detail?.project ?? null;
  const stages = project?.stages ?? [];
  const history = detail?.history ?? [];
  const counts = summarizeStates(stages);
  const done = counts.done;
  const total = stages.length || project?.progress?.total || 14;
  const current = currentStage(stages);
  const groups = groupStages(stages);
  const openDecision = (kind, stage) => {
    setDecision({ kind, stage });
    setNote("");
    setDecisionError("");
  };
  const closeDecision = () => {
    if (decisionBusy) return;
    setDecision(null);
    setNote("");
    setDecisionError("");
  };
  const submitDecision = async () => {
    if (!decision || decisionBusy) return;
    const { kind, stage } = decision;
    const trimmed = note.trim();
    if (kind === "reject" && trimmed === "") {
      setDecisionError("退回必须写原因：写清哪里要改、下一轮怎么改。");
      return;
    }
    setDecisionBusy(true);
    setDecisionError("");
    try {
      const result = kind === "approve" ? await approveStage(slug, stage.id, trimmed || void 0) : await rejectStage(slug, stage.id, trimmed);
      setDetail({ project: result.project, history: result.history ?? [] });
      onProjectUpdated?.(result.project);
      pushToast?.(
        kind === "approve" ? `已通过「${stage.title}」，阶段记为「已定」。` : `已退回「${stage.title}」，原因已写进确认记录。`,
        kind === "approve" ? "ok" : "warn"
      );
      setDecisionBusy(false);
      closeDecisionAfterSuccess();
      load({ silent: true });
    } catch (cause) {
      setDecisionBusy(false);
      setDecisionError(cause instanceof Error ? cause.message : String(cause));
    }
  };
  const closeDecisionAfterSuccess = () => {
    setDecision(null);
    setNote("");
    setDecisionError("");
  };
  const onCopyDir = async () => {
    if (!project?.dir) return;
    const ok = await copyText(project.dir);
    pushToast?.(ok ? "项目目录已复制。" : "复制失败，请手动选中目录文字复制。", ok ? "ok" : "warn");
  };
  if (loading) {
    return /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react14.default.createElement("div", null, /* @__PURE__ */ import_react14.default.createElement("h2", { className: "vwb-page-title" }, "阶段看板"), /* @__PURE__ */ import_react14.default.createElement("p", { className: "vwb-page-sub" }, "正在读取 ", slug, " 的阶段状态…")), /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react14.default.createElement("button", { type: "button", className: "vwb-btn", onClick: onBack }, /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "left", size: 13 }), "项目列表"))), /* @__PURE__ */ import_react14.default.createElement(BoardSkeleton, null));
  }
  if (error || !project) {
    return /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react14.default.createElement("div", null, /* @__PURE__ */ import_react14.default.createElement("h2", { className: "vwb-page-title" }, "阶段看板"), /* @__PURE__ */ import_react14.default.createElement("p", { className: "vwb-page-sub" }, "项目：", slug || "未选择")), /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react14.default.createElement("button", { type: "button", className: "vwb-btn", onClick: onBack }, /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "left", size: 13 }), "项目列表"))), /* @__PURE__ */ import_react14.default.createElement(
      ErrorPanel,
      {
        title: "看板没加载出来",
        message: error || "没有拿到这一期的数据。",
        onRetry: () => load(),
        retryLabel: "重新加载"
      }
    ));
  }
  const decisionStage = decision?.stage ?? null;
  const rejectInvalid = decision?.kind === "reject" && note.trim() === "";
  return /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-board" }, /* @__PURE__ */ import_react14.default.createElement("section", { className: "vwb-board-head", "aria-label": "项目头" }, /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-board-title-row" }, /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-board-heading" }, /* @__PURE__ */ import_react14.default.createElement("h2", null, "阶段看板")), /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-board-actions" }, /* @__PURE__ */ import_react14.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: refreshing,
      "aria-label": "刷新看板数据"
    },
    /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "refresh", size: 13, className: refreshing ? "vwb-spin" : "" }),
    refreshing ? "刷新中…" : "刷新"
  ))), /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-progress-row" }, /* @__PURE__ */ import_react14.default.createElement(StageStrip, { stages }), /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-progress-label" }, /* @__PURE__ */ import_react14.default.createElement("strong", null, done), "/", total, " 已定 · ", percent(done, total), "%")), /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-board-meta" }, /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-current" }, /* @__PURE__ */ import_react14.default.createElement("span", null, "当前："), current ? /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, /* @__PURE__ */ import_react14.default.createElement("strong", null, String(current.order).padStart(2, "0"), " ", current.title), /* @__PURE__ */ import_react14.default.createElement(StatusPill, { state: current.state, label: current.stateLabel }), /* @__PURE__ */ import_react14.default.createElement("span", null, "· ", nextActionHint(current))) : /* @__PURE__ */ import_react14.default.createElement("strong", null, "全部 ", total, " 个阶段已定"))), /* @__PURE__ */ import_react14.default.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 } }, /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-dir", title: project.dir }, /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "folder", size: 12 }), /* @__PURE__ */ import_react14.default.createElement("code", null, project.dir)), /* @__PURE__ */ import_react14.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--icon",
      onClick: onCopyDir,
      "aria-label": "复制项目目录路径",
      title: "复制项目目录路径"
    },
    /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "copy", size: 14 })
  ), /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-chip" }, project.spec?.width ?? 1080, "×", project.spec?.height ?? 1920, " ·", " ", project.spec?.fps ?? 30, " fps"), /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-chip" }, "更新 ", project.updatedAtLabel ?? "—")), /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-legend", "aria-label": "状态图例" }, LEGEND.map((item) => /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-legend-item", key: item.key }, /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-legend-dot", "data-tone": LEGEND_TONE[item.key], "aria-hidden": "true" }), item.label, " ", counts[item.key] ?? 0)))), /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-groups" }, groups.map((group) => /* @__PURE__ */ import_react14.default.createElement("section", { className: "vwb-group", key: group.group, "aria-label": `${group.group}阶段` }, /* @__PURE__ */ import_react14.default.createElement("header", { className: "vwb-group-head" }, /* @__PURE__ */ import_react14.default.createElement("h3", { className: "vwb-group-title" }, group.group), /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-group-count" }, group.stages.length, " 个阶段")), /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-group-grid" }, group.stages.map((stage) => /* @__PURE__ */ import_react14.default.createElement(
    StageCard,
    {
      key: stage.id,
      stage,
      onApprove: (target) => openDecision("approve", target),
      onReject: (target) => openDecision("reject", target)
    }
  )))))), /* @__PURE__ */ import_react14.default.createElement("section", { className: "vwb-history", "aria-label": "最近确认" }, /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-history-head" }, /* @__PURE__ */ import_react14.default.createElement("h3", { className: "vwb-history-title" }, "最近确认"), /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-history-count" }, history.length > 0 ? `最近 ${history.length} 条` : "暂无记录")), history.length === 0 ? /* @__PURE__ */ import_react14.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12, padding: "8px 0" } }, "还没有确认记录。通过 / 退回都会写进这里，谁在什么时候改了哪一版、为什么，都能回看。") : /* @__PURE__ */ import_react14.default.createElement("ol", { className: "vwb-hist-list" }, history.map((entry, index) => {
    const stage = stages.find((item) => item.id === entry.stage);
    return /* @__PURE__ */ import_react14.default.createElement("li", { className: "vwb-hist-item", key: `${entry.at ?? ""}-${index}` }, /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-hist-dot", "data-tone": actionTone(entry.action), "aria-hidden": "true" }), /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-hist-body" }, /* @__PURE__ */ import_react14.default.createElement("p", { className: "vwb-hist-line" }, /* @__PURE__ */ import_react14.default.createElement("strong", null, actionLabel(entry.action)), /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-muted" }, stage ? `${String(stage.order).padStart(2, "0")} ${stage.title}` : entry.stage || "项目", entry.version ? ` · ${entry.version}` : ""), entry.by ? /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-by" }, entry.by) : null), entry.note ? /* @__PURE__ */ import_react14.default.createElement("p", { className: "vwb-hist-note" }, entry.note) : null), /* @__PURE__ */ import_react14.default.createElement("time", { className: "vwb-hist-time" }, entry.atLabel ?? ""));
  })))), decision && decisionStage ? /* @__PURE__ */ import_react14.default.createElement(
    Modal,
    {
      title: decision.kind === "approve" ? `通过「${decisionStage.title}」${decisionStage.version ? ` ${decisionStage.version}` : ""}？` : `退回「${decisionStage.title}」${decisionStage.version ? ` ${decisionStage.version}` : ""}`,
      description: decision.kind === "approve" ? "通过后该阶段记为「已定」，下一阶段会解锁。备注可留空。" : "退回后该阶段回到「进行中」，意见会写进确认记录，下一轮要按它改。",
      onClose: closeDecision,
      busy: decisionBusy,
      footer: /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, /* @__PURE__ */ import_react14.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn",
          onClick: closeDecision,
          disabled: decisionBusy
        },
        "取消"
      ), /* @__PURE__ */ import_react14.default.createElement(
        "button",
        {
          type: "button",
          className: `vwb-btn ${decision.kind === "approve" ? "vwb-btn--primary" : "vwb-btn--danger"}`,
          onClick: submitDecision,
          disabled: decisionBusy || rejectInvalid
        },
        decisionBusy ? "提交中…" : decision.kind === "approve" ? "确认通过" : "确认退回"
      ))
    },
    /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-field" }, /* @__PURE__ */ import_react14.default.createElement("label", { className: "vwb-field-label", htmlFor: `${uid}-note` }, /* @__PURE__ */ import_react14.default.createElement("span", null, decision.kind === "approve" ? "备注（可选）" : "退回原因（必填）", decision.kind === "reject" ? /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-req", "aria-hidden": "true" }, "*") : null), /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-field-count", "data-over": note.length > 200 ? "true" : "false" }, note.length, " / 200 字")), /* @__PURE__ */ import_react14.default.createElement(
      "textarea",
      {
        id: `${uid}-note`,
        className: "vwb-textarea",
        "data-autofocus": true,
        value: note,
        onChange: (event) => setNote(event.target.value.slice(0, 200)),
        placeholder: decision.kind === "approve" ? "可选：写一句依据，例如「可以，按这个来」" : "写清哪里要改、下一轮怎么改，例如「第二句太书面，改成口语；钩子直接说俯卧撑」",
        "aria-invalid": decision.kind === "reject" && note.trim() === ""
      }
    ), decision.kind === "reject" && note.trim() === "" ? /* @__PURE__ */ import_react14.default.createElement("p", { className: "vwb-field-error" }, "退回必须写原因，否则下一轮不知道要改什么。") : null),
    decisionError ? /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react14.default.createElement("span", null, decisionError)) : null
  ) : null);
}

// packages/dsh-plugin/client-src/pages/CopyEditorPage.jsx
var import_react18 = __toESM(require("react"), 1);

// packages/dsh-plugin/client-src/components/CopyMetricsBar.jsx
var import_react15 = __toESM(require("react"), 1);
function countChars(text) {
  const cleaned = String(text ?? "").replace(/[|^]/g, "");
  const han = (cleaned.match(/[\u4e00-\u9fff]/g) ?? []).length;
  const latin = (cleaned.match(/[A-Za-z]+(?:['’-][A-Za-z]+)*|\d+(?:\.\d+)?/g) ?? []).length;
  return han + latin;
}
function formatSeconds(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "0";
  return Number.isInteger(number) ? String(number) : number.toFixed(1);
}
var EMPTY_METRICS = {
  chars: 0,
  lines: 0,
  silentLines: 0,
  spokenSeconds: 0,
  demoActions: 0,
  demoSec: 2.5,
  estimatedSeconds: 3,
  maxSec: 90,
  maxChars: 410,
  ok: true,
  overChars: 0,
  overSeconds: 0
};
function CopyMetricsBar({ metrics, analyzing = false }) {
  const data = metrics ?? EMPTY_METRICS;
  const overChars = Number(data.overChars) || 0;
  const overSeconds = Number(data.overSeconds) || 0;
  const over = overChars > 0 || overSeconds > 0;
  const budgetText = over ? `超预算：${[
    overChars > 0 ? `${overChars} 字` : "",
    overSeconds > 0 ? `${formatSeconds(overSeconds)} s` : ""
  ].filter(Boolean).join(" / ")}` : "在预算内";
  return /* @__PURE__ */ import_react15.default.createElement(
    "section",
    {
      className: "vwb-metrics",
      "data-over": over ? "true" : "false",
      "aria-label": "文案实时指标"
    },
    /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-label" }, "总字数"), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react15.default.createElement("strong", null, data.chars), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-unit" }, "/ ", data.maxChars, " 字"))),
    /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-label" }, "口播秒"), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react15.default.createElement("strong", null, formatSeconds(data.spokenSeconds)), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-unit" }, "s"))),
    /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-label" }, "示范动作"), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react15.default.createElement("strong", null, data.demoActions), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-unit" }, "个 × ", formatSeconds(data.demoSec), " s"))),
    /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-label" }, "估算总长"), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react15.default.createElement("strong", null, formatSeconds(data.estimatedSeconds)), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-unit" }, "s / ", data.maxSec, " s"))),
    /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-metric vwb-metric--status", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-badge", "data-over": over ? "true" : "false" }, over ? "⚠ " : "✓ ", budgetText), analyzing ? /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-analyzing" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-dot vwb-dot--pulse", "aria-hidden": "true" }), "实时检查中…") : /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-metric-analyzing vwb-muted" }, data.lines, " 句口播", data.silentLines > 0 ? ` · ${data.silentLines} 句静音` : ""))
  );
}

// packages/dsh-plugin/client-src/components/ProblemList.jsx
var import_react16 = __toESM(require("react"), 1);
var CODE_TONE = {
  banned: "error",
  number: "warn",
  "long-line": "warn",
  style: "style"
};
var CODE_RANK = { banned: 0, number: 1, "long-line": 2, style: 3 };
var CODE_LABEL = {
  banned: "禁词",
  number: "数字",
  "long-line": "长句",
  style: "风格"
};
var LEVEL_RANK = { error: 0, warn: 1 };
function sortProblems(problems) {
  return [...problems].sort((left, right) => {
    const level = (LEVEL_RANK[left.level] ?? 9) - (LEVEL_RANK[right.level] ?? 9);
    if (level !== 0) return level;
    return (CODE_RANK[left.code] ?? 9) - (CODE_RANK[right.code] ?? 9);
  });
}
function ProblemList({ problems = [], activeKey = "", analyzing = false, onJump }) {
  const titleId = (0, import_react16.useId)();
  const sorted = sortProblems(problems);
  const errors = sorted.filter((problem) => problem.code === "banned").length;
  const warnings = sorted.length - errors;
  return /* @__PURE__ */ import_react16.default.createElement("section", { className: "vwb-panel vwb-problems", "aria-labelledby": titleId }, /* @__PURE__ */ import_react16.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react16.default.createElement("h3", { className: "vwb-panel-title", id: titleId }, "问题清单"), /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-panel-count" }, sorted.length === 0 ? "无问题" : `${warnings + errors} 条`)), sorted.length === 0 ? /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-problems-empty" }, "没有发现问题：禁词 0、数字都有出处、句子没超长。保存前再通读一遍语气就行。") : /* @__PURE__ */ import_react16.default.createElement("ul", { className: "vwb-problem-list" }, sorted.map((problem, index) => /* @__PURE__ */ import_react16.default.createElement("li", { key: `${problem.key}-${problem.code}-${index}` }, /* @__PURE__ */ import_react16.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-problem",
      "data-tone": CODE_TONE[problem.code] ?? "style",
      "data-active": activeKey === problem.key ? "true" : "false",
      onClick: () => onJump?.(problem.key),
      title: `跳到 ${problem.key} 句`
    },
    /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-problem-key" }, problem.key),
    /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-problem-body" }, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-problem-label" }, CODE_LABEL[problem.code] ?? "提示"), /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-problem-message" }, problem.message))
  )))), /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-problem-legend" }, /* @__PURE__ */ import_react16.default.createElement("span", null, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-legend-dot", "data-tone": "bad", "aria-hidden": "true" }), "禁词"), /* @__PURE__ */ import_react16.default.createElement("span", null, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-legend-dot", "data-tone": "warn", "aria-hidden": "true" }), "数字 / 长句"), /* @__PURE__ */ import_react16.default.createElement("span", null, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-legend-dot", "data-tone": "todo", "aria-hidden": "true" }), "风格"), analyzing ? /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-muted" }, "检查中…") : null));
}

// packages/dsh-plugin/client-src/components/ModelPanel.jsx
var import_react17 = __toESM(require("react"), 1);
var STREAM_TAIL = 400;
function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function ModelPanel({
  slug,
  pushToast,
  seedAction = "",
  seedSeq = 0,
  onApplyProposal
}) {
  const titleId = (0, import_react17.useId)();
  const [status, setStatus] = (0, import_react17.useState)({ loading: true, data: null, error: "" });
  const [running, setRunning] = (0, import_react17.useState)(null);
  const [elapsed, setElapsed] = (0, import_react17.useState)(0);
  const [result, setResult] = (0, import_react17.useState)(null);
  const [runError, setRunError] = (0, import_react17.useState)("");
  const runSeq = (0, import_react17.useRef)(0);
  const seedHandled = (0, import_react17.useRef)(0);
  const startedAt = (0, import_react17.useRef)(0);
  const loadStatus = (0, import_react17.useCallback)(async () => {
    setStatus({ loading: true, data: null, error: "" });
    try {
      const data = await getModelStatus();
      setStatus({ loading: false, data: data.model ?? null, error: "" });
    } catch (cause) {
      setStatus({ loading: false, data: null, error: messageOf(cause) });
    }
  }, []);
  (0, import_react17.useEffect)(() => {
    loadStatus();
  }, [loadStatus]);
  (0, import_react17.useEffect)(() => {
    if (!running) {
      setElapsed(0);
      return void 0;
    }
    startedAt.current = Date.now();
    setElapsed(0);
    const timer = window.setInterval(() => {
      setElapsed((Date.now() - startedAt.current) / 1e3);
    }, 200);
    return () => window.clearInterval(timer);
  }, [running?.seq]);
  const actions = Array.isArray(status.data?.actions) ? status.data.actions : [];
  const available = Boolean(status.data?.available);
  const labelOf = (0, import_react17.useCallback)(
    (actionId) => actions.find((item) => item.id === actionId)?.label ?? actionId,
    [actions]
  );
  const run = (0, import_react17.useCallback)(
    async (actionId) => {
      if (!status.data?.available || running) return;
      const seq = runSeq.current + 1;
      runSeq.current = seq;
      setRunning({ action: actionId, text: "", seq });
      setResult(null);
      setRunError("");
      try {
        const data = await runModel(slug, actionId, {}, {
          onStream: (text) => {
            if (runSeq.current !== seq) return;
            setRunning((current) => current && current.seq === seq ? { ...current, text } : current);
          }
        });
        if (runSeq.current !== seq) return;
        setRunning(null);
        setResult(data);
        const savedVersion2 = data?.savedVersion || (data?.saved ? data?.version : "") || "";
        pushToast?.(
          savedVersion2 ? `${labelOf(actionId)}完成，已保存为 ${savedVersion2}。` : `${labelOf(actionId)}完成：仅供参考，还没保存成版本。`,
          "ok"
        );
      } catch (cause) {
        if (runSeq.current !== seq) return;
        setRunning(null);
        setRunError(messageOf(cause));
        if (cause && cause.code === "model-unavailable") loadStatus();
      }
    },
    [labelOf, loadStatus, pushToast, running, slug, status.data]
  );
  (0, import_react17.useEffect)(() => {
    if (!seedSeq || seedSeq <= seedHandled.current) return;
    if (status.loading) return;
    seedHandled.current = seedSeq;
    if (available && !running) {
      run(seedAction || "write-copy");
    } else if (!available) {
      pushToast?.("模型暂不可用：先去设置里检查模型配置，再回来试。", "warn");
    }
  }, [available, pushToast, run, running, seedAction, seedSeq, status.loading]);
  const onCopyResult = async () => {
    if (!result?.text) return;
    const ok = await copyText(result.text);
    pushToast?.(ok ? "模型结果已复制。" : "复制失败，展开「查看完整结果」手动选中复制。", ok ? "ok" : "warn");
  };
  const proposalLines = result?.proposal?.lines;
  const proposalRows = result?.proposal?.rows;
  const proposalCount = Array.isArray(proposalLines) ? `${proposalLines.length} 句` : Array.isArray(proposalRows) ? `${proposalRows.length} 行` : "";
  const canApply = Boolean(onApplyProposal) && Boolean(proposalCount);
  const usage = result?.usage ?? {};
  const savedVersion = result?.savedVersion || (result?.saved ? result?.version : "") || "";
  return /* @__PURE__ */ import_react17.default.createElement("section", { className: "vwb-panel vwb-model", "aria-labelledby": titleId }, /* @__PURE__ */ import_react17.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react17.default.createElement("h3", { className: "vwb-panel-title", id: titleId }, /* @__PURE__ */ import_react17.default.createElement(Icon, { name: "spark", size: 13 }), "模型助手"), /* @__PURE__ */ import_react17.default.createElement(
    "span",
    {
      className: "vwb-model-state",
      "data-available": status.loading ? "checking" : available ? "yes" : "no",
      title: status.data?.reason || ""
    },
    status.loading ? "检查中…" : status.error ? "状态未知" : available ? `${status.data.provider ?? "模型"} / ${status.data.model ?? ""}` : "不可用"
  )), status.loading ? /* @__PURE__ */ import_react17.default.createElement("p", { className: "vwb-muted vwb-model-line" }, "正在检查模型是否可用…") : status.error ? /* @__PURE__ */ import_react17.default.createElement("div", { className: "vwb-model-off" }, /* @__PURE__ */ import_react17.default.createElement("p", { className: "vwb-model-reason", role: "alert" }, /* @__PURE__ */ import_react17.default.createElement(Icon, { name: "alert", size: 13 }), "读不到模型状态：", status.error), /* @__PURE__ */ import_react17.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: loadStatus }, "重新检查")) : !available ? /* @__PURE__ */ import_react17.default.createElement("div", { className: "vwb-model-off" }, /* @__PURE__ */ import_react17.default.createElement("p", { className: "vwb-model-reason", role: "status" }, /* @__PURE__ */ import_react17.default.createElement(Icon, { name: "alert", size: 13 }), status.data?.reason || "模型暂不可用：宿主没有配置可用的模型。"), /* @__PURE__ */ import_react17.default.createElement("p", { className: "vwb-model-hint" }, "按钮先禁用。模型 key / 供应商由 DSH 宿主侧配置，去设置页可以检查运行环境。", /* @__PURE__ */ import_react17.default.createElement("a", { className: "vwb-link", href: "#/settings" }, "去设置"), /* @__PURE__ */ import_react17.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: loadStatus }, "重新检查")), /* @__PURE__ */ import_react17.default.createElement("div", { className: "vwb-model-actions" }, actions.map((item) => /* @__PURE__ */ import_react17.default.createElement(
    "button",
    {
      key: item.id,
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      disabled: true,
      title: status.data?.reason || item.description,
      "aria-label": `${item.label}（不可用）`
    },
    item.label
  )))) : /* @__PURE__ */ import_react17.default.createElement(import_react17.default.Fragment, null, /* @__PURE__ */ import_react17.default.createElement("p", { className: "vwb-model-line vwb-muted" }, "只产出草稿，不自动落盘；用「填入编辑器」再自己保存新版本。"), /* @__PURE__ */ import_react17.default.createElement("div", { className: "vwb-model-actions" }, actions.map((item) => /* @__PURE__ */ import_react17.default.createElement(
    "button",
    {
      key: item.id,
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => run(item.id),
      disabled: Boolean(running),
      title: item.description,
      "aria-label": `${item.label}：${item.description}`
    },
    /* @__PURE__ */ import_react17.default.createElement(Icon, { name: "spark", size: 12 }),
    item.label
  )))), runError ? /* @__PURE__ */ import_react17.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react17.default.createElement(Icon, { name: "alert", size: 13 }), /* @__PURE__ */ import_react17.default.createElement("span", null, runError)) : null, running ? /* @__PURE__ */ import_react17.default.createElement("div", { className: "vwb-model-running", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react17.default.createElement("p", { className: "vwb-model-running-line" }, /* @__PURE__ */ import_react17.default.createElement("span", { className: "vwb-dot vwb-dot--pulse", "aria-hidden": "true" }), "正在", labelOf(running.action), "… 已用 ", elapsed.toFixed(1), " s"), running.text ? /* @__PURE__ */ import_react17.default.createElement("pre", { className: "vwb-model-stream", "aria-hidden": "true" }, running.text.slice(-STREAM_TAIL)) : /* @__PURE__ */ import_react17.default.createElement("p", { className: "vwb-muted vwb-model-line" }, "模型正在生成；接口一次性返回时，这里先显示这行，结果出来后展开看全文。")) : null, result ? /* @__PURE__ */ import_react17.default.createElement("div", { className: "vwb-model-result", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react17.default.createElement("div", { className: "vwb-model-result-head" }, /* @__PURE__ */ import_react17.default.createElement("strong", null, labelOf(result.action), "完成"), /* @__PURE__ */ import_react17.default.createElement("span", { className: `vwb-badge ${savedVersion ? "vwb-badge--ok" : "vwb-badge--dim"}` }, savedVersion ? `已保存为 ${savedVersion}` : "仅供参考（未保存）")), /* @__PURE__ */ import_react17.default.createElement("p", { className: "vwb-model-result-meta" }, result.model ? `模型 ${result.model}` : "", usage.totalTokens ? `${result.model ? " · " : ""}${usage.totalTokens} tokens` : "", proposalCount ? ` · 提案 ${proposalCount}` : ""), proposalCount ? /* @__PURE__ */ import_react17.default.createElement("p", { className: "vwb-model-line vwb-muted" }, "草稿还没写进页面：点「填入编辑器」检查后再保存成新版本。") : null, /* @__PURE__ */ import_react17.default.createElement("details", { className: "vwb-report" }, /* @__PURE__ */ import_react17.default.createElement("summary", null, "查看完整结果（", String(result.text ?? "").length, " 字）"), /* @__PURE__ */ import_react17.default.createElement("pre", { className: "vwb-report-text" }, result.text)), /* @__PURE__ */ import_react17.default.createElement("div", { className: "vwb-btn-row" }, canApply ? /* @__PURE__ */ import_react17.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-btn--primary",
      onClick: () => onApplyProposal?.(result)
    },
    "填入编辑器"
  ) : null, /* @__PURE__ */ import_react17.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: onCopyResult }, "复制结果"))) : null);
}

// packages/dsh-plugin/client-src/pages/CopyEditorPage.jsx
var ANALYZE_DEBOUNCE_MS = 250;
var CPS = 5;
function messageOf2(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function nextLineKey(lines) {
  let max = 0;
  for (const line of lines) {
    const match = /^L(\d+)$/.exec(String(line.key ?? ""));
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `L${max + 1}`;
}
function blankLine(key) {
  return { key, text: "", silent: null };
}
function cloneLines(lines) {
  return (Array.isArray(lines) ? lines : []).map((line) => ({
    key: String(line?.key ?? ""),
    text: String(line?.text ?? ""),
    silent: typeof line?.silent === "number" && line.silent > 0 ? line.silent : null
  }));
}
function linesSignature(lines) {
  return JSON.stringify(cloneLines(lines));
}
function CopyEditorPage({ slug, pushToast }) {
  const [loading, setLoading] = (0, import_react18.useState)(true);
  const [error, setError] = (0, import_react18.useState)("");
  const [doc, setDoc] = (0, import_react18.useState)(null);
  const [versions, setVersions] = (0, import_react18.useState)([]);
  const [lines, setLines] = (0, import_react18.useState)([]);
  const [live, setLive] = (0, import_react18.useState)({ metrics: null, problems: [], ready: false });
  const [analyzing, setAnalyzing] = (0, import_react18.useState)(false);
  const [saving, setSaving] = (0, import_react18.useState)(false);
  const [viewId, setViewId] = (0, import_react18.useState)(null);
  const [historyView, setHistoryView] = (0, import_react18.useState)(null);
  const [diff, setDiff] = (0, import_react18.useState)(null);
  const [report, setReport] = (0, import_react18.useState)(null);
  const [activeKey, setActiveKey] = (0, import_react18.useState)("");
  const [announce, setAnnounce] = (0, import_react18.useState)("");
  const [seed, setSeed] = (0, import_react18.useState)({ action: "", seq: 0 });
  const analyzeSeq = (0, import_react18.useRef)(0);
  const lineNodes = (0, import_react18.useRef)(/* @__PURE__ */ new Map());
  const textareaRefs = (0, import_react18.useRef)(/* @__PURE__ */ new Map());
  const load = (0, import_react18.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const data = await getCopy(slug);
        const copy = data.copy ?? null;
        setDoc(copy);
        setVersions(Array.isArray(data.versions) ? data.versions : []);
        setLines(cloneLines(copy?.lines));
        setLive({ metrics: copy?.metrics ?? null, problems: copy?.problems ?? [], ready: true });
        setViewId(null);
        setHistoryView(null);
        setDiff(null);
      } catch (cause) {
        if (silent) pushToast?.(`刷新失败：${messageOf2(cause)}`, "bad");
        else setError(messageOf2(cause));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [pushToast, slug]
  );
  (0, import_react18.useEffect)(() => {
    load();
  }, [load]);
  (0, import_react18.useEffect)(() => {
    if (loading || error || !doc || viewId) return void 0;
    const seq = analyzeSeq.current + 1;
    analyzeSeq.current = seq;
    setAnalyzing(true);
    const timer = window.setTimeout(async () => {
      try {
        const data = await analyzeCopyDraft(slug, lines);
        if (analyzeSeq.current !== seq) return;
        setLive({
          metrics: data.metrics ?? null,
          problems: Array.isArray(data.problems) ? data.problems : [],
          ready: true
        });
      } catch {
        if (analyzeSeq.current !== seq) return;
        setLive((current) => ({
          metrics: current?.metrics ?? null,
          problems: current?.problems ?? [],
          ready: true
        }));
      } finally {
        if (analyzeSeq.current === seq) setAnalyzing(false);
      }
    }, ANALYZE_DEBOUNCE_MS);
    return () => window.clearTimeout(timer);
  }, [doc, error, lines, loading, slug, viewId]);
  (0, import_react18.useEffect)(() => {
    for (const node of textareaRefs.current.values()) {
      node.style.height = "auto";
      node.style.height = `${Math.min(340, node.scrollHeight + 2)}px`;
    }
  }, [lines, viewId, historyView]);
  const editable = !viewId;
  const draftLines = editable ? lines : cloneLines(historyView?.lines);
  const dirty = (0, import_react18.useMemo)(
    () => doc ? linesSignature(lines) !== linesSignature(doc.lines) : false,
    [doc, lines]
  );
  const metrics = viewId ? historyView?.metrics ?? null : live.metrics ?? doc?.metrics ?? null;
  const problems = viewId ? historyView?.problems ?? [] : live.ready ? live.problems : doc?.problems ?? [];
  const currentVersionId = doc?.version ?? null;
  const viewedVersion = viewId ? versions.find((item) => item.id === viewId) ?? null : null;
  const versionValue = viewId ?? currentVersionId ?? "";
  const hasPrevious = versions.length >= 2;
  const problemCounts = (0, import_react18.useMemo)(() => {
    const counts = { error: 0, warn: 0, style: 0 };
    for (const problem of problems) {
      if (problem.code === "banned") counts.error += 1;
      else if (problem.code === "style") counts.style += 1;
      else counts.warn += 1;
    }
    return counts;
  }, [problems]);
  const focusLine = (0, import_react18.useCallback)((key) => {
    setActiveKey(key);
    setAnnounce(`已定位到 ${key} 句`);
    const node = lineNodes.current.get(key);
    if (!node) return;
    node.scrollIntoView({ block: "center", behavior: "smooth" });
    const field = node.querySelector("textarea, input");
    if (field && typeof field.focus === "function") {
      window.setTimeout(() => field.focus({ preventScroll: true }), 180);
    }
  }, []);
  const switchVersion = async (value) => {
    if (value === "" || value === currentVersionId) {
      setViewId(null);
      setHistoryView(null);
      return;
    }
    const meta = versions.find((item) => item.id === value) ?? null;
    setViewId(value);
    setHistoryView({ loading: true, lines: [], metrics: null, problems: [], meta, error: "" });
    try {
      const data = await getCopyDiff(slug, value, value);
      const historical = (data.rows ?? []).map((row) => ({
        key: row.key,
        text: row.from ?? "",
        silent: null
      }));
      const analysis = await analyzeCopyDraft(slug, historical);
      setHistoryView({
        loading: false,
        lines: historical,
        metrics: analysis.metrics ?? null,
        problems: Array.isArray(analysis.problems) ? analysis.problems : [],
        meta,
        error: ""
      });
    } catch (cause) {
      setHistoryView({ loading: false, lines: [], metrics: null, problems: [], meta, error: messageOf2(cause) });
    }
  };
  const updateLine = (index, patch) => {
    if (!editable) return;
    setLines((current) => current.map((line, at) => at === index ? { ...line, ...patch } : line));
  };
  const addLine = () => {
    if (!editable) return;
    setLines((current) => [...current, blankLine(nextLineKey(current))]);
    setAnnounce("已在末尾加一句");
  };
  const removeLine = (index) => {
    if (!editable) return;
    setLines((current) => current.filter((_, at) => at !== index));
    setAnnounce("已删除一句");
  };
  const moveLine = (index, delta) => {
    if (!editable) return;
    setLines((current) => {
      const to = index + delta;
      if (to < 0 || to >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(index, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };
  const discardDraft = () => {
    setLines(cloneLines(doc?.lines));
    pushToast?.("已放弃未保存的改动，回到当前版本内容。", "ok");
  };
  const save = async () => {
    if (!dirty || saving || !editable) return;
    setSaving(true);
    try {
      const data = await saveCopy(slug, lines);
      const copy = data.copy ?? null;
      setDoc(copy);
      setVersions(Array.isArray(data.versions) ? data.versions : versions);
      setLines(cloneLines(copy?.lines));
      setLive({ metrics: copy?.metrics ?? null, problems: copy?.problems ?? [], ready: true });
      pushToast?.(`已保存为 ${copy?.version ?? "新版本"}：新建版本，旧版没被覆盖。`, "ok");
    } catch (cause) {
      pushToast?.(`保存失败：${messageOf2(cause)}`, "bad");
    } finally {
      setSaving(false);
    }
  };
  const runCheck = async () => {
    if (report?.loading) return;
    setReport({ loading: true, error: "", ok: false, text: "", files: [] });
    try {
      const data = await runCopyCheck(slug);
      setReport({
        loading: false,
        error: "",
        ok: Boolean(data.ok),
        text: String(data.report ?? ""),
        files: Array.isArray(data.files) ? data.files : []
      });
      pushToast?.(
        data.ok ? "文案自检通过（PASS）。" : "文案自检没通过（FAIL），展开报告看哪句要改。",
        data.ok ? "ok" : "warn"
      );
    } catch (cause) {
      setReport({ loading: false, error: messageOf2(cause), ok: false, text: "", files: [] });
    }
  };
  const openDiff = async () => {
    const currentIndex = versions.findIndex((item) => item.id === currentVersionId);
    const previousId = currentIndex >= 0 ? versions[currentIndex + 1]?.id : versions[1]?.id;
    if (!previousId) {
      pushToast?.("只有一版文案，没有可对比的上一版。", "warn");
      return;
    }
    setDiff({ loading: true, error: "", from: previousId, to: currentVersionId, rows: [], summary: null });
    try {
      const data = await getCopyDiff(slug, previousId, currentVersionId);
      setDiff({
        loading: false,
        error: "",
        from: data.from ?? previousId,
        to: data.to ?? currentVersionId,
        rows: Array.isArray(data.rows) ? data.rows : [],
        summary: data.summary ?? null
      });
    } catch (cause) {
      setDiff({
        loading: false,
        error: messageOf2(cause),
        from: previousId,
        to: currentVersionId,
        rows: [],
        summary: null
      });
    }
  };
  const applyProposal = (0, import_react18.useCallback)(
    (result) => {
      const proposed = result?.proposal?.lines;
      if (!Array.isArray(proposed) || proposed.length === 0) {
        pushToast?.("这次结果没有可填入的逐句草稿。", "warn");
        return;
      }
      setLines(cloneLines(proposed));
      setViewId(null);
      setHistoryView(null);
      pushToast?.(`已把模型草稿填进编辑器（${proposed.length} 句），检查后点「保存为新版本」。`, "ok");
    },
    [pushToast]
  );
  const startFromModel = () => {
    setSeed((current) => ({ action: "write-copy", seq: current.seq + 1 }));
    pushToast?.("已让模型助手写一版，结果出来后点「填入编辑器」。", "ok");
  };
  const startManual = () => {
    setLines([blankLine("L1"), blankLine("L2"), blankLine("L3")]);
    setAnnounce("已新建 3 个空句");
    pushToast?.("已新建 3 个空句，写完点「保存为新版本」。", "ok");
  };
  const lineProblems = (0, import_react18.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    for (const problem of problems) {
      const list = map.get(problem.key) ?? [];
      list.push(problem);
      map.set(problem.key, list);
    }
    return map;
  }, [problems]);
  const reportVerdict = report && !report.loading && !report.error ? report.ok ? "PASS" : "FAIL" : "";
  const empty = !loading && !error && versions.length === 0 && lines.length === 0 && !doc?.version;
  return /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-page vwb-copy-page" }, /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react18.default.createElement("div", null, /* @__PURE__ */ import_react18.default.createElement("h2", { className: "vwb-page-title" }, "文案编辑器"), /* @__PURE__ */ import_react18.default.createElement("p", { className: "vwb-page-sub" }, loading ? `正在读取 ${slug} 的口播稿…` : doc?.version ? `当前版本 ${doc.version} · 更新 ${doc.updatedAtLabel || "—"} · ${versions.length} 个版本（保存只会新建版本）` : "还没有文案版本：可以从模型写一版，也可以手动新建。")), /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react18.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: loading
    },
    /* @__PURE__ */ import_react18.default.createElement(Icon, { name: "refresh", size: 13, className: loading ? "vwb-spin" : "" }),
    "刷新"
  ))), error ? /* @__PURE__ */ import_react18.default.createElement(
    ErrorPanel,
    {
      title: "文案没加载出来",
      message: error,
      onRetry: () => load(),
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react18.default.createElement(InlineSkeleton, { lines: 6 }) : diff ? /* @__PURE__ */ import_react18.default.createElement("section", { className: "vwb-diff", "aria-label": "版本对比" }, /* @__PURE__ */ import_react18.default.createElement("header", { className: "vwb-diff-head" }, /* @__PURE__ */ import_react18.default.createElement("div", null, /* @__PURE__ */ import_react18.default.createElement("h3", { className: "vwb-diff-title" }, "版本对比 ", /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-mono" }, diff.from), " →", " ", /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-mono" }, diff.to)), /* @__PURE__ */ import_react18.default.createElement("p", { className: "vwb-diff-summary", "aria-live": "polite" }, diff.summary ? `改 ${diff.summary.changed} 句 · 增 ${diff.summary.added} · 删 ${diff.summary.removed}${diff.summary.same ? ` · 未变 ${diff.summary.same}` : ""}` : "正在读取两个版本…")), /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-btn-row" }, /* @__PURE__ */ import_react18.default.createElement("button", { type: "button", className: "vwb-btn", onClick: () => setDiff(null) }, "返回编辑"), /* @__PURE__ */ import_react18.default.createElement("button", { type: "button", className: "vwb-btn", onClick: openDiff, disabled: diff.loading }, /* @__PURE__ */ import_react18.default.createElement(Icon, { name: "refresh", size: 13, className: diff.loading ? "vwb-spin" : "" }), "重新对比"))), diff.loading ? /* @__PURE__ */ import_react18.default.createElement(InlineSkeleton, { lines: 6 }) : diff.error ? /* @__PURE__ */ import_react18.default.createElement(ErrorPanel, { title: "对比没取到", message: diff.error, onRetry: openDiff, retryLabel: "重新对比" }) : /* @__PURE__ */ import_react18.default.createElement("ol", { className: "vwb-diff-list" }, diff.rows.map((row) => /* @__PURE__ */ import_react18.default.createElement("li", { className: "vwb-diff-row", "data-change": row.change, key: row.key }, /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-diff-key" }, row.key), /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-diff-side", "data-side": "from" }, /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-diff-tag" }, "上一版"), /* @__PURE__ */ import_react18.default.createElement("p", { className: "vwb-diff-text" }, row.from === null ? /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-diff-empty" }, "（这一版新增）") : row.from || "（空句）")), /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-diff-side", "data-side": "to" }, /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-diff-tag" }, "这一版"), /* @__PURE__ */ import_react18.default.createElement("p", { className: "vwb-diff-text" }, row.to === null ? /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-diff-empty" }, "（这一版删除）") : row.to || "（空句）")))))) : empty ? /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-copy-layout" }, /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-copy-main" }, /* @__PURE__ */ import_react18.default.createElement(
    EmptyState,
    {
      icon: "film",
      title: "还没有口播稿",
      text: "先确认选题三件套已定，再让模型按 STYLE 写一版；也可以手动新建 3 句先搭结构。保存后每次都是一版新版本，旧版不会被覆盖。",
      actions: /* @__PURE__ */ import_react18.default.createElement(import_react18.default.Fragment, null, /* @__PURE__ */ import_react18.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--primary", onClick: startFromModel }, /* @__PURE__ */ import_react18.default.createElement(Icon, { name: "spark", size: 14 }), "从模型写一版"), /* @__PURE__ */ import_react18.default.createElement("button", { type: "button", className: "vwb-btn", onClick: startManual }, /* @__PURE__ */ import_react18.default.createElement(Icon, { name: "plus", size: 14 }), "手动新建"))
    }
  )), /* @__PURE__ */ import_react18.default.createElement("aside", { className: "vwb-copy-side" }, /* @__PURE__ */ import_react18.default.createElement(
    ModelPanel,
    {
      slug,
      pushToast,
      seedAction: seed.action,
      seedSeq: seed.seq,
      onApplyProposal: applyProposal
    }
  ), /* @__PURE__ */ import_react18.default.createElement(ProblemList, { problems: [], activeKey, analyzing: false, onJump: focusLine }))) : /* @__PURE__ */ import_react18.default.createElement(import_react18.default.Fragment, null, /* @__PURE__ */ import_react18.default.createElement(CopyMetricsBar, { metrics, analyzing: editable && analyzing }), /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-copy-layout" }, /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-copy-main" }, viewId ? /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-banner vwb-banner--info", role: "status" }, /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "🔖"), /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-banner-text" }, "正在查看历史版本 ", /* @__PURE__ */ import_react18.default.createElement("strong", { className: "vwb-mono" }, viewId), viewedVersion?.createdAtLabel ? ` · ${viewedVersion.createdAtLabel}` : "", viewedVersion?.chars ? ` · ${viewedVersion.chars} 字` : "", "（只读）", dirty ? "；当前草稿有未保存改动，切回当前版会保留。" : "。"), /* @__PURE__ */ import_react18.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => switchVersion(currentVersionId)
    },
    "切回当前版"
  )) : dirty ? /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-banner", role: "status" }, /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "✎"), /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-banner-text" }, "有未保存改动：保存会新建一版，旧版保留。"), /* @__PURE__ */ import_react18.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: discardDraft }, "放弃改动")) : null, viewId && historyView?.loading ? /* @__PURE__ */ import_react18.default.createElement(InlineSkeleton, { lines: 6 }) : viewId && historyView?.error ? /* @__PURE__ */ import_react18.default.createElement(
    ErrorPanel,
    {
      title: "这一版没读出来",
      message: historyView.error,
      onRetry: () => switchVersion(viewId)
    }
  ) : /* @__PURE__ */ import_react18.default.createElement("ol", { className: "vwb-lines" }, draftLines.map((line, index) => {
    const items = lineProblems.get(line.key) ?? [];
    const chars = countChars(line.text);
    return /* @__PURE__ */ import_react18.default.createElement(
      "li",
      {
        key: `${line.key}-${index}`,
        className: "vwb-line",
        "data-silent": line.silent ? "true" : "false",
        "data-active": activeKey === line.key ? "true" : "false",
        ref: (node) => {
          if (node) lineNodes.current.set(line.key, node);
          else lineNodes.current.delete(line.key);
        }
      },
      /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-line-head" }, /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-line-key", title: "句子 key" }, line.key), /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-line-stat" }, line.silent ? `静音 ${formatSeconds(line.silent)} s · 不计字` : `${chars} 字 · 估 ${formatSeconds(chars / CPS)} s`), items.length > 0 ? /* @__PURE__ */ import_react18.default.createElement(
        "span",
        {
          className: "vwb-line-flag",
          "data-tone": items.some((item) => item.code === "banned") ? "error" : "warn",
          title: items.map((item) => item.message).join("；")
        },
        items.length,
        " 条提示"
      ) : null, editable ? /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-line-actions" }, /* @__PURE__ */ import_react18.default.createElement(
        "label",
        {
          className: "vwb-line-silent-toggle",
          title: "标记为静音句（只留停顿/示范，不计字）"
        },
        /* @__PURE__ */ import_react18.default.createElement(
          "input",
          {
            type: "checkbox",
            checked: Boolean(line.silent),
            onChange: (event) => updateLine(index, {
              silent: event.target.checked ? line.silent || 2.5 : null
            })
          }
        ),
        "静音"
      ), line.silent ? /* @__PURE__ */ import_react18.default.createElement(
        "input",
        {
          type: "number",
          min: "0.1",
          step: "0.5",
          className: "vwb-input vwb-line-seconds",
          value: line.silent ?? "",
          "aria-label": `${line.key} 静音秒数`,
          onChange: (event) => {
            const value = Number(event.target.value);
            updateLine(index, {
              silent: Number.isFinite(value) && value > 0 ? value : null
            });
          }
        }
      ) : null, /* @__PURE__ */ import_react18.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--icon",
          "aria-label": `${line.key} 上移`,
          title: "上移一句",
          disabled: index === 0,
          onClick: () => moveLine(index, -1)
        },
        "↑"
      ), /* @__PURE__ */ import_react18.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--icon",
          "aria-label": `${line.key} 下移`,
          title: "下移一句",
          disabled: index === lines.length - 1,
          onClick: () => moveLine(index, 1)
        },
        "↓"
      ), /* @__PURE__ */ import_react18.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--icon",
          "aria-label": `删除 ${line.key} 句`,
          title: "删除这一句",
          onClick: () => removeLine(index)
        },
        /* @__PURE__ */ import_react18.default.createElement(Icon, { name: "close", size: 12 })
      )) : null),
      editable ? /* @__PURE__ */ import_react18.default.createElement(
        "textarea",
        {
          className: "vwb-line-input",
          rows: 2,
          value: line.text,
          "aria-label": `${line.key} 句口播`,
          placeholder: line.silent ? "静音句可以写画面提示（不计字数）" : "写这一句口播…",
          onChange: (event) => updateLine(index, { text: event.target.value }),
          ref: (node) => {
            if (node) textareaRefs.current.set(line.key, node);
            else textareaRefs.current.delete(line.key);
          }
        }
      ) : /* @__PURE__ */ import_react18.default.createElement("p", { className: "vwb-line-readonly" }, line.text || "（空句）")
    );
  })), editable && !(viewId && historyView?.loading) ? /* @__PURE__ */ import_react18.default.createElement("button", { type: "button", className: "vwb-add-line", onClick: addLine }, /* @__PURE__ */ import_react18.default.createElement(Icon, { name: "plus", size: 14 }), "加一句") : null, report ? /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-report-card" }, report.loading ? /* @__PURE__ */ import_react18.default.createElement("p", { className: "vwb-muted" }, "正在跑文案自检…") : report.error ? /* @__PURE__ */ import_react18.default.createElement(
    ErrorPanel,
    {
      title: "自检没跑成",
      message: report.error,
      onRetry: runCheck,
      retryLabel: "重新自检"
    }
  ) : /* @__PURE__ */ import_react18.default.createElement("details", { className: "vwb-report", open: !report.ok }, /* @__PURE__ */ import_react18.default.createElement("summary", null, "文案自检报告 ·", " ", /* @__PURE__ */ import_react18.default.createElement("strong", { "data-verdict": reportVerdict === "PASS" ? "ok" : "bad" }, reportVerdict), reportVerdict === "FAIL" ? "（展开看哪句要改）" : ""), /* @__PURE__ */ import_react18.default.createElement("pre", { className: "vwb-report-text" }, report.text), report.files.length > 0 ? /* @__PURE__ */ import_react18.default.createElement("p", { className: "vwb-report-files" }, "写出的文件：", report.files.join("、")) : null)) : null), /* @__PURE__ */ import_react18.default.createElement("aside", { className: "vwb-copy-side" }, /* @__PURE__ */ import_react18.default.createElement(ModelPanel, { slug, pushToast, onApplyProposal: applyProposal }), /* @__PURE__ */ import_react18.default.createElement(
    ProblemList,
    {
      problems,
      activeKey,
      analyzing: editable && analyzing,
      onJump: focusLine
    }
  ), /* @__PURE__ */ import_react18.default.createElement("section", { className: "vwb-panel", "aria-label": "问题统计" }, /* @__PURE__ */ import_react18.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react18.default.createElement("h3", { className: "vwb-panel-title" }, "本版概况")), /* @__PURE__ */ import_react18.default.createElement("ul", { className: "vwb-mini-list" }, /* @__PURE__ */ import_react18.default.createElement("li", null, /* @__PURE__ */ import_react18.default.createElement("span", null, "禁词"), /* @__PURE__ */ import_react18.default.createElement("strong", { "data-tone": problemCounts.error > 0 ? "bad" : "ok" }, problemCounts.error, " 处")), /* @__PURE__ */ import_react18.default.createElement("li", null, /* @__PURE__ */ import_react18.default.createElement("span", null, "数字 / 长句"), /* @__PURE__ */ import_react18.default.createElement("strong", { "data-tone": problemCounts.warn > 0 ? "warn" : "ok" }, problemCounts.warn, " 条")), /* @__PURE__ */ import_react18.default.createElement("li", null, /* @__PURE__ */ import_react18.default.createElement("span", null, "风格提示"), /* @__PURE__ */ import_react18.default.createElement("strong", null, problemCounts.style, " 条")), /* @__PURE__ */ import_react18.default.createElement("li", null, /* @__PURE__ */ import_react18.default.createElement("span", null, "句数"), /* @__PURE__ */ import_react18.default.createElement("strong", null, doc?.metrics?.lines ?? 0, " 句口播")))))), /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-actionbar" }, /* @__PURE__ */ import_react18.default.createElement("label", { className: "vwb-version-pick" }, /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-version-label" }, "版本"), /* @__PURE__ */ import_react18.default.createElement(
    "select",
    {
      className: "vwb-select",
      value: versionValue,
      "aria-label": "切换查看文案版本",
      onChange: (event) => switchVersion(event.target.value),
      disabled: versions.length === 0
    },
    versions.length === 0 ? /* @__PURE__ */ import_react18.default.createElement("option", { value: "" }, "还没有版本") : null,
    versions.map((item) => /* @__PURE__ */ import_react18.default.createElement("option", { key: item.id, value: item.id }, item.id, item.current ? "（当前）" : "", " · ", item.createdAtLabel || "时间未知", " · ", item.chars, " ", "字", item.ok ? "" : " · 有问题"))
  )), /* @__PURE__ */ import_react18.default.createElement("div", { className: "vwb-actionbar-right" }, /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-actionbar-state", role: "status", "aria-live": "polite" }, dirty ? "有未保存改动" : currentVersionId ? `已保存 ${currentVersionId}` : "未保存"), /* @__PURE__ */ import_react18.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn",
      onClick: openDiff,
      disabled: !hasPrevious || Boolean(viewId) || Boolean(diff),
      title: hasPrevious ? "与上一版逐句对比" : "只有一版，没有上一版可对比"
    },
    "与上一版对比"
  ), /* @__PURE__ */ import_react18.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn",
      onClick: runCheck,
      disabled: Boolean(report?.loading)
    },
    report?.loading ? "自检中…" : "跑文案自检"
  ), /* @__PURE__ */ import_react18.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: save,
      disabled: !dirty || saving || !editable,
      title: dirty ? "保存为新版本（旧版保留）" : "没有改动"
    },
    saving ? "保存中…" : "保存为新版本"
  )))), /* @__PURE__ */ import_react18.default.createElement("span", { className: "vwb-visually-hidden", "aria-live": "polite" }, announce));
}

// packages/dsh-plugin/client-src/pages/StoryboardPage.jsx
var import_react19 = __toESM(require("react"), 1);
function messageOf3(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function rowSeconds(row) {
  const value = Number(row?.secondsText);
  return Number.isFinite(value) && value > 0 ? Math.round(value * 100) / 100 : 0;
}
function toApiRows(rows) {
  return rows.map((row, index) => ({
    index: index + 1,
    scene: String(row.scene ?? "").trim(),
    copy: String(row.copy ?? "").trim(),
    picture: String(row.picture ?? "").trim(),
    asset: String(row.asset ?? "").trim(),
    seconds: rowSeconds(row)
  }));
}
function apiRowsFromDoc(docRows) {
  return (Array.isArray(docRows) ? docRows : []).map((row, index) => ({
    index: index + 1,
    scene: String(row?.scene ?? "").trim(),
    copy: String(row?.copy ?? "").trim(),
    picture: String(row?.picture ?? "").trim(),
    asset: String(row?.asset ?? "").trim(),
    seconds: Number(row?.seconds) > 0 ? Math.round(Number(row.seconds) * 100) / 100 : 0
  }));
}
function fromDocRows(docRows, nextId) {
  return (Array.isArray(docRows) ? docRows : []).map((row) => ({
    rid: nextId(),
    scene: String(row?.scene ?? ""),
    copy: String(row?.copy ?? ""),
    picture: String(row?.picture ?? ""),
    asset: String(row?.asset ?? ""),
    secondsText: Number(row?.seconds) > 0 ? String(Number(row.seconds)) : ""
  }));
}
function totalSeconds(rows) {
  return Math.round(rows.reduce((sum, row) => sum + rowSeconds(row), 0) * 100) / 100;
}
function StoryboardPage({ slug, pushToast }) {
  const [loading, setLoading] = (0, import_react19.useState)(true);
  const [error, setError] = (0, import_react19.useState)("");
  const [doc, setDoc] = (0, import_react19.useState)(null);
  const [versions, setVersions] = (0, import_react19.useState)([]);
  const [rows, setRows] = (0, import_react19.useState)([]);
  const [errors, setErrors] = (0, import_react19.useState)({});
  const [saving, setSaving] = (0, import_react19.useState)(false);
  const [viewId, setViewId] = (0, import_react19.useState)(null);
  const [announce, setAnnounce] = (0, import_react19.useState)("");
  const [seed, setSeed] = (0, import_react19.useState)({ action: "", seq: 0 });
  const rowNodes = (0, import_react19.useRef)(/* @__PURE__ */ new Map());
  const rowSeq = (0, import_react19.useRef)(0);
  const nextId = (0, import_react19.useCallback)(() => `row-${++rowSeq.current}`, []);
  const load = (0, import_react19.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const data = await getStoryboard(slug);
        const storyboard = data.storyboard ?? null;
        setDoc(storyboard);
        setVersions(Array.isArray(data.versions) ? data.versions : []);
        setRows(fromDocRows(storyboard?.rows, nextId));
        setErrors({});
        setViewId(null);
      } catch (cause) {
        if (silent) pushToast?.(`刷新失败：${messageOf3(cause)}`, "bad");
        else setError(messageOf3(cause));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [nextId, pushToast, slug]
  );
  (0, import_react19.useEffect)(() => {
    load();
  }, [load]);
  const editable = !viewId;
  const dirty = (0, import_react19.useMemo)(
    () => doc ? JSON.stringify(toApiRows(rows)) !== JSON.stringify(apiRowsFromDoc(doc.rows)) : false,
    [doc, rows]
  );
  const missingRows = (0, import_react19.useMemo)(
    () => rows.filter((row) => String(row.asset ?? "").trim() === ""),
    [rows]
  );
  const invalidRows = (0, import_react19.useMemo)(
    () => rows.filter((row) => rowSeconds(row) <= 0),
    [rows]
  );
  const total = (0, import_react19.useMemo)(() => totalSeconds(rows), [rows]);
  const currentVersionId = doc?.version ?? null;
  const versionValue = viewId ?? currentVersionId ?? "";
  const historyMeta = viewId ? versions.find((item) => item.id === viewId) ?? null : null;
  const updateRow = (index, patch) => {
    if (!editable) return;
    setRows((current) => current.map((row, at) => at === index ? { ...row, ...patch } : row));
  };
  const validateSeconds = (index) => {
    const row = rows[index];
    if (!row) return;
    const text = String(row.secondsText ?? "").trim();
    const value = Number(text);
    const valid = text !== "" && Number.isFinite(value) && value > 0;
    setErrors((current) => {
      const next = { ...current };
      if (valid) delete next[row.rid];
      else next[row.rid] = "时长必须 > 0 的数字（秒）";
      return next;
    });
  };
  const addRow = () => {
    if (!editable) return;
    setRows((current) => [
      ...current,
      { rid: nextId(), scene: "", copy: "", picture: "", asset: "", secondsText: "" }
    ]);
  };
  const removeRow = (index) => {
    if (!editable) return;
    setRows((current) => current.filter((_, at) => at !== index));
    setAnnounce("已删除一行");
  };
  const moveRow = (index, delta) => {
    if (!editable) return;
    setRows((current) => {
      const to = index + delta;
      if (to < 0 || to >= current.length) return current;
      const next = [...current];
      const [moved] = next.splice(index, 1);
      next.splice(to, 0, moved);
      return next;
    });
  };
  const jumpToRow = (rid, column = "asset") => {
    const node = rowNodes.current.get(rid);
    if (!node) return;
    node.scrollIntoView({ block: "center", behavior: "smooth" });
    const field = node.querySelector(`[data-column="${column}"]`);
    if (field && typeof field.focus === "function") {
      window.setTimeout(() => field.focus({ preventScroll: true }), 180);
    }
  };
  const save = async () => {
    if (!editable || saving || !dirty || invalidRows.length > 0) return;
    setSaving(true);
    try {
      const data = await saveStoryboard(slug, toApiRows(rows));
      const storyboard = data.storyboard ?? null;
      setDoc(storyboard);
      setVersions(Array.isArray(data.versions) ? data.versions : versions);
      setRows(fromDocRows(storyboard?.rows, nextId));
      setErrors({});
      pushToast?.(`已保存为 ${storyboard?.version ?? "新版本"}：新建版本，旧版没被覆盖。`, "ok");
    } catch (cause) {
      pushToast?.(`保存失败：${messageOf3(cause)}`, "bad");
    } finally {
      setSaving(false);
    }
  };
  const applyProposal = (0, import_react19.useCallback)(
    (result) => {
      const proposed = result?.proposal?.rows;
      if (!Array.isArray(proposed) || proposed.length === 0) {
        pushToast?.("这次结果里没有可填入的分镜行。", "warn");
        return;
      }
      setRows(fromDocRows(proposed, nextId));
      setErrors({});
      setViewId(null);
      pushToast?.(`已把模型给的分镜填进表格（${proposed.length} 行），检查后保存为新版本。`, "ok");
    },
    [nextId, pushToast]
  );
  const startFromModel = () => {
    setSeed((current) => ({ action: "storyboard", seq: current.seq + 1 }));
    pushToast?.("已让模型助手写分镜表，结果出来后点「填入编辑器」。", "ok");
  };
  const startManual = () => {
    setRows([
      { rid: nextId(), scene: "", copy: "", picture: "", asset: "", secondsText: "" },
      { rid: nextId(), scene: "", copy: "", picture: "", asset: "", secondsText: "" },
      { rid: nextId(), scene: "", copy: "", picture: "", asset: "", secondsText: "" }
    ]);
    setErrors({});
    setAnnounce("已新建 3 行空白分镜");
  };
  const empty = !loading && !error && rows.length === 0;
  return /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-page vwb-sb-page" }, /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react19.default.createElement("div", null, /* @__PURE__ */ import_react19.default.createElement("h2", { className: "vwb-page-title" }, "分镜表"), /* @__PURE__ */ import_react19.default.createElement("p", { className: "vwb-page-sub" }, loading ? `正在读取 ${slug} 的分镜表…` : doc?.version ? `当前版本 ${doc.version} · 更新 ${doc.updatedAtLabel || "—"} · ${versions.length} 个版本（保存只会新建版本）` : "还没有分镜版本：可以从模型写一版，也可以手动新建。")), /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react19.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: loading
    },
    /* @__PURE__ */ import_react19.default.createElement(Icon, { name: "refresh", size: 13, className: loading ? "vwb-spin" : "" }),
    "刷新"
  ))), error ? /* @__PURE__ */ import_react19.default.createElement(
    ErrorPanel,
    {
      title: "分镜表没加载出来",
      message: error,
      onRetry: () => load(),
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react19.default.createElement(InlineSkeleton, { lines: 6 }) : viewId ? /* @__PURE__ */ import_react19.default.createElement("section", { className: "vwb-panel vwb-version-view", "aria-label": "历史版本摘要" }, /* @__PURE__ */ import_react19.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react19.default.createElement("h3", { className: "vwb-panel-title" }, "历史版本 ", /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-mono" }, viewId)), /* @__PURE__ */ import_react19.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => setViewId(null)
    },
    "返回当前版"
  )), /* @__PURE__ */ import_react19.default.createElement("p", { className: "vwb-note-box" }, "契约里只有「当前分镜」的读接口，没有按版本取内容的接口，所以这里只展示这一版的摘要（行数 / 总时长 / 缺素材 / 备注 / 时间）。要改内容请切回当前版，保存后会再新建一版。"), /* @__PURE__ */ import_react19.default.createElement("ul", { className: "vwb-mini-list" }, /* @__PURE__ */ import_react19.default.createElement("li", null, /* @__PURE__ */ import_react19.default.createElement("span", null, "时间"), /* @__PURE__ */ import_react19.default.createElement("strong", null, historyMeta?.createdAtLabel || "—")), /* @__PURE__ */ import_react19.default.createElement("li", null, /* @__PURE__ */ import_react19.default.createElement("span", null, "行数"), /* @__PURE__ */ import_react19.default.createElement("strong", null, historyMeta?.rows ?? 0, " 行")), /* @__PURE__ */ import_react19.default.createElement("li", null, /* @__PURE__ */ import_react19.default.createElement("span", null, "总时长"), /* @__PURE__ */ import_react19.default.createElement("strong", null, historyMeta?.seconds ?? 0, " s")), /* @__PURE__ */ import_react19.default.createElement("li", null, /* @__PURE__ */ import_react19.default.createElement("span", null, "缺素材"), /* @__PURE__ */ import_react19.default.createElement("strong", { "data-tone": (historyMeta?.missing ?? 0) > 0 ? "bad" : "ok" }, historyMeta?.missing ?? 0, " 行")), /* @__PURE__ */ import_react19.default.createElement("li", null, /* @__PURE__ */ import_react19.default.createElement("span", null, "备注"), /* @__PURE__ */ import_react19.default.createElement("strong", null, historyMeta?.note || "（无）"))), /* @__PURE__ */ import_react19.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12 } }, "版本列表：", versions.map((item) => item.id).join(" · "))) : empty ? /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-sb-layout" }, /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-sb-main" }, /* @__PURE__ */ import_react19.default.createElement(
    EmptyState,
    {
      icon: "film",
      title: "还没有分镜表",
      text: "分镜表把口播拆成「场景 / 口播 / 画面 / 素材 / 时长」。可以让模型按文案拆一版，也可以先手动建 3 行。",
      actions: /* @__PURE__ */ import_react19.default.createElement(import_react19.default.Fragment, null, /* @__PURE__ */ import_react19.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--primary", onClick: startFromModel }, /* @__PURE__ */ import_react19.default.createElement(Icon, { name: "spark", size: 14 }), "从模型写一版"), /* @__PURE__ */ import_react19.default.createElement("button", { type: "button", className: "vwb-btn", onClick: startManual }, /* @__PURE__ */ import_react19.default.createElement(Icon, { name: "plus", size: 14 }), "手动新建"))
    }
  )), /* @__PURE__ */ import_react19.default.createElement("aside", { className: "vwb-sb-side" }, /* @__PURE__ */ import_react19.default.createElement(
    ModelPanel,
    {
      slug,
      pushToast,
      seedAction: seed.action,
      seedSeq: seed.seq,
      onApplyProposal: applyProposal
    }
  ))) : /* @__PURE__ */ import_react19.default.createElement(import_react19.default.Fragment, null, /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-sb-summary", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react19.default.createElement("span", null, "共 ", /* @__PURE__ */ import_react19.default.createElement("strong", null, rows.length), " 行"), /* @__PURE__ */ import_react19.default.createElement("span", null, "总时长 ", /* @__PURE__ */ import_react19.default.createElement("strong", null, total), " s"), /* @__PURE__ */ import_react19.default.createElement("span", { "data-missing": missingRows.length > 0 ? "true" : "false" }, "缺素材 ", /* @__PURE__ */ import_react19.default.createElement("strong", null, missingRows.length), " 行"), invalidRows.length > 0 ? /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-sb-summary-warn" }, invalidRows.length, " 行时长不合法（必须 > 0）") : null, /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-sb-summary-right" }, doc?.version ? /* @__PURE__ */ import_react19.default.createElement(import_react19.default.Fragment, null, /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-chip vwb-mono" }, doc.version), " 更新", " ", doc.updatedAtLabel || "—") : null)), /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-sb-layout" }, /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-sb-main" }, dirty ? /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-banner", role: "status" }, /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "✎"), /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-banner-text" }, "有未保存改动：保存会新建一版，旧版保留。")) : null, /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-sb-scroll" }, /* @__PURE__ */ import_react19.default.createElement("table", { className: "vwb-sb-table" }, /* @__PURE__ */ import_react19.default.createElement("caption", { className: "vwb-visually-hidden" }, "分镜表：场景、口播、画面、素材、时长（秒）"), /* @__PURE__ */ import_react19.default.createElement("thead", null, /* @__PURE__ */ import_react19.default.createElement("tr", null, /* @__PURE__ */ import_react19.default.createElement("th", { scope: "col", className: "vwb-sb-col-index" }, "行"), /* @__PURE__ */ import_react19.default.createElement("th", { scope: "col" }, "场景"), /* @__PURE__ */ import_react19.default.createElement("th", { scope: "col" }, "口播"), /* @__PURE__ */ import_react19.default.createElement("th", { scope: "col" }, "画面"), /* @__PURE__ */ import_react19.default.createElement("th", { scope: "col" }, "素材"), /* @__PURE__ */ import_react19.default.createElement("th", { scope: "col", className: "vwb-sb-col-seconds" }, "时长（秒）"), /* @__PURE__ */ import_react19.default.createElement("th", { scope: "col", className: "vwb-sb-col-flag" }, "标记"))), /* @__PURE__ */ import_react19.default.createElement("tbody", null, rows.map((row, index) => {
    const missing = String(row.asset ?? "").trim() === "";
    const invalid = Boolean(errors[row.rid]);
    return /* @__PURE__ */ import_react19.default.createElement(
      "tr",
      {
        key: row.rid,
        className: "vwb-sb-row",
        "data-missing": missing ? "true" : "false",
        "data-invalid": invalid ? "true" : "false",
        ref: (node) => {
          if (node) rowNodes.current.set(row.rid, node);
          else rowNodes.current.delete(row.rid);
        }
      },
      /* @__PURE__ */ import_react19.default.createElement("td", { className: "vwb-sb-col-index" }, /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-sb-rownum" }, index + 1), /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-sb-rowbtns" }, /* @__PURE__ */ import_react19.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--icon",
          "aria-label": `第 ${index + 1} 行上移`,
          title: "上移一行",
          disabled: index === 0,
          onClick: () => moveRow(index, -1)
        },
        "↑"
      ), /* @__PURE__ */ import_react19.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--icon",
          "aria-label": `第 ${index + 1} 行下移`,
          title: "下移一行",
          disabled: index === rows.length - 1,
          onClick: () => moveRow(index, 1)
        },
        "↓"
      ), /* @__PURE__ */ import_react19.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--icon",
          "aria-label": `删除第 ${index + 1} 行`,
          title: "删除这一行",
          onClick: () => removeRow(index)
        },
        /* @__PURE__ */ import_react19.default.createElement(Icon, { name: "close", size: 12 })
      ))),
      /* @__PURE__ */ import_react19.default.createElement("td", null, /* @__PURE__ */ import_react19.default.createElement(
        "input",
        {
          className: "vwb-input vwb-sb-input",
          value: row.scene,
          "data-column": "scene",
          "aria-label": `第 ${index + 1} 行场景`,
          placeholder: "场景名 / key",
          onChange: (event) => updateRow(index, { scene: event.target.value })
        }
      )),
      /* @__PURE__ */ import_react19.default.createElement("td", null, /* @__PURE__ */ import_react19.default.createElement(
        "textarea",
        {
          className: "vwb-textarea vwb-sb-textarea",
          rows: 2,
          value: row.copy,
          "data-column": "copy",
          "aria-label": `第 ${index + 1} 行口播`,
          placeholder: "对应口播（可空）",
          onChange: (event) => updateRow(index, { copy: event.target.value })
        }
      )),
      /* @__PURE__ */ import_react19.default.createElement("td", null, /* @__PURE__ */ import_react19.default.createElement(
        "textarea",
        {
          className: "vwb-textarea vwb-sb-textarea",
          rows: 2,
          value: row.picture,
          "data-column": "picture",
          "aria-label": `第 ${index + 1} 行画面`,
          placeholder: "画面描述 / 机位",
          onChange: (event) => updateRow(index, { picture: event.target.value })
        }
      )),
      /* @__PURE__ */ import_react19.default.createElement("td", null, /* @__PURE__ */ import_react19.default.createElement(
        "input",
        {
          className: "vwb-input vwb-sb-input vwb-input--mono",
          value: row.asset,
          "data-column": "asset",
          "aria-label": `第 ${index + 1} 行素材`,
          placeholder: "素材 id（空 = 缺素材）",
          onChange: (event) => updateRow(index, { asset: event.target.value })
        }
      )),
      /* @__PURE__ */ import_react19.default.createElement("td", { className: "vwb-sb-col-seconds" }, /* @__PURE__ */ import_react19.default.createElement(
        "input",
        {
          className: "vwb-input vwb-sb-seconds",
          inputMode: "decimal",
          value: row.secondsText,
          "data-column": "seconds",
          "aria-label": `第 ${index + 1} 行时长（秒）`,
          "aria-invalid": invalid ? "true" : void 0,
          placeholder: "0.0",
          onChange: (event) => {
            updateRow(index, { secondsText: event.target.value });
            if (errors[row.rid] && Number(event.target.value) > 0) {
              setErrors((current) => {
                const next = { ...current };
                delete next[row.rid];
                return next;
              });
            }
          },
          onBlur: () => validateSeconds(index)
        }
      ), invalid ? /* @__PURE__ */ import_react19.default.createElement("p", { className: "vwb-field-error" }, errors[row.rid]) : null),
      /* @__PURE__ */ import_react19.default.createElement("td", { className: "vwb-sb-col-flag" }, missing ? /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-badge vwb-badge--bad" }, "缺素材") : null)
    );
  })))), /* @__PURE__ */ import_react19.default.createElement("button", { type: "button", className: "vwb-add-line", onClick: addRow }, /* @__PURE__ */ import_react19.default.createElement(Icon, { name: "plus", size: 14 }), "加一行")), /* @__PURE__ */ import_react19.default.createElement("aside", { className: "vwb-sb-side" }, /* @__PURE__ */ import_react19.default.createElement(ModelPanel, { slug, pushToast, onApplyProposal: applyProposal }), /* @__PURE__ */ import_react19.default.createElement("section", { className: "vwb-panel", "aria-labelledby": `${slug}-missing-title` }, /* @__PURE__ */ import_react19.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react19.default.createElement("h3", { className: "vwb-panel-title", id: `${slug}-missing-title` }, "缺素材"), /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-panel-count" }, missingRows.length, " 行")), missingRows.length === 0 ? /* @__PURE__ */ import_react19.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12 } }, "所有行都有素材 id。") : /* @__PURE__ */ import_react19.default.createElement("ul", { className: "vwb-missing-list" }, missingRows.map((row) => {
    const index = rows.findIndex((item) => item.rid === row.rid);
    return /* @__PURE__ */ import_react19.default.createElement("li", { key: row.rid }, /* @__PURE__ */ import_react19.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-problem",
        "data-tone": "error",
        onClick: () => jumpToRow(row.rid, "asset"),
        title: "跳到这一行补素材 id"
      },
      /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-problem-key" }, "#", index + 1),
      /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-problem-body" }, /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-problem-label" }, "缺素材"), /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-problem-message" }, row.scene || "（未命名场景）"))
    ));
  }))))), /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-actionbar" }, /* @__PURE__ */ import_react19.default.createElement("label", { className: "vwb-version-pick" }, /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-version-label" }, "版本"), /* @__PURE__ */ import_react19.default.createElement(
    "select",
    {
      className: "vwb-select",
      value: versionValue,
      "aria-label": "切换查看分镜版本",
      onChange: (event) => {
        const value = event.target.value;
        setViewId(value === currentVersionId || value === "" ? null : value);
      },
      disabled: versions.length === 0
    },
    versions.length === 0 ? /* @__PURE__ */ import_react19.default.createElement("option", { value: "" }, "还没有版本") : null,
    versions.map((item) => /* @__PURE__ */ import_react19.default.createElement("option", { key: item.id, value: item.id }, item.id, item.current ? "（当前）" : "", " · ", item.createdAtLabel || "时间未知", " · ", item.rows, " 行 · ", item.seconds, " s", item.missing > 0 ? ` · 缺 ${item.missing}` : ""))
  )), /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-actionbar-right" }, /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-actionbar-state", role: "status", "aria-live": "polite" }, dirty ? "有未保存改动" : currentVersionId ? `已保存 ${currentVersionId}` : "未保存"), /* @__PURE__ */ import_react19.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: save,
      disabled: !dirty || saving || invalidRows.length > 0,
      title: invalidRows.length > 0 ? "还有时长不合法（必须 > 0）的行，先改完再保存" : dirty ? "保存为新版本（旧版保留）" : "没有改动"
    },
    saving ? "保存中…" : "保存为新版本"
  )))), /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-visually-hidden", "aria-live": "polite" }, announce));
}

// packages/dsh-plugin/client-src/pages/SettingsPage.jsx
var import_react20 = __toESM(require("react"), 1);
var PATH_FIELDS = [
  {
    key: "projectsRoot",
    label: "项目根目录",
    hint: "每期一个子目录，project.json 是唯一事实来源。"
  },
  {
    key: "cacheRoot",
    label: "缓存根目录",
    hint: "TEMP/TMP、pip、npm、Playwright 缓存都重定向到这里（Windows 必须在 E 盘）。"
  },
  {
    key: "pythonPath",
    label: "Python 可执行文件",
    hint: "edge-tts 与时间线脚本用它；可以只写 python（走 PATH）。"
  },
  {
    key: "ffmpegPath",
    label: "ffmpeg 可执行文件",
    hint: "ffprobe 从同一目录找；可以只写 ffmpeg（走 PATH）。"
  },
  {
    key: "nodePath",
    label: "Node 可执行文件",
    hint: "工作台自身与渲染工具用它。"
  },
  {
    key: "chromiumPath",
    label: "Chromium / Playwright 浏览器目录",
    hint: "逐帧截图用。指向 PLAYWRIGHT_BROWSERS_PATH，例如 E:\\DevCaches\\playwright。"
  }
];
var VOICE_FIELDS = [
  {
    key: "voiceZh",
    label: "中文音色",
    options: ["zh-CN-YunjianNeural", "zh-CN-YunxiNeural", "zh-CN-XiaoxiaoNeural"],
    hint: "系列规格：开哥已定 YunjianNeural（+6% / −2Hz）。换声线前先问开哥。"
  },
  {
    key: "voiceEn",
    label: "英文音色",
    options: ["en-US-AndrewNeural", "en-US-GuyNeural", "en-US-AriaNeural"],
    hint: "系列规格：AndrewNeural（+4% / +0Hz）。换声线前先问开哥。"
  }
];
var NUMERIC_FIELDS = [
  { key: "width", label: "宽（px）", min: 320, max: 4096, step: 2 },
  { key: "height", label: "高（px）", min: 320, max: 4096, step: 2 },
  { key: "fps", label: "帧率（fps）", min: 1, max: 120, step: 1 }
];
function formFromSettings(settings = {}) {
  return {
    projectsRoot: settings.projectsRoot ?? "",
    cacheRoot: settings.cacheRoot ?? "",
    pythonPath: settings.pythonPath ?? "",
    ffmpegPath: settings.ffmpegPath ?? "",
    nodePath: settings.nodePath ?? "",
    chromiumPath: settings.chromiumPath ?? "",
    voiceZh: settings.voiceZh ?? "zh-CN-YunjianNeural",
    voiceEn: settings.voiceEn ?? "en-US-AndrewNeural",
    encoder: settings.encoder === "nvenc" ? "nvenc" : "x264",
    width: String(settings.width ?? 1080),
    height: String(settings.height ?? 1920),
    fps: String(settings.fps ?? 30)
  };
}
var EDITABLE_KEYS = [
  "projectsRoot",
  "cacheRoot",
  "pythonPath",
  "ffmpegPath",
  "nodePath",
  "chromiumPath",
  "voiceZh",
  "voiceEn",
  "encoder",
  "width",
  "height",
  "fps"
];
function validate(form) {
  const errors = {};
  for (const field of PATH_FIELDS) {
    if (!String(form[field.key] ?? "").trim()) errors[field.key] = "不能为空。";
  }
  for (const field of NUMERIC_FIELDS) {
    const value = Number(form[field.key]);
    if (!Number.isFinite(value)) errors[field.key] = "要填数字。";
    else if (!Number.isInteger(value)) errors[field.key] = "要填整数。";
    else if (value < field.min || value > field.max)
      errors[field.key] = `范围 ${field.min}–${field.max}。`;
  }
  return errors;
}
function SettingsPage({ pushToast }) {
  const uid = (0, import_react20.useId)();
  const [form, setForm] = (0, import_react20.useState)(null);
  const [baseline, setBaseline] = (0, import_react20.useState)(null);
  const [loading, setLoading] = (0, import_react20.useState)(true);
  const [loadError, setLoadError] = (0, import_react20.useState)("");
  const [showErrors, setShowErrors] = (0, import_react20.useState)(false);
  const [saving, setSaving] = (0, import_react20.useState)(false);
  const [saveError, setSaveError] = (0, import_react20.useState)("");
  const [doctor, setDoctor] = (0, import_react20.useState)({ status: "idle", checks: [], error: "" });
  const load = (0, import_react20.useCallback)(async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await getSettings();
      const next = formFromSettings(data.settings);
      setForm(next);
      setBaseline(next);
    } catch (cause) {
      setLoadError(cause instanceof Error ? cause.message : String(cause));
    } finally {
      setLoading(false);
    }
  }, []);
  (0, import_react20.useEffect)(() => {
    load();
  }, [load]);
  const setField = (key, value) => {
    setForm((current) => current ? { ...current, [key]: value } : current);
    setSaveError("");
  };
  const errors = form ? validate(form) : {};
  const invalid = Object.keys(errors).length > 0;
  const dirty = Boolean(form) && Boolean(baseline) && EDITABLE_KEYS.some((key) => String(form[key] ?? "") !== String(baseline[key] ?? ""));
  const save = async () => {
    if (!form || saving) return;
    const nextErrors = validate(form);
    if (Object.keys(nextErrors).length > 0) {
      setShowErrors(true);
      pushToast?.("有字段不合法，先把红字改掉再保存。", "warn");
      const firstKey = Object.keys(nextErrors)[0];
      window.setTimeout(() => document.getElementById(`${uid}-${firstKey}`)?.focus(), 0);
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      const patch = {
        projectsRoot: form.projectsRoot.trim(),
        cacheRoot: form.cacheRoot.trim(),
        pythonPath: form.pythonPath.trim(),
        ffmpegPath: form.ffmpegPath.trim(),
        nodePath: form.nodePath.trim(),
        chromiumPath: form.chromiumPath.trim(),
        voiceZh: form.voiceZh,
        voiceEn: form.voiceEn,
        encoder: form.encoder,
        width: Number(form.width),
        height: Number(form.height),
        fps: Number(form.fps)
      };
      const result = await saveSettings(patch);
      const saved = formFromSettings(result.settings);
      setForm(saved);
      setBaseline(saved);
      setShowErrors(false);
      pushToast?.("设置已保存。路径变更会在下一次读取项目时生效。", "ok");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setSaveError(message);
      pushToast?.(`保存失败：${message}`, "bad");
    } finally {
      setSaving(false);
    }
  };
  const reset = () => {
    if (!baseline) return;
    setForm({ ...baseline });
    setShowErrors(false);
    setSaveError("");
  };
  const runDoctor2 = async () => {
    if (doctor.status === "loading") return;
    setDoctor({ status: "loading", checks: [], error: "" });
    try {
      const data = await runDoctor();
      const checks = Array.isArray(data.checks) ? data.checks : [];
      setDoctor({ status: "done", checks, error: "" });
      const failed = checks.filter((check) => !check.ok).length;
      pushToast?.(
        failed === 0 ? `环境自检 ${checks.length} 项全部通过。` : `环境自检：${failed} 项需要处理。`,
        failed === 0 ? "ok" : "warn"
      );
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setDoctor({ status: "error", checks: [], error: message });
      pushToast?.(`自检没跑起来：${message}`, "bad");
    }
  };
  if (loading) {
    return /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react20.default.createElement("div", null, /* @__PURE__ */ import_react20.default.createElement("h2", { className: "vwb-page-title" }, "设置"), /* @__PURE__ */ import_react20.default.createElement("p", { className: "vwb-page-sub" }, "正在读取工作台设置…"))), /* @__PURE__ */ import_react20.default.createElement(SettingsSkeleton, null));
  }
  if (loadError || !form) {
    return /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react20.default.createElement("div", null, /* @__PURE__ */ import_react20.default.createElement("h2", { className: "vwb-page-title" }, "设置"), /* @__PURE__ */ import_react20.default.createElement("p", { className: "vwb-page-sub" }, "路径、声线、编码与自检"))), /* @__PURE__ */ import_react20.default.createElement(
      ErrorPanel,
      {
        title: "设置没加载出来",
        message: loadError || "没有拿到设置数据。",
        onRetry: load,
        retryLabel: "重新加载"
      }
    ));
  }
  const doctorPassed = doctor.checks.filter((check) => check.ok).length;
  const doctorFailed = doctor.checks.length - doctorPassed;
  return /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react20.default.createElement("div", null, /* @__PURE__ */ import_react20.default.createElement("h2", { className: "vwb-page-title" }, "设置"), /* @__PURE__ */ import_react20.default.createElement("p", { className: "vwb-page-sub" }, "路径、声线、编码与运行环境自检。改动只在点「保存设置」后生效。")), /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react20.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn",
      onClick: reset,
      disabled: !dirty || saving,
      title: dirty ? "还原到上次保存的值" : "没有未保存的改动"
    },
    "还原"
  ), /* @__PURE__ */ import_react20.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: save,
      disabled: !dirty || saving,
      title: dirty ? "保存设置" : "没有改动"
    },
    saving ? "保存中…" : "保存设置"
  ))), /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-settings" }, saveError ? /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react20.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react20.default.createElement("span", null, saveError)) : null, /* @__PURE__ */ import_react20.default.createElement("section", { className: "vwb-section", "aria-labelledby": `${uid}-paths` }, /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-section-head" }, /* @__PURE__ */ import_react20.default.createElement("h3", { className: "vwb-section-title", id: `${uid}-paths` }, "路径"), /* @__PURE__ */ import_react20.default.createElement("p", { className: "vwb-section-desc" }, "本机工具链入口。缺什么就用下面的「运行环境自检」查出来，再回来改这里。")), /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-field-grid" }, PATH_FIELDS.map((field) => /* @__PURE__ */ import_react20.default.createElement(
    Field,
    {
      key: field.key,
      id: `${uid}-${field.key}`,
      label: field.label,
      wide: field.key === "projectsRoot" || field.key === "cacheRoot",
      hint: field.hint,
      error: showErrors ? errors[field.key] : ""
    },
    /* @__PURE__ */ import_react20.default.createElement(
      "input",
      {
        id: `${uid}-${field.key}`,
        className: "vwb-input vwb-input--mono",
        value: form[field.key],
        onChange: (event) => setField(field.key, event.target.value),
        spellCheck: false,
        autoComplete: "off",
        "aria-invalid": showErrors && Boolean(errors[field.key])
      }
    )
  )))), /* @__PURE__ */ import_react20.default.createElement("section", { className: "vwb-section", "aria-labelledby": `${uid}-voice` }, /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-section-head" }, /* @__PURE__ */ import_react20.default.createElement("h3", { className: "vwb-section-title", id: `${uid}-voice` }, "音色"), /* @__PURE__ */ import_react20.default.createElement("p", { className: "vwb-section-desc" }, "声线是系列规格，只影响之后新生成的配音；已出的成片不会重配。")), /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-field-grid" }, VOICE_FIELDS.map((field) => {
    const options = field.options.includes(form[field.key]) ? field.options : [form[field.key], ...field.options];
    return /* @__PURE__ */ import_react20.default.createElement(
      Field,
      {
        key: field.key,
        id: `${uid}-${field.key}`,
        label: field.label,
        hint: field.hint
      },
      /* @__PURE__ */ import_react20.default.createElement(
        "select",
        {
          id: `${uid}-${field.key}`,
          className: "vwb-select",
          value: form[field.key],
          onChange: (event) => setField(field.key, event.target.value)
        },
        options.map((option) => /* @__PURE__ */ import_react20.default.createElement("option", { key: option, value: option }, option))
      )
    );
  }))), /* @__PURE__ */ import_react20.default.createElement("section", { className: "vwb-section", "aria-labelledby": `${uid}-output` }, /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-section-head" }, /* @__PURE__ */ import_react20.default.createElement("h3", { className: "vwb-section-title", id: `${uid}-output` }, "输出"), /* @__PURE__ */ import_react20.default.createElement("p", { className: "vwb-section-desc" }, "母版规格默认 1080×1920 / 30 fps / x264 crf18。NVENC 只用于草稿和预览，换母版编码要先问开哥。")), /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-field-grid" }, /* @__PURE__ */ import_react20.default.createElement(
    Field,
    {
      id: `${uid}-encoder`,
      label: "编码器",
      wide: true,
      hint: form.encoder === "nvenc" ? "已选 NVENC（草稿/预览用）。母版仍应为 x264 crf18。" : "x264 crf18 是母版默认；NVENC 更快但只建议草稿/预览。"
    },
    /* @__PURE__ */ import_react20.default.createElement(
      "select",
      {
        id: `${uid}-encoder`,
        className: "vwb-select",
        value: form.encoder,
        onChange: (event) => setField("encoder", event.target.value)
      },
      /* @__PURE__ */ import_react20.default.createElement("option", { value: "x264" }, "x264（母版默认，libx264 crf18）"),
      /* @__PURE__ */ import_react20.default.createElement("option", { value: "nvenc" }, "NVENC（草稿 / 预览）")
    )
  ), NUMERIC_FIELDS.map((field) => /* @__PURE__ */ import_react20.default.createElement(
    Field,
    {
      key: field.key,
      id: `${uid}-${field.key}`,
      label: field.label,
      hint: `${field.min}–${field.max}`,
      error: showErrors ? errors[field.key] : ""
    },
    /* @__PURE__ */ import_react20.default.createElement(
      "input",
      {
        id: `${uid}-${field.key}`,
        className: "vwb-input vwb-input--mono",
        type: "number",
        inputMode: "numeric",
        min: field.min,
        max: field.max,
        step: field.step,
        value: form[field.key],
        onChange: (event) => setField(field.key, event.target.value),
        "aria-invalid": showErrors && Boolean(errors[field.key])
      }
    )
  )))), /* @__PURE__ */ import_react20.default.createElement("section", { className: "vwb-section", "aria-labelledby": `${uid}-doctor` }, /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-section-head" }, /* @__PURE__ */ import_react20.default.createElement("h3", { className: "vwb-section-title", id: `${uid}-doctor` }, "运行环境自检"), /* @__PURE__ */ import_react20.default.createElement("p", { className: "vwb-section-desc" }, "和 vwb doctor 同一套判定：node / python / edge-tts / ffmpeg / Chromium / TEMPLATE / 缓存重定向。✗ 的行下面会给一条能直接照做的修复建议。")), /* @__PURE__ */ import_react20.default.createElement("div", { className: "vwb-form-actions" }, /* @__PURE__ */ import_react20.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn",
      onClick: runDoctor2,
      disabled: doctor.status === "loading"
    },
    /* @__PURE__ */ import_react20.default.createElement(
      Icon,
      {
        name: "shield",
        size: 14,
        className: doctor.status === "loading" ? "vwb-spin" : ""
      }
    ),
    doctor.status === "loading" ? "自检中…" : "运行环境自检"
  ), doctor.status === "done" ? /* @__PURE__ */ import_react20.default.createElement("span", { className: "vwb-dirty-hint", role: "status" }, "共 ", doctor.checks.length, " 项 ·", " ", /* @__PURE__ */ import_react20.default.createElement("span", { style: { color: "var(--vwb-ok)" } }, doctorPassed, " 通过"), doctorFailed > 0 ? /* @__PURE__ */ import_react20.default.createElement(import_react20.default.Fragment, null, " · ", /* @__PURE__ */ import_react20.default.createElement("span", { style: { color: "var(--vwb-bad)" } }, doctorFailed, " 需处理")) : null) : null), doctor.status === "error" ? /* @__PURE__ */ import_react20.default.createElement(
    ErrorPanel,
    {
      title: "自检没跑起来",
      message: doctor.error,
      onRetry: runDoctor2,
      retryLabel: "再跑一次"
    }
  ) : null, doctor.status === "done" && doctor.checks.length > 0 ? /* @__PURE__ */ import_react20.default.createElement("ul", { className: "vwb-doctor-list", "aria-label": "环境自检结果" }, doctor.checks.map((check, index) => /* @__PURE__ */ import_react20.default.createElement("li", { className: "vwb-check", "data-ok": check.ok ? "true" : "false", key: `${check.name}-${index}` }, /* @__PURE__ */ import_react20.default.createElement("span", { className: "vwb-check-icon", "aria-hidden": "true" }, check.ok ? "✓" : "✗"), /* @__PURE__ */ import_react20.default.createElement("span", { className: "vwb-check-name" }, check.name, /* @__PURE__ */ import_react20.default.createElement("span", { className: "vwb-visually-hidden" }, check.ok ? "：通过" : "：未通过")), /* @__PURE__ */ import_react20.default.createElement("span", { className: "vwb-check-detail" }, check.detail), !check.ok && check.fix ? /* @__PURE__ */ import_react20.default.createElement("span", { className: "vwb-check-fix" }, check.fix) : null))) : null, doctor.status === "idle" ? /* @__PURE__ */ import_react20.default.createElement("p", { className: "vwb-muted", style: { fontSize: 11.5 } }, "还没跑过自检。第一次装好或换电脑后先跑一次。") : null)));
}

// packages/dsh-plugin/client-src/App.jsx
var MOCK = isMockMode();
var DEFAULT_ROUTE = { name: "projects" };
var TABS = /* @__PURE__ */ new Set(["board", "copy", "storyboard"]);
function readRoute() {
  const raw = String(typeof window !== "undefined" ? window.location.hash : "").replace(/^#/, "");
  const segments = raw.split("/").filter(Boolean);
  if (segments.length === 0) return { ...DEFAULT_ROUTE };
  if (segments.length === 1 && segments[0] === "projects") return { ...DEFAULT_ROUTE };
  if (segments.length === 1 && segments[0] === "settings") return { name: "settings" };
  if (segments[0] === "p" && segments[1]) {
    const slug = decodeURIComponent(segments[1]);
    const tab = segments[2] ?? "board";
    if (TABS.has(tab) && segments.length <= 3) {
      return { name: "project", slug, tab };
    }
  }
  return null;
}
function hashOf(route) {
  if (!route || route.name === "projects") return "#/projects";
  if (route.name === "settings") return "#/settings";
  const base = `#/p/${encodeURIComponent(route.slug)}`;
  return route.tab && route.tab !== "board" ? `${base}/${route.tab}` : base;
}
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
    nextStage: project.nextStage
  };
}
function suggestEpisode(projects) {
  let max = 0;
  for (const project of projects ?? []) {
    const match = /^EP\.(\d{1,3})$/.exec(String(project.episode ?? ""));
    if (match) max = Math.max(max, Number(match[1]));
  }
  return `EP.${String(max + 1).padStart(2, "0")}`;
}
function App() {
  const [route, setRoute] = (0, import_react21.useState)(() => readRoute() ?? { ...DEFAULT_ROUTE });
  const [wizardOpen, setWizardOpen] = (0, import_react21.useState)(false);
  const [boot, setBoot] = (0, import_react21.useState)({ status: "loading", data: null, error: "" });
  const [projects, setProjects] = (0, import_react21.useState)([]);
  const [toasts, setToasts] = (0, import_react21.useState)([]);
  const [boundaryRetry, setBoundaryRetry] = (0, import_react21.useState)(0);
  const toastSeq = (0, import_react21.useRef)(0);
  const toastTimers = (0, import_react21.useRef)(/* @__PURE__ */ new Map());
  const dismissToast = (0, import_react21.useCallback)((id) => {
    const timer = toastTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts((list) => list.filter((toast) => toast.id !== id));
  }, []);
  const pushToast = (0, import_react21.useCallback)(
    (text, tone = "ok") => {
      if (!text) return;
      const id = ++toastSeq.current;
      setToasts((list) => [...list.slice(-3), { id, text, tone }]);
      const timer = window.setTimeout(() => dismissToast(id), 4600);
      toastTimers.current.set(id, timer);
    },
    [dismissToast]
  );
  (0, import_react21.useEffect)(
    () => () => {
      for (const timer of toastTimers.current.values()) window.clearTimeout(timer);
      toastTimers.current.clear();
    },
    []
  );
  (0, import_react21.useEffect)(() => {
    const sync = () => {
      const next = readRoute();
      if (!next) {
        window.history.replaceState(null, "", "#/projects");
        setRoute({ ...DEFAULT_ROUTE });
      } else {
        setRoute(next);
      }
      setWizardOpen(false);
    };
    window.addEventListener("hashchange", sync);
    if (!readRoute()) window.history.replaceState(null, "", "#/projects");
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const navigate = (0, import_react21.useCallback)((next) => {
    if (!next) return;
    const hash = hashOf(next);
    if (window.location.hash === hash) {
      setRoute(next.name === "project" ? { ...next } : next);
      setWizardOpen(false);
      return;
    }
    window.location.hash = hash;
  }, []);
  const loadBootstrap = (0, import_react21.useCallback)(async () => {
    setBoot((current) => ({ ...current, status: "loading", error: "" }));
    try {
      const data = await getBootstrap();
      setProjects(Array.isArray(data.projects) ? data.projects : []);
      setBoot({ status: "ready", data, error: "" });
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : String(cause);
      setBoot({ status: "error", data: null, error: message });
    }
  }, []);
  (0, import_react21.useEffect)(() => {
    loadBootstrap();
  }, [loadBootstrap]);
  const handleCreated = (0, import_react21.useCallback)(
    async (result) => {
      const project = result?.project;
      setWizardOpen(false);
      if (project?.slug) navigate({ name: "project", slug: project.slug, tab: "board" });
      try {
        const data = await listProjects();
        setProjects(Array.isArray(data.projects) ? data.projects : []);
      } catch {
      }
      pushToast(
        `${project?.episode ? `${project.episode} ` : ""}「${project?.title ?? "新一期"}」已创建，选题三件套已置为「待开哥确认」。`,
        "ok"
      );
    },
    [navigate, pushToast]
  );
  const handleProjectUpdated = (0, import_react21.useCallback)((project) => {
    if (!project?.slug) return;
    setProjects((list) => {
      const brief = briefFrom(project);
      const index = list.findIndex((item) => item.slug === project.slug);
      if (index < 0) return [brief, ...list];
      const next = [...list];
      next[index] = { ...next[index], ...brief };
      return next;
    });
  }, []);
  const handleBoundaryRetry = (0, import_react21.useCallback)(() => {
    setBoundaryRetry((value) => value + 1);
    if (boot.status === "error") loadBootstrap();
  }, [boot.status, loadBootstrap]);
  const openProject = (0, import_react21.useCallback)(
    (project) => {
      const slug = typeof project === "string" ? project : project?.slug;
      if (!slug) return;
      navigate({ name: "project", slug, tab: "board" });
    },
    [navigate]
  );
  const selectedSlug = route.name === "project" ? route.slug : "";
  const selectedProject = projects.find((project) => project.slug === selectedSlug) ?? null;
  const navKey = route.name === "settings" ? "settings" : route.name === "project" ? "board" : "list";
  const pageLabel = route.name === "projects" ? wizardOpen ? "新建一期" : "项目列表" : route.name === "settings" ? "设置" : route.tab === "copy" ? "文案编辑器" : route.tab === "storyboard" ? "分镜表" : "阶段看板";
  const pageKey = `${route.name}:${route.name === "project" ? `${route.slug}:${route.tab}` : ""}:${wizardOpen ? "new" : ""}:${boundaryRetry}`;
  let content;
  if (route.name === "projects") {
    content = wizardOpen ? /* @__PURE__ */ import_react21.default.createElement(
      WizardPage,
      {
        defaults: {
          projectsRoot: boot.data?.defaults?.projectsRoot ?? "",
          episode: projects.length > 0 ? suggestEpisode(projects) : boot.data?.defaults?.episode ?? suggestEpisode(projects)
        },
        projects,
        onCancel: () => setWizardOpen(false),
        onCreated: handleCreated
      }
    ) : /* @__PURE__ */ import_react21.default.createElement(
      ProjectListPage,
      {
        projects,
        loading: boot.status === "loading",
        error: boot.status === "error" ? boot.error : "",
        selectedSlug,
        onRetry: loadBootstrap,
        onOpenProject: openProject,
        onNewProject: () => setWizardOpen(true)
      }
    );
  } else if (route.name === "settings") {
    content = /* @__PURE__ */ import_react21.default.createElement(SettingsPage, { pushToast });
  } else {
    content = /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement(
      ProjectTabs,
      {
        slug: route.slug,
        tab: route.tab,
        project: selectedProject,
        onNavigate: navigate
      }
    ), /* @__PURE__ */ import_react21.default.createElement(ErrorBoundary, { key: pageKey, label: pageLabel, onRetry: handleBoundaryRetry }, route.tab === "copy" ? /* @__PURE__ */ import_react21.default.createElement(CopyEditorPage, { key: route.slug, slug: route.slug, pushToast }) : route.tab === "storyboard" ? /* @__PURE__ */ import_react21.default.createElement(StoryboardPage, { key: route.slug, slug: route.slug, pushToast }) : /* @__PURE__ */ import_react21.default.createElement(
      BoardPage,
      {
        key: route.slug,
        slug: route.slug,
        onBack: () => navigate({ name: "projects" }),
        onProjectUpdated: handleProjectUpdated,
        pushToast
      }
    )));
  }
  return /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-app", "data-view": pageLabel }, /* @__PURE__ */ import_react21.default.createElement("header", { className: "vwb-topbar" }, /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-brand" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-brand-mark", "aria-hidden": "true" }, /* @__PURE__ */ import_react21.default.createElement(Icon, { name: "logo", size: 22 })), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-brand-text" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-brand-title" }, "BREAKING 科普 · 出片工作台"), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-brand-sub" }, "14 个阶段 · 4 个开哥确认点 · 版本永不覆盖"))), /* @__PURE__ */ import_react21.default.createElement("nav", { className: "vwb-nav", role: "tablist", "aria-label": "工作台视图" }, /* @__PURE__ */ import_react21.default.createElement(
    "button",
    {
      type: "button",
      role: "tab",
      className: "vwb-nav-btn",
      "aria-selected": navKey === "list",
      "aria-controls": "vwb-main",
      onClick: () => navigate({ name: "projects" })
    },
    /* @__PURE__ */ import_react21.default.createElement(Icon, { name: "film", size: 13 }),
    "项目列表"
  ), /* @__PURE__ */ import_react21.default.createElement(
    "button",
    {
      type: "button",
      role: "tab",
      className: "vwb-nav-btn",
      "aria-selected": navKey === "board",
      "aria-controls": "vwb-main",
      onClick: () => navigate(selectedSlug ? { name: "project", slug: selectedSlug, tab: "board" } : { name: "projects" }),
      title: selectedSlug ? `打开 ${selectedSlug} 的看板` : "先在项目列表里选一期"
    },
    /* @__PURE__ */ import_react21.default.createElement(Icon, { name: "spark", size: 13 }),
    "看板",
    selectedProject ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-nav-chip" }, selectedProject.episode || "看板") : null
  ), /* @__PURE__ */ import_react21.default.createElement(
    "button",
    {
      type: "button",
      role: "tab",
      className: "vwb-nav-btn",
      "aria-selected": navKey === "settings",
      "aria-controls": "vwb-main",
      onClick: () => navigate({ name: "settings" })
    },
    /* @__PURE__ */ import_react21.default.createElement(Icon, { name: "settings", size: 13 }),
    "设置"
  )), /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-topbar-actions" }, MOCK ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-mock-chip", title: "独立预览页使用 dev/mock.js 的手写数据，不连 Host" }, "演示数据") : null, /* @__PURE__ */ import_react21.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: () => {
        navigate({ name: "projects" });
        setWizardOpen(true);
      },
      disabled: wizardOpen
    },
    /* @__PURE__ */ import_react21.default.createElement(Icon, { name: "plus", size: 14 }),
    "新建一期"
  ))), /* @__PURE__ */ import_react21.default.createElement("main", { className: "vwb-main", id: "vwb-main", "aria-label": pageLabel }, /* @__PURE__ */ import_react21.default.createElement(ErrorBoundary, { key: pageKey, label: pageLabel, onRetry: handleBoundaryRetry }, content)), /* @__PURE__ */ import_react21.default.createElement(ToastViewport, { toasts, onDismiss: dismissToast }));
}

// packages/dsh-plugin/client-src/SlotBoundary.jsx
var import_react22 = __toESM(require("react"), 1);
var SlotBoundary = class extends import_react22.default.Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error(`[video-workbench] slot「${this.props.name ?? "?"}」崩溃`, error, info);
  }
  render() {
    if (!this.state.error) return this.props.children;
    return /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-crash", role: "alert" }, /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-crash-title" }, "出片工作台出错了"), /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-crash-body" }, this.props.name ? `位置：${this.props.name}。` : "", "界面已降级显示，不会影响其他功能。可以重试，或去 DSH 日志里看具体报错。"), /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-crash-detail" }, String(this.state.error?.message ?? this.state.error)), /* @__PURE__ */ import_react22.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn",
        onClick: () => {
          this.setState({ error: null });
          this.props.onRetry?.();
        }
      },
      "重试"
    ));
  }
};

// packages/dsh-plugin/client-src/MediaPreviewTab.jsx
var import_react23 = __toESM(require("react"), 1);

// packages/dsh-plugin/client-src/mediaStore.js
var state = { payload: null, listeners: /* @__PURE__ */ new Set() };
function setMedia(payload) {
  state.payload = payload && typeof payload === "object" ? payload : null;
  for (const listener of [...state.listeners]) {
    try {
      listener(state.payload);
    } catch (error) {
      console.error("[video-workbench] media listener failed", error);
    }
  }
}
function getMedia() {
  return state.payload;
}
function subscribeMedia(listener) {
  state.listeners.add(listener);
  return () => state.listeners.delete(listener);
}

// packages/dsh-plugin/client-src/MediaPreviewTab.jsx
function mediaUrl(payload) {
  if (!payload?.project || !payload?.rel) return null;
  return `/video-workbench/media?project=${encodeURIComponent(payload.project)}&rel=${encodeURIComponent(payload.rel)}`;
}
function kindOf(payload) {
  if (payload?.kind) return payload.kind;
  const rel = String(payload?.rel ?? "").toLowerCase();
  if (/\.(mp4|mov|webm|mkv)$/.test(rel)) return "video";
  if (/\.(wav|mp3|m4a|aac)$/.test(rel)) return "audio";
  if (/\.(png|jpe?g|webp|gif|svg)$/.test(rel)) return "image";
  return "video";
}
function MediaPreviewBody() {
  const [payload, setPayload] = import_react23.default.useState(getMedia());
  import_react23.default.useEffect(() => subscribeMedia(setPayload), []);
  if (!payload) {
    return /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-media-empty" }, /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-media-empty-title" }, "还没有要预览的媒体"), /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-media-empty-body" }, "在配音、时间线或素材页点「预览」，这个页签会显示对应的音频 / 视频 / 图片。"));
  }
  const url = mediaUrl(payload);
  const kind = kindOf(payload);
  const title = payload.title ?? payload.rel ?? "媒体预览";
  return /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-media-preview" }, /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-media-preview-head" }, /* @__PURE__ */ import_react23.default.createElement("span", { className: "vwb-media-preview-title", title }, title), /* @__PURE__ */ import_react23.default.createElement("span", { className: "vwb-chip" }, kind)), /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-media-preview-body" }, kind === "video" ? /* @__PURE__ */ import_react23.default.createElement("video", { className: "vwb-media-video", src: url, controls: true, preload: "metadata" }) : kind === "audio" ? /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-media-audio" }, /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-media-audio-name" }, title), /* @__PURE__ */ import_react23.default.createElement("audio", { src: url, controls: true, preload: "metadata" })) : /* @__PURE__ */ import_react23.default.createElement("img", { className: "vwb-media-image", src: url, alt: title })), /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-media-preview-foot" }, /* @__PURE__ */ import_react23.default.createElement("code", { className: "vwb-mono" }, payload.rel)));
}
function MediaPreviewTab() {
  return /* @__PURE__ */ import_react23.default.createElement(SlotBoundary, { name: "媒体预览" }, /* @__PURE__ */ import_react23.default.createElement(MediaPreviewBody, null));
}

// packages/dsh-plugin/client-src/index.jsx
var inject = ["slots", "layout", "sidebarRight", "sidebarRightTabs"];
var PANEL_ID = "pose-video";
var PANEL_LABEL = "出片工作台";
var MEDIA_TAB_ID = "@local/dsh-video-workbench/media";
var WORKBENCH_HASH = /^#\/(projects|settings|p\/)/;
function WorkbenchIcon(props) {
  const active = Boolean(props?.active);
  return /* @__PURE__ */ import_react24.default.createElement(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "20",
      height: "20",
      "aria-hidden": "true",
      style: { display: "block", opacity: active ? 1 : 0.85 }
    },
    /* @__PURE__ */ import_react24.default.createElement(
      "rect",
      {
        x: "2.5",
        y: "4.5",
        width: "19",
        height: "15",
        rx: "3",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1.6"
      }
    ),
    /* @__PURE__ */ import_react24.default.createElement("path", { d: "M10 9.2l5 2.8-5 2.8z", fill: "currentColor" }),
    /* @__PURE__ */ import_react24.default.createElement("circle", { cx: "6.2", cy: "7.6", r: "0.9", fill: "currentColor" }),
    /* @__PURE__ */ import_react24.default.createElement("circle", { cx: "6.2", cy: "16.4", r: "0.9", fill: "currentColor" })
  );
}
function apply(ctx) {
  ctx.effect(() => {
    const element = document.createElement("style");
    element.dataset.vwb = "video-workbench";
    element.textContent = styles_default;
    document.head.appendChild(element);
    return () => element.remove();
  });
  ctx.effect(() => {
    try {
      return ctx.sidebarRightTabs.register({
        id: MEDIA_TAB_ID,
        kind: "vwb-media",
        title: () => "媒体预览"
      });
    } catch (error) {
      console.error("[video-workbench] 注册右栏媒体预览类型失败", error);
      return () => {
      };
    }
  }, "video-workbench: media tab type");
  ctx.slots.inject(
    "sidebar.right.pane.tab",
    () => ctx.slots.register({ name: "sidebar.right.pane.tab", key: MEDIA_TAB_ID }, MediaPreviewTab)
  );
  const openMedia = (payload) => {
    setMedia(payload);
    try {
      ctx.sidebarRight.openTab("vwb-media");
    } catch (error) {
      console.error("[video-workbench] 打开右栏预览失败", error);
    }
  };
  const syncPanelWithHash = () => {
    const hash = window.location.hash || "";
    if (!WORKBENCH_HASH.test(hash)) return;
    try {
      const layout = ctx.layout;
      if (!layout || typeof layout.selectPanel !== "function") {
        console.error("[video-workbench] ctx.layout.selectPanel 不可用，hash 深链无法自动开面板", { hash });
        return;
      }
      if (layout.panelInfo?.get?.()?.activePanelId !== PANEL_ID) {
        layout.selectPanel(PANEL_ID);
      }
    } catch (error) {
      console.error("[video-workbench] selectPanel 失败", error);
    }
  };
  function WorkbenchEntry(props) {
    import_react24.default.useEffect(() => {
      syncPanelWithHash();
      const onHashChange = () => syncPanelWithHash();
      window.addEventListener("hashchange", onHashChange);
      return () => window.removeEventListener("hashchange", onHashChange);
    }, []);
    return /* @__PURE__ */ import_react24.default.createElement(SlotBoundary, { name: `侧栏入口 ${PANEL_LABEL}` }, /* @__PURE__ */ import_react24.default.createElement(WorkbenchIcon, { ...props }));
  }
  ctx.slots.inject(
    "sidebar.panellist",
    () => ctx.slots.register(
      { name: "sidebar.panellist", id: PANEL_ID, order: 40, label: PANEL_LABEL },
      WorkbenchEntry
    )
  );
  ctx.slots.inject(
    "main",
    () => ctx.slots.register(
      { name: "main", key: PANEL_ID },
      () => /* @__PURE__ */ import_react24.default.createElement(SlotBoundary, { name: PANEL_LABEL }, /* @__PURE__ */ import_react24.default.createElement(App, { openMedia }))
    )
  );
}

    return module.exports;
  },
});
