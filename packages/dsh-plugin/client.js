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

// client-src/index.jsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react47 = __toESM(require("react"), 1);

// client-src/styles.css
var styles_default = "/*\n * 出片工作台 · 样式\n *\n * 规矩（见 docs/UI-CONTRACT.md §3）：\n *  1. 组件只用 --vwb-* 语义变量；--vwb-* 集中在 :root 映射到 DSH 的 --dsw-alias-* token。\n *  2. 不写死颜色、不判断深浅色：宿主切主题时 token 自动变，这里的派生色用 color-mix 算。\n *  3. 类名一律 vwb- 前缀，避免和外宿主样式互相影响。\n */\n\n:root {\n  --vwb-bg: var(--dsw-alias-bg-base, #fff);\n  --vwb-surface: var(--dsw-alias-bg-layer-1, #fff);\n  --vwb-text: var(--dsw-alias-label-primary, #111);\n  --vwb-text-dim: color-mix(in srgb, var(--dsw-alias-label-secondary, #666) 82%, var(--vwb-text)); /* R7：向正文色靠 18%，浅色画布上也 ≥4.5:1 */\n  --vwb-border: var(--dsw-alias-border-l2, #e5e5e5);\n  --vwb-brand: var(--dsw-alias-brand-primary, #247bbf);\n  --vwb-ok: var(--dsw-alias-state-success-primary, #12a150);\n  --vwb-warn: var(--dsw-alias-state-warning-primary, #d98e00);\n  --vwb-bad: var(--dsw-alias-state-error-primary, #d93a3a);\n\n  /* 派生变量：全部由上面 9 个语义色 + 透明混合得到，不引入新的写死颜色。 */\n  --vwb-ok-text: color-mix(in srgb, var(--vwb-ok) 78%, var(--vwb-text));\n  --vwb-warn-text: color-mix(in srgb, var(--vwb-warn) 68%, var(--vwb-text));\n  --vwb-bad-text: color-mix(in srgb, var(--vwb-bad) 80%, var(--vwb-text));\n  --vwb-hairline: color-mix(in srgb, var(--vwb-text) 12%, transparent);\n  --vwb-hairline-strong: color-mix(in srgb, var(--vwb-text) 20%, transparent);\n  --vwb-surface-2: color-mix(in srgb, var(--vwb-text) 4%, var(--vwb-surface));\n  --vwb-surface-3: color-mix(in srgb, var(--vwb-text) 8%, var(--vwb-surface));\n  --vwb-brand-soft: color-mix(in srgb, var(--vwb-brand) 14%, transparent);\n  --vwb-ok-soft: color-mix(in srgb, var(--vwb-ok) 14%, transparent);\n  --vwb-warn-soft: color-mix(in srgb, var(--vwb-warn) 16%, transparent);\n  --vwb-bad-soft: color-mix(in srgb, var(--vwb-bad) 14%, transparent);\n  --vwb-on-brand: var(--dsw-alias-label-primary-inverted, #fff);\n  --vwb-scrim: var(--dsw-alias-bg-mask-3, rgba(0, 0, 0, 0.48));\n  --vwb-shadow:\n    0 1px 2px color-mix(in srgb, var(--vwb-text) 8%, transparent),\n    0 10px 28px -16px color-mix(in srgb, var(--vwb-text) 28%, transparent);\n  --vwb-shadow-modal:\n    0 2px 6px color-mix(in srgb, var(--vwb-text) 10%, transparent),\n    0 24px 64px -20px color-mix(in srgb, var(--vwb-text) 40%, transparent);\n\n  /* V4 主题基座（docs/UI-V4-DESIGN.md）：字阶 / 间距 / 圆角 / 阴影 只从这里取。 */\n  --vwb-fs-12: 12px; /* 辅助、标签、角标 */\n  --vwb-fs-13: 13px; /* 正文小、按钮 */\n  --vwb-fs-14: 14px; /* 正文 */\n  --vwb-fs-16: 16px; /* 卡片标题 */\n  --vwb-fs-20: 20px; /* 阶段标题 */\n  --vwb-fs-24: 24px; /* 页面标题 */\n  --vwb-space-1: 4px;\n  --vwb-space-2: 8px;\n  --vwb-space-3: 12px;\n  --vwb-space-4: 16px;\n  --vwb-space-6: 24px;\n  --vwb-space-8: 32px;\n  --vwb-radius: 14px; /* 大面板 */\n  --vwb-radius-sm: 10px; /* 卡片 / 输入 */\n  --vwb-radius-xs: 6px; /* 标签 / 小按钮 */\n  /* 三层表面：画布 → 内容卡 → 选中 */\n  --vwb-layer-canvas: var(--vwb-surface-2);\n  --vwb-layer-card: var(--vwb-surface);\n  --vwb-layer-selected: var(--vwb-brand-soft);\n  --vwb-shadow-card: 0 1px 2px color-mix(in srgb, var(--vwb-text) 6%, transparent);\n  --vwb-mono: ui-monospace, 'Cascadia Code', 'SF Mono', Consolas, 'Liberation Mono', monospace;\n  --vwb-ease: cubic-bezier(0.2, 0.7, 0.3, 1);\n}\n\n/* ── 基础 ─────────────────────────────────────────────────────────────── */\n\n.vwb-app {\n  box-sizing: border-box;\n  display: flex;\n  flex-direction: column;\n  gap: var(--vwb-space-4);\n  min-height: 100%;\n  padding: var(--vwb-space-6) var(--vwb-space-6) 48px;\n  background: var(--vwb-bg);\n  color: var(--vwb-text);\n  font-family: inherit;\n  font-size: var(--vwb-fs-14);\n  line-height: 1.55;\n  container-type: inline-size;\n  -webkit-font-smoothing: antialiased;\n}\n\n.vwb-app *,\n.vwb-app *::before,\n.vwb-app *::after {\n  box-sizing: border-box;\n}\n\n.vwb-app :focus-visible {\n  outline: 2px solid var(--vwb-brand);\n  outline-offset: 2px;\n}\n\n.vwb-app h1,\n.vwb-app h2,\n.vwb-app h3,\n.vwb-app h4,\n.vwb-app p {\n  margin: 0;\n}\n\n.vwb-mono {\n  font-family: var(--vwb-mono);\n  font-size: 0.92em;\n}\n\n.vwb-muted {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-visually-hidden {\n  position: absolute;\n  width: 1px;\n  height: 1px;\n  margin: -1px;\n  padding: 0;\n  overflow: hidden;\n  clip: rect(0 0 0 0);\n  white-space: nowrap;\n  border: 0;\n}\n\n/* ── 按钮（三级：primary 实心唯一主动作 / secondary 描边 / ghost 文字） ── */\n\n.vwb-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: var(--vwb-space-1);\n  min-height: 32px;\n  padding: 0 var(--vwb-space-3);\n  border: 1px solid var(--vwb-hairline-strong);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: var(--vwb-fs-13);\n  font-weight: 500;\n  line-height: 1.3;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background 0.15s var(--vwb-ease), border-color 0.15s var(--vwb-ease),\n    color 0.15s var(--vwb-ease), transform 0.1s var(--vwb-ease), opacity 0.15s var(--vwb-ease);\n}\n\n.vwb-btn:hover:not(:disabled) {\n  background: var(--vwb-surface-2);\n  border-color: color-mix(in srgb, var(--vwb-text) 32%, transparent);\n}\n\n.vwb-btn:active:not(:disabled) {\n  transform: translateY(1px);\n}\n\n.vwb-btn:disabled {\n  opacity: 0.45;\n  cursor: not-allowed;\n}\n\n.vwb-btn--primary {\n  min-height: 36px;\n  padding: 0 var(--vwb-space-4);\n  background: var(--vwb-brand);\n  border-color: transparent;\n  color: var(--vwb-on-brand);\n  font-weight: 600;\n}\n\n.vwb-btn--primary:hover:not(:disabled) {\n  background: color-mix(in srgb, var(--vwb-brand) 88%, var(--vwb-text));\n  border-color: transparent;\n}\n\n.vwb-btn--secondary {\n  background: var(--vwb-surface);\n}\n\n.vwb-btn--ghost {\n  background: transparent;\n  border-color: transparent;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-btn--ghost:hover:not(:disabled) {\n  background: var(--vwb-surface-2);\n  border-color: transparent;\n  color: var(--vwb-text);\n}\n\n.vwb-btn--danger {\n  background: transparent;\n  border-color: color-mix(in srgb, var(--vwb-bad) 42%, transparent);\n  color: var(--vwb-bad);\n}\n\n.vwb-btn--danger:hover:not(:disabled) {\n  background: var(--vwb-bad-soft);\n  border-color: var(--vwb-bad);\n}\n\n.vwb-btn--sm {\n  min-height: 28px;\n  padding: 0 var(--vwb-space-2);\n  font-size: var(--vwb-fs-12);\n  border-radius: var(--vwb-radius-xs);\n}\n\n.vwb-btn--icon {\n  min-height: 0;\n  padding: 0;\n  width: 32px;\n  height: 32px;\n  border-color: transparent;\n  background: transparent;\n  border-radius: var(--vwb-radius-xs);\n  color: var(--vwb-text-dim);\n}\n\n.vwb-btn--icon:hover:not(:disabled) {\n  color: var(--vwb-text);\n}\n\n.vwb-btn-row {\n  display: flex;\n  flex-wrap: wrap;\n  gap: var(--vwb-space-2);\n  align-items: center;\n}\n\n/* ── 标签 chip / 卡片基类 ─────────────────────────────────────────────── */\n\n.vwb-tag {\n  display: inline-flex;\n  align-items: center;\n  gap: var(--vwb-space-1);\n  padding: 0 var(--vwb-space-2);\n  min-height: 20px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n  line-height: 20px;\n  white-space: nowrap;\n}\n\n.vwb-surface-card {\n  padding: var(--vwb-space-4);\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-layer-card);\n  box-shadow: var(--vwb-shadow-card);\n}\n\n.vwb-surface-card[data-selected='true'] {\n  border-color: var(--vwb-brand);\n  background: color-mix(in srgb, var(--vwb-brand) 6%, var(--vwb-layer-card));\n}\n\n/* ── 顶栏 / 视图切换 ──────────────────────────────────────────────────── */\n\n.vwb-topbar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px 18px;\n  padding-bottom: 16px;\n  border-bottom: 1px solid var(--vwb-hairline);\n}\n\n.vwb-brand {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n\n.vwb-brand-mark {\n  display: grid;\n  place-items: center;\n  width: 34px;\n  height: 34px;\n  flex: none;\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-brand-text {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  line-height: 1.25;\n}\n\n.vwb-brand-title {\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n  letter-spacing: 0.01em;\n  white-space: nowrap;\n}\n\n.vwb-brand-sub {\n  font-size: var(--vwb-fs-12);\n  color: var(--vwb-text-dim);\n  white-space: nowrap;\n}\n\n.vwb-nav {\n  display: flex;\n  align-items: center;\n  gap: 2px;\n  padding: 3px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-nav-btn {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 6px 13px;\n  border: 0;\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-13);\n  font-weight: 500;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background 0.15s var(--vwb-ease), color 0.15s var(--vwb-ease);\n}\n\n.vwb-nav-btn:hover {\n  color: var(--vwb-text);\n}\n\n.vwb-nav-btn[aria-selected='true'] {\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n  box-shadow: 0 1px 2px color-mix(in srgb, var(--vwb-text) 12%, transparent);\n}\n\n.vwb-nav-chip {\n  padding: 0 6px;\n  border-radius: 999px;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n\n.vwb-topbar-actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.vwb-mock-chip {\n  /* 只在独立预览出现：降成安静的灰标签，不抢顶栏注意力。 */\n  padding: 0 var(--vwb-space-2);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 400;\n  line-height: 20px;\n  white-space: nowrap;\n}\n\n/* ── 页面骨架 ─────────────────────────────────────────────────────────── */\n\n.vwb-main {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  flex: 1;\n  min-width: 0;\n}\n\n.vwb-page {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  min-width: 0;\n  animation: vwb-fade-in 0.22s var(--vwb-ease);\n}\n\n.vwb-page-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-end;\n  justify-content: space-between;\n  gap: 12px 16px;\n}\n\n.vwb-page-title {\n  font-size: var(--vwb-fs-20);\n  font-weight: 600;\n  letter-spacing: 0.01em;\n}\n\n.vwb-page-sub {\n  margin-top: 2px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-13);\n}\n\n.vwb-page-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  align-items: center;\n}\n\n/* ── 提示条 ───────────────────────────────────────────────────────────── */\n\n.vwb-banner {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px 12px;\n  padding: 10px 14px;\n  border: 1px solid color-mix(in srgb, var(--vwb-warn) 32%, transparent);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-banner-icon {\n  display: grid;\n  place-items: center;\n  width: 22px;\n  height: 22px;\n  flex: none;\n  border-radius: 50%;\n  background: color-mix(in srgb, var(--vwb-warn) 22%, transparent);\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-banner-text {\n  font-size: var(--vwb-fs-13);\n  font-weight: 500;\n}\n\n.vwb-banner-list {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  flex: 1;\n  min-width: 0;\n}\n\n.vwb-banner-link {\n  padding: 2px 8px;\n  border: 1px solid color-mix(in srgb, var(--vwb-warn) 34%, transparent);\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n  cursor: pointer;\n}\n\n.vwb-banner-link:hover {\n  background: color-mix(in srgb, var(--vwb-warn) 18%, transparent);\n}\n\n/* ── 项目卡片 ─────────────────────────────────────────────────────────── */\n\n.vwb-grid-cards {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(256px, 1fr));\n  gap: 14px;\n}\n\n.vwb-project-card {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 16px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n  color: inherit;\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n  transition: transform 0.16s var(--vwb-ease), border-color 0.16s var(--vwb-ease),\n    box-shadow 0.16s var(--vwb-ease);\n}\n\n.vwb-project-card:hover {\n  transform: translateY(-2px);\n  border-color: color-mix(in srgb, var(--vwb-brand) 38%, var(--vwb-border));\n  box-shadow: var(--vwb-shadow);\n}\n\n.vwb-project-card[data-selected='true'] {\n  border-color: var(--vwb-brand);\n  box-shadow: 0 0 0 1px var(--vwb-brand) inset;\n}\n\n.vwb-card-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.vwb-ep {\n  padding: 2px 7px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  letter-spacing: 0.04em;\n}\n\n.vwb-card-time {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n.vwb-card-main {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 12px;\n  min-width: 0;\n}\n\n.vwb-card-title {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  min-height: 2.7em;\n  overflow: hidden;\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n  line-height: 1.35;\n  overflow-wrap: anywhere;\n}\n\n.vwb-card-slug {\n  margin-top: 3px;\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-card-progress {\n  display: flex;\n  flex: none;\n  align-items: center;\n  gap: 10px;\n}\n\n/* 进度环（SVG，stroke-dasharray 驱动） */\n.vwb-ring {\n  position: relative;\n  display: grid;\n  place-items: center;\n  flex: none;\n}\n\n.vwb-ring svg {\n  display: block;\n  transform: rotate(-90deg);\n}\n\n.vwb-ring-track {\n  fill: none;\n  stroke: var(--vwb-surface-3);\n}\n\n.vwb-ring-value {\n  fill: none;\n  stroke: var(--vwb-brand);\n  stroke-linecap: round;\n  transition: stroke-dashoffset 0.5s var(--vwb-ease), stroke 0.2s linear;\n}\n\n.vwb-ring-value[data-tone='ok'] {\n  stroke: var(--vwb-ok);\n}\n\n.vwb-ring-center {\n  position: absolute;\n  inset: 0;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 0;\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-variant-numeric: tabular-nums;\n  line-height: 1;\n  pointer-events: none;\n}\n\n.vwb-ring-center strong {\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  line-height: 1;\n}\n\n.vwb-ring-center span {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1;\n}\n\n/* 14 段进度条 */\n.vwb-segbar {\n  display: flex;\n  gap: 2px;\n  height: 6px;\n  border-radius: 999px;\n  overflow: hidden;\n  background: var(--vwb-surface-3);\n}\n\n.vwb-seg {\n  flex-grow: 1;\n  flex-basis: 0;\n  min-width: 2px;\n  border-radius: 2px;\n  background: var(--vwb-surface-3);\n}\n\n.vwb-seg[data-tone='ok'] {\n  background: var(--vwb-ok);\n}\n\n.vwb-seg[data-tone='run'] {\n  background: var(--vwb-brand);\n}\n\n.vwb-seg[data-tone='warn'] {\n  background: var(--vwb-warn);\n}\n\n.vwb-seg[data-tone='bad'] {\n  background: var(--vwb-bad);\n}\n\n.vwb-card-foot {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.vwb-next {\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-next strong {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n.vwb-badges {\n  display: flex;\n  flex: none;\n  gap: 5px;\n}\n\n.vwb-badge {\n  padding: 0 var(--vwb-space-2);\n  border-radius: var(--vwb-radius-xs);\n  line-height: 20px;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.vwb-badge--warn {\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n}\n\n.vwb-badge--bad {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-badge--ok {\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-badge--brand {\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-badge--dim {\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n}\n\n/* ── 空态 / 错误 / 加载 ───────────────────────────────────────────────── */\n\n.vwb-empty {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 10px;\n  padding: 52px 24px;\n  border: 1px dashed var(--vwb-hairline-strong);\n  border-radius: var(--vwb-radius);\n  text-align: center;\n}\n\n.vwb-empty-icon {\n  display: grid;\n  place-items: center;\n  width: 48px;\n  height: 48px;\n  margin-bottom: 2px;\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-empty-title {\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n}\n\n.vwb-empty-text {\n  max-width: 460px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-13);\n  line-height: 1.7;\n}\n\n.vwb-empty-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n  justify-content: center;\n  margin-top: 6px;\n}\n\n.vwb-error-panel {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 18px 20px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 30%, transparent);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-error-title {\n  display: flex;\n  align-items: center;\n  gap: 7px;\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n  color: var(--vwb-bad);\n}\n\n.vwb-error-detail {\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-13);\n  overflow-wrap: anywhere;\n}\n\n.vwb-skel {\n  border-radius: var(--vwb-radius-xs);\n  background: linear-gradient(\n    100deg,\n    var(--vwb-surface-2) 20%,\n    var(--vwb-surface-3) 42%,\n    var(--vwb-surface-2) 64%\n  );\n  background-size: 240% 100%;\n  animation: vwb-shimmer 1.3s linear infinite;\n}\n\n.vwb-skel--card {\n  height: 172px;\n  border-radius: var(--vwb-radius);\n  border: 1px solid var(--vwb-hairline);\n}\n\n.vwb-skel-page {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(256px, 1fr));\n  gap: 14px;\n}\n\n.vwb-skel-line {\n  height: 12px;\n}\n\n/* ── 看板 ─────────────────────────────────────────────────────────────── */\n\n.vwb-board {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  min-width: 0;\n}\n\n.vwb-board-head {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  padding: 18px 20px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-board-title-row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px 16px;\n}\n\n.vwb-board-heading {\n  display: flex;\n  align-items: baseline;\n  flex-wrap: wrap;\n  gap: 8px 10px;\n  min-width: 0;\n}\n\n.vwb-board-heading h2 {\n  font-size: var(--vwb-fs-20);\n  font-weight: 600;\n  line-height: 1.35;\n  overflow-wrap: anywhere;\n}\n\n.vwb-chip {\n  padding: 0 var(--vwb-space-2);\n  border-radius: var(--vwb-radius-xs);\n  line-height: 20px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n  white-space: nowrap;\n}\n\n.vwb-chip--brand {\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-board-actions {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.vwb-board-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px 12px;\n  font-size: var(--vwb-fs-12);\n  color: var(--vwb-text-dim);\n}\n\n.vwb-current {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n}\n\n.vwb-current strong {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n.vwb-dir {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n  padding: 5px 8px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dir code {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  min-width: 0;\n}\n\n.vwb-progress-row {\n  display: flex;\n  align-items: center;\n  gap: 12px;\n}\n\n.vwb-progress-row .vwb-segbar {\n  flex: 1;\n  height: 8px;\n}\n\n.vwb-progress-label {\n  flex: none;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-progress-label strong {\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-13);\n}\n\n.vwb-legend {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px 14px;\n  font-size: var(--vwb-fs-12);\n  color: var(--vwb-text-dim);\n}\n\n.vwb-legend-item {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n}\n\n.vwb-legend-dot {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: var(--vwb-text-dim);\n}\n\n.vwb-legend-dot[data-tone='run'] {\n  background: var(--vwb-brand);\n}\n.vwb-legend-dot[data-tone='warn'] {\n  background: var(--vwb-warn);\n}\n.vwb-legend-dot[data-tone='ok'] {\n  background: var(--vwb-ok);\n}\n.vwb-legend-dot[data-tone='bad'] {\n  background: var(--vwb-bad);\n}\n\n.vwb-groups {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n}\n\n.vwb-group {\n  display: flex;\n  flex-direction: column;\n  gap: 9px;\n  min-width: 0;\n}\n\n.vwb-group-head {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n}\n\n.vwb-group-title {\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n  letter-spacing: 0.02em;\n}\n\n.vwb-group-count {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-group-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(238px, 1fr));\n  gap: 10px;\n}\n\n.vwb-stage {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 12px 13px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-border);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  transition: border-color 0.15s var(--vwb-ease), background 0.15s var(--vwb-ease);\n}\n\n.vwb-stage:hover {\n  background: var(--vwb-surface-2);\n}\n\n.vwb-stage[data-tone='run'] {\n  border-left-color: var(--vwb-brand);\n}\n.vwb-stage[data-tone='warn'] {\n  border-left-color: var(--vwb-warn);\n}\n.vwb-stage[data-tone='ok'] {\n  border-left-color: var(--vwb-ok);\n}\n.vwb-stage[data-tone='bad'] {\n  border-left-color: var(--vwb-bad);\n}\n.vwb-stage[data-tone='todo'] {\n  border-left-color: var(--vwb-hairline-strong);\n}\n\n.vwb-stage-head {\n  display: flex;\n  align-items: center;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.vwb-stage-order {\n  min-width: 18px;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-stage-title {\n  flex: 1;\n  min-width: 84px;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  line-height: 1.35;\n}\n\n.vwb-gate {\n  padding: 0 5px;\n  border: 1px solid color-mix(in srgb, var(--vwb-warn) 36%, transparent);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  line-height: 16px;\n  white-space: nowrap;\n}\n\n/* 状态 pill */\n.vwb-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: var(--vwb-space-1);\n  padding: 0 var(--vwb-space-2);\n  border-radius: var(--vwb-radius-xs);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  line-height: 20px;\n  white-space: nowrap;\n}\n\n.vwb-pill-dot {\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: currentColor;\n}\n\n.vwb-pill[data-tone='todo'] {\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n}\n\n.vwb-pill[data-tone='run'] {\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-pill[data-tone='warn'] {\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n}\n\n.vwb-pill[data-tone='ok'] {\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-pill[data-tone='bad'] {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-pill[data-tone='run'] .vwb-pill-dot {\n  animation: vwb-pulse 1.4s ease-in-out infinite;\n}\n\n.vwb-stage-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n.vwb-stage-version {\n  padding: 1px 6px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  line-height: 16px;\n}\n\n.vwb-stage-updated {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-stage-note {\n  display: -webkit-box;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-stage[data-tone='bad'] .vwb-stage-note {\n  color: color-mix(in srgb, var(--vwb-bad) 72%, var(--vwb-text));\n}\n\n.vwb-blocked {\n  padding: 5px 8px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.vwb-blocked::before {\n  content: '🔒 ';\n}\n\n.vwb-stage-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  padding-top: 2px;\n}\n\n.vwb-stage-actions:empty {\n  display: none;\n}\n\n/* ── 最近确认 ─────────────────────────────────────────────────────────── */\n\n.vwb-history {\n  display: flex;\n  flex-direction: column;\n  padding: 16px 18px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-history-head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  margin-bottom: 4px;\n}\n\n.vwb-history-title {\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n}\n\n.vwb-history-count {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-hist-list {\n  display: flex;\n  flex-direction: column;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-hist-item {\n  display: grid;\n  grid-template-columns: 9px minmax(0, 1fr) auto;\n  gap: 10px;\n  align-items: start;\n  padding: 10px 0;\n  border-bottom: 1px solid var(--vwb-hairline);\n}\n\n.vwb-hist-item:last-child {\n  border-bottom: 0;\n  padding-bottom: 0;\n}\n\n.vwb-hist-dot {\n  width: 7px;\n  height: 7px;\n  margin-top: 6px;\n  border-radius: 50%;\n  background: var(--vwb-text-dim);\n}\n\n.vwb-hist-dot[data-tone='ok'] {\n  background: var(--vwb-ok);\n}\n.vwb-hist-dot[data-tone='warn'] {\n  background: var(--vwb-warn);\n}\n.vwb-hist-dot[data-tone='bad'] {\n  background: var(--vwb-bad);\n}\n.vwb-hist-dot[data-tone='run'] {\n  background: var(--vwb-brand);\n}\n\n.vwb-hist-body {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.vwb-hist-line {\n  font-size: var(--vwb-fs-13);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-hist-line strong {\n  font-weight: 600;\n}\n\n.vwb-hist-line .vwb-muted {\n  margin-left: 5px;\n}\n\n.vwb-hist-note {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.vwb-by {\n  margin-left: 6px;\n  padding: 0 5px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-hist-time {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n/* ── 新建向导 ─────────────────────────────────────────────────────────── */\n\n.vwb-wizard {\n  display: flex;\n  flex-direction: column;\n  gap: 18px;\n  max-width: 780px;\n  width: 100%;\n  margin: 0 auto;\n  padding: 22px 24px 24px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-stepper {\n  display: flex;\n  flex-wrap: wrap;\n  margin: 0;\n  padding: 0;\n  gap: 4px 0;\n  list-style: none;\n}\n\n.vwb-step {\n  display: flex;\n  flex: 1;\n  align-items: center;\n  gap: 8px;\n  min-width: 140px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-step:not(:last-child)::after {\n  content: '';\n  flex: 1;\n  height: 1px;\n  margin: 0 10px;\n  background: var(--vwb-hairline);\n}\n\n.vwb-step-num {\n  display: grid;\n  place-items: center;\n  width: 22px;\n  height: 22px;\n  flex: none;\n  border: 1px solid var(--vwb-hairline-strong);\n  border-radius: 50%;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-step[data-state='current'] {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n.vwb-step[data-state='current'] .vwb-step-num {\n  border-color: var(--vwb-brand);\n  background: var(--vwb-brand);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-step[data-state='done'] {\n  color: var(--vwb-text);\n}\n\n.vwb-step[data-state='done'] .vwb-step-num {\n  border-color: color-mix(in srgb, var(--vwb-ok) 45%, transparent);\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-wizard-body {\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  min-height: 210px;\n}\n\n.vwb-wizard-title {\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n}\n\n.vwb-wizard-desc {\n  margin-top: 2px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-field-grid {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 14px;\n}\n\n.vwb-field {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  min-width: 0;\n}\n\n.vwb-field--wide {\n  grid-column: 1 / -1;\n}\n\n.vwb-field-label {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 8px;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-field-label .vwb-req {\n  margin-left: 4px;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-field-count {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 400;\n}\n\n.vwb-field-count[data-over='true'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-field-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n.vwb-field-error {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.45;\n}\n\n.vwb-input,\n.vwb-select,\n.vwb-textarea {\n  width: 100%;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-border);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-bg);\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: var(--vwb-fs-13);\n  line-height: 1.45;\n  transition: border-color 0.15s var(--vwb-ease), box-shadow 0.15s var(--vwb-ease);\n}\n\n.vwb-input::placeholder,\n.vwb-textarea::placeholder {\n  color: color-mix(in srgb, var(--vwb-text-dim) 72%, transparent);\n}\n\n.vwb-input:focus,\n.vwb-select:focus,\n.vwb-textarea:focus {\n  outline: none;\n  border-color: var(--vwb-brand);\n  box-shadow: 0 0 0 3px var(--vwb-brand-soft);\n}\n\n.vwb-input--mono {\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-textarea {\n  min-height: 84px;\n  resize: vertical;\n}\n\n.vwb-input[aria-invalid='true'],\n.vwb-textarea[aria-invalid='true'],\n.vwb-select[aria-invalid='true'] {\n  border-color: var(--vwb-bad);\n}\n\n.vwb-select {\n  appearance: none;\n  padding-right: 28px;\n  background-image: linear-gradient(45deg, transparent 50%, var(--vwb-text-dim) 50%),\n    linear-gradient(135deg, var(--vwb-text-dim) 50%, transparent 50%);\n  background-position: calc(100% - 15px) 55%, calc(100% - 10px) 55%;\n  background-size: 5px 5px, 5px 5px;\n  background-repeat: no-repeat;\n}\n\n.vwb-note-box {\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.65;\n}\n\n.vwb-summary {\n  display: grid;\n  grid-template-columns: 104px minmax(0, 1fr);\n  gap: 0;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  overflow: hidden;\n}\n\n.vwb-summary-row {\n  display: contents;\n}\n\n.vwb-summary-key {\n  padding: 8px 12px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-summary-value {\n  padding: 8px 12px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  font-size: var(--vwb-fs-13);\n  overflow-wrap: anywhere;\n}\n\n.vwb-summary-row:last-child .vwb-summary-key,\n.vwb-summary-row:last-child .vwb-summary-value {\n  border-bottom: 0;\n}\n\n.vwb-summary-value[data-empty='true'] {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-form-error {\n  display: flex;\n  align-items: flex-start;\n  gap: 6px;\n  padding: 8px 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 30%, transparent);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n}\n\n.vwb-wizard-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding-top: 14px;\n  border-top: 1px solid var(--vwb-hairline);\n}\n\n.vwb-wizard-actions-right {\n  display: flex;\n  gap: 8px;\n  margin-left: auto;\n}\n\n/* ── 设置 ─────────────────────────────────────────────────────────────── */\n\n.vwb-settings {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  max-width: 900px;\n  width: 100%;\n}\n\n.vwb-section {\n  display: flex;\n  flex-direction: column;\n  gap: 14px;\n  padding: 16px 18px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-section-head {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n}\n\n.vwb-section-title {\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n}\n\n.vwb-section-desc {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-form-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n  padding-top: 2px;\n}\n\n.vwb-dirty-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-doctor {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.vwb-doctor-summary {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n  font-size: var(--vwb-fs-13);\n}\n\n.vwb-doctor-summary strong {\n  font-weight: 600;\n}\n\n.vwb-doctor-list {\n  display: flex;\n  flex-direction: column;\n  margin: 0;\n  padding: 0;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  list-style: none;\n  overflow: hidden;\n}\n\n.vwb-check {\n  display: grid;\n  grid-template-columns: 22px minmax(0, 1fr);\n  gap: 2px 8px;\n  padding: 9px 12px;\n  border-bottom: 1px solid var(--vwb-hairline);\n}\n\n.vwb-check:last-child {\n  border-bottom: 0;\n}\n\n.vwb-check[data-ok='false'] {\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-check-icon {\n  display: grid;\n  place-items: center;\n  width: 18px;\n  height: 18px;\n  margin-top: 2px;\n  border-radius: 50%;\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-check[data-ok='false'] .vwb-check-icon {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-check-name {\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-check-detail {\n  grid-column: 2;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.vwb-check-fix {\n  grid-column: 2;\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n.vwb-check-fix::before {\n  content: '↳ 修复：';\n  font-weight: 600;\n}\n\n/* ── 模态框 ───────────────────────────────────────────────────────────── */\n\n.vwb-modal-backdrop {\n  position: fixed;\n  inset: 0;\n  z-index: 80;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 20px;\n  background: var(--vwb-scrim);\n  animation: vwb-fade-in 0.15s var(--vwb-ease);\n}\n\n.vwb-modal {\n  display: flex;\n  flex-direction: column;\n  width: min(440px, 100%);\n  max-height: calc(100vh - 40px);\n  padding: 18px 20px 20px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n  box-shadow: var(--vwb-shadow-modal);\n  animation: vwb-pop 0.18s var(--vwb-ease);\n}\n\n.vwb-modal-head {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.vwb-modal-title {\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n.vwb-modal-desc {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-modal-body {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin: 14px 0 4px;\n  overflow-y: auto;\n}\n\n.vwb-modal-actions {\n  display: flex;\n  justify-content: flex-end;\n  gap: 8px;\n  margin-top: 16px;\n}\n\n.vwb-modal-error {\n  margin-top: 10px;\n}\n\n/* ── Toast ───────────────────────────────────────────────────────────── */\n\n.vwb-toasts {\n  position: fixed;\n  right: 20px;\n  bottom: 20px;\n  z-index: 90;\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  width: min(360px, calc(100vw - 32px));\n  pointer-events: none;\n}\n\n.vwb-toast {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  box-shadow: var(--vwb-shadow);\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-13);\n  line-height: 1.55;\n  pointer-events: auto;\n  animation: vwb-toast-in 0.2s var(--vwb-ease);\n}\n\n.vwb-toast[data-tone='ok'] {\n  border-left-color: var(--vwb-ok);\n}\n.vwb-toast[data-tone='warn'] {\n  border-left-color: var(--vwb-warn);\n}\n.vwb-toast[data-tone='bad'] {\n  border-left-color: var(--vwb-bad);\n}\n\n.vwb-toast-body {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n.vwb-toast-close {\n  flex: none;\n  padding: 0;\n  border: 0;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-16);\n  line-height: 1;\n  cursor: pointer;\n}\n\n.vwb-toast-close:hover {\n  color: var(--vwb-text);\n}\n\n/* ── 崩溃兜底（ErrorBoundary / 宿主 SlotBoundary 共用） ─────────────── */\n\n.vwb-crash {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-start;\n  gap: 8px;\n  margin: 16px;\n  padding: 16px 18px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 34%, transparent);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-text);\n  font-family: inherit;\n  font-size: var(--vwb-fs-13);\n}\n\n.vwb-crash-title {\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n}\n\n.vwb-crash-body {\n  font-size: var(--vwb-fs-13);\n  line-height: 1.65;\n}\n\n.vwb-crash-detail {\n  max-width: 100%;\n  padding: 6px 8px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  overflow-wrap: anywhere;\n}\n\n/* ── 动效 ─────────────────────────────────────────────────────────────── */\n\n@keyframes vwb-fade-in {\n  from {\n    opacity: 0;\n    transform: translateY(3px);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n\n@keyframes vwb-pop {\n  from {\n    opacity: 0;\n    transform: scale(0.97) translateY(4px);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n\n@keyframes vwb-toast-in {\n  from {\n    opacity: 0;\n    transform: translateY(8px);\n  }\n  to {\n    opacity: 1;\n    transform: none;\n  }\n}\n\n@keyframes vwb-shimmer {\n  from {\n    background-position: 140% 0;\n  }\n  to {\n    background-position: -40% 0;\n  }\n}\n\n@keyframes vwb-pulse {\n  0%,\n  100% {\n    opacity: 1;\n  }\n  50% {\n    opacity: 0.35;\n  }\n}\n\n.vwb-spin {\n  display: inline-block;\n  animation: vwb-spin 0.9s linear infinite;\n}\n\n@keyframes vwb-spin {\n  to {\n    transform: rotate(360deg);\n  }\n}\n\n@media (prefers-reduced-motion: reduce) {\n  .vwb-app *,\n  .vwb-app *::before,\n  .vwb-app *::after {\n    animation-duration: 0.001ms !important;\n    animation-iteration-count: 1 !important;\n    transition-duration: 0.001ms !important;\n  }\n}\n\n/* ── 窄容器（侧栏面板 / 小窗口） ─────────────────────────────────────── */\n\n@container (max-width: 680px) {\n  .vwb-app {\n    padding: 16px 16px 40px;\n  }\n\n  .vwb-brand-sub,\n  .vwb-mock-chip {\n    display: none;\n  }\n\n  .vwb-field-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-summary {\n    grid-template-columns: 88px minmax(0, 1fr);\n  }\n\n  .vwb-hist-item {\n    grid-template-columns: 8px minmax(0, 1fr);\n  }\n\n  .vwb-hist-time {\n    grid-column: 2;\n    grid-row: 2;\n    margin-top: 2px;\n  }\n\n  .vwb-wizard {\n    padding: 18px 16px;\n  }\n}\n\n@container (max-width: 460px) {\n  .vwb-topbar {\n    align-items: stretch;\n  }\n\n  .vwb-nav {\n    order: 3;\n    width: 100%;\n    justify-content: space-between;\n  }\n\n  .vwb-nav-btn {\n    flex: 1;\n    justify-content: center;\n    padding: 6px 8px;\n  }\n\n  .vwb-topbar-actions {\n    margin-left: auto;\n  }\n\n  .vwb-grid-cards {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-group-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-step {\n    min-width: 100%;\n  }\n\n  .vwb-step:not(:last-child)::after {\n    display: none;\n  }\n\n  .vwb-progress-row {\n    flex-wrap: wrap;\n  }\n}\n\n/* ════════════════════════════════════════════════════════════════════════\n * W3：hash 路由二级导航 / 文案编辑器 / 分镜表 / 模型助手\n *\n * 新增类一律 vwb- 前缀，颜色只用 --vwb-*（派生色用 color-mix），不改上面已有规则。\n * ════════════════════════════════════════════════════════════════════════ */\n\n/* ── 一期内的二级导航（看板 / 文案 / 分镜） ───────────────────────────── */\n\n.vwb-project-shell {\n  min-width: 0;\n}\n\n.vwb-project-bar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px 16px;\n  padding: 10px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-project-id {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px;\n  min-width: 0;\n}\n\n.vwb-project-name {\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n  letter-spacing: 0.01em;\n}\n\n.vwb-subnav {\n  display: inline-flex;\n  align-items: center;\n  gap: 2px;\n  padding: 3px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-subnav-btn {\n  padding: 5px 15px;\n  border: 0;\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  white-space: nowrap;\n  cursor: pointer;\n  transition: background 0.15s var(--vwb-ease), color 0.15s var(--vwb-ease);\n}\n\n.vwb-subnav-btn:hover {\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n}\n\n.vwb-subnav-btn[aria-current='page'] {\n  background: var(--vwb-brand);\n  color: var(--vwb-on-brand);\n  box-shadow: 0 1px 2px color-mix(in srgb, var(--vwb-text) 14%, transparent);\n}\n\n/* ── 文案实时指标条 ───────────────────────────────────────────────────── */\n\n.vwb-metrics {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: stretch;\n  gap: 1px;\n  overflow: hidden;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-metric {\n  display: flex;\n  flex: 1 1 0;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 132px;\n  padding: 10px 14px;\n  border-right: 1px solid var(--vwb-hairline);\n}\n\n.vwb-metric:last-child {\n  border-right: 0;\n}\n\n.vwb-metric--status {\n  flex: 1.5 1 240px;\n  flex-direction: row;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-metric-label {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  letter-spacing: 0.02em;\n}\n\n.vwb-metric-value {\n  display: flex;\n  align-items: baseline;\n  gap: 5px;\n}\n\n.vwb-metric-value strong {\n  font-size: var(--vwb-fs-20);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n  line-height: 1.15;\n}\n\n.vwb-metric-unit {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n.vwb-metrics[data-over='true'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 42%, transparent);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-metrics[data-over='true'] .vwb-metric-value strong {\n  color: var(--vwb-bad);\n}\n\n.vwb-metric-badge {\n  padding: 4px 10px;\n  border-radius: 999px;\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.vwb-metric-badge[data-over='true'] {\n  background: var(--vwb-bad);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-metric-analyzing {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n.vwb-dot {\n  display: inline-block;\n  width: 7px;\n  height: 7px;\n  flex: none;\n  border-radius: 50%;\n  background: var(--vwb-brand);\n}\n\n.vwb-dot--pulse {\n  animation: vwb-pulse 1.1s ease-in-out infinite;\n}\n\n/* ── 文案编辑器：两栏布局 ─────────────────────────────────────────────── */\n\n.vwb-copy-layout,\n.vwb-sb-layout {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) 302px;\n  gap: 16px;\n  align-items: start;\n}\n\n.vwb-copy-main,\n.vwb-sb-main {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n.vwb-copy-side,\n.vwb-sb-side {\n  position: sticky;\n  top: 12px;\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.vwb-lines {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-line {\n  padding: 8px 10px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  transition: border-color 0.15s var(--vwb-ease), box-shadow 0.15s var(--vwb-ease);\n}\n\n.vwb-line:hover {\n  border-color: var(--vwb-hairline-strong);\n}\n\n.vwb-line[data-silent='true'] {\n  border-style: dashed;\n  background: var(--vwb-surface-2);\n}\n\n.vwb-line[data-active='true'] {\n  border-color: var(--vwb-brand);\n  box-shadow: 0 0 0 3px var(--vwb-brand-soft);\n}\n\n.vwb-line-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  margin-bottom: 6px;\n}\n\n.vwb-line-key {\n  padding: 1px 7px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-line-stat {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-line-flag {\n  padding: 1px 7px;\n  border-radius: 999px;\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-line-flag[data-tone='error'] {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-line-actions {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  margin-left: auto;\n}\n\n.vwb-line-silent-toggle {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  cursor: pointer;\n}\n\n.vwb-line-silent-toggle input {\n  accent-color: var(--vwb-brand);\n}\n\n.vwb-line-seconds {\n  width: 64px;\n  padding: 3px 6px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-line-input {\n  width: 100%;\n  padding: 7px 9px;\n  border: 1px solid transparent;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: var(--vwb-fs-14);\n  line-height: 1.6;\n  overflow: hidden;\n  resize: none;\n  transition: border-color 0.15s var(--vwb-ease), box-shadow 0.15s var(--vwb-ease);\n}\n\n.vwb-line-input:hover {\n  border-color: var(--vwb-hairline-strong);\n}\n\n.vwb-line-input:focus {\n  outline: none;\n  border-color: var(--vwb-brand);\n  background: var(--vwb-surface);\n  box-shadow: 0 0 0 3px var(--vwb-brand-soft);\n}\n\n.vwb-line-readonly {\n  padding: 4px 2px;\n  font-size: var(--vwb-fs-14);\n  line-height: 1.65;\n  overflow-wrap: anywhere;\n}\n\n.vwb-add-line {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 9px;\n  border: 1px dashed var(--vwb-hairline-strong);\n  border-radius: var(--vwb-radius-sm);\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-13);\n  cursor: pointer;\n  transition: border-color 0.15s var(--vwb-ease), color 0.15s var(--vwb-ease),\n    background 0.15s var(--vwb-ease);\n}\n\n.vwb-add-line:hover {\n  border-color: var(--vwb-brand);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-banner--info {\n  border-color: color-mix(in srgb, var(--vwb-brand) 32%, transparent);\n  background: var(--vwb-brand-soft);\n}\n\n/* ── 右侧面板 / 问题清单 ──────────────────────────────────────────────── */\n\n.vwb-panel {\n  display: flex;\n  flex-direction: column;\n  gap: 9px;\n  padding: 12px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-panel-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.vwb-panel-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-panel-count {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-problems-empty {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-problem-list,\n.vwb-missing-list {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  max-height: 420px;\n  margin: 0;\n  padding: 0;\n  overflow: auto;\n  list-style: none;\n}\n\n.vwb-problem {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  width: 100%;\n  padding: 7px 8px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-text-dim);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  text-align: left;\n  cursor: pointer;\n  transition: background 0.15s var(--vwb-ease), border-color 0.15s var(--vwb-ease);\n}\n\n.vwb-problem:hover {\n  background: var(--vwb-surface-2);\n}\n\n.vwb-problem[data-active='true'] {\n  border-color: var(--vwb-brand);\n  box-shadow: 0 0 0 2px var(--vwb-brand-soft);\n}\n\n.vwb-problem[data-tone='error'] {\n  border-left-color: var(--vwb-bad);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-problem[data-tone='warn'] {\n  border-left-color: var(--vwb-warn);\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-problem[data-tone='style'] {\n  border-left-color: var(--vwb-text-dim);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-problem-key {\n  flex: none;\n  margin-top: 1px;\n  padding: 1px 5px;\n  border-radius: var(--vwb-radius-xs);\n  background: color-mix(in srgb, var(--vwb-text) 10%, transparent);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-problem-body {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.vwb-problem-label {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-problem-message {\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-problem[data-tone='error'] .vwb-problem-label {\n  color: var(--vwb-bad);\n}\n\n.vwb-problem[data-tone='warn'] .vwb-problem-label {\n  color: var(--vwb-warn);\n}\n\n.vwb-problem-legend {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 10px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-problem-legend > span {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n}\n\n.vwb-mini-list {\n  display: flex;\n  flex-direction: column;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-mini-list li {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  padding: 4px 0;\n  border-bottom: 1px dashed var(--vwb-hairline);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-mini-list li:last-child {\n  border-bottom: 0;\n}\n\n.vwb-mini-list span {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-mini-list strong {\n  font-weight: 600;\n  text-align: right;\n  overflow-wrap: anywhere;\n}\n\n.vwb-mini-list strong[data-tone='bad'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-mini-list strong[data-tone='warn'] {\n  color: var(--vwb-warn);\n}\n\n.vwb-mini-list strong[data-tone='ok'] {\n  color: var(--vwb-ok);\n}\n\n/* ── 底部操作条 ───────────────────────────────────────────────────────── */\n\n.vwb-actionbar {\n  position: sticky;\n  bottom: 0;\n  z-index: 5;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px 14px;\n  padding: 10px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n  box-shadow: var(--vwb-shadow);\n}\n\n.vwb-version-pick {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n}\n\n.vwb-version-label {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-version-pick .vwb-select {\n  width: auto;\n  min-width: 258px;\n  max-width: 100%;\n  padding: 6px 28px 6px 10px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-actionbar-right {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  margin-left: auto;\n}\n\n.vwb-actionbar-state {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n/* ── 版本对比（diff） ─────────────────────────────────────────────────── */\n\n.vwb-diff {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n\n.vwb-diff-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px 16px;\n  padding: 12px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-diff-title {\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n}\n\n.vwb-diff-summary {\n  margin-top: 2px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-diff-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-diff-row {\n  display: grid;\n  grid-template-columns: 58px minmax(0, 1fr) minmax(0, 1fr);\n  gap: 10px;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-diff-key {\n  padding-top: 2px;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-diff-side {\n  min-width: 0;\n  padding: 6px 8px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-diff-tag {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  letter-spacing: 0.04em;\n}\n\n.vwb-diff-text {\n  margin-top: 2px;\n  font-size: var(--vwb-fs-13);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.vwb-diff-empty {\n  color: var(--vwb-text-dim);\n  font-style: italic;\n}\n\n.vwb-diff-row[data-change='changed'] {\n  border-color: color-mix(in srgb, var(--vwb-warn) 42%, transparent);\n}\n\n.vwb-diff-row[data-change='changed'] .vwb-diff-side[data-side='to'] {\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-diff-row[data-change='added'] {\n  border-color: color-mix(in srgb, var(--vwb-ok) 42%, transparent);\n}\n\n.vwb-diff-row[data-change='added'] .vwb-diff-side[data-side='to'] {\n  background: var(--vwb-ok-soft);\n}\n\n.vwb-diff-row[data-change='removed'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 42%, transparent);\n}\n\n.vwb-diff-row[data-change='removed'] .vwb-diff-side[data-side='from'] {\n  background: var(--vwb-bad-soft);\n}\n\n/* ── 自检报告（折叠） ─────────────────────────────────────────────────── */\n\n.vwb-report-card {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.vwb-report {\n  padding: 8px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-report summary {\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  cursor: pointer;\n}\n\n.vwb-report summary strong[data-verdict='ok'] {\n  color: var(--vwb-ok);\n}\n\n.vwb-report summary strong[data-verdict='bad'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-report-text {\n  max-height: 360px;\n  margin: 8px 0 0;\n  padding: 10px;\n  overflow: auto;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n  white-space: pre-wrap;\n}\n\n.vwb-report-files {\n  margin-top: 6px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n/* ── 模型助手面板 ─────────────────────────────────────────────────────── */\n\n.vwb-model {\n  gap: 10px;\n}\n\n.vwb-model-state {\n  max-width: 152px;\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-model-state[data-available='yes'] {\n  color: var(--vwb-ok);\n}\n\n.vwb-model-state[data-available='no'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-model-line {\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n.vwb-model-actions {\n  display: grid;\n  grid-template-columns: repeat(2, minmax(0, 1fr));\n  gap: 6px;\n}\n\n.vwb-model-actions .vwb-btn {\n  width: 100%;\n}\n\n.vwb-model-off {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.vwb-model-reason {\n  display: flex;\n  align-items: flex-start;\n  gap: 6px;\n  padding: 8px 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 26%, transparent);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n.vwb-model-reason svg {\n  margin-top: 2px;\n}\n\n.vwb-model-hint {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-link {\n  color: var(--vwb-brand);\n  text-decoration: underline;\n  text-underline-offset: 2px;\n}\n\n.vwb-link:hover {\n  text-decoration-thickness: 2px;\n}\n\n.vwb-model-running {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px 10px;\n  border: 1px dashed var(--vwb-hairline-strong);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-model-running-line {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-model-stream {\n  max-height: 150px;\n  margin: 0;\n  padding: 8px;\n  overflow: auto;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-model-result {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-ok) 30%, transparent);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-ok-soft);\n}\n\n.vwb-model-result-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.vwb-model-result-head strong {\n  font-size: var(--vwb-fs-13);\n}\n\n.vwb-model-result-meta {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-model-result .vwb-report {\n  background: var(--vwb-surface);\n}\n\n/* ── 分镜表 ───────────────────────────────────────────────────────────── */\n\n.vwb-sb-summary {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px 18px;\n  padding: 10px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n  font-size: var(--vwb-fs-13);\n}\n\n.vwb-sb-summary strong {\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-sb-summary [data-missing='true'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-sb-summary-warn {\n  color: var(--vwb-bad);\n  font-weight: 600;\n}\n\n.vwb-sb-summary-right {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  margin-left: auto;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-sb-scroll {\n  overflow-x: auto;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-sb-table {\n  width: 100%;\n  min-width: 880px;\n  border-collapse: collapse;\n  font-size: var(--vwb-fs-13);\n}\n\n.vwb-sb-table th {\n  position: sticky;\n  top: 0;\n  z-index: 1;\n  padding: 8px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  text-align: left;\n  white-space: nowrap;\n}\n\n.vwb-sb-table td {\n  padding: 6px 8px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  vertical-align: top;\n}\n\n.vwb-sb-table tbody tr:last-child td {\n  border-bottom: 0;\n}\n\n.vwb-sb-row[data-missing='true'] {\n  background: color-mix(in srgb, var(--vwb-bad) 5%, transparent);\n}\n\n.vwb-sb-row[data-missing='true'] td:first-child {\n  box-shadow: inset 3px 0 0 var(--vwb-bad);\n}\n\n.vwb-sb-row[data-invalid='true'] {\n  background: color-mix(in srgb, var(--vwb-warn) 7%, transparent);\n}\n\n.vwb-sb-col-index {\n  width: 78px;\n}\n\n.vwb-sb-col-seconds {\n  width: 104px;\n}\n\n.vwb-sb-col-flag {\n  width: 74px;\n}\n\n.vwb-sb-rownum {\n  display: block;\n  margin-bottom: 3px;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-sb-rowbtns {\n  display: flex;\n  gap: 2px;\n}\n\n.vwb-sb-rowbtns .vwb-btn--icon {\n  padding: 2px 5px;\n  font-size: var(--vwb-fs-12);\n  line-height: 1.2;\n}\n\n.vwb-sb-input {\n  padding: 5px 7px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-sb-textarea {\n  min-height: 44px;\n  padding: 5px 7px;\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n  resize: vertical;\n}\n\n.vwb-sb-seconds {\n  width: 72px;\n  padding: 5px 7px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-version-view {\n  max-width: 720px;\n}\n\n/* ── W3 响应式（容器宽度，不是视口） ─────────────────────────────────── */\n\n@container (max-width: 920px) {\n  .vwb-copy-layout,\n  .vwb-sb-layout {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-copy-side,\n  .vwb-sb-side {\n    position: static;\n  }\n\n  .vwb-metric {\n    min-width: 116px;\n  }\n}\n\n@container (max-width: 620px) {\n  .vwb-project-bar {\n    align-items: flex-start;\n    flex-direction: column;\n  }\n\n  .vwb-subnav {\n    width: 100%;\n    justify-content: space-between;\n  }\n\n  .vwb-subnav-btn {\n    flex: 1;\n    text-align: center;\n  }\n\n  .vwb-metrics {\n    flex-direction: column;\n  }\n\n  .vwb-metric {\n    border-right: 0;\n    border-bottom: 1px solid var(--vwb-hairline);\n  }\n\n  .vwb-metric:last-child {\n    border-bottom: 0;\n  }\n\n  .vwb-actionbar {\n    position: static;\n  }\n\n  .vwb-version-pick {\n    width: 100%;\n  }\n\n  .vwb-version-pick .vwb-select {\n    flex: 1;\n    min-width: 0;\n  }\n\n  .vwb-actionbar-right {\n    width: 100%;\n  }\n\n  .vwb-diff-row {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-diff-key {\n    display: none;\n  }\n\n  .vwb-model-actions {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n/* ══ W4：配音 / 时间线 / 素材（只追加，不改上面任何规则） ═════════════════ */\n\n/* ── 共用：小号指标值、任务进度条 ─────────────────────────────────────── */\n\n.vwb-metric-value--sm strong {\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n  letter-spacing: -0.01em;\n}\n\n.vwb-metric-value strong[data-tone='warn'] {\n  color: var(--vwb-warn);\n}\n\n.vwb-metric-value strong[data-tone='ok'] {\n  color: var(--vwb-ok);\n}\n\n.vwb-progress {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n  flex: 1;\n}\n\n.vwb-progress-head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-progress-label {\n  font-weight: 600;\n}\n\n.vwb-progress-value {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-progress-track {\n  position: relative;\n  height: 8px;\n  overflow: hidden;\n  border-radius: 999px;\n  background: var(--vwb-surface-3);\n}\n\n.vwb-progress-fill {\n  display: block;\n  height: 100%;\n  border-radius: 999px;\n  background: var(--vwb-brand);\n  transition: width 0.35s var(--vwb-ease);\n}\n\n.vwb-progress-track[data-tone='ok'] .vwb-progress-fill {\n  background: var(--vwb-ok);\n}\n\n.vwb-progress-track[data-tone='bad'] .vwb-progress-fill {\n  background: var(--vwb-bad);\n}\n\n.vwb-progress-track[data-indeterminate='true'] .vwb-progress-fill {\n  width: 36%;\n  animation: vwb-progress-slide 1.4s var(--vwb-ease) infinite;\n}\n\n@keyframes vwb-progress-slide {\n  0% {\n    transform: translateX(-100%);\n  }\n  100% {\n    transform: translateX(300%);\n  }\n}\n\n.vwb-progress-detail {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  word-break: break-all;\n}\n\n/* ── 配音页 ───────────────────────────────────────────────────────────── */\n\n.vwb-voice-progress {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 12px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-voice-progress[data-tone='ok'] {\n  border-color: color-mix(in srgb, var(--vwb-ok) 38%, transparent);\n  background: var(--vwb-ok-soft);\n}\n\n.vwb-voice-progress[data-tone='bad'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 38%, transparent);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-voice-progress-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 14px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-voice-polling {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n}\n\n.vwb-voice-progress-warn {\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n}\n\n.vwb-voice-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-voice-row {\n  display: grid;\n  grid-template-columns: 34px minmax(0, 1fr) 236px;\n  gap: 4px 12px;\n  align-items: start;\n  padding: 10px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-voice-row[data-tone='warn'] {\n  border-color: color-mix(in srgb, var(--vwb-warn) 34%, transparent);\n  background: color-mix(in srgb, var(--vwb-warn) 6%, var(--vwb-surface));\n}\n\n.vwb-voice-row[data-tone='todo'] {\n  background: var(--vwb-surface-2);\n}\n\n.vwb-voice-index {\n  padding-top: 2px;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-voice-main {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  min-width: 0;\n}\n\n.vwb-voice-line {\n  display: flex;\n  align-items: baseline;\n  gap: 8px;\n  min-width: 0;\n}\n\n.vwb-voice-text {\n  font-size: var(--vwb-fs-13);\n  line-height: 1.55;\n  word-break: break-word;\n}\n\n.vwb-voice-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-voice-duration {\n  color: var(--vwb-text);\n  font-variant-numeric: tabular-nums;\n  font-weight: 600;\n}\n\n.vwb-voice-sep {\n  opacity: 0.5;\n}\n\n.vwb-voice-side {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-end;\n  gap: 6px;\n  min-width: 0;\n}\n\n.vwb-voice-audio {\n  width: 210px;\n  max-width: 100%;\n  height: 32px;\n}\n\n.vwb-voice-audio-missing {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-voice-buttons {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: flex-end;\n  gap: 6px;\n}\n\n/* ── 时间线页 ─────────────────────────────────────────────────────────── */\n\n.vwb-tl-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-tl-list {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  margin: 0;\n  padding: 0 10px 0 0;\n  list-style: none;\n}\n\n.vwb-tl-row {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 10px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  transition:\n    border-color 0.2s var(--vwb-ease),\n    box-shadow 0.2s var(--vwb-ease);\n}\n\n.vwb-tl-row[data-active='true'] {\n  border-color: var(--vwb-brand);\n  background: color-mix(in srgb, var(--vwb-brand) 7%, var(--vwb-surface));\n  box-shadow: 0 0 0 3px var(--vwb-brand-soft);\n}\n\n.vwb-tl-row[data-silent='true'] {\n  background: var(--vwb-surface-2);\n}\n\n.vwb-tl-row[data-issue='true'] {\n  box-shadow: inset 3px 0 0 color-mix(in srgb, var(--vwb-warn) 70%, transparent);\n}\n\n.vwb-tl-row[data-active='true'][data-issue='true'] {\n  box-shadow:\n    0 0 0 3px var(--vwb-brand-soft),\n    inset 3px 0 0 var(--vwb-warn);\n}\n\n.vwb-tl-row-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n  min-width: 0;\n}\n\n.vwb-tl-index {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-tl-times {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n\n.vwb-tl-times strong {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n.vwb-tl-unit {\n  opacity: 0.7;\n}\n\n.vwb-tl-duration {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-tl-row-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  margin-left: auto;\n}\n\n.vwb-tl-playing {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-tl-noplay {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-tl-trackwrap {\n  position: relative;\n  min-width: 0;\n}\n\n.vwb-tl-track {\n  display: block;\n  width: 100%;\n  height: 44px;\n  margin: 0;\n  padding: 2px 0;\n  overflow: hidden;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-brand);\n  font: inherit;\n  cursor: pointer;\n}\n\n.vwb-tl-track:hover:not(:disabled) {\n  border-color: color-mix(in srgb, var(--vwb-brand) 46%, transparent);\n  background: color-mix(in srgb, var(--vwb-brand) 6%, var(--vwb-surface-2));\n}\n\n.vwb-tl-track:disabled {\n  cursor: not-allowed;\n  opacity: 0.65;\n}\n\n.vwb-tl-track > .vwb-tl-wave {\n  height: 100%;\n}\n\n.vwb-tl-wave {\n  display: block;\n  width: 100%;\n  height: 40px;\n  color: var(--vwb-brand);\n}\n\n.vwb-tl-wave--silent {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  background-image: repeating-linear-gradient(\n    45deg,\n    color-mix(in srgb, var(--vwb-text) 16%, transparent) 0 6px,\n    transparent 6px 13px\n  );\n}\n\n.vwb-tl-wave--empty {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n}\n\n.vwb-tl-wave-tag {\n  padding: 1px 8px;\n  border-radius: 999px;\n  background: var(--vwb-surface);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  letter-spacing: 0.04em;\n}\n\n.vwb-tl-handle {\n  position: absolute;\n  top: 50%;\n  right: -8px;\n  display: grid;\n  place-items: center;\n  width: 18px;\n  height: 34px;\n  transform: translateY(-50%);\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 48%, transparent);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface);\n  box-shadow: 0 1px 3px color-mix(in srgb, var(--vwb-text) 20%, transparent);\n  cursor: ew-resize;\n  touch-action: none;\n}\n\n.vwb-tl-handle:hover,\n.vwb-tl-handle:focus-visible {\n  border-color: var(--vwb-brand);\n  background: color-mix(in srgb, var(--vwb-brand) 12%, var(--vwb-surface));\n}\n\n.vwb-tl-handle-grip {\n  width: 6px;\n  height: 14px;\n  border-left: 2px solid var(--vwb-brand);\n  border-right: 2px solid var(--vwb-brand);\n}\n\n.vwb-tl-picture {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n}\n\n.vwb-tl-audio {\n  display: none;\n}\n\n/* ── 素材页 ───────────────────────────────────────────────────────────── */\n\n.vwb-banner--bad {\n  border-color: color-mix(in srgb, var(--vwb-bad) 36%, transparent);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-banner--bad .vwb-banner-icon {\n  background: color-mix(in srgb, var(--vwb-bad) 22%, transparent);\n  color: var(--vwb-bad);\n}\n\n.vwb-missing-chip {\n  padding: 2px 9px;\n  border: 1px dashed color-mix(in srgb, var(--vwb-bad) 46%, transparent);\n  border-radius: 999px;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-asset-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(248px, 1fr));\n  gap: 14px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-asset-card {\n  display: flex;\n  flex-direction: column;\n  overflow: hidden;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-asset-media {\n  display: grid;\n  place-items: center;\n  aspect-ratio: 16 / 10;\n  overflow: hidden;\n  border-bottom: 1px solid var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-asset-video,\n.vwb-asset-image {\n  display: block;\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n  background: var(--vwb-surface-3);\n}\n\n.vwb-asset-audio {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  gap: 8px;\n  width: 100%;\n  padding: 10px;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-asset-audio-el {\n  width: min(100%, 216px);\n  height: 32px;\n}\n\n.vwb-asset-broken {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  width: 100%;\n  height: 100%;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  text-align: center;\n  background-image: repeating-linear-gradient(\n    45deg,\n    color-mix(in srgb, var(--vwb-text) 7%, transparent) 0 8px,\n    transparent 8px 16px\n  );\n}\n\n.vwb-asset-meta {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n  padding: 10px 12px 12px;\n}\n\n.vwb-asset-title-row {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.vwb-asset-id {\n  overflow: hidden;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-asset-meta-row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  min-width: 0;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-asset-rel {\n  overflow: hidden;\n}\n\n.vwb-asset-rel > .vwb-mono {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-asset-sep {\n  opacity: 0.5;\n}\n\n.vwb-asset-actions {\n  display: flex;\n  justify-content: flex-end;\n  margin-top: 2px;\n}\n\n.vwb-check-list {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  margin: 8px 0 0;\n  padding: 0;\n  list-style: none;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-check-list li {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  padding: 3px 0;\n  border-bottom: 1px dashed var(--vwb-hairline);\n  color: var(--vwb-text-dim);\n}\n\n.vwb-check-list li:last-child {\n  border-bottom: 0;\n}\n\n/* ── W4 响应式（按容器宽度） ──────────────────────────────────────────── */\n\n@container (max-width: 920px) {\n  .vwb-voice-row {\n    grid-template-columns: 30px minmax(0, 1fr);\n  }\n\n  .vwb-voice-side {\n    grid-column: 2;\n    flex-direction: row;\n    flex-wrap: wrap;\n    align-items: center;\n    justify-content: flex-start;\n  }\n\n  .vwb-voice-buttons {\n    justify-content: flex-start;\n  }\n}\n\n@container (max-width: 620px) {\n  .vwb-asset-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-tl-row-actions {\n    margin-left: 0;\n  }\n\n  .vwb-tl-handle {\n    right: -7px;\n    width: 16px;\n  }\n\n  .vwb-voice-audio {\n    width: 100%;\n  }\n}\n\n/* ── W4：右栏媒体预览（宿主侧组件 MediaPreviewTab 用） ───────────────── */\n.vwb-media-preview {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  height: 100%;\n  padding: 12px 14px;\n  box-sizing: border-box;\n  color: var(--vwb-text);\n}\n\n.vwb-media-preview-head {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n}\n\n.vwb-media-preview-title {\n  flex: 1;\n  min-width: 0;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-media-preview-body {\n  flex: 1;\n  min-height: 0;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  background: var(--vwb-surface);\n  border: 1px solid var(--vwb-border);\n  border-radius: var(--vwb-radius-xs);\n  padding: 10px;\n  overflow: auto;\n}\n\n.vwb-media-video {\n  max-width: 100%;\n  max-height: 100%;\n  border-radius: var(--vwb-radius-xs);\n  background: #000;\n}\n\n.vwb-media-image {\n  max-width: 100%;\n  max-height: 100%;\n  border-radius: var(--vwb-radius-xs);\n  object-fit: contain;\n}\n\n.vwb-media-audio {\n  width: 100%;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  align-items: center;\n}\n\n.vwb-media-audio-name {\n  font-size: var(--vwb-fs-13);\n  color: var(--vwb-text-dim);\n  word-break: break-all;\n  text-align: center;\n}\n\n.vwb-media-audio audio {\n  width: 100%;\n}\n\n.vwb-media-preview-foot {\n  font-size: var(--vwb-fs-12);\n  color: var(--vwb-text-dim);\n  word-break: break-all;\n}\n\n.vwb-media-empty {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 24px 18px;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-media-empty-title {\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  color: var(--vwb-text);\n}\n\n.vwb-media-empty-body {\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n/* ── W4：页内媒体预览浮层（右栏不可用时的兜底） ─────────────────────── */\n.vwb-media-overlay {\n  position: fixed;\n  inset: 0;\n  z-index: 60;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  padding: 24px;\n  background: rgba(0, 0, 0, .45);\n}\n\n.vwb-media-overlay-card {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  width: min(880px, 100%);\n  max-height: 86vh;\n  padding: 14px;\n  box-sizing: border-box;\n  border-radius: var(--vwb-radius-sm);\n  border: 1px solid var(--vwb-border);\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n  box-shadow: 0 18px 48px rgba(0, 0, 0, .45);\n}\n\n.vwb-media-overlay-head {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 0;\n}\n\n.vwb-media-overlay-title {\n  flex: 1;\n  min-width: 0;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-media-overlay-body {\n  flex: 1;\n  min-height: 0;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  background: var(--vwb-bg);\n  border: 1px solid var(--vwb-border);\n  border-radius: var(--vwb-radius-xs);\n  padding: 10px;\n  overflow: auto;\n}\n\n.vwb-media-overlay-foot {\n  font-size: var(--vwb-fs-12);\n  color: var(--vwb-text-dim);\n  word-break: break-all;\n}\n\n.vwb-media-audio-player {\n  width: 100%;\n}\n\n/* ── W5：成片页（播放区 / 指标 / 占位横幅） ─────────────────────────────── */\n\n.vwb-metric-value strong[data-tone='bad'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-metric-value strong[data-tone='todo'] {\n  color: var(--vwb-text);\n}\n\n.vwb-final-banner {\n  align-items: flex-start;\n}\n\n.vwb-final-banner .vwb-banner-icon {\n  margin-top: 1px;\n}\n\n.vwb-final-banner-note {\n  flex-basis: 100%;\n  padding-left: 34px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-final-stage {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  min-height: 240px;\n  padding: 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-final-video {\n  width: 100%;\n  max-height: 540px;\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-3);\n  outline: none;\n}\n\n.vwb-final-missing {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  width: 100%;\n  min-height: 220px;\n  padding: 24px 18px;\n  border: 1px dashed var(--vwb-hairline-strong);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  color: var(--vwb-text-dim);\n  text-align: center;\n}\n\n.vwb-final-missing--sheet {\n  min-height: 160px;\n}\n\n.vwb-final-missing-title {\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-final-missing-text {\n  max-width: 520px;\n  font-size: var(--vwb-fs-12);\n  line-height: 1.65;\n}\n\n.vwb-final-meta {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px 18px;\n  padding: 2px 2px 0;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-final-meta-item {\n  display: inline-flex;\n  align-items: baseline;\n  gap: 6px;\n  min-width: 0;\n}\n\n.vwb-final-meta-item--warn {\n  color: var(--vwb-warn);\n}\n\n.vwb-final-meta-key {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  letter-spacing: 0.03em;\n  white-space: nowrap;\n}\n\n.vwb-final-meta-item .vwb-mono {\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n  max-width: 420px;\n}\n\n.vwb-final-sheet-img {\n  width: 100%;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-final-sheet-note {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n/* ── W5：质检表 ───────────────────────────────────────────────────────── */\n\n.vwb-qc-head-right {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n}\n\n.vwb-qc-verdict {\n  padding: 2px 9px;\n  border-radius: 999px;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.vwb-qc-verdict[data-tone='ok'] {\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-qc-verdict[data-tone='bad'] {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-qc-verdict[data-tone='todo'] {\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n}\n\n.vwb-qc-empty {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.65;\n}\n\n.vwb-qc-summary {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 4px 16px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-qc-summary strong {\n  font-size: var(--vwb-fs-14);\n  font-variant-numeric: tabular-nums;\n}\n\n.vwb-qc-summary strong[data-tone='ok'] {\n  color: var(--vwb-ok);\n}\n\n.vwb-qc-summary strong[data-tone='warn'] {\n  color: var(--vwb-warn);\n}\n\n.vwb-qc-summary strong[data-tone='bad'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-qc-bad {\n  color: var(--vwb-bad);\n  font-weight: 600;\n}\n\n.vwb-qc-warn {\n  color: var(--vwb-warn);\n  font-weight: 600;\n}\n\n.vwb-qc-scroll {\n  max-height: 460px;\n  overflow: auto;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n}\n\n.vwb-qc-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-qc-table th {\n  position: sticky;\n  top: 0;\n  z-index: 1;\n  padding: 7px 10px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  letter-spacing: 0.03em;\n  text-align: left;\n  white-space: nowrap;\n}\n\n.vwb-qc-table td {\n  padding: 6px 10px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  vertical-align: top;\n}\n\n.vwb-qc-row:last-child td {\n  border-bottom: 0;\n}\n\n.vwb-qc-row[data-tone='bad'] {\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-qc-row[data-tone='warn'] {\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-qc-item {\n  min-width: 200px;\n}\n\n.vwb-qc-label {\n  display: block;\n  font-weight: 500;\n  line-height: 1.45;\n  overflow-wrap: anywhere;\n}\n\n.vwb-qc-row[data-tone='bad'] .vwb-qc-label {\n  color: var(--vwb-bad);\n}\n\n.vwb-qc-row[data-tone='warn'] .vwb-qc-label {\n  color: var(--vwb-warn);\n}\n\n.vwb-qc-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  margin-top: 2px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  overflow-wrap: anywhere;\n}\n\n.vwb-qc-expected,\n.vwb-qc-actual {\n  max-width: 260px;\n  color: var(--vwb-text-dim);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-qc-row[data-tone='bad'] .vwb-qc-actual {\n  color: var(--vwb-bad);\n}\n\n.vwb-qc-row[data-tone='warn'] .vwb-qc-actual {\n  color: var(--vwb-warn);\n}\n\n.vwb-qc-result {\n  width: 52px;\n  text-align: center;\n  white-space: nowrap;\n}\n\n.vwb-qc-mark {\n  display: inline-block;\n  font-size: var(--vwb-fs-13);\n  line-height: 1;\n}\n\n.vwb-qc-legend {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 14px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-qc-legend [data-tone='ok'] {\n  color: var(--vwb-ok);\n}\n\n.vwb-qc-legend [data-tone='warn'] {\n  color: var(--vwb-warn);\n}\n\n.vwb-qc-legend [data-tone='bad'] {\n  color: var(--vwb-bad);\n}\n\n/* ── W5：渲染队列面板 ─────────────────────────────────────────────────── */\n\n.vwb-queue-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n\n.vwb-queue-note {\n  margin-left: auto;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-queue-error {\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.vwb-queue-warn {\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-queue-live {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-queue-live[data-tone='ok'] {\n  border-left-color: var(--vwb-ok);\n}\n\n.vwb-queue-live[data-tone='bad'] {\n  border-left-color: var(--vwb-bad);\n}\n\n.vwb-queue-live-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-queue-live-label {\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.vwb-queue-polling {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-queue-live-meta {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px 14px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-queue-tail {\n  overflow-wrap: anywhere;\n}\n\n.vwb-queue-recent {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.vwb-queue-recent-head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-queue-empty {\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-queue-list {\n  display: flex;\n  flex-direction: column;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-queue-item {\n  display: grid;\n  grid-template-columns: 46px minmax(0, 1fr) 46px auto;\n  gap: 10px;\n  align-items: center;\n  padding: 7px 0;\n  border-bottom: 1px solid var(--vwb-hairline);\n}\n\n.vwb-queue-item:last-child {\n  border-bottom: 0;\n}\n\n.vwb-queue-item[data-active='true'] {\n  padding-left: 8px;\n  margin-left: -8px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-brand-soft);\n}\n\n.vwb-queue-seq {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-queue-item-main {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.vwb-queue-item-label {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n  overflow-wrap: anywhere;\n}\n\n.vwb-queue-item-line {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  overflow-wrap: anywhere;\n}\n\n.vwb-queue-pct {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  text-align: right;\n}\n\n/* ── W5：版本历史 ─────────────────────────────────────────────────────── */\n\n.vwb-ver-layout {\n  display: grid;\n  grid-template-columns: minmax(220px, 280px) minmax(0, 1fr);\n  gap: 14px;\n  align-items: start;\n}\n\n@media (max-width: 900px) {\n  .vwb-ver-layout {\n    grid-template-columns: minmax(0, 1fr);\n  }\n}\n\n.vwb-ver-stages {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-ver-stage {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  width: 100%;\n  padding: 9px 10px;\n  border: 1px solid transparent;\n  border-radius: var(--vwb-radius-sm);\n  background: transparent;\n  color: var(--vwb-text);\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n}\n\n.vwb-ver-stage:hover {\n  background: var(--vwb-surface-2);\n}\n\n.vwb-ver-stage[data-active='true'] {\n  border-color: color-mix(in srgb, var(--vwb-brand) 38%, transparent);\n  background: var(--vwb-brand-soft);\n}\n\n.vwb-ver-stage-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  min-width: 0;\n}\n\n.vwb-ver-stage-title {\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-ver-stage-meta {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-ver-sep {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-ver-stage-gate {\n  margin-left: 6px;\n  padding: 0 5px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-ver-main {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  padding: 12px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-ver-main-head {\n  display: flex;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 10px;\n}\n\n.vwb-ver-main-title {\n  display: inline-flex;\n  align-items: baseline;\n  gap: 8px;\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n}\n\n.vwb-ver-scroll {\n  overflow: auto;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n}\n\n.vwb-ver-table {\n  width: 100%;\n  min-width: 620px;\n  border-collapse: collapse;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-ver-table th {\n  padding: 7px 10px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  letter-spacing: 0.03em;\n  text-align: left;\n  white-space: nowrap;\n}\n\n.vwb-ver-table td {\n  padding: 7px 10px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  vertical-align: middle;\n}\n\n.vwb-ver-row:last-child td,\n.vwb-ver-row[data-current='true'] td {\n  border-bottom: 1px solid var(--vwb-hairline);\n}\n\n.vwb-ver-table tbody tr:last-child td {\n  border-bottom: 0;\n}\n\n.vwb-ver-row[data-current='true'] td {\n  background: color-mix(in srgb, var(--vwb-ok) 7%, transparent);\n}\n\n.vwb-ver-row[data-current='true'] td:first-child {\n  box-shadow: inset 3px 0 0 var(--vwb-ok);\n}\n\n.vwb-ver-idcell {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  white-space: nowrap;\n}\n\n.vwb-ver-id {\n  padding: 1px 6px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  cursor: pointer;\n}\n\n.vwb-ver-id:hover {\n  border-color: var(--vwb-hairline-strong);\n  background: var(--vwb-surface-3);\n}\n\n.vwb-ver-time {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n.vwb-ver-note {\n  color: var(--vwb-text-dim);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-ver-num {\n  font-family: var(--vwb-mono);\n  font-variant-numeric: tabular-nums;\n  white-space: nowrap;\n}\n\n.vwb-ver-action {\n  white-space: nowrap;\n}\n\n.vwb-ver-current-note {\n  color: var(--vwb-ok);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-ver-detail td {\n  padding: 6px 12px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-ver-hist-empty {\n  font-size: var(--vwb-fs-12);\n  line-height: 1.65;\n}\n\n/* ── W5：质检问题清单（不通过的项置顶，避免被滚动区藏住） ─────────────── */\n\n.vwb-qc-issues {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  margin: 0;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n  list-style: none;\n}\n\n.vwb-qc-issues li {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 6px;\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n}\n\n.vwb-qc-issues li[data-tone='bad'] .vwb-qc-issue-label {\n  color: var(--vwb-bad);\n  font-weight: 600;\n}\n\n.vwb-qc-issues li[data-tone='warn'] .vwb-qc-issue-label {\n  color: var(--vwb-warn);\n  font-weight: 600;\n}\n\n.vwb-qc-issue-label {\n  font-weight: 600;\n}\n\n.vwb-qc-issue-detail {\n  color: var(--vwb-text-dim);\n  overflow-wrap: anywhere;\n}\n\n.vwb-final-sheet-open {\n  display: block;\n  width: 100%;\n  padding: 0;\n  border: 0;\n  border-radius: var(--vwb-radius-sm);\n  background: transparent;\n  cursor: zoom-in;\n}\n\n.vwb-final-sheet-open:disabled {\n  cursor: default;\n}\n\n.vwb-final-sheet-open .vwb-final-sheet-img {\n  display: block;\n}\n\n/* ── W6：版本清理 / run 素材导入 / 队列取消 ───────────────────────────── */\n\n.vwb-dialog-text {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.65;\n}\n\n.vwb-dialog-error {\n  margin-top: 4px;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n/* 清理旧版本：数字输入 + 预览清单 */\n.vwb-prune-form {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n\n.vwb-prune-keep {\n  flex: none;\n  width: 88px;\n  text-align: center;\n  font-family: var(--vwb-mono);\n}\n\n.vwb-prune-unit {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-prune-plan {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-prune-plan-head {\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  line-height: 1.5;\n}\n\n.vwb-prune-stages {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-prune-stage {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 4px 8px;\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n.vwb-prune-stage-title {\n  flex: none;\n  font-weight: 600;\n}\n\n.vwb-prune-stage-del {\n  color: var(--vwb-bad);\n  overflow-wrap: anywhere;\n}\n\n.vwb-prune-stage-none {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-prune-note {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n/* 素材页：已导入真画面 chip + 导入进度 */\n.vwb-run-line {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n  margin-top: 6px;\n}\n\n.vwb-run-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n}\n\n.vwb-import-progress {\n  display: flex;\n  align-items: center;\n  gap: 6px;\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n/* 队列：取消按钮 + 取消后的黄色状态 */\n.vwb-queue-item-tail {\n  display: inline-flex;\n  align-items: center;\n  justify-self: end;\n  gap: 6px;\n}\n\n.vwb-queue-cancel {\n  padding: 2px 8px;\n  border-radius: var(--vwb-radius-xs);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-queue-live[data-tone='warn'] {\n  border-left-color: var(--vwb-warn);\n}\n\n/* W6：渲染队列里的「用导入的真画面渲染」勾选 */\n.vwb-queue-picture {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: var(--vwb-fs-12);\n  color: var(--vwb-text-dim);\n  user-select: none;\n}\n.vwb-queue-picture input {\n  width: 14px;\n  height: 14px;\n  accent-color: var(--vwb-brand);\n}\n\n/* ── W8：素材单状态条（素材页 04）───────────────────────────────────────── */\n\n.vwb-spec-bar {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-spec-bar-main {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 12px;\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-spec-version {\n  font-weight: 600;\n  font-family: var(--vwb-mono);\n}\n\n.vwb-spec-review {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  overflow-wrap: anywhere;\n}\n\n.vwb-spec-review[data-state='seen'] {\n  color: var(--vwb-ok);\n}\n\n.vwb-spec-review[data-state='missing'] {\n  color: var(--vwb-warn);\n}\n\n.vwb-spec-review[data-state='empty'] {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-spec-loading {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-spec-counts {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px 12px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-spec-counts [data-over='true'] {\n  color: var(--vwb-bad);\n  font-weight: 600;\n}\n\n.vwb-spec-counts .vwb-btn {\n  margin-left: auto;\n}\n\n.vwb-spec-missing {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-spec-missing li {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  padding: 2px 8px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: var(--vwb-surface);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-spec-missing-tag {\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n}\n\n/* ── W8：任务日志折叠块 + 重试（队列 P0-1）─────────────────────────────── */\n\n.vwb-joblog {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  grid-column: 1 / -1;\n}\n\n.vwb-joblog-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 8px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-joblog-reason {\n  display: inline-flex;\n  align-items: flex-start;\n  gap: 5px;\n  flex: 1 1 220px;\n  min-width: 0;\n  color: var(--vwb-bad);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.vwb-joblog-reason svg {\n  flex: none;\n  margin-top: 2px;\n}\n\n.vwb-joblog-reason--dim {\n  color: var(--vwb-text-dim);\n}\n\n/* 取消：黄色「已取消」，不跟失败的红字混在一起 */\n.vwb-joblog[data-tone='warn'] .vwb-joblog-reason {\n  color: var(--vwb-warn);\n}\n\n.vwb-joblog[data-tone='warn'] .vwb-joblog-toggle {\n  border-color: color-mix(in srgb, var(--vwb-warn) 45%, var(--vwb-hairline));\n  color: var(--vwb-warn);\n}\n\n.vwb-joblog-toggle,\n.vwb-joblog-retry {\n  padding: 2px 8px;\n  border-radius: var(--vwb-radius-xs);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-joblog-body {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface);\n}\n\n.vwb-joblog-section {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  min-width: 0;\n}\n\n.vwb-joblog-label {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-joblog-pre {\n  margin: 0;\n  padding: 6px 8px;\n  max-height: 220px;\n  overflow: auto;\n  border-radius: var(--vwb-radius-xs);\n  background: color-mix(in srgb, var(--vwb-text-dim) 10%, transparent);\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-joblog--live {\n  padding-top: 2px;\n}\n\n/* 失败/取消条目在 recent 列表里不再共用同一片红 */\n.vwb-queue-item[data-status='cancelled'] .vwb-queue-item-line,\n.vwb-queue-item[data-status='cancelled'] .vwb-queue-pct {\n  color: var(--vwb-warn);\n}\n\n.vwb-queue-item[data-status='failed'] .vwb-queue-item-line,\n.vwb-queue-item[data-status='failed'] .vwb-queue-pct {\n  color: var(--vwb-bad);\n}\n\n/* 取消态的进度条：黄色，不用红色（取消不是失败） */\n.vwb-progress-track[data-tone='warn'] .vwb-progress-fill {\n  background: var(--vwb-warn);\n}\n\n/* ── W8：渲染前置三步流程条（成片页 P0-2）───────────────────────────────── */\n\n.vwb-render-flow {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  border-left: 3px solid var(--vwb-brand);\n}\n\n.vwb-flow {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.vwb-flow-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 4px 10px;\n}\n\n.vwb-flow-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  margin: 0;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-flow-sub {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-flow-steps {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-flow-step {\n  display: grid;\n  grid-template-columns: 22px minmax(0, 1fr) auto;\n  align-items: center;\n  gap: 8px;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-flow-step[data-done='true'] {\n  border-color: color-mix(in srgb, var(--vwb-ok) 40%, var(--vwb-hairline));\n}\n\n.vwb-flow-index {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  width: 20px;\n  height: 20px;\n  border-radius: 999px;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-flow-step[data-done='true'] .vwb-flow-index {\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-flow-main {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.vwb-flow-step-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-flow-step-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-flow-note {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n/* 从已导入视频抽帧那一排 */\n.vwb-flowsheet-extra {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 8px;\n  padding-top: 8px;\n  border-top: 1px dashed var(--vwb-hairline);\n}\n\n.vwb-flowsheet-label {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-flowsheet-video {\n  flex: 1 1 260px;\n  min-width: 180px;\n}\n\n.vwb-flowsheet-times {\n  flex: 0 1 180px;\n  min-width: 120px;\n}\n\n.vwb-flowsheet-result {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-start;\n  gap: 10px;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-flowsheet-img {\n  width: 240px;\n  max-width: 100%;\n  border-radius: var(--vwb-radius-xs);\n  border: 1px solid var(--vwb-hairline);\n  background: #000;\n}\n\n.vwb-flowsheet-missing {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 4px;\n  width: 240px;\n  min-height: 96px;\n  border: 1px dashed var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-flowsheet-meta {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  flex: 1 1 240px;\n  min-width: 0;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.vwb-flowsheet-title {\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n/* 渲染被闸门挡住时的黄条 + 一键补前置 */\n.vwb-queue-gate {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n  padding: 8px 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-warn) 45%, var(--vwb-hairline));\n  border-left: 3px solid var(--vwb-warn);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-warn-soft);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n.vwb-queue-gate-icon {\n  display: inline-flex;\n  color: var(--vwb-warn);\n}\n\n.vwb-queue-gate-text {\n  flex: 1 1 260px;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n\n/* ── W8：从渲染机导入 RGB-alpha 素材（素材页）──────────────────────────── */\n\n.vwb-pose {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-pose-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n}\n\n.vwb-pose-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  margin: 0;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-pose-state {\n  margin-right: auto;\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: var(--vwb-surface);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-pose-state[data-exists='true'] {\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-pose-hint {\n  margin: 0;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-pose-target {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px 10px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.vwb-pose-target .vwb-btn {\n  margin-left: auto;\n}\n\n.vwb-pose-form {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));\n  gap: 8px 12px;\n}\n\n.vwb-pose-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px 10px;\n}\n\n.vwb-pose-progress {\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n}\n\n.vwb-pose-report {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-pose-report-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  justify-content: space-between;\n  gap: 4px 10px;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-pose-source {\n  margin: 0;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.vwb-pose-table-wrap {\n  overflow-x: auto;\n}\n\n.vwb-pose-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pose-table th,\n.vwb-pose-table td {\n  padding: 4px 8px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  text-align: left;\n  white-space: nowrap;\n}\n\n.vwb-pose-table thead th {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-pose-table tbody th {\n  font-weight: 600;\n}\n\n.vwb-pose-slot {\n  margin-left: 6px;\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n}\n\n/* ── W8：PoseHub 动作库（素材页浏览 / 搜索 / 导入）──────────────────────── */\n\n.vwb-posehub {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-posehub-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n}\n\n.vwb-posehub-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  margin: 0;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-posehub-readonly {\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: var(--vwb-surface);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-posehub-head-hint {\n  margin-left: auto;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-posehub-hint {\n  margin: 0;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-posehub-toolbar {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 8px;\n}\n\n.vwb-posehub-toolbar .vwb-input {\n  width: auto;\n  flex: 1 1 240px;\n  min-width: 160px;\n  padding: 6px 9px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-posehub-toolbar .vwb-input--mono {\n  flex: 0 1 140px;\n  min-width: 110px;\n}\n\n.vwb-posehub-toolbar .vwb-btn {\n  flex: none;\n}\n\n.vwb-posehub-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px 6px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-posehub-meta .vwb-mono {\n  color: var(--vwb-text);\n}\n\n.vwb-posehub-pinned,\n.vwb-posehub-unpinned {\n  padding: 1px 8px;\n  border-radius: 999px;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-posehub-pinned {\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-posehub-unpinned {\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n}\n\n.vwb-posehub-meta-sub {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-posehub-loading {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  margin: 0;\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-posehub-empty {\n  margin: 0;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-posehub-table-wrap {\n  max-height: 360px;\n  overflow: auto;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-posehub-table-wrap:focus-visible {\n  outline: 2px solid var(--vwb-brand);\n  outline-offset: 2px;\n}\n\n.vwb-posehub-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-posehub-table th,\n.vwb-posehub-table td {\n  padding: 6px 9px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  text-align: left;\n  vertical-align: middle;\n  white-space: nowrap;\n}\n\n.vwb-posehub-table thead th {\n  position: sticky;\n  top: 0;\n  z-index: 1;\n  background: var(--vwb-surface);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-posehub-table tbody th {\n  font-weight: 600;\n}\n\n.vwb-posehub-table tbody tr[data-open='true'] > th,\n.vwb-posehub-table tbody tr[data-open='true'] > td {\n  background: var(--vwb-brand-soft);\n}\n\n.vwb-posehub-table tbody tr:last-child > th,\n.vwb-posehub-table tbody tr:last-child > td {\n  border-bottom: none;\n}\n\n.vwb-posehub-table .vwb-btn {\n  white-space: nowrap;\n}\n\n.vwb-posehub-params-row > td {\n  padding: 10px 12px;\n  background: color-mix(in srgb, var(--vwb-brand) 5%, var(--vwb-surface));\n  white-space: normal;\n}\n\n.vwb-posehub-params {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.vwb-posehub-param-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));\n  gap: 8px 10px;\n}\n\n.vwb-posehub-param {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  min-width: 0;\n}\n\n.vwb-posehub-param--wide {\n  grid-column: 1 / -1;\n}\n\n.vwb-posehub-param-label {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-posehub-param .vwb-input {\n  padding: 6px 9px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-posehub-param-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px 10px;\n}\n\n.vwb-posehub-param-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n.vwb-posehub-result {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  padding: 8px 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-ok) 40%, var(--vwb-hairline));\n  border-left: 3px solid var(--vwb-ok);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-ok-soft);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-posehub-result-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n  color: var(--vwb-ok);\n  font-weight: 600;\n}\n\n.vwb-posehub-result-pack {\n  margin-left: auto;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n}\n\n.vwb-posehub-result-line {\n  color: var(--vwb-text-dim);\n  overflow-wrap: anywhere;\n}\n\n.vwb-posehub-result-line strong {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n/* ── W8：模板渲染卡（TEMPLATE 逐帧渲画面 + 烧我们自己的字幕）──────────────── */\n\n.vwb-template-render {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  border-left: 3px solid var(--vwb-brand);\n}\n\n.vwb-template-render-note {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n  overflow-wrap: anywhere;\n}\n\n.vwb-template-render-note code {\n  padding: 1px 4px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-template-render-job {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px 8px;\n  padding: 6px 9px;\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 38%, var(--vwb-hairline));\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-brand-soft);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.vwb-template-render-job strong {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n\n/* ── W8-fix2：EP.103 界面问题修复的新元素的样式（只追加） ───────────────── */\n\n/* #6 队列头部「每 2 s 自动刷新」标记 */\n.vwb-queue-auto {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  margin-left: 6px;\n  padding: 2px 8px;\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 32%, transparent);\n  border-radius: 999px;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n/* #4 配音页「正在配音…」状态条 */\n.vwb-voice-running {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  padding: 8px 12px;\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 34%, transparent);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n  line-height: 1.55;\n}\n\n/* #7 成片页「配音已更新，已按新配音重排画面」黄条 */\n.vwb-final-recomposed {\n  align-items: flex-start;\n  border-color: color-mix(in srgb, var(--vwb-warn) 55%, var(--vwb-hairline));\n  background: color-mix(in srgb, var(--vwb-warn) 22%, transparent);\n}\n\n.vwb-final-recomposed .vwb-banner-icon {\n  margin-top: 1px;\n  background: color-mix(in srgb, var(--vwb-warn) 30%, transparent);\n  color: var(--vwb-warn);\n}\n\n.vwb-final-recomposed .vwb-banner-text {\n  flex: 1;\n  min-width: 240px;\n  color: var(--vwb-text);\n}\n\n.vwb-final-recomposed-dismiss {\n  margin-left: auto;\n  flex: none;\n}\n\n/* #10 成片完整路径 + 复制路径 */\n.vwb-final-meta-item--path {\n  flex-basis: 100%;\n}\n\n.vwb-final-path {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.vwb-final-path code {\n  padding: 2px 6px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-12);\n  overflow-wrap: anywhere;\n}\n\n.vwb-final-copy {\n  flex: none;\n}\n\n/* #10 路径要完整显示，不跟着 .vwb-final-meta-item .vwb-mono 的 420px 省略号走 */\n.vwb-final-meta-item--path .vwb-mono {\n  max-width: none;\n  overflow: visible;\n  text-overflow: clip;\n  white-space: normal;\n  overflow-wrap: anywhere;\n  word-break: break-all;\n}\n\n/* ── W8 第二轮：按模板新建 / 模板段落校验 / 过期提示 ────────────────────── */\n\n/* 新建向导 · 选模板一步 */\n.vwb-tpl-src-row {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n\n.vwb-tpl-src-row .vwb-input {\n  flex: 1 1 320px;\n  min-width: 0;\n}\n\n.vwb-tpl-preview {\n  grid-column: 1 / -1;\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 11px 13px;\n  border: 1px dashed color-mix(in srgb, var(--vwb-brand) 40%, transparent);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-brand-soft);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-tpl-preview--empty {\n  flex-direction: row;\n  align-items: center;\n  gap: 8px;\n  border-color: color-mix(in srgb, var(--vwb-warn) 45%, transparent);\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-text);\n}\n\n.vwb-tpl-summary {\n  margin: 0;\n  color: var(--vwb-text);\n}\n\n.vwb-tpl-inline {\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  color: var(--vwb-text-dim);\n  overflow-wrap: anywhere;\n}\n\n.vwb-tpl-note {\n  margin: 0;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n/* 文案页 · 顶部模板段落提示 */\n.vwb-copy-template {\n  align-items: flex-start;\n}\n\n.vwb-copy-template .vwb-banner-text {\n  flex: 1;\n  min-width: 260px;\n  line-height: 1.65;\n}\n\n.vwb-copy-template-keys {\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  color: var(--vwb-text-dim);\n  overflow-wrap: anywhere;\n}\n\n/* 文案页 · copy 回到「待开哥确认」/ 模板未知键提示 */\n.vwb-copy-gate {\n  border-color: color-mix(in srgb, var(--vwb-warn) 55%, var(--vwb-hairline));\n  background: color-mix(in srgb, var(--vwb-warn) 20%, transparent);\n  align-items: flex-start;\n}\n\n.vwb-copy-gate .vwb-banner-text,\n.vwb-copy-unknown .vwb-banner-text {\n  flex: 1;\n  min-width: 220px;\n  line-height: 1.65;\n}\n\n.vwb-copy-unknown {\n  border-color: color-mix(in srgb, var(--vwb-bad) 45%, var(--vwb-hairline));\n  background: color-mix(in srgb, var(--vwb-bad) 12%, transparent);\n  align-items: flex-start;\n}\n\n/* 文案页 · 段落键下拉 + 中文段名 + 待填 */\n.vwb-line-keypick {\n  display: inline-flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  min-width: 0;\n}\n\n.vwb-select--sm {\n  padding: 3px 7px;\n  min-height: 24px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-line-key-select {\n  max-width: 230px;\n}\n\n.vwb-line-scene-name {\n  padding: 1px 8px;\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 34%, transparent);\n  border-radius: 999px;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.vwb-line-scene-name[data-tone='bad'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 45%, transparent);\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-line-scene-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-line-todo {\n  padding: 1px 8px;\n  border: 1px dashed color-mix(in srgb, var(--vwb-warn) 55%, transparent);\n  border-radius: 999px;\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.vwb-line[data-key-unknown='true'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 40%, var(--vwb-hairline));\n}\n\n/* 过期阶段的按钮高亮（黄圈 + 顶部小三角），按钮内容不变 */\n.vwb-btn--stale[data-stale='true'],\n.vwb-btn[data-stale='true'] {\n  border-color: color-mix(in srgb, var(--vwb-warn) 70%, transparent);\n  box-shadow: 0 0 0 2px color-mix(in srgb, var(--vwb-warn) 26%, transparent);\n}\n\n.vwb-btn--primary[data-stale='true'] {\n  box-shadow:\n    0 0 0 2px color-mix(in srgb, var(--vwb-warn) 34%, transparent),\n    0 6px 18px -10px color-mix(in srgb, var(--vwb-warn) 60%, transparent);\n}\n\n/* 配音页 · voice 阶段过期黄条 */\n.vwb-voice-stale {\n  border-color: color-mix(in srgb, var(--vwb-warn) 58%, var(--vwb-hairline));\n  background: color-mix(in srgb, var(--vwb-warn) 20%, transparent);\n  align-items: flex-start;\n}\n\n.vwb-voice-stale .vwb-banner-text {\n  flex: 1;\n  min-width: 240px;\n  line-height: 1.65;\n}\n\n.vwb-voice-stale .vwb-btn {\n  flex: none;\n}\n\n/* 成片页 · 上游改过（timeline / compose / render / qc 过期）黄条 */\n.vwb-final-stale {\n  border-color: color-mix(in srgb, var(--vwb-warn) 58%, var(--vwb-hairline));\n  background: color-mix(in srgb, var(--vwb-warn) 20%, transparent);\n  align-items: flex-start;\n}\n\n.vwb-final-stale .vwb-banner-text {\n  flex: 1;\n  min-width: 240px;\n  color: var(--vwb-text);\n  line-height: 1.65;\n}\n\n.vwb-final-stale-actions {\n  display: inline-flex;\n  flex-wrap: wrap;\n  gap: 6px;\n  flex: none;\n}\n\n/* 成片页 · 模板渲染 400：message 原样显示成红条（多行可展开） */\n.vwb-template-error {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  margin-top: 10px;\n  padding: 10px 13px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 50%, transparent);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-template-error-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 7px;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-13);\n}\n\n.vwb-template-error-detail {\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-template-error-detail > summary {\n  cursor: pointer;\n  color: var(--vwb-bad);\n  font-weight: 600;\n  line-height: 1.6;\n}\n\n.vwb-template-error-text {\n  margin: 6px 0 0;\n  padding: 10px 12px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 26%, transparent);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.7;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n  max-height: 320px;\n  overflow: auto;\n}\n\n/* 渲染前置流程条：过期步骤的角标 + 高亮 */\n.vwb-flow-step[data-stale='true'] .vwb-flow-index {\n  border-color: color-mix(in srgb, var(--vwb-warn) 65%, transparent);\n  color: var(--vwb-warn);\n}\n\n/* ══ W9 流水线页（#/p/<slug>/pipeline）══════════════════════════════════ */\n\n.vwb-pipe {\n  gap: 14px;\n}\n\n/* 顶部汇总：14 站各状态计数 + 刷新 */\n.vwb-pipe-summary {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 10px 18px;\n  padding: 10px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-pipe-counts {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 6px;\n}\n\n.vwb-pipe-count {\n  display: inline-flex;\n  align-items: baseline;\n  gap: 5px;\n  padding: 2px 9px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.7;\n}\n\n.vwb-pipe-count-num {\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-pipe-count[data-tone='ok'] {\n  border-color: color-mix(in srgb, var(--vwb-ok) 40%, var(--vwb-hairline));\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-pipe-count[data-tone='run'] {\n  border-color: color-mix(in srgb, var(--vwb-brand) 40%, var(--vwb-hairline));\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-pipe-count[data-tone='warn'] {\n  border-color: color-mix(in srgb, var(--vwb-warn) 40%, var(--vwb-hairline));\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n}\n\n.vwb-pipe-count[data-tone='bad'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 40%, var(--vwb-hairline));\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-pipe-total {\n  margin-left: auto;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n/* 14 站纵向列表 */\n.vwb-pipe-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-pipe-skel {\n  height: 46px;\n  border-radius: var(--vwb-radius-sm);\n}\n\n.vwb-pipe-row {\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  overflow: hidden;\n  transition: border-color 0.16s var(--vwb-ease);\n}\n\n.vwb-pipe-row[data-open='true'] {\n  border-color: color-mix(in srgb, var(--vwb-brand) 48%, var(--vwb-hairline));\n}\n\n/* 过期：整行黄底（行头也黄）+ 一行原因 */\n.vwb-pipe-row[data-status='expired'] {\n  border-color: color-mix(in srgb, var(--vwb-warn) 48%, var(--vwb-hairline));\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-pipe-rowhead {\n  display: grid;\n  grid-template-columns:\n    26px 42px minmax(120px, 1.2fr) auto 62px minmax(72px, 0.9fr)\n    minmax(120px, 1.1fr) minmax(84px, 0.7fr) 16px;\n  align-items: center;\n  gap: 8px;\n  width: 100%;\n  padding: 10px 12px;\n  border: 0;\n  background: transparent;\n  color: inherit;\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n}\n\n.vwb-pipe-rowhead:hover {\n  background: color-mix(in srgb, var(--vwb-text) 4%, transparent);\n}\n\n.vwb-pipe-icon {\n  font-size: var(--vwb-fs-16);\n  line-height: 1;\n}\n\n.vwb-pipe-num {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-pipe-name {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  min-width: 0;\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.vwb-pipe-gate {\n  flex: none;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-version {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-by {\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-pipe-deps,\n.vwb-pipe-down {\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-pipe-chev {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  text-align: right;\n}\n\n.vwb-pipe-reason {\n  display: flex;\n  align-items: flex-start;\n  gap: 7px;\n  padding: 6px 12px 8px;\n  border-top: 1px dashed color-mix(in srgb, var(--vwb-warn) 42%, transparent);\n  color: color-mix(in srgb, var(--vwb-warn) 78%, var(--vwb-text));\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n/* 展开详情 */\n.vwb-pipe-detail {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 12px;\n  border-top: 1px solid var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-pipe-detail-top {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px 14px;\n}\n\n.vwb-pipe-detail-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n  min-width: 0;\n}\n\n.vwb-pipe-kind {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-pipe-taskfile {\n  max-width: 420px;\n  overflow: hidden;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-pipe-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n.vwb-pipe-tool {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 4px 9px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: transparent;\n  color: var(--vwb-brand);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  cursor: pointer;\n}\n\n.vwb-pipe-tool:hover {\n  background: var(--vwb-brand-soft);\n}\n\n.vwb-pipe-note {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n}\n\n.vwb-pipe-note-label {\n  display: flex;\n  justify-content: space-between;\n  gap: 8px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-note-count {\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-note-input {\n  width: 100%;\n  min-height: 52px;\n  resize: vertical;\n}\n\n/* 黄条 / 红条 / 操作结果条 */\n.vwb-pipe-warn,\n.vwb-pipe-danger,\n.vwb-pipe-notice {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 8px 12px;\n  border: 1px solid color-mix(in srgb, var(--vwb-warn) 45%, transparent);\n  border-left: 3px solid var(--vwb-warn);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-warn-soft);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-pipe-danger {\n  border-color: color-mix(in srgb, var(--vwb-bad) 45%, transparent);\n  border-left-color: var(--vwb-bad);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-pipe-info {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 8px 12px;\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 45%, transparent);\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-brand-soft);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-pipe-notice {\n  border-color: color-mix(in srgb, var(--vwb-ok) 45%, transparent);\n  border-left-color: var(--vwb-ok);\n  background: var(--vwb-ok-soft);\n}\n\n.vwb-pipe-notice[data-tone='warn'] {\n  border-color: color-mix(in srgb, var(--vwb-warn) 45%, transparent);\n  border-left-color: var(--vwb-warn);\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-pipe-notice-body,\n.vwb-pipe-error-body {\n  flex: 1 1 260px;\n  min-width: 0;\n}\n\n.vwb-pipe-notice-title {\n  display: block;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-pipe-notice[data-tone='ok'] .vwb-pipe-notice-title {\n  color: var(--vwb-ok);\n}\n\n.vwb-pipe-notice[data-tone='warn'] .vwb-pipe-notice-title {\n  color: var(--vwb-warn);\n}\n\n.vwb-pipe-notice-text {\n  margin: 2px 0 0;\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n/* 接口错误红条：message 原样显示，长消息可展开 */\n.vwb-pipe-error {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-start;\n  gap: 8px 10px;\n  padding: 9px 12px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 45%, transparent);\n  border-left: 3px solid var(--vwb-bad);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-pipe-error-icon {\n  margin-top: 2px;\n  color: var(--vwb-bad);\n}\n\n.vwb-pipe-error-title {\n  display: block;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-pipe-error-text {\n  margin: 2px 0 0;\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.65;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-pipe-error-text--clamp {\n  display: -webkit-box;\n  overflow: hidden;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n}\n\n/* 工位卡 + 输入 / 输出 / 任务包 */\n.vwb-pipe-grid {\n  display: grid;\n  grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);\n  align-items: start;\n  gap: 10px;\n}\n\n.vwb-pipe-side {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  min-width: 0;\n}\n\n.vwb-pipe-card {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  min-width: 0;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface);\n}\n\n.vwb-pipe-card-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px 8px;\n}\n\n.vwb-pipe-card-title {\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-pipe-files {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-pipe-file {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 4px 8px;\n  padding: 4px 6px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-file[data-dim='true'] {\n  border-style: dashed;\n  background: transparent;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-pipe-file-label {\n  overflow-wrap: anywhere;\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-file-dim {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-open {\n  display: inline-flex;\n  align-items: center;\n  gap: 3px;\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  text-decoration: none;\n}\n\n.vwb-pipe-open:hover {\n  text-decoration: underline;\n}\n\n.vwb-pipe-versions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  padding-top: 6px;\n  border-top: 1px dashed var(--vwb-hairline);\n}\n\n.vwb-pipe-versions-label {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-verchip {\n  padding: 1px 7px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-fold {\n  padding: 8px 10px;\n  border: 1px dashed var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: transparent;\n}\n\n.vwb-pipe-fold > summary {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  cursor: pointer;\n}\n\n.vwb-pipe-pre {\n  max-height: 320px;\n  margin: 8px 0 0;\n  padding: 10px;\n  overflow: auto;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n/* 检查结果：复用 vwb-doctor-list / vwb-check，fix 文案改成「怎么改：」 */\n.vwb-pipe-checks .vwb-check-fix::before {\n  content: '怎么改：';\n}\n\n/* 检查器 level=warn（ok 但提醒）：黄底 ⚠，fix 也显示 */\n.vwb-pipe-checks .vwb-check[data-level='warn'] {\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-pipe-checks .vwb-check[data-level='warn'] .vwb-check-icon {\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n}\n\n/* 极简 Markdown（工位卡） */\n.vwb-pipe-md {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  max-height: 420px;\n  padding-right: 4px;\n  overflow: auto;\n  font-size: var(--vwb-fs-12);\n  line-height: 1.62;\n}\n\n.vwb-pipe-md-heading {\n  margin-top: 4px;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  line-height: 1.4;\n}\n\n.vwb-pipe-md-heading[data-level='1'] {\n  margin-top: 0;\n  font-size: var(--vwb-fs-16);\n}\n\n.vwb-pipe-md-heading[data-level='2'] {\n  font-size: var(--vwb-fs-14);\n}\n\n.vwb-pipe-md-p {\n  margin: 0;\n}\n\n.vwb-pipe-md-list {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  margin: 0;\n  padding-left: 18px;\n}\n\n.vwb-pipe-md-list li {\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-md-pre {\n  margin: 0;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-pipe-md-table {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-pipe-md-code-inline {\n  padding: 1px 4px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-3);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-md-quote {\n  margin: 0;\n  padding: 6px 10px;\n  border-left: 3px solid var(--vwb-brand);\n  border-radius: 0 6px 6px 0;\n  background: var(--vwb-brand-soft);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-md-hr {\n  margin: 2px 0;\n  border: 0;\n  border-top: 1px dashed var(--vwb-hairline);\n}\n\n.vwb-pipe-source {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-pipe-dim {\n  margin: 0;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.6;\n}\n\n.vwb-pipe-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  text-align: center;\n}\n\n/* 流程条（成片页）里指向流水线的入口链接 */\n.vwb-flow-link {\n  display: inline-flex;\n  align-items: center;\n  gap: 3px;\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  text-decoration: none;\n}\n\n.vwb-flow-link:hover {\n  text-decoration: underline;\n}\n\n@container (max-width: 1080px) {\n  .vwb-pipe-grid {\n    grid-template-columns: minmax(0, 1fr);\n  }\n\n  .vwb-pipe-rowhead {\n    grid-template-columns: 24px 40px minmax(0, 1fr) auto 56px minmax(72px, 0.8fr) 14px;\n  }\n\n  .vwb-pipe-deps,\n  .vwb-pipe-down {\n    display: none;\n  }\n}\n\n@container (max-width: 720px) {\n  .vwb-pipe-rowhead {\n    grid-template-columns: 22px 36px minmax(0, 1fr) auto 14px;\n  }\n\n  .vwb-pipe-version,\n  .vwb-pipe-by {\n    display: none;\n  }\n\n  .vwb-pipe-detail {\n    padding: 10px;\n  }\n}\n\n/* ══════════════════════════════════════════════════════════════════════════\n * UI v2 · P1（阶段条 / 画布 + 底部对话坞 / 补丁对比 / 高级折叠）\n * 只追加，不改上面的旧样式；全部用 --vwb-* 语义变量，跟随宿主主题。\n * ══════════════════════════════════════════════════════════════════════════ */\n\n/* ── 小号按钮 / 组内导航 ─────────────────────────────────────────────────── */\n\n.vwb-btn--xs {\n  padding: 3px 8px;\n  border-radius: var(--vwb-radius-xs);\n  font-size: var(--vwb-fs-12);\n  gap: 4px;\n}\n\n.vwb-project-bar .vwb-subnav {\n  flex-wrap: wrap;\n  justify-content: flex-end;\n  border-radius: var(--vwb-radius);\n  row-gap: 2px;\n}\n\n.vwb-project-bar .vwb-subnav-btn {\n  flex: none;\n}\n\n.vwb-adv-toggle {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-text);\n}\n\n.vwb-adv-chip {\n  padding: 1px 6px;\n  border-radius: 999px;\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-adv-tab {\n  padding: 4px 10px;\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-adv-tab[data-current='true'] {\n  background: var(--vwb-brand);\n  color: var(--vwb-on-brand);\n}\n\n/* ── 阶段条 ─────────────────────────────────────────────────────────────── */\n\n.vwb-stagebar {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-stagebar-track {\n  display: flex;\n  align-items: stretch;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n  overflow-x: auto;\n  scrollbar-width: thin;\n}\n\n.vwb-stagebar-item {\n  display: flex;\n  align-items: center;\n  min-width: 0;\n}\n\n.vwb-stagebar-step {\n  display: flex;\n  align-items: center;\n  gap: 8px;\n  min-width: 118px;\n  padding: 7px 9px;\n  border: 1px solid transparent;\n  border-radius: var(--vwb-radius-sm);\n  background: transparent;\n  color: var(--vwb-text);\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n  transition: background 0.15s var(--vwb-ease), border-color 0.15s var(--vwb-ease);\n}\n\n.vwb-stagebar-step:hover {\n  background: var(--vwb-surface-2);\n}\n\n.vwb-stagebar-step[data-current='true'] {\n  border-color: var(--vwb-brand);\n  background: var(--vwb-brand-soft);\n}\n\n.vwb-stagebar-no {\n  display: grid;\n  place-items: center;\n  flex: none;\n  width: 22px;\n  height: 22px;\n  border-radius: 50%;\n  background: var(--vwb-surface-3);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-stagebar-step[data-status='passed'] .vwb-stagebar-no {\n  background: var(--vwb-ok);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-stagebar-step[data-status='awaiting_confirm'] .vwb-stagebar-no {\n  background: var(--vwb-warn);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-stagebar-step[data-status='rejected'] .vwb-stagebar-no {\n  background: var(--vwb-bad);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-stagebar-step[data-status='active'] .vwb-stagebar-no {\n  background: var(--vwb-brand);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-stagebar-name {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.vwb-stagebar-name strong {\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.vwb-stagebar-status {\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-stagebar-status[data-tone='ok'] {\n  color: var(--vwb-ok);\n}\n\n.vwb-stagebar-status[data-tone='warn'] {\n  color: var(--vwb-warn);\n}\n\n.vwb-stagebar-status[data-tone='bad'] {\n  color: var(--vwb-bad);\n}\n\n.vwb-stagebar-status[data-tone='run'] {\n  color: var(--vwb-brand);\n}\n\n.vwb-stagebar-link {\n  padding: 0 3px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  opacity: 0.55;\n}\n\n.vwb-stagebar-link[data-done='true'] {\n  color: var(--vwb-ok);\n  opacity: 0.9;\n}\n\n.vwb-stagebar-gates {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n  padding-top: 8px;\n  border-top: 1px dashed var(--vwb-hairline);\n}\n\n.vwb-stagebar-gate-note {\n  display: inline-flex;\n  align-items: center;\n  gap: 4px;\n  padding: 2px 8px;\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n.vwb-stagebar-gate-note strong {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n.vwb-stagebar-gate {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  padding: 3px 8px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: var(--vwb-surface);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n.vwb-stagebar-gate[data-tone='ok'] {\n  border-color: color-mix(in srgb, var(--vwb-ok) 40%, transparent);\n}\n\n.vwb-stagebar-gate[data-tone='warn'] {\n  border-color: color-mix(in srgb, var(--vwb-warn) 45%, transparent);\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-stagebar-gate[data-tone='bad'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 45%, transparent);\n}\n\n.vwb-stagebar-gate-dot {\n  width: 6px;\n  height: 6px;\n  flex: none;\n  border-radius: 50%;\n  background: var(--vwb-text-dim);\n}\n\n.vwb-stagebar-gate[data-tone='ok'] .vwb-stagebar-gate-dot {\n  background: var(--vwb-ok);\n}\n\n.vwb-stagebar-gate[data-tone='warn'] .vwb-stagebar-gate-dot {\n  background: var(--vwb-warn);\n}\n\n.vwb-stagebar-gate[data-tone='bad'] .vwb-stagebar-gate-dot {\n  background: var(--vwb-bad);\n}\n\n.vwb-stagebar-gate[data-tone='run'] .vwb-stagebar-gate-dot {\n  background: var(--vwb-brand);\n}\n\n.vwb-stagebar-gate-name {\n  font-weight: 600;\n}\n\n.vwb-stagebar-gate-state {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-stagebar-gate-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-stagebar-more {\n  border: 0;\n  background: transparent;\n  color: var(--vwb-brand);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  cursor: pointer;\n  text-decoration: underline;\n  text-underline-offset: 2px;\n}\n\n/* ── 阶段页布局：画布 + 底部对话坞 ───────────────────────────────────────── */\n\n.vwb-v2-page {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-height: 0;\n  overflow: hidden;\n}\n\n.vwb-v2-page > .vwb-stagebar {\n  flex: 0 0 auto;\n}\n\n.vwb-v2-body {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  flex: 1 1 auto;\n  min-height: 0;\n}\n\n.vwb-v2-canvas {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow: auto;\n  padding: 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-v2-canvas[data-dragging='true'] {\n  user-select: none;\n  cursor: crosshair;\n}\n\n.vwb-v2-canvas-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: flex-start;\n  justify-content: space-between;\n  gap: 10px;\n}\n\n.vwb-v2-canvas-title h3 {\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n  letter-spacing: 0.01em;\n}\n\n.vwb-v2-canvas-hint {\n  margin-left: 8px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n}\n\n.vwb-v2-canvas-sub {\n  margin-top: 2px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-v2-canvas-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n.vwb-v2-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fill, minmax(252px, 1fr));\n  gap: 10px;\n  align-content: start;\n}\n\n.vwb-v2-empty {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 24px 12px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-13);\n  text-align: center;\n}\n\n.vwb-v2-empty p {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n}\n\n.vwb-v2-dragbox {\n  position: fixed;\n  z-index: 80;\n  border: 1.5px dashed var(--vwb-brand);\n  border-radius: var(--vwb-radius-xs);\n  background: color-mix(in srgb, var(--vwb-brand) 12%, transparent);\n  box-shadow: 0 0 0 1px color-mix(in srgb, var(--vwb-brand) 26%, transparent);\n  pointer-events: none;\n}\n\n.vwb-v2-footnote {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n/* ── 画布卡片（句 / 镜 / 选题字段） ─────────────────────────────────────── */\n\n.vwb-ref-card {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  cursor: pointer;\n  user-select: none;\n  -webkit-user-select: none;\n  transition: border-color 0.15s var(--vwb-ease), background 0.15s var(--vwb-ease),\n    box-shadow 0.15s var(--vwb-ease);\n}\n\n.vwb-ref-card:hover {\n  border-color: var(--vwb-hairline-strong);\n  box-shadow: var(--vwb-shadow);\n}\n\n.vwb-ref-card[data-selected='true'] {\n  border-color: var(--vwb-brand);\n  background: color-mix(in srgb, var(--vwb-brand) 5%, var(--vwb-surface));\n  box-shadow: 0 0 0 2px var(--vwb-brand-soft);\n}\n\n.vwb-ref-card-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px 7px;\n}\n\n.vwb-ref-card-no {\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-ref-card-title {\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  overflow-wrap: anywhere;\n}\n\n.vwb-ref-card-id {\n  padding: 0 5px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-ref-card-version {\n  margin-left: auto;\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-ref-card-text {\n  font-size: var(--vwb-fs-13);\n  line-height: 1.6;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-ref-card-est {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n.vwb-ref-card-say {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n}\n\n.vwb-ref-card-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-ref-card-tag {\n  padding: 0 5px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-3);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-ref-card-meta code {\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-chip--warn {\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n}\n\n/* ── 选中提示条 ─────────────────────────────────────────────────────────── */\n\n.vwb-sel-hint {\n  position: sticky;\n  bottom: 4px;\n  z-index: 30;\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px 10px;\n  margin: 4px auto 0;\n  padding: 6px 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 35%, transparent);\n  border-radius: 999px;\n  background: var(--vwb-surface);\n  box-shadow: var(--vwb-shadow);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-sel-hint-count strong {\n  color: var(--vwb-brand);\n}\n\n.vwb-sel-hint-ids {\n  display: inline-flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.vwb-sel-hint-ids code {\n  padding: 0 5px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-sel-hint-tip {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-sel-hint-actions {\n  display: inline-flex;\n  gap: 5px;\n}\n\n/* ── 对话坞 ─────────────────────────────────────────────────────────────── */\n\n.vwb-dock {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  flex: 0 0 auto;\n  max-height: 40vh;\n  min-height: 0;\n  overflow: hidden;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-dock-refs {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  min-height: 26px;\n}\n\n.vwb-dock-refs-label {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-dock-refs-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-tag {\n  display: inline-flex;\n  align-items: center;\n  gap: 2px;\n  padding: 2px 4px 2px 7px;\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 35%, transparent);\n  border-radius: 999px;\n  background: var(--vwb-brand-soft);\n}\n\n.vwb-dock-tag-id {\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-dock-tag-x {\n  display: grid;\n  place-items: center;\n  width: 15px;\n  height: 15px;\n  padding: 0;\n  border: 0;\n  border-radius: 50%;\n  background: transparent;\n  color: var(--vwb-brand);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  line-height: 1;\n  cursor: pointer;\n}\n\n.vwb-dock-tag-x:hover {\n  background: color-mix(in srgb, var(--vwb-brand) 20%, transparent);\n}\n\n.vwb-dock-refs-clear {\n  border: 0;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  cursor: pointer;\n  text-decoration: underline;\n  text-underline-offset: 2px;\n}\n\n.vwb-dock-log {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  flex: 1 1 auto;\n  min-height: 0;\n  overflow: auto;\n  padding: 2px;\n  scrollbar-width: thin;\n}\n\n.vwb-dock-intro {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  padding: 9px 11px;\n  border: 1px dashed var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-intro-title {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n.vwb-dock-intro-rule {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-msg {\n  display: flex;\n}\n\n.vwb-dock-msg[data-role='user'] {\n  justify-content: flex-end;\n}\n\n.vwb-dock-bubble {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  max-width: min(760px, 94%);\n  padding: 8px 11px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-dock-bubble[data-role='user'] {\n  border-color: color-mix(in srgb, var(--vwb-brand) 35%, transparent);\n  background: var(--vwb-brand-soft);\n}\n\n.vwb-dock-msg-tags {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 4px;\n}\n\n.vwb-dock-msg-tags code {\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-msg-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-avatar {\n  display: grid;\n  place-items: center;\n  width: 18px;\n  height: 18px;\n  border-radius: 50%;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-dock-msg-name {\n  font-weight: 600;\n  color: var(--vwb-text);\n}\n\n.vwb-dock-live {\n  padding: 0 6px;\n  border-radius: 999px;\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-dock-text {\n  font-size: var(--vwb-fs-13);\n  line-height: 1.62;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-dock-error {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-blocks {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n}\n\n.vwb-dock-suggestions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-suggestions button {\n  max-width: 100%;\n  padding: 2px 8px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  cursor: pointer;\n}\n\n.vwb-dock-suggestions button:hover {\n  border-color: var(--vwb-brand);\n  color: var(--vwb-brand);\n}\n\n.vwb-dock-suggestion-bad {\n  border-style: dashed !important;\n  color: var(--vwb-bad) !important;\n}\n\n.vwb-dock-composer {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.vwb-dock-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n}\n\n.vwb-dock-action {\n  padding: 3px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  cursor: pointer;\n}\n\n.vwb-dock-action[aria-pressed='true'] {\n  border-color: var(--vwb-brand);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-weight: 600;\n}\n\n.vwb-dock-action-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-input-row {\n  display: flex;\n  gap: 8px;\n  align-items: flex-end;\n}\n\n.vwb-dock-ta {\n  flex: 1;\n  min-height: 52px;\n  resize: vertical;\n}\n\n.vwb-dock-send {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-end;\n  gap: 3px;\n  padding-bottom: 2px;\n}\n\n.vwb-dock-send-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n/* ── 选题卡（```vwb-card） ──────────────────────────────────────────────── */\n\n.vwb-topic-card {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px 12px;\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 32%, transparent);\n  border-radius: var(--vwb-radius-sm);\n  background: color-mix(in srgb, var(--vwb-brand) 4%, var(--vwb-surface));\n}\n\n.vwb-topic-card-head {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.vwb-topic-card-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-topic-card-kind {\n  padding: 0 6px;\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-topic-card-fields {\n  display: grid;\n  grid-template-columns: 62px minmax(0, 1fr);\n  gap: 4px 8px;\n  margin: 0;\n}\n\n.vwb-topic-card-field {\n  display: contents;\n}\n\n.vwb-topic-card-field dt {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-topic-card-at {\n  all: unset;\n  cursor: pointer;\n  border-radius: 4px;\n  padding: 0 2px;\n  margin-left: -2px;\n}\n.vwb-topic-card-at:hover { color: var(--vwb-text); text-decoration: underline dotted; }\n.vwb-topic-card-at:focus-visible { outline: 2px solid currentColor; outline-offset: 1px; }\n.vwb-topic-card-at::before { content: '@'; opacity: 0; margin-right: 1px; }\n.vwb-topic-card-at:hover::before { opacity: 0.6; }\n.vwb-topic-card-changed {\n  display: block;\n  width: fit-content;\n  margin-top: 2px;\n  padding: 0 4px;\n  border-radius: 3px;\n  font-size: 10px;\n  font-weight: 600;\n  color: var(--vwb-warn-text);\n  background: var(--vwb-warn-soft);\n}\n.vwb-topic-card-field[data-changed='true'] dd {\n  background: var(--vwb-warn-soft);\n  border-radius: 4px;\n  padding: 0 4px;\n  margin-left: -4px;\n}\n\n.vwb-topic-card-field dd {\n  margin: 0;\n  font-size: var(--vwb-fs-13);\n  line-height: 1.55;\n  overflow-wrap: anywhere;\n}\n\n.vwb-topic-card-assets {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n}\n\n.vwb-topic-card-sub {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-topic-card-questions {\n  margin: 0;\n  padding-left: 18px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-topic-card-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px;\n}\n\n.vwb-topic-card-note {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-topic-card-ok {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-ok);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-topic-card-error {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n}\n\n/* ── 补丁对比卡（```vwb-patch） ─────────────────────────────────────────── */\n\n.vwb-patch {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-patch--ignored {\n  flex-direction: row;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  border-style: dashed;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-patch-ignored-text {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n}\n\n.vwb-patch-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 6px;\n}\n\n.vwb-patch-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-patch-chip {\n  padding: 1px 8px;\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-patch-chip[data-tone='ok'] {\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n}\n\n.vwb-patch-chip[data-tone='bad'] {\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n}\n\n.vwb-patch-chip[data-tone='run'] {\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-patch-list {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-patch-item {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-patch-item-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n.vwb-patch-id {\n  padding: 0 6px;\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-patch-why {\n  flex: 1;\n  min-width: 120px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-patch-revise {\n  margin-left: auto;\n}\n\n.vwb-patch-diff {\n  display: grid;\n  grid-template-columns: minmax(0, 1fr) 18px minmax(0, 1fr);\n  align-items: stretch;\n  gap: 4px;\n}\n\n.vwb-patch-side {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n  padding: 6px 8px;\n  border-radius: var(--vwb-radius-xs);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.55;\n}\n\n.vwb-patch-side[data-kind='before'] {\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 30%, transparent);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-patch-side[data-kind='after'] {\n  border: 1px solid color-mix(in srgb, var(--vwb-ok) 32%, transparent);\n  background: var(--vwb-ok-soft);\n}\n\n.vwb-patch-side-label {\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  color: var(--vwb-text-dim);\n}\n\n.vwb-patch-side p {\n  margin: 0;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-patch-arrow {\n  display: grid;\n  place-items: center;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-patch-problems {\n  display: flex;\n  flex-direction: column;\n  gap: 2px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-patch-problems li {\n  display: flex;\n  align-items: flex-start;\n  gap: 4px;\n}\n\n.vwb-patch-error {\n  display: flex;\n  align-items: flex-start;\n  gap: 5px;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-patch-actions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n}\n\n.vwb-patch-note {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-patch-applied {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  padding: 6px 8px;\n  border: 1px solid color-mix(in srgb, var(--vwb-ok) 35%, transparent);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-ok-soft);\n}\n\n.vwb-patch-applied-line {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-ok);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-patch-downstream {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px;\n  padding: 5px 8px;\n  border: 1px solid color-mix(in srgb, var(--vwb-warn) 40%, transparent);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-patch-downstream code {\n  padding: 0 5px;\n  border-radius: var(--vwb-radius-xs);\n  background: color-mix(in srgb, var(--vwb-warn) 14%, transparent);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-patch-downstream[data-empty='true'] {\n  border-color: var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n}\n\n/* ── 成片确认占位 / 出片嵌入 ────────────────────────────────────────────── */\n\n.vwb-rear-embed {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n  min-width: 0;\n}\n\n.vwb-final {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));\n  gap: 10px;\n}\n\n.vwb-final-card {\n  display: flex;\n  flex-direction: column;\n  gap: 7px;\n  padding: 12px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-final-card-title {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-final-ok {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-ok);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-final-ok code {\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  overflow-wrap: anywhere;\n}\n\n.vwb-final-wait {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-final-qc {\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-final-rule {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-final-actions {\n  display: flex;\n  gap: 6px;\n}\n\n@container (max-width: 720px) {\n  .vwb-v2-grid {\n    grid-template-columns: 1fr;\n  }\n\n  .vwb-stagebar-track {\n    flex-wrap: wrap;\n  }\n\n  .vwb-dock-input-row {\n    flex-direction: column;\n    align-items: stretch;\n  }\n\n  .vwb-dock-send {\n    flex-direction: row;\n    align-items: center;\n    justify-content: flex-end;\n  }\n\n  .vwb-patch-diff {\n    grid-template-columns: 1fr;\n  }\n\n  .vwb-patch-arrow {\n    display: none;\n  }\n}\n\n/* ── 出片后段进度（复用 RearProgress；旧页与阶段页嵌入共用） ─────────────── */\n\n.vwb-rear {\n  display: flex;\n  flex-direction: column;\n  gap: 12px;\n}\n\n.vwb-rear-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 8px 12px;\n}\n\n.vwb-rear-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n}\n\n.vwb-rear-count {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-rear-head > .vwb-btn {\n  margin-left: auto;\n}\n\n.vwb-rear-track {\n  display: grid;\n  grid-template-columns: repeat(8, minmax(0, 1fr));\n  gap: 8px;\n  margin: 0;\n  padding: 0;\n  list-style: none;\n}\n\n.vwb-rear-step {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n  padding: 9px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n}\n\n.vwb-rear-step[data-state='done'] {\n  border-color: color-mix(in srgb, var(--vwb-ok) 32%, transparent);\n  background: color-mix(in srgb, var(--vwb-ok) 5%, var(--vwb-surface));\n}\n\n.vwb-rear-step[data-state='failed'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 40%, transparent);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-rear-step[data-state='running'] {\n  border-color: color-mix(in srgb, var(--vwb-brand) 40%, transparent);\n  background: color-mix(in srgb, var(--vwb-brand) 5%, var(--vwb-surface));\n}\n\n.vwb-rear-step-top {\n  display: flex;\n  align-items: flex-start;\n  gap: 7px;\n}\n\n.vwb-rear-dot {\n  display: grid;\n  place-items: center;\n  flex: none;\n  width: 20px;\n  height: 20px;\n  border-radius: 50%;\n  background: var(--vwb-surface-3);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-rear-step[data-state='done'] .vwb-rear-dot {\n  background: var(--vwb-ok);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-rear-step[data-state='failed'] .vwb-rear-dot {\n  background: var(--vwb-bad);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-rear-step[data-state='running'] .vwb-rear-dot {\n  background: var(--vwb-brand);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-rear-step-name {\n  display: flex;\n  flex-direction: column;\n  gap: 1px;\n  min-width: 0;\n}\n\n.vwb-rear-step-name strong {\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  white-space: nowrap;\n}\n\n.vwb-rear-step-name span {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n.vwb-rear-run {\n  display: flex;\n  flex-direction: column;\n  gap: 3px;\n}\n\n.vwb-rear-run-bar {\n  height: 4px;\n  border-radius: 99px;\n  background: var(--vwb-surface-3);\n  overflow: hidden;\n}\n\n.vwb-rear-run-bar span {\n  display: block;\n  height: 100%;\n  border-radius: 99px;\n  background: var(--vwb-brand);\n}\n\n.vwb-rear-run-line {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  overflow-wrap: anywhere;\n}\n\n.vwb-rear-step-foot {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px;\n  margin-top: auto;\n}\n\n.vwb-rear-ok {\n  color: var(--vwb-ok);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-rear-version {\n  margin-left: auto;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-rear-fails {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.vwb-rear-fail {\n  display: flex;\n  align-items: flex-start;\n  gap: 8px;\n  padding: 8px 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 32%, transparent);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-rear-fail-icon {\n  color: var(--vwb-bad);\n  padding-top: 1px;\n}\n\n.vwb-rear-fail-body {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  gap: 2px;\n  min-width: 0;\n}\n\n.vwb-rear-fail-body strong {\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-rear-fail-body p {\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n\n.vwb-rear-final {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  padding: 8px 10px;\n  border: 1px solid color-mix(in srgb, var(--vwb-ok) 32%, transparent);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-ok-soft);\n  color: var(--vwb-ok);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-rear-final code {\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n  overflow-wrap: anywhere;\n}\n\n/* ── 4 个确认点（复用 ConfirmGates；「高级 · 确认点」与旧对话页共用） ───── */\n\n.vwb-gate-block {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-gate-block-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n}\n\n.vwb-gate-block-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-gate-block-count {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-gate-strip {\n  display: grid;\n  grid-template-columns: repeat(4, minmax(0, 1fr));\n  gap: 8px;\n}\n\n.vwb-gate-card {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  min-width: 0;\n  padding: 9px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-gate-card[data-state='needs_review'] {\n  border-color: color-mix(in srgb, var(--vwb-warn) 40%, transparent);\n  background: var(--vwb-warn-soft);\n}\n\n.vwb-gate-card[data-state='done'] {\n  border-color: color-mix(in srgb, var(--vwb-ok) 32%, transparent);\n  background: color-mix(in srgb, var(--vwb-ok) 5%, var(--vwb-surface));\n}\n\n.vwb-gate-card[data-state='failed'] {\n  border-color: color-mix(in srgb, var(--vwb-bad) 40%, transparent);\n  background: var(--vwb-bad-soft);\n}\n\n.vwb-gate-card-head {\n  display: flex;\n  align-items: flex-start;\n  gap: 7px;\n}\n\n.vwb-gate-card-no {\n  display: grid;\n  place-items: center;\n  flex: none;\n  width: 20px;\n  height: 20px;\n  border-radius: 50%;\n  background: var(--vwb-surface-3);\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-gate-card[data-state='done'] .vwb-gate-card-no {\n  background: var(--vwb-ok);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-gate-card[data-state='needs_review'] .vwb-gate-card-no {\n  background: var(--vwb-warn);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-gate-card[data-state='failed'] .vwb-gate-card-no {\n  background: var(--vwb-bad);\n  color: var(--vwb-on-brand);\n}\n\n.vwb-gate-card-name {\n  flex: 1;\n  min-width: 0;\n}\n\n.vwb-gate-card-name h4 {\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-gate-card-name p {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-gate-card-meta {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px 8px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-gate-card-stage {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n.vwb-gate-card-note {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.45;\n  display: -webkit-box;\n  -webkit-line-clamp: 2;\n  -webkit-box-orient: vertical;\n  overflow: hidden;\n}\n\n.vwb-gate-card-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n}\n\n.vwb-gate-card-ok {\n  display: flex;\n  align-items: center;\n  gap: 4px;\n  color: var(--vwb-ok);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-gate-card-wait {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.45;\n}\n\n/* ── 旧对话页（「高级 · 旧对话」；P1 之前的 ChatPage，样式补齐） ────────── */\n\n.vwb-chat {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  padding: 10px 12px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface);\n}\n\n.vwb-chat-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: baseline;\n  gap: 6px 10px;\n}\n\n.vwb-chat-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  font-size: var(--vwb-fs-14);\n  font-weight: 600;\n}\n\n.vwb-chat-head-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-chat-log {\n  display: flex;\n  flex-direction: column;\n  gap: 8px;\n  max-height: 46vh;\n  overflow: auto;\n  padding: 2px;\n  scrollbar-width: thin;\n}\n\n.vwb-chat-msg {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  max-width: min(840px, 96%);\n}\n\n.vwb-chat-msg[data-role='user'] {\n  align-self: flex-end;\n}\n\n.vwb-chat-msg-head {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 6px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-chat-avatar {\n  display: grid;\n  place-items: center;\n  width: 18px;\n  height: 18px;\n  border-radius: 50%;\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n}\n\n.vwb-chat-msg-name {\n  color: var(--vwb-text);\n  font-weight: 600;\n}\n\n.vwb-chat-live {\n  padding: 0 6px;\n  border-radius: 999px;\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-warn);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-chat-tag {\n  padding: 0 6px;\n  border-radius: 999px;\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-chat-bubble {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n  padding: 8px 11px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n\n.vwb-chat-msg[data-role='user'] .vwb-chat-bubble {\n  border-color: color-mix(in srgb, var(--vwb-brand) 35%, transparent);\n  background: var(--vwb-brand-soft);\n}\n\n.vwb-chat-text {\n  font-size: var(--vwb-fs-13);\n  line-height: 1.62;\n  white-space: pre-wrap;\n  overflow-wrap: anywhere;\n}\n\n.vwb-chat-error {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-chat-proposal {\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-chat-note {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-chat-msg-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n}\n\n.vwb-chat-suggestions {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 5px;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-chat-suggestions button {\n  max-width: 100%;\n  padding: 2px 8px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  cursor: pointer;\n}\n\n.vwb-chat-suggestions button:hover {\n  border-color: var(--vwb-brand);\n  color: var(--vwb-brand);\n}\n\n.vwb-chat-composer {\n  display: flex;\n  flex-direction: column;\n  gap: 6px;\n}\n\n.vwb-chat-actions {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 5px;\n}\n\n.vwb-chat-action {\n  padding: 3px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: 999px;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  cursor: pointer;\n}\n\n.vwb-chat-action[aria-pressed='true'] {\n  border-color: var(--vwb-brand);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-weight: 600;\n}\n\n.vwb-chat-input-row {\n  display: flex;\n  gap: 8px;\n  align-items: flex-end;\n}\n\n.vwb-chat-ta {\n  flex: 1;\n  min-height: 52px;\n  resize: vertical;\n}\n\n.vwb-chat-send {\n  display: flex;\n  flex-direction: column;\n  align-items: flex-end;\n  gap: 3px;\n}\n\n.vwb-chat-send-hint {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n}\n\n.vwb-chat-revise {\n  display: flex;\n  flex-direction: column;\n  gap: 5px;\n  padding: 8px 10px;\n  border: 1px dashed var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n}\n\n.vwb-chat-revise-actions {\n  display: flex;\n  justify-content: flex-end;\n  gap: 5px;\n}\n\n@container (max-width: 1080px) {\n  .vwb-rear-track {\n    grid-template-columns: repeat(4, minmax(0, 1fr));\n  }\n\n  .vwb-gate-strip {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n}\n\n@container (max-width: 640px) {\n  .vwb-rear-track {\n    grid-template-columns: repeat(2, minmax(0, 1fr));\n  }\n\n  .vwb-gate-strip {\n    grid-template-columns: 1fr;\n  }\n\n  .vwb-chat-input-row {\n    flex-direction: column;\n    align-items: stretch;\n  }\n\n  .vwb-chat-send {\n    flex-direction: row;\n    align-items: center;\n    justify-content: flex-end;\n  }\n}\n\n/* ── UI v2 · P1.1：5 关卡 / 预览逐镜 / 对话历史 / affectedShots ─────────────\n * 只追加：沿用 --vwb-* 语义色，不写死颜色，深浅主题都跟随宿主 token。\n */\n\n/* 阶段条关卡：④预览进度与禁用提示 */\n.vwb-stagebar-gate[data-gate='preview'] {\n  gap: 6px;\n}\n\n.vwb-stagebar-gate-state.vwb-mono {\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  color: var(--vwb-text);\n}\n\n.vwb-stagebar-gate-hint--ok {\n  color: var(--vwb-ok);\n  font-weight: 600;\n}\n\n/* 关卡禁用按钮：仍要看得见「为什么不能点」，不只靠浏览器默认灰 */\n.vwb-stagebar-gate .vwb-btn:disabled {\n  cursor: not-allowed;\n  opacity: 0.6;\n}\n\n/* 补丁采用成功：需重看的镜 */\n.vwb-patch-affected-shots {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 4px;\n  padding: 5px 8px;\n  border: 1px solid color-mix(in srgb, var(--vwb-brand) 32%, transparent);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-brand-soft);\n  color: var(--vwb-brand);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-patch-affected-shots code {\n  padding: 0 5px;\n  border-radius: var(--vwb-radius-xs);\n  background: color-mix(in srgb, var(--vwb-brand) 14%, transparent);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-patch-affected-shots[data-empty='true'] {\n  border-color: var(--vwb-hairline);\n  background: var(--vwb-surface-2);\n  color: var(--vwb-text-dim);\n}\n\n.vwb-patch-affected-none {\n  color: var(--vwb-text-dim);\n}\n\n.vwb-patch-restored {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n}\n\n/* 补丁卡「已采用」按钮和说明并排 */\n.vwb-patch-applied .vwb-patch-actions {\n  margin-top: 2px;\n}\n\n/* 对话坞：历史读取中 / 读取失败（失败不崩，给重试） */\n.vwb-dock-history {\n  display: flex;\n  align-items: center;\n  gap: 5px;\n  margin: 0;\n  padding: 7px 9px;\n  border: 1px dashed var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-history-error {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: space-between;\n  gap: 8px;\n  padding: 7px 9px;\n  border: 1px solid color-mix(in srgb, var(--vwb-bad) 38%, transparent);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-bad-soft);\n  color: var(--vwb-bad);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-dock-history-error-text {\n  display: inline-flex;\n  align-items: center;\n  gap: 5px;\n  min-width: 0;\n}\n\n.vwb-dock-restored {\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n}\n\n/* P2 口播稿页：分段 / 估时条 / 内联改字 / 镜级需重看 */\n.vwb-script-page { display: flex; flex-direction: column; gap: 14px; }\n.vwb-estbar { padding: 10px 12px; border: 1px solid var(--vwb-hairline); border-radius: var(--vwb-radius-sm); background: var(--vwb-surface-2); }\n.vwb-estbar-head { display: flex; justify-content: space-between; font-size: var(--vwb-fs-12); margin-bottom: 6px; }\n.vwb-estbar-track { height: 8px; border-radius: 999px; background: color-mix(in srgb, var(--vwb-text-dim) 18%, transparent); overflow: hidden; }\n.vwb-estbar-fill { height: 100%; border-radius: 999px; background: var(--vwb-ok); }\n.vwb-estbar[data-tone='over'] .vwb-estbar-fill { background: var(--vwb-bad); }\n.vwb-estbar[data-tone='over'] .vwb-estbar-head { color: var(--vwb-bad); }\n.vwb-segment { display: flex; flex-direction: column; gap: 8px; }\n.vwb-seg-head { display: flex; align-items: center; gap: 10px; font-size: var(--vwb-fs-12); color: var(--vwb-text-dim); border-bottom: 1px dashed var(--vwb-hairline); padding-bottom: 6px; }\n.vwb-seg-name { font-weight: 600; color: var(--vwb-text); }\n.vwb-inline-open { margin-top: 6px; }\n.vwb-inline-edit { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }\n.vwb-inline-actions { display: flex; align-items: center; gap: 8px; }\n.vwb-inline-error { color: var(--vwb-bad); font-size: var(--vwb-fs-12); }\n.vwb-chip--need { border-color: var(--vwb-warn); color: var(--vwb-warn); }\n\n/* P2：口播页画布自适应高度（不裁结尾段），其它阶段保留 56vh 内部滚动 */\n.vwb-v2-canvas[data-stage='script'] { max-height: none; }\n\n/* P2 补充：段头改成可折叠按钮 / 镜卡字段标签 / 需重看来源 / 内联编辑说明 */\n.vwb-seg-head {\n  appearance: none;\n  width: 100%;\n  padding: 4px 0 6px;\n  border: 0;\n  border-bottom: 1px dashed var(--vwb-hairline);\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-12);\n  text-align: left;\n  cursor: pointer;\n}\n.vwb-seg-head:hover { color: var(--vwb-text); }\n.vwb-seg-caret { width: 10px; color: var(--vwb-text-dim); font-size: var(--vwb-fs-12); }\n.vwb-seg-keys { margin-left: auto; color: var(--vwb-text-dim); font-size: var(--vwb-fs-12); opacity: 0.75; overflow-wrap: anywhere; }\n.vwb-segment[data-collapsed='true'] .vwb-seg-head { border-bottom-style: solid; }\n.vwb-ref-card-meta .vwb-ref-card-tag:nth-of-type(2) { margin-left: 4px; }\n.vwb-inline-note { font-size: var(--vwb-fs-12); line-height: 1.4; }\n.vwb-need-source { color: var(--vwb-warn); }\n.vwb-est-note { margin: 0; padding: 8px 10px; border: 1px dashed var(--vwb-hairline); border-radius: var(--vwb-radius-sm); font-size: var(--vwb-fs-12); line-height: 1.5; }\n\n/* P3：需重看镜卡同时显示口播旧→新 */\n.vwb-ref-card-say--changed { background: color-mix(in srgb, var(--dsw-alias-state-warning-primary) 10%, transparent); border-radius: var(--vwb-radius-xs); padding: 4px 8px; }\n.vwb-ref-card-say--changed s { text-decoration: line-through; }\n\n/* P3 分镜预览（Hark 2026-12-09 改单）：样帧缩略图 / 未生成样帧 / 已通过撤回 / 要改原因 */\n.vwb-v2-canvas[data-stage='preview'] { max-height: none; }\n.vwb-estbar[data-tone='progress'] .vwb-estbar-fill { background: var(--vwb-warn); }\n.vwb-estbar[data-tone='progress'] .vwb-estbar-head { color: var(--vwb-text); }\n.vwb-preview-count { margin-left: auto; margin-right: 10px; font-weight: 600; }\n.vwb-preview-frame {\n  margin: 0;\n  display: flex;\n  flex-direction: column;\n  align-items: stretch;\n  gap: 4px;\n  padding: 0;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface-2);\n  overflow: hidden;\n}\n.vwb-preview-frame[data-empty='true'] {\n  align-items: center;\n  justify-content: center;\n  gap: 6px;\n  padding: 14px 10px;\n  border-style: dashed;\n}\n.vwb-preview-frame-img {\n  display: block;\n  width: 100%;\n  aspect-ratio: 16 / 9;\n  object-fit: cover;\n  background: var(--vwb-surface-2);\n}\n.vwb-preview-frame-path {\n  padding: 2px 7px 4px;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  white-space: nowrap;\n  overflow: hidden;\n  text-overflow: ellipsis;\n}\n.vwb-preview-frame-empty { color: var(--vwb-text-dim); font-size: var(--vwb-fs-12); }\n.vwb-preview-frame-note { font-size: var(--vwb-fs-12); line-height: 1.4; text-align: center; }\n.vwb-preview-reason {\n  margin: 0;\n  padding: 6px 8px;\n  border-left: 2px solid var(--vwb-warn);\n  border-radius: var(--vwb-radius-xs);\n  background: color-mix(in srgb, var(--vwb-warn) 8%, transparent);\n  font-size: var(--vwb-fs-12);\n  line-height: 1.5;\n  overflow-wrap: anywhere;\n}\n.vwb-preview-passed { color: var(--vwb-ok); font-size: var(--vwb-fs-12); font-weight: 600; }\n.vwb-preview-card[data-state='pass'] { border-color: color-mix(in srgb, var(--vwb-ok) 38%, var(--vwb-hairline)); }\n.vwb-preview-card[data-state='reject'] { border-color: color-mix(in srgb, var(--vwb-warn) 45%, var(--vwb-hairline)); }\n.vwb-stagebar-gate-state[data-tone='warn'] { color: var(--vwb-warn); font-weight: 600; }\n\n/* P4-A 出片页 */\n.vwb-produce { display: flex; flex-direction: column; gap: 12px; }\n.vwb-produce--locked { padding: 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: var(--vwb-radius-sm); }\n.vwb-produce-tabs { display: inline-flex; gap: var(--vwb-space-1); flex-wrap: wrap; padding: var(--vwb-space-1); border: 1px solid var(--vwb-hairline); border-radius: var(--vwb-radius-sm); background: var(--vwb-surface-2); align-self: flex-start; }\n.vwb-produce-tab { display: inline-flex; align-items: center; gap: var(--vwb-space-2); padding: 6px 12px; border: 0; border-radius: calc(var(--vwb-radius-sm) - 4px); background: transparent; color: var(--vwb-text-dim); cursor: pointer; font: inherit; font-size: var(--vwb-fs-13); font-weight: 500; }\n.vwb-produce-tab:hover { color: var(--vwb-text); background: var(--vwb-surface-3); }\n.vwb-produce-tab[data-active='true'] { color: var(--vwb-text); background: var(--vwb-surface); font-weight: 600; box-shadow: 0 1px 2px color-mix(in srgb, var(--vwb-text) 12%, transparent); }\n.vwb-produce-tab:focus-visible { outline: 2px solid var(--vwb-brand); outline-offset: 1px; }\n.vwb-produce-list { display: flex; flex-direction: column; gap: 8px; }\n.vwb-produce-row { display: flex; align-items: center; gap: 10px; padding: 8px 10px; border: 1px solid var(--vwb-border); border-radius: var(--vwb-radius-sm); background: var(--vwb-surface); }\n.vwb-produce-row[data-selected='true'] { border-color: var(--vwb-brand); }\n.vwb-produce-text { flex: 1; min-width: 0; overflow-wrap: anywhere; font-size: var(--vwb-fs-13); }\n.vwb-produce-thumb { width: 72px; height: 128px; object-fit: cover; border-radius: var(--vwb-radius-xs); background: var(--vwb-bg); }\n.vwb-produce-thumb--empty { display: inline-flex; align-items: center; justify-content: center; font-size: var(--vwb-fs-12); color: var(--vwb-text-dim); border: 1px dashed var(--vwb-border); }\n.vwb-produce-placeholder { padding: 16px; border: 1px dashed var(--vwb-border); border-radius: var(--vwb-radius-sm); }\n\n/* P4-A 画面子页紧凑行 */\n.vwb-produce-row--compact { padding: 4px 8px; gap: 8px; }\n.vwb-produce-row--compact .vwb-produce-id { min-width: 92px; }\n.vwb-produce-thumb--small { width: 40px; height: 71px; }\n.vwb-produce-stat { font-size: var(--vwb-fs-12); color: var(--vwb-text-dim); white-space: nowrap; }\n.vwb-produce-stat[data-ok='false'] { color: var(--vwb-bad); }\n.vwb-produce-at { font-size: var(--vwb-fs-12); white-space: nowrap; }\n\n/* P4-B 时间线 / 合成 */\n.vwb-timeline { display: flex; flex-direction: column; gap: 8px; }\n.vwb-timeline-track { display: grid; grid-template-columns: 44px 1fr; gap: 8px; align-items: center; }\n.vwb-timeline-label { font-size: var(--vwb-fs-12); color: var(--dsw-alias-label-secondary); }\n.vwb-timeline-lane { position: relative; display: flex; height: 34px; border-radius: var(--vwb-radius-xs); overflow: hidden; background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l2); }\n.vwb-timeline-seg { min-width: 0; border: 0; border-right: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: var(--vwb-fs-12); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; cursor: pointer; }\n.vwb-timeline-seg[data-selected='true'] { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: -2px; }\n.vwb-timeline-lane[data-track='voice'] .vwb-timeline-seg { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, var(--dsw-alias-bg-layer-1)); }\n.vwb-timeline-lane[data-track='shot'] .vwb-timeline-seg { background: color-mix(in srgb, #f0a 8%, var(--dsw-alias-bg-layer-1)); }\n.vwb-timeline-cut { position: absolute; top: 0; bottom: 0; width: 2px; padding: 0; border: 0; background: var(--dsw-alias-state-error-primary); cursor: pointer; transform: translateX(-1px); }\n.vwb-timeline-cut::after { content: ''; position: absolute; inset: -4px -3px; }\n.vwb-mix { display: flex; flex-direction: column; gap: 10px; }\n.vwb-mix-steps { display: flex; gap: 14px; margin: 0; padding-left: 18px; }\n.vwb-mix-steps li[data-active='true'] { color: var(--dsw-alias-brand-primary); font-weight: 600; }\n.vwb-mix-steps li[data-done='true'] { color: var(--dsw-alias-state-success-primary); }\n.vwb-mix-progress { position: relative; height: 18px; border-radius: var(--vwb-radius-sm); overflow: hidden; background: var(--dsw-alias-bg-base); border: 1px solid var(--dsw-alias-border-l2); }\n.vwb-mix-progress-bar { height: 100%; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 55%, transparent); transition: width .2s ease; }\n.vwb-mix-progress-text { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: var(--vwb-fs-12); }\n.vwb-qc-card { display: flex; flex-direction: column; gap: 6px; padding: 10px; border: 1px solid var(--dsw-alias-state-error-primary); border-radius: var(--vwb-radius-sm); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 8%, transparent); }\n.vwb-qc-title { margin: 0; font-weight: 600; color: var(--dsw-alias-state-error-primary); }\n.vwb-qc-item { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font-size: var(--vwb-fs-12); }\n\n/* P4-C ⑥ 成片确认 */\n.vwb-final2 { display: flex; flex-direction: column; gap: 12px; }\n.vwb-final2-card { padding: 12px; border: 1px solid var(--vwb-hairline); border-radius: var(--vwb-radius-sm); background: var(--vwb-surface-2); color: var(--vwb-text); display: flex; flex-direction: column; gap: 8px; }\n.vwb-final2-title { margin: 0; display: flex; align-items: center; gap: 6px; font-size: var(--vwb-fs-13); }\n.vwb-final2-video { width: 100%; max-height: 420px; border-radius: var(--vwb-radius-sm); background: #000; }\n.vwb-final2-meta { margin: 0; font-size: var(--vwb-fs-12); color: var(--vwb-text-dim); overflow-wrap: anywhere; }\n.vwb-final2-change { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }\n.vwb-final2-time { display: flex; align-items: center; gap: 8px; font-size: var(--vwb-fs-12); }\n.vwb-final2-time input[type='range'] { width: 220px; }\n.vwb-final2-tag { background: color-mix(in srgb, var(--dsw-alias-brand-primary) 16%, transparent); }\n.vwb-final2-empty { display: flex; flex-direction: column; gap: 8px; padding: 12px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: var(--vwb-radius-sm); }\n.vwb-final2-qc { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }\n.vwb-final2-qc-row { display: flex; flex-wrap: wrap; gap: 10px; font-size: var(--vwb-fs-12); padding: 4px 6px; border-radius: var(--vwb-radius-xs); }\n.vwb-final2-qc-row[data-tone='error'] { background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 10%, transparent); color: var(--dsw-alias-state-error-primary); }\n.vwb-final2-qc-row[data-tone='warn'] { background: color-mix(in srgb, #d9a441 12%, transparent); }\n.vwb-final2-qc-row[data-tone='pass'] .vwb-final2-qc-ok { color: var(--dsw-alias-state-success-primary); }\n.vwb-final2-qc-row[data-tone='missing'] { opacity: .7; }\n.vwb-final2-qc-label { min-width: 52px; font-weight: 600; }\n.vwb-final2-advice { margin: 0; font-size: var(--vwb-fs-12); color: var(--dsw-alias-brand-primary); }\n.vwb-final2-rule { margin: 0; font-size: var(--vwb-fs-12); color: var(--vwb-text-dim); }\n/* P4-C 底部留白：保证「成片通过」按钮能滚出对话坞遮挡 */\n.vwb-final2 { padding-bottom: 0; }\n\n/* P4-F 对话坞常驻底部：日志滚动，其余块固定，输入框始终可见 */\n.vwb-dock > * { flex: 0 0 auto; }\n.vwb-dock > .vwb-dock-log { flex: 1 1 auto; min-height: 0; }\n.vwb-v2-canvas .vwb-sel-hint { position: sticky; bottom: 0; }\n\n/* P4-F 矮视口：对话坞说明折叠成一行 */\n.vwb-dock-intro-collapsed { display: flex; align-items: center; gap: 6px; width: 100%; padding: 4px 8px; border: 1px dashed var(--vwb-hairline); border-radius: var(--vwb-radius-sm); background: transparent; color: var(--vwb-text-dim); font: inherit; font-size: var(--vwb-fs-12); cursor: pointer; }\n.vwb-dock-intro-toggle { margin-left: auto; border: 0; background: transparent; color: var(--vwb-text-dim); font: inherit; font-size: var(--vwb-fs-12); cursor: pointer; text-decoration: underline; }\n\n/* P4-F 矮视口压缩对话坞：隐藏建议/提示行，画布至少比坞高 */\n@media (max-height: 899px) {\n  .vwb-dock { padding: 6px 10px; gap: 6px; max-height: 36vh; }\n  .vwb-dock-suggestions,\n  .vwb-dock-refs-hint,\n  .vwb-dock-action-hint,\n  .vwb-dock-send-hint { display: none; }\n  .vwb-dock-actions { gap: 4px; }\n  .vwb-dock-intro-collapsed { padding: 2px 8px; font-size: var(--vwb-fs-12); }\n}\n/* 12-09 对话坞输入区重排：引用标签收进输入框内（选中才出现），动作与发送并入输入框底栏，说明默认一行 */\n.vwb-dock-box {\n  display: flex;\n  flex-direction: column;\n  gap: 4px;\n  padding: 6px 8px 6px 10px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface);\n  transition: border-color .15s, box-shadow .15s;\n}\n.vwb-dock-box:focus-within {\n  border-color: color-mix(in srgb, var(--vwb-brand) 55%, transparent);\n  box-shadow: 0 0 0 3px color-mix(in srgb, var(--vwb-brand) 12%, transparent);\n}\n.vwb-dock-box .vwb-dock-refs { min-height: 0; padding-top: 2px; gap: 4px; }\n.vwb-dock-ta {\n  width: 100%;\n  min-height: 40px;\n  max-height: 160px;\n  padding: 4px 0;\n  border: 0;\n  outline: none;\n  resize: none;\n  background: transparent;\n  color: var(--vwb-text);\n  font: inherit;\n  font-size: var(--vwb-fs-13);\n  line-height: 1.5;\n}\n.vwb-dock-foot { display: flex; align-items: center; gap: 8px; }\n.vwb-dock-foot .vwb-dock-actions { flex: 1 1 auto; min-width: 0; gap: 4px; }\n.vwb-dock-foot .vwb-dock-action { padding: 2px 9px; font-size: var(--vwb-fs-12); }\n.vwb-dock-send-btn { flex: 0 0 auto; padding: 4px 14px; border-radius: var(--vwb-radius-xs); }\n.vwb-dock-suggestions { font-size: var(--vwb-fs-12); }\n.vwb-dock-intro-collapsed { border: 0; padding: 2px 2px; font-size: var(--vwb-fs-12); justify-content: flex-start; }\n.vwb-dock-intro-collapsed:hover { color: var(--vwb-text); }\n\n/* ══ V3 信息层级（12-09）══════════════════════════════════════════════════\n * 三层：L0 导航（顶栏 + 一期标题，最轻）→ L1 阶段（步骤条 + 当前阶段标题栏，\n * 关卡是这一页唯一的主按钮）→ L2 工作区（左画布）| L3 AI 助手（右侧栏）。\n * 外层不再一块块套卡片：只有「画布」和「AI 助手」两个分区有边框。\n */\n.vwb-app { gap: 12px; padding: 14px 22px 18px; }\n.vwb-main { gap: 12px; }\n.vwb-page { gap: 12px; }\n.vwb-topbar { padding-bottom: 10px; }\n.vwb-brand-mark { width: 28px; height: 28px; border-radius: var(--vwb-radius-xs); }\n.vwb-brand-title { font-size: var(--vwb-fs-14); }\n.vwb-brand-sub { display: none; }\n\n/* L0：一期标题行——无边框，只是一行字 */\n.vwb-project-bar { padding: 0 2px; border: 0; background: transparent; }\n.vwb-project-id { gap: 8px; }\n.vwb-project-back { color: var(--vwb-text-dim); padding-left: 4px; }\n.vwb-project-name { font-size: var(--vwb-fs-20); font-weight: 600; }\n.vwb-project-bar .vwb-subnav { background: transparent; border: 0; padding: 0; }\n.vwb-adv-toggle { color: var(--vwb-text-dim); font-weight: 500; }\n\n/* L1：步骤条——一条分段轨道，当前步凸起 */\n.vwb-v2-page > .vwb-stagebar,\n.vwb-stagebar {\n  padding: 4px;\n  border: 0;\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-surface-2);\n}\n.vwb-stagebar-track { gap: 4px; flex-wrap: nowrap; }\n.vwb-stagebar-item { flex: 1 1 0; min-width: 0; }\n.vwb-stagebar-step {\n  width: 100%;\n  justify-content: flex-start;\n  gap: 8px;\n  padding: 7px 10px;\n  border: 0 !important;\n  border-radius: var(--vwb-radius-sm);\n  background: transparent;\n  box-shadow: none;\n}\n.vwb-stagebar-step:hover { background: color-mix(in srgb, var(--vwb-surface) 70%, transparent); }\n.vwb-stagebar-step[data-current='true'] {\n  background: var(--vwb-surface);\n  box-shadow: 0 1px 2px color-mix(in srgb, var(--vwb-text) 10%, transparent), 0 4px 14px -8px color-mix(in srgb, var(--vwb-text) 30%, transparent);\n}\n.vwb-stagebar-step[data-current='true'] .vwb-stagebar-name strong { color: var(--vwb-brand); }\n.vwb-stagebar-no { width: 22px; height: 22px; font-size: var(--vwb-fs-12); font-family: inherit; }\n.vwb-stagebar-name { min-width: 0; }\n.vwb-stagebar-name strong { font-size: var(--vwb-fs-13); white-space: nowrap; }\n.vwb-stagebar-status { font-size: var(--vwb-fs-12); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }\n\n/* L2 + L3：左画布 | 右 AI 助手 */\n.vwb-v2-canvas {\n  padding: 0 14px 14px;\n  border: 1px solid var(--vwb-hairline);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-surface-2);\n}\n.vwb-v2-canvas-head {\n  position: sticky;\n  top: 0;\n  z-index: 5;\n  align-items: center;\n  flex-wrap: nowrap;\n  gap: 12px;\n  margin: 0 -14px;\n  padding: 12px 14px 10px;\n  border-bottom: 1px solid var(--vwb-hairline);\n  background: color-mix(in srgb, var(--vwb-surface) 92%, transparent);\n  backdrop-filter: blur(6px);\n  border-radius: 14px 14px 0 0;\n}\n.vwb-v2-canvas-title { flex: 1 1 auto; min-width: 0; }\n.vwb-v2-canvas-title h3 { font-size: var(--vwb-fs-20); font-weight: 600; line-height: 1.3; }\n.vwb-v2-canvas-sub {\n  display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px;\n  margin-top: 2px; font-size: var(--vwb-fs-13); color: var(--vwb-text-dim);\n}\n.vwb-v2-canvas-help {\n  padding: 0 7px; border-radius: 999px; background: var(--vwb-surface-3);\n  font-size: var(--vwb-fs-12); cursor: help;\n}\n.vwb-v2-canvas-tools { display: flex; align-items: center; gap: 2px; flex: none; }\n.vwb-v2-canvas-tools .vwb-chip { border: 0; background: transparent; color: var(--vwb-text-dim); font-size: var(--vwb-fs-12); }\n\n.vwb-sgate {\n  display: flex; align-items: center; gap: 10px; flex: none;\n  padding-left: 12px; border-left: 1px solid var(--vwb-hairline);\n}\n.vwb-sgate-reason { max-width: 220px; color: var(--vwb-text-dim); font-size: var(--vwb-fs-12); text-align: right; line-height: 1.35; }\n.vwb-sgate[data-tone='warn'] .vwb-sgate-reason { color: var(--vwb-warn); }\n.vwb-sgate-btn { display: inline-flex; align-items: center; gap: 6px; padding: 8px 16px; font-size: var(--vwb-fs-14); font-weight: 600; border-radius: var(--vwb-radius-sm); }\n.vwb-sgate-btn:not(:disabled) { box-shadow: 0 4px 14px -6px color-mix(in srgb, var(--vwb-brand) 70%, transparent); }\n.vwb-sgate-btn:disabled { opacity: 0.45; box-shadow: none; }\n.vwb-sgate-done {\n  display: inline-flex; align-items: center; gap: 5px; padding: 5px 11px; border-radius: 999px;\n  background: var(--vwb-ok-soft); color: var(--vwb-ok); font-size: var(--vwb-fs-13); font-weight: 600;\n}\n\n/* 画布里的卡片：白卡浮在浅灰画布上 */\n.vwb-v2-canvas .vwb-ref-card { border-color: transparent; box-shadow: 0 1px 2px color-mix(in srgb, var(--vwb-text) 8%, transparent); }\n.vwb-v2-canvas .vwb-ref-card:hover { border-color: var(--vwb-hairline-strong); }\n\n/* AI 助手 */\n.vwb-dock { border-radius: var(--vwb-radius); }\n.vwb-dock-head { display: flex; align-items: center; gap: 8px; padding-bottom: 6px; border-bottom: 1px solid var(--vwb-hairline); }\n.vwb-dock-head-title { display: inline-flex; align-items: center; gap: 5px; font-size: var(--vwb-fs-14); font-weight: 600; color: var(--vwb-text); }\n.vwb-dock-head-stage { padding: 0 7px; border-radius: 999px; background: var(--vwb-brand-soft); color: var(--vwb-brand); font-size: var(--vwb-fs-12); font-weight: 600; }\n.vwb-dock-head-help { margin-left: auto; border: 0; background: transparent; color: var(--vwb-text-dim); font: inherit; font-size: var(--vwb-fs-12); cursor: pointer; }\n.vwb-dock-head-help:hover { color: var(--vwb-brand); }\n.vwb-dock-empty { margin: auto 0; padding: 10px 4px; color: var(--vwb-text-dim); font-size: var(--vwb-fs-12); line-height: 1.6; text-align: center; }\n.vwb-dock-empty-rule { display: inline-flex; align-items: center; gap: 4px; margin-top: 4px; color: var(--vwb-text-dim); font-size: var(--vwb-fs-12); opacity: 0.85; }\n.vwb-dock-intro { border-style: solid; background: var(--vwb-surface-2); }\n\n@media (min-width: 1180px) {\n  .vwb-v2-body { flex-direction: row; align-items: stretch; gap: 12px; }\n  .vwb-v2-body > .vwb-v2-canvas { flex: 1 1 auto; min-width: 0; }\n  .vwb-v2-body > .vwb-dock { flex: 0 0 360px; width: 360px; max-height: none; }\n  .vwb-v2-body > .vwb-dock .vwb-dock-suggestions { display: flex; }\n}\n@media (min-width: 1500px) {\n  .vwb-v2-body > .vwb-dock { flex-basis: 400px; width: 400px; }\n}\n\n/* 卡片里的版本号/引用 id 降噪：只在悬停或选中时看清 */\n.vwb-v2-canvas .vwb-ref-card-version,\n.vwb-v2-canvas .vwb-ref-card-id { opacity: 0.45; transition: opacity .15s; }\n.vwb-v2-canvas .vwb-ref-card:hover .vwb-ref-card-version,\n.vwb-v2-canvas .vwb-ref-card:hover .vwb-ref-card-id,\n.vwb-v2-canvas .vwb-ref-card[aria-selected='true'] .vwb-ref-card-id { opacity: 1; }\n\n/* ── V4-R2 项目列表：待办行 + 以「下一步」为主信息的项目卡 ───────────── */\n\n.vwb-todo-row {\n  display: flex;\n  align-items: center;\n  gap: var(--vwb-space-3);\n  padding: var(--vwb-space-2) var(--vwb-space-3);\n  border: 1px solid var(--vwb-hairline);\n  border-left: 3px solid var(--vwb-warn);\n  border-radius: var(--vwb-radius-sm);\n  background: var(--vwb-layer-card);\n}\n\n.vwb-todo-label {\n  flex: none;\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-13);\n  font-weight: 600;\n}\n\n.vwb-todo-list {\n  display: flex;\n  flex: 1;\n  flex-wrap: wrap;\n  gap: var(--vwb-space-1) var(--vwb-space-3);\n  min-width: 0;\n}\n\n.vwb-todo-link {\n  display: inline-flex;\n  align-items: baseline;\n  gap: var(--vwb-space-2);\n  padding: var(--vwb-space-1) var(--vwb-space-2);\n  border: 0;\n  border-radius: var(--vwb-radius-xs);\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font: inherit;\n  font-size: var(--vwb-fs-13);\n  cursor: pointer;\n}\n\n.vwb-todo-link strong {\n  color: var(--vwb-text);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n}\n\n.vwb-todo-link:hover {\n  background: var(--vwb-warn-soft);\n  color: var(--vwb-text);\n}\n\n.vwb-project-card {\n  gap: var(--vwb-space-3);\n  padding: var(--vwb-space-4);\n  border-radius: var(--vwb-radius);\n  box-shadow: var(--vwb-shadow-card);\n}\n\n.vwb-project-card .vwb-card-title {\n  min-height: 0;\n  font-size: var(--vwb-fs-16);\n  font-weight: 600;\n}\n\n.vwb-card-next {\n  display: flex;\n  align-items: center;\n  gap: var(--vwb-space-2);\n  min-width: 0;\n  padding: var(--vwb-space-2) var(--vwb-space-3);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-layer-canvas);\n}\n\n.vwb-card-next-label {\n  flex: none;\n  padding: 0 var(--vwb-space-2);\n  border-radius: var(--vwb-radius-xs);\n  background: var(--vwb-surface);\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 600;\n  line-height: 20px;\n}\n\n.vwb-card-next[data-tone='warn'] .vwb-card-next-label { background: var(--vwb-warn-soft); color: var(--vwb-warn); }\n.vwb-card-next[data-tone='ok'] .vwb-card-next-label { background: var(--vwb-ok-soft); color: var(--vwb-ok); }\n.vwb-card-next[data-tone='bad'] .vwb-card-next-label { background: var(--vwb-bad-soft); color: var(--vwb-bad); }\n\n.vwb-card-next-text {\n  overflow: hidden;\n  color: var(--vwb-text);\n  font-size: var(--vwb-fs-13);\n  font-weight: 500;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n.vwb-project-card .vwb-card-foot {\n  gap: var(--vwb-space-3);\n}\n\n.vwb-card-meter {\n  flex: 1;\n  min-width: 0;\n}\n\n.vwb-card-pct {\n  flex: none;\n  color: var(--vwb-text-dim);\n  font-family: var(--vwb-mono);\n  font-size: var(--vwb-fs-12);\n}\n\n.vwb-card-meter .vwb-segbar { display: flex; width: 100%; }\n.vwb-project-card { align-items: stretch; }\n.vwb-project-card > .vwb-card-next, .vwb-project-card > .vwb-card-foot { width: 100%; box-sizing: border-box; }\n\n/* ── V4-R3 阶段页框架：紧凑 stepper、画布色 AI 坞、待办条折叠 ─────────── */\n\n.vwb-todo-more {\n  color: var(--vwb-brand);\n  font-weight: 500;\n}\n\n.vwb-stagebar {\n  padding: 0;\n  border: 0;\n  background: transparent;\n}\n\n.vwb-stagebar-track {\n  gap: var(--vwb-space-1);\n  padding: var(--vwb-space-1);\n  border-radius: var(--vwb-radius);\n  background: var(--vwb-layer-canvas);\n}\n\n.vwb-stagebar-item {\n  flex: 1 1 0;\n}\n\n.vwb-stagebar-step {\n  flex: 1;\n  min-width: 0;\n  justify-content: center;\n  gap: var(--vwb-space-2);\n  padding: var(--vwb-space-1) var(--vwb-space-3);\n  min-height: 36px;\n  border-radius: var(--vwb-radius-xs);\n  color: var(--vwb-text-dim);\n}\n\n.vwb-stagebar-step:hover {\n  background: var(--vwb-layer-card);\n}\n\n.vwb-stagebar-step[data-current='true'] {\n  border-color: transparent;\n  background: var(--vwb-layer-card);\n  box-shadow: var(--vwb-shadow-card), inset 0 -2px 0 var(--vwb-brand);\n  color: var(--vwb-text);\n}\n\n.vwb-stagebar-no {\n  width: 20px;\n  height: 20px;\n}\n\n.vwb-stagebar-name {\n  flex-direction: row;\n  align-items: baseline;\n  gap: var(--vwb-space-2);\n}\n\n.vwb-stagebar-name strong {\n  color: inherit;\n  font-weight: 500;\n}\n\n.vwb-stagebar-step[data-current='true'] .vwb-stagebar-name strong {\n  font-weight: 600;\n}\n\n/* 状态靠左侧编号圆点的颜色表达；文字只在当前步或「等你点」时露出 */\n.vwb-stagebar-status {\n  display: none;\n}\n\n.vwb-stagebar-step[data-current='true'] .vwb-stagebar-status,\n.vwb-stagebar-status[data-tone='warn'] {\n  display: inline;\n}\n\n.vwb-dock {\n  border-color: transparent;\n  background: var(--vwb-layer-canvas);\n}\n\n.vwb-dock-log {\n  min-height: 0;\n}\n\n/* ── V4-R4 ①选题 ②口播：句卡降噪、估时条变细、分组标题层级 ───────────── */\n.vwb-ref-card { position: relative; gap: var(--vwb-space-2); overflow: hidden; }\n.vwb-ref-card-head { flex-wrap: nowrap; gap: var(--vwb-space-2); }\n.vwb-ref-card-no { opacity: 0.6; }\n.vwb-ref-card-id {\n  margin-left: auto;\n  padding: 0;\n  background: transparent;\n  opacity: 0.4;\n  transition: opacity 0.15s var(--vwb-ease);\n}\n.vwb-ref-card-version { margin-left: 0; }\n.vwb-ref-card:hover .vwb-ref-card-id,\n.vwb-ref-card[data-selected='true'] .vwb-ref-card-id { opacity: 0.9; }\n.vwb-v2-canvas .vwb-ref-card-id { opacity: 0.4; }\n.vwb-v2-canvas .vwb-ref-card:hover .vwb-ref-card-id,\n.vwb-v2-canvas .vwb-ref-card[data-selected='true'] .vwb-ref-card-id { opacity: 0.9; }\n/* 警告改色条：左侧 3px 状态色，不再整行红字抢眼 */\n.vwb-ref-card[data-problem='true']::before,\n.vwb-ref-card[data-needs-review='true']::before {\n  content: '';\n  position: absolute;\n  inset: 0 auto 0 0;\n  width: 3px;\n  background: var(--vwb-warn);\n}\n.vwb-ref-card[data-problem='true']::before { background: var(--vwb-bad); }\n.vwb-ref-card .vwb-inline-error { display: block; margin-top: var(--vwb-space-1); font-size: var(--vwb-fs-12); }\n/* 总估时条：一行细条，无框 */\n.vwb-estbar { padding: 0; border: 0; background: transparent; display: flex; align-items: center; gap: var(--vwb-space-3); }\n.vwb-estbar-head { margin: 0; gap: var(--vwb-space-3); justify-content: flex-start; white-space: nowrap; color: var(--vwb-text-dim); }\n.vwb-estbar-head > span:first-child { color: var(--vwb-text); font-weight: 600; }\n.vwb-estbar-track { flex: 1 1 auto; height: 4px; }\n/* 分组标题：名称 14 号，计数灰，句 id 清单去掉（卡上已有） */\n.vwb-seg-head { border-bottom: 0; padding-bottom: 0; }\n.vwb-seg-name { font-size: var(--vwb-fs-14); }\n.vwb-seg-keys { display: none; }\n/* AI 坞：去掉标题下分隔线，与画布同色 */\n.vwb-dock-head { border-bottom: 0; padding-bottom: 0; }\n\n/* ── V4-R5 ③分镜 ④预览：镜卡标签降噪，状态只用左侧色条 ──────────────── */\n.vwb-ref-card[data-kind='shot'] .vwb-ref-card-tag,\n.vwb-preview-card .vwb-ref-card-tag {\n  padding: 0;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font-weight: 500;\n  margin-right: var(--vwb-space-1);\n}\n.vwb-ref-card[data-kind='shot'] .vwb-ref-card-tag::after,\n.vwb-preview-card .vwb-ref-card-tag::after { content: ' ·'; opacity: 0.5; }\n.vwb-ref-card[data-kind='shot'] .vwb-ref-card-text,\n.vwb-preview-card .vwb-ref-card-text { font-size: var(--vwb-fs-14); line-height: 1.5; }\n.vwb-preview-card { gap: var(--vwb-space-2); }\n.vwb-preview-card[data-state='pass'],\n.vwb-preview-card[data-state='reject'] { border-color: transparent; }\n.vwb-preview-card::before { content: ''; position: absolute; inset: 0 auto 0 0; width: 3px; background: transparent; }\n.vwb-preview-card[data-state='pass']::before { background: var(--vwb-ok); }\n.vwb-preview-card[data-state='reject']::before { background: var(--vwb-warn); }\n.vwb-preview-card .vwb-ref-card-head .vwb-chip { margin-left: 0; }\n.vwb-preview-card .vwb-inline-actions { justify-content: flex-end; }\n\n/* ===== V4-R6 出片/成片：子页签统一、时间线中性配色、QC 结论优先 ===== */\n.vwb-produce-tab .vwb-chip {\n  display: inline-flex;\n  align-items: center;\n  gap: var(--vwb-space-1);\n  padding: 0;\n  background: transparent;\n  color: var(--vwb-text-dim);\n  font-size: var(--vwb-fs-12);\n  font-weight: 500;\n}\n.vwb-produce-tab .vwb-chip::before {\n  content: '';\n  width: 6px;\n  height: 6px;\n  border-radius: 50%;\n  background: var(--vwb-text-dim);\n  opacity: 0.5;\n}\n.vwb-produce-tab .vwb-chip--ok::before,\n.vwb-produce-tab .vwb-chip--good::before,\n.vwb-produce-tab .vwb-chip--success::before { background: var(--vwb-ok); opacity: 1; }\n.vwb-produce-tab .vwb-chip--warn::before,\n.vwb-produce-tab .vwb-chip--need::before { background: var(--vwb-warn); opacity: 1; }\n.vwb-produce-tab .vwb-chip--bad::before,\n.vwb-produce-tab .vwb-chip--error::before { background: var(--vwb-bad); opacity: 1; }\n.vwb-produce-tab .vwb-chip--brand::before,\n.vwb-produce-tab .vwb-chip--run::before { background: var(--vwb-brand); opacity: 1; }\n\n.vwb-timeline-label { color: var(--vwb-text-dim); }\n.vwb-timeline-lane {\n  background: var(--vwb-surface-2);\n  border-color: var(--vwb-hairline);\n}\n.vwb-timeline-seg {\n  border-right-color: var(--vwb-hairline);\n  background: var(--vwb-surface);\n  color: var(--vwb-text);\n}\n.vwb-timeline-seg:hover { background: var(--vwb-surface-3); }\n.vwb-timeline-lane[data-track='voice'] .vwb-timeline-seg,\n.vwb-timeline-lane[data-track='shot'] .vwb-timeline-seg { background: var(--vwb-surface); }\n.vwb-timeline-lane[data-track='voice'] .vwb-timeline-seg:hover,\n.vwb-timeline-lane[data-track='shot'] .vwb-timeline-seg:hover { background: var(--vwb-surface-3); }\n.vwb-timeline-seg[data-selected='true'] {\n  outline: 2px solid var(--vwb-brand);\n  background: var(--vwb-brand-soft);\n}\n.vwb-timeline-cut { background: var(--vwb-bad); }\n\n.vwb-mix-steps li[data-active='true'] { color: var(--vwb-brand); }\n.vwb-mix-steps li[data-done='true'] { color: var(--vwb-ok); }\n.vwb-mix-progress {\n  background: var(--vwb-surface-2);\n  border-color: var(--vwb-hairline);\n}\n.vwb-mix-progress-bar { background: color-mix(in srgb, var(--vwb-brand) 40%, transparent); }\n\n/* QC：结论放大放最前，表格次之 */\n.vwb-qc .vwb-panel-head { align-items: center; }\n.vwb-qc-verdict {\n  padding: var(--vwb-space-1) var(--vwb-space-3);\n  border-radius: var(--vwb-radius-xs);\n  font-size: var(--vwb-fs-14);\n}\n.vwb-qc-summary strong { font-size: var(--vwb-fs-20); }\n.vwb-qc-table th { font-size: var(--vwb-fs-12); font-weight: 500; color: var(--vwb-text-dim); }\n.vwb-qc-row[data-tone='ok'] .vwb-qc-meta,\n.vwb-qc-row:not([data-tone]) .vwb-qc-meta { opacity: 0.7; }\n.vwb-qc-card {\n  border-color: var(--vwb-bad);\n  background: var(--vwb-bad-soft);\n  border-radius: var(--vwb-radius-sm);\n}\n.vwb-qc-title { color: var(--vwb-bad); }\n\n/* ===== V4-R7 可及性：状态文字对比度、问题色条兜底、版本去重 ===== */\n.vwb-chip--ok { color: var(--vwb-ok-text); }\n.vwb-chip--warn, .vwb-chip--need { color: var(--vwb-warn-text); }\n.vwb-chip--bad { color: var(--vwb-bad-text); }\n.vwb-qc-verdict[data-tone='ok'], .vwb-qc-summary strong[data-tone='ok'] { color: var(--vwb-ok-text); }\n.vwb-qc-summary strong[data-tone='warn'] { color: var(--vwb-warn-text); }\n.vwb-qc-verdict[data-tone='bad'], .vwb-qc-summary strong[data-tone='bad'] { color: var(--vwb-bad-text); }\n.vwb-inline-error { color: var(--vwb-bad-text); }\n/* 问题句色条：用 inset 阴影兜底，不依赖伪元素（真机曾不显示） */\n.vwb-ref-card[data-problem='true'] { box-shadow: inset 3px 0 0 var(--vwb-bad); }\n.vwb-ref-card[data-needs-review='true']:not([data-problem='true']) { box-shadow: inset 3px 0 0 var(--vwb-warn); }\n/* 页头版本号：只作弱提示，不再与关卡 chip 抢两份 */\n.vwb-v2-canvas-tools > .vwb-chip.vwb-mono { background: transparent; padding: 0; color: var(--vwb-text-dim); font-size: var(--vwb-fs-12); }\n/* ④ 预览卡：通过状态只留左色条，不再在卡顶重复文字 */\n.vwb-preview-card[data-state='pass'] .vwb-ref-card-head .vwb-chip--ok { display: none; }\n/* 键盘可达：可聚焦卡片与分段控件焦点环 */\n.vwb-ref-card:focus-visible, .vwb-produce-tab:focus-visible, .vwb-seg:focus-visible { outline: 2px solid var(--vwb-brand); outline-offset: 2px; }\n";

// client-src/App.jsx
var import_react44 = __toESM(require("react"), 1);

// client-src/api.js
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
    updatedAtLabel: "",
    // 同 Host detail：每个阶段都带 stale（默认没过期），界面统一读 stage.stale?.stale。
    stale: { stale: false }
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
    projects: clone(state2.projects).map((project) => ({ ...project, v2: mockProjectV2(project) })),
    defaults: clone(state2.defaults)
  };
}
function mockCreateProject(input = {}) {
  const state2 = mockState();
  const title = String(input.title ?? "").trim() || (input.draft === true ? "待定题" : "");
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
  const templateSrc = String(input.templateSrc ?? "").trim();
  let skeleton = null;
  if (input.fromTemplate !== false && templateSrc !== "") {
    const tpl = mockTemplateInfo(templateSrc);
    const lines = tpl.scenes.map((scene) => ({
      key: scene.key,
      text: "",
      silent: scene.key === "tag" ? 2.6 : null
    }));
    const empty = mockAnalyze([]);
    if (!state2.copy || typeof state2.copy !== "object") state2.copy = {};
    state2.copy[slug] = {
      doc: {
        version: null,
        lines: [],
        metrics: empty.metrics,
        problems: empty.problems,
        updatedAtLabel: ""
      },
      versions: [],
      history: { v001: lines },
      labels: { v001: stamp.atLabel },
      notes: { v001: "按模板新建：段落骨架（正文待填）" }
    };
    mockRebuildCopyVersions(state2.copy[slug]);
    const copyStage = project.stages.find((stage) => stage.id === "copy");
    if (copyStage) {
      copyStage.state = "todo";
      copyStage.stateLabel = STATE_LABEL.todo;
      copyStage.version = null;
      copyStage.note = `按模板新建：${tpl.scenes.length} 段骨架（正文待填）`;
      copyStage.updatedAtLabel = stamp.atLabel;
    }
    skeleton = { version: "v001", scenes: clone(tpl.scenes) };
  }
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
      ...skeleton ? [
        {
          at: stamp.at,
          atLabel: stamp.atLabel,
          action: "seed",
          stage: "copy",
          version: skeleton.version,
          note: `按模板新建骨架 ${skeleton.scenes.length} 段`,
          by: "工作台"
        }
      ] : [],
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
  if (input.draft === true) mockSaveChatState(slug, { stage: "topic" });
  return { project: clone(project), seeded: Boolean(skeleton) };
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
function mockWriteBrief(slug, fields = {}) {
  const state2 = mockState();
  const entry = findInternalDetail(slug);
  const stage = entry.project.stages.find((item) => item.id === "brief");
  if (!stage) throw new Error("项目里没有选题阶段。");
  const current = Number.parseInt(String(stage.version ?? "v000").replace(/^v/, ""), 10);
  const version = `v${String(Number.isFinite(current) ? current + 1 : 1).padStart(3, "0")}`;
  const stamp = nowStamp();
  stage.state = "needs_review";
  stage.stateLabel = STATE_LABEL.needs_review;
  stage.version = version;
  stage.note = [fields.audience ? `受众：${fields.audience}` : "", fields.thesis ? `论点：${fields.thesis}` : ""].filter(Boolean).join("；");
  stage.updatedAtLabel = stamp.atLabel;
  refreshProject(entry.project, stamp);
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: "run",
    stage: "brief",
    version,
    note: "补登选题三件套",
    by: "工作台"
  });
  syncBriefList(state2, entry.project);
  return {
    project: clone(entry.project),
    brief: { version, markdown: "", checks: [] }
  };
}
function mockProjectV2(project) {
  const stageOf = (id) => mockProjectStageOf(project.slug, id)?.state ?? "todo";
  const preview = mockPreviewProgress(project.slug);
  const stages = [
    { key: "topic", name: "选题", gate: "定题", state: stageOf("brief") },
    { key: "script", name: "口播稿", gate: "口播定稿", state: stageOf("copy") },
    { key: "storyboard", name: "分镜", gate: "分镜定稿", state: stageOf("storyboard") },
    { key: "preview", name: "分镜预览", gate: "预览通过", state: preview.allPassed ? "needs_review" : stageOf("preview") },
    { key: "produce", name: "出片", gate: "", state: stageOf("mux") === "done" ? "done" : stageOf("render") },
    { key: "final", name: "成片确认", gate: "成片通过", state: stageOf("qc") }
  ].map((stage) => ({ ...stage, stateText: stage.state === "done" ? "已定" : stage.state === "needs_review" ? "待开哥确认" : stage.state === "failed" ? "出错" : stage.state === "running" ? "进行中" : "待定" }));
  const done = stages.filter((stage) => stage.state === "done").length;
  const nextStage = stages.find((stage) => stage.state !== "done") ?? null;
  const gateWaiting = nextStage && nextStage.gate && (nextStage.state === "needs_review" || nextStage.key === "final" || nextStage.key === "preview");
  const nextText = !nextStage ? "6 个阶段已定 · 可以归档" : gateWaiting ? `等你点：${nextStage.gate}` : `下一步：${nextStage.name}`;
  const waitingGate = stages.find((stage) => stage.state === "needs_review" && stage.gate)?.gate ?? "";
  return { total: 6, done, stages, counts: { done, needs_review: stages.filter((s) => s.state === "needs_review").length, running: stages.filter((s) => s.state === "running").length, failed: stages.filter((s) => s.state === "failed").length, todo: stages.filter((s) => s.state === "todo").length }, nextText, waitingGate, delivered: done === 6 };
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
  mockAfterCopySaved(slug, version, normalized, label);
  return { copy: clone(entry.doc), versions: clone(entry.versions) };
}
function mockAfterCopySaved(slug, version, lines, label) {
  const state2 = mockState();
  const detail = findInternalDetail(slug);
  const project = detail.project;
  const copyStage = project.stages.find((stage) => stage.id === "copy");
  const stamp = { at: (/* @__PURE__ */ new Date()).toISOString(), atLabel: label };
  if (copyStage) {
    const wasDone = copyStage.state === "done";
    copyStage.state = "needs_review";
    copyStage.stateLabel = STATE_LABEL.needs_review;
    copyStage.version = version;
    copyStage.note = `保存文案 ${version}，等开哥重新通过`;
    copyStage.updatedAtLabel = label;
    if (wasDone) {
      const reason = `文案已改（${version}），需要重新通过并重配`;
      if (!project.stale || typeof project.stale !== "object") project.stale = {};
      for (const id of ["voice", "timeline", "compose", "contact-sheet", "render", "qc"]) {
        const stage = project.stages.find((item) => item.id === id);
        if (!stage) continue;
        project.stale[id] = { reason, since: version, at: stamp.at };
        stage.stale = { stale: true, reason, since: version, at: stamp.at };
      }
      detail.history.unshift({
        at: stamp.at,
        atLabel: stamp.atLabel,
        action: "run",
        stage: "copy",
        version,
        note: "改稿：copy 退回「待开哥确认」，voice/timeline/compose/contact-sheet/render/qc 标过期",
        by: "工作台"
      });
    }
  }
  refreshProject(project, stamp);
  syncBriefList(state2, project);
  const voiceEntry = state2.voice?.[slug];
  const doc = voiceEntry?.doc;
  if (!doc || !Array.isArray(doc.lines) || doc.lines.length === 0) return;
  const byKey = new Map((lines ?? []).map((line) => [line.key, String(line.text ?? "").trim()]));
  const nextLines = doc.lines.map((line) => {
    if (line.silent) return { ...line, needRender: false };
    const text = byKey.get(line.key);
    const changed = text === void 0 || text !== String(line.text ?? "").trim();
    return { ...line, needRender: changed };
  });
  const pending = nextLines.filter((line) => !line.silent && line.needRender).length;
  voiceEntry.doc = {
    ...doc,
    lines: nextLines,
    pending,
    complete: pending === 0,
    updatedAtLabel: label
  };
  voiceEntry.plan = typeof state2.makeVoicePlan === "function" ? state2.makeVoicePlan(voiceEntry.doc) : voiceEntry.plan;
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
function round3(value) {
  return Math.round(value * 1e3) / 1e3;
}
function bumpVersion(version) {
  const number = Number.parseInt(String(version ?? "v000").replace(/^v/i, ""), 10);
  return `v${String(Number.isFinite(number) ? number + 1 : 1).padStart(3, "0")}`;
}
function estimateSeconds(text) {
  return round3(Math.max(1, String(text ?? "").length / 5));
}
function mockVoiceEntry(slug) {
  const state2 = mockState();
  if (!state2.voice || typeof state2.voice !== "object") state2.voice = {};
  let entry = state2.voice[slug];
  if (!entry) {
    const voice = state2.settings?.voiceZh ?? "zh-CN-YunjianNeural";
    entry = {
      doc: {
        version: null,
        voice,
        rate: "+6%",
        pitch: "-2Hz",
        complete: false,
        totalSeconds: 0,
        updatedAtLabel: "",
        lines: [],
        pending: 0
      },
      plan: {
        lang: "zh",
        voice,
        rate: "+6%",
        pitch: "-2Hz",
        lines: [],
        todo: [],
        totalSeconds: 0
      }
    };
    state2.voice[slug] = entry;
  }
  return entry;
}
function mockGetVoice(slug) {
  const entry = mockVoiceEntry(slug);
  return { voice: clone(entry.doc), plan: clone(entry.plan) };
}
function mockQueueState() {
  const state2 = mockState();
  if (!state2.queue || typeof state2.queue !== "object") {
    state2.queue = { summary: { counts: {}, total: 0 }, jobs: [] };
  }
  if (!Array.isArray(state2.queue.jobs)) state2.queue.jobs = [];
  return state2.queue;
}
function mockJobView(job) {
  return {
    id: job.id,
    seq: job.seq ?? null,
    label: job.label,
    stage: job.stage ?? null,
    kind: job.kind ?? "stage",
    status: job.status,
    attempts: job.attempts ?? 0,
    progress: job.progress ?? null,
    startedAt: job.startedAt ?? null,
    finishedAt: job.finishedAt ?? null,
    startedAtLabel: job.startedAtLabel ?? "",
    finishedAtLabel: job.finishedAtLabel ?? "",
    exitSummary: job.exitSummary ?? null,
    // W8：队列自己写的原因（失败/被中断/取消）+ 能不能重试，界面要能直接看到。
    error: job.error ?? null,
    canResume: ["failed", "interrupted", "cancelled"].includes(job.status)
  };
}
function mockQueueSummary(queue) {
  const counts = {};
  for (const job of queue.jobs) {
    if (job && typeof job.status === "string") counts[job.status] = (counts[job.status] ?? 0) + 1;
  }
  return { counts, total: queue.jobs.length };
}
function mockFinishVoice(slug) {
  const entry = mockVoiceEntry(slug);
  const doc = entry.doc;
  const version = bumpVersion(doc.version);
  const lines = (Array.isArray(doc.lines) ? doc.lines : []).map((line) => {
    if (line.silent) return { ...line, status: "silent", needRender: false };
    const durationSeconds = line.durationSeconds ?? estimateSeconds(line.text);
    const fileName = `${String(line.index).padStart(2, "0")}-${line.key}.wav`;
    return {
      ...line,
      status: "ready",
      needRender: false,
      fileExists: true,
      durationSeconds,
      url: mediaUrl(slug, `stages/voice/${version}/voice/zh/${fileName}`)
    };
  });
  entry.doc = {
    ...doc,
    version,
    lines,
    pending: 0,
    complete: true,
    totalSeconds: round3(lines.reduce((sum, line) => sum + (line.durationSeconds ?? 0), 0)),
    updatedAtLabel: shanghaiLabel()
  };
  const state2 = mockState();
  entry.plan = typeof state2.makeVoicePlan === "function" ? state2.makeVoicePlan(entry.doc) : entry.plan;
  try {
    const detail = findInternalDetail(slug);
    const stage = detail.project.stages.find((item) => item.id === "voice");
    if (stage) {
      stage.state = "done";
      stage.stateLabel = STATE_LABEL.done;
      stage.version = version;
      stage.note = "配音完成";
      stage.updatedAtLabel = shanghaiLabel();
      stage.stale = { stale: false };
      if (detail.project.stale && Object.prototype.hasOwnProperty.call(detail.project.stale, "voice")) {
        delete detail.project.stale.voice;
      }
      refreshProject(detail.project);
      syncBriefList(state2, detail.project);
    }
  } catch {
  }
}
function mockTickQueue(queue) {
  const now = Date.now();
  for (const job of queue.jobs) {
    if (!job || typeof job !== "object") continue;
    if (job._cancelPending && job.status === "running") {
      delete job._cancelPending;
      job.status = "cancelled";
      job.finishedAt = new Date(now).toISOString();
      job.finishedAtLabel = shanghaiLabel(new Date(now));
      job.error = "cancelled";
      job.progress = {
        percent: Number(job.progress?.percent) || 0,
        line: "当前 ffmpeg 已收尾，已产出的文件保留"
      };
      job.exitSummary = {
        code: null,
        durationMs: job.startedAtMs ? now - job.startedAtMs : 0,
        stdoutTail: "任务被取消：当前 ffmpeg 已收尾，已产出的文件保留"
      };
      continue;
    }
    if (job.status === "queued") {
      job.status = "running";
      job.startedAtMs = now;
      job.error = null;
      job.startedAt = new Date(now).toISOString();
      job.startedAtLabel = shanghaiLabel(new Date(now));
      job.attempts = 1;
      job.progress = { percent: 0, line: "开始执行…" };
    }
    if (job.status !== "running" || !job.startedAtMs) continue;
    const durationMs = Number(job._durationMs) || 8e3;
    const ratio = Math.min(1, (now - job.startedAtMs) / durationMs);
    const steps = Array.isArray(job._steps) ? job._steps.filter(Boolean) : null;
    if (ratio >= 1) {
      job.status = "completed";
      job.finishedAt = new Date(now).toISOString();
      job.finishedAtLabel = shanghaiLabel(new Date(now));
      if (steps) {
        const kind = job._w5Kind === "mix" ? "混音" : "成片";
        job.progress = { percent: 100, line: `完成：${kind}已产出` };
        job.exitSummary = {
          code: 0,
          durationMs: now - job.startedAtMs,
          stdoutTail: `${kind}完成，已写入 out/ 并刷新版本指针`
        };
        if (job._w5Slug) mockFinishW5(job._w5Slug, job._w5Kind);
        continue;
      }
      const totalLines2 = Math.max(1, Number(job._total) || 1);
      job.progress = { percent: 100, line: `完成：${totalLines2} 句已配好` };
      job.exitSummary = {
        code: 0,
        durationMs: now - job.startedAtMs,
        stdoutTail: "配音完成，已写入新版本"
      };
      if (job._voiceSlug) mockFinishVoice(job._voiceSlug);
      continue;
    }
    if (steps) {
      const index = Math.min(steps.length - 1, Math.floor(ratio * steps.length));
      job.progress = {
        percent: Math.max(0, Math.min(99, Math.round(ratio * 100))),
        line: steps[index]
      };
      continue;
    }
    const totalLines = Math.max(1, Number(job._total) || 1);
    const done = Math.min(totalLines, Math.floor(ratio * totalLines));
    const key = Array.isArray(job._keys) ? job._keys[Math.min(done, totalLines - 1)] : "";
    job.progress = {
      percent: Math.max(0, Math.min(99, Math.round(ratio * 100))),
      line: `第 ${Math.min(done + 1, totalLines)}/${totalLines} 句${key ? `：${key}.wav` : ""} 合成中…`
    };
  }
  queue.summary = mockQueueSummary(queue);
}
function mockGetQueue() {
  const state2 = mockState();
  const produce = state2.produceJob;
  if (produce) {
    produce.polls = (produce.polls ?? 0) + 1;
    if (produce.polls === 1) produce.progress = { percent: 40, line: "第 2/3 步：渲染" };
    else if (produce.polls === 2) produce.progress = { percent: 75, line: "第 3/3 步：QC" };
    else {
      produce.status = "completed";
      produce.progress = { percent: 100, line: "QC 已完成" };
      produce.finishedAt = (/* @__PURE__ */ new Date()).toISOString();
    }
    return { jobs: [clone(produce)] };
  }
  const queue = mockQueueState();
  mockTickQueue(queue);
  return { summary: clone(queue.summary), jobs: queue.jobs.map((job) => clone(mockJobView(job))) };
}
function mockStartVoice(slug, options = {}) {
  const entry = mockVoiceEntry(slug);
  const plan = entry.plan ?? { lines: [], todo: [] };
  const lines = Array.isArray(plan.lines) ? plan.lines : [];
  if (lines.length === 0) {
    return {
      queued: false,
      reason: "还没有可配音的文案：先去「文案」页保存一版，再来配音。",
      plan: clone(plan)
    };
  }
  const keys = Array.isArray(options.keys) ? options.keys.map(String).filter(Boolean) : [];
  const todo = lines.filter((line) => line.needRender && !line.silent);
  if (todo.length === 0 && keys.length === 0 && !options.force) {
    return { queued: false, reason: "所有句子都已配好，无需重配。", plan: clone(plan) };
  }
  const targets = keys.length > 0 ? lines.filter((line) => keys.includes(line.key) && !line.silent) : todo.length > 0 ? todo : lines.filter((line) => !line.silent);
  if (targets.length === 0) {
    return {
      queued: false,
      reason: `没有要重配的句子：文案里找不到这些 key（${keys.join("、") || "空"}）。`,
      plan: clone(plan)
    };
  }
  const label = keys.length > 0 ? keys.length >= todo.length ? `重配整批 ${slug}（${keys.length} 句）` : `重配 ${keys.length} 句 ${slug}` : `配音 ${slug}（${plan.todo?.length ?? targets.length} 句）`;
  const queue = mockQueueState();
  const seq = queue.jobs.reduce((max, job2) => Math.max(max, Number(job2.seq) || 0), 0) + 1;
  const job = {
    id: `j-mock-${seq}`,
    seq,
    label,
    stage: "voice",
    kind: "stage",
    status: "queued",
    attempts: 0,
    progress: { percent: 0, line: "已入队，等待执行…" },
    startedAt: null,
    startedAtLabel: "",
    finishedAt: null,
    finishedAtLabel: "",
    exitSummary: null,
    _voiceSlug: slug,
    _total: targets.length,
    _keys: targets.map((line) => line.key),
    _durationMs: 8e3
  };
  queue.jobs.unshift(job);
  queue.summary = mockQueueSummary(queue);
  return { queued: true, job: clone(mockJobView(job)), plan: clone(plan) };
}
function mockTimelineEntry(slug) {
  const state2 = mockState();
  if (!state2.timeline || typeof state2.timeline !== "object") state2.timeline = {};
  let entry = state2.timeline[slug];
  if (!entry || !entry.doc) {
    entry = {
      doc: {
        version: null,
        fps: Number(state2.settings?.fps) || 30,
        createdAtLabel: "",
        scenes: [],
        issues: [],
        totalSeconds: 0,
        ok: false
      }
    };
    state2.timeline[slug] = entry;
  }
  return entry;
}
function mockAnalyzeTimeline(scenes) {
  const state2 = mockState();
  if (typeof state2.analyzeTimeline !== "function") {
    throw new Error("演示数据缺少 analyzeTimeline（dev/mock.js 版本不一致，重新构建预览页再试）。");
  }
  return clone(state2.analyzeTimeline(scenes));
}
function mockGetTimeline(slug) {
  const entry = mockTimelineEntry(slug);
  return { timeline: clone(entry.doc) };
}
function mockNormalizeTimelineScenes(raw) {
  if (!Array.isArray(raw)) throw new Error("时间线必须是数组");
  return raw.map((scene) => {
    const source = scene && typeof scene === "object" ? scene : {};
    const start = round3(Math.max(0, Number(source.start) || 0));
    const end = round3(Math.max(start, Number(source.end) || 0));
    return {
      rawKey: typeof source.key === "string" ? source.key.trim() : "",
      start,
      end,
      silent: Boolean(source.silent),
      text: String(source.text ?? ""),
      picture: String(source.picture ?? ""),
      asset: String(source.asset ?? ""),
      status: String(source.status ?? "mapped")
    };
  }).sort((a, b) => a.start - b.start).map((scene, index) => ({
    index: index + 1,
    key: scene.rawKey || `scene-${index + 1}`,
    start: scene.start,
    end: scene.end,
    duration: round3(scene.end - scene.start),
    silent: scene.silent,
    text: scene.text,
    picture: scene.picture,
    asset: scene.asset,
    status: scene.status,
    peaks: [],
    audioPath: null
  }));
}
function mockAttachPeaks(entry, scenes) {
  const state2 = mockState();
  const previous = new Map((entry.doc?.scenes ?? []).map((scene) => [scene.key, scene.peaks ?? []]));
  const makePeaks = typeof state2.makePeaks === "function" ? state2.makePeaks : null;
  return scenes.map((scene) => {
    if (scene.silent) return { ...scene, peaks: [] };
    const old = previous.get(scene.key);
    if (Array.isArray(old) && old.length > 0) return { ...scene, peaks: old.slice(0, 240) };
    return { ...scene, peaks: makePeaks ? makePeaks(scene.key, 160) : [] };
  });
}
function mockPersistTimeline(entry, scenes) {
  const analysis = mockAnalyzeTimeline(scenes);
  const version = bumpVersion(entry.doc?.version);
  entry.doc = {
    version,
    fps: Number(entry.doc?.fps) || 30,
    createdAtLabel: shanghaiLabel(),
    scenes: clone(scenes),
    issues: clone(analysis.issues),
    totalSeconds: analysis.totalSeconds,
    ok: analysis.ok
  };
  return { built: version, timeline: clone(entry.doc) };
}
function mockBuildTimeline(slug) {
  const entry = mockTimelineEntry(slug);
  const voice = mockVoiceEntry(slug).doc;
  const lines = Array.isArray(voice.lines) ? voice.lines : [];
  if (lines.length === 0) throw new Error("还没有配音，先跑「配音」再生成时间线。");
  const previousByKey = new Map((entry.doc?.scenes ?? []).map((scene) => [scene.key, scene]));
  let cursor = 0;
  const scenes = lines.map((line, index) => {
    const silent = Boolean(line.silent);
    const duration = silent ? line.silent : line.durationSeconds ?? estimateSeconds(line.text);
    const start = round3(cursor);
    const end = round3(start + duration);
    cursor = end + (silent ? 0 : 0.35);
    const previous = previousByKey.get(line.key) ?? null;
    return {
      index: index + 1,
      key: line.key,
      start,
      end,
      duration: round3(duration),
      silent,
      text: line.text,
      picture: previous?.picture ?? "",
      asset: previous?.asset ?? "",
      status: previous?.status ?? "mapped",
      peaks: [],
      audioPath: null
    };
  });
  return mockPersistTimeline(entry, mockAttachPeaks(entry, scenes));
}
function mockSaveTimeline(slug, rawScenes) {
  const entry = mockTimelineEntry(slug);
  const normalized = mockNormalizeTimelineScenes(rawScenes);
  if (normalized.length === 0) throw new Error("时间线是空的，没什么可保存。");
  return mockPersistTimeline(entry, mockAttachPeaks(entry, normalized));
}
function mockGetAssets(slug) {
  const state2 = mockState();
  const doc = state2.assets?.[slug];
  if (doc) {
    return {
      assets: clone({
        ...doc,
        items: (doc.items ?? []).map((item) => ({ ...item, url: mockAssetUrl(item) }))
      })
    };
  }
  return {
    assets: {
      items: [],
      counts: { video: 0, image: 0, audio: 0 },
      total: 0,
      checks: [],
      missing: [],
      storyboardRows: 0,
      ok: true
    }
  };
}
function mockAssetUrl(item) {
  if (item?.kind === "audio") {
    const wav = mockSilenceWav();
    if (wav) return wav;
  }
  if (item?.kind === "image") return "data:image/png;base64,";
  return "data:video/mp4;base64,";
}
function mockSilenceWav() {
  if (typeof btoa !== "function") return "";
  const sampleRate = 4e3;
  const samples = Math.round(sampleRate * 0.15);
  const dataSize = samples * 2;
  const bytes = new Uint8Array(44 + dataSize);
  const view = new DataView(bytes.buffer);
  const ascii = (offset, text) => {
    for (let index = 0; index < text.length; index += 1) {
      bytes[offset + index] = text.charCodeAt(index);
    }
  };
  ascii(0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);
  ascii(8, "WAVE");
  ascii(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  ascii(36, "data");
  view.setUint32(40, dataSize, true);
  let binary = "";
  for (let index = 0; index < bytes.length; index += 1) {
    binary += String.fromCharCode(bytes[index]);
  }
  try {
    return `data:audio/wav;base64,${btoa(binary)}`;
  } catch {
    return "";
  }
}
var EMPTY_FINAL_BUNDLE = {
  final: { exists: false },
  mix: { exists: false, timelineVersion: null, timelineSeconds: 0 },
  qc: { exists: false }
};
var P4C_DEMO_FINAL = {
  final: {
    exists: true,
    file: "out/breaking-sci-demo-zh-1080x1920.mp4",
    name: "breaking-sci-demo-zh-1080x1920.mp4",
    url: "/video-workbench/media?project=ep05-wrist&rel=out%2Fdemo.mp4",
    mode: "imported-run-video",
    durationSeconds: 68.08,
    picture: { source: "imported-run", version: "run:1796572931630" },
    mix: { version: "v020@2026-12-09 10:15", timelineVersion: "v020" }
  },
  mix: { version: "v020@2026-12-09 10:15", timelineVersion: "v020", lufs: -14.2, truePeak: -1.5 },
  qc: {
    exists: true,
    ok: true,
    passed: 22,
    total: 22,
    errors: [],
    warnings: [],
    checks: [
      { id: "duration-timeline", label: "时长与时间线一致", ok: true, level: "error", expected: "68.08s", actual: "68.08s" },
      { id: "loudness", label: "整体响度", ok: true, level: "error", expected: "−14 ±0.5 LUFS", actual: "-14.2 LUFS" },
      { id: "true-peak", label: "真峰", ok: true, level: "error", expected: "≤ −1.0 dBTP", actual: "-4.2 dBTP" },
      { id: "audio-bitrate", label: "音频码率", ok: true, level: "warn", expected: "≥ 160 kbps", actual: "172 kbps" }
    ]
  },
  placeholder: false
};
function mockGetFinal(slug) {
  const demoFlag = typeof window !== "undefined" && window.__VWB_MOCK_FINAL_DEMO__;
  if (slug === "ep05-wrist" && (demoFlag || !mockState().final?.[slug])) {
    const demo = clone(P4C_DEMO_FINAL);
    if (typeof window !== "undefined" && window.__VWB_MOCK_FINAL_QC_FAIL__) {
      demo.qc.ok = false;
      demo.qc.errors = ["loudness"];
      demo.qc.checks = demo.qc.checks.map((item) => item.id === "loudness" ? { ...item, ok: false, actual: "-9.2 LUFS" } : item);
    }
    return demo;
  }
  const state2 = mockState();
  const bundle = state2.final?.[slug] ?? null;
  if (!bundle) return { ...clone(EMPTY_FINAL_BUNDLE), placeholder: true };
  const final = bundle.final ?? { exists: false };
  return {
    final: clone(final),
    mix: clone(bundle.mix ?? EMPTY_FINAL_BUNDLE.mix),
    qc: clone(bundle.qc ?? { exists: false }),
    placeholder: final.exists ? final.mode === "placeholder-subtitles" : true
  };
}
var MOCK_W5_STEPS = {
  render: ["准备：读时间线与混音…", "生成中文字幕块（ASS）…", "ffmpeg 逐段渲帧 + 编码…", "抽 6 张关键帧拼图…"],
  mix: ["tighten 压停顿…", "按时间线拼音频…", "响度归一（-14 LUFS）…"],
  template: [
    "读模板段落（index.html）与文案键…",
    "Chromium 逐帧渲 3D 画面（1080×1920@30）…",
    "ffmpeg 编码 + 烧中文字幕…",
    "抽 6 张关键帧拼图…"
  ]
};
function mockStartW5Job(slug, kind) {
  const queue = mockQueueState();
  const seq = queue.jobs.reduce((max, job2) => Math.max(max, Number(job2.seq) || 0), 0) + 1;
  const job = {
    id: `j-w5-${kind}-${seq}`,
    seq,
    label: kind === "mix" ? `混音 ${slug}` : `渲染成片 ${slug}`,
    stage: kind === "mix" ? "mux" : "render",
    kind: "stage",
    status: "queued",
    attempts: 0,
    progress: { percent: 0, line: "已入队，等待执行…" },
    startedAt: null,
    startedAtLabel: "",
    finishedAt: null,
    finishedAtLabel: "",
    exitSummary: null,
    _w5Slug: slug,
    _w5Kind: kind,
    _steps: MOCK_W5_STEPS[kind],
    _durationMs: kind === "mix" ? 7e3 : 11e3
  };
  queue.jobs.unshift(job);
  queue.summary = mockQueueSummary(queue);
  return { queued: true, job: clone(mockJobView(job)) };
}
function mockFinishW5(slug, kind) {
  const state2 = mockState();
  const bundle = state2.final?.[slug];
  if (!bundle) return;
  const label = shanghaiLabel();
  if (kind === "mix") {
    bundle.mix = {
      ...bundle.mix,
      exists: true,
      createdAt: label,
      file: bundle.mix?.file ?? "out/mix-zh.wav",
      lufs: -14.3,
      truePeak: -1.5,
      stale: false
    };
    bundle.final = {
      ...bundle.final,
      mix: {
        version: bumpVersion(bundle.final?.mix?.version ?? "v010"),
        timelineVersion: bundle.final?.mix?.timelineVersion ?? bundle.mix.timelineVersion ?? null,
        lufs: -14.3,
        truePeak: -1.5,
        tightened: true
      }
    };
    return;
  }
  const stamp = label.replace(/[: ]/g, "-");
  const base = `breaking-sci-ep05-zh-1080x1920-${stamp}`;
  const templateMode = kind === "template";
  bundle.final = {
    ...bundle.final,
    exists: true,
    createdAt: label,
    // 导入过 run 真画面的项目，重渲后模式保持不变（真机由 --picture run 决定）。
    // 模板渲染固定写 template-frames：画面由 TEMPLATE 逐帧渲出。
    mode: templateMode ? "template-frames" : bundle.final?.mode === "imported-run-video" ? "imported-run-video" : "placeholder-subtitles",
    file: `out/${base}.mp4`,
    name: `${base}.mp4`,
    contactSheet: `out/check/${base}-frames.jpg`,
    ...templateMode ? {
      mix: {
        ...bundle.final?.mix ?? {},
        timelineVersion: bundle.mix?.timelineVersion ?? bundle.final?.mix?.timelineVersion ?? null
      },
      recomposed: false
    } : {}
  };
  bundle.qc = { exists: false };
}
function mockRunQc(slug) {
  const state2 = mockState();
  const bundle = state2.final?.[slug];
  if (!bundle || bundle.final?.exists !== true) {
    throw new Error("还没有成片：先渲染一版，再跑质检。");
  }
  const source = bundle.qcAfterRun ?? bundle.qc;
  if (!source || source.exists !== true) {
    throw new Error("演示数据缺少质检报告（dev/mock.js 版本不一致，重新构建预览页再试）。");
  }
  const report = clone(source);
  report.createdAt = shanghaiLabel();
  bundle.qc = clone(report);
  return { report };
}
function mockGetVersions(slug) {
  const state2 = mockState();
  const bundle = state2.versions?.[slug] ?? null;
  if (!bundle) return { stages: [], history: [] };
  return { stages: clone(bundle.stages ?? []), history: clone(bundle.history ?? []) };
}
function mockSetCurrentVersion(slug, stageId, versionId) {
  const state2 = mockState();
  const bundle = state2.versions?.[slug] ?? null;
  if (!bundle) throw new Error("这个项目还没有任何版本，不能切当前版本。");
  const stage = (bundle.stages ?? []).find((item) => item.id === stageId);
  if (!stage) throw new Error(`项目里没有阶段「${stageId}」的版本记录。`);
  const version = String(versionId ?? "");
  if (!(stage.versions ?? []).some((item) => item.id === version)) {
    throw new Error(`版本不存在：${stageId}/${version}（现有：${(stage.versions ?? []).map((item) => item.id).join("、") || "无"}）`);
  }
  stage.current = version;
  stage.versions = stage.versions.map((item) => ({ ...item, current: item.id === version }));
  return { stage: stageId, current: version };
}
function mockGetImportedRun(slug) {
  const state2 = mockState();
  const manifest = state2.importedRuns?.[slug] ?? null;
  if (!manifest) return { run: { exists: false } };
  const video = (manifest.copied ?? []).find((item) => /video-only/.test(String(item.rel ?? ""))) ?? null;
  return {
    run: {
      exists: Boolean(video),
      ...clone(manifest),
      video: video ? clone(video) : null,
      url: video ? "data:video/mp4;base64," : null
    }
  };
}
function mockImportRun(slug, options = {}) {
  const state2 = mockState();
  const from = String(options.from ?? "").trim();
  const lang = String(options.lang ?? "").toLowerCase() === "en" ? "en" : "zh";
  if (from === "") throw new Error("缺少 run 目录路径（from）。");
  const runName = from.replace(/[\\/]+$/, "").split(/[\\/]/).pop() || "run";
  const copied = [
    { file: `assets/run-${lang}/video-only.mp4`, rel: `assets/run-${lang}/video-only.mp4`, bytes: 62914560 },
    {
      file: `assets/run-${lang}/${runName}-final.mp4`,
      rel: `assets/run-${lang}/${runName}-final.mp4`,
      bytes: 63176704
    }
  ];
  const manifest = {
    importedAt: shanghaiLabel(),
    source: from,
    lang,
    copied,
    sourceMeta: {
      durationSeconds: 78.6,
      width: 1080,
      height: 1920,
      fps: 30,
      frames: 2358,
      hasAudio: false,
      framesInRun: 2358
    },
    note: "只读源 run；这里复制的是 video-only.mp4（真画面、无音轨）与参考成片，帧序列没复制",
    dir: `${from.replace(/[\\/]+$/, "")}\\${lang}`
  };
  if (!state2.importedRuns || typeof state2.importedRuns !== "object") state2.importedRuns = {};
  state2.importedRuns[slug] = clone(manifest);
  const doc = state2.assets?.[slug];
  if (doc) {
    const known = new Set((doc.items ?? []).map((item) => item.rel));
    const added = copied.filter((item) => !known.has(item.rel)).map((item) => ({
      id: `run-${lang}-${String(item.rel).split("/").pop().replace(/\.[^.]+$/, "")}`,
      file: String(item.rel).split("/").pop(),
      rel: item.rel,
      kind: "video",
      bytes: item.bytes,
      modifiedAtLabel: shanghaiLabel()
    }));
    if (added.length > 0) {
      doc.items = [...added, ...doc.items ?? []];
      doc.counts = { ...doc.counts ?? {}, video: Number(doc.counts?.video ?? 0) + added.length };
      doc.total = doc.items.length;
    }
  }
  return {
    imported: clone(manifest),
    run: { exists: true, ...clone(manifest), video: clone(copied[0]), url: "data:video/mp4;base64," }
  };
}
function mockPruneVersions(slug, options = {}) {
  const state2 = mockState();
  const bundle = state2.versions?.[slug] ?? null;
  if (!bundle) throw new Error("这个项目还没有任何版本，不用清理。");
  const rawKeep = Number(options.keep);
  const keep = Math.min(20, Math.max(1, Number.isFinite(rawKeep) ? Math.trunc(rawKeep) : 3));
  const dryRun = options.confirm !== true;
  const results = (bundle.stages ?? []).map((stage) => {
    const ids = (stage.versions ?? []).map((item) => item.id).sort((a, b) => String(a).localeCompare(String(b)));
    const keepSet = new Set(ids.slice(-keep));
    if (stage.current) keepSet.add(stage.current);
    const removed = ids.filter((id) => !keepSet.has(id));
    const kept = ids.filter((id) => keepSet.has(id));
    if (!dryRun && removed.length > 0) {
      stage.versions = (stage.versions ?? []).filter((item) => !removed.includes(item.id));
    }
    return { stage: stage.id, keep, current: stage.current, dryRun, kept, removed };
  });
  const removedTotal = results.reduce((sum, item) => sum + item.removed.length, 0);
  if (!dryRun && removedTotal > 0) {
    if (!Array.isArray(bundle.history)) bundle.history = [];
    for (const item of results) {
      if (item.removed.length === 0) continue;
      bundle.history.unshift({
        at: (/* @__PURE__ */ new Date()).toISOString(),
        atLabel: shanghaiLabel(),
        action: "prune",
        stage: item.stage,
        version: null,
        note: `清理 ${item.removed.length} 个旧版本（保留 current + 最近 ${keep} 个）`,
        by: "开哥"
      });
    }
  }
  return { plan: { dryRun, stages: results, removedTotal }, versions: mockGetVersions(slug) };
}
function mockCancelJob(id) {
  const queue = mockQueueState();
  const job = queue.jobs.find((item) => item.id === id) ?? null;
  if (!job) throw new Error(`任务不存在：${id}`);
  if (["completed", "failed", "cancelled", "interrupted"].includes(job.status)) {
    return { changed: false, status: job.status, summary: clone(mockQueueSummary(queue)) };
  }
  if (job.status === "queued") {
    job.status = "cancelled";
    job.finishedAt = (/* @__PURE__ */ new Date()).toISOString();
    job.finishedAtLabel = shanghaiLabel();
    job.error = "cancelled before start";
    job.progress = { percent: 0, line: "排队中，没有开始跑" };
    queue.summary = mockQueueSummary(queue);
    return { changed: true, status: "cancelled", summary: clone(queue.summary) };
  }
  job._cancelPending = true;
  job.progress = {
    percent: Number(job.progress?.percent) || 0,
    line: "取消信号已发出，等当前 ffmpeg 收尾…"
  };
  queue.summary = mockQueueSummary(queue);
  return {
    changed: true,
    status: "running",
    note: "取消信号已写入，等待 runner 收尾",
    summary: clone(queue.summary)
  };
}
function mockStageOf(slug, stageId) {
  const entry = findInternalDetail(slug);
  return entry.project.stages.find((item) => item.id === stageId) ?? null;
}
function mockMarkStageRan(slug, stageId, { note = "", state: state2 = "done" } = {}) {
  const entry = findInternalDetail(slug);
  const stage = entry.project.stages.find((item) => item.id === stageId);
  if (!stage) throw new Error(`项目里没有阶段「${stageId}」。`);
  const version = bumpVersion(stage.version);
  const stamp = nowStamp();
  stage.version = version;
  stage.state = state2;
  stage.stateLabel = STATE_LABEL[state2] ?? STATE_LABEL.done;
  stage.note = note;
  stage.updatedAtLabel = stamp.atLabel;
  if (entry.project.stale && Object.prototype.hasOwnProperty.call(entry.project.stale, stageId)) {
    delete entry.project.stale[stageId];
  }
  stage.stale = { stale: false };
  refreshProject(entry.project, stamp);
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: "run",
    stage: stageId,
    version,
    note: note || `跑了一版 ${stageId}`,
    by: "工作台"
  });
  syncBriefList(mockState(), entry.project);
  return { version, stamp };
}
function mockBuildAssetSpec(slug) {
  const state2 = mockState();
  const project = findInternalDetail(slug).project;
  const storyboardDoc = state2.storyboard?.[slug]?.doc ?? null;
  const rows = Array.isArray(storyboardDoc?.rows) ? storyboardDoc.rows : [];
  const checks = Array.isArray(state2.assets?.[slug]?.checks) ? state2.assets[slug].checks : [];
  const entries = checks.length > 0 ? checks.map((check, index) => ({
    index: index + 1,
    scene: rows[index]?.scene ?? check.key ?? "",
    copy: rows[index]?.copy ?? "",
    picture: rows[index]?.picture ?? "",
    wanted: check.wanted,
    seconds: rows[index]?.seconds ?? null,
    status: check.found ? "ready" : "missing",
    foundFile: check.found ? `assets/${check.wanted}` : null,
    note: check.found ? "" : "待 Pose-Hub 出片"
  })) : rows.map((row, index) => ({ row, index: index + 1 })).filter((item) => String(item.row.asset ?? "").trim() !== "").map(({ row, index }) => ({
    index,
    scene: String(row.scene ?? ""),
    copy: String(row.copy ?? ""),
    picture: String(row.picture ?? ""),
    wanted: String(row.asset).trim(),
    seconds: Number(row.seconds) || null,
    status: "missing",
    foundFile: null,
    note: "待 Pose-Hub 出片"
  }));
  const missing = entries.filter((entry) => entry.status === "missing");
  const ready = entries.filter((entry) => entry.status === "ready");
  return {
    createdAt: shanghaiLabel() + ":00",
    title: project.title,
    episode: project.episode,
    spec: clone(project.spec),
    counts: { total: entries.length, ready: ready.length, missing: missing.length },
    entries,
    missing: missing.map((entry) => entry.wanted),
    assetsOnDisk: Array.isArray(state2.assets?.[slug]?.items) ? state2.assets[slug].items.length : 0,
    storyboardVersion: storyboardDoc?.version ?? null,
    markdown: ""
  };
}
function mockGetAssetSpec(slug) {
  const state2 = mockState();
  if (!state2.assetSpec || typeof state2.assetSpec !== "object") state2.assetSpec = {};
  const doc = state2.assetSpec[slug] ?? null;
  const stage = mockStageOf(slug, "asset-spec");
  return {
    version: doc?.version ?? stage?.version ?? null,
    review: doc?.review ? clone(doc.review) : null,
    spec: mockBuildAssetSpec(slug)
  };
}
function mockGenerateAssetSpec(slug) {
  const state2 = mockState();
  if (!state2.assetSpec || typeof state2.assetSpec !== "object") state2.assetSpec = {};
  const spec = mockBuildAssetSpec(slug);
  const { version } = mockMarkStageRan(slug, "asset-spec", {
    note: `素材单：要 ${spec.counts.total} 条 / 缺 ${spec.counts.missing}`,
    state: "needs_review"
  });
  state2.assetSpec[slug] = { version, review: null };
  return { version, spec, review: null };
}
function mockRecordSampleReview(slug, options = {}) {
  const state2 = mockState();
  const by = String(options.by ?? "").trim();
  if (by === "") throw new Error("必须写清是谁看的样帧（默认「开哥」）。");
  if (!state2.assetSpec || typeof state2.assetSpec !== "object") state2.assetSpec = {};
  const doc = state2.assetSpec[slug] ?? null;
  const version = doc?.version ?? mockStageOf(slug, "asset-spec")?.version ?? null;
  if (!version) throw new Error("还没有素材单版本：先点「生成素材单」。");
  const stamp = nowStamp();
  const review = {
    by,
    at: stamp.atLabel + ":05 +08:00",
    version,
    note: String(options.note ?? "").trim(),
    samples: ["media/f000.png", "media/f001.png", "media/f002.png", "media/f003.png"]
  };
  state2.assetSpec[slug] = { ...doc ?? {}, version, review };
  const entry = findInternalDetail(slug);
  entry.history.unshift({
    at: stamp.at,
    atLabel: stamp.atLabel,
    action: "review-samples",
    stage: "asset-spec",
    version,
    note: `样帧已看（${by}）${review.note ? `：${review.note}` : ""}`,
    by
  });
  return { review: clone(review) };
}
function mockRunScaffold(slug, options = {}) {
  const src = String(options.src ?? "").trim();
  if (src === "") throw new Error("缺少 TEMPLATE src 路径（src）。");
  const { version } = mockMarkStageRan(slug, "scaffold", { note: `从 ${src} 复制工程骨架` });
  return {
    version,
    manifest: {
      src,
      target: `stages/scaffold/${version}/src`,
      files: 42,
      copiedAt: shanghaiLabel(),
      note: "复制 TEMPLATE 的 src 与品牌资源，episode.json 按本期填"
    }
  };
}
function mockRunCompose(slug, options = {}) {
  const src = String(options.src ?? "").trim();
  if (src === "") throw new Error("缺少 TEMPLATE src 路径（src）。");
  const state2 = mockState();
  const lang = String(options.lang ?? "").toLowerCase() === "en" ? "en" : "zh";
  const scenes = Array.isArray(state2.timeline?.[slug]?.doc?.scenes) ? state2.timeline[slug].doc.scenes.length : 0;
  const { version } = mockMarkStageRan(slug, "compose", {
    note: `写 assets/tl-${lang}.json（${scenes} 段）`
  });
  return {
    version,
    manifest: {
      src,
      lang,
      timeline: state2.timeline?.[slug]?.doc?.version ?? null,
      scenes,
      assets: Array.isArray(state2.assets?.[slug]?.items) ? state2.assets[slug].items.length : 0,
      wrote: [`assets/tl-${lang}.json`, `stages/compose/${version}/manifest.json`]
    }
  };
}
function mockContactSheetSvg(times) {
  const list = Array.isArray(times) && times.length > 0 ? times : [0.5, 12.4, 26.8, 41.2, 55.6, 70.1];
  const cols = Math.min(3, list.length);
  const rows = Math.ceil(list.length / cols);
  const cell = 160;
  const boxes = list.map((time, index) => {
    const x = index % cols * cell;
    const y = Math.floor(index / cols) * cell;
    return `<rect x="${x + 5}" y="${y + 5}" width="${cell - 10}" height="${cell - 10}" rx="8" fill="#2b3040"/><circle cx="${x + cell / 2}" cy="${y + cell / 2 - 14}" r="18" fill="#3b4254"/><text x="${x + cell / 2}" y="${y + cell / 2 + 34}" fill="#9aa1aa" font-size="15" font-family="monospace" text-anchor="middle">${time}s</text>`;
  }).join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${cols * cell}" height="${rows * cell}" viewBox="0 0 ${cols * cell} ${rows * cell}"><rect width="100%" height="100%" fill="#12151b"/>${boxes}</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
function mockFrameMediaUri(rel) {
  const name = String(rel ?? "").split("/").pop() ?? "";
  const label = name.replace(/[<>&"]/g, "") || "frame";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180" viewBox="0 0 320 180"><rect width="100%" height="100%" fill="#12151b"/><rect x="6" y="6" width="308" height="168" rx="10" fill="#2b3040"/><circle cx="160" cy="74" r="30" fill="#3b4254"/><text x="160" y="80" fill="#9aa1aa" font-size="13" font-family="monospace" text-anchor="middle">样帧替身</text><text x="160" y="128" fill="#7c8492" font-size="10" font-family="monospace" text-anchor="middle">${label}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
function mockRunContactSheet(slug, options = {}) {
  const video = String(options.video ?? "").trim();
  const src = String(options.src ?? "").trim();
  if (video === "" && src === "") {
    throw new Error("关键帧自查需要 TEMPLATE src（src）或已渲好的视频（video）。");
  }
  const times = Array.isArray(options.times) && options.times.length > 0 ? options.times : [0.5, 12.4, 26.8, 41.2, 55.6, 70.1];
  const mode = video === "" ? "template" : "from-video";
  const label = mode === "from-video" ? "从已导入视频抽帧" : "模板抽帧";
  const { version } = mockMarkStageRan(slug, "contact-sheet", {
    note: `关键帧 ${times.length} 张（${label}）：${times.join("/")}s`
  });
  return {
    version,
    mode,
    times,
    frames: times.length,
    sheet: `out/check/contact-sheet-${String(version)}.jpg`,
    // 演示环境没有真实 jpg：给一张 SVG 拼图替身，页面照常用 sheetUrl 渲染缩略图。
    sheetUrl: mockContactSheetSvg(times)
  };
}
function mockResumeJob(id) {
  const queue = mockQueueState();
  const job = queue.jobs.find((item) => item.id === id) ?? null;
  if (!job) throw new Error(`任务不存在：${id}`);
  if (!["failed", "interrupted", "cancelled"].includes(job.status)) {
    throw new Error(`只有失败/被中断/已取消的任务能重试（当前：${job.status}）。`);
  }
  const kind = job._w5Kind ?? (job.stage === "mux" ? "mix" : "render");
  if (!job._voiceSlug && !job._w5Kind) {
    job._w5Kind = kind;
    job._w5Slug = String(job.label ?? "").split(/\s+/).pop() || "ep05-wrist";
    job._steps = MOCK_W5_STEPS[kind];
    job._durationMs = kind === "mix" ? 7e3 : 11e3;
  }
  job.status = "queued";
  job.attempts = (Number(job.attempts) || 0) + 1;
  job.finishedAt = null;
  job.finishedAtLabel = "";
  job.startedAtMs = 0;
  job.error = null;
  job.exitSummary = null;
  job.progress = { percent: 0, line: "已重新入队，等待执行…" };
  queue.summary = mockQueueSummary(queue);
  return { job: clone(mockJobView(job)), summary: clone(queue.summary) };
}
function mockAssetsDirOf(slug) {
  const state2 = mockState();
  const root = String(state2.defaults?.projectsRoot ?? "").replace(/[\\/]+$/, "");
  return root ? `${root}\\${slug}\\src\\template\\assets` : `src/template/assets`;
}
function mockGetImportedAssets(slug) {
  const state2 = mockState();
  const doc = state2.importedAssets?.[slug] ?? null;
  if (!doc || !Array.isArray(doc.ids) || doc.ids.length === 0) {
    return { assetsDir: mockAssetsDirOf(slug), exists: false, ids: [], actions: {} };
  }
  return {
    assetsDir: doc.assetsDir ?? mockAssetsDirOf(slug),
    exists: true,
    ids: clone(doc.ids),
    actions: clone(doc.actions ?? {})
  };
}
function mockImportAssets(slug, options = {}) {
  return delay(1400).then(() => {
    const state2 = mockState();
    const repo = String(options.repo ?? "").trim();
    const ref = String(options.ref ?? "").trim();
    const dir = String(options.dir ?? "").trim();
    if (repo === "" || ref === "" || dir === "") {
      throw new Error("素材导入需要 仓库路径 / ref / 交付目录 三个参数。");
    }
    const catalog = state2.importPoseClips ?? {};
    const requested = Array.isArray(options.ids) && options.ids.length > 0 ? options.ids.map(String) : Object.keys(catalog);
    const unknown = requested.filter((id) => !catalog[id]);
    if (unknown.length > 0) {
      throw new Error(`交付清单里没有这些 id：${unknown.join("、")}（先看 index.json）`);
    }
    const slotAliases = options.slotAliases && typeof options.slotAliases === "object" ? options.slotAliases : {};
    const actions = {};
    const clips = requested.map((id) => {
      const entry = clone(catalog[id]);
      actions[id] = clone(entry);
      return {
        id,
        ...entry,
        kp: { joints: 17, frames: Number(entry.frames) || 0 }
      };
    });
    const slots = {};
    for (const [slot, sourceId] of Object.entries(slotAliases)) {
      if (!actions[sourceId]) {
        throw new Error(`slot 别名 ${slot} → ${sourceId}：导入结果里没有这个 id，先确认交付清单。`);
      }
      slots[slot] = { frames: actions[sourceId].frames, step: actions[sourceId].step, slotOf: sourceId };
      actions[slot] = { ...actions[sourceId], slotOf: sourceId };
    }
    const assetsDir = mockAssetsDirOf(slug);
    if (!state2.importedAssets || typeof state2.importedAssets !== "object") state2.importedAssets = {};
    state2.importedAssets[slug] = {
      assetsDir,
      ids: Object.keys(actions),
      actions: clone(actions)
    };
    const bytes = clips.reduce((sum, clip) => sum + (Number(clip.frames) || 0) * 42e3, 512);
    return {
      assetsDir,
      report: {
        createdAt: shanghaiLabel() + ":00",
        source: `${repo} ${ref} ${dir}`,
        assetsDir,
        clips,
        slots,
        bytes
      }
    };
  });
}
function mockTemplateInfo(src) {
  const state2 = mockState();
  const tpl = state2.template;
  if (!tpl || !Array.isArray(tpl.scenes)) {
    throw new Error("演示数据缺少 template（dev/mock.js 版本不一致，重新构建预览页再试）。");
  }
  const wanted = String(src ?? "").trim();
  const actual = String(tpl.src ?? "");
  if (wanted !== "" && wanted.replace(/[\\/]+$/, "") !== actual.replace(/[\\/]+$/, "")) {
    throw new Error(`模板缺少 index.html：${wanted}`);
  }
  return { src: actual, scenes: clone(tpl.scenes), keys: clone(tpl.keys ?? tpl.scenes.map((s) => s.key)) };
}
function mockValidateTemplateCopy(lines, scenes) {
  const templateKeys = new Set(scenes.map((scene) => scene.key));
  const nameOf = new Map(scenes.map((scene) => [scene.key, scene.name]));
  const copyKeys = (Array.isArray(lines) ? lines : []).map((line) => String(line?.key ?? "")).filter(Boolean);
  const unknown = copyKeys.filter((key) => !templateKeys.has(key));
  const used = copyKeys.filter((key) => templateKeys.has(key));
  const ok = unknown.length === 0 && used.length > 0;
  if (ok) return { ok, unknown, used, message: "" };
  const describe = (key) => `${key}${nameOf.get(key) ? `（${nameOf.get(key)}）` : ""}`;
  const parts = [];
  parts.push("文案段落和模板对不上，模板渲染会出不了 3D 画面。");
  parts.push(`模板需要这些段落键：${scenes.map((scene) => describe(scene.key)).join("、")}`);
  if (copyKeys.length) parts.push(`你现在的文案键：${copyKeys.join("、")}`);
  if (unknown.length) {
    parts.push(
      `模板不认识的键：${unknown.join("、")}（请到「文案」页把它们改成模板段落键，或按模板新建项目）`
    );
  }
  if (used.length === 0) parts.push("至少要有 1 个段落键与模板一致才能渲 3D。");
  return { ok, unknown, used, message: parts.join("\n") };
}
function mockStartTemplateRender(slug, options = {}) {
  const src = String(options.src ?? "").trim();
  if (src === "") throw new Error("模板渲染需要 TEMPLATE src 路径。");
  const tpl = mockTemplateInfo(src);
  const queue = mockQueueState();
  const existing = queue.jobs.find(
    (job2) => job2?.label === `模板渲染成片 ${slug}` && ["queued", "running"].includes(job2.status)
  );
  if (existing) return { queued: true, deduped: true, job: clone(mockJobView(existing)) };
  const entry = mockCopyEntry(slug);
  const check = mockValidateTemplateCopy(entry.doc?.lines ?? [], tpl.scenes);
  if (!check.ok) {
    const error = new Error(check.message);
    error.code = "operation-failed";
    error.status = 400;
    throw error;
  }
  const seq = queue.jobs.reduce((max, job2) => Math.max(max, Number(job2.seq) || 0), 0) + 1;
  const job = {
    id: `j-tpl-${seq}`,
    seq,
    label: `模板渲染成片 ${slug}`,
    stage: "render",
    kind: "stage",
    status: "queued",
    attempts: 0,
    progress: { percent: 0, line: "已入队，等待执行…" },
    startedAt: null,
    startedAtLabel: "",
    finishedAt: null,
    finishedAtLabel: "",
    exitSummary: null,
    _w5Slug: slug,
    _w5Kind: "template",
    _steps: MOCK_W5_STEPS.template,
    _durationMs: 45e3
  };
  queue.jobs.unshift(job);
  queue.summary = mockQueueSummary(queue);
  return { queued: true, job: clone(mockJobView(job)) };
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
async function saveBrief(slug, fields = {}) {
  if (isMockMode()) return offline(() => mockWriteBrief(slug, fields));
  return request(`/projects/${encodeURIComponent(slug)}/brief`, { method: "POST", body: fields });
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
function mediaUrl(project, rel) {
  const slug = String(project ?? "");
  const path = String(rel ?? "");
  if (slug === "" || path === "") return "";
  if (isMockMode() && /\.(png|jpe?g|webp|gif)$/i.test(path)) return mockFrameMediaUri(path);
  return `${PREFIX}/media?project=${encodeURIComponent(slug)}&rel=${encodeURIComponent(path)}`;
}
async function getVoice(slug) {
  if (isMockMode()) return offline(() => mockGetVoice(slug));
  return request(`/projects/${encodeURIComponent(slug)}/voice`);
}
async function startVoice(slug, options = {}) {
  if (isMockMode()) return offline(() => mockStartVoice(slug, options));
  const body = {};
  if (options.force) body.force = true;
  if (Array.isArray(options.keys) && options.keys.length > 0) body.keys = options.keys;
  return request(`/projects/${encodeURIComponent(slug)}/voice`, { method: "POST", body });
}
async function getQueue() {
  if (isMockMode()) return offline(() => mockGetQueue());
  return request("/queue");
}
async function getTimeline(slug, options = {}) {
  const buckets = Number(options.buckets) > 0 ? Math.round(Number(options.buckets)) : 160;
  if (isMockMode()) return offline(() => mockGetTimeline(slug));
  return request(
    `/projects/${encodeURIComponent(slug)}/timeline?buckets=${encodeURIComponent(buckets)}`
  );
}
async function buildTimeline(slug) {
  if (isMockMode()) return offline(() => mockBuildTimeline(slug));
  return request(`/projects/${encodeURIComponent(slug)}/timeline`, {
    method: "POST",
    body: { mode: "build" }
  });
}
async function saveTimeline(slug, scenes, note) {
  if (isMockMode()) return offline(() => mockSaveTimeline(slug, scenes));
  const body = { scenes: Array.isArray(scenes) ? scenes : [] };
  if (typeof note === "string" && note.trim() !== "") body.note = note.trim();
  return request(`/projects/${encodeURIComponent(slug)}/timeline`, { method: "POST", body });
}
async function getAssets(slug) {
  if (isMockMode()) return offline(() => mockGetAssets(slug));
  return request(`/projects/${encodeURIComponent(slug)}/assets`);
}
async function getFinal(slug) {
  if (isMockMode()) return offline(() => mockGetFinal(slug));
  return request(`/projects/${encodeURIComponent(slug)}/final`);
}
async function startMix(slug) {
  if (isMockMode()) return offline(() => mockStartW5Job(slug, "mix"));
  return request(`/projects/${encodeURIComponent(slug)}/mix`, { method: "POST", body: {} });
}
async function startRender(slug, options = {}) {
  if (isMockMode()) return offline(() => mockStartW5Job(slug, "render"));
  return request(`/projects/${encodeURIComponent(slug)}/render`, { method: "POST", body: options });
}
async function runQc(slug) {
  if (isMockMode()) return offline(() => mockRunQc(slug));
  return request(`/projects/${encodeURIComponent(slug)}/qc`, { method: "POST", body: {} });
}
async function getVersions(slug) {
  if (isMockMode()) return offline(() => mockGetVersions(slug));
  return request(`/projects/${encodeURIComponent(slug)}/versions`);
}
async function setCurrentVersion(slug, stage, version) {
  if (isMockMode()) return offline(() => mockSetCurrentVersion(slug, stage, version));
  return request(`/projects/${encodeURIComponent(slug)}/versions`, {
    method: "POST",
    body: { stage, version }
  });
}
async function pruneVersions(slug, options = {}) {
  if (isMockMode()) return offline(() => mockPruneVersions(slug, options));
  const body = { keep: Number(options.keep) || 3, project: true };
  if (options.confirm === true) body.confirm = true;
  return request(`/projects/${encodeURIComponent(slug)}/versions/prune`, {
    method: "POST",
    body
  });
}
async function getImportedRun(slug) {
  if (isMockMode()) return offline(() => mockGetImportedRun(slug));
  return request(`/projects/${encodeURIComponent(slug)}/import-run`);
}
async function importRunFrom(slug, options = {}) {
  if (isMockMode()) return offline(() => mockImportRun(slug, options));
  return request(`/projects/${encodeURIComponent(slug)}/import-run`, {
    method: "POST",
    body: {
      from: String(options.from ?? ""),
      lang: String(options.lang ?? "").toLowerCase() === "en" ? "en" : "zh"
    }
  });
}
async function cancelQueueJob(id) {
  if (isMockMode()) return offline(() => mockCancelJob(id));
  return request("/queue", { method: "POST", body: { action: "cancel", id } });
}
async function getAssetSpec(slug) {
  if (isMockMode()) return offline(() => mockGetAssetSpec(slug));
  return request(`/projects/${encodeURIComponent(slug)}/asset-spec`);
}
async function generateAssetSpec(slug) {
  if (isMockMode()) return offline(() => mockGenerateAssetSpec(slug));
  return request(`/projects/${encodeURIComponent(slug)}/asset-spec`, { method: "POST", body: {} });
}
async function recordSampleReview(slug, options = {}) {
  const by = String(options.by ?? "").trim();
  if (by === "") throw new Error("必须写清是谁看的样帧（默认「开哥」）。");
  const note = String(options.note ?? "").trim();
  if (isMockMode()) return offline(() => mockRecordSampleReview(slug, { by, note }));
  const body = { by };
  if (note !== "") body.note = note;
  return request(`/projects/${encodeURIComponent(slug)}/review-samples`, {
    method: "POST",
    body
  });
}
async function runScaffold(slug, options = {}) {
  const src = String(options.src ?? "").trim();
  if (src === "") throw new Error("缺少 TEMPLATE src 路径（src）。");
  if (isMockMode()) return offline(() => mockRunScaffold(slug, { src }));
  return request(`/projects/${encodeURIComponent(slug)}/scaffold`, {
    method: "POST",
    body: { src }
  });
}
async function runCompose(slug, options = {}) {
  const src = String(options.src ?? "").trim();
  if (src === "") throw new Error("缺少 TEMPLATE src 路径（src）。");
  const lang = String(options.lang ?? "").toLowerCase() === "en" ? "en" : "zh";
  if (isMockMode()) return offline(() => mockRunCompose(slug, { src, lang }));
  return request(`/projects/${encodeURIComponent(slug)}/compose`, {
    method: "POST",
    body: { src, lang }
  });
}
async function runContactSheet(slug, options = {}) {
  const video = String(options.video ?? "").trim();
  const src = String(options.src ?? "").trim();
  if (video === "" && src === "") {
    throw new Error("关键帧自查需要 TEMPLATE src（src）或已渲好的视频（video）。");
  }
  const body = {};
  if (video !== "") body.video = video;
  else body.src = src;
  const times = Array.isArray(options.times) ? options.times.map(Number).filter((value) => Number.isFinite(value)) : [];
  if (times.length > 0) body.times = times;
  if (isMockMode()) return offline(() => mockRunContactSheet(slug, body));
  return request(`/projects/${encodeURIComponent(slug)}/contact-sheet`, { method: "POST", body });
}
async function resumeQueueJob(id) {
  if (isMockMode()) return offline(() => mockResumeJob(id));
  return request("/queue", { method: "POST", body: { action: "resume", id } });
}
async function getImportedAssets(slug) {
  if (isMockMode()) return offline(() => mockGetImportedAssets(slug));
  return request(`/projects/${encodeURIComponent(slug)}/import-assets`);
}
async function importAssetsFrom(slug, options = {}) {
  const repo = String(options.repo ?? "").trim();
  const ref = String(options.ref ?? "").trim();
  const dir = String(options.dir ?? "").trim();
  if (repo === "" || ref === "" || dir === "") {
    throw new Error("素材导入需要 仓库路径 / ref / 交付目录 三个参数。");
  }
  const body = { repo, ref, dir };
  const ids = Array.isArray(options.ids) ? options.ids.map((item) => String(item).trim()).filter(Boolean) : [];
  if (ids.length > 0) body.ids = ids;
  if (options.slotAliases && typeof options.slotAliases === "object") {
    const entries = Object.entries(options.slotAliases).filter(
      ([slot, source]) => String(slot).trim() !== "" && String(source).trim() !== ""
    );
    if (entries.length > 0) body.slotAliases = Object.fromEntries(entries);
  }
  if (isMockMode()) return offline(() => mockImportAssets(slug, body));
  return request(`/projects/${encodeURIComponent(slug)}/import-assets`, {
    method: "POST",
    body
  });
}
async function getPoseHubCatalog(slug, options = {}) {
  const query = new URLSearchParams();
  if (options.search) query.set("search", String(options.search));
  const packText = String(options.pack ?? "").trim();
  if (packText) {
    if (["dev", "beta", "stable"].includes(packText)) query.set("channel", packText);
    else query.set("pack", packText);
  }
  if (options.channel) query.set("channel", String(options.channel));
  if (options.limit) query.set("limit", String(options.limit));
  if (isMockMode()) return offline(() => mockPoseHubCatalog(slug, Object.fromEntries(query)));
  return request(`/projects/${encodeURIComponent(slug)}/posehub?${query.toString()}`);
}
async function importFromPoseHub(slug, options = {}) {
  const ref = String(options.ref ?? "").trim();
  if (ref === "") throw new Error("请填写要导入的动作（id@rev，或从动作库里点「导入」）。");
  const body = { ref };
  if (options.pack) body.pack = String(options.pack);
  if (options.channel) body.channel = String(options.channel);
  for (const key of ["start", "count", "step"]) {
    if (options[key] !== void 0 && options[key] !== "" && Number.isFinite(Number(options[key]))) {
      body[key] = Number(options[key]);
    }
  }
  if (options.target) body.target = String(options.target);
  if (isMockMode()) return offline(() => mockPoseHubImport(slug, body));
  return request(`/projects/${encodeURIComponent(slug)}/posehub-import`, { method: "POST", body });
}
function mockPoseHubCatalog(slug, query = {}) {
  const search = String(query.search ?? "").toLowerCase();
  const actions = [
    { id: "t-frog-stand", nameZh: "蛙立", revision: "t-frog-stand-r2-v24", mediaRevision: "r2-v24", muscleGroupsZh: ["手腕"], equipmentZh: ["徒手"], frames: 240, fps: 30 },
    { id: "t-wall-handstand-hold", nameZh: "面墙靠墙倒立", revision: "t-wall-handstand-hold-r2-v40", mediaRevision: "r2-v40", muscleGroupsZh: ["手腕"], equipmentZh: ["徒手"], frames: 240, fps: 30 },
    { id: "t-flare-side-hold", nameZh: "侧撑", revision: "t-flare-side-hold-r2-v18", mediaRevision: "r2-v18", muscleGroupsZh: ["核心"], equipmentZh: ["徒手"], frames: 240, fps: 30 }
  ].filter((action) => !search || action.id.includes(search) || action.nameZh.includes(search));
  return {
    ok: true,
    pack: query.pack || "r2-v44",
    catalogSha: "aebb8ff664054fe9e0247d76cdb070ab7dcfa9866be0f8be6b1bb843284a8317",
    catalogShaPinned: true,
    channel: "stable",
    total: 340,
    actions
  };
}
function mockPoseHubImport(slug, body) {
  const [id, rev] = String(body.ref).split("@");
  return {
    ok: true,
    id: id || "t-frog-stand",
    pack: body.pack || "r2-v39",
    rev: rev || "r2-v24",
    catalogSha: "ea8793e01664b79a753fceb9ad0b828ba033d3dfd044beec115c37626a8d0088",
    catalogShaPinned: false,
    entry: { frames: 30, fps: 10, step: 3, box: [0.067, 0.211, 0.932, 0.786], hands: Array.from({ length: 30 }, () => [[0.5, 0.8]]) },
    hands: 30,
    assetsDir: `projects/${slug}/src/template/assets`
  };
}
async function getTemplate(src, options = {}) {
  const value = String(src ?? "").trim();
  const query = value === "" ? "" : `?src=${encodeURIComponent(value)}`;
  if (isMockMode()) return offline(() => mockTemplateInfo(value));
  try {
    return await request(`/template${query}`);
  } catch (error) {
    const probe = encodeURIComponent(String(options.slug ?? "").trim() || "template-probe");
    try {
      return await request(`/projects/${probe}/template${query}`);
    } catch {
      throw error;
    }
  }
}
async function startTemplateRender(slug, options = {}) {
  const src = String(options.src ?? "").trim();
  if (src === "") throw new Error("模板渲染需要 TEMPLATE src 路径。");
  if (isMockMode()) return offline(() => mockStartTemplateRender(slug, { src }));
  return request(`/projects/${encodeURIComponent(slug)}/template-render`, {
    method: "POST",
    body: { src }
  });
}
async function getStations(slug) {
  if (isMockMode()) return offline(() => mockGetStations(slug));
  return request(`/projects/${encodeURIComponent(slug)}/stations`);
}
async function getStation(slug, stationId) {
  if (isMockMode()) return offline(() => mockGetStation(slug, stationId));
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}`
  );
}
async function claimStation(slug, stationId, options = {}) {
  const body = { by: String(options.by ?? "model").trim() || "model" };
  if (isMockMode()) return offline(() => mockClaimStation(slug, stationId, body));
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/claim`,
    { method: "POST", body }
  );
}
async function submitStation(slug, stationId, options = {}) {
  const body = {};
  const note = String(options.note ?? "").trim();
  if (note !== "") body.note = note;
  if (isMockMode()) return offline(() => mockSubmitStation(slug, stationId, body));
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/submit`,
    { method: "POST", body }
  );
}
async function checkStation(slug, stationId) {
  if (isMockMode()) return offline(() => mockCheckStation(slug, stationId));
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/check`,
    { method: "POST", body: {} }
  );
}
async function rejectStation(slug, stationId, note) {
  const body = { note: String(note ?? "").trim() };
  if (isMockMode()) return offline(() => mockRejectStation(slug, stationId, body.note));
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/reject`,
    { method: "POST", body }
  );
}
async function approveStation(slug, stationId, note) {
  const body = {};
  const text = String(note ?? "").trim();
  if (text !== "") body.note = text;
  if (isMockMode()) return offline(() => mockApproveStation(slug, stationId, body.note));
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/approve`,
    { method: "POST", body }
  );
}
async function runStation(slug, stationId) {
  if (isMockMode()) return offline(() => mockRunStation(slug, stationId));
  return request(
    `/projects/${encodeURIComponent(slug)}/stations/${encodeURIComponent(stationId)}/run`,
    { method: "POST", body: {} }
  );
}
function pipelineMock() {
  const state2 = mockState();
  const pipeline = state2.pipeline;
  if (!pipeline) throw new Error("演示数据缺少流水线场景（dev/mock.js 的 pipeline）。");
  if (!pipeline.state) pipeline.state = {};
  return pipeline;
}
function mockPipelineScene(slug) {
  const pipeline = pipelineMock();
  if (!pipeline.state[slug]) pipeline.state[slug] = pipeline.sceneFor(slug);
  return pipeline.state[slug];
}
function mockPipelineCard(stationId) {
  const pipeline = pipelineMock();
  const card = pipeline.cards.find((item) => item.id === stationId);
  if (!card) {
    throw new Error(
      `没有这个工位：${stationId}（可用：${pipeline.cards.map((item) => item.id).join("、")}）`
    );
  }
  return card;
}
function mockPipelineStatusLabel(status) {
  return pipelineMock().statusLabel?.[status] ?? status ?? "";
}
function mockPipelineRoot(slug) {
  const state2 = mockState();
  const root = state2.settings?.projectsRoot ?? state2.defaults?.projectsRoot ?? "projects";
  return `${root}\\${slug}`;
}
function mockPipelineTaskFile(slug, stationId) {
  return `${mockPipelineRoot(slug)}\\stations-run\\${stationId}\\task.md`;
}
function mockPipelineVersions(record) {
  const match = /^v(\d+)$/.exec(String(record?.version ?? ""));
  if (!match) return [];
  const last = Number(match[1]);
  return Array.from({ length: last }, (_, index) => `v${String(index + 1).padStart(3, "0")}`);
}
function mockNextStationVersion(current) {
  const match = /^v(\d+)$/.exec(String(current ?? ""));
  return `v${String(match ? Number(match[1]) + 1 : 1).padStart(3, "0")}`;
}
function mockPipelineView(scene, card) {
  const record = scene.records[card.id] ?? {};
  const deps = card.deps.map((id) => ({
    id,
    status: scene.records[id]?.status ?? "open",
    version: scene.records[id]?.version ?? null
  }));
  const blockedBy = deps.filter((dep) => dep.status !== "passed");
  return {
    id: card.id,
    number: card.number,
    name: card.name,
    kind: card.kind,
    confirm: card.confirm,
    purpose: "",
    status: record.status ?? "open",
    statusLabel: mockPipelineStatusLabel(record.status ?? "open"),
    version: record.version ?? null,
    claimedBy: record.claimedBy ?? null,
    reason: record.reason ?? "",
    deps,
    ready: blockedBy.length === 0,
    blockedBy,
    checks: record.checks ?? [],
    // 同 host/service.js：交件次数 / 上游问题标记 / 确认点原因（暂时可能为空）。
    attempts: record.attempts ?? 0,
    flagged: Boolean(record.flagged),
    needsConfirmReason: record.needsConfirmReason ?? "",
    inputs: [...card.inputs],
    outputs: [...card.outputs],
    updatedAtLabel: record.updatedAtLabel ?? scene.updatedAtLabel ?? "",
    taskFile: mockPipelineTaskFile(scene.slug, card.id)
  };
}
function mockGetStations(slug) {
  const scene = mockPipelineScene(slug);
  const pipeline = pipelineMock();
  return {
    ok: true,
    stations: pipeline.cards.map((card) => mockPipelineView(scene, card)),
    summary: pipeline.summaryOf(scene)
  };
}
function mockGetStation(slug, stationId) {
  const scene = mockPipelineScene(slug);
  const pipeline = pipelineMock();
  const card = mockPipelineCard(stationId);
  const view = mockPipelineView(scene, card);
  const record = scene.records[card.id] ?? {};
  return {
    ok: true,
    ...view,
    stationMd: pipeline.markdown(card),
    example: pipeline.example(card),
    task: record.task ?? "",
    versions: mockPipelineVersions(record),
    taskFile: view.taskFile
  };
}
function mockExpireDownstream(scene, card) {
  const queue = [...card.downstream ?? []];
  const seen = /* @__PURE__ */ new Set();
  while (queue.length > 0) {
    const id = queue.shift();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    const record = scene.records[id];
    if (record && record.status !== "expired" && !(record.status === "open" && !record.version)) {
      record.status = "expired";
    }
    const next = mockPipelineCard(id);
    queue.push(...next.downstream ?? []);
  }
}
function mockSetRecord(scene, card, patch) {
  const record = scene.records[card.id] ?? {};
  Object.assign(record, patch, { updatedAtLabel: shanghaiLabel() });
  scene.records[card.id] = record;
  return record;
}
function mockClaimStation(slug, stationId, body = {}) {
  const scene = mockPipelineScene(slug);
  const card = mockPipelineCard(stationId);
  const view = mockPipelineView(scene, card);
  if (!view.ready) {
    const missing = view.blockedBy.map((dep) => `${dep.id}（${mockPipelineStatusLabel(dep.status)}）`).join("、");
    throw new Error(`前置工位还没通过，不能领：${missing}`);
  }
  const record = scene.records[card.id];
  if (record.status === "passed") {
    throw new Error(`工位 ${card.id} 已经通过；要重做请先点「退回」。`);
  }
  const by = String(body.by ?? "model").trim() || "model";
  const task = pipelineMock().task(card, slug);
  mockSetRecord(scene, card, { status: "active", claimedBy: by, reason: "", task });
  return {
    ok: true,
    station: card.id,
    taskFile: mockPipelineTaskFile(slug, card.id),
    task
  };
}
function mockRunPipelineChecks(scene, card, options = {}) {
  const checks = pipelineMock().checksFor(card);
  const failed = checks.filter((item) => !item.ok);
  const previousAttempts = scene.records[card.id]?.attempts ?? 0;
  const attempts = failed.length > 0 ? previousAttempts + 1 : 0;
  const flagged = failed.length > 0 && attempts >= 3;
  const baseReason = failed.length > 0 ? failed.map((item) => `${item.id}：${item.msg}`).join("；") : "";
  const reason = failed.length > 0 && flagged ? `已交 ${attempts} 次仍未过，交开哥处理：${baseReason}` : baseReason;
  const status = failed.length > 0 ? "rejected" : card.confirm === true ? "awaiting_confirm" : "passed";
  const version = options.keepVersion ? scene.records[card.id]?.version : mockNextStationVersion(scene.records[card.id]?.version);
  mockSetRecord(scene, card, {
    version,
    checks,
    status,
    reason,
    attempts,
    flagged,
    needsConfirmReason: status === "awaiting_confirm" ? `确认点：检查全过，等开哥在界面点「通过」（第 ${attempts + 1} 次交件）` : ""
  });
  if (failed.length === 0) mockExpireDownstream(scene, card);
  return { checks, failed, status, reason, version };
}
function mockSubmitStation(slug, stationId, options = {}) {
  const scene = mockPipelineScene(slug);
  const card = mockPipelineCard(stationId);
  const record = scene.records[card.id] ?? {};
  const view = mockPipelineView(scene, card);
  if (!view.ready) {
    const missing = view.blockedBy.map((dep) => `${dep.id}（${mockPipelineStatusLabel(dep.status)}）`).join("、");
    throw new Error(`前置工位没通过（或已过期），不能交件：${missing}。先把上游重做通过。`);
  }
  if (card.id === "S14-archive" || !record.version) {
    throw new Error(
      `没找到任何输出文件（工位 ${card.id} 需要：${card.outputs.join("、")}；写到项目目录对应路径后再交件）。`
    );
  }
  const result = mockRunPipelineChecks(scene, card);
  return {
    ok: true,
    station: card,
    version: result.version,
    versionDir: `${mockPipelineRoot(slug)}\\stations\\${card.id}\\${result.version}`,
    files: [...card.outputs],
    status: result.status,
    checks: result.checks,
    reason: result.reason,
    view: mockPipelineView(scene, card)
  };
}
function mockCheckStation(slug, stationId) {
  const scene = mockPipelineScene(slug);
  const card = mockPipelineCard(stationId);
  const record = scene.records[card.id] ?? {};
  if (!record.version) {
    throw new Error(`工位 ${card.id} 还没交件，没有可检查的版本。`);
  }
  const result = mockRunPipelineChecks(scene, card, { keepVersion: true });
  if (result.failed.length > 0) {
    throw new Error(result.reason);
  }
  return {
    ok: true,
    version: result.version,
    results: result.checks,
    status: result.status,
    view: mockPipelineView(scene, card)
  };
}
function mockRejectStation(slug, stationId, note) {
  const scene = mockPipelineScene(slug);
  const card = mockPipelineCard(stationId);
  const text = String(note ?? "").trim();
  if (text === "") throw new Error("退回必须写原因（--note）。");
  const record = mockSetRecord(scene, card, { status: "rejected", reason: text });
  return {
    ok: true,
    station: card,
    record: { ...record },
    view: mockPipelineView(scene, card)
  };
}
function mockApproveStation(slug, stationId, note) {
  const scene = mockPipelineScene(slug);
  const card = mockPipelineCard(stationId);
  const record = scene.records[card.id] ?? {};
  if (record.status !== "awaiting_confirm") {
    throw new Error(
      `工位 ${card.id} 不是「待开哥确认」状态（当前：${mockPipelineStatusLabel(record.status)}）。`
    );
  }
  const next = mockSetRecord(scene, card, { status: "passed", reason: "" });
  if (String(note ?? "").trim() !== "") next.note = String(note).trim();
  return {
    ok: true,
    station: card,
    record: { ...next },
    view: mockPipelineView(scene, card)
  };
}
function mockRunStation(slug, stationId) {
  const card = mockPipelineCard(stationId);
  const at = shanghaiLabel();
  switch (card.id) {
    case "S05-import":
      return {
        ok: true,
        queued: false,
        message: "素材导入请到「素材」页：PoseHub 动作库 / 导入交付 / App 动画，导入后回来「交件」。"
      };
    case "S06-voice":
      return {
        ok: true,
        queued: true,
        job: { id: `job-voice-${Date.now()}`, label: `配音 ${slug}（58 句）`, status: "queued", seq: 42, createdAtLabel: at }
      };
    case "S07-timeline":
      return {
        ok: true,
        queued: false,
        message: "时间线已按配音重建：assets/tl-zh.json 写入 v004（总长 74.9 s，tag 2.6 s）。"
      };
    case "S10-render":
      return {
        ok: true,
        queued: true,
        job: { id: `job-render-${Date.now()}`, label: `渲染 ${slug}（zh·1080×1920）`, status: "queued", seq: 43, createdAtLabel: at }
      };
    case "S11-mix":
      return {
        ok: true,
        queued: true,
        job: { id: `job-mix-${Date.now()}`, label: `混音合成 ${slug}`, status: "queued", seq: 44, createdAtLabel: at }
      };
    case "S12-qc":
      return {
        ok: true,
        queued: false,
        message: "质检跑完：6/6 帧全 ok，3D 检出 0 处静默降级，QC 报告 0 fail。"
      };
    case "S14-archive":
      return {
        ok: true,
        queued: false,
        message: "交付包已生成：deliver/EP.05-zh-20261208-1048/manifest.json（含 sha256，未对外发布）。"
      };
    default:
      throw new Error(
        `工位 ${card.id} 不是自动工位；模型工位请「领工位」生成任务包，模型写完再交件。`
      );
  }
}
var CHAT_STAGE_KEYS = Object.freeze(["topic", "script", "storyboard", "preview", "produce"]);
var CHAT_PATCHABLE_STAGES = Object.freeze(["script", "storyboard", "preview"]);
var CHAT_STAGE_LABEL = {
  topic: "选题",
  script: "口播稿",
  storyboard: "分镜",
  preview: "分镜预览",
  produce: "出片"
};
var CHAT_TOPIC_FIELDS = [
  { id: "title", label: "标题" },
  { id: "audience", label: "受众" },
  { id: "hook", label: "钩子" },
  { id: "claim", label: "论点" },
  { id: "structure", label: "结构" },
  { id: "app", label: "片尾 App" },
  { id: "style", label: "语言风格" }
];
function mockChatRuntime() {
  const state2 = mockState();
  if (!state2.chatRuntime || typeof state2.chatRuntime !== "object") state2.chatRuntime = {};
  return state2.chatRuntime;
}
function mockChatStateOf(slug) {
  findInternalDetail(slug);
  const runtime = mockChatRuntime();
  if (!runtime[slug]) runtime[slug] = { stage: null, selected: [], lastPatch: null };
  if (!Array.isArray(runtime[slug].selected)) runtime[slug].selected = [];
  return runtime[slug];
}
function mockProjectStageOf(slug, id) {
  return findInternalDetail(slug).project.stages.find((stage) => stage.id === id) ?? null;
}
function mockStationStatus(state2) {
  if (state2 === "done") return "passed";
  if (state2 === "needs_review") return "awaiting_confirm";
  if (state2 === "running") return "active";
  if (state2 === "failed") return "rejected";
  return "open";
}
function mockChatStageStatus(slug) {
  const brief = mockProjectStageOf(slug, "brief");
  const copy = mockProjectStageOf(slug, "copy");
  const board = mockProjectStageOf(slug, "storyboard");
  const qc = mockProjectStageOf(slug, "qc");
  const entry = (station, stage) => ({
    station,
    status: stage ? mockStationStatus(stage.state) : "open",
    version: stage?.version ?? null,
    flagged: Boolean(stage?.stale?.stale),
    reason: stage?.note ?? ""
  });
  return {
    topic: entry("S01-brief", brief),
    script: entry("S02-script", copy),
    storyboard: entry("S03-storyboard", board),
    preview: entry("S09-review", board),
    produce: entry("S12-qc", mockProjectStageOf(slug, "render") ?? qc)
  };
}
function mockChatGates(slug) {
  const state2 = (id) => mockProjectStageOf(slug, id)?.state === "done";
  const progress = mockPreviewProgress(slug);
  const previewStage = state2("preview");
  return {
    topic: state2("brief"),
    script: state2("copy"),
    storyboard: state2("storyboard"),
    // 预览通过：逐镜全过 + 人点过（同 core.gates），不因 allPassed 自动算过
    preview: (previewStage || mockState().chatRuntime?.[slug]?.previewConfirmed === true) && progress.allPassed,
    film: state2("qc")
  };
}
function mockPreviewShotKeys(slug) {
  const board = mockGetStoryboard(slug).storyboard;
  return (board?.rows ?? []).map((row) => String(row.scene ?? row.key ?? "").trim()).filter((key) => Boolean(key));
}
function mockPreviewStateOf(slug) {
  const runtime = mockChatStateOf(slug);
  if (!runtime.previewShots || typeof runtime.previewShots !== "object") {
    const seeded = mockState().chatData?.preview?.[slug] ?? {};
    runtime.previewShots = clone(seeded);
  }
  return runtime.previewShots;
}
function mockPreviewProgress(slug) {
  const shots = mockPreviewShotKeys(slug);
  const state2 = mockPreviewStateOf(slug);
  const passed = shots.filter((key) => state2?.[key]?.ok === true);
  return {
    total: shots.length,
    passed: passed.length,
    allPassed: shots.length > 0 && passed.length === shots.length,
    shots: clone(state2)
  };
}
function mockMarkPreviewShot(slug, input = {}) {
  const key = String(input?.key ?? "").trim();
  if (!key) throw new Error("要指定镜 key");
  if (!mockPreviewShotKeys(slug).includes(key)) throw new Error(`镜 ${key} 不在本期分镜里`);
  const state2 = mockPreviewStateOf(slug);
  if (input?.withdraw === true) {
    delete state2[key];
    return mockPreviewProgress(slug);
  }
  state2[key] = { ok: Boolean(input?.ok), note: String(input?.note ?? ""), at: (/* @__PURE__ */ new Date()).toISOString() };
  return mockPreviewProgress(slug);
}
function mockRenderPreviewFrame(slug, input = {}) {
  const key = String(input?.key ?? "").trim();
  if (!key) throw new Error("要指定镜 key");
  if (!mockPreviewShotKeys(slug).includes(key)) throw new Error(`镜 ${key} 不在本期分镜里`);
  const runtime = mockChatStateOf(slug);
  if (!runtime.previewFrameRels || typeof runtime.previewFrameRels !== "object") runtime.previewFrameRels = {};
  const existing = mockState().chatData?.previewFrames?.[slug]?.[key] ?? "";
  const frameRel = existing || `render/template/frames/${key}-mock.png`;
  runtime.previewFrameRels[key] = frameRel;
  return { key, frameRel, generated: !existing, mode: "shot", message: "演示环境：样帧替身（真实 Host 走逐镜渲染 / 成片抽帧）。" };
}
function mockChatHistoryOf(slug, stage) {
  const runtime = mockChatStateOf(slug);
  if (!runtime.history || typeof runtime.history !== "object") runtime.history = {};
  if (!Array.isArray(runtime.history[stage])) {
    const seeded = mockState().chatData?.history?.[slug]?.[stage];
    runtime.history[stage] = Array.isArray(seeded) ? clone(seeded) : [];
  }
  return runtime.history[stage];
}
function mockAppendChatMessage(slug, input = {}) {
  const stage = CHAT_STAGE_KEYS.includes(String(input?.stage ?? "")) ? String(input.stage) : "script";
  const list = mockChatHistoryOf(slug, stage);
  const stamp = nowStamp();
  const message = {
    id: `m${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
    at: stamp.at,
    role: String(input?.role ?? "user"),
    text: String(input?.text ?? ""),
    kind: String(input?.kind ?? "text"),
    meta: input?.meta ?? null
  };
  list.push(message);
  return { message: clone(message) };
}
function mockChatTopicItems(slug) {
  const topics = mockState().chatData?.topics ?? {};
  const values = topics[slug] ?? {};
  return CHAT_TOPIC_FIELDS.map((field) => ({
    id: field.id,
    label: field.label,
    text: typeof values[field.id] === "string" ? values[field.id] : "",
    kind: "field"
  }));
}
function mockChatItemsOf(slug, stage) {
  if (stage === "topic") {
    return { items: mockChatTopicItems(slug), source: mockProjectStageOf(slug, "brief")?.version ?? null };
  }
  if (stage === "script") {
    const copy = mockGetCopy(slug).copy;
    return {
      items: (copy?.lines ?? []).map((line) => ({
        id: line.key,
        label: line.key,
        text: String(line.text ?? ""),
        silent: line.silent ?? null,
        kind: "line"
      })),
      source: copy?.version ?? null
    };
  }
  if (stage === "storyboard" || stage === "preview") {
    const board = mockGetStoryboard(slug).storyboard;
    const seeded = mockState().chatData?.previewFrames?.[slug] ?? {};
    const runtimeFrames = mockChatStateOf(slug).previewFrameRels ?? {};
    return {
      items: (board?.rows ?? []).map((row, index) => {
        const id = String(row.scene ?? row.key ?? "").trim() || `shot-${index + 1}`;
        return {
          id,
          label: String(row.scene ?? row.key ?? `镜 ${index + 1}`),
          text: String(row.picture ?? row.copy ?? ""),
          say: String(row.copy ?? ""),
          asset: String(row.asset ?? ""),
          seconds: row.seconds ?? 0,
          frameRel: String(runtimeFrames[id] ?? seeded[id] ?? "") || null,
          kind: "shot"
        };
      }),
      source: board?.version ?? null
    };
  }
  const bundle = mockGetFinal(slug);
  const items = [];
  if (bundle.final?.exists) {
    items.push({
      id: "final",
      label: "成片",
      text: String(bundle.final.file ?? bundle.final.name ?? ""),
      kind: "film",
      meta: clone(bundle.final)
    });
  }
  if (bundle.qc?.exists) {
    items.push({
      id: "qc",
      label: "QC",
      text: `${bundle.qc.passed ?? "?"}/${bundle.qc.total ?? "?"}`,
      kind: "qc",
      checks: clone(bundle.qc.checks ?? [])
    });
  }
  return { items, source: bundle.final?.createdAt ?? null };
}
function mockChatRefs(slug, stage) {
  const value = CHAT_STAGE_KEYS.includes(stage) ? stage : "script";
  const { items, source } = mockChatItemsOf(slug, value);
  const state2 = mockChatStateOf(slug);
  const project = findInternalDetail(slug).project;
  const mockStateValue = mockState();
  let scriptExtras = null;
  if (value === "script") {
    const copy = mockGetCopy(slug).copy;
    const lines = Array.isArray(copy?.lines) ? copy.lines : [];
    if (typeof mockStateValue.copyRefExtras === "function") {
      scriptExtras = mockStateValue.copyRefExtras(lines);
    }
  }
  const mergedItems = scriptExtras ? items.map((item) => {
    const extra = scriptExtras.items.find((entry) => entry.id === item.id) ?? {};
    return { ...item, ...extra };
  }) : items;
  return {
    project: { slug: project.slug, episode: project.episode ?? "", title: project.title ?? "" },
    stage: value,
    items: mergedItems,
    sections: scriptExtras ? scriptExtras.sections : [],
    // 分镜/预览/出片没有口播稿口径，metrics 留 null（界面只读 refs.metrics?.xxx）。
    metrics: scriptExtras ? scriptExtras.metrics : null,
    source,
    gates: mockChatGates(slug),
    stages: mockChatStageStatus(slug),
    selection: [...state2.selected ?? []]
  };
}
function mockGetChat(slug, stage) {
  const runtime = mockChatStateOf(slug);
  const asked = String(stage ?? "");
  const value = CHAT_STAGE_KEYS.includes(asked) ? asked : CHAT_STAGE_KEYS.includes(runtime.stage) ? runtime.stage : "script";
  const refs = mockChatRefs(slug, value);
  const seeded = mockState().chatData?.lastPatch?.[slug] ?? null;
  return {
    stage: value,
    savedStage: CHAT_STAGE_KEYS.includes(runtime.stage) ? runtime.stage : null,
    refs,
    // 真实 service.getChat 的顶层 selection 读的是 state.selection（恒空），
    // 界面以 refs.selection 为准；这里两个都给，兼容两种读法。
    lastPatch: runtime.lastPatch ?? seeded,
    selection: [...refs.selection],
    // P3：预览关卡「人点过预览通过」才 true（不是 allPassed 自动算）。
    previewConfirmed: runtime.previewConfirmed === true || mockChatGates(slug).preview === true,
    gates: refs.gates,
    stages: refs.stages
  };
}
function mockSaveChatState(slug, patch = {}) {
  const state2 = mockChatStateOf(slug);
  if (CHAT_STAGE_KEYS.includes(patch.stage)) state2.stage = patch.stage;
  if (Array.isArray(patch.selected)) state2.selected = patch.selected.map(String);
  if (typeof patch.previewConfirmed === "boolean") state2.previewConfirmed = patch.previewConfirmed;
  return { state: clone(state2) };
}
function mockPreviewChatPatches(slug, input = {}) {
  const stage = CHAT_STAGE_KEYS.includes(String(input.stage ?? "")) ? String(input.stage) : "script";
  if (!CHAT_PATCHABLE_STAGES.includes(stage)) {
    throw new Error(`阶段 ${stage} 不支持 vwb-patch（只有 script / storyboard / preview）`);
  }
  const patches = Array.isArray(input.patches) ? input.patches : [];
  if (patches.length === 0) throw new Error("patches 为空");
  const selected = Array.isArray(input.selected) ? input.selected.map(String) : [...mockChatStateOf(slug).selected ?? []];
  const refs = mockChatRefs(slug, stage);
  const ids = new Set(refs.items.map((item) => item.id));
  const current = new Map(refs.items.map((item) => [item.id, String(item.text ?? "")]));
  const results = patches.map((patch) => {
    const id = String(patch?.id ?? "");
    const before = String(patch?.before ?? "");
    const after = String(patch?.after ?? "");
    const problems = [];
    if (!ids.has(id)) problems.push(`id 不存在：${id}`);
    if (selected.length > 0 && !selected.includes(id)) {
      problems.push(`不在选中范围（选中：${selected.join("、")}）`);
    }
    const currentText = current.has(id) ? current.get(id) : null;
    if (currentText === null) problems.push(`当前取不到 ${id} 的文本`);
    else if (before !== currentText) problems.push("before 与当前文本不一致（可能已改过；请重新取 refs）");
    if (after.trim() === "" && stage !== "script") problems.push("after 为空");
    return { id, ok: problems.length === 0, problems, before, after, why: patch?.why ?? "" };
  });
  return { stage, selected, results, ok: results.every((item) => item.ok) };
}
var MOCK_STAGE_DOWNSTREAM = Object.freeze({
  script: ["S06-voice", "S07-timeline", "S10-render", "S11-mix", "S12-qc", "S14-archive"],
  storyboard: ["S08-shots", "S09-review", "S10-render", "S11-mix", "S12-qc", "S14-archive"],
  preview: ["S10-render", "S11-mix", "S12-qc", "S14-archive"]
});
function mockChatDownstream(stage) {
  return [...MOCK_STAGE_DOWNSTREAM[stage] ?? []];
}
async function mockApplyChatPatches(slug, input = {}) {
  const preview = mockPreviewChatPatches(slug, input);
  if (!preview.ok) {
    const bad = preview.results.filter((item) => !item.ok);
    throw new Error(
      `补丁校验未通过：${bad.map((item) => `${item.id}(${item.problems.join("，")})`).join("；")}`
    );
  }
  const stage = preview.stage;
  const byId = new Map(preview.results.map((item) => [item.id, item]));
  const note = `对话坞补丁（${byId.size} 处）`;
  let version = null;
  if (stage === "script") {
    const copy = mockGetCopy(slug).copy;
    const lines = (copy?.lines ?? []).map(
      (line) => byId.has(line.key) ? { ...line, text: byId.get(line.key).after } : line
    );
    const saved = mockSaveCopy(slug, lines, note);
    version = saved?.copy?.version ?? null;
  } else {
    const board = mockGetStoryboard(slug).storyboard;
    const rows = (board?.rows ?? []).map((row, index) => {
      const id = String(row.scene ?? row.key ?? "").trim() || `shot-${index + 1}`;
      const patch = byId.get(id);
      if (!patch) return row;
      return { ...row, picture: patch.after };
    });
    const saved = mockSaveStoryboard(slug, rows, note);
    version = saved?.storyboard?.version ?? null;
  }
  const downstream = mockChatDownstream(stage);
  const wanted = new Set(byId.keys());
  const affectedShots = (() => {
    const board = mockGetStoryboard(slug).storyboard;
    const keys = (board?.rows ?? []).map((row) => String(row.scene ?? row.key ?? "").trim()).filter((key) => key && key !== "tag" && wanted.has(key));
    return [...new Set(keys)];
  })();
  const runtime = mockChatStateOf(slug);
  runtime.selected = [];
  runtime.lastPatch = {
    stage,
    at: (/* @__PURE__ */ new Date()).toISOString(),
    version,
    count: byId.size,
    downstream,
    affectedShots
  };
  mockAppendChatMessage(slug, {
    stage,
    role: "system",
    kind: "patch-adopted",
    text: `已采用 ${byId.size} 处补丁（${version ?? "新版本"}）`,
    meta: { version, ids: [...byId.keys()], downstream, affectedShots }
  });
  try {
    const detail = findInternalDetail(slug);
    detail.history.unshift({
      at: (/* @__PURE__ */ new Date()).toISOString(),
      atLabel: shanghaiLabel(),
      action: "chat-patch",
      stage: stage === "script" ? "S02-script" : "S03-storyboard",
      version,
      note: `对话坞应用 ${byId.size} 处补丁`,
      by: "工作台"
    });
  } catch {
  }
  return { stage, version, applied: preview.results, downstream, affectedShots, state: clone(runtime) };
}
function mockChatRewrite(text, stage) {
  const source = String(text ?? "");
  if (stage === "script") {
    let after = source.replace("先别慌，", "先别急，").replace("多数时候", "大多数时候").replace(/——/g, "，").replace("研究表明，", "有不少人反馈，");
    if (after === source) after = `${source.replace(/[。！？]$/, "")}，这么说更顺一点。`;
    return after;
  }
  if (source.includes("特写") || source.includes("近景")) return `${source}，动作再清楚一点`;
  return `${source}（近景特写，动作与角度更清楚）`;
}
function mockChatModel(slug, input = {}) {
  const state2 = mockState();
  const status = state2.model;
  if (!status || !status.available) {
    const error = new Error(status?.reason || "模型暂不可用：宿主没有配置可用的模型。");
    error.code = "model-unavailable";
    throw error;
  }
  const action = String(input.action ?? "");
  if (!(status.actions ?? []).some((item) => item.id === action)) {
    throw new Error(`未知的模型动作：${action}`);
  }
  const stage = CHAT_STAGE_KEYS.includes(String(input.stage ?? "")) ? String(input.stage) : "script";
  const refs = mockChatRefs(slug, stage);
  const selected = Array.isArray(input.selected) ? input.selected.map(String) : [];
  const prompt = String(input.text ?? input.prompt ?? "").trim();
  const tags = selected.length > 0 ? selected.map((id) => `@${id}`).join("、") : "（没选具体对象）";
  const stageLabel = CHAT_STAGE_LABEL[stage] ?? stage;
  const touches = refs.items.filter((item) => selected.includes(item.id));
  let text = "";
  if (stage === "topic" && /选题|定题|卡片|标题|聊/.test(prompt)) {
    const fallback = {
      title: mockState().projects.find((item) => item.slug === slug)?.title ?? slug,
      audience: "还没定（等开哥补）",
      hook: "（等开哥给一句能停住手指的开头）",
      claim: "（等开哥给核心论点）",
      structure: "钩子 → 怎么做 → 为什么 → 用在哪些动作 → 要点/练法 → 收尾",
      app: "片尾挂「跟练助手」",
      assets: [{ id: "待定", status: "待确认动作库素材" }],
      questions: ["这一期的目标受众要不要再收窄？"]
    };
    const card = clone(mockState().chatData?.cards?.[slug] ?? fallback);
    text = [
      `按「${stageLabel}」阶段的技能过了一遍：题目能立住，钩子够具体，动作库也有对应素材。`,
      "",
      "我把选题卡整理在下面。**定题只能你点**——AI 不能替你过关卡；点了才会进「口播稿」。",
      "",
      "```vwb-card",
      JSON.stringify(card, null, 2),
      "```"
    ].join("\n");
  } else if (CHAT_PATCHABLE_STAGES.includes(stage) && /改|口语|紧凑|补丁|这句|这镜|换|修/.test(prompt)) {
    const targets = (touches.length > 0 ? touches : refs.items.slice(0, 1)).slice(0, 2);
    const bad = /坏补丁|对不上|失败|before/i.test(prompt);
    if (targets.length === 0) {
      text = "画布上还没有可改的卡片：先让上游产出内容（或去「高级」里的旧页补）。";
    } else {
      const patches = targets.map((item) => ({
        id: item.id,
        before: bad ? `【旧文本】${item.text}` : item.text,
        after: mockChatRewrite(item.text, stage),
        why: stage === "script" ? "按开哥意见改得更口语，意思不变（只动这一句）" : "画面描述改具体一点，方便生成预览（只动这一镜的 picture）"
      }));
      text = [
        `只改你引用的 ${tags}，其它对象不动。`,
        "",
        "下面这组补丁先走服务端校验（before 必须和当前文本一致、只允许改选中的 id）。",
        "校验通过后点「采用」才真正落盘并生成新版本；失败会原样列出 problems。",
        "",
        "```vwb-patch",
        JSON.stringify({ patches }, null, 2),
        "```",
        "",
        "采用后下游站会标成需要重跑（黄条里能看到）。"
      ].join("\n");
    }
  } else {
    text = [
      `收到，${stageLabel}阶段，引用：${tags}。`,
      "",
      prompt ? `你的要求：「${prompt}」` : "你还没写要求，可以直接说想改哪里。",
      "我只会改被 @ 到的对象；关卡按钮都在你手上，AI 不能点通过。"
    ].join("\n");
  }
  return {
    ok: true,
    action,
    stage,
    text,
    usage: { promptTokens: 680, completionTokens: Math.max(48, text.length), totalTokens: 680 + text.length },
    model: status.model,
    saved: false
  };
}
async function getChat(slug, stage = "script") {
  if (isMockMode()) return offline(() => mockGetChat(slug, stage));
  const query = stage ? `?stage=${encodeURIComponent(stage)}` : "";
  return request(`/projects/${encodeURIComponent(slug)}/chat${query}`);
}
async function saveChatState(slug, patch = {}) {
  if (isMockMode()) return offline(() => mockSaveChatState(slug, patch));
  return request(`/projects/${encodeURIComponent(slug)}/chat/state`, {
    method: "POST",
    body: patch
  });
}
async function previewChatPatches(slug, body = {}) {
  if (isMockMode()) return offline(() => mockPreviewChatPatches(slug, body));
  return request(`/projects/${encodeURIComponent(slug)}/chat/preview`, {
    method: "POST",
    body
  });
}
async function applyChatPatches(slug, body = {}) {
  if (isMockMode()) return offline(() => mockApplyChatPatches(slug, body));
  return request(`/projects/${encodeURIComponent(slug)}/chat/apply`, {
    method: "POST",
    body
  });
}
async function runChatModel(slug, input = {}) {
  if (isMockMode()) return offline(() => mockChatModel(slug, input));
  try {
    return await request(`/projects/${encodeURIComponent(slug)}/chat/ai`, {
      method: "POST",
      body: {
        stage: input.stage,
        requirement: input.text ?? input.prompt ?? "",
        selected: Array.isArray(input.selected) ? input.selected : void 0,
        currentCard: input.currentCard && typeof input.currentCard === "object" ? input.currentCard : void 0,
        focusFields: Array.isArray(input.focusFields) ? input.focusFields : void 0
      }
    });
  } catch (error) {
    if (String(error?.status ?? "") !== "404" && error?.status !== void 0) throw error;
    return request(`/projects/${encodeURIComponent(slug)}/model`, { method: "POST", body: input });
  }
}
async function getChatProgress(slug) {
  if (isMockMode()) return offline(() => mockPreviewProgress(slug));
  return request(`/projects/${encodeURIComponent(slug)}/chat/progress`);
}
async function markChatPreviewShot(slug, body = {}) {
  if (isMockMode()) return offline(() => mockMarkPreviewShot(slug, body));
  return request(`/projects/${encodeURIComponent(slug)}/chat/preview-shot`, {
    method: "POST",
    body
  });
}
async function renderPreviewFrame(slug, key) {
  if (isMockMode()) return offline(() => mockRenderPreviewFrame(slug, { key }));
  return request(`/projects/${encodeURIComponent(slug)}/preview-frame`, {
    method: "POST",
    body: { key }
  });
}
async function getChatHistory(slug, stage = "script") {
  if (isMockMode()) {
    return offline(() => {
      const value = CHAT_STAGE_KEYS.includes(String(stage ?? "")) ? String(stage) : "script";
      return { stage: value, messages: clone(mockChatHistoryOf(slug, value)) };
    });
  }
  const query = stage ? `?stage=${encodeURIComponent(stage)}` : "";
  return request(`/projects/${encodeURIComponent(slug)}/chat/history${query}`);
}
async function appendChatMessage(slug, body = {}) {
  if (isMockMode()) return offline(() => mockAppendChatMessage(slug, body));
  return request(`/projects/${encodeURIComponent(slug)}/chat/message`, {
    method: "POST",
    body
  });
}
async function getProducePlan(slug) {
  if (isMockMode()) {
    return {
      plan: [
        { key: "mix", label: "混音", action: "skip", reason: "timelineVersion v003 未变，复用不重跑" },
        { key: "render", label: "渲染", action: "run", reason: "混音或画面版本有变，重跑" },
        { key: "qc", label: "QC", action: "run", reason: "QC 每次必跑（判据不复用）" }
      ]
    };
  }
  return request(`/projects/${encodeURIComponent(slug)}/produce-plan`);
}
async function startProduce(slug, options = {}) {
  if (isMockMode()) {
    return { queued: true, mock: true, job: { id: "j-produce-mock", status: "queued", progress: { percent: 5, line: "已入队" } } };
  }
  return request(`/projects/${encodeURIComponent(slug)}/produce`, { method: "POST", body: options });
}

// client-src/components/ErrorBoundary.jsx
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

// client-src/components/Icons.jsx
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

// client-src/components/Toast.jsx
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

// client-src/components/ProjectTabs.jsx
var import_react4 = __toESM(require("react"), 1);
var PROJECT_TABS = [
  { key: "board", label: "看板", hint: "14 个阶段与开哥确认点" },
  { key: "pipeline", label: "流水线", hint: "14 个工位：领工位 / 交件 / 检查 / 开哥确认" },
  { key: "copy", label: "文案", hint: "逐句编辑、实时自检、版本对比" },
  { key: "storyboard", label: "分镜", hint: "12 行分镜素材表" },
  { key: "voice", label: "配音", hint: "逐句 TTS、队列进度、单句重配" },
  { key: "timeline", label: "时间线", hint: "按配音排段、拖边界、波形与 issues" },
  { key: "assets", label: "素材", hint: "素材网格与分镜对账" },
  { key: "final", label: "成片", hint: "成片预览、QC 报告、渲染队列" },
  { key: "versions", label: "版本", hint: "每个阶段的版本与最近操作" },
  { key: "chat", label: "旧对话", hint: "P1 之前的对话页（含 4 确认点紧凑带）" },
  { key: "gates", label: "确认点", hint: "4 个确认点完整版：通过 / 退回（写原因）" }
];
function ProjectTabs({ slug, tab, project, onNavigate }) {
  const advanced = tab !== "stage";
  const [advancedOpen, setAdvancedOpen] = (0, import_react4.useState)(advanced);
  (0, import_react4.useEffect)(() => {
    if (advanced) setAdvancedOpen(true);
  }, [advanced]);
  return /* @__PURE__ */ import_react4.default.createElement("div", { className: "vwb-project-shell" }, /* @__PURE__ */ import_react4.default.createElement("div", { className: "vwb-project-bar" }, /* @__PURE__ */ import_react4.default.createElement("div", { className: "vwb-project-id" }, /* @__PURE__ */ import_react4.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--ghost vwb-btn--sm vwb-project-back",
      onClick: () => onNavigate?.({ name: "projects" }),
      "aria-label": "返回项目列表"
    },
    /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "left", size: 12 }),
    "全部项目"
  ), /* @__PURE__ */ import_react4.default.createElement("span", { className: "vwb-ep" }, project?.episode || "未编号"), /* @__PURE__ */ import_react4.default.createElement("h2", { className: "vwb-project-name", title: slug }, project?.title || slug)), /* @__PURE__ */ import_react4.default.createElement("nav", { className: "vwb-subnav", "aria-label": "这一期的页面" }, tab !== "stage" ? /* @__PURE__ */ import_react4.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-subnav-btn",
      "aria-current": tab === "stage" ? "page" : void 0,
      title: "画布 + 底部对话坞：每个阶段一页",
      onClick: () => onNavigate?.({ name: "project", slug, tab: "stage" })
    },
    /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "spark", size: 12 }),
    "回到阶段工作台"
  ) : null, /* @__PURE__ */ import_react4.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-subnav-btn vwb-adv-toggle",
      "aria-expanded": advancedOpen,
      title: "14 站列表、日志与旧页都在这里（主界面不展示）",
      onClick: () => setAdvancedOpen((open) => !open)
    },
    /* @__PURE__ */ import_react4.default.createElement(Icon, { name: "folder", size: 12 }),
    "高级",
    /* @__PURE__ */ import_react4.default.createElement("span", { "aria-hidden": "true" }, advancedOpen ? "▴" : "▾")
  ), advancedOpen ? PROJECT_TABS.map((item) => {
    const current = item.key === tab;
    return /* @__PURE__ */ import_react4.default.createElement(
      "button",
      {
        key: item.key,
        type: "button",
        className: "vwb-subnav-btn vwb-adv-tab",
        "data-current": current ? "true" : "false",
        "aria-current": current ? "page" : void 0,
        title: item.hint,
        onClick: () => onNavigate?.({ name: "project", slug, tab: item.key })
      },
      item.label
    );
  }) : null)));
}

// client-src/pages/ProjectList.jsx
var import_react8 = __toESM(require("react"), 1);

// client-src/components/ProgressBar.jsx
var import_react5 = __toESM(require("react"), 1);

// client-src/components/Utils.jsx
var GROUP_ORDER = ["内容", "素材", "声音", "画面", "产出", "收尾"];
var STATE_TONE = {
  todo: "todo",
  running: "run",
  needs_review: "warn",
  done: "ok",
  failed: "bad"
};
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

// client-src/components/ProgressBar.jsx
var TONES = ["done", "needs_review", "running", "failed", "todo"];
var TONE_CLASS = { done: "ok", needs_review: "warn", running: "run", failed: "bad", todo: "todo" };
function SegmentedBar({ counts = {}, total = 0, label }) {
  const sum = Object.values(counts).reduce((acc, value) => acc + (Number(value) || 0), 0);
  const segments = TONES.map((key) => ({ key, value: Number(counts[key]) || 0 })).filter(
    (item) => item.value > 0
  );
  const aria = label ?? `进度：已定 ${counts.done ?? 0}，待确认 ${counts.needs_review ?? 0}，进行中 ${counts.running ?? 0}，失败 ${counts.failed ?? 0}，待定 ${counts.todo ?? 0}（共 ${total || sum} 个阶段）`;
  return /* @__PURE__ */ import_react5.default.createElement("div", { className: "vwb-segbar", role: "img", "aria-label": aria }, segments.length === 0 ? /* @__PURE__ */ import_react5.default.createElement("span", { className: "vwb-seg", "data-tone": "todo" }) : null, segments.map((segment) => /* @__PURE__ */ import_react5.default.createElement(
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
  return /* @__PURE__ */ import_react5.default.createElement(
    "div",
    {
      className: "vwb-segbar",
      role: "img",
      "aria-label": `14 阶段进度：已完成 ${done} / ${ordered.length}（${percent(done, ordered.length)}%）`
    },
    ordered.map((stage) => /* @__PURE__ */ import_react5.default.createElement(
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

// client-src/components/EmptyState.jsx
var import_react6 = __toESM(require("react"), 1);
function EmptyState({ icon = "inbox", title, text, actions, tone = "brand" }) {
  const iconTone = tone === "bad" ? "var(--vwb-bad)" : void 0;
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "vwb-empty" }, /* @__PURE__ */ import_react6.default.createElement(
    "span",
    {
      className: "vwb-empty-icon",
      "aria-hidden": "true",
      style: iconTone ? { color: iconTone, background: "var(--vwb-bad-soft)" } : void 0
    },
    /* @__PURE__ */ import_react6.default.createElement(Icon, { name: icon, size: 22 })
  ), /* @__PURE__ */ import_react6.default.createElement("h3", { className: "vwb-empty-title" }, title), text ? /* @__PURE__ */ import_react6.default.createElement("p", { className: "vwb-empty-text" }, text) : null, actions ? /* @__PURE__ */ import_react6.default.createElement("div", { className: "vwb-empty-actions" }, actions) : null);
}
function ErrorPanel({ title = "没能加载出来", message, onRetry, retryLabel = "重试" }) {
  return /* @__PURE__ */ import_react6.default.createElement("div", { className: "vwb-error-panel", role: "alert" }, /* @__PURE__ */ import_react6.default.createElement("div", { className: "vwb-error-title" }, /* @__PURE__ */ import_react6.default.createElement(Icon, { name: "alert", size: 15 }), title), /* @__PURE__ */ import_react6.default.createElement("p", { className: "vwb-error-detail" }, message), onRetry ? /* @__PURE__ */ import_react6.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: onRetry }, retryLabel) : null);
}

// client-src/components/Skeleton.jsx
var import_react7 = __toESM(require("react"), 1);
function ProjectGridSkeleton({ count = 6 }) {
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-skel-page", "aria-hidden": "true" }, Array.from({ length: count }, (_, index) => /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-skel vwb-skel--card", key: index })));
}
function InlineSkeleton({ lines = 3 }) {
  return /* @__PURE__ */ import_react7.default.createElement("div", { "aria-hidden": "true", style: { display: "flex", flexDirection: "column", gap: 10 } }, Array.from({ length: lines }, (_, index) => /* @__PURE__ */ import_react7.default.createElement(
    "div",
    {
      className: "vwb-skel vwb-skel-line",
      key: index,
      style: { width: `${88 - index * 12}%` }
    }
  )));
}
function BoardSkeleton() {
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-board", "aria-hidden": "true" }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-skel", style: { height: 132, borderRadius: 14 } }), /* @__PURE__ */ import_react7.default.createElement(InlineSkeleton, { lines: 2 }), /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-skel-page" }, Array.from({ length: 8 }, (_, index) => /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-skel", key: index, style: { height: 118, borderRadius: 11 } }))));
}
function SettingsSkeleton() {
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-settings", "aria-hidden": "true" }, [0, 1, 2].map((index) => /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-skel", key: index, style: { height: 180, borderRadius: 14 } })));
}
function PageLoading({ label = "正在加载…" }) {
  return /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-empty", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react7.default.createElement("div", { className: "vwb-skel", style: { width: 160, height: 14 } }), /* @__PURE__ */ import_react7.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12 } }, label));
}

// client-src/pages/ProjectList.jsx
function ProjectCard({ project, selected, onOpen }) {
  const v2 = project.v2 ?? null;
  const counts = v2?.counts ?? project.progress?.counts ?? {};
  const done = v2?.done ?? project.progress?.done ?? 0;
  const total = v2?.total ?? project.progress?.total ?? 14;
  const pendingCount = counts.needs_review ?? 0;
  const failed = counts.failed ?? 0;
  const delivered = v2 ? v2.delivered : total > 0 && done === total;
  const nextText = v2?.nextText ?? (project.nextStage ? `下一步：${project.nextStage.title}` : "暂无阶段数据");
  const when = project.updatedAtLabel ?? project.updatedAt ?? "";
  return /* @__PURE__ */ import_react8.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-project-card",
      "data-selected": selected ? "true" : "false",
      "aria-label": `打开 ${project.episode || "未编号"}「${project.title}」的看板`,
      onClick: () => onOpen(project)
    },
    /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-card-top" }, /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-ep" }, project.episode || "未编号"), /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-card-time", title: "最后更新时间" }, when)),
    /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-card-title" }, project.title),
    /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-card-next", "data-tone": delivered ? "ok" : pendingCount > 0 ? "warn" : failed > 0 ? "bad" : "idle" }, /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-card-next-label" }, delivered ? "已完成" : pendingCount > 0 ? "等你点" : failed > 0 ? "有失败" : "下一步"), /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-card-next-text" }, delivered ? "6 个阶段已定，可以归档" : String(nextText).replace(/^(下一步|等你点)[:：]\s*/, ""))),
    /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-card-foot" }, /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-card-meter" }, /* @__PURE__ */ import_react8.default.createElement(SegmentedBar, { counts, total })), /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-card-pct" }, total > 0 ? `${percent(done, total)}%` : ""))
  );
}
var TODO_VISIBLE = 5;
function ProjectListPage({
  projects = [],
  loading = false,
  error = "",
  selectedSlug = "",
  onRetry,
  onOpenProject,
  onNewProject
}) {
  const [todoOpen, setTodoOpen] = import_react8.default.useState(false);
  const pending = projects.filter((project) => Boolean(project.v2?.waitingGate) || (project.progress?.counts?.needs_review ?? 0) > 0);
  const inProgress = projects.filter((project) => {
    const v2 = project.v2 ?? null;
    if (v2) return (v2.counts?.running ?? 0) > 0 || Boolean(v2.waitingGate);
    const counts = project.progress?.counts ?? {};
    return (counts.running ?? 0) > 0 || (counts.needs_review ?? 0) > 0;
  });
  return /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react8.default.createElement("div", null, /* @__PURE__ */ import_react8.default.createElement("h2", { className: "vwb-page-title" }, "所有期"), /* @__PURE__ */ import_react8.default.createElement("p", { className: "vwb-page-sub" }, loading ? "正在读取项目目录…" : `共 ${projects.length} 期 · 进行中 ${inProgress.length} 期 · 待确认 ${pending.length} 期`))), pending.length > 0 ? /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-todo-row", role: "status" }, /* @__PURE__ */ import_react8.default.createElement("span", { className: "vwb-todo-label" }, "等你确认 ", pending.length), /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-todo-list" }, (todoOpen ? pending : pending.slice(0, TODO_VISIBLE)).map((project) => /* @__PURE__ */ import_react8.default.createElement(
    "button",
    {
      key: project.slug,
      type: "button",
      className: "vwb-todo-link",
      onClick: () => onOpenProject(project),
      title: `打开 ${project.episode} 看板去处理`
    },
    /* @__PURE__ */ import_react8.default.createElement("strong", null, project.episode || project.slug),
    /* @__PURE__ */ import_react8.default.createElement("span", null, project.v2?.waitingGate || `${project.progress?.counts?.needs_review ?? 0} 个阶段`)
  )), pending.length > TODO_VISIBLE ? /* @__PURE__ */ import_react8.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-todo-link vwb-todo-more",
      "aria-expanded": todoOpen,
      onClick: () => setTodoOpen((open) => !open)
    },
    todoOpen ? "收起" : `还有 ${pending.length - TODO_VISIBLE} 项`
  ) : null)) : null, error ? /* @__PURE__ */ import_react8.default.createElement(
    ErrorPanel,
    {
      title: "项目列表没加载出来",
      message: error,
      onRetry,
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react8.default.createElement(ProjectGridSkeleton, { count: 6 }) : projects.length === 0 ? /* @__PURE__ */ import_react8.default.createElement(
    EmptyState,
    {
      icon: "film",
      title: "还没有任何一期",
      text: "点「新建一期」直接进 ① 选题，和 AI 聊出选题卡，满意后点「定题」。",
      actions: /* @__PURE__ */ import_react8.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--primary", onClick: onNewProject }, /* @__PURE__ */ import_react8.default.createElement(Icon, { name: "plus", size: 14 }), "新建一期")
    }
  ) : /* @__PURE__ */ import_react8.default.createElement("div", { className: "vwb-grid-cards" }, projects.map((project) => /* @__PURE__ */ import_react8.default.createElement(
    ProjectCard,
    {
      key: project.slug,
      project,
      selected: project.slug === selectedSlug,
      onOpen: onOpenProject
    }
  ))));
}

// client-src/pages/WizardPage.jsx
var import_react10 = __toESM(require("react"), 1);

// client-src/components/FormField.jsx
var import_react9 = __toESM(require("react"), 1);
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
  return /* @__PURE__ */ import_react9.default.createElement("div", { className: `vwb-field${wide ? " vwb-field--wide" : ""}` }, /* @__PURE__ */ import_react9.default.createElement("label", { className: "vwb-field-label", htmlFor: id }, /* @__PURE__ */ import_react9.default.createElement("span", null, label, required ? /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-req", "aria-hidden": "true" }, "*") : null), countText ? /* @__PURE__ */ import_react9.default.createElement("span", { className: "vwb-field-count", "data-over": over ? "true" : "false" }, countText) : null), children, hint ? /* @__PURE__ */ import_react9.default.createElement("p", { className: "vwb-field-hint" }, hint) : null, error ? /* @__PURE__ */ import_react9.default.createElement("p", { className: "vwb-field-error", role: "alert" }, /* @__PURE__ */ import_react9.default.createElement(Icon, { name: "alert", size: 12 }), error) : null);
}

// client-src/pages/WizardPage.jsx
var STEPS = [
  { key: 1, label: "期号与标题" },
  { key: 2, label: "选模板" },
  { key: 3, label: "选题三件套" },
  { key: 4, label: "确认创建" }
];
var APP_OPTIONS = [
  { value: "", label: "请选择片尾 App（可后补）" },
  { value: "Flare", label: "Flare" },
  { value: "手腕训练助手", label: "手腕训练助手" },
  { value: "HipLab", label: "HipLab" },
  { value: "其他", label: "其他（手动填写）" }
];
function WizardPage({ defaults, projects = [], onCancel, onCreated }) {
  const uid = (0, import_react10.useId)();
  const headingRef = (0, import_react10.useRef)(null);
  const [step, setStep] = (0, import_react10.useState)(1);
  const [episode, setEpisode] = (0, import_react10.useState)(defaults?.episode ?? "EP.07");
  const [title, setTitle] = (0, import_react10.useState)("");
  const [audience, setAudience] = (0, import_react10.useState)("");
  const [thesis, setThesis] = (0, import_react10.useState)("");
  const [hook, setHook] = (0, import_react10.useState)("");
  const [appChoice, setAppChoice] = (0, import_react10.useState)("");
  const [appOther, setAppOther] = (0, import_react10.useState)("");
  const [showErrors, setShowErrors] = (0, import_react10.useState)(false);
  const [submitting, setSubmitting] = (0, import_react10.useState)(false);
  const [submitError, setSubmitError] = (0, import_react10.useState)("");
  const [templateSrc, setTemplateSrc] = (0, import_react10.useState)("");
  const [template, setTemplate] = (0, import_react10.useState)({
    status: "loading",
    src: "",
    scenes: [],
    keys: [],
    error: ""
  });
  const loadTemplate = (0, import_react10.useCallback)(async (src = "") => {
    setTemplate((current) => ({ ...current, status: "loading", error: "" }));
    try {
      const data = await getTemplate(src);
      const scenes = Array.isArray(data?.scenes) ? data.scenes : [];
      setTemplate({
        status: "ready",
        src: String(data?.src ?? ""),
        scenes,
        keys: Array.isArray(data?.keys) ? data.keys : scenes.map((scene) => scene.key),
        error: ""
      });
      if (String(src).trim() === "" && data?.src) setTemplateSrc(String(data.src));
      return data;
    } catch (cause) {
      setTemplate((current) => ({
        ...current,
        status: "error",
        error: cause instanceof Error ? cause.message : String(cause)
      }));
      return null;
    }
  }, []);
  (0, import_react10.useEffect)(() => {
    loadTemplate("");
  }, [loadTemplate]);
  (0, import_react10.useEffect)(() => {
    headingRef.current?.focus();
  }, [step]);
  const app = appChoice === "其他" ? appOther.trim() : appChoice;
  const hasBriefDraft = Boolean(audience.trim() || thesis.trim() || hook.trim() || app);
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
  const currentErrors = step === 1 ? stepOneErrors : step === 3 ? stepTwoErrors : {};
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
    setStep((value) => Math.min(STEPS.length, value + 1));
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
      const payload = {
        title: title.trim(),
        episode: episodeValue,
        fromTemplate: true,
        brief
      };
      if (templateSrc.trim() !== "") payload.templateSrc = templateSrc.trim();
      const result = await createProject(payload);
      onCreated?.(result);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : String(error));
      setSubmitting(false);
    }
  };
  const onSubmit = (event) => {
    event.preventDefault();
    if (submitting) return;
    if (step < STEPS.length) goNext();
    else submit();
  };
  const templateChosen = templateSrc.trim() !== "";
  const templateSummary = !templateChosen ? "空项目：文案为空，到「文案」页手动新建" : template.status === "ready" && template.scenes.length > 0 ? `按模板新建：文案骨架 ${template.scenes.length} 段（${template.keys.slice(0, 3).join(" / ")} …）` : "按模板新建（模板段落还没读出来，创建后到文案页手动补）";
  const summaryRows = [
    ["期号", episodeValue || "（空）"],
    ["题目", title.trim() || "（空）"],
    ["受众", audience.trim() || "（未填，创建后可在看板补登）"],
    ["核心论点", thesis.trim() || "（未填）"],
    ["钩子", hook.trim() || "（未填）"],
    ["片尾 App", app || "（未填）"],
    ["文案起点", templateSummary],
    ["工程来源", "从 TEMPLATE 复制（fromTemplate: true）"],
    ["初始状态", hasBriefDraft ? "选题三件套 = 待开哥确认" : "选题三件套 = 未填（可直接进看板补登）"]
  ];
  return /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react10.default.createElement("div", null, /* @__PURE__ */ import_react10.default.createElement("h2", { className: "vwb-page-title" }, "新建一期"), /* @__PURE__ */ import_react10.default.createElement("p", { className: "vwb-page-sub" }, "四步建好目录与选题三件套，创建后直接进看板。项目会建在", " ", /* @__PURE__ */ import_react10.default.createElement("span", { className: "vwb-mono" }, defaults?.projectsRoot ?? "项目根目录"))), /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react10.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--ghost", onClick: onCancel }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "left", size: 13 }), "返回项目列表"))), /* @__PURE__ */ import_react10.default.createElement("form", { className: "vwb-wizard", onSubmit, noValidate: true, "aria-label": "新建一期向导" }, /* @__PURE__ */ import_react10.default.createElement("ol", { className: "vwb-stepper" }, STEPS.map((item) => /* @__PURE__ */ import_react10.default.createElement(
    "li",
    {
      key: item.key,
      className: "vwb-step",
      "data-state": step === item.key ? "current" : step > item.key ? "done" : "todo",
      "aria-current": step === item.key ? "step" : void 0
    },
    /* @__PURE__ */ import_react10.default.createElement("span", { className: "vwb-step-num", "aria-hidden": "true" }, step > item.key ? "✓" : item.key),
    /* @__PURE__ */ import_react10.default.createElement("span", null, item.label)
  ))), /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-wizard-body" }, /* @__PURE__ */ import_react10.default.createElement("div", null, /* @__PURE__ */ import_react10.default.createElement("h3", { className: "vwb-wizard-title", tabIndex: -1, ref: headingRef }, "第 ", step, " 步 · ", STEPS[step - 1].label), /* @__PURE__ */ import_react10.default.createElement("p", { className: "vwb-wizard-desc" }, step === 1 ? "期号默认取现有最大期号 +1，可以改。题目用开哥给的原话，别自己加戏。" : step === 2 ? "模板决定文案骨架：默认用工作台的 TEMPLATE/src，读出来的段落就是文案页的骨架行。清空路径 = 建空项目。" : step === 3 ? "受众、核心论点、钩子、片尾 App：这四项决定后面整稿方向，能填就填清楚。" : "确认无误后点「创建并进入看板」。创建后选题三件套自动进入「待开哥确认」。")), step === 1 ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-field-grid" }, /* @__PURE__ */ import_react10.default.createElement(
    Field,
    {
      id: `${uid}-episode`,
      label: "期号",
      required: true,
      hint: "格式：EP. + 数字，例如 EP.07。默认已按现有最大期号 +1。",
      error: showErrors ? stepOneErrors.episode : ""
    },
    /* @__PURE__ */ import_react10.default.createElement(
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
  ), /* @__PURE__ */ import_react10.default.createElement(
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
    /* @__PURE__ */ import_react10.default.createElement(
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
  )) : null, step === 2 ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-field-grid" }, /* @__PURE__ */ import_react10.default.createElement(
    Field,
    {
      id: `${uid}-template-src`,
      label: "TEMPLATE src（按模板新建）",
      wide: true,
      hint: "默认用工作台的 TEMPLATE/src。创建后会按模板段落生成文案骨架（段落键 + 中文段名、正文为空）；清空这段路径 → 建空项目（文案为空）。"
    },
    /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-tpl-src-row" }, /* @__PURE__ */ import_react10.default.createElement(
      "input",
      {
        id: `${uid}-template-src`,
        className: "vwb-input vwb-input--mono",
        value: templateSrc,
        onChange: (event) => setTemplateSrc(event.target.value),
        placeholder: "E:\\\\AII-DeepSeek-Harness\\\\DS-Pose-Video-Worker\\\\workbench\\\\TEMPLATE\\\\src",
        autoComplete: "off",
        spellCheck: false,
        disabled: submitting
      }
    ), /* @__PURE__ */ import_react10.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--sm",
        onClick: () => loadTemplate(templateSrc),
        disabled: submitting || template.status === "loading"
      },
      /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "refresh", size: 12, className: template.status === "loading" ? "vwb-spin" : "" }),
      "读取段落"
    ), /* @__PURE__ */ import_react10.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--sm vwb-btn--ghost",
        onClick: () => {
          setTemplateSrc("");
          setTemplate((current) => ({ ...current, status: "idle", error: "" }));
        },
        disabled: submitting,
        title: "清空模板路径：创建空项目（文案为空，到文案页手动新建）"
      },
      "清空（建空项目）"
    ))
  ), !templateChosen ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-tpl-preview vwb-tpl-preview--empty", role: "status" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "film", size: 14 }), /* @__PURE__ */ import_react10.default.createElement("span", null, "已清空模板路径 → 创建的是", /* @__PURE__ */ import_react10.default.createElement("strong", null, "空项目"), "：文案为空，创建后到「文案」页手动新建。")) : template.status === "loading" ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-tpl-preview", role: "status" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }), /* @__PURE__ */ import_react10.default.createElement("span", null, "正在读模板段落…")) : template.status === "error" ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react10.default.createElement("span", null, "模板段落没读出来：", template.error, "。改对路径再点「读取段落」；也可以先建空项目，到文案页手动新建。")) : /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-tpl-preview", role: "status", "aria-label": "模板段落预览" }, /* @__PURE__ */ import_react10.default.createElement("p", { className: "vwb-tpl-summary" }, /* @__PURE__ */ import_react10.default.createElement("strong", null, "模板段落 ", template.scenes.length, " 段："), /* @__PURE__ */ import_react10.default.createElement("span", { className: "vwb-tpl-inline" }, template.scenes.map((scene) => `${scene.key} ${scene.name}`).join(" · "))), /* @__PURE__ */ import_react10.default.createElement("p", { className: "vwb-tpl-note" }, "创建后文案页会按这 ", template.scenes.length, " 段生成「段落键 + 中文段名、正文为空」的骨架； 只填你要用的段落即可，没填的不进成片。"))) : null, step === 3 ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-field-grid" }, /* @__PURE__ */ import_react10.default.createElement(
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
    /* @__PURE__ */ import_react10.default.createElement(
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
  ), /* @__PURE__ */ import_react10.default.createElement(
    Field,
    {
      id: `${uid}-thesis`,
      label: "核心论点（一句话）",
      count: thesis.trim().length,
      max: 40,
      hint: "EP.06 例：「俯卧撑顶端再推一下，练到前锯肌，撑地更稳」。",
      error: showErrors ? stepTwoErrors.thesis : ""
    },
    /* @__PURE__ */ import_react10.default.createElement(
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
  ), /* @__PURE__ */ import_react10.default.createElement(
    Field,
    {
      id: `${uid}-hook`,
      label: "钩子（开头 3 秒）",
      count: hook.trim().length,
      max: 30,
      hint: "要能 3 秒说完。例：「兄弟们，俯卧撑稍微改一下，就是 B-Boy 专用俯卧撑」。",
      error: showErrors ? stepTwoErrors.hook : ""
    },
    /* @__PURE__ */ import_react10.default.createElement(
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
  ), /* @__PURE__ */ import_react10.default.createElement(
    Field,
    {
      id: `${uid}-app`,
      label: "片尾 App",
      count: appChoice === "其他" ? appOther.trim().length : 0,
      max: appChoice === "其他" ? 20 : void 0,
      hint: "片尾 Tag ≤ 3 秒，图标、名称、商店徽章在工程里配置。",
      error: showErrors ? stepTwoErrors.app : ""
    },
    /* @__PURE__ */ import_react10.default.createElement(
      "select",
      {
        id: `${uid}-app`,
        className: "vwb-select",
        value: appChoice,
        onChange: (event) => setAppChoice(event.target.value)
      },
      APP_OPTIONS.map((option) => /* @__PURE__ */ import_react10.default.createElement("option", { key: option.value, value: option.value }, option.label))
    )
  ), appChoice === "其他" ? /* @__PURE__ */ import_react10.default.createElement(
    Field,
    {
      id: `${uid}-app-other`,
      label: "App 名称",
      count: appOther.trim().length,
      max: 20,
      hint: "填官方名称，不要写缩写。",
      error: showErrors ? stepTwoErrors.app : ""
    },
    /* @__PURE__ */ import_react10.default.createElement(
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
  ) : null) : null, step === 4 ? /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-summary", role: "group", "aria-label": "新建一期汇总" }, summaryRows.map(([key, value]) => /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-summary-row", key }, /* @__PURE__ */ import_react10.default.createElement("span", { className: "vwb-summary-key" }, key), /* @__PURE__ */ import_react10.default.createElement(
    "span",
    {
      className: "vwb-summary-value",
      "data-empty": String(value).startsWith("（") ? "true" : "false"
    },
    key === "工程来源" || key === "期号" ? /* @__PURE__ */ import_react10.default.createElement("span", { className: "vwb-mono" }, value) : value
  )))), /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-note-box" }, "创建动作会做三件事：建项目目录并写 project.json；", templateChosen ? "按所选模板生成文案骨架（段落键 + 中文段名、正文为空）；" : "不播种模板内容（文案为空，之后手动新建）；", "把上面填的选题三件套写成 brief v001。旧版本一律不覆盖。")) : null, showErrors && hasError ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react10.default.createElement("span", null, "有 ", Object.values(currentErrors).filter(Boolean).length, " 项需要先改：见字段下方红字。")) : null, submitError ? /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react10.default.createElement("span", null, submitError)) : null), /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-wizard-actions" }, /* @__PURE__ */ import_react10.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--ghost", onClick: onCancel, disabled: submitting }, "取消"), /* @__PURE__ */ import_react10.default.createElement("div", { className: "vwb-wizard-actions-right" }, step > 1 ? /* @__PURE__ */ import_react10.default.createElement("button", { type: "button", className: "vwb-btn", onClick: goBack, disabled: submitting }, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "left", size: 13 }), "上一步") : null, /* @__PURE__ */ import_react10.default.createElement("button", { type: "submit", className: "vwb-btn vwb-btn--primary", disabled: submitting }, submitting ? /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }), "创建中…") : step < STEPS.length ? /* @__PURE__ */ import_react10.default.createElement(import_react10.default.Fragment, null, "下一步", /* @__PURE__ */ import_react10.default.createElement(Icon, { name: "right", size: 13 })) : "创建并进入看板")))));
}

// client-src/pages/BoardPage.jsx
var import_react13 = __toESM(require("react"), 1);

// client-src/components/StatusPill.jsx
var import_react11 = __toESM(require("react"), 1);
var STATE_META = {
  todo: { label: "待定", tone: "todo" },
  running: { label: "进行中", tone: "run" },
  needs_review: { label: "待开哥确认", tone: "warn" },
  done: { label: "已定", tone: "ok" },
  failed: { label: "失败", tone: "bad" }
};
function StatusPill({ state: state2, label, className = "" }) {
  const meta = STATE_META[state2] ?? STATE_META.todo;
  return /* @__PURE__ */ import_react11.default.createElement(
    "span",
    {
      className: `vwb-pill ${className}`,
      "data-tone": meta.tone,
      title: `状态：${label || meta.label}`
    },
    /* @__PURE__ */ import_react11.default.createElement("span", { className: "vwb-pill-dot", "aria-hidden": "true" }),
    label || meta.label
  );
}

// client-src/components/Modal.jsx
var import_react12 = __toESM(require("react"), 1);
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
  const titleId = (0, import_react12.useId)();
  const descId = (0, import_react12.useId)();
  const panelRef = (0, import_react12.useRef)(null);
  const onCloseRef = (0, import_react12.useRef)(onClose);
  const busyRef = (0, import_react12.useRef)(busy);
  onCloseRef.current = onClose;
  busyRef.current = busy;
  (0, import_react12.useEffect)(() => {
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
  return /* @__PURE__ */ import_react12.default.createElement(
    "div",
    {
      className: "vwb-modal-backdrop",
      onMouseDown: (event) => {
        if (event.target === event.currentTarget && !busy) onClose?.();
      }
    },
    /* @__PURE__ */ import_react12.default.createElement(
      "div",
      {
        className: "vwb-modal",
        role: "dialog",
        "aria-modal": "true",
        "aria-labelledby": titleId,
        "aria-describedby": description ? descId : void 0,
        ref: panelRef
      },
      /* @__PURE__ */ import_react12.default.createElement("div", { className: "vwb-modal-head" }, /* @__PURE__ */ import_react12.default.createElement("h2", { className: "vwb-modal-title", id: titleId }, title), description ? /* @__PURE__ */ import_react12.default.createElement("p", { className: "vwb-modal-desc", id: descId }, description) : null),
      /* @__PURE__ */ import_react12.default.createElement("div", { className: "vwb-modal-body" }, children),
      /* @__PURE__ */ import_react12.default.createElement("div", { className: "vwb-modal-actions" }, footer)
    )
  );
}

// client-src/pages/BoardPage.jsx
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
  return /* @__PURE__ */ import_react13.default.createElement(
    "article",
    {
      className: "vwb-stage",
      "data-tone": LEGEND_TONE[stage.state] ?? "todo",
      "aria-label": `阶段 ${stage.order} ${stage.title}，${stage.stateLabel || ""}`
    },
    /* @__PURE__ */ import_react13.default.createElement("header", { className: "vwb-stage-head" }, /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-stage-order", "aria-hidden": "true" }, String(stage.order).padStart(2, "0")), /* @__PURE__ */ import_react13.default.createElement("h4", { className: "vwb-stage-title" }, stage.title), stage.gate ? /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-gate", title: "开哥确认点：需要开哥通过才能继续" }, "🛑 确认点") : null, /* @__PURE__ */ import_react13.default.createElement(StatusPill, { state: stage.state, label: stage.stateLabel })),
    /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-stage-meta" }, stage.version ? /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-stage-version", title: "当前版本" }, stage.version) : /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-stage-version", title: "还没有产出" }, "无版本"), stage.updatedAtLabel ? /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-stage-updated" }, stage.updatedAtLabel) : null),
    stage.note ? /* @__PURE__ */ import_react13.default.createElement("p", { className: "vwb-stage-note", title: stage.note }, stage.note) : null,
    !stage.ready && stage.blockedReason && stage.state !== "done" && stage.state !== "needs_review" ? /* @__PURE__ */ import_react13.default.createElement("p", { className: "vwb-blocked", title: stage.blockedReason }, stage.blockedReason) : null,
    canDecide ? /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-stage-actions" }, /* @__PURE__ */ import_react13.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--primary vwb-btn--sm",
        onClick: () => onApprove(stage),
        "aria-label": `通过阶段「${stage.title}」`
      },
      /* @__PURE__ */ import_react13.default.createElement(Icon, { name: "check", size: 12 }),
      "通过"
    ), /* @__PURE__ */ import_react13.default.createElement(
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
  const uid = (0, import_react13.useId)();
  const [detail, setDetail] = (0, import_react13.useState)(null);
  const [loading, setLoading] = (0, import_react13.useState)(true);
  const [refreshing, setRefreshing] = (0, import_react13.useState)(false);
  const [error, setError] = (0, import_react13.useState)("");
  const [decision, setDecision] = (0, import_react13.useState)(null);
  const [note, setNote] = (0, import_react13.useState)("");
  const [decisionBusy, setDecisionBusy] = (0, import_react13.useState)(false);
  const [decisionError, setDecisionError] = (0, import_react13.useState)("");
  const load = (0, import_react13.useCallback)(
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
  (0, import_react13.useEffect)(() => {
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
    return /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react13.default.createElement("div", null, /* @__PURE__ */ import_react13.default.createElement("h2", { className: "vwb-page-title" }, "阶段看板"), /* @__PURE__ */ import_react13.default.createElement("p", { className: "vwb-page-sub" }, "正在读取 ", slug, " 的阶段状态…")), /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react13.default.createElement("button", { type: "button", className: "vwb-btn", onClick: onBack }, /* @__PURE__ */ import_react13.default.createElement(Icon, { name: "left", size: 13 }), "项目列表"))), /* @__PURE__ */ import_react13.default.createElement(BoardSkeleton, null));
  }
  if (error || !project) {
    return /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react13.default.createElement("div", null, /* @__PURE__ */ import_react13.default.createElement("h2", { className: "vwb-page-title" }, "阶段看板"), /* @__PURE__ */ import_react13.default.createElement("p", { className: "vwb-page-sub" }, "项目：", slug || "未选择")), /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react13.default.createElement("button", { type: "button", className: "vwb-btn", onClick: onBack }, /* @__PURE__ */ import_react13.default.createElement(Icon, { name: "left", size: 13 }), "项目列表"))), /* @__PURE__ */ import_react13.default.createElement(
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
  return /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-board" }, /* @__PURE__ */ import_react13.default.createElement("section", { className: "vwb-board-head", "aria-label": "项目头" }, /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-board-title-row" }, /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-board-heading" }, /* @__PURE__ */ import_react13.default.createElement("h2", null, "阶段看板")), /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-board-actions" }, /* @__PURE__ */ import_react13.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: refreshing,
      "aria-label": "刷新看板数据"
    },
    /* @__PURE__ */ import_react13.default.createElement(Icon, { name: "refresh", size: 13, className: refreshing ? "vwb-spin" : "" }),
    refreshing ? "刷新中…" : "刷新"
  ))), /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-progress-row" }, /* @__PURE__ */ import_react13.default.createElement(StageStrip, { stages }), /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-progress-label" }, /* @__PURE__ */ import_react13.default.createElement("strong", null, done), "/", total, " 已定 · ", percent(done, total), "%")), /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-board-meta" }, /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-current" }, /* @__PURE__ */ import_react13.default.createElement("span", null, "当前："), current ? /* @__PURE__ */ import_react13.default.createElement(import_react13.default.Fragment, null, /* @__PURE__ */ import_react13.default.createElement("strong", null, String(current.order).padStart(2, "0"), " ", current.title), /* @__PURE__ */ import_react13.default.createElement(StatusPill, { state: current.state, label: current.stateLabel }), /* @__PURE__ */ import_react13.default.createElement("span", null, "· ", nextActionHint(current))) : /* @__PURE__ */ import_react13.default.createElement("strong", null, "全部 ", total, " 个阶段已定"))), /* @__PURE__ */ import_react13.default.createElement("div", { style: { display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 } }, /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-dir", title: project.dir }, /* @__PURE__ */ import_react13.default.createElement(Icon, { name: "folder", size: 12 }), /* @__PURE__ */ import_react13.default.createElement("code", null, project.dir)), /* @__PURE__ */ import_react13.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--icon",
      onClick: onCopyDir,
      "aria-label": "复制项目目录路径",
      title: "复制项目目录路径"
    },
    /* @__PURE__ */ import_react13.default.createElement(Icon, { name: "copy", size: 14 })
  ), /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-chip" }, project.spec?.width ?? 1080, "×", project.spec?.height ?? 1920, " ·", " ", project.spec?.fps ?? 30, " fps"), /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-chip" }, "更新 ", project.updatedAtLabel ?? "—")), /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-legend", "aria-label": "状态图例" }, LEGEND.map((item) => /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-legend-item", key: item.key }, /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-legend-dot", "data-tone": LEGEND_TONE[item.key], "aria-hidden": "true" }), item.label, " ", counts[item.key] ?? 0)))), /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-groups" }, groups.map((group) => /* @__PURE__ */ import_react13.default.createElement("section", { className: "vwb-group", key: group.group, "aria-label": `${group.group}阶段` }, /* @__PURE__ */ import_react13.default.createElement("header", { className: "vwb-group-head" }, /* @__PURE__ */ import_react13.default.createElement("h3", { className: "vwb-group-title" }, group.group), /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-group-count" }, group.stages.length, " 个阶段")), /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-group-grid" }, group.stages.map((stage) => /* @__PURE__ */ import_react13.default.createElement(
    StageCard,
    {
      key: stage.id,
      stage,
      onApprove: (target) => openDecision("approve", target),
      onReject: (target) => openDecision("reject", target)
    }
  )))))), /* @__PURE__ */ import_react13.default.createElement("section", { className: "vwb-history", "aria-label": "最近确认" }, /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-history-head" }, /* @__PURE__ */ import_react13.default.createElement("h3", { className: "vwb-history-title" }, "最近确认"), /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-history-count" }, history.length > 0 ? `最近 ${history.length} 条` : "暂无记录")), history.length === 0 ? /* @__PURE__ */ import_react13.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12, padding: "8px 0" } }, "还没有确认记录。通过 / 退回都会写进这里，谁在什么时候改了哪一版、为什么，都能回看。") : /* @__PURE__ */ import_react13.default.createElement("ol", { className: "vwb-hist-list" }, history.map((entry, index) => {
    const stage = stages.find((item) => item.id === entry.stage);
    return /* @__PURE__ */ import_react13.default.createElement("li", { className: "vwb-hist-item", key: `${entry.at ?? ""}-${index}` }, /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-hist-dot", "data-tone": actionTone(entry.action), "aria-hidden": "true" }), /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-hist-body" }, /* @__PURE__ */ import_react13.default.createElement("p", { className: "vwb-hist-line" }, /* @__PURE__ */ import_react13.default.createElement("strong", null, actionLabel(entry.action)), /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-muted" }, stage ? `${String(stage.order).padStart(2, "0")} ${stage.title}` : entry.stage || "项目", entry.version ? ` · ${entry.version}` : ""), entry.by ? /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-by" }, entry.by) : null), entry.note ? /* @__PURE__ */ import_react13.default.createElement("p", { className: "vwb-hist-note" }, entry.note) : null), /* @__PURE__ */ import_react13.default.createElement("time", { className: "vwb-hist-time" }, entry.atLabel ?? ""));
  })))), decision && decisionStage ? /* @__PURE__ */ import_react13.default.createElement(
    Modal,
    {
      title: decision.kind === "approve" ? `通过「${decisionStage.title}」${decisionStage.version ? ` ${decisionStage.version}` : ""}？` : `退回「${decisionStage.title}」${decisionStage.version ? ` ${decisionStage.version}` : ""}`,
      description: decision.kind === "approve" ? "通过后该阶段记为「已定」，下一阶段会解锁。备注可留空。" : "退回后该阶段回到「进行中」，意见会写进确认记录，下一轮要按它改。",
      onClose: closeDecision,
      busy: decisionBusy,
      footer: /* @__PURE__ */ import_react13.default.createElement(import_react13.default.Fragment, null, /* @__PURE__ */ import_react13.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn",
          onClick: closeDecision,
          disabled: decisionBusy
        },
        "取消"
      ), /* @__PURE__ */ import_react13.default.createElement(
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
    /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-field" }, /* @__PURE__ */ import_react13.default.createElement("label", { className: "vwb-field-label", htmlFor: `${uid}-note` }, /* @__PURE__ */ import_react13.default.createElement("span", null, decision.kind === "approve" ? "备注（可选）" : "退回原因（必填）", decision.kind === "reject" ? /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-req", "aria-hidden": "true" }, "*") : null), /* @__PURE__ */ import_react13.default.createElement("span", { className: "vwb-field-count", "data-over": note.length > 200 ? "true" : "false" }, note.length, " / 200 字")), /* @__PURE__ */ import_react13.default.createElement(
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
    ), decision.kind === "reject" && note.trim() === "" ? /* @__PURE__ */ import_react13.default.createElement("p", { className: "vwb-field-error" }, "退回必须写原因，否则下一轮不知道要改什么。") : null),
    decisionError ? /* @__PURE__ */ import_react13.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react13.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react13.default.createElement("span", null, decisionError)) : null
  ) : null);
}

// client-src/pages/StagePage.jsx
var import_react21 = __toESM(require("react"), 1);

// client-src/components/StageBar.jsx
var import_react14 = __toESM(require("react"), 1);
var STAGE_STATUS = {
  open: { label: "待定", tone: "todo" },
  active: { label: "进行中", tone: "run" },
  awaiting_confirm: { label: "待开哥确认", tone: "warn" },
  passed: { label: "已定", tone: "ok" },
  rejected: { label: "出错", tone: "bad" },
  expired: { label: "需重看", tone: "warn" }
};
var GATE_STATE = {
  done: { label: "已通过", tone: "ok" },
  needs_review: { label: "待开哥确认", tone: "warn" },
  running: { label: "进行中", tone: "run" },
  failed: { label: "阶段失败", tone: "bad" },
  todo: { label: "未到确认点", tone: "todo" },
  waiting: { label: "等逐镜通过", tone: "warn" }
};
function statusMeta(status) {
  return STAGE_STATUS[status] ?? STAGE_STATUS.open;
}
function gateMeta(state2) {
  return GATE_STATE[state2] ?? GATE_STATE.todo;
}
function previewProgressText(progress) {
  if (!progress) return "进度读取失败";
  const total = Number(progress.total) || 0;
  const passed = Number(progress.passed) || 0;
  if (total === 0) return "还没有分镜";
  return `${passed}/${total} 逐镜通过`;
}
function StageBar({ stages = [], current = "", onSelect, gates = [] }) {
  const gateByStage = { topic: "topic", script: "script", storyboard: "storyboard", preview: "preview", final: "film" };
  return /* @__PURE__ */ import_react14.default.createElement("nav", { className: "vwb-stagebar", "aria-label": "阶段" }, /* @__PURE__ */ import_react14.default.createElement("ol", { className: "vwb-stagebar-track" }, stages.map((stage, index) => {
    const active = stage.key === current;
    const meta = statusMeta(stage.status);
    const gate = gates.find((entry) => entry.key === gateByStage[stage.key]);
    const gateDone = gate?.state === "done";
    const gateWaiting = gate?.state === "needs_review";
    return /* @__PURE__ */ import_react14.default.createElement("li", { key: stage.key, className: "vwb-stagebar-item", "data-current": active ? "true" : "false" }, /* @__PURE__ */ import_react14.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-stagebar-step",
        "data-current": active ? "true" : "false",
        "data-status": stage.status ?? "open",
        "aria-current": active ? "step" : void 0,
        onClick: () => onSelect?.(stage.key),
        title: `${stage.label}：${meta.label}${stage.version ? ` · ${stage.version}` : ""}${gate ? ` · 关卡「${gate.label}」${gateMeta(gate.state).label}` : ""}`
      },
      /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-stagebar-no", "aria-hidden": "true" }, gateDone ? /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "check", size: 11 }) : index + 1),
      /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-stagebar-name" }, /* @__PURE__ */ import_react14.default.createElement("strong", null, stage.label), /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-stagebar-status", "data-tone": gateWaiting ? "warn" : meta.tone }, gateWaiting ? "等你点" : meta.label))
    ));
  })));
}
function GateAction({ gate, busy = false, progressError = "", onApprove, onPassPreview, showButton = true }) {
  if (!gate) return null;
  const meta = gateMeta(gate.state);
  const isPreview = gate.key === "preview";
  const done = gate.state === "done";
  const allPassed = Boolean(gate.progress?.allPassed);
  const canClick = isPreview ? allPassed && !done : gate.state === "needs_review";
  const reason = isPreview ? progressError ? `预览进度读取失败（${progressError}）` : allPassed ? "逐镜全过，点了才算过" : `${previewProgressText(gate.progress)}，全部通过后才可点` : meta.label;
  return /* @__PURE__ */ import_react14.default.createElement("div", { className: "vwb-sgate", "data-gate": gate.key, "data-tone": meta.tone, "data-passed": gate.passed ? "true" : "false" }, done ? /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-sgate-done" }, /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "check", size: 13 }), gate.label, " · 已通过", gate.version ? /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-mono" }, " ", gate.version) : null) : /* @__PURE__ */ import_react14.default.createElement(import_react14.default.Fragment, null, /* @__PURE__ */ import_react14.default.createElement("span", { className: "vwb-sgate-reason" }, reason), showButton ? /* @__PURE__ */ import_react14.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary vwb-sgate-btn",
      disabled: !canClick || busy,
      "aria-disabled": !canClick || busy,
      onClick: () => isPreview ? onPassPreview?.(gate) : onApprove?.(gate),
      "aria-label": `通过关卡「${gate.label}」`,
      title: `关卡「${gate.label}」：只有你点这个按钮才生效，AI 不能替你点`
    },
    /* @__PURE__ */ import_react14.default.createElement(Icon, { name: "shield", size: 13 }),
    busy ? "提交中…" : gate.label
  ) : null));
}

// client-src/components/ChatDock.jsx
var import_react16 = __toESM(require("react"), 1);

// client-src/components/PatchDiffCard.jsx
var import_react15 = __toESM(require("react"), 1);
function previewChip(block) {
  if (block?.result) return { label: "已应用", tone: "ok" };
  if (block?.applying) return { label: "应用中…", tone: "run" };
  const preview = block?.preview;
  if (!preview || preview.status === "idle") {
    return { label: "历史补丁 · 采用时再校验", tone: "todo" };
  }
  if (preview.status === "loading") return { label: "服务端校验中…", tone: "run" };
  if (preview.status === "error") return { label: "校验请求失败", tone: "bad" };
  if (preview.data?.ok) return { label: "服务端校验通过", tone: "ok" };
  return { label: "服务端校验未通过", tone: "bad" };
}
function affectedShotList(block) {
  return Array.isArray(block?.result?.affectedShots) ? block.result.affectedShots.map((id) => String(id)) : [];
}
function PatchDiffCard({ block, onAdopt, onDiscard, onRevise, busy = false }) {
  if (!block) return null;
  const patches = Array.isArray(block.patches) ? block.patches : [];
  const results = Array.isArray(block.preview?.data?.results) ? block.preview.data.results : [];
  const chip = previewChip(block);
  const applied = Boolean(block.result);
  const ignored = Boolean(block.ignored);
  const appliedCount = applied && Array.isArray(block.result.applied) && block.result.applied.length > 0 ? block.result.applied.filter((item) => item.ok).length : applied ? patches.length : 0;
  if (ignored && !applied) {
    return /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-patch vwb-patch--ignored", role: "note" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-ignored-text" }, /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "close", size: 11 }), "已忽略这组补丁（", patches.length, " 处），画布没有改动。"), /* @__PURE__ */ import_react15.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--xs", onClick: () => onDiscard?.(false) }, "恢复"));
  }
  return /* @__PURE__ */ import_react15.default.createElement("section", { className: "vwb-patch", "aria-label": `补丁对比，共 ${patches.length} 处` }, /* @__PURE__ */ import_react15.default.createElement("header", { className: "vwb-patch-head" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-title" }, /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "copy", size: 12 }), "补丁 · ", patches.length, " 处"), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-chip", "data-tone": chip.tone }, chip.label)), /* @__PURE__ */ import_react15.default.createElement("ol", { className: "vwb-patch-list" }, patches.map((patch, index) => {
    const result = results[index] ?? null;
    const problems = Array.isArray(result?.problems) ? result.problems : [];
    return /* @__PURE__ */ import_react15.default.createElement("li", { className: "vwb-patch-item", key: `${patch.id}-${index}` }, /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-patch-item-head" }, /* @__PURE__ */ import_react15.default.createElement("code", { className: "vwb-patch-id" }, "@", String(patch.id ?? "")), patch.why ? /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-why" }, patch.why) : null, /* @__PURE__ */ import_react15.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--xs vwb-patch-revise",
        onClick: () => onRevise?.(patch),
        disabled: busy || block.applying || applied,
        title: "把这一条回填到输入框，继续说怎么改"
      },
      "再改这条"
    )), /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-patch-diff" }, /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-patch-side", "data-kind": "before" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-side-label" }, "改前"), /* @__PURE__ */ import_react15.default.createElement("p", null, String(patch.before ?? "") || "（空）")), /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-patch-arrow", "aria-hidden": "true" }, "→"), /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-patch-side", "data-kind": "after" }, /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-side-label" }, "改后"), /* @__PURE__ */ import_react15.default.createElement("p", null, String(patch.after ?? "") || "（空）"))), problems.length > 0 ? /* @__PURE__ */ import_react15.default.createElement("ul", { className: "vwb-patch-problems", role: "alert" }, problems.map((problem, problemIndex) => /* @__PURE__ */ import_react15.default.createElement("li", { key: problemIndex }, /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "alert", size: 11 }), problem))) : null);
  })), block.preview?.status === "error" ? /* @__PURE__ */ import_react15.default.createElement("p", { className: "vwb-patch-error", role: "alert" }, /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "alert", size: 12 }), "校验请求失败：", block.preview.message || "服务端没给原因") : null, block.applyError ? /* @__PURE__ */ import_react15.default.createElement("p", { className: "vwb-patch-error", role: "alert" }, /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "alert", size: 12 }), "采用失败（服务端原文）：", block.applyError) : null, applied ? /* @__PURE__ */ import_react15.default.createElement("div", { className: "vwb-patch-applied", role: "status" }, /* @__PURE__ */ import_react15.default.createElement("p", { className: "vwb-patch-applied-line" }, /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "check", size: 13 }), "已应用并生成新版本", block.result.version ? /* @__PURE__ */ import_react15.default.createElement("strong", { className: "vwb-mono" }, block.result.version) : null, appliedCount > 0 ? `（${appliedCount} 处）` : "", block.result.restored ? /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-restored" }, " · 从对话历史恢复") : null), Array.isArray(block.result.downstream) && block.result.downstream.length > 0 ? /* @__PURE__ */ import_react15.default.createElement("p", { className: "vwb-patch-downstream" }, "受影响下游站（需重跑，上游改动只让下游退回）：", block.result.downstream.map((id) => /* @__PURE__ */ import_react15.default.createElement("code", { key: id }, id))) : /* @__PURE__ */ import_react15.default.createElement("p", { className: "vwb-patch-downstream", "data-empty": "true" }, "没有受影响的下游站。"), /* @__PURE__ */ import_react15.default.createElement(
    "p",
    {
      className: "vwb-patch-affected-shots",
      "data-empty": affectedShotList(block).length === 0 ? "true" : "false"
    },
    /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "film", size: 11 }),
    "需重看的镜：",
    affectedShotList(block).length > 0 ? affectedShotList(block).map((id) => /* @__PURE__ */ import_react15.default.createElement("code", { key: id }, id)) : /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-affected-none" }, "无受影响镜")
  ), /* @__PURE__ */ import_react15.default.createElement("footer", { className: "vwb-patch-actions" }, /* @__PURE__ */ import_react15.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary vwb-btn--sm",
      disabled: true,
      "aria-label": "这组补丁已采用",
      title: "这组补丁已经采用过了：版本指针已挪到新版本，旧版本不删"
    },
    /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "check", size: 12 }),
    "已采用"
  ), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-note" }, block.result.restored ? "从对话历史恢复的采用记录" : "采用 / 不要 / 再改 都是你点才生效"))) : /* @__PURE__ */ import_react15.default.createElement("footer", { className: "vwb-patch-actions" }, /* @__PURE__ */ import_react15.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary vwb-btn--sm",
      onClick: () => onAdopt?.(block),
      disabled: busy || block.applying || ignored,
      title: "采用后调 /chat/apply：服务端会再校验一次，成功才生成新版本"
    },
    /* @__PURE__ */ import_react15.default.createElement(Icon, { name: "check", size: 12 }),
    block.applying ? "应用中…" : "采用"
  ), /* @__PURE__ */ import_react15.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => onDiscard?.(true),
      disabled: busy || block.applying,
      title: "不采用：画布保持原样"
    },
    "不要"
  ), /* @__PURE__ */ import_react15.default.createElement("span", { className: "vwb-patch-note" }, "采用 / 不要 / 再改 都是你点才生效")));
}

// client-src/lib/chat-actions.js
var CHAT_ACTIONS = Object.freeze([
  // ①选题
  { id: "topic-card", label: "给我一张选题卡", hint: "按当前题目出一张选题卡（人点「定题」才过关卡）" },
  { id: "topic-audience", label: "聊聊受众", hint: "聊受众 / 钩子 / 论点，先不落盘" },
  // ②口播稿
  { id: "write-copy", label: "写口播", hint: "按选题/引用写或改一版口播（草稿）" },
  { id: "review-copy", label: "审文案", hint: "逐句挑问题，不重写整篇" },
  // ③分镜
  { id: "storyboard", label: "写分镜", hint: "把口播拆成分镜素材表" },
  { id: "asset-spec", label: "素材单", hint: "把需新做的素材写成派单" },
  // ④分镜预览
  { id: "keyframe", label: "看关键帧", hint: "逐镜看关键帧 / 样帧；要改就 @ 那一镜，别整篇重跑" },
  // ⑤出片
  { id: "produce-status", label: "看出片进度", hint: "合成跑到哪一步、哪一步失败、失败原因" },
  { id: "produce-qc", label: "看 QC 摘要", hint: "成片质检摘要与失败项（不改上游，只定位）" }
]);
var ACTION_BY_ID = Object.freeze(
  CHAT_ACTIONS.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {})
);
var STAGE_ACTIONS = Object.freeze({
  topic: Object.freeze(["topic-card", "topic-audience"]),
  script: Object.freeze(["write-copy", "review-copy"]),
  storyboard: Object.freeze(["storyboard", "asset-spec"]),
  preview: Object.freeze(["keyframe"]),
  produce: Object.freeze(["produce-status", "produce-qc"])
});
function actionsForStage(stageKey) {
  const ids = STAGE_ACTIONS[stageKey] ?? STAGE_ACTIONS.script;
  return ids.map((id) => ACTION_BY_ID[id]).filter(Boolean);
}
function defaultActionForStage(stageKey) {
  return actionsForStage(stageKey)[0]?.id ?? "write-copy";
}

// client-src/lib/topic-edit.js
var TOPIC_FIELDS = ["title", "audience", "hook", "claim", "structure", "app", "assets"];
var TOPIC_FIELD_LABEL = {
  title: "标题",
  audience: "受众",
  hook: "钩子",
  claim: "论点",
  structure: "结构",
  app: "片尾App",
  assets: "素材"
};
var ALIASES = {
  title: ["title", "标题", "题目"],
  audience: ["audience", "受众", "观众", "人群"],
  hook: ["hook", "钩子", "开头", "开头句"],
  claim: ["claim", "论点", "观点"],
  structure: ["structure", "结构"],
  app: ["app", "片尾app", "片尾", "片尾 app"],
  assets: ["assets", "素材", "动作库素材", "动作"]
};
var LOOKUP = /* @__PURE__ */ new Map();
for (const [field, names] of Object.entries(ALIASES)) {
  for (const name of names) LOOKUP.set(name.toLowerCase().replace(/\s+/g, ""), field);
}
function parseFieldMentions(text) {
  const out = [];
  const re = /[@＠]\s*([A-Za-z]+|[\u4e00-\u9fa5A-Za-z]{1,6})/g;
  let match = re.exec(String(text ?? ""));
  while (match) {
    const raw = match[1].toLowerCase();
    let field = null;
    for (let len = raw.length; len >= 1 && !field; len -= 1) field = LOOKUP.get(raw.slice(0, len)) ?? null;
    if (field && !out.includes(field)) out.push(field);
    match = re.exec(String(text ?? ""));
  }
  return out;
}
function latestTopicCard(messages) {
  const list = Array.isArray(messages) ? messages : [];
  for (let i = list.length - 1; i >= 0; i -= 1) {
    const blocks = list[i]?.blocks ?? [];
    for (let j = blocks.length - 1; j >= 0; j -= 1) {
      const block = blocks[j];
      if (block?.type === "card" && block.value && typeof block.value === "object" && !block.error) return block.value;
    }
  }
  return null;
}
function mergeTopicCard(previous, next, fields) {
  if (!previous || typeof previous !== "object") return next;
  if (!next || typeof next !== "object") return previous;
  const allow = new Set((fields ?? []).filter((f) => TOPIC_FIELDS.includes(f)));
  if (allow.size === 0) return next;
  const merged = { ...previous };
  for (const field of allow) if (next[field] !== void 0) merged[field] = next[field];
  merged.questions = Array.isArray(next.questions) ? next.questions : previous.questions ?? [];
  if (!merged.type) merged.type = "topic";
  return merged;
}
function changedTopicFields(previous, next) {
  if (!previous || !next) return [];
  return TOPIC_FIELDS.filter((f) => JSON.stringify(previous[f] ?? null) !== JSON.stringify(next[f] ?? null));
}

// client-src/components/ChatDock.jsx
var STAGE_SHORT = {
  topic: "选题",
  script: "口播稿",
  storyboard: "分镜",
  preview: "分镜预览",
  produce: "出片"
};
var STAGE_SKILL = {
  topic: "skills/topic.md · 只聊选题，最后出选题卡",
  script: "skills/script.md · 只改被 @ 到的句子",
  storyboard: "skills/storyboard.md · 只改被 @ 到的镜",
  preview: "skills/preview.md · 只改被 @ 到的镜，改完回待审",
  produce: "skills/produce.md · 出片问题定位，不改上游"
};
var SUGGESTIONS = {
  topic: ["给我一张选题卡", "先聊聊这个选题的受众和钩子"],
  script: ["把选中的句子改口语一点", "审一下现在的口播稿"],
  storyboard: ["把选中的镜画面描述改紧凑", "把定稿口播拆成分镜"],
  preview: ["这几镜的检查结果怎么样", "把选中的镜画面改清楚"],
  produce: ["这次出片失败的原因是什么", "帮我看下 QC 摘要"]
};
var BAD_PATCH_CHIP = "演示：给一条 before 对不上的坏补丁";
var FENCE_RE = /```(vwb-card|vwb-patch)\s*\r?\n([\s\S]*?)```/g;
function messageOf(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function parseJson(raw) {
  try {
    return { value: JSON.parse(String(raw ?? "")), error: "" };
  } catch (cause) {
    return { value: null, error: `JSON 解析失败：${messageOf(cause)}` };
  }
}
function makeCardBlock(raw) {
  const { value, error } = parseJson(raw);
  return { type: "card", raw, value, error };
}
function makePatchBlock(raw, selected = [], previewStatus = "idle") {
  const { value, error } = parseJson(raw);
  const patches = Array.isArray(value) ? value : value?.patches;
  return {
    type: "patch",
    raw,
    value,
    error,
    patches: Array.isArray(patches) ? patches : [],
    preview: { status: previewStatus },
    applying: false,
    ignored: false,
    result: null,
    applyError: "",
    selected: Array.isArray(selected) ? selected.map(String) : []
  };
}
function parseBlocks(raw) {
  const text = String(raw ?? "");
  const blocks = [];
  let cursor = 0;
  let match = FENCE_RE.exec(text);
  while (match) {
    const before = text.slice(cursor, match.index).trim();
    if (before) blocks.push({ type: "text", text: before });
    const kind = match[1];
    const body = match[2].trim();
    if (kind === "vwb-card") {
      blocks.push(makeCardBlock(body));
    } else {
      blocks.push(makePatchBlock(body, [], "loading"));
    }
    cursor = match.index + match[0].length;
    match = FENCE_RE.exec(text);
  }
  const tail = text.slice(cursor).trim();
  if (tail) blocks.push({ type: "text", text: tail });
  if (blocks.length === 0) blocks.push({ type: "text", text });
  return blocks;
}
function serializeBlock(block) {
  if (!block) return null;
  if (block.type === "text") return { type: "text", text: block.text };
  if (block.type === "card") return { type: "card", raw: block.raw, changed: block.changed ?? [] };
  return { type: "patch", raw: block.raw, selected: block.selected ?? [] };
}
function serializeBlocks(blocks) {
  return (Array.isArray(blocks) ? blocks : []).map(serializeBlock).filter(Boolean);
}
function restoreBlocks(entry) {
  const stored = Array.isArray(entry?.meta?.blocks) ? entry.meta.blocks : [];
  if (stored.length > 0) {
    const blocks = stored.map((block) => {
      if (block?.type === "text") return { type: "text", text: String(block.text ?? "") };
      if (block?.type === "card") return { ...makeCardBlock(block.raw), changed: Array.isArray(block.changed) ? block.changed : [] };
      if (block?.type === "patch") return makePatchBlock(block.raw, block.selected, "idle");
      return null;
    }).filter(Boolean);
    if (blocks.length > 0) return blocks;
  }
  return parseBlocks(entry?.text ?? "");
}
function sameIds(left, right) {
  if (left.length !== right.length) return false;
  const a = [...left].sort();
  const b = [...right].sort();
  return a.every((id, index) => id === b[index]);
}
function restoreHistory(entries) {
  const list = [];
  for (const entry of Array.isArray(entries) ? entries : []) {
    if (!entry || typeof entry !== "object") continue;
    const id = String(entry.id ?? "") || `history-${list.length + 1}`;
    if (entry.kind === "patch-adopted") {
      const ids = Array.isArray(entry.meta?.ids) ? entry.meta.ids.map(String) : [];
      for (let index = list.length - 1; index >= 0; index -= 1) {
        const message = list[index];
        if (message.role !== "ai") continue;
        const block = (message.blocks ?? []).find(
          (item) => item.type === "patch" && !item.result && item.patches.length > 0 && sameIds(
            item.patches.map((patch) => String(patch?.id ?? "")),
            ids
          )
        );
        if (!block) continue;
        block.result = {
          version: String(entry.meta?.version ?? ""),
          downstream: Array.isArray(entry.meta?.downstream) ? entry.meta.downstream : [],
          affectedShots: Array.isArray(entry.meta?.affectedShots) ? entry.meta.affectedShots.map(String) : [],
          applied: [],
          restored: true
        };
        block.preview = { status: "done", data: { ok: true, results: [] } };
        break;
      }
      continue;
    }
    if (entry.role === "user") {
      list.push({
        id,
        role: "user",
        text: String(entry.text ?? ""),
        tags: Array.isArray(entry.meta?.tags) ? entry.meta.tags.map(String) : [],
        action: String(entry.meta?.action ?? ""),
        state: "done",
        restored: true
      });
      continue;
    }
    if (entry.role === "assistant") {
      const rawText = String(entry.text ?? "");
      const restoredBlocks = restoreBlocks(entry);
      if (rawText.trim() === "" && restoredBlocks.length === 0) {
        list.push({
          id,
          role: "ai",
          stage: String(entry.meta?.stage ?? ""),
          action: String(entry.meta?.action ?? ""),
          state: "error",
          error: "模型返回为空（历史记录）；请重试",
          restored: true
        });
        continue;
      }
      list.push({
        id,
        role: "ai",
        stage: String(entry.meta?.stage ?? ""),
        action: String(entry.meta?.action ?? ""),
        state: "done",
        blocks: restoredBlocks,
        raw: rawText,
        restored: true
      });
    }
  }
  return list;
}
function buildPrompt(stage, stageLabel, selected, text) {
  return [
    `阶段：${stageLabel}（${stage}）`,
    selected.length > 0 ? `引用（只改这些，不要动别的）：${selected.map((id) => `@${id}`).join("、")}` : "引用：（没有选中对象；可以整体给建议，但修改仍要用补丁返回）",
    `开哥要求：${text}`
  ].join("\n");
}
function Inline({ text }) {
  const parts = String(text ?? "").split(/(\*\*[^*]+\*\*)/g);
  return /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, null, parts.map(
    (part, index) => part.startsWith("**") && part.endsWith("**") && part.length > 4 ? /* @__PURE__ */ import_react16.default.createElement("strong", { key: index }, part.slice(2, -2)) : /* @__PURE__ */ import_react16.default.createElement(import_react16.default.Fragment, { key: index }, part)
  ));
}
function fieldText(value) {
  if (value == null) return "";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) return value.map(fieldText).filter(Boolean).join("、");
  if (typeof value === "object") {
    const name = value.name ?? value.title ?? value.label ?? value.id ?? "";
    const extra = [value.store, value.platform, value.note].map(fieldText).filter(Boolean);
    if (name) return extra.length ? `${fieldText(name)}（${extra.join(" · ")}）` : fieldText(name);
    return Object.values(value).map(fieldText).filter(Boolean).join(" · ");
  }
  return String(value);
}
function TopicCard({ block, busy, onApprove, onMention }) {
  const changed = new Set(Array.isArray(block.changed) ? block.changed : []);
  const card = block.value && typeof block.value === "object" ? block.value : {};
  const fields = [
    ["title", "标题"],
    ["audience", "受众"],
    ["hook", "钩子"],
    ["claim", "论点"],
    ["structure", "结构"],
    ["app", "片尾 App"]
  ];
  const assets = Array.isArray(card.assets) ? card.assets : [];
  const questions = Array.isArray(card.questions) ? card.questions : [];
  return /* @__PURE__ */ import_react16.default.createElement("section", { className: "vwb-topic-card", "aria-label": "选题卡" }, /* @__PURE__ */ import_react16.default.createElement("header", { className: "vwb-topic-card-head" }, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-topic-card-title" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "spark", size: 12 }), "选题卡"), /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-topic-card-kind" }, "vwb-card")), block.error ? /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-topic-card-error", role: "alert" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "alert", size: 12 }), block.error) : /* @__PURE__ */ import_react16.default.createElement("dl", { className: "vwb-topic-card-fields" }, fields.map(([key, label]) => /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-topic-card-field", key, "data-changed": changed.has(key) ? "true" : void 0 }, /* @__PURE__ */ import_react16.default.createElement("dt", null, /* @__PURE__ */ import_react16.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-topic-card-at",
      onClick: () => onMention?.(key),
      title: `只改「${label}」：点一下在输入框里 @${label}，其余字段原样保留`
    },
    label
  ), changed.has(key) ? /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-topic-card-changed" }, "已改") : null), /* @__PURE__ */ import_react16.default.createElement("dd", null, fieldText(card[key]) || /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-muted" }, "（空）"))))), assets.length > 0 ? /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-topic-card-assets" }, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-topic-card-sub" }, "动作库素材"), assets.map((asset, index) => /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-chip", key: `${asset?.id ?? index}` }, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-mono" }, asset?.id ?? "?"), /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-muted" }, asset?.status ?? "")))) : null, questions.length > 0 ? /* @__PURE__ */ import_react16.default.createElement("ul", { className: "vwb-topic-card-questions" }, questions.map((question, index) => /* @__PURE__ */ import_react16.default.createElement("li", { key: index }, String(question)))) : null, block.approvedVersion ? /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-topic-card-ok" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "check", size: 13 }), "已定题", block.approvedVersion ? ` · ${block.approvedVersion}` : "", "，可以进入「口播稿」。") : /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-topic-card-actions" }, /* @__PURE__ */ import_react16.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary vwb-btn--sm",
      onClick: () => onApprove?.(block),
      disabled: busy || block.approving,
      title: "点这个按钮才会调 POST /projects/<slug>/approve（stage=brief）"
    },
    /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "check", size: 12 }),
    block.approving ? "提交中…" : "定题"
  ), /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-topic-card-note" }, "只有你点「定题」才过关卡；AI 不能替你点。")), block.approveError ? /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-topic-card-error", role: "alert" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "alert", size: 12 }), "定题失败：", block.approveError) : null);
}
function AiBlocks({ message, stage, busy, handlers }) {
  return /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-blocks" }, (message.blocks ?? []).map((block, index) => {
    if (block.type === "text") {
      return /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-dock-text", key: `t-${index}` }, /* @__PURE__ */ import_react16.default.createElement(Inline, { text: block.text }));
    }
    if (block.type === "card") {
      return /* @__PURE__ */ import_react16.default.createElement(
        TopicCard,
        {
          key: `c-${index}`,
          block,
          busy,
          onApprove: () => handlers.approveCard(stage, message.id, index, block),
          onMention: handlers.mentionField
        }
      );
    }
    if (block.type === "patch") {
      return /* @__PURE__ */ import_react16.default.createElement(
        PatchDiffCard,
        {
          key: `p-${index}`,
          block,
          busy,
          onAdopt: (target) => handlers.adopt(stage, message.id, index, target),
          onDiscard: (flag) => handlers.discard(stage, message.id, index, flag),
          onRevise: (patch) => handlers.revise(patch)
        }
      );
    }
    return null;
  }));
}
function ChatDock({
  slug,
  stage = "script",
  stageLabel = "",
  selected = [],
  onRemoveSelected,
  onClearSelected,
  pushToast,
  onApplied,
  onGateChanged,
  onAdvanceStage,
  focusToken = 0
}) {
  const [introOpen, setIntroOpen] = (0, import_react16.useState)(false);
  const [shortViewport, setShortViewport] = (0, import_react16.useState)(() => typeof window !== "undefined" && window.innerHeight < 900);
  (0, import_react16.useEffect)(() => {
    const onResize = () => setShortViewport(typeof window !== "undefined" && window.innerHeight < 900);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);
  const introCollapsed = !introOpen;
  const [messagesByStage, setMessagesByStage] = (0, import_react16.useState)({});
  const [historyState, setHistoryState] = (0, import_react16.useState)({});
  const [input, setInput] = (0, import_react16.useState)("");
  const [action, setAction] = (0, import_react16.useState)(() => defaultActionForStage(stage));
  const [busy, setBusy] = (0, import_react16.useState)(false);
  const textareaRef = (0, import_react16.useRef)(null);
  const logEndRef = (0, import_react16.useRef)(null);
  const seq = (0, import_react16.useRef)(0);
  const loadSeq = (0, import_react16.useRef)({});
  const messages = messagesByStage[stage] ?? [];
  const mock = isMockMode();
  const stageShort = stageLabel || STAGE_SHORT[stage] || stage;
  const stageHistory = historyState[stage] ?? null;
  const historyLoading = stageHistory?.status === "loading";
  const historyError = stageHistory?.status === "error" ? stageHistory.message : "";
  (0, import_react16.useEffect)(() => {
    setAction(defaultActionForStage(stage));
  }, [stage]);
  (0, import_react16.useEffect)(() => {
    if (focusToken > 0) textareaRef.current?.focus();
  }, [focusToken]);
  (0, import_react16.useEffect)(() => {
    const node = logEndRef.current;
    if (node && typeof node.scrollIntoView === "function") {
      node.scrollIntoView({ block: "nearest" });
    }
  }, [messages, busy]);
  const loadHistory = (0, import_react16.useCallback)(
    async (stageKey) => {
      if (!slug || !stageKey) return;
      const token = (loadSeq.current[stageKey] ?? 0) + 1;
      loadSeq.current[stageKey] = token;
      setHistoryState((previous) => ({ ...previous, [stageKey]: { status: "loading", message: "" } }));
      try {
        const data = await getChatHistory(slug, stageKey);
        if (loadSeq.current[stageKey] !== token) return;
        const restored = restoreHistory(data?.messages);
        setMessagesByStage((previous) => ({ ...previous, [stageKey]: restored }));
        setHistoryState((previous) => ({ ...previous, [stageKey]: { status: "done", message: "" } }));
      } catch (cause) {
        if (loadSeq.current[stageKey] !== token) return;
        setHistoryState((previous) => ({
          ...previous,
          [stageKey]: { status: "error", message: messageOf(cause) }
        }));
      }
    },
    [slug]
  );
  (0, import_react16.useEffect)(() => {
    loadHistory(stage);
  }, [loadHistory, stage]);
  const retryHistory = (0, import_react16.useCallback)(() => {
    loadHistory(stage);
  }, [loadHistory, stage]);
  const nextId = () => {
    seq.current += 1;
    return `m-${seq.current}`;
  };
  const patchMessage = (0, import_react16.useCallback)((stageKey, id, patch) => {
    setMessagesByStage((previous) => {
      const list = previous[stageKey] ?? [];
      return {
        ...previous,
        [stageKey]: list.map(
          (message) => message.id === id ? typeof patch === "function" ? patch(message) : { ...message, ...patch } : message
        )
      };
    });
  }, []);
  const patchBlock = (0, import_react16.useCallback)((stageKey, messageId, index, updater) => {
    patchMessage(stageKey, messageId, (message) => ({
      ...message,
      blocks: (message.blocks ?? []).map(
        (block, blockIndex) => blockIndex === index ? updater(block) : block
      )
    }));
  }, [patchMessage]);
  const previewPatch = (0, import_react16.useCallback)(
    async (stageKey, messageId, index, block, snapshot) => {
      try {
        const data = await previewChatPatches(slug, {
          stage: stageKey,
          patches: block.patches,
          selected: snapshot
        });
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          preview: { status: "done", data }
        }));
      } catch (cause) {
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          preview: { status: "error", message: messageOf(cause) }
        }));
      }
    },
    [patchBlock, slug]
  );
  const persistMessage = (0, import_react16.useCallback)(
    (stageKey, payload) => {
      return appendChatMessage(slug, { stage: stageKey, ...payload }).catch((cause) => {
        pushToast?.(`对话记录没保存上：${messageOf(cause)}`, "warn");
      });
    },
    [pushToast, slug]
  );
  const send = (0, import_react16.useCallback)(async () => {
    const text = input.trim();
    if (text === "" || busy || historyLoading || !slug) return;
    const stageKey = stage;
    const snapshot = selected.slice();
    const actionId = action;
    const prompt = buildPrompt(stageKey, stageShort, snapshot, text);
    const currentCard = stageKey === "topic" ? latestTopicCard(messagesByStage[stageKey] ?? []) : null;
    const focusFields = stageKey === "topic" ? [.../* @__PURE__ */ new Set([...snapshot.filter((id) => TOPIC_FIELD_LABEL[id]), ...parseFieldMentions(text)])] : [];
    setInput("");
    setBusy(true);
    const userMessage = {
      id: nextId(),
      role: "user",
      text,
      tags: snapshot,
      action: actionId,
      state: "done"
    };
    const aiId = nextId();
    setMessagesByStage((previous) => ({
      ...previous,
      [stageKey]: [
        ...previous[stageKey] ?? [],
        userMessage,
        {
          id: aiId,
          role: "ai",
          stage: stageKey,
          action: actionId,
          state: "streaming",
          blocks: [],
          raw: ""
        }
      ]
    }));
    await persistMessage(stageKey, {
      role: "user",
      text,
      kind: "text",
      meta: { tags: snapshot, action: actionId }
    });
    try {
      const result = await runChatModel(slug, {
        stage: stageKey,
        action: actionId,
        prompt,
        selected: snapshot,
        text,
        comment: prompt,
        currentCard: currentCard ?? void 0,
        focusFields: focusFields.length ? focusFields : void 0
      });
      const raw = String(result?.text ?? "");
      const blocks = parseBlocks(raw).map((block) => {
        if (block.type === "patch") return { ...block, selected: snapshot };
        if (block.type === "card" && currentCard && block.value && !block.error) {
          const merged = focusFields.length ? mergeTopicCard(currentCard, block.value, focusFields) : block.value;
          const card = makeCardBlock(JSON.stringify(merged));
          return { ...card, changed: changedTopicFields(currentCard, merged) };
        }
        return block;
      });
      patchMessage(stageKey, aiId, {
        state: "done",
        raw,
        blocks,
        usage: result?.usage ?? null,
        model: result?.model ?? ""
      });
      persistMessage(stageKey, {
        role: "assistant",
        text: raw,
        kind: "text",
        meta: {
          action: actionId,
          stage: stageKey,
          model: result?.model ?? "",
          selected: snapshot,
          blocks: serializeBlocks(blocks)
        }
      });
      blocks.forEach((block, index) => {
        if (block.type === "patch") previewPatch(stageKey, aiId, index, block, snapshot);
      });
    } catch (cause) {
      const reason = messageOf(cause);
      patchMessage(stageKey, aiId, { state: "error", error: reason });
      pushToast?.(`AI 调用失败：${reason}`, "bad");
    } finally {
      setBusy(false);
    }
  }, [
    messagesByStage,
    action,
    busy,
    historyLoading,
    input,
    patchMessage,
    persistMessage,
    previewPatch,
    pushToast,
    selected,
    slug,
    stage,
    stageShort
  ]);
  const adopt = (0, import_react16.useCallback)(
    async (stageKey, messageId, index, block) => {
      if (!block || block.applying || block.result) return;
      patchBlock(stageKey, messageId, index, (current) => ({
        ...current,
        applying: true,
        applyError: ""
      }));
      try {
        const data = await applyChatPatches(slug, {
          stage: stageKey,
          patches: block.patches,
          selected: block.selected ?? []
        });
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          applying: false,
          result: data
        }));
        const affectedShots = Array.isArray(data?.affectedShots) ? data.affectedShots : [];
        pushToast?.(
          `补丁已应用${data?.version ? `：新版本 ${data.version}` : ""}${Array.isArray(data?.downstream) && data.downstream.length > 0 ? `；受影响下游 ${data.downstream.length} 站` : ""}${affectedShots.length > 0 ? `；需重看 ${affectedShots.length} 镜` : ""}`,
          "ok"
        );
        onApplied?.(data);
      } catch (cause) {
        const reason = messageOf(cause);
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          applying: false,
          applyError: reason
        }));
        pushToast?.(`采用失败：${reason}`, "bad");
      }
    },
    [onApplied, patchBlock, pushToast, slug]
  );
  const discard = (0, import_react16.useCallback)(
    (stageKey, messageId, index, flag) => {
      patchBlock(stageKey, messageId, index, (current) => ({ ...current, ignored: Boolean(flag) }));
    },
    [patchBlock]
  );
  const revise = (0, import_react16.useCallback)((patch) => {
    const id = String(patch?.id ?? "");
    setInput(`按 @${id} 再改：${String(patch?.after ?? patch?.before ?? "")} 要求：`);
    textareaRef.current?.focus();
  }, []);
  const approveCard = (0, import_react16.useCallback)(
    async (stageKey, messageId, index, block) => {
      if (block.approving || block.approvedVersion) return;
      patchBlock(stageKey, messageId, index, (current) => ({
        ...current,
        approving: true,
        approveError: ""
      }));
      try {
        const card = block?.value && typeof block.value === "object" ? block.value : null;
        if (card) {
          const fields = {};
          for (const key of ["title", "audience", "hook", "claim", "thesis", "structure", "app", "style"]) {
            const raw = card[key];
            if (typeof raw === "string" && raw.trim() !== "") fields[key] = raw.trim();
            else if (Array.isArray(raw) && raw.length > 0) fields[key] = raw.map(String).join(" → ");
          }
          if (Object.keys(fields).length > 0) await saveBrief(slug, fields);
        }
        const data = await approveStage(slug, "brief", "选题卡上定题（仅人点）");
        const version = (data?.project?.stages ?? []).find((item) => item.id === "brief")?.version ?? "";
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          approving: false,
          approvedVersion: version
        }));
        pushToast?.(
          `已定题${version ? `（${version}）` : ""}：进入口播稿阶段。这步只认人点，AI 不能代点。`,
          "ok"
        );
        onGateChanged?.(data?.project, data?.history);
        onAdvanceStage?.("script");
      } catch (cause) {
        const reason = messageOf(cause);
        patchBlock(stageKey, messageId, index, (current) => ({
          ...current,
          approving: false,
          approveError: reason
        }));
        pushToast?.(`定题失败：${reason}`, "bad");
      }
    },
    [onAdvanceStage, onGateChanged, patchBlock, pushToast, slug]
  );
  const mentionField = (0, import_react16.useCallback)((field) => {
    const tag = `@${TOPIC_FIELD_LABEL[field] ?? field} `;
    setInput((previous) => previous.includes(tag.trim()) ? previous : tag + previous);
    textareaRef.current?.focus();
  }, []);
  const handlers = { adopt, discard, revise, approveCard, mentionField };
  const suggestions = SUGGESTIONS[stage] ?? [];
  const canPatch = stage === "script" || stage === "storyboard" || stage === "preview";
  const stageActions = actionsForStage(stage);
  const actionMeta = stageActions.find((item) => item.id === action) ?? stageActions[0] ?? { id: "", label: "", hint: "" };
  return /* @__PURE__ */ import_react16.default.createElement("section", { className: "vwb-dock", "aria-label": "对话坞" }, /* @__PURE__ */ import_react16.default.createElement("header", { className: "vwb-dock-head" }, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-head-title" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "spark", size: 13 }), "AI 助手"), /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-head-stage" }, stageShort), /* @__PURE__ */ import_react16.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-dock-head-help",
      "aria-expanded": introOpen,
      onClick: () => setIntroOpen((open) => !open),
      title: "这一阶段 AI 能做什么"
    },
    introOpen ? "收起说明" : "说明"
  )), /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-log", role: "log", "aria-live": "polite" }, historyError ? /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-history-error", role: "alert", "data-stage": stage }, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-history-error-text" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "alert", size: 12 }), "对话历史没读出来：", historyError || "接口没给原因"), /* @__PURE__ */ import_react16.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--xs",
      onClick: retryHistory,
      title: `重新 GET /chat/history?stage=${stage}`
    },
    /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "refresh", size: 11 }),
    "重试"
  )) : null, historyLoading && messages.length === 0 ? /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-dock-history", "aria-live": "polite" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "clock", size: 12 }), "正在读取「", stageShort, "」的对话记录（GET /chat/history?stage=", stage, "）…") : messages.length === 0 ? introCollapsed ? /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-dock-empty" }, "说要求就行。想只改某几项，先在左边点选卡片，它们会挂进输入框。", /* @__PURE__ */ import_react16.default.createElement("br", null), /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-empty-rule" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "shield", size: 11 }), "关卡只认你点，AI 不能替你过")) : /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-intro" }, /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-dock-intro-title" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "spark", size: 13 }), stageShort, " · 对话坞"), /* @__PURE__ */ import_react16.default.createElement("p", null, STAGE_SKILL[stage] ?? "按当前阶段和 AI 对话", "。说要求就行；选中哪里 @ 哪里， AI 只改引用到的对象（以补丁形式返回，先服务端校验再给你采用）。"), /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-dock-intro-rule" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "shield", size: 12 }), "关卡按钮只有人点才生效，AI 不能替你过关卡。")) : messages.map((message) => {
    if (message.role === "user") {
      return /* @__PURE__ */ import_react16.default.createElement("article", { className: "vwb-dock-msg", "data-role": "user", key: message.id }, /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-bubble", "data-role": "user" }, message.tags?.length > 0 ? /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-msg-tags" }, message.tags.map((id) => /* @__PURE__ */ import_react16.default.createElement("code", { key: id }, "@", id))) : null, /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-dock-text" }, message.text)));
    }
    const streaming = message.state === "streaming";
    return /* @__PURE__ */ import_react16.default.createElement("article", { className: "vwb-dock-msg", "data-role": "ai", key: message.id }, /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-bubble", "data-role": "ai" }, /* @__PURE__ */ import_react16.default.createElement("header", { className: "vwb-dock-msg-head" }, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-avatar", "aria-hidden": "true" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "spark", size: 11 })), /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-msg-name" }, "AI · ", ACTION_BY_ID[message.action]?.label ?? "回复", message.restored ? /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-restored" }, " · 已恢复") : null), streaming ? /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-live" }, "正在写…") : null, message.state === "error" ? /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-live" }, "失败") : null), streaming ? /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-dock-text vwb-muted" }, "AI 正在按阶段技能处理…") : message.state === "error" ? /* @__PURE__ */ import_react16.default.createElement("p", { className: "vwb-dock-error" }, /* @__PURE__ */ import_react16.default.createElement(Icon, { name: "alert", size: 12 }), message.error || "AI 调用失败（接口没给原因）") : /* @__PURE__ */ import_react16.default.createElement(AiBlocks, { message, stage, busy, handlers })));
  }), /* @__PURE__ */ import_react16.default.createElement("div", { ref: logEndRef })), /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-suggestions" }, /* @__PURE__ */ import_react16.default.createElement("span", null, "试一句："), suggestions.map((suggestion) => /* @__PURE__ */ import_react16.default.createElement(
    "button",
    {
      type: "button",
      key: suggestion,
      disabled: busy || historyLoading,
      onClick: () => {
        setInput(suggestion);
        textareaRef.current?.focus();
      },
      title: "点一下填进输入框，可再改"
    },
    suggestion
  )), mock && canPatch ? /* @__PURE__ */ import_react16.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-dock-suggestion-bad",
      disabled: busy || historyLoading,
      onClick: () => {
        setInput(BAD_PATCH_CHIP);
        textareaRef.current?.focus();
      },
      title: "演示用：AI 会回一条 before 对不上的补丁，用来看服务端 problems 红字与采用失败"
    },
    BAD_PATCH_CHIP
  ) : null), /* @__PURE__ */ import_react16.default.createElement(
    "form",
    {
      className: "vwb-dock-composer",
      onSubmit: (event) => {
        event.preventDefault();
        send();
      }
    },
    /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-box", "data-has-refs": selected.length > 0 ? "true" : "false" }, selected.length > 0 ? /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-refs", "aria-label": "引用标签" }, selected.map((id) => /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-tag", key: id }, /* @__PURE__ */ import_react16.default.createElement("span", { className: "vwb-dock-tag-id" }, "@", id), /* @__PURE__ */ import_react16.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-dock-tag-x",
        onClick: () => onRemoveSelected?.(id),
        "aria-label": `移除引用 @${id}`,
        title: "从引用里移除"
      },
      "×"
    ))), /* @__PURE__ */ import_react16.default.createElement("button", { type: "button", className: "vwb-dock-refs-clear", onClick: () => onClearSelected?.() }, "清空")) : null, /* @__PURE__ */ import_react16.default.createElement(
      "textarea",
      {
        ref: textareaRef,
        className: "vwb-dock-ta",
        rows: 2,
        value: input,
        onChange: (event) => setInput(event.target.value),
        onKeyDown: (event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent?.isComposing) {
            event.preventDefault();
            send();
          }
        },
        placeholder: selected.length > 0 ? `说说 @ 的这几项要怎么改；Enter 发送，Shift+Enter 换行` : `在「${stageShort}」说要求；在画布点卡片可 @ 引用（Ctrl/⌘ 多选）；Enter 发送`,
        "aria-label": "对话坞输入",
        disabled: busy || historyLoading
      }
    ), /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-foot" }, /* @__PURE__ */ import_react16.default.createElement("div", { className: "vwb-dock-actions", role: "group", "aria-label": "选择要调的动作", "data-stage": stage }, stageActions.map((item) => /* @__PURE__ */ import_react16.default.createElement(
      "button",
      {
        type: "button",
        key: item.id,
        className: "vwb-dock-action",
        "aria-pressed": action === item.id,
        title: `${item.label} · ${item.hint}`,
        onClick: () => setAction(item.id),
        disabled: busy
      },
      item.label
    ))), /* @__PURE__ */ import_react16.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--primary vwb-dock-send-btn",
        onClick: send,
        disabled: busy || historyLoading || input.trim() === "",
        title: `${actionMeta.label} · ${actionMeta.hint}（Enter 发送 · Shift+Enter 换行）`
      },
      busy ? "AI 在写…" : historyLoading ? "读历史…" : "发送"
    )))
  ));
}

// client-src/pages/ProducePage.jsx
var import_react17 = require("react");

// client-src/lib/produce.js
var PRODUCE_TABS = Object.freeze([
  { key: "voice", label: "配音", stage: "voice" },
  { key: "timeline", label: "时间线", stage: "timeline" },
  { key: "render", label: "画面", stage: "render" },
  { key: "mix", label: "合成", stage: "mix" }
]);
function canEnterProduce(chat) {
  return chat?.gates?.preview === true;
}
function tabStatus(project, stageId) {
  const stage = (project?.stages ?? []).find((item) => item.id === stageId) ?? null;
  if (!stage) return { state: "idle", label: "待跑", tone: "idle" };
  const mapping = {
    running: { label: "进行中", tone: "running" },
    needs_review: { label: "待确认", tone: "review" },
    done: { label: "已完成", tone: "done" },
    error: { label: "出错", tone: "error" },
    idle: { label: "待跑", tone: "idle" }
  };
  const meta = mapping[stage.state] ?? mapping.idle;
  return { state: stage.state, label: stage.label ?? meta.label, tone: meta.tone };
}
function hasActiveJob(jobs, stage) {
  return (Array.isArray(jobs) ? jobs : []).some(
    (job) => String(job?.stage ?? "") === stage && ["queued", "running"].includes(String(job?.status ?? ""))
  );
}
function canStartTask(jobs, stage) {
  return !hasActiveJob(jobs, stage);
}

// client-src/lib/timeline.js
var num = (value) => Number.isFinite(Number(value)) ? Number(value) : 0;
function buildTimelineView(timeline) {
  const rawDuration = num(timeline?.duration ?? timeline?.durationSeconds ?? timeline?.totalSeconds);
  let duration = rawDuration;
  const voice = Array.isArray(timeline?.voice) ? timeline.voice : [];
  const shots = Array.isArray(timeline?.scenes) ? timeline.scenes : [];
  const subs = Array.isArray(timeline?.subs) ? timeline.subs : [];
  let cursor = 0;
  const segmentsOf = (rows, track) => rows.map((row, index) => {
    const explicitStart = row.start ?? row.from;
    const explicitEnd = row.end ?? row.to;
    const start = explicitStart === void 0 ? cursor : num(explicitStart);
    const length = explicitEnd === void 0 ? num(row.duration ?? row.seconds ?? row.dur) : num(explicitEnd) - start;
    cursor = start + Math.max(0, length);
    if (cursor > duration) duration = cursor;
    return {
      id: String(row.key ?? row.id ?? row.scene ?? `${track}-${index + 1}`),
      track,
      start,
      duration: Math.max(0, length)
    };
  });
  const voiceSegments = segmentsOf(voice, "voice");
  const shotSegments = segmentsOf(shots, "shot");
  const subtitleSegments = segmentsOf(subs, "subtitle");
  const tracks = [
    { kind: "voice", label: "口播", segments: voiceSegments },
    { kind: "shot", label: "镜头", segments: shotSegments },
    { kind: "subtitle", label: "字幕", segments: subtitleSegments }
  ];
  const cuts = [];
  for (let index = 1; index < shotSegments.length; index += 1) {
    const prev = shotSegments[index - 1].id;
    const next = shotSegments[index].id;
    cuts.push({ id: `${prev}|${next}`, at: shotSegments[index].start, after: prev, before: next });
  }
  const explicit = Array.isArray(timeline?.cuts) ? timeline.cuts.map(num) : [];
  for (const at of explicit) {
    if (!cuts.some((cut) => Math.abs(cut.at - at) < 1e-3)) {
      const next = shotSegments.find((segment) => Math.abs(segment.start - at) < 1e-3);
      cuts.push({ id: next ? `${next.id}|${next.id}` : `cut-${at.toFixed(2)}`, at, after: null, before: next?.id ?? null });
    }
  }
  cuts.sort((left, right) => left.at - right.at);
  return { duration, timelineVersion: timeline?.timelineVersion ?? timeline?.version ?? "", tracks, cuts };
}
function timelineRefs(view) {
  const clips = (view?.tracks ?? []).flatMap(
    (track) => track.segments.map((segment) => ({
      kind: "clip",
      id: segment.id,
      track: track.kind,
      start: segment.start,
      duration: segment.duration
    }))
  );
  const cuts = (view?.cuts ?? []).map((cut) => ({ kind: "cut", id: cut.id, at: cut.at, after: cut.after, before: cut.before }));
  return [...clips, ...cuts];
}
function segmentWidthPercent(segment, duration) {
  const total = num(duration);
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, num(segment?.duration) / total * 100));
}
function cutLeftPercent(at, duration) {
  const total = num(duration);
  if (total <= 0) return 0;
  return Math.max(0, Math.min(100, num(at) / total * 100));
}
function buildFallbackTimeline(voiceLines, shots) {
  const scenes = (shots ?? []).map((shot, index) => ({
    id: String(shot.id ?? "shot-" + (index + 1)),
    duration: Number(shot.seconds) || 0
  }));
  const totalShots = scenes.reduce((sum, scene) => sum + scene.duration, 0);
  const lines = (voiceLines ?? []).map((line) => ({
    id: String(line.key ?? ""),
    duration: Number(line.silent) > 0 ? Number(line.silent) : Number(line.durationSeconds) || 0,
    silent: Number(line.silent) > 0
  }));
  const totalLines = lines.reduce((sum, line) => sum + line.duration, 0);
  const scale = totalLines > 0 ? totalShots / totalLines : 1;
  let cursor = 0;
  const voice = lines.map((line) => {
    const length = line.duration * scale;
    const segment = { id: line.id, track: "voice", start: cursor, duration: length, silent: line.silent };
    cursor += length;
    return segment;
  });
  if (voice.length > 0) voice[voice.length - 1].duration = Math.max(0, totalShots - voice[voice.length - 1].start);
  let shotCursor = 0;
  const shotSegments = scenes.map((scene) => {
    const segment = { id: scene.id, track: "shot", start: shotCursor, duration: scene.duration };
    shotCursor += scene.duration;
    return segment;
  });
  const subs = voice.map((segment, index) => ({ id: "sub-" + (segment.id || index + 1), track: "subtitle", start: segment.start, duration: segment.duration }));
  const cuts = shotSegments.slice(1).map((segment, index) => {
    const before = shotSegments[index];
    return { id: before.id + "|" + segment.id, at: segment.start, after: before.id, before: segment.id };
  });
  return {
    duration: totalShots,
    timelineVersion: "",
    tracks: [
      { kind: "voice", label: "口播", segments: voice },
      { kind: "shot", label: "镜头", segments: shotSegments },
      { kind: "subtitle", label: "字幕", segments: subs }
    ],
    cuts
  };
}

// client-src/lib/mix.js
var MIX_STEPS = Object.freeze([
  { key: "mix", label: "混音" },
  { key: "render", label: "渲染" },
  { key: "qc", label: "QC" }
]);
function planMixSteps(input = {}) {
  const timeline = input.timeline ?? {};
  const mix = input.mix ?? {};
  const render = input.render ?? {};
  const timelineVersion = String(timeline.timelineVersion ?? timeline.version ?? "");
  const mixTimelineVersion = String(mix.timelineVersion ?? "");
  const mixVersion = String(mix.version ?? mix.mixVersion ?? "");
  const renderMixVersion = String(render.mixVersion ?? "");
  const renderPictureVersion = String(render.pictureVersion ?? "");
  const pictureVersion = String(input.pictureVersion ?? timeline.pictureVersion ?? "");
  const force = input.force === true;
  const mixSame = !force && mixTimelineVersion !== "" && mixTimelineVersion === timelineVersion;
  const renderSame = !force && renderMixVersion !== "" && renderMixVersion === mixVersion && renderPictureVersion !== "" && renderPictureVersion === pictureVersion;
  return MIX_STEPS.map((step) => {
    let action = "run";
    let reason = "";
    if (step.key === "mix" && mixSame) {
      action = "skip";
      reason = `混音已对应当前 timelineVersion（${timelineVersion}），复用不重跑`;
    }
    if (step.key === "render" && renderSame) {
      action = "skip";
      reason = "渲染的混音/画面版本未变，复用不重跑";
    }
    if (step.key === "qc" && force !== true) {
      action = "run";
      reason = "";
    }
    return { ...step, action, reason };
  });
}
function qcProblemCard(report) {
  const checks = Array.isArray(report?.checks) ? report.checks : [];
  const toItem = (check, index) => ({
    kind: "qc",
    id: String(check.id ?? check.key ?? `check-${index + 1}`),
    project: String(report?.project ?? report?.slug ?? ""),
    label: String(check.label ?? check.id ?? ""),
    measured: String(check.actual ?? ""),
    threshold: String(check.expected ?? ""),
    rawError: String(check.error ?? report?.error ?? check.message ?? ""),
    level: String(check.level ?? (check.ok === false ? "error" : "info"))
  });
  const items = checks.filter((check) => check && check.ok === false && String(check.level ?? "error") === "error").map(toItem);
  const warnings = checks.filter((check) => check && check.ok === false && String(check.level ?? "") === "warn").map(toItem);
  return { ok: items.length === 0, items, warnings };
}

// client-src/pages/ProducePage.jsx
function messageOf2(cause) {
  return cause instanceof Error ? cause.message : String(cause ?? "未知错误");
}
function PlayButton({ url, label }) {
  const [playing, setPlaying] = (0, import_react17.useState)(false);
  if (!url) return /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-muted" }, "（还没音频）");
  return /* @__PURE__ */ (0, import_react17.createElement)(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--xs",
      onClick: () => setPlaying((value) => !value),
      "aria-label": playing ? `暂停 ${label}` : `播放 ${label}`
    },
    playing ? "暂停" : "播放"
  );
}
function ProducePage({ slug, project, chat, selected, onSelectedChange, pushToast }) {
  const [tab, setTab] = (0, import_react17.useState)("voice");
  const [voice, setVoice] = (0, import_react17.useState)(null);
  const [preview, setPreview] = (0, import_react17.useState)(null);
  const [jobs, setJobs] = (0, import_react17.useState)([]);
  const [loading, setLoading] = (0, import_react17.useState)(false);
  const [error, setError] = (0, import_react17.useState)("");
  const [busy, setBusy] = (0, import_react17.useState)("");
  const [timelineData, setTimelineData] = (0, import_react17.useState)(null);
  const [producePlan, setProducePlan] = (0, import_react17.useState)([]);
  const [mixRun, setMixRun] = (0, import_react17.useState)(null);
  const [qcCard, setQcCard] = (0, import_react17.useState)(null);
  const load = (0, import_react17.useCallback)(async () => {
    if (!slug) return;
    setLoading(true);
    setError("");
    try {
      const [voiceData, previewChat, queue, timelineResult, planResult] = await Promise.all([
        getVoice(slug),
        getChat(slug, "preview"),
        getQueue().catch(() => ({ jobs: [] })),
        getTimeline(slug).catch(() => null),
        getProducePlan(slug).catch(() => null)
      ]);
      setVoice(voiceData ?? null);
      setPreview(previewChat ?? null);
      setJobs(Array.isArray(queue?.jobs) ? queue.jobs : []);
      setTimelineData(timelineResult ?? null);
      setProducePlan(Array.isArray(planResult?.plan) ? planResult.plan : []);
    } catch (cause) {
      setError(messageOf2(cause));
    } finally {
      setLoading(false);
    }
  }, [slug]);
  (0, import_react17.useEffect)(() => {
    load();
  }, [load]);
  const allowed = preview ? canEnterProduce(preview) : false;
  const voiceLines = voice?.voice?.lines ?? [];
  const renderRows = preview?.refs?.items ?? [];
  const voiceJobs = jobs.filter((job) => String(job.stage ?? "") === "voice");
  const renderStage = tabStatus(project, "render");
  const timelineView = (0, import_react17.useMemo)(() => {
    const raw = timelineData?.timeline ?? timelineData ?? null;
    const built = raw ? buildTimelineView(raw) : { duration: 0, timelineVersion: "", tracks: [], cuts: [] };
    const emptyTrack = (kind) => (built.tracks.find((track) => track.kind === kind)?.segments?.length ?? 0) === 0;
    const needFallback = built.tracks.length === 0 || emptyTrack("voice") || emptyTrack("subtitle");
    if (!needFallback) return built;
    const fallback = buildFallbackTimeline(voiceLines, renderRows);
    return {
      duration: built.duration || fallback.duration,
      timelineVersion: built.timelineVersion || fallback.timelineVersion,
      tracks: fallback.tracks,
      cuts: fallback.cuts
    };
  }, [timelineData, voiceLines, renderRows]);
  const timelineRefList = (0, import_react17.useMemo)(() => timelineRefs(timelineView), [timelineView]);
  const mixPlan = (0, import_react17.useMemo)(
    () => planMixSteps({ timeline: timelineData?.timeline ?? timelineData ?? {}, mix: {}, render: {}, pictureVersion: "" }),
    [timelineData]
  );
  const toggleSelect = (0, import_react17.useCallback)(
    (id) => {
      const list = Array.isArray(selected) ? selected.slice() : [];
      const index = list.indexOf(id);
      if (index >= 0) list.splice(index, 1);
      else list.push(id);
      onSelectedChange?.(list);
    },
    [onSelectedChange, selected]
  );
  const redubOne = (0, import_react17.useCallback)(
    async (line) => {
      if (!canStartTask(jobs, "voice")) {
        pushToast?.("已有一个配音任务在跑（一次只跑一个重任务），等它结束再点。", "warn");
        return;
      }
      setBusy(`voice:${line.key}`);
      try {
        const result = await startVoice(slug, { keys: [line.key], force: true });
        pushToast?.(`已排队重配 @${line.key}：${result?.job?.label ?? "配音任务"}`, "ok");
        await load();
      } catch (cause) {
        pushToast?.(`单句重配失败：${messageOf2(cause)}`, "bad");
      } finally {
        setBusy("");
      }
    },
    [jobs, load, pushToast, slug]
  );
  const rerenderOne = (0, import_react17.useCallback)(
    async (shot) => {
      if (busy === `render:${shot.id}`) return;
      setBusy(`render:${shot.id}`);
      try {
        const result = await renderPreviewFrame(slug, shot.id);
        pushToast?.(
          result?.frameRel ? `已重抽 @${shot.id} 样帧：${result.message ?? result.frameRel}` : `@${shot.id} 已入渲染队列`,
          "ok"
        );
        await load();
      } catch (cause) {
        pushToast?.(`重抽样帧失败：${messageOf2(cause)}`, "bad");
      } finally {
        setBusy("");
      }
    },
    [busy, load, pushToast, slug]
  );
  const runMix = (0, import_react17.useCallback)(async () => {
    if (mixRun?.running) return;
    setQcCard(null);
    const mock = typeof window !== "undefined" && window.__VWB_MOCK__;
    const failDemo = typeof window !== "undefined" && window.__VWB_MOCK_QC_FAIL__ === true;
    const steps = producePlan.length > 0 ? producePlan : MIX_STEPS.map((step) => ({ ...step, action: "run", reason: "" }));
    const failReport = {
      project: slug,
      error: "ffprobe: loudnorm measured -9.2 LUFS (target -14 ±1)",
      checks: [
        { id: "lufs", passed: false, measured: "-9.2 LUFS", threshold: "-14 ±1 LUFS", error: "loudnorm: measured -9.2 LUFS, target -14" },
        { id: "true-peak", passed: false, measured: "-0.2 dBTP", threshold: "≤ -1 dBTP", error: "true peak -0.2 dBTP exceeds -1" },
        { id: "duration", passed: true, measured: "79.7 s", threshold: "≈79.7 s" }
      ]
    };
    if (mock) {
      try {
        for (let index = 0; index < steps.length; index += 1) {
          const step = steps[index];
          setMixRun({ running: true, step: step.key, stepLabel: `${step.label}${step.action === "skip" ? "（复用）" : ""}`, percent: Math.round((index + 1) / steps.length * 100) });
          await new Promise((resolve) => setTimeout(resolve, 900));
          if (step.key === "qc") setQcCard(qcProblemCard(failDemo ? failReport : { project: slug, checks: [{ id: "duration", passed: true, measured: "68.08 s", threshold: "≈68.08 s" }] }));
        }
      } finally {
        setMixRun((previous) => previous ? { ...previous, running: false } : previous);
      }
      return;
    }
    try {
      const startResult = await startProduce(slug, {});
      let job = startResult?.job ?? null;
      setMixRun({ running: true, step: "mix", stepLabel: job?.progress?.line || "已入队", percent: Number(job?.progress?.percent) || 5 });
      for (let attempt = 0; attempt < 180; attempt += 1) {
        await new Promise((resolve) => setTimeout(resolve, 1500));
        const queue = await getQueue().catch(() => null);
        const latest = (queue?.jobs ?? []).find((item) => item.id === job?.id) ?? null;
        if (latest) {
          job = latest;
          const line = String(latest.progress?.line || latest.label || "");
          const stepKey = /^mix|\bmix\b/.test(line) ? "mix" : /^render|\brender\b/.test(line) ? "render" : /^qc|\bQC\b/i.test(line) ? "qc" : "mix";
          setMixRun({ running: ["queued", "running"].includes(latest.status), step: stepKey, stepLabel: line || "合成中", percent: Number.isFinite(Number(latest.progress?.percent)) ? Number(latest.progress.percent) : 10 });
        }
        if (latest && ["completed", "failed", "cancelled", "interrupted"].includes(latest.status)) {
          if (latest.status !== "completed") {
            const tail = String(latest.exitSummary?.stdoutTail || "");
            const jsonLines = tail.split(/\r?\n/).filter((line) => line.trim().startsWith("{")).map((line) => {
              try {
                return JSON.parse(line);
              } catch {
                return null;
              }
            }).filter(Boolean);
            const failure = jsonLines.reverse().find((item) => item.report || item.error) ?? null;
            if (failure?.report) setQcCard(qcProblemCard(failure.report));
            throw new Error(latest.error || failure?.error || latest.exitSummary?.stderrTail || "合成任务失败");
          }
          break;
        }
      }
    } catch (cause) {
      pushToast?.(`合成失败：${messageOf2(cause)}`, "bad");
    } finally {
      setMixRun((previous) => previous ? { ...previous, running: false } : previous);
    }
  }, [mixRun, producePlan, pushToast, slug]);
  const tabs = (0, import_react17.useMemo)(
    () => PRODUCE_TABS.map((item) => {
      let status = tabStatus(project, item.stage);
      if (item.key === "mix" && mixRun?.running) {
        status = { state: "running", label: `合成中 ${Math.round(Number(mixRun.percent) || 0)}%`, tone: "running" };
      }
      return { ...item, status };
    }),
    [project, mixRun]
  );
  if (!preview && !error) {
    return /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-produce vwb-produce--locked" }, /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "正在核对「预览通过」关卡…"));
  }
  if (!allowed) {
    return /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-produce vwb-produce--locked" }, /* @__PURE__ */ (0, import_react17.createElement)("p", null, "⑤ 出片要等 ④「预览通过」后才开。"), /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "回到「分镜预览」把每一镜都通过，再由开哥点「预览通过」。"));
  }
  return /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-produce" }, /* @__PURE__ */ (0, import_react17.createElement)("nav", { className: "vwb-produce-tabs", role: "tablist", "aria-label": "出片子页" }, tabs.map((item) => /* @__PURE__ */ (0, import_react17.createElement)(
    "button",
    {
      key: item.key,
      type: "button",
      role: "tab",
      "aria-selected": tab === item.key,
      "data-active": tab === item.key ? "true" : "false",
      className: "vwb-produce-tab",
      onClick: () => setTab(item.key)
    },
    item.label,
    /* @__PURE__ */ (0, import_react17.createElement)("span", { className: `vwb-chip vwb-chip--${item.status.tone}` }, item.status.label)
  ))), error ? /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-inline-error" }, error) : null, Array.isArray(selected) && selected.length > 0 ? /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "已引用（@）：", selected.map((id) => `@${id}`).join("、")) : null, tab === "voice" ? /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-produce-list", role: "list" }, voiceLines.map((line) => /* @__PURE__ */ (0, import_react17.createElement)(
    "article",
    {
      key: line.key,
      className: "vwb-produce-row",
      role: "listitem",
      "data-kind": "voice",
      "data-vwb-ref": line.key,
      "data-selected": selected?.includes(line.key) ? "true" : "false"
    },
    /* @__PURE__ */ (0, import_react17.createElement)(
      "input",
      {
        type: "checkbox",
        "aria-label": `选中 @${line.key}`,
        checked: Boolean(selected?.includes(line.key)),
        onChange: () => toggleSelect(line.key)
      }
    ),
    /* @__PURE__ */ (0, import_react17.createElement)("code", { className: "vwb-mono" }, "@", line.key),
    /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-produce-text" }, Number(line.silent) > 0 ? "（静音）" : line.text || "（空）"),
    /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-muted" }, Number(line.silent) > 0 ? `（静音）${Number(line.silent).toFixed(1)} s` : Number(line.durationSeconds) > 0 ? `${Number(line.durationSeconds).toFixed(2)} s` : "待配"),
    Number(line.silent) > 0 ? null : /* @__PURE__ */ (0, import_react17.createElement)(PlayButton, { url: line.url, label: line.key }),
    Number(line.silent) > 0 ? null : /* @__PURE__ */ (0, import_react17.createElement)(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--xs",
        disabled: busy === `voice:${line.key}` || !canStartTask(jobs, "voice"),
        onClick: () => redubOne(line)
      },
      busy === `voice:${line.key}` ? "排队中…" : "单句重配"
    )
  )), voiceLines.length === 0 && !loading ? /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "还没有配音数据。") : null, hasActiveJob(voiceJobs, "voice") ? /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "配音任务在跑/排队中（一次一个重任务）。") : null) : null, tab === "render" ? /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-produce-list", role: "list" }, renderRows.map((shot, index) => {
    const displayId = /^[a-z][a-z0-9-]*$/i.test(String(shot.id ?? "")) ? shot.id : voiceLines[index]?.key ?? shot.id;
    return /* @__PURE__ */ (0, import_react17.createElement)(
      "article",
      {
        key: displayId,
        className: "vwb-produce-row vwb-produce-row--compact",
        role: "listitem",
        "data-kind": "render",
        "data-vwb-ref": displayId,
        "data-selected": selected?.includes(displayId) ? "true" : "false"
      },
      /* @__PURE__ */ (0, import_react17.createElement)(
        "input",
        {
          type: "checkbox",
          "aria-label": `选中 @${displayId}`,
          checked: Boolean(selected?.includes(displayId)),
          onChange: () => toggleSelect(displayId)
        }
      ),
      /* @__PURE__ */ (0, import_react17.createElement)("code", { className: "vwb-mono vwb-produce-id" }, "@", displayId),
      shot.frameRel ? /* @__PURE__ */ (0, import_react17.createElement)("img", { className: "vwb-produce-thumb vwb-produce-thumb--small", src: mediaUrl(slug, shot.frameRel), alt: `${displayId} 样帧`, title: shot.frameRel }) : /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-produce-thumb vwb-produce-thumb--small vwb-produce-thumb--empty" }, "—"),
      /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-produce-stat", "data-ok": shot.renderStatus === "error" ? "false" : "true" }, "渲染：", shot.renderStatus === "error" ? "出错" : renderStage.tone === "done" || shot.renderStatus === "rendered" ? "已渲" : "待渲"),
      /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-produce-stat" }, "样帧：", shot.frameRel ? "已有" : "未生成"),
      /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-muted vwb-produce-at" }, "样帧时间点：", Number.isFinite(Number(shot.sampleSeconds)) ? `${Number(shot.sampleSeconds).toFixed(2)} s` : shot.sampleAt || "—"),
      /* @__PURE__ */ (0, import_react17.createElement)(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--xs",
          disabled: busy === `render:${shot.id}`,
          onClick: () => rerenderOne(shot)
        },
        busy === `render:${shot.id}` ? "重抽中…" : "重抽样帧"
      ),
      /* @__PURE__ */ (0, import_react17.createElement)(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--xs",
          disabled: true,
          title: "待 core 支持按镜渲染（--shots）；已记 docs/gaps.md"
        },
        "单镜重渲"
      )
    );
  }), renderRows.length === 0 && !loading ? /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "还没有分镜数据。") : null) : null, tab === "timeline" ? /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-timeline" }, /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "时间线版本：", timelineView.timelineVersion || "接口未给", " · 总长 ", timelineView.duration.toFixed(2), " s（只做选中与 @，不做拖动剪辑）"), timelineView.tracks.map((track) => /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-timeline-track", key: track.kind, "data-track": track.kind }, /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-timeline-label" }, track.label), /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-timeline-lane" }, track.segments.map((segment) => /* @__PURE__ */ (0, import_react17.createElement)(
    "button",
    {
      type: "button",
      key: `${track.kind}:${segment.id}`,
      className: "vwb-timeline-seg",
      "data-kind": "clip",
      "data-track": track.kind,
      "data-vwb-ref": segment.id,
      "data-selected": selected?.includes(segment.id) ? "true" : "false",
      style: { width: `${segmentWidthPercent(segment, timelineView.duration)}%` },
      "data-silent": segment.silent ? "true" : "false",
      title: `${track.label} · ${segment.id}${segment.silent ? "（静音）" : ""} · ${segment.duration.toFixed(2)} s`,
      onClick: () => toggleSelect(segment.id)
    },
    segment.silent ? "静音" : segment.id
  )), track.kind === "shot" ? timelineView.cuts.map((cut) => /* @__PURE__ */ (0, import_react17.createElement)(
    "button",
    {
      type: "button",
      key: cut.id,
      className: "vwb-timeline-cut",
      "data-kind": "cut",
      "data-vwb-ref": cut.id,
      style: { left: `${cutLeftPercent(cut.at, timelineView.duration)}%` },
      title: `切点 ${cut.id} · ${cut.at.toFixed(2)} s`,
      "aria-label": `切点 ${cut.id} @ ${cut.at.toFixed(2)} s`,
      onClick: () => toggleSelect(cut.id)
    }
  )) : null))), timelineView.tracks.length === 0 ? /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "还没有时间线数据（接口未返回）。") : null, Array.isArray(selected) && selected.length > 0 ? /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "已引用：", selected.map((id) => `@${id}`).join("、")) : null) : null, tab === "mix" ? /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-mix" }, /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-muted" }, "合成成片 = 混音 → 渲染 → QC；上游版本没变就复用，不重跑。QC 每次必跑。"), /* @__PURE__ */ (0, import_react17.createElement)("ol", { className: "vwb-mix-steps" }, (producePlan.length > 0 ? producePlan : MIX_STEPS.map((step) => ({ ...step, action: "run", reason: "" }))).map((step, index, list) => {
    const activeIndex = mixRun ? list.findIndex((item) => item.key === mixRun.step) : -1;
    return /* @__PURE__ */ (0, import_react17.createElement)("li", { key: step.key, "data-active": mixRun && mixRun.step === step.key ? "true" : "false", "data-done": mixRun && index < activeIndex ? "true" : "false" }, step.label, /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-muted" }, " ", step.action === "skip" ? `（复用：${step.reason || "版本未变"}）` : `（跑：${step.reason || "有变更"}）`));
  })), /* @__PURE__ */ (0, import_react17.createElement)(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      disabled: Boolean(mixRun?.running),
      onClick: () => runMix()
    },
    mixRun?.running ? "合成中…" : "合成成片"
  ), mixRun ? /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-mix-progress", role: "progressbar", "aria-valuenow": mixRun.percent, "aria-valuemin": 0, "aria-valuemax": 100 }, /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-mix-progress-bar", style: { width: `${mixRun.percent}%` } }), /* @__PURE__ */ (0, import_react17.createElement)("span", { className: "vwb-mix-progress-text" }, mixRun.percent, "% · 当前步：", mixRun.stepLabel)) : null, qcCard && !qcCard.ok ? /* @__PURE__ */ (0, import_react17.createElement)("div", { className: "vwb-qc-card", role: "alert" }, /* @__PURE__ */ (0, import_react17.createElement)("p", { className: "vwb-qc-title" }, "QC 失败（勾选可 @ 给 AI 修）："), qcCard.items.map((item) => /* @__PURE__ */ (0, import_react17.createElement)("label", { key: item.id, className: "vwb-qc-item", "data-kind": "qc", "data-vwb-ref": item.id }, /* @__PURE__ */ (0, import_react17.createElement)(
    "input",
    {
      type: "checkbox",
      checked: Boolean(selected?.includes(item.id)),
      onChange: () => toggleSelect(item.id)
    }
  ), /* @__PURE__ */ (0, import_react17.createElement)("code", { className: "vwb-mono" }, "@", item.id), /* @__PURE__ */ (0, import_react17.createElement)("span", null, "项目：", item.project || slug), /* @__PURE__ */ (0, import_react17.createElement)("span", null, "实测：", item.measured || "—"), /* @__PURE__ */ (0, import_react17.createElement)("span", null, "阈值：", item.threshold || "—"), /* @__PURE__ */ (0, import_react17.createElement)("code", { className: "vwb-inline-error" }, item.rawError || "（接口未给原始错误）")))) : null) : null);
}

// client-src/pages/FinalConfirm.jsx
var import_react18 = require("react");

// client-src/lib/final-confirm.js
function playerState(final) {
  const exists = final?.exists !== false && Boolean(final?.file || final?.name || final?.url);
  const pictureSource = String(final?.picture?.source ?? "");
  const placeholder = /placeholder/i.test(pictureSource) || /placeholder/i.test(String(final?.mode ?? ""));
  const hasPlayer = exists && !placeholder && Boolean(final?.url);
  return {
    hasPlayer,
    placeholder,
    exists,
    reason: !exists ? "还没有成片" : placeholder ? "成片是占位画面（placeholder），不算真画面" : !final?.url ? "成片没有可播放地址" : "",
    file: String(final?.file ?? final?.name ?? ""),
    pictureSource,
    pictureVersion: String(final?.picture?.version ?? ""),
    mixVersion: String(final?.mix?.version ?? ""),
    durationSeconds: Number(final?.durationSeconds) || 0
  };
}
var REQUIRED_QC = [
  { key: "duration", label: "时长", match: (check) => /duration|时长/i.test(check.id ?? "") || /时长/.test(check.label ?? "") },
  { key: "loudness", label: "响度", match: (check) => /loud/i.test(check.id ?? "") || /响度/.test(check.label ?? "") },
  { key: "truePeak", label: "真峰", match: (check) => /peak/i.test(check.id ?? "") || /真峰/.test(check.label ?? "") },
  { key: "subtitles", label: "字幕", match: (check) => /sub|字幕/.test(`${check.id ?? ""} ${check.label ?? ""}`) },
  { key: "banned", label: "禁词", match: (check) => /word|banned|禁词/.test(`${check.id ?? ""} ${check.label ?? ""}`) }
];
function qcSummary(qc) {
  const checks = Array.isArray(qc?.checks) ? qc.checks : [];
  const rows = REQUIRED_QC.map((required) => {
    const check = checks.find((item) => required.match(item));
    if (!check) {
      return { key: required.key, label: required.label, ok: null, tone: "missing", expected: "", actual: "", note: "QC 报告无此项" };
    }
    const level = String(check.level ?? "error");
    const tone = check.ok ? "pass" : level === "warn" ? "warn" : "error";
    return {
      key: required.key,
      label: required.label,
      id: String(check.id ?? ""),
      ok: check.ok === true,
      tone,
      expected: String(check.expected ?? ""),
      actual: String(check.actual ?? ""),
      note: ""
    };
  });
  const errors = checks.filter((check) => check?.ok === false && String(check.level ?? "error") === "error");
  const warnings = checks.filter((check) => check?.ok === false && String(check.level ?? "") === "warn");
  return { exists: qc?.exists === true, ok: qc?.ok, rows, errorCount: errors.length, warningCount: warnings.length, errors, warnings, checks };
}
function filmGateState({ qc, approved }) {
  const summary = qcSummary(qc);
  if (!summary.exists) return { canApprove: false, state: "no-qc", reason: "还没跑 QC：回⑤合成跑完 QC 再点成片通过" };
  if (summary.errorCount > 0) return { canApprove: false, state: "qc-error", reason: `QC 有 ${summary.errorCount} 项 error，修到通过后才能点成片通过` };
  if (approved) return { canApprove: false, state: "approved", reason: "成片已通过（人点过）" };
  return { canApprove: true, state: "ready", reason: "" };
}
function timeToShot(timelineView, seconds) {
  const at = Number(seconds);
  if (!Number.isFinite(at) || at < 0) return null;
  const shots = timelineView?.tracks?.find((track) => track.kind === "shot")?.segments ?? [];
  const hit = shots.find((segment) => at >= segment.start && at < segment.start + segment.duration);
  return hit ? { key: hit.id, start: hit.start, end: hit.start + hit.duration } : null;
}
function changeTag(seconds, shot) {
  const total = Math.max(0, Number(seconds) || 0);
  const minute = Math.floor(total / 60);
  const rest = (total % 60).toFixed(2).padStart(5, "0");
  const time = `${String(minute).padStart(2, "0")}:${rest}`;
  return { time, text: `@[${time}] 镜 @${shot?.key ?? "未知镜"}`, shotKey: shot?.key ?? "" };
}
function stageAdviceFromReply(reply) {
  const raw = typeof reply === "string" ? reply : String(reply?.text ?? reply?.message ?? "");
  const stage = String(reply?.suggestStage ?? reply?.stage ?? "").trim();
  const ignoredActions = [];
  if (reply && typeof reply === "object") {
    for (const key of Object.keys(reply)) {
      if (/approve|gate|pass|关卡|归档|archive/i.test(key)) ignoredActions.push(key);
    }
  }
  return {
    suggestion: raw,
    stage,
    ignoredActions,
    didApplyGateAction: false
  };
}

// client-src/pages/FinalConfirm.jsx
function messageOf3(cause) {
  return cause instanceof Error ? cause.message : String(cause ?? "未知错误");
}
function FinalConfirm({ slug, project, chat, pushToast, onApprove, onRefresh, onGoProduce }) {
  const [bundle, setBundle] = (0, import_react18.useState)(null);
  const [timeline, setTimeline] = (0, import_react18.useState)(null);
  const [loading, setLoading] = (0, import_react18.useState)(false);
  const [error, setError] = (0, import_react18.useState)("");
  const [busy, setBusy] = (0, import_react18.useState)("");
  const [archiveState, setArchiveState] = (0, import_react18.useState)("");
  const [tag, setTag] = (0, import_react18.useState)(null);
  const [advice, setAdvice] = (0, import_react18.useState)(null);
  const videoRef = (0, import_react18.useRef)(null);
  const [currentTime, setCurrentTime] = (0, import_react18.useState)(0);
  const load = (0, import_react18.useCallback)(async () => {
    if (!slug) return;
    setLoading(true);
    setError("");
    try {
      const [finalData, timelineData] = await Promise.all([getFinal(slug), getTimeline(slug).catch(() => null)]);
      setBundle(finalData ?? null);
      setTimeline(timelineData ?? null);
    } catch (cause) {
      setError(messageOf3(cause));
    } finally {
      setLoading(false);
    }
  }, [slug]);
  (0, import_react18.useEffect)(() => {
    load();
  }, [load]);
  const final = bundle?.final ?? null;
  const qc = bundle?.qc ?? null;
  const player = (0, import_react18.useMemo)(() => playerState(final), [final]);
  const summary = (0, import_react18.useMemo)(() => qcSummary(qc), [qc]);
  const mockReadyDemo = typeof window !== "undefined" && window.__VWB_MOCK_FINAL_READY__ === true;
  const approved = mockReadyDemo ? false : chat?.gates?.film === true || (project?.stages ?? []).find((stage) => stage.id === "qc")?.state === "done";
  const gate = (0, import_react18.useMemo)(() => filmGateState({ qc, approved }), [qc, approved]);
  const timelineView = (0, import_react18.useMemo)(() => timeline?.timeline ?? timeline ? buildTimelineView(timeline?.timeline ?? timeline) : null, [timeline]);
  const makeTag = (0, import_react18.useCallback)(() => {
    const seconds = Number(videoRef.current?.currentTime) || Number(currentTime) || 0;
    const shot = timeToShot(timelineView, seconds);
    const next = changeTag(seconds, shot);
    setTag(next);
    setAdvice(null);
  }, [currentTime, timelineView]);
  const askAi = (0, import_react18.useCallback)(async () => {
    if (!tag) return;
    setBusy("ask");
    try {
      const text = `${tag.text} 这一处要改，请只建议回到哪个阶段、怎么改；不要自动改，也不要动任何关卡。`;
      await appendChatMessage(slug, { stage: "produce", role: "user", text, kind: "text", meta: { kind: "final-change", shotKey: tag.shotKey, time: tag.time } });
      const reply = { text: "建议回「分镜」检查这一镜的画面与节奏；改完重新走 合成 → QC。", suggestStage: "storyboard", approve: false };
      const next = stageAdviceFromReply(reply);
      setAdvice(next);
      pushToast?.(`已把 ${tag.text} 发给对话坞（AI 只给建议，不会自动改/过关卡）`, "ok");
    } catch (cause) {
      pushToast?.(`发给对话坞失败：${messageOf3(cause)}`, "bad");
    } finally {
      setBusy("");
    }
  }, [pushToast, slug, tag]);
  const approve = (0, import_react18.useCallback)(async () => {
    setBusy("approve");
    try {
      await onApprove?.();
      setArchiveState("归档中…");
      try {
        await runStation(slug, "S14-archive");
        setArchiveState("已归档");
        pushToast?.("成片通过（人点）并已触发归档", "ok");
      } catch (cause) {
        setArchiveState(`未归档：${messageOf3(cause)}（已记 gaps：分支推送逻辑未做）`);
        pushToast?.(`成片已通过；归档没成功：${messageOf3(cause)}`, "warn");
      }
      await load();
    } catch (cause) {
      pushToast?.(`成片通过提交失败：${messageOf3(cause)}`, "bad");
    } finally {
      setBusy("");
    }
  }, [load, onApprove, pushToast, slug]);
  return /* @__PURE__ */ (0, import_react18.createElement)("div", { className: "vwb-final2" }, error ? /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-inline-error" }, error) : null, /* @__PURE__ */ (0, import_react18.createElement)("section", { className: "vwb-final2-card" }, /* @__PURE__ */ (0, import_react18.createElement)("h4", { className: "vwb-final2-title" }, /* @__PURE__ */ (0, import_react18.createElement)(Icon, { name: "film", size: 13 }), " 成片播放器"), player.hasPlayer ? /* @__PURE__ */ (0, import_react18.createElement)(import_react18.Fragment, null, /* @__PURE__ */ (0, import_react18.createElement)(
    "video",
    {
      ref: videoRef,
      className: "vwb-final2-video",
      src: final.url,
      controls: true,
      onTimeUpdate: (event) => setCurrentTime(event.currentTarget.currentTime),
      onLoadedMetadata: (event) => setCurrentTime(event.currentTarget.currentTime)
    }
  ), /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-final2-meta" }, "版本：画面 ", /* @__PURE__ */ (0, import_react18.createElement)("code", null, player.pictureVersion || "（未记）"), " · 混音 ", /* @__PURE__ */ (0, import_react18.createElement)("code", null, player.mixVersion || "（未记）"), " ·", " ", "时长 ", player.durationSeconds ? `${player.durationSeconds.toFixed(2)} s` : "—", " · 画面源 ", /* @__PURE__ */ (0, import_react18.createElement)("code", null, player.pictureSource)), /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-final2-meta vwb-muted" }, /* @__PURE__ */ (0, import_react18.createElement)("code", null, player.file)), /* @__PURE__ */ (0, import_react18.createElement)("div", { className: "vwb-final2-change" }, /* @__PURE__ */ (0, import_react18.createElement)("label", { className: "vwb-final2-time" }, "当前时间点", /* @__PURE__ */ (0, import_react18.createElement)(
    "input",
    {
      type: "range",
      min: "0",
      max: Math.max(1, Math.round(player.durationSeconds || 68)),
      step: "0.01",
      value: currentTime,
      onChange: (event) => {
        const next = Number(event.target.value);
        setCurrentTime(next);
        if (videoRef.current) videoRef.current.currentTime = next;
      }
    }
  ), /* @__PURE__ */ (0, import_react18.createElement)("span", { className: "vwb-mono" }, Number(currentTime).toFixed(2), " s")), /* @__PURE__ */ (0, import_react18.createElement)("button", { type: "button", className: "vwb-btn vwb-btn--xs", onClick: makeTag }, "要改（取当前时间点）"), tag ? /* @__PURE__ */ (0, import_react18.createElement)("span", { className: "vwb-chip vwb-final2-tag", "data-kind": "change", "data-time": tag.time }, tag.text) : null, tag ? /* @__PURE__ */ (0, import_react18.createElement)("button", { type: "button", className: "vwb-btn vwb-btn--xs vwb-btn--primary", disabled: busy === "ask", onClick: askAi }, busy === "ask" ? "发送中…" : "发给对话坞") : null), tag ? /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-muted vwb-final2-note" }, "引用格式：时间点 + 所在镜头 key（从时间线算）。AI 只回建议回到哪一阶段，不自动改、不动关卡。") : null, advice ? /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-final2-advice" }, "建议：", advice.suggestion, advice.stage ? ` · 建议回到：${advice.stage}` : "", advice.ignoredActions.length > 0 ? " · 已忽略 AI 回复里的关卡动作" : "") : null) : /* @__PURE__ */ (0, import_react18.createElement)("div", { className: "vwb-final2-empty" }, /* @__PURE__ */ (0, import_react18.createElement)("p", null, /* @__PURE__ */ (0, import_react18.createElement)(Icon, { name: "alert", size: 13 }), " 还没有真画面成片，回⑤合成。"), /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-muted" }, player.reason), /* @__PURE__ */ (0, import_react18.createElement)("button", { type: "button", className: "vwb-btn vwb-btn--primary vwb-btn--sm", onClick: () => onGoProduce?.() }, "去⑤合成"))), /* @__PURE__ */ (0, import_react18.createElement)("section", { className: "vwb-final2-card" }, /* @__PURE__ */ (0, import_react18.createElement)("h4", { className: "vwb-final2-title" }, /* @__PURE__ */ (0, import_react18.createElement)(Icon, { name: "shield", size: 13 }), " 质检摘要"), summary.exists ? /* @__PURE__ */ (0, import_react18.createElement)(import_react18.Fragment, null, /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-muted" }, "QC ", summary.ok ? "通过" : "未通过", " · error ", summary.errorCount, " · warn ", summary.warningCount, " · 共 ", summary.checks.length, " 项"), /* @__PURE__ */ (0, import_react18.createElement)("ul", { className: "vwb-final2-qc" }, summary.rows.map((row) => /* @__PURE__ */ (0, import_react18.createElement)("li", { key: row.key, className: "vwb-final2-qc-row", "data-tone": row.tone }, /* @__PURE__ */ (0, import_react18.createElement)("span", { className: "vwb-final2-qc-label" }, row.label), /* @__PURE__ */ (0, import_react18.createElement)("span", { className: "vwb-final2-qc-ok" }, row.tone === "missing" ? "未提供" : row.ok ? "通过" : row.tone === "warn" ? "警告" : "失败"), /* @__PURE__ */ (0, import_react18.createElement)("span", null, "实测：", row.actual || "—"), /* @__PURE__ */ (0, import_react18.createElement)("span", null, "阈值：", row.expected || "—"), row.note ? /* @__PURE__ */ (0, import_react18.createElement)("span", { className: "vwb-muted" }, row.note) : null)))) : /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-muted" }, "还没跑 QC：回⑤合成跑完最后一步 QC 再来。")), /* @__PURE__ */ (0, import_react18.createElement)("section", { className: "vwb-final2-card" }, /* @__PURE__ */ (0, import_react18.createElement)("h4", { className: "vwb-final2-title" }, /* @__PURE__ */ (0, import_react18.createElement)(Icon, { name: "shield", size: 13 }), " 成片通过（关卡只认人点）"), /* @__PURE__ */ (0, import_react18.createElement)("button", { type: "button", className: "vwb-btn vwb-btn--primary", disabled: !gate.canApprove || busy === "approve", title: gate.reason || "只有人点才会通过", onClick: approve }, busy === "approve" ? "提交中…" : gate.state === "approved" ? "成片已通过" : "成片通过"), /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-muted" }, gate.reason || "QC 无 error，可以人点成片通过；通过后触发归档。"), archiveState ? /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-muted" }, "归档：", archiveState) : null, /* @__PURE__ */ (0, import_react18.createElement)("p", { className: "vwb-final2-rule" }, "AI 不能替你点关卡；AI 回复里的通过/关卡片段会被忽略。")));
}

// client-src/lib/preview-gate.js
function derivePreviewProgress(progress) {
  const total = Number(progress?.total) || 0;
  const shots = progress?.shots && typeof progress.shots === "object" ? progress.shots : {};
  const fromShots = Object.values(shots).filter((shot) => shot?.ok === true).length;
  const passed = Object.keys(shots).length > 0 ? fromShots : Number(progress?.passed) || 0;
  const allPassed = progress?.allPassed === true || total > 0 && passed === total;
  return {
    total,
    passed,
    allPassed,
    pending: Math.max(0, total - passed),
    label: total === 0 ? "还没有分镜" : `${passed}/${total} 逐镜通过`,
    gateEnabled: total > 0 && allPassed
  };
}
function shotStateLabel(shot) {
  if (!shot) return "待看";
  if (shot.ok === true) return "已通过";
  if (shot.ok === false) return "要改";
  return "待看";
}

// client-src/lib/shot-flags.js
function needsReviewIds(items) {
  const list = Array.isArray(items) ? items : [];
  return list.filter((item) => item?.needsReview === true || item?.sayChanged === true).map((item) => item.id);
}
function countNeedsReview(items) {
  return new Set(needsReviewIds(items)).size;
}
function shotSayLabel(item) {
  const raw = String(item?.say ?? "").trim();
  if (item?.id === "tag") return { text: "（静音）", silent: true };
  if (Number(item?.silent) > 0) return { text: "（静音）", silent: true };
  if (raw === "" || /^[（(]?无口播[)）]?$/.test(raw)) return { text: "（静音）", silent: true };
  return { text: raw, silent: false };
}

// client-src/components/SelectionHint.jsx
var import_react19 = __toESM(require("react"), 1);
function SelectionHint({ selected = [], onAsk, onClear }) {
  const count = Array.isArray(selected) ? selected.length : 0;
  if (count === 0) return null;
  const preview = selected.slice(0, 4);
  return /* @__PURE__ */ import_react19.default.createElement("div", { className: "vwb-sel-hint", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-sel-hint-count" }, "已选 ", /* @__PURE__ */ import_react19.default.createElement("strong", null, count), " 项"), /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-sel-hint-ids", title: selected.join("、") }, preview.map((id) => /* @__PURE__ */ import_react19.default.createElement("code", { key: id }, "@", id)), count > preview.length ? /* @__PURE__ */ import_react19.default.createElement("span", null, "…") : null), /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-sel-hint-tip" }, "AI 只改选中的对象"), /* @__PURE__ */ import_react19.default.createElement("span", { className: "vwb-sel-hint-actions" }, /* @__PURE__ */ import_react19.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary vwb-btn--xs",
      onClick: () => onAsk?.(),
      title: "把焦点放到对话坞输入框；引用标签已经挂在坞上方"
    },
    /* @__PURE__ */ import_react19.default.createElement(Icon, { name: "spark", size: 11 }),
    "@ 发给 AI"
  ), /* @__PURE__ */ import_react19.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--xs", onClick: () => onClear?.() }, "取消选择")));
}

// client-src/components/RearProgress.jsx
var import_react20 = __toESM(require("react"), 1);

// client-src/pages/StagePage.jsx
var UI_STAGES = [
  { key: "topic", chat: "topic", label: "选题", hint: "标准对话流：AI 给选题卡，你点「定题」才往下走" },
  { key: "script", chat: "script", label: "口播稿", hint: "每句一张卡；选中 @ 给 AI，只改这几句" },
  { key: "storyboard", chat: "storyboard", label: "分镜", hint: "每镜一张卡；画面 = picture，口播 = say，素材缺失标「新画面」" },
  { key: "preview", chat: "preview", label: "分镜预览", hint: "逐镜卡：样帧 / 口播 / 字幕 / 时长" },
  { key: "produce", chat: "produce", label: "出片", hint: "配音 → 时间线 → 画面 → 合成" },
  { key: "final", chat: "produce", label: "成片确认", hint: "成片通过 → 归档；只有人点才生效" }
];
var STAGE_TASK = {
  topic: "和 AI 聊出选题卡，满意后点「定题」",
  script: "逐句看口播，要改就选中句子让 AI 改；满意后点「口播定稿」",
  storyboard: "逐镜看画面与口播对应；满意后点「分镜定稿」",
  preview: "逐镜看样帧，一镜一镜点通过；全过后点「预览通过」",
  produce: "配音 → 时间线 → 画面 → 合成，跑完去成片确认",
  final: "看成片和质检，没问题点「成片通过」"
};
var GATE_OF_STAGE = { topic: "topic", script: "script", storyboard: "storyboard", preview: "preview", final: "film" };
var GATE_DEFS = [
  { key: "topic", label: "定题", stateId: "brief", chatKey: "topic" },
  { key: "script", label: "口播定稿", stateId: "copy", chatKey: "script" },
  { key: "storyboard", label: "分镜定稿", stateId: "storyboard", chatKey: "storyboard" },
  { key: "preview", label: "预览通过", stateId: "", chatKey: "preview", preview: true },
  { key: "film", label: "成片通过", stateId: "qc", chatKey: "produce" }
];
function gateStateOf(passed, status, isPreview) {
  if (passed) return "done";
  if (isPreview) return "waiting";
  if (status === "awaiting_confirm") return "needs_review";
  if (status === "active") return "running";
  if (status === "rejected") return "failed";
  return "todo";
}
var STAGE_BY_KEY = UI_STAGES.reduce((acc, item) => {
  acc[item.key] = item;
  return acc;
}, {});
var TOPIC_LABEL = {
  title: "标题",
  audience: "受众",
  hook: "钩子",
  claim: "论点",
  structure: "结构",
  app: "片尾 App",
  style: "语言风格"
};
function deriveUiStage(project) {
  const next = project?.nextStage?.id ?? "";
  if (next === "brief") return "topic";
  if (next === "copy") return "script";
  if (next === "storyboard") return "storyboard";
  if (next === "asset-spec" || next === "scaffold") return "preview";
  if (["voice", "timeline", "compose", "contact-sheet", "render", "mux", "qc"].includes(next)) {
    return "produce";
  }
  return "final";
}
function messageOf4(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function RefCard({ item, index, stage, version, selected, onSelect, onInlineSave }) {
  const kind = stage === "storyboard" || stage === "preview" ? "shot" : stage === "topic" ? "field" : "line";
  const label = kind === "field" ? TOPIC_LABEL[item.id] ?? item.label ?? item.id : item.label ?? item.id;
  const silent = Number(item.silent);
  const [editing, setEditing] = import_react21.default.useState(false);
  const [draft, setDraft] = import_react21.default.useState(String(item.text ?? ""));
  const [saving, setSaving] = import_react21.default.useState(false);
  const [saveError, setSaveError] = import_react21.default.useState("");
  import_react21.default.useEffect(() => {
    setDraft(String(item.text ?? ""));
  }, [item.text]);
  const kindAllowsEdit = Boolean(onInlineSave) && (stage === "script" && kind === "line" || stage === "storyboard" && kind === "shot");
  const editLabel = kind === "shot" ? "改画面" : "改字";
  const editAria = kind === "shot" ? "内联改画面" : "内联改字";
  const lineProblems = Array.isArray(item.problems) ? item.problems : [];
  const assetText = String(item.asset ?? "").trim();
  const needsNewAsset = kind === "shot" && (assetText === "" || /^(demo-|new-)/i.test(assetText));
  const shotSeconds = Number(item.seconds);
  const commit = async () => {
    setSaving(true);
    setSaveError("");
    try {
      const result = await onInlineSave(item, draft, kind === "shot" ? "storyboard" : "script");
      if (result?.ok) {
        setEditing(false);
      } else {
        setSaveError((result?.problems ?? []).join("；") || result?.error || "保存失败");
      }
    } finally {
      setSaving(false);
    }
  };
  return /* @__PURE__ */ import_react21.default.createElement(
    "article",
    {
      className: "vwb-ref-card",
      "data-vwb-ref": item.id,
      "data-kind": kind,
      "data-selected": selected ? "true" : "false",
      "data-stage": stage,
      "data-needs-review": kind === "shot" && item.needsReview ? "true" : "false",
      "data-problem": lineProblems.length > 0 ? "true" : "false",
      role: "option",
      "aria-selected": selected,
      tabIndex: 0,
      onClick: (event) => onSelect(event, item, index),
      onKeyDown: (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onSelect(event, item, index);
        }
      }
    },
    /* @__PURE__ */ import_react21.default.createElement("header", { className: "vwb-ref-card-head" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-no", "aria-hidden": "true" }, String(index + 1).padStart(2, "0")), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-title" }, label), silent > 0 ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-chip" }, "静音 ", silent, " s") : null, kind === "shot" && item.needsReview ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-chip vwb-chip--need", title: "上游改过引用这一镜的口播句（命中才标黄）" }, "需重看") : null, needsNewAsset ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-chip vwb-chip--warn", title: "素材为空或 demo-/new- 前缀：这一镜的素材还没做" }, "需新做素材") : null, item.version && item.version !== version ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-version vwb-mono", title: "这一条的版本和整份不同" }, item.version) : null, /* @__PURE__ */ import_react21.default.createElement("code", { className: "vwb-ref-card-id" }, "@", item.id)),
    editing ? /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-inline-edit", onClick: (event) => event.stopPropagation() }, /* @__PURE__ */ import_react21.default.createElement(
      "textarea",
      {
        className: "vwb-textarea",
        rows: 3,
        value: draft,
        onChange: (event) => setDraft(event.target.value),
        "aria-label": editAria
      }
    ), /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-inline-actions" }, /* @__PURE__ */ import_react21.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--xs", onClick: commit, disabled: saving }, saving ? "保存中…" : "保存"), /* @__PURE__ */ import_react21.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--xs",
        onClick: () => {
          setEditing(false);
          setDraft(String(item.text ?? ""));
          setSaveError("");
        },
        disabled: saving
      },
      "取消"
    ), saveError ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-inline-error" }, saveError) : null), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted vwb-inline-note" }, "保存走 POST /chat/apply：服务端校验 before 与当前文本一致，成功才生成新版本。")) : kind === "shot" ? /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, item.sayChanged ? /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-ref-card-say vwb-ref-card-say--changed" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-tag" }, "口播已变"), /* @__PURE__ */ import_react21.default.createElement("s", { className: "vwb-muted" }, item.sayOld), /* @__PURE__ */ import_react21.default.createElement("span", null, " → ", item.say)) : /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-ref-card-say" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-tag" }, "口播"), item.say || /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted" }, "（这一镜没有口播句）")), /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-ref-card-text" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-tag" }, "画面"), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-picture" }, item.text || /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted" }, "（还没有画面描述）"))), /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-ref-card-meta" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-tag" }, "素材"), assetText ? /* @__PURE__ */ import_react21.default.createElement("code", null, assetText) : /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted" }, "（缺，需新做）"), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-tag" }, "时长"), Number.isFinite(shotSeconds) && shotSeconds > 0 ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-mono" }, shotSeconds, " s") : /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted" }, "（接口没给）"))) : /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-ref-card-text" }, item.text || /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted" }, "（空，等 AI 或你补）"), kind === "line" && silent <= 0 && Number.isFinite(Number(item.seconds)) && Number(item.seconds) > 0 ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-est", title: "服务端 core S02 checkCopy 的逐句估时（前端不自算）" }, " ", "≈ ", Number(item.seconds).toFixed(1), " s") : null, lineProblems.length > 0 ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-inline-error" }, " ", lineProblems.join("；")) : null),
    kindAllowsEdit && !editing ? /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-inline-open" }, /* @__PURE__ */ import_react21.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--xs",
        onClick: (event) => {
          event.stopPropagation();
          setEditing(true);
        },
        title: kind === "shot" ? "直接改这一镜的画面描述，保存走 /chat/apply（服务端再校验一次）" : "直接改这一句，保存走 /chat/apply（服务端再校验一次）"
      },
      editLabel
    )) : null
  );
}
function PreviewPanel({ slug, items, progress, busyKey, onPass, onReject, onWithdraw, onAskAi, onFrameReady, pushToast }) {
  const derived = derivePreviewProgress(progress);
  const [rejecting, setRejecting] = (0, import_react21.useState)("");
  const [rejectNote, setRejectNote] = (0, import_react21.useState)("");
  const [frameBusy, setFrameBusy] = (0, import_react21.useState)("");
  const [frameError, setFrameError] = (0, import_react21.useState)({});
  const [frameNote, setFrameNote] = (0, import_react21.useState)({});
  const [frameEstimated, setFrameEstimated] = (0, import_react21.useState)({});
  const generateFrame = (0, import_react21.useCallback)(
    async (item) => {
      if (!slug || !item || frameBusy) return;
      setFrameBusy(item.id);
      setFrameError((previous) => ({ ...previous, [item.id]: "" }));
      setFrameNote((previous) => ({ ...previous, [item.id]: "" }));
      try {
        const result = await renderPreviewFrame(slug, item.id);
        if (result?.frameRel) {
          if (result.estimated === true) setFrameEstimated((previous) => ({ ...previous, [item.id]: true }));
          pushToast?.(`已生成 @${item.id} 样帧：${result.message ?? result.frameRel}`, "ok");
          onFrameReady?.(result);
        } else {
          setFrameNote((previous) => ({ ...previous, [item.id]: result?.message ?? "已入队，等渲完再刷新。" }));
          onFrameReady?.(result);
        }
      } catch (cause) {
        setFrameError((previous) => ({ ...previous, [item.id]: messageOf4(cause) }));
      } finally {
        setFrameBusy("");
      }
    },
    [frameBusy, onFrameReady, pushToast, slug]
  );
  const submitReject = (0, import_react21.useCallback)(
    async (item) => {
      await onReject?.(item, rejectNote.trim());
      setRejecting("");
      setRejectNote("");
    },
    [onReject, rejectNote]
  );
  return /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-preview-page" }, /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-estbar", "data-tone": derived.allPassed ? "ok" : "progress", "aria-label": "逐镜预览进度" }, /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-estbar-head" }, /* @__PURE__ */ import_react21.default.createElement("span", null, "逐镜通过"), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-mono vwb-preview-count" }, derived.label), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted" }, derived.total === 0 ? "还没有分镜：先去「分镜」页产出分镜" : derived.allPassed ? "✓ 全部通过，可以点「预览通过」" : `还差 ${derived.pending} 镜，全部通过后「预览通过」才可点`)), /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-estbar-track" }, /* @__PURE__ */ import_react21.default.createElement(
    "div",
    {
      className: "vwb-estbar-fill",
      style: { width: (derived.total ? Math.round(derived.passed / derived.total * 100) : 0) + "%" }
    }
  ))), /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-v2-grid", role: "list", "aria-label": "逐镜检查" }, items.map((item, index) => {
    const shot = progress?.shots?.[item.id] ?? null;
    const state2 = shot?.ok === true ? "pass" : shot?.ok === false ? "reject" : "pending";
    const reason = state2 === "reject" ? String(shot?.note ?? "").trim() : "";
    const caption = shotSayLabel(item).silent ? "（静音）" : String(item.say ?? "").replace(/[|^]/g, "").trim();
    const busy = busyKey === item.id;
    return /* @__PURE__ */ import_react21.default.createElement("article", { className: "vwb-ref-card vwb-preview-card", "data-state": state2, "data-vwb-ref": item.id, key: item.id }, /* @__PURE__ */ import_react21.default.createElement("header", { className: "vwb-ref-card-head" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-no" }, String(index + 1).padStart(2, "0")), /* @__PURE__ */ import_react21.default.createElement("code", { className: "vwb-ref-card-id" }, "@", item.id), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-chip " + (state2 === "pass" ? "vwb-chip--ok" : state2 === "reject" ? "vwb-chip--warn" : "") }, state2 === "pass" ? "已通过 ✓" : shotStateLabel(shot)), item.id === "tag" ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-chip" }, "片尾 Tag") : null, frameEstimated[item.id] ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-chip vwb-chip--warn" }, "估算位置") : null, Number(item.seconds) > 0 ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted" }, Number(item.seconds).toFixed(1), " s") : null), item.frameRel ? /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement("figure", { className: "vwb-preview-frame", "data-has-frame": "true" }, /* @__PURE__ */ import_react21.default.createElement(
      "img",
      {
        className: "vwb-preview-frame-img",
        src: mediaUrl(slug, item.frameRel),
        alt: `${item.id} 的关键帧 / 样帧`,
        title: item.frameRel,
        loading: "lazy"
      }
    ), frameNote[item.id] ? /* @__PURE__ */ import_react21.default.createElement("figcaption", { className: "vwb-muted vwb-preview-frame-note" }, frameNote[item.id]) : null)) : /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-preview-frame", "data-empty": "true" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-preview-frame-empty" }, "未生成样帧"), /* @__PURE__ */ import_react21.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--xs",
        disabled: frameBusy === item.id,
        onClick: () => generateFrame(item),
        "aria-label": `生成 @${item.id} 的样帧`,
        title: "Host 先试逐镜渲染（render-shots.mjs）；没有 shots.json 就从已渲成片抽一帧，否则入现有渲染队列整片渲一帧"
      },
      frameBusy === item.id ? "生成中…" : "生成样帧"
    ), frameError[item.id] ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-inline-error" }, frameError[item.id]) : null, !frameError[item.id] && frameNote[item.id] ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted vwb-preview-frame-note" }, frameNote[item.id]) : null), /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-ref-card-say" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-tag" }, "口播"), shotSayLabel(item).text), /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-ref-card-text" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-tag" }, "画面"), item.text || "（无画面描述）"), caption && caption !== String(shotSayLabel(item).text ?? "").trim() ? /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-ref-card-meta" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-tag" }, "字幕"), caption) : null, state2 === "reject" ? /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-preview-reason" }, /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-ref-card-tag" }, "要改原因"), reason || "（没写原因，点「@ 给 AI 改」补一句哪里不对）") : null, rejecting === item.id ? /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-inline-edit" }, /* @__PURE__ */ import_react21.default.createElement(
      "textarea",
      {
        className: "vwb-textarea",
        rows: 2,
        placeholder: "哪里不对？写清楚（会存进 preview-state，并一起交给 AI）",
        value: rejectNote,
        onChange: (event) => setRejectNote(event.target.value),
        autoFocus: true
      }
    ), /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-inline-actions" }, /* @__PURE__ */ import_react21.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--xs vwb-btn--primary", disabled: busy, onClick: () => submitReject(item) }, "提交要改"), /* @__PURE__ */ import_react21.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--xs", onClick: () => setRejecting("") }, "取消"))) : /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-inline-actions" }, state2 === "pass" ? /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--xs", disabled: busy, onClick: () => onWithdraw?.(item) }, "撤回")) : state2 === "reject" ? /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--xs", disabled: busy, onClick: () => onPass?.(item) }, "重新通过"), /* @__PURE__ */ import_react21.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--xs",
        onClick: () => onAskAi?.(item),
        title: "把这一镜放进对话坞引用（@id），直接在下面说要改什么"
      },
      "@ 给 AI 改"
    )) : /* @__PURE__ */ import_react21.default.createElement(import_react21.default.Fragment, null, /* @__PURE__ */ import_react21.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--xs", disabled: busy, onClick: () => onPass?.(item) }, "通过"), /* @__PURE__ */ import_react21.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--xs",
        disabled: busy,
        onClick: () => {
          setRejecting(item.id);
          setRejectNote("");
        }
      },
      "要改"
    ))));
  })));
}
function EstimateBar({ metrics }) {
  const total = Number(metrics?.estimatedSeconds ?? 0);
  const maxSec = Number(metrics?.maxSec ?? 90);
  const tone = total <= maxSec ? "ok" : "over";
  const ratio = Math.min(100, Math.round(total / Math.max(1, maxSec) * 100));
  return /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-estbar", "data-tone": tone, "aria-label": "总估时" }, /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-estbar-head" }, /* @__PURE__ */ import_react21.default.createElement("span", null, "总估时"), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-mono" }, total.toFixed(1), " s / ", maxSec, " s"), /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted" }, tone === "ok" ? "✓ 在上限内" : "超过上限，需要删句")), /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-estbar-track" }, /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-estbar-fill", style: { width: ratio + "%" } })));
}
function StagePage({ slug, pushToast, onNavigate, onProjectUpdated }) {
  const [uiStage, setUiStage] = (0, import_react21.useState)("script");
  const [chat, setChat] = (0, import_react21.useState)(null);
  const [project, setProject] = (0, import_react21.useState)(null);
  const [history, setHistory] = (0, import_react21.useState)([]);
  const [progress, setProgress] = (0, import_react21.useState)(null);
  const [progressError, setProgressError] = (0, import_react21.useState)("");
  const [previewBusyKey, setPreviewBusyKey] = (0, import_react21.useState)("");
  const [previewConfirmed, setPreviewConfirmed] = (0, import_react21.useState)(false);
  const [selected, setSelected] = (0, import_react21.useState)([]);
  const [versions, setVersions] = (0, import_react21.useState)(null);
  const [loading, setLoading] = (0, import_react21.useState)(true);
  const [refreshing, setRefreshing] = (0, import_react21.useState)(false);
  const [error, setError] = (0, import_react21.useState)("");
  const [gateBusy, setGateBusy] = (0, import_react21.useState)("");
  const [restoring, setRestoring] = (0, import_react21.useState)(false);
  const [focusToken, setFocusToken] = (0, import_react21.useState)(0);
  const [dragBox, setDragBox] = (0, import_react21.useState)(null);
  const [collapsedSegments, setCollapsedSegments] = (0, import_react21.useState)({});
  const [historyShots, setHistoryShots] = (0, import_react21.useState)({ ids: [], source: "", stage: "", version: "" });
  const [historyShotTick, setHistoryShotTick] = (0, import_react21.useState)(0);
  const canvasRef = (0, import_react21.useRef)(null);
  const v2PageRef = (0, import_react21.useRef)(null);
  const dragRef = (0, import_react21.useRef)(null);
  const lastIndexRef = (0, import_react21.useRef)(null);
  const bootedFor = (0, import_react21.useRef)("");
  const selectionTimer = (0, import_react21.useRef)(0);
  const stageDef = STAGE_BY_KEY[uiStage] ?? UI_STAGES[1];
  const chatStage = stageDef.chat;
  const refs = chat?.refs ?? {};
  const items = Array.isArray(refs.items) ? refs.items : [];
  const chatStages = chat?.stages ?? {};
  const chatGates = chat?.gates ?? {};
  const currentVersion = refs.source ?? null;
  const lastPatch = chat?.lastPatch ?? refs.lastPatch ?? null;
  const patchShotIds = Array.isArray(lastPatch?.affectedShots) ? lastPatch.affectedShots.map(String) : [];
  const historyShotIds = Array.isArray(historyShots.ids) ? historyShots.ids : [];
  const affectedShots = patchShotIds.length > 0 ? patchShotIds : historyShotIds;
  const affectedSource = patchShotIds.length > 0 ? "lastPatch" : historyShotIds.length > 0 ? `history:${historyShots.stage}` : "none";
  const needsReview = (id) => affectedShots.includes(String(id));
  const storyboardNeedCount = countNeedsReview(items.map((item) => ({ ...item, needsReview: needsReview(item.id) })));
  const renderSegments = (0, import_react21.useMemo)(() => {
    const given = Array.isArray(refs.sections) ? refs.sections : [];
    if (given.length > 0) {
      return given.map((segment) => ({
        name: segment.name ?? "段",
        ids: Array.isArray(segment.ids) ? segment.ids.map(String) : [],
        seconds: Number(segment.seconds ?? 0)
      }));
    }
    return [{ name: "全稿", ids: items.map((item) => item.id), seconds: Number(refs.metrics?.estimatedSeconds ?? 0) }];
  }, [items, refs.metrics, refs.sections]);
  const toggleSegment = (0, import_react21.useCallback)((name) => {
    setCollapsedSegments((previous) => ({ ...previous, [name]: !previous[name] }));
  }, []);
  (0, import_react21.useEffect)(() => {
    const fit = () => {
      const page = v2PageRef.current;
      if (!page) return;
      for (let node = page.parentElement; node; node = node.parentElement) {
        if (node.scrollTop > 0) node.scrollTop = 0;
      }
      const top = Math.max(0, page.getBoundingClientRect().top);
      const height = Math.max(420, window.innerHeight - top - 12);
      page.style.height = `${height}px`;
    };
    fit();
    const raf = requestAnimationFrame(fit);
    window.addEventListener("resize", fit);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", fit);
    };
  }, [uiStage, loading, project?.slug]);
  (0, import_react21.useEffect)(() => {
    if (!slug) return void 0;
    let alive = true;
    const readLatest = (data, stageKey) => {
      const messages = Array.isArray(data?.messages) ? data.messages : [];
      const adopted = messages.filter((entry) => entry?.kind === "patch-adopted");
      const last = adopted[adopted.length - 1] ?? null;
      if (!last) return null;
      return {
        stage: stageKey,
        at: String(last.at ?? ""),
        ids: Array.isArray(last.meta?.affectedShots) ? last.meta.affectedShots.map(String) : [],
        version: String(last.meta?.version ?? "")
      };
    };
    Promise.all([
      getChatHistory(slug, "script").catch(() => null),
      getChatHistory(slug, "storyboard").catch(() => null)
    ]).then(([scriptHistory, boardHistory]) => {
      if (!alive) return;
      const candidates = [readLatest(scriptHistory, "script"), readLatest(boardHistory, "storyboard")].filter(
        (entry) => entry && entry.ids.length > 0
      );
      candidates.sort((a, b) => String(a.at).localeCompare(String(b.at)));
      const latest = candidates[candidates.length - 1] ?? null;
      setHistoryShots(latest ?? { ids: [], source: "", stage: "", version: "" });
    });
    return () => {
      alive = false;
    };
  }, [slug, historyShotTick]);
  const loadStageData = (0, import_react21.useCallback)(
    async (nextUi, options = {}) => {
      if (!slug) return;
      const def = STAGE_BY_KEY[nextUi] ?? UI_STAGES[1];
      if (options.silent) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const wantsBoard = def.chat === "storyboard" || def.chat === "preview";
        const [chatData, detail, progressData, boardData] = await Promise.all([
          getChat(slug, def.chat),
          options.detail ? Promise.resolve(options.detail) : getProject(slug),
          // ④预览进度单独读：读不到也不该整页崩（按钮会禁用并提示重试）。
          getChatProgress(slug).catch((cause) => ({ __error: messageOf4(cause) })),
          // 旧 Host 的 refs.items 只有 key/口播/画面：这里用现成的 GET /projects/<slug>/storyboard
          // （同一份 storyboard.json 的 rows）补 seconds/asset/say，不另算、不编新接口。
          wantsBoard ? getStoryboard(slug).catch(() => null) : Promise.resolve(null)
        ]);
        setProject(detail?.project ?? null);
        setHistory(Array.isArray(detail?.history) ? detail.history : []);
        if (progressData?.__error) {
          setProgress(null);
          setProgressError(progressData.__error);
        } else {
          setProgress(progressData ?? null);
          setProgressError("");
        }
        onProjectUpdated?.(detail?.project);
        let nextItems = Array.isArray(chatData?.refs?.items) ? chatData.refs.items : [];
        const boardRows = Array.isArray(boardData?.storyboard?.rows) ? boardData.storyboard.rows : [];
        if (boardRows.length > 0) {
          const byScene = new Map(
            boardRows.map((row) => [String(row.scene ?? row.key ?? "").trim(), row])
          );
          nextItems = nextItems.map((item) => {
            const row = byScene.get(String(item.id ?? "").trim());
            if (!row) return item;
            return {
              ...item,
              // 旧 Host 的 refs.items 没有 seconds/say：这里用 storyboard rows 现成的字段补上
              // （同一份 storyboard.json，不是另算），保证镜卡能显示 key/口播句/画面/素材/时长。
              seconds: item.seconds ?? row.seconds ?? null,
              asset: item.asset || String(row.asset ?? ""),
              say: item.say || String(row.copy ?? row.say ?? row.text ?? "")
            };
          });
        }
        setChat(
          nextItems === (chatData?.refs?.items ?? null) ? chatData : { ...chatData, refs: { ...chatData?.refs ?? {}, items: nextItems } }
        );
        setPreviewConfirmed(chatData?.previewConfirmed === true);
        const ids = new Set(nextItems.map((item) => item.id));
        if (options.clearSelection) {
          setSelected([]);
        } else {
          setSelected((previous) => {
            const source = options.keepSelection ? previous : chatData?.refs?.selection ?? chatData?.selection ?? [];
            return Array.isArray(source) ? source.filter((id) => ids.has(id)) : [];
          });
        }
      } catch (cause) {
        setError(messageOf4(cause));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [onProjectUpdated, slug]
  );
  const boot = (0, import_react21.useCallback)(async () => {
    setLoading(true);
    setError("");
    try {
      const detail = await getProject(slug);
      const saved = await getChat(slug, "").catch(() => null);
      const initialUi = saved?.savedStage && STAGE_BY_KEY[saved.savedStage] ? saved.savedStage : deriveUiStage(detail.project);
      setUiStage(initialUi);
      await loadStageData(initialUi, { silent: true, detail });
    } catch (cause) {
      setError(messageOf4(cause));
      setLoading(false);
    }
  }, [loadStageData, slug]);
  (0, import_react21.useEffect)(() => {
    if (!slug || bootedFor.current === slug) return;
    bootedFor.current = slug;
    boot();
  }, [boot, slug]);
  (0, import_react21.useEffect)(() => {
    if (!slug) return;
    let alive = true;
    getVersions(slug).then((data) => {
      if (alive) setVersions(data ?? null);
    }).catch(() => {
      if (alive) setVersions(null);
    });
    return () => {
      alive = false;
    };
  }, [slug]);
  (0, import_react21.useEffect)(() => {
    if (!chat || !slug) return void 0;
    window.clearTimeout(selectionTimer.current);
    selectionTimer.current = window.setTimeout(() => {
      saveChatState(slug, { stage: chatStage, selected }).catch(() => {
      });
    }, 350);
    return () => window.clearTimeout(selectionTimer.current);
  }, [chat, chatStage, selected, slug]);
  const saveInline = (0, import_react21.useCallback)(
    async (item, after, nextStage = "script") => {
      if (!slug || !item) return { ok: false, problems: ["没有项目或对象"] };
      if (String(after) === String(item.text ?? "")) return { ok: true };
      const why = nextStage === "storyboard" ? "内联改画面" : "内联改字";
      try {
        const data = await applyChatPatches(slug, {
          stage: nextStage,
          selected: [item.id],
          patches: [{ id: item.id, before: String(item.text ?? ""), after: String(after), why }]
        });
        await loadStageData(uiStage, { silent: true, keepSelection: true });
        setHistoryShotTick((tick) => tick + 1);
        const lineProblems = Array.isArray(data?.copy?.problems) ? data.copy.problems.filter((problem) => problem.key === item.id) : [];
        if (lineProblems.length > 0) {
          pushToast?.(
            `${item.id}：${lineProblems.map((problem) => problem.message).join("；")}`,
            "warn"
          );
        } else {
          pushToast?.(`已保存 ${item.id}（${why}）：新版本 ${data?.version ?? ""}`, "ok");
        }
        return { ok: true, version: data?.version, problems: lineProblems.map((problem) => problem.message) };
      } catch (cause) {
        return { ok: false, problems: [messageOf4(cause)] };
      }
    },
    [loadStageData, pushToast, slug, uiStage]
  );
  const markShot = (0, import_react21.useCallback)(
    async (item, ok, note = "") => {
      if (!slug || !item || previewBusyKey) return;
      setPreviewBusyKey(item.id);
      try {
        const next = await markChatPreviewShot(slug, { key: item.id, ok, note });
        setProgress(next ?? null);
        if (!ok) setPreviewConfirmed(false);
        pushToast?.(ok ? `已通过 @${item.id}` : `已标记 @${item.id} 要改${note ? `：${note}` : ""}`, ok ? "ok" : "warn");
        await loadStageData(uiStage, { silent: true, keepSelection: true });
        setPreviewBusyKey("");
      } catch (cause) {
        pushToast?.(`逐镜${ok ? "通过" : "要改"}失败：${messageOf4(cause)}`, "bad");
        setPreviewBusyKey("");
      }
    },
    [loadStageData, previewBusyKey, pushToast, slug, uiStage]
  );
  const withdrawShot = (0, import_react21.useCallback)(
    async (item) => {
      if (!slug || !item || previewBusyKey) return;
      setPreviewBusyKey(item.id);
      try {
        const next = await markChatPreviewShot(slug, { key: item.id, withdraw: true });
        setProgress(next ?? null);
        setPreviewConfirmed(false);
        pushToast?.(`已撤回 @${item.id}：回到待看`, "ok");
        await loadStageData(uiStage, { silent: true, keepSelection: true });
      } catch (cause) {
        pushToast?.(`撤回失败：${messageOf4(cause)}`, "bad");
      } finally {
        setPreviewBusyKey("");
      }
    },
    [loadStageData, previewBusyKey, pushToast, slug, uiStage]
  );
  const askAiForShot = (0, import_react21.useCallback)(
    (item) => {
      setSelected([item.id]);
      setFocusToken((token) => token + 1);
      pushToast?.(`已把 @${item.id} 放进引用：直接在对话坞说要改哪里`, "ok");
    },
    [pushToast]
  );
  const refreshAfterFrame = (0, import_react21.useCallback)(() => {
    loadStageData(uiStage, { silent: true, keepSelection: true });
  }, [loadStageData, uiStage]);
  const switchStage = (0, import_react21.useCallback)(
    (next) => {
      if (!STAGE_BY_KEY[next] || next === uiStage) return;
      setUiStage(next);
      setSelected([]);
      setCollapsedSegments({});
      lastIndexRef.current = null;
      const def = STAGE_BY_KEY[next];
      saveChatState(slug, { stage: def.chat, selected: [] }).catch(() => {
      });
      loadStageData(next, { silent: true, clearSelection: true });
    },
    [loadStageData, slug, uiStage]
  );
  const refresh = (0, import_react21.useCallback)(
    (options = {}) => loadStageData(uiStage, { silent: true, keepSelection: true, ...options }),
    [loadStageData, uiStage]
  );
  const reloadVersions = (0, import_react21.useCallback)(() => {
    getVersions(slug).then((data) => setVersions(data ?? null)).catch(() => setVersions(null));
  }, [slug]);
  const handleSelect = (0, import_react21.useCallback)(
    (event, item, index) => {
      const additive = Boolean(event.metaKey || event.ctrlKey);
      if (event.shiftKey && lastIndexRef.current !== null) {
        const from = Math.min(lastIndexRef.current, index);
        const to = Math.max(lastIndexRef.current, index);
        setSelected(items.slice(from, to + 1).map((entry) => entry.id));
        return;
      }
      lastIndexRef.current = index;
      setSelected((previous) => {
        if (additive) {
          return previous.includes(item.id) ? previous.filter((id) => id !== item.id) : [...previous, item.id];
        }
        return [item.id];
      });
    },
    [items]
  );
  const removeSelected = (0, import_react21.useCallback)((id) => {
    setSelected((previous) => previous.filter((entry) => entry !== id));
  }, []);
  const onCanvasPointerDown = (0, import_react21.useCallback)((event) => {
    if (event.button !== 0) return;
    const target = event.target;
    if (!target || typeof target.closest !== "function") return;
    if (target.closest("[data-vwb-ref]") || target.closest("button, a, input, textarea")) return;
    const container = canvasRef.current;
    if (!container || !container.contains(target)) return;
    dragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      additive: Boolean(event.metaKey || event.ctrlKey),
      active: false
    };
    try {
      container.setPointerCapture(event.pointerId);
    } catch {
    }
  }, []);
  const onCanvasPointerMove = (0, import_react21.useCallback)((event) => {
    const drag = dragRef.current;
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.active && Math.hypot(dx, dy) < 5) return;
    drag.active = true;
    setDragBox({
      left: Math.min(drag.startX, event.clientX),
      top: Math.min(drag.startY, event.clientY),
      width: Math.abs(dx),
      height: Math.abs(dy)
    });
  }, []);
  const onCanvasPointerUp = (0, import_react21.useCallback)((event) => {
    const drag = dragRef.current;
    dragRef.current = null;
    setDragBox(null);
    if (!drag) return;
    const dx = event.clientX - drag.startX;
    const dy = event.clientY - drag.startY;
    if (!drag.active || Math.hypot(dx, dy) < 6) {
      if (!drag.additive) setSelected([]);
      lastIndexRef.current = null;
      return;
    }
    const box = {
      left: Math.min(drag.startX, event.clientX),
      right: Math.max(drag.startX, event.clientX),
      top: Math.min(drag.startY, event.clientY),
      bottom: Math.max(drag.startY, event.clientY)
    };
    const container = canvasRef.current;
    const nodes = container ? Array.from(container.querySelectorAll("[data-vwb-ref]")) : [];
    const hits = [];
    for (const node of nodes) {
      const rect = node.getBoundingClientRect();
      const overlaps = rect.right >= box.left && rect.left <= box.right && rect.bottom >= box.top && rect.top <= box.bottom;
      if (overlaps) hits.push(node.getAttribute("data-vwb-ref"));
    }
    setSelected(
      (previous) => drag.additive ? Array.from(/* @__PURE__ */ new Set([...previous, ...hits])) : hits
    );
    lastIndexRef.current = null;
  }, []);
  const onCanvasPointerCancel = (0, import_react21.useCallback)(() => {
    dragRef.current = null;
    setDragBox(null);
  }, []);
  const approveGate = (0, import_react21.useCallback)(
    async (gate) => {
      if (!gate?.stateId || gateBusy) return;
      setGateBusy(gate.id);
      try {
        const result = await approveStage(slug, gate.stateId, "");
        if (result?.project) {
          setProject(result.project);
          setHistory(result.history ?? []);
          onProjectUpdated?.(result.project);
        }
        pushToast?.(
          `已通过「${gate.label}」：${gate.stateId} 记为已定。这一步只有你点了才会调 approve，AI 不能代点。`,
          "ok"
        );
        await loadStageData(uiStage, { silent: true, keepSelection: true });
      } catch (cause) {
        pushToast?.(`通过失败：${messageOf4(cause)}`, "bad");
      } finally {
        setGateBusy("");
      }
    },
    [gateBusy, loadStageData, onProjectUpdated, pushToast, slug, uiStage]
  );
  const passPreview = (0, import_react21.useCallback)(async () => {
    const summary = progress ? `${progress.passed}/${progress.total} 逐镜全过` : "逐镜全过";
    if (!progress?.allPassed) return;
    try {
      await saveChatState(slug, { previewConfirmed: true });
      setPreviewConfirmed(true);
      pushToast?.(`预览通过（${summary}）：关卡已确认，进入出片。出片接口会再检查一次逐镜状态。`, "ok");
      switchStage("produce");
    } catch (cause) {
      pushToast?.(`记录「预览通过」失败：${messageOf4(cause)}`, "bad");
    }
  }, [progress, pushToast, slug, switchStage]);
  const restoreStageId = uiStage === "topic" ? "brief" : uiStage === "script" ? "copy" : uiStage === "storyboard" || uiStage === "preview" ? "storyboard" : "";
  const versionStage = restoreStageId ? (versions?.stages ?? []).find((stage) => stage.id === restoreStageId) ?? null : null;
  const previousVersion = (0, import_react21.useMemo)(() => {
    if (!versionStage || !Array.isArray(versionStage.versions)) return null;
    const index = versionStage.versions.findIndex((item) => item.id === versionStage.current);
    if (index < 0) return null;
    return versionStage.versions[index + 1] ?? null;
  }, [versionStage]);
  const restoreVersion = (0, import_react21.useCallback)(async () => {
    if (!versionStage || !previousVersion || restoring) return;
    setRestoring(true);
    try {
      await setCurrentVersion(slug, versionStage.id, previousVersion.id);
      pushToast?.(
        `已把「${stageDef.label}」恢复到 ${previousVersion.id}（只挪版本指针，旧文件不删）`,
        "ok"
      );
      await loadStageData(uiStage, { silent: true, keepSelection: true });
      reloadVersions();
    } catch (cause) {
      pushToast?.(`恢复失败：${messageOf4(cause)}`, "bad");
    } finally {
      setRestoring(false);
    }
  }, [
    loadStageData,
    previousVersion,
    pushToast,
    reloadVersions,
    restoring,
    slug,
    stageDef.label,
    uiStage,
    versionStage
  ]);
  const projectStages = project?.stages ?? [];
  const barStages = (0, import_react21.useMemo)(() => {
    const findStage = (id) => projectStages.find((stage) => stage.id === id) ?? null;
    const qc = findStage("qc");
    const qcStatus = qc ? qc.state === "done" ? "passed" : qc.state === "needs_review" ? "awaiting_confirm" : qc.state === "failed" ? "rejected" : qc.state === "running" ? "active" : "open" : "open";
    return UI_STAGES.map((def) => {
      if (def.key === "final") {
        return {
          key: def.key,
          label: def.label,
          hint: def.hint,
          status: chatGates.film ? "passed" : qcStatus,
          version: qc?.version ?? null
        };
      }
      const state2 = chatStages[def.key];
      return {
        key: def.key,
        label: def.label,
        hint: def.hint,
        status: state2?.status ?? "open",
        version: state2?.version ?? null
      };
    });
  }, [chatGates.film, chatStages, projectStages]);
  const gates = (0, import_react21.useMemo)(
    () => GATE_DEFS.map((def) => {
      const stationState = chatStages?.[def.chatKey] ?? null;
      const previewOk = previewConfirmed && progress?.allPassed === true;
      const passed = def.preview ? previewOk : chatGates?.[def.key] === true;
      const state2 = def.preview ? previewOk ? "done" : progress?.allPassed ? "needs_review" : "waiting" : gateStateOf(passed, stationState?.status, false);
      return {
        id: def.key,
        key: def.key,
        label: def.label,
        stateId: def.stateId,
        state: state2,
        version: stationState?.version ?? "",
        passed,
        progress: def.preview ? progress : null
      };
    }),
    [chatGates, chatStages, previewConfirmed, progress]
  );
  const handleRearProjectUpdated = (0, import_react21.useCallback)(
    (nextProject) => {
      if (!nextProject) return;
      setProject(nextProject);
      onProjectUpdated?.(nextProject);
    },
    [onProjectUpdated]
  );
  if (loading) {
    return /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react21.default.createElement(PageLoading, { label: `正在读取 ${slug} 的阶段工作台…` }));
  }
  if (error && !chat) {
    return /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react21.default.createElement(
      ErrorPanel,
      {
        title: "阶段工作台没加载出来",
        message: error,
        onRetry: boot,
        retryLabel: "重新加载"
      }
    ));
  }
  const isRefStage = ["topic", "script", "storyboard", "preview"].includes(uiStage);
  const currentGate = gates.find((gate) => gate.key === GATE_OF_STAGE[uiStage]) ?? null;
  const canRestore = Boolean(restoreStageId);
  return /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-page vwb-v2-page", ref: v2PageRef }, /* @__PURE__ */ import_react21.default.createElement(StageBar, { stages: barStages, current: uiStage, onSelect: switchStage, gates }), /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-v2-body" }, /* @__PURE__ */ import_react21.default.createElement(
    "section",
    {
      className: "vwb-v2-canvas",
      "data-stage": uiStage,
      "aria-label": `${stageDef.label}画布`,
      "data-dragging": dragBox ? "true" : "false",
      ref: canvasRef,
      onPointerDown: onCanvasPointerDown,
      onPointerMove: onCanvasPointerMove,
      onPointerUp: onCanvasPointerUp,
      onPointerCancel: onCanvasPointerCancel
    },
    /* @__PURE__ */ import_react21.default.createElement("header", { className: "vwb-v2-canvas-head" }, /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-v2-canvas-title" }, /* @__PURE__ */ import_react21.default.createElement("h3", null, stageDef.label), /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-v2-canvas-sub" }, STAGE_TASK[uiStage] ?? stageDef.hint, isRefStage && uiStage !== "preview" ? /* @__PURE__ */ import_react21.default.createElement(
      "span",
      {
        className: "vwb-v2-canvas-help",
        title: "点选 / Ctrl·⌘ 多选 / Shift 连选 / 拖拽框选；选中的卡片会挂到 AI 助手的输入框里"
      },
      selected.length > 0 ? `已选 ${selected.length} 项` : `${items.length} 项 · 点卡片可选中`
    ) : null, uiStage === "storyboard" && storyboardNeedCount > 0 ? /* @__PURE__ */ import_react21.default.createElement(
      "span",
      {
        className: "vwb-need-source",
        "data-need-source": affectedSource,
        title: `镜级「需重看」= 最近补丁命中的镜 或 口播已变的镜；来源 ${affectedSource}`
      },
      "需重看 ",
      storyboardNeedCount,
      " 镜"
    ) : null)), /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-v2-canvas-tools" }, isRefStage && currentVersion ? /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-chip vwb-mono", title: "当前阶段版本（来自 refs.source）" }, "当前 ", currentVersion) : null, canRestore ? /* @__PURE__ */ import_react21.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--ghost vwb-btn--xs",
        disabled: !previousVersion || restoring,
        onClick: restoreVersion,
        title: versionStage == null ? "版本接口没有这一阶段的版本记录（界面只展示现有版本号，不编接口）" : previousVersion == null ? "已经是最早的一版，没有可恢复的上一版" : `恢复 ${versionStage.title ?? restoreStageId} 到 ${previousVersion.id}`
      },
      /* @__PURE__ */ import_react21.default.createElement(Icon, { name: "left", size: 12 }),
      restoring ? "恢复中…" : "上一版"
    ) : null, /* @__PURE__ */ import_react21.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--ghost vwb-btn--xs",
        onClick: () => {
          refresh();
          reloadVersions();
        },
        disabled: refreshing,
        "aria-label": "刷新画布"
      },
      /* @__PURE__ */ import_react21.default.createElement(Icon, { name: "refresh", size: 13, className: refreshing ? "vwb-spin" : "" })
    )), currentGate ? /* @__PURE__ */ import_react21.default.createElement(
      GateAction,
      {
        gate: currentGate,
        busy: gateBusy === currentGate.id,
        progressError,
        onApprove: approveGate,
        onPassPreview: passPreview,
        showButton: uiStage !== "final"
      }
    ) : null),
    uiStage === "produce" ? /* @__PURE__ */ import_react21.default.createElement(
      ProducePage,
      {
        slug,
        project,
        chat,
        selected,
        onSelectedChange: (ids) => setSelected(ids),
        pushToast
      }
    ) : uiStage === "final" ? /* @__PURE__ */ import_react21.default.createElement(
      FinalConfirm,
      {
        slug,
        project,
        chat,
        pushToast,
        onApprove: () => approveGate({ id: "film", label: "成片通过", stateId: "qc" }),
        onRefresh: refresh,
        onGoProduce: () => switchStage("produce")
      }
    ) : items.length === 0 || uiStage === "topic" && items.every((item) => !String(item.text ?? "").trim()) ? /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-v2-empty" }, /* @__PURE__ */ import_react21.default.createElement("p", null, /* @__PURE__ */ import_react21.default.createElement(Icon, { name: "inbox", size: 14 }), uiStage === "topic" ? "新的一期，还没有选题" : `${stageDef.label}还没有内容`), /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-muted" }, uiStage === "topic" ? "从右边 AI 助手开始：说说这期想讲什么，或点「给我一张选题卡」。" : "在 AI 助手里让它先产出一版。")) : uiStage === "script" ? /* @__PURE__ */ import_react21.default.createElement("div", { className: "vwb-script-page" }, Number.isFinite(Number(refs.metrics?.estimatedSeconds)) ? /* @__PURE__ */ import_react21.default.createElement(EstimateBar, { metrics: refs.metrics }) : /* @__PURE__ */ import_react21.default.createElement("p", { className: "vwb-muted vwb-est-note" }, "估时条：这次 GET /chat 没给 refs.metrics（旧 Host）；重启 Host 后按服务端口径显示 estimatedSeconds / maxSec，前端不自算。"), renderSegments.map((segment) => {
      const collapsed = Boolean(collapsedSegments[segment.name]);
      const segmentItems = segment.ids.map((id) => items.find((item) => item.id === id)).filter(Boolean);
      return /* @__PURE__ */ import_react21.default.createElement("section", { className: "vwb-segment", key: segment.name, "data-collapsed": collapsed ? "true" : "false" }, /* @__PURE__ */ import_react21.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-seg-head",
          "aria-expanded": !collapsed,
          onClick: () => toggleSegment(segment.name),
          title: collapsed ? "展开这一段" : "收起这一段"
        },
        /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-seg-caret", "aria-hidden": "true" }, collapsed ? "▸" : "▾"),
        /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-seg-name" }, segment.name),
        /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-muted" }, segmentItems.length, " 句", Number(segment.seconds) > 0 ? ` · ≈ ${Number(segment.seconds).toFixed(1)} s` : ""),
        /* @__PURE__ */ import_react21.default.createElement("span", { className: "vwb-seg-keys vwb-mono" }, segment.ids.join(" · "))
      ), collapsed ? null : /* @__PURE__ */ import_react21.default.createElement(
        "div",
        {
          className: "vwb-v2-grid",
          role: "listbox",
          "aria-multiselectable": "true",
          "aria-label": `${segment.name}口播句`
        },
        segmentItems.map((item) => {
          const index = items.findIndex((entry) => entry.id === item.id);
          return /* @__PURE__ */ import_react21.default.createElement(
            RefCard,
            {
              key: item.id,
              item,
              index,
              stage: uiStage,
              version: currentVersion,
              selected: selected.includes(item.id),
              onSelect: handleSelect,
              onInlineSave: saveInline
            }
          );
        })
      ));
    })) : uiStage === "preview" ? /* @__PURE__ */ import_react21.default.createElement(
      PreviewPanel,
      {
        slug,
        items,
        progress,
        busyKey: previewBusyKey,
        pushToast,
        onPass: (item) => markShot(item, true),
        onReject: (item, note) => markShot(item, false, note),
        onWithdraw: withdrawShot,
        onAskAi: askAiForShot,
        onFrameReady: refreshAfterFrame
      }
    ) : /* @__PURE__ */ import_react21.default.createElement(
      "div",
      {
        className: "vwb-v2-grid",
        role: "listbox",
        "aria-multiselectable": "true",
        "aria-label": "画布对象"
      },
      (uiStage === "storyboard" ? items.map((item) => ({ ...item, needsReview: needsReview(item.id) })) : items).map(
        (item, index) => /* @__PURE__ */ import_react21.default.createElement(
          RefCard,
          {
            key: item.id,
            item,
            index,
            stage: uiStage,
            version: currentVersion,
            selected: selected.includes(item.id),
            onSelect: handleSelect,
            onInlineSave: uiStage === "storyboard" ? saveInline : void 0
          }
        )
      )
    ),
    /* @__PURE__ */ import_react21.default.createElement(
      SelectionHint,
      {
        selected,
        onAsk: () => setFocusToken((token) => token + 1),
        onClear: () => setSelected([])
      }
    ),
    dragBox ? /* @__PURE__ */ import_react21.default.createElement(
      "div",
      {
        className: "vwb-v2-dragbox",
        style: {
          left: `${dragBox.left}px`,
          top: `${dragBox.top}px`,
          width: `${dragBox.width}px`,
          height: `${dragBox.height}px`
        },
        "aria-hidden": "true"
      }
    ) : null
  ), /* @__PURE__ */ import_react21.default.createElement(
    ChatDock,
    {
      slug,
      stage: chatStage,
      stageLabel: stageDef.label,
      selected,
      onRemoveSelected: removeSelected,
      onClearSelected: () => setSelected([]),
      pushToast,
      focusToken,
      onApplied: () => {
        refresh({ clearSelection: true });
        reloadVersions();
        setHistoryShotTick((tick) => tick + 1);
      },
      onGateChanged: (nextProject, nextHistory) => {
        if (nextProject) {
          setProject(nextProject);
          setHistory(Array.isArray(nextHistory) ? nextHistory : []);
          onProjectUpdated?.(nextProject);
        }
      },
      onAdvanceStage: switchStage
    }
  )));
}

// client-src/pages/ChatPage.jsx
var import_react23 = __toESM(require("react"), 1);

// client-src/components/ConfirmGates.jsx
var import_react22 = __toESM(require("react"), 1);
var GATE_ORDER = ["brief", "copy", "asset-spec", "qc"];
var GATE_META = {
  brief: { short: "选题", detail: "受众 / 论点 / 钩子三件套" },
  copy: { short: "口播定稿", detail: "逐句口播稿，定稿才往下走" },
  "asset-spec": { short: "新素材样帧", detail: "Pose-Hub 新素材先看样帧" },
  qc: { short: "成片", detail: "质检 0 fail 后再交开哥看" }
};
function gateStages(stages) {
  const list = Array.isArray(stages) ? stages : [];
  const byId = new Map(list.map((stage) => [stage.id, stage]));
  const known = GATE_ORDER.map((id) => byId.get(id)).filter(Boolean);
  const extra = list.filter((stage) => stage.gate && !GATE_ORDER.includes(stage.id)).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  return [...known, ...extra];
}
function gateShortLabel(stage) {
  return GATE_META[stage?.id]?.short ?? stage?.title ?? stage?.id ?? "确认点";
}
function gateDisplay(stage) {
  switch (stage?.state) {
    case "done":
      return { label: "已通过", tone: "ok" };
    case "needs_review":
      return { label: "待确认", tone: "warn" };
    case "failed":
      return { label: "失败", tone: "bad" };
    case "running":
      return { label: "进行中", tone: "run" };
    default:
      return { label: "待确认", tone: "todo" };
  }
}
function messageOf5(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function GateCard({ stage, index, busy, onApprove, onReject }) {
  const display = gateDisplay(stage);
  const canDecide = stage.state === "needs_review";
  const waiting = stage.state === "todo" || stage.state === "running" || stage.state === "failed";
  return /* @__PURE__ */ import_react22.default.createElement(
    "article",
    {
      className: "vwb-gate-card",
      "data-state": stage.state,
      "aria-label": `确认点 ${index + 1}：${gateShortLabel(stage)}，${display.label}`
    },
    /* @__PURE__ */ import_react22.default.createElement("header", { className: "vwb-gate-card-head" }, /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-gate-card-no", "aria-hidden": "true" }, String(index + 1).padStart(2, "0")), /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-gate-card-name" }, /* @__PURE__ */ import_react22.default.createElement("h4", null, gateShortLabel(stage)), /* @__PURE__ */ import_react22.default.createElement("p", null, GATE_META[stage.id]?.detail ?? stage.title)), /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-pill", "data-tone": display.tone, title: `状态：${display.label}` }, /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-pill-dot", "aria-hidden": "true" }), display.label)),
    /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-gate-card-meta" }, /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-gate-card-stage" }, stage.title), stage.version ? /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-mono" }, stage.version) : /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-muted" }, "无版本"), stage.updatedAtLabel ? /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-muted" }, stage.updatedAtLabel) : null),
    stage.note ? /* @__PURE__ */ import_react22.default.createElement("p", { className: "vwb-gate-card-note", title: stage.note }, stage.note) : null,
    canDecide ? /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-gate-card-actions" }, /* @__PURE__ */ import_react22.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--primary vwb-btn--sm",
        onClick: () => onApprove(stage),
        disabled: busy,
        "aria-label": `通过确认点「${gateShortLabel(stage)}」`
      },
      /* @__PURE__ */ import_react22.default.createElement(Icon, { name: "check", size: 12 }),
      busy ? "提交中…" : "通过"
    ), /* @__PURE__ */ import_react22.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--danger vwb-btn--sm",
        onClick: () => onReject(stage),
        disabled: busy,
        title: "退回必须写原因，意见会写进确认记录"
      },
      "退回"
    )) : stage.state === "done" ? /* @__PURE__ */ import_react22.default.createElement("p", { className: "vwb-gate-card-ok" }, /* @__PURE__ */ import_react22.default.createElement(Icon, { name: "check", size: 13 }), "已通过", stage.version ? ` ${stage.version}` : "", "，可以往下走") : /* @__PURE__ */ import_react22.default.createElement("p", { className: "vwb-gate-card-wait" }, stage.state === "failed" ? "阶段失败：先按失败原因处理，再回来确认。" : waiting ? "还没到确认点：先产出内容，状态变成「待确认」再点通过。" : "等状态更新。")
  );
}
function ConfirmGates({
  slug,
  stages = [],
  history = [],
  onUpdated,
  pushToast,
  variant = "compact"
}) {
  const uid = (0, import_react22.useId)();
  const [busyId, setBusyId] = (0, import_react22.useState)("");
  const [error, setError] = (0, import_react22.useState)("");
  const [rejectTarget, setRejectTarget] = (0, import_react22.useState)(null);
  const [note, setNote] = (0, import_react22.useState)("");
  const [rejectBusy, setRejectBusy] = (0, import_react22.useState)(false);
  const list = gateStages(stages);
  const approved = list.filter((stage) => stage.state === "done").length;
  const gateIds = new Set(list.map((stage) => stage.id));
  const records = (Array.isArray(history) ? history : []).filter((entry) => gateIds.has(entry.stage)).slice(0, 8);
  const stageById = new Map(list.map((stage) => [stage.id, stage]));
  const applyResult = (0, import_react22.useCallback)(
    (result) => {
      onUpdated?.({
        project: result?.project ?? null,
        history: Array.isArray(result?.history) ? result.history : []
      });
    },
    [onUpdated]
  );
  const approve = (0, import_react22.useCallback)(
    async (stage) => {
      if (busyId || !slug) return;
      setBusyId(stage.id);
      setError("");
      try {
        const result = await approveStage(slug, stage.id);
        applyResult(result);
        pushToast?.(`已通过「${gateShortLabel(stage)}」，确认点记为已通过。`, "ok");
      } catch (cause) {
        setError(`通过失败：${messageOf5(cause)}`);
      } finally {
        setBusyId("");
      }
    },
    [applyResult, busyId, pushToast, slug]
  );
  const openReject = (stage) => {
    setRejectTarget(stage);
    setNote("");
    setError("");
  };
  const closeReject = () => {
    if (rejectBusy) return;
    setRejectTarget(null);
    setNote("");
  };
  const submitReject = async () => {
    if (!rejectTarget || rejectBusy || !slug) return;
    const reason = note.trim();
    if (reason === "") {
      setError("退回必须写原因：写清哪里要改、下一轮怎么改。");
      return;
    }
    setRejectBusy(true);
    setError("");
    try {
      const result = await rejectStage(slug, rejectTarget.id, reason);
      applyResult(result);
      pushToast?.(`已退回「${gateShortLabel(rejectTarget)}」，原因已写进确认记录。`, "warn");
      setRejectBusy(false);
      setRejectTarget(null);
      setNote("");
    } catch (cause) {
      setRejectBusy(false);
      setError(`退回失败：${messageOf5(cause)}`);
    }
  };
  if (list.length === 0) {
    return /* @__PURE__ */ import_react22.default.createElement("section", { className: "vwb-gate-block", "aria-label": "4 个开哥确认点" }, /* @__PURE__ */ import_react22.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12 } }, "还没有读到确认点数据。"));
  }
  return /* @__PURE__ */ import_react22.default.createElement("section", { className: "vwb-gate-block", "aria-label": "4 个开哥确认点" }, /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-gate-block-head" }, /* @__PURE__ */ import_react22.default.createElement("h3", { className: "vwb-gate-block-title" }, /* @__PURE__ */ import_react22.default.createElement(Icon, { name: "shield", size: 14 }), "4 个确认点"), /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-gate-block-count" }, "已通过 ", approved, "/", list.length)), /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-gate-strip" }, list.map((stage, index) => /* @__PURE__ */ import_react22.default.createElement(
    GateCard,
    {
      key: stage.id,
      stage,
      index,
      busy: busyId === stage.id,
      onApprove: approve,
      onReject: openReject
    }
  ))), error && !rejectTarget ? /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react22.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react22.default.createElement("span", null, error)) : null, variant === "full" ? /* @__PURE__ */ import_react22.default.createElement("section", { className: "vwb-history", "aria-label": "最近确认记录" }, /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-history-head" }, /* @__PURE__ */ import_react22.default.createElement("h3", { className: "vwb-history-title" }, "最近确认"), /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-history-count" }, records.length > 0 ? `最近 ${records.length} 条` : "暂无记录")), records.length === 0 ? /* @__PURE__ */ import_react22.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12, padding: "8px 0" } }, "还没有确认记录。通过 / 退回都会写进这里，谁在什么时候改了哪一版、为什么，都能回看。") : /* @__PURE__ */ import_react22.default.createElement("ol", { className: "vwb-hist-list" }, records.map((entry, index) => {
    const stage = stageById.get(entry.stage);
    return /* @__PURE__ */ import_react22.default.createElement("li", { className: "vwb-hist-item", key: `${entry.at ?? ""}-${index}` }, /* @__PURE__ */ import_react22.default.createElement(
      "span",
      {
        className: "vwb-hist-dot",
        "data-tone": actionTone(entry.action),
        "aria-hidden": "true"
      }
    ), /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-hist-body" }, /* @__PURE__ */ import_react22.default.createElement("p", { className: "vwb-hist-line" }, /* @__PURE__ */ import_react22.default.createElement("strong", null, actionLabel(entry.action)), /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-muted" }, stage ? gateShortLabel(stage) : entry.stage || "项目", entry.version ? ` · ${entry.version}` : ""), entry.by ? /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-by" }, entry.by) : null), entry.note ? /* @__PURE__ */ import_react22.default.createElement("p", { className: "vwb-hist-note" }, entry.note) : null), /* @__PURE__ */ import_react22.default.createElement("time", { className: "vwb-hist-time" }, entry.atLabel ?? ""));
  }))) : null, rejectTarget ? /* @__PURE__ */ import_react22.default.createElement(
    Modal,
    {
      title: `退回「${gateShortLabel(rejectTarget)}」${rejectTarget.version ? ` ${rejectTarget.version}` : ""}`,
      description: "退回后该阶段回到「进行中」，意见会写进确认记录，下一轮按它改。",
      onClose: closeReject,
      busy: rejectBusy,
      footer: /* @__PURE__ */ import_react22.default.createElement(import_react22.default.Fragment, null, /* @__PURE__ */ import_react22.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn",
          onClick: closeReject,
          disabled: rejectBusy
        },
        "取消"
      ), /* @__PURE__ */ import_react22.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--danger",
          onClick: submitReject,
          disabled: rejectBusy || note.trim() === ""
        },
        rejectBusy ? "提交中…" : "确认退回"
      ))
    },
    /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-field" }, /* @__PURE__ */ import_react22.default.createElement("label", { className: "vwb-field-label", htmlFor: `${uid}-reject-note` }, /* @__PURE__ */ import_react22.default.createElement("span", null, "退回原因", /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-req", "aria-hidden": "true" }, "*")), /* @__PURE__ */ import_react22.default.createElement("span", { className: "vwb-field-count", "data-over": note.length > 200 ? "true" : "false" }, note.length, " / 200 字")), /* @__PURE__ */ import_react22.default.createElement(
      "textarea",
      {
        id: `${uid}-reject-note`,
        className: "vwb-textarea",
        "data-autofocus": true,
        value: note,
        onChange: (event) => setNote(event.target.value.slice(0, 200)),
        placeholder: "写清哪里要改、下一轮怎么改，例如「第二句太书面，改成口语；钩子直接说俯卧撑」",
        "aria-invalid": note.trim() === ""
      }
    ), note.trim() === "" ? /* @__PURE__ */ import_react22.default.createElement("p", { className: "vwb-field-error" }, "退回必须写原因，否则下一轮不知道要改什么。") : null),
    error ? /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react22.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react22.default.createElement("span", null, error)) : null
  ) : null);
}
function ConfirmGatesPage({ slug, pushToast, onProjectUpdated }) {
  const [detail, setDetail] = (0, import_react22.useState)(null);
  const [loading, setLoading] = (0, import_react22.useState)(true);
  const [refreshing, setRefreshing] = (0, import_react22.useState)(false);
  const [error, setError] = (0, import_react22.useState)("");
  const load = (0, import_react22.useCallback)(
    async (options = {}) => {
      if (!slug) return;
      const silent = Boolean(options.silent);
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const data = await getProject(slug);
        setDetail({ project: data.project, history: data.history ?? [] });
      } catch (cause) {
        const message = messageOf5(cause);
        if (silent) pushToast?.(`刷新失败：${message}`, "bad");
        else setError(message);
      } finally {
        if (silent) setRefreshing(false);
        else setLoading(false);
      }
    },
    [pushToast, slug]
  );
  (0, import_react22.useEffect)(() => {
    load();
  }, [load]);
  const project = detail?.project ?? null;
  const history = detail?.history ?? [];
  if (loading) {
    return /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react22.default.createElement(PageLoading, { label: `正在读取 ${slug} 的 4 个确认点…` }));
  }
  if (error || !project) {
    return /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react22.default.createElement(
      ErrorPanel,
      {
        title: "确认点没加载出来",
        message: error || "没有拿到这一期的数据。",
        onRetry: () => load(),
        retryLabel: "重新加载"
      }
    ));
  }
  return /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react22.default.createElement("div", null, /* @__PURE__ */ import_react22.default.createElement("h2", { className: "vwb-page-title" }, "确认点"), /* @__PURE__ */ import_react22.default.createElement("p", { className: "vwb-page-sub" }, "只有这 4 个地方需要开哥点头：选题 / 口播定稿 / 新素材样帧 / 成片。通过就往下走，退回要写原因。")), /* @__PURE__ */ import_react22.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react22.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: refreshing,
      "aria-label": "刷新确认点数据"
    },
    /* @__PURE__ */ import_react22.default.createElement(Icon, { name: "refresh", size: 13, className: refreshing ? "vwb-spin" : "" }),
    refreshing ? "刷新中…" : "刷新"
  ))), /* @__PURE__ */ import_react22.default.createElement(
    ConfirmGates,
    {
      slug,
      stages: project.stages ?? [],
      history,
      variant: "full",
      pushToast,
      onUpdated: (result) => {
        if (result.project) {
          setDetail({ project: result.project, history: result.history ?? [] });
          onProjectUpdated?.(result.project);
        }
      }
    }
  ));
}

// client-src/pages/ChatPage.jsx
var ACTIONS = [
  { id: "write-copy", label: "写口播", hint: "按题目 / 要求写一版口播草稿（不自动保存）" },
  { id: "review-copy", label: "审文案", hint: "逐句挑问题，不重写整篇" },
  { id: "storyboard", label: "写分镜", hint: "把定稿口播拆成分镜素材表" },
  { id: "asset-spec", label: "写素材单", hint: "把需新做的素材写成派单" }
];
var ACTION_LABEL2 = ACTIONS.reduce((acc, item) => {
  acc[item.id] = item.label;
  return acc;
}, {});
var SUGGESTIONS2 = [
  "手腕一撑地就响，讲讲怎么练稳支撑，面向练 1–2 年的 bboy",
  "俯卧撑顶端总塌，有没有办法多推一下",
  "开胯不塌腰：三个动作讲清楚，片尾挂跟练版"
];
function messageOf6(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function linesOf(message) {
  const lines = message?.proposal?.lines;
  return Array.isArray(lines) ? lines : [];
}
function rowsOf(message) {
  const rows = message?.proposal?.rows;
  return Array.isArray(rows) ? rows : [];
}
function canAdopt(message) {
  if (!message || message.state !== "done") return false;
  if (message.action === "write-copy") return linesOf(message).length > 0;
  if (message.action === "storyboard") return rowsOf(message).length > 0;
  return false;
}
function proposalSummary(message) {
  if (message.action === "write-copy") {
    const lines = linesOf(message);
    if (lines.length === 0) return "";
    const metrics = message.proposal?.metrics ?? {};
    const chars = Number(metrics.chars);
    const seconds = Number(metrics.estimatedSeconds);
    return `可保存 ${lines.length} 句${Number.isFinite(chars) ? ` · ${chars} 字` : ""}${Number.isFinite(seconds) ? ` · 估 ${seconds.toFixed(1)} s` : ""}`;
  }
  if (message.action === "storyboard") {
    const rows = rowsOf(message);
    return rows.length > 0 ? `解析出 ${rows.length} 行分镜` : "";
  }
  return "";
}
function ChatMessage({ message, busy, onCopy, onAdopt, onRevise }) {
  const isUser = message.role === "user";
  const streaming = message.state === "streaming";
  const isNote = message.kind === "note";
  const actionLabel2 = ACTION_LABEL2[message.action] ?? "";
  return /* @__PURE__ */ import_react23.default.createElement(
    "article",
    {
      className: "vwb-chat-msg",
      "data-role": isUser ? "user" : "ai",
      "data-state": message.state ?? "done",
      "aria-label": isUser ? "我" : "AI"
    },
    !isUser ? /* @__PURE__ */ import_react23.default.createElement("header", { className: "vwb-chat-msg-head" }, /* @__PURE__ */ import_react23.default.createElement("span", { className: "vwb-chat-avatar", "aria-hidden": "true" }, /* @__PURE__ */ import_react23.default.createElement(Icon, { name: "spark", size: 13 })), /* @__PURE__ */ import_react23.default.createElement("span", { className: "vwb-chat-msg-name" }, isNote ? "写稿助手" : `${actionLabel2 || "AI"}草稿`), streaming ? /* @__PURE__ */ import_react23.default.createElement("span", { className: "vwb-chat-live" }, "正在写…") : null, message.revised ? /* @__PURE__ */ import_react23.default.createElement("span", { className: "vwb-chat-tag" }, "按你的意见复审") : null, message.savedVersion ? /* @__PURE__ */ import_react23.default.createElement("span", { className: "vwb-chip vwb-chip--brand" }, "已保存 ", message.savedVersion) : null) : null,
    /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-bubble" }, message.text ? /* @__PURE__ */ import_react23.default.createElement("p", { className: "vwb-chat-text" }, message.text) : streaming ? /* @__PURE__ */ import_react23.default.createElement("p", { className: "vwb-chat-text vwb-muted" }, "AI 正在写第一句…") : /* @__PURE__ */ import_react23.default.createElement("p", { className: "vwb-chat-text vwb-muted" }, "（空回复）"), message.state === "error" ? /* @__PURE__ */ import_react23.default.createElement("p", { className: "vwb-chat-error" }, /* @__PURE__ */ import_react23.default.createElement(Icon, { name: "alert", size: 13 }), message.text) : null, !isUser && message.state === "done" && proposalSummary(message) ? /* @__PURE__ */ import_react23.default.createElement("p", { className: "vwb-chat-proposal" }, proposalSummary(message)) : null, message.proposalNote ? /* @__PURE__ */ import_react23.default.createElement("p", { className: "vwb-chat-note" }, message.proposalNote) : null, !isUser && !isNote && message.state === "done" ? /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-msg-actions" }, /* @__PURE__ */ import_react23.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--sm",
        onClick: () => onCopy(message),
        "aria-label": "复制这条 AI 回复"
      },
      /* @__PURE__ */ import_react23.default.createElement(Icon, { name: "copy", size: 12 }),
      "复制"
    ), canAdopt(message) ? /* @__PURE__ */ import_react23.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--primary vwb-btn--sm",
        onClick: () => onAdopt(message),
        disabled: busy
      },
      /* @__PURE__ */ import_react23.default.createElement(Icon, { name: "check", size: 12 }),
      message.savedVersion ? "已保存" : "采用并保存"
    ) : null, /* @__PURE__ */ import_react23.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--sm",
        onClick: () => onRevise(message),
        disabled: busy,
        title: "把你的意见塞进下一轮请求（Host 当前只收 action，意见先随 input.note 提交）"
      },
      "让 AI 按我的意见改"
    )) : null)
  );
}
function ChatPage({ slug, pushToast, onProjectUpdated }) {
  const uid = (0, import_react23.useId)();
  const [detail, setDetail] = (0, import_react23.useState)(null);
  const [loading, setLoading] = (0, import_react23.useState)(true);
  const [refreshing, setRefreshing] = (0, import_react23.useState)(false);
  const [error, setError] = (0, import_react23.useState)("");
  const [messages, setMessages] = (0, import_react23.useState)([]);
  const [input, setInput] = (0, import_react23.useState)("");
  const [action, setAction] = (0, import_react23.useState)("write-copy");
  const [busy, setBusy] = (0, import_react23.useState)(false);
  const [reviseFor, setReviseFor] = (0, import_react23.useState)("");
  const [reviseText, setReviseText] = (0, import_react23.useState)("");
  const messageSeq = (0, import_react23.useRef)(0);
  const greetedFor = (0, import_react23.useRef)("");
  const logEndRef = (0, import_react23.useRef)(null);
  const nextMessageId = () => {
    messageSeq.current += 1;
    return `m-${messageSeq.current}`;
  };
  const load = (0, import_react23.useCallback)(
    async (options = {}) => {
      if (!slug) return;
      const silent = Boolean(options.silent);
      if (silent) setRefreshing(true);
      else setLoading(true);
      setError("");
      try {
        const data = await getProject(slug);
        setDetail({ project: data.project, history: data.history ?? [] });
      } catch (cause) {
        const message = messageOf6(cause);
        if (silent) pushToast?.(`刷新失败：${message}`, "bad");
        else setError(message);
      } finally {
        if (silent) setRefreshing(false);
        else setLoading(false);
      }
    },
    [pushToast, slug]
  );
  (0, import_react23.useEffect)(() => {
    load();
  }, [load]);
  (0, import_react23.useEffect)(() => {
    const project2 = detail?.project;
    if (!project2 || greetedFor.current === project2.slug) return;
    greetedFor.current = project2.slug;
    const title = project2.episode ? `${project2.episode}《${project2.title}》` : `《${project2.title}》`;
    setMessages(
      (list) => list.length > 0 ? list : [
        {
          id: nextMessageId(),
          role: "ai",
          kind: "note",
          state: "done",
          text: `我是${title}的写稿助手。直接说题目或要求，我调模型写口播草稿；写分镜 / 素材单 / 审文案就切下面的动作。草稿不会自动保存，你点「采用并保存」才算数。`
        }
      ]
    );
  }, [detail]);
  (0, import_react23.useEffect)(() => {
    const node = logEndRef.current;
    if (node && typeof node.scrollIntoView === "function") {
      node.scrollIntoView({ block: "nearest" });
    }
  }, [messages.length, busy]);
  const patchMessage = (0, import_react23.useCallback)((id, patch) => {
    setMessages(
      (list) => list.map((message) => message.id === id ? { ...message, ...patch } : message)
    );
  }, []);
  const runModelOnce = (0, import_react23.useCallback)(
    async (messageOpts) => {
      const { prompt, actionId, revised, revisedFrom } = messageOpts;
      const actionName = ACTION_LABEL2[actionId] ?? actionId;
      const userMessage = {
        id: nextMessageId(),
        role: "user",
        state: "done",
        text: prompt,
        action: actionId
      };
      const aiId = nextMessageId();
      setMessages((list) => [
        ...list,
        userMessage,
        {
          id: aiId,
          role: "ai",
          action: actionId,
          state: "streaming",
          text: "",
          proposal: null,
          usage: null,
          revised
        }
      ]);
      setBusy(true);
      try {
        const result = await runModel(
          slug,
          actionId,
          revised ? { note: prompt, draft: revisedFrom } : {},
          {
            onStream: (partial) => {
              patchMessage(aiId, { text: partial });
            }
          }
        );
        patchMessage(aiId, {
          text: result?.text ?? "",
          state: "done",
          proposal: result?.proposal ?? null,
          usage: result?.usage ?? null,
          proposalNote: revised ? "意见已随 input.note 提交；Host 当前只收 action，意见字段要等后端支持才会进模型提示（docs/gaps.md）。" : ""
        });
        return result;
      } catch (cause) {
        const message = messageOf6(cause);
        patchMessage(aiId, {
          state: "error",
          text: `${actionName}没成功：${message}`
        });
        pushToast?.(`${actionName}失败：${message}`, "bad");
        return null;
      } finally {
        setBusy(false);
      }
    },
    [patchMessage, pushToast, slug]
  );
  const send = (0, import_react23.useCallback)(async () => {
    const text = input.trim();
    if (text === "" || busy || !slug) return;
    setInput("");
    await runModelOnce({ prompt: text, actionId: action, revised: false });
  }, [action, busy, input, runModelOnce, slug]);
  const submitRevise = (0, import_react23.useCallback)(
    async (message) => {
      const opinion = reviseText.trim();
      if (opinion === "" || busy) return;
      setReviseFor("");
      setReviseText("");
      await runModelOnce({
        prompt: opinion,
        actionId: "review-copy",
        revised: true,
        revisedFrom: message.text
      });
    },
    [busy, reviseText, runModelOnce]
  );
  const onCopy = (0, import_react23.useCallback)(
    async (message) => {
      const ok = await copyText(message.text);
      pushToast?.(ok ? "已复制到剪贴板。" : "复制失败，请手动选中文字复制。", ok ? "ok" : "warn");
    },
    [pushToast]
  );
  const onAdopt = (0, import_react23.useCallback)(
    async (message) => {
      if (!slug || busy) return;
      try {
        if (message.action === "write-copy") {
          const data = await saveCopy(slug, linesOf(message), "对话页采用 AI 草稿");
          const version = data?.copy?.version ?? "新版本";
          patchMessage(message.id, { savedVersion: version });
          pushToast?.(`草稿已保存为文案 ${version}；口播定稿确认点在顶部。`, "ok");
        } else if (message.action === "storyboard") {
          const data = await saveStoryboard(slug, rowsOf(message), "对话页采用 AI 分镜");
          const version = data?.storyboard?.version ?? "新版本";
          patchMessage(message.id, { savedVersion: version });
          pushToast?.(`分镜表已保存为 ${version}。`, "ok");
        } else {
          pushToast?.("这个动作的产物暂时没有保存接口，去「高级」里的旧页处理。", "info");
          return;
        }
        await load({ silent: true });
      } catch (cause) {
        pushToast?.(`保存失败：${messageOf6(cause)}`, "bad");
      }
    },
    [busy, load, patchMessage, pushToast, slug]
  );
  const onGatesUpdated = (0, import_react23.useCallback)(
    (result) => {
      if (!result?.project) return;
      setDetail({ project: result.project, history: result.history ?? [] });
      onProjectUpdated?.(result.project);
    },
    [onProjectUpdated]
  );
  const project = detail?.project ?? null;
  const stages = project?.stages ?? [];
  const history = detail?.history ?? [];
  const selectedAction = ACTIONS.find((item) => item.id === action) ?? ACTIONS[0];
  if (loading) {
    return /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react23.default.createElement(PageLoading, { label: `正在读取 ${slug} 的对话…` }));
  }
  if (error && !project) {
    return /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react23.default.createElement(
      ErrorPanel,
      {
        title: "对话没加载出来",
        message: error,
        onRetry: () => load(),
        retryLabel: "重新加载"
      }
    ));
  }
  return /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react23.default.createElement("div", null, /* @__PURE__ */ import_react23.default.createElement("h2", { className: "vwb-page-title" }, "对话"), /* @__PURE__ */ import_react23.default.createElement("p", { className: "vwb-page-sub" }, project?.episode ? `${project.episode} · ` : "", project?.title ?? slug, "：说题目/要求 → AI 出草稿 → 你决定「采用并保存」。14 个阶段收在「高级」里。")), /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react23.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: refreshing || busy,
      "aria-label": "刷新对话页状态"
    },
    /* @__PURE__ */ import_react23.default.createElement(Icon, { name: "refresh", size: 13, className: refreshing ? "vwb-spin" : "" }),
    refreshing ? "刷新中…" : "刷新"
  ))), /* @__PURE__ */ import_react23.default.createElement(
    ConfirmGates,
    {
      slug,
      stages,
      history,
      pushToast,
      onUpdated: onGatesUpdated
    }
  ), /* @__PURE__ */ import_react23.default.createElement("section", { className: "vwb-chat", "aria-label": "AI 对话" }, /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-head" }, /* @__PURE__ */ import_react23.default.createElement("h3", { className: "vwb-chat-title" }, /* @__PURE__ */ import_react23.default.createElement(Icon, { name: "spark", size: 14 }), "和 AI 一起出片"), /* @__PURE__ */ import_react23.default.createElement("span", { className: "vwb-chat-head-hint" }, "当前动作：", selectedAction.label, " · ", selectedAction.hint)), /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-log", role: "log", "aria-live": "polite" }, messages.map((message) => /* @__PURE__ */ import_react23.default.createElement(import_react23.default.Fragment, { key: message.id }, /* @__PURE__ */ import_react23.default.createElement(
    ChatMessage,
    {
      message,
      busy,
      onCopy,
      onAdopt,
      onRevise: (target) => {
        setReviseFor(target.id);
        setReviseText("");
      }
    }
  ), reviseFor === message.id ? /* @__PURE__ */ import_react23.default.createElement(
    "form",
    {
      className: "vwb-chat-revise",
      onSubmit: (event) => {
        event.preventDefault();
        submitRevise(message);
      }
    },
    /* @__PURE__ */ import_react23.default.createElement("label", { className: "vwb-field-label", htmlFor: `${uid}-revise` }, "让 AI 按你的意见改"),
    /* @__PURE__ */ import_react23.default.createElement(
      "textarea",
      {
        id: `${uid}-revise`,
        className: "vwb-textarea",
        rows: 3,
        value: reviseText,
        onChange: (event) => setReviseText(event.target.value),
        placeholder: "例如：第二句太书面，改成口语；钩子直接说「手腕一响」",
        "aria-label": "修改意见"
      }
    ),
    /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-revise-actions" }, /* @__PURE__ */ import_react23.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--sm",
        onClick: () => {
          setReviseFor("");
          setReviseText("");
        }
      },
      "取消"
    ), /* @__PURE__ */ import_react23.default.createElement(
      "button",
      {
        type: "submit",
        className: "vwb-btn vwb-btn--primary vwb-btn--sm",
        disabled: busy || reviseText.trim() === ""
      },
      busy ? "提交中…" : "提交意见"
    ))
  ) : null)), /* @__PURE__ */ import_react23.default.createElement("div", { ref: logEndRef })), /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-suggestions" }, /* @__PURE__ */ import_react23.default.createElement("span", null, "试一句："), SUGGESTIONS2.map((text) => /* @__PURE__ */ import_react23.default.createElement(
    "button",
    {
      type: "button",
      key: text,
      onClick: () => setInput(text),
      disabled: busy,
      title: "点一下填进输入框，可再改"
    },
    text
  ))), /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-composer" }, /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-actions", role: "group", "aria-label": "选择要调的动作" }, ACTIONS.map((item) => /* @__PURE__ */ import_react23.default.createElement(
    "button",
    {
      type: "button",
      key: item.id,
      className: "vwb-chat-action",
      "aria-pressed": action === item.id,
      title: item.hint,
      onClick: () => setAction(item.id),
      disabled: busy
    },
    item.label
  ))), /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-input-row" }, /* @__PURE__ */ import_react23.default.createElement(
    "textarea",
    {
      className: "vwb-textarea vwb-chat-ta",
      rows: 3,
      value: input,
      onChange: (event) => setInput(event.target.value),
      onKeyDown: (event) => {
        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent?.isComposing) {
          event.preventDefault();
          send();
        }
      },
      placeholder: `说题目或要求，按「${selectedAction.label}」出草稿；Enter 发送，Shift+Enter 换行`,
      "aria-label": "对话输入",
      disabled: busy
    }
  ), /* @__PURE__ */ import_react23.default.createElement("div", { className: "vwb-chat-send" }, /* @__PURE__ */ import_react23.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: send,
      disabled: busy || input.trim() === ""
    },
    busy ? "AI 在写…" : "发送"
  ), /* @__PURE__ */ import_react23.default.createElement("span", { className: "vwb-chat-send-hint" }, "Enter 发送 · Shift+Enter 换行"))))));
}

// client-src/pages/PipelinePage.jsx
var import_react24 = __toESM(require("react"), 1);
var STATUS_TONE = {
  open: "todo",
  active: "run",
  checking: "warn",
  awaiting_confirm: "warn",
  passed: "ok",
  rejected: "bad",
  expired: "warn"
};
var STATUS_LABEL_FALLBACK = {
  open: "待接",
  active: "进行中",
  checking: "待检",
  awaiting_confirm: "待开哥确认",
  passed: "通过",
  rejected: "退回",
  expired: "过期"
};
var SUMMARY_KEYS = [
  { key: "passed", label: "通过", tone: "ok" },
  { key: "active", label: "进行中", tone: "run" },
  { key: "checking", label: "待检", tone: "warn" },
  { key: "awaiting_confirm", label: "待确认", tone: "warn" },
  { key: "rejected", label: "退回", tone: "bad" },
  { key: "expired", label: "过期", tone: "warn" },
  { key: "open", label: "待接", tone: "todo" }
];
var KIND_META = {
  model: { icon: "🤖", label: "模型工位" },
  auto: { icon: "⚙️", label: "自动工位" },
  "auto+model": { icon: "⚙️🤖", label: "自动 + 模型" }
};
var TOOL_TABS = {
  "S02-script": "copy",
  "S03-storyboard": "storyboard",
  "S05-import": "assets",
  "S06-voice": "voice",
  "S07-timeline": "timeline",
  "S10-render": "final",
  "S11-mix": "final",
  "S12-qc": "final"
};
var TAB_LABEL = {
  copy: "文案",
  storyboard: "分镜",
  assets: "素材",
  voice: "配音",
  timeline: "时间线",
  final: "成片"
};
var ACTION_TITLE = {
  claim: "领工位",
  submit: "交件",
  check: "跑检查",
  run: "运行",
  approve: "通过",
  reject: "退回"
};
var ACTION_FAIL_TITLE = {
  claim: "领工位没有成功",
  submit: "交件没有成功",
  check: "检查没有跑完",
  run: "运行没有成功",
  approve: "通过没有成功",
  reject: "退回没有成功"
};
function messageOf7(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function kindMeta(kind) {
  return KIND_META[kind] ?? KIND_META.model;
}
function statusLabelOf(station) {
  return station?.statusLabel || STATUS_LABEL_FALLBACK[station?.status] || station?.status || "待接";
}
function statusToneOf(station) {
  return STATUS_TONE[station?.status] ?? "todo";
}
function stationLabel(station) {
  const fromId = /^(S\d+)/i.exec(String(station?.id ?? ""));
  if (fromId) return fromId[1].toUpperCase();
  const number = String(station?.number ?? "").trim().toUpperCase();
  if (number === "") return String(station?.id ?? "");
  if (number.startsWith("S")) return number;
  return `S${number.replace(/^0+(?=\d)/, "").padStart(2, "0")}`;
}
function confirmHint(confirm) {
  if (confirm === true) return "开哥确认点：点「通过」才算过";
  if (confirm === "only-if-new") return "条件确认点：只有新做素材时开哥看样帧";
  if (confirm === "if-big-change") return "条件确认点：改动大时开哥看关键帧";
  return "";
}
function isConfirmStation(station) {
  return Boolean(station?.confirm);
}
function expiredReason(station, byId) {
  if (station.reason) return station.reason;
  const changed = (station.deps ?? []).filter((dep) => dep.status !== "passed");
  if (changed.length > 0) {
    return `上游 ${changed.map((dep) => `${dep.id}（${byId.get(dep.id) ? statusLabelOf(byId.get(dep.id)) : STATUS_LABEL_FALLBACK[dep.status] ?? dep.status}）`).join("、")} 有变化`;
  }
  return station.version ? `上游出了新版本，这站上一版 ${station.version} 作废` : "上游出了新版本，这站需要重做";
}
function depsHint(station, byId) {
  const deps = station.deps ?? [];
  if (deps.length === 0) return "起点站（无上游）";
  return `上游 ${deps.map((dep) => `${dep.id.split("-")[0]} ${byId.get(dep.id) ? statusLabelOf(byId.get(dep.id)) : STATUS_LABEL_FALLBACK[dep.status] ?? dep.status}`).join(" · ")}`;
}
function downstreamHint(station, stations) {
  const downstream = stations.filter((item) => (item.deps ?? []).some((dep) => dep.id === station.id)).map((item) => item.id.split("-")[0]);
  return downstream.length > 0 ? `下游 ${downstream.join("·")}` : "终点站";
}
var INLINE_RE = /\*\*([^*]+)\*\*|`([^`]+)`|\[([^\]]+)\]\(([^)]+)\)/g;
function inlineNodes(text) {
  const nodes = [];
  let last = 0;
  let match;
  INLINE_RE.lastIndex = 0;
  while ((match = INLINE_RE.exec(text)) !== null) {
    if (match.index > last) nodes.push(text.slice(last, match.index));
    if (match[1]) nodes.push(/* @__PURE__ */ import_react24.default.createElement("strong", { key: `b${match.index}` }, match[1]));
    else if (match[2])
      nodes.push(
        /* @__PURE__ */ import_react24.default.createElement("code", { className: "vwb-pipe-md-code-inline", key: `c${match.index}` }, match[2])
      );
    else
      nodes.push(
        /* @__PURE__ */ import_react24.default.createElement("a", { href: match[4], target: "_blank", rel: "noreferrer", key: `a${match.index}` }, match[3])
      );
    last = INLINE_RE.lastIndex;
  }
  if (last < text.length) nodes.push(text.slice(last));
  return nodes;
}
var LIST_RE = /^\s*([-*+]|\d+\.)\s+(.*)$/;
function renderMarkdown(source) {
  const text = String(source ?? "");
  if (text.trim() === "") return null;
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let index = 0;
  while (index < lines.length) {
    const line = lines[index];
    if (/^\s*$/.test(line)) {
      index += 1;
      continue;
    }
    const key = `md-${index}`;
    if (/^\s*```/.test(line)) {
      const lang = line.trim().slice(3).trim();
      const body2 = [];
      index += 1;
      while (index < lines.length && !/^\s*```/.test(lines[index])) {
        body2.push(lines[index]);
        index += 1;
      }
      index += 1;
      blocks.push(
        /* @__PURE__ */ import_react24.default.createElement("pre", { className: "vwb-pipe-md-pre", "data-lang": lang || "text", key }, body2.join("\n"))
      );
      continue;
    }
    if (/^\s*\|/.test(line)) {
      const body2 = [];
      while (index < lines.length && /^\s*\|/.test(lines[index])) {
        body2.push(lines[index].trim());
        index += 1;
      }
      blocks.push(
        /* @__PURE__ */ import_react24.default.createElement("pre", { className: "vwb-pipe-md-pre vwb-pipe-md-table", key }, body2.join("\n"))
      );
      continue;
    }
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      const level = Math.min(6, heading[1].length + 2);
      const Tag = `h${level}`;
      blocks.push(
        /* @__PURE__ */ import_react24.default.createElement(Tag, { className: "vwb-pipe-md-heading", "data-level": heading[1].length, key }, inlineNodes(heading[2]))
      );
      index += 1;
      continue;
    }
    if (/^\s*(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push(/* @__PURE__ */ import_react24.default.createElement("hr", { className: "vwb-pipe-md-hr", key }));
      index += 1;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const body2 = [];
      while (index < lines.length && /^>\s?/.test(lines[index])) {
        body2.push(lines[index].replace(/^>\s?/, ""));
        index += 1;
      }
      blocks.push(
        /* @__PURE__ */ import_react24.default.createElement("blockquote", { className: "vwb-pipe-md-quote", key }, inlineNodes(body2.join(" ")))
      );
      continue;
    }
    const listMatch = LIST_RE.exec(line);
    if (listMatch) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (index < lines.length) {
        const hit = LIST_RE.exec(lines[index]);
        if (!hit) {
          if (/^\s{2,}\S/.test(lines[index]) && items.length > 0) {
            items[items.length - 1] += ` ${lines[index].trim()}`;
            index += 1;
            continue;
          }
          break;
        }
        items.push(hit[2]);
        index += 1;
      }
      const Tag = ordered ? "ol" : "ul";
      blocks.push(
        /* @__PURE__ */ import_react24.default.createElement(Tag, { className: "vwb-pipe-md-list", key }, items.map((item, itemIndex) => /* @__PURE__ */ import_react24.default.createElement("li", { key: `${key}-${itemIndex}` }, inlineNodes(item))))
      );
      continue;
    }
    const body = [line.trim()];
    index += 1;
    while (index < lines.length && !/^\s*$/.test(lines[index]) && !/^\s*(#{1,6})\s/.test(lines[index]) && !/^\s*```/.test(lines[index]) && !/^\s*\|/.test(lines[index]) && !LIST_RE.test(lines[index]) && !/^>\s?/.test(lines[index]) && !/^\s*(-{3,}|\*{3,})\s*$/.test(lines[index])) {
      body.push(lines[index].trim());
      index += 1;
    }
    blocks.push(
      /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-md-p", key }, inlineNodes(body.join(" ")))
    );
  }
  return blocks;
}
var FILE_RE = /[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)+|\b[A-Za-z0-9_.-]+\.(?:json|md|txt|mp4|mov|wav|h264|png|jpe?g|srt)\b/;
function filePathOf(raw) {
  const match = FILE_RE.exec(String(raw ?? ""));
  if (!match) return "";
  const path = match[0];
  if (path.includes("<") || path.includes(">") || path.includes("*") || /(^|\/)NN-/.test(path)) return "";
  if (!/\.(json|md|txt|mp4|mov|wav|h264|png|jpe?g|srt|h264)$/i.test(path)) return "";
  return path;
}
function ErrorBanner({ title = "操作没有完成", message, onDismiss }) {
  const [expanded, setExpanded] = (0, import_react24.useState)(false);
  const text = String(message ?? "");
  const canFold = text.length > 40 || text.includes("\n");
  return /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-error", role: "alert" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-error-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react24.default.createElement(Icon, { name: "alert", size: 14 })), /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-error-body" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-error-title" }, title), /* @__PURE__ */ import_react24.default.createElement(
    "p",
    {
      className: `vwb-pipe-error-text${canFold && !expanded ? " vwb-pipe-error-text--clamp" : ""}`
    },
    text
  )), canFold ? /* @__PURE__ */ import_react24.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => setExpanded((value) => !value),
      "aria-expanded": expanded
    },
    expanded ? "收起" : "展开全文"
  ) : null, onDismiss ? /* @__PURE__ */ import_react24.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--icon",
      onClick: onDismiss,
      "aria-label": "关掉这条错误"
    },
    "×"
  ) : null);
}
function NoticeBanner({ tone = "ok", title, text, onDismiss }) {
  return /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-notice", "data-tone": tone, role: "status" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-notice-icon", "aria-hidden": "true" }, tone === "bad" ? "✗" : tone === "warn" ? "!" : "✓"), /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-notice-body" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-notice-title" }, title), text ? /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-notice-text" }, text) : null), onDismiss ? /* @__PURE__ */ import_react24.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--icon",
      onClick: onDismiss,
      "aria-label": "关掉这条提示"
    },
    "×"
  ) : null);
}
function FileRow({ slug, raw }) {
  const path = filePathOf(raw);
  return /* @__PURE__ */ import_react24.default.createElement("li", { className: "vwb-pipe-file", "data-dim": path ? "false" : "true" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-file-label" }, raw), path ? /* @__PURE__ */ import_react24.default.createElement(
    "a",
    {
      className: "vwb-pipe-open",
      href: mediaUrl(slug, path),
      target: "_blank",
      rel: "noreferrer",
      title: `打开 ${path}`
    },
    "打开",
    /* @__PURE__ */ import_react24.default.createElement(Icon, { name: "right", size: 10 })
  ) : /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-file-dim" }, "无文件路径"));
}
function ChecksList({ checks }) {
  return /* @__PURE__ */ import_react24.default.createElement("ul", { className: "vwb-doctor-list vwb-pipe-checks", "aria-label": "工位检查结果" }, checks.map((check, index) => {
    const warn = Boolean(check.ok) && check.level === "warn";
    return /* @__PURE__ */ import_react24.default.createElement(
      "li",
      {
        className: "vwb-check",
        "data-ok": check.ok ? "true" : "false",
        "data-level": warn ? "warn" : void 0,
        key: `${check.id ?? "check"}-${index}`
      },
      /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-check-icon", "aria-hidden": "true" }, check.ok ? warn ? "⚠" : "✓" : "✗"),
      /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-check-name" }, check.id || `check-${index + 1}`, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-visually-hidden" }, check.ok ? warn ? "：提醒" : "：通过" : "：未通过")),
      /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-check-detail" }, check.msg),
      (warn || !check.ok) && check.fix ? /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-check-fix" }, check.fix) : null
    );
  }));
}
function StationActions({
  station,
  merged,
  busyKind,
  note,
  onAction,
  onCopyTask,
  toolTab,
  onNavigate
}) {
  const busy = Boolean(busyKind);
  const canClaim = station.kind === "model" || station.kind === "auto+model";
  const canRun = station.kind === "auto" || station.kind === "auto+model";
  const hasOutputs = (station.outputs ?? []).length > 0;
  const canDecide = isConfirmStation(station) && merged.status === "awaiting_confirm";
  const claimBlocked = !station.ready ? `前置工位还没通过：${(station.blockedBy ?? []).map((dep) => `${dep.id}（${STATUS_LABEL_FALLBACK[dep.status] ?? dep.status}）`).join("、")}` : merged.status === "passed" ? "这站已经通过；要重做请先退回" : "";
  const button = (kind, label, options = {}) => /* @__PURE__ */ import_react24.default.createElement(
    "button",
    {
      type: "button",
      className: `vwb-btn vwb-btn--sm${options.primary ? " vwb-btn--primary" : ""}${options.danger ? " vwb-btn--danger" : ""}`,
      onClick: () => onAction(kind, station, note),
      disabled: busy || Boolean(options.disabled),
      title: options.title || label,
      key: kind
    },
    busyKind === kind ? "处理中…" : label
  );
  return /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-actions" }, canClaim ? button("claim", "领工位", {
    disabled: Boolean(claimBlocked),
    title: claimBlocked || "生成任务包（stations-run/<站>/task.md），状态置进行中",
    primary: !claimBlocked && merged.status !== "active"
  }) : null, canRun ? button("run", "运行", {
    title: "自动工位：直接调现有工具（入队或同步跑）",
    primary: station.kind === "auto"
  }) : null, hasOutputs ? button("submit", "交件", {
    title: "把输出快照成新版本并跑检查",
    primary: canClaim && Boolean(claimBlocked) ? false : true
  }) : null, button("check", "跑检查", {
    disabled: !merged.version,
    title: merged.version ? "只跑检查，不交件" : "还没交件：没有版本可检查"
  }), canDecide ? button("approve", "通过", { primary: true, title: "通过后下游解锁" }) : null, canDecide ? button("reject", "退回", {
    danger: true,
    disabled: note.trim() === "",
    title: note.trim() === "" ? "退回要写原因（在下面备注里写）" : "退回并写进确认记录"
  }) : null, toolTab ? /* @__PURE__ */ import_react24.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-pipe-tool",
      onClick: () => onNavigate?.({ name: "project", slug: station.slug ?? "", tab: toolTab }),
      title: `去「${TAB_LABEL[toolTab] ?? toolTab}」页手动处理这一站`
    },
    "去",
    TAB_LABEL[toolTab] ?? toolTab,
    "页",
    /* @__PURE__ */ import_react24.default.createElement(Icon, { name: "right", size: 10 })
  ) : null, station.kind !== "auto" ? /* @__PURE__ */ import_react24.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-pipe-tool",
      onClick: () => onCopyTask(station),
      title: "复制任务包全文（给接单模型）"
    },
    /* @__PURE__ */ import_react24.default.createElement(Icon, { name: "copy", size: 11 }),
    "复制任务包"
  ) : null);
}
function StationDetail({
  slug,
  station,
  detail,
  busyKind,
  note,
  feedback,
  onNote,
  onAction,
  onCopyTask,
  onNavigate,
  onDismissFeedback
}) {
  const loaded = detail?.data ?? null;
  const merged = loaded ? { ...station, ...loaded } : station;
  const toolTab = TOOL_TABS[station.id];
  const stationMd = loaded?.stationMd ?? "";
  const example = loaded?.example ?? null;
  const task = loaded?.task ?? "";
  const versions = Array.isArray(loaded?.versions) ? loaded.versions : [];
  const checks = Array.isArray(merged.checks) ? merged.checks : [];
  const passedCount = checks.filter((check) => check.ok).length;
  const warnCount = checks.filter((check) => check.ok && check.level === "warn").length;
  const kind = kindMeta(station.kind);
  const confirmText = confirmHint(station.confirm);
  return /* @__PURE__ */ import_react24.default.createElement(
    "div",
    {
      className: "vwb-pipe-detail",
      id: `pipe-detail-${station.id}`,
      role: "region",
      "aria-label": `${stationLabel(station)} ${station.name} 工位详情`
    },
    detail?.loading && !loaded ? /* @__PURE__ */ import_react24.default.createElement(InlineSkeleton, { lines: 4 }) : null,
    detail?.error ? /* @__PURE__ */ import_react24.default.createElement(ErrorBanner, { title: "工位详情没加载出来", message: detail.error }) : null,
    merged.status === "expired" ? /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-warn", role: "status" }, /* @__PURE__ */ import_react24.default.createElement("span", { "aria-hidden": "true" }, "⚠"), /* @__PURE__ */ import_react24.default.createElement("span", null, /* @__PURE__ */ import_react24.default.createElement("strong", null, "上游改过，这站需要重做"), station.reason ? `——${station.reason}` : null)) : null,
    merged.status === "rejected" && merged.reason ? /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-danger", role: "status" }, /* @__PURE__ */ import_react24.default.createElement("span", { "aria-hidden": "true" }, "✗"), /* @__PURE__ */ import_react24.default.createElement("span", null, "这站被退回了：", merged.reason)) : null,
    merged.status === "awaiting_confirm" && merged.needsConfirmReason ? /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-info", role: "status" }, /* @__PURE__ */ import_react24.default.createElement("span", { "aria-hidden": "true" }, "🛑"), /* @__PURE__ */ import_react24.default.createElement("span", null, "开哥要确认什么：", merged.needsConfirmReason)) : null,
    feedback && feedback.id === station.id ? feedback.tone === "bad" ? /* @__PURE__ */ import_react24.default.createElement(ErrorBanner, { title: feedback.title, message: feedback.message, onDismiss: onDismissFeedback }) : /* @__PURE__ */ import_react24.default.createElement(
      NoticeBanner,
      {
        tone: feedback.tone,
        title: feedback.title,
        text: feedback.message,
        onDismiss: onDismissFeedback
      }
    ) : null,
    /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-detail-top" }, /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-detail-meta" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-kind" }, /* @__PURE__ */ import_react24.default.createElement("span", { "aria-hidden": "true" }, kind.icon), kind.label), confirmText ? /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-badge vwb-badge--warn", title: confirmText }, "🛑 ", confirmText) : null, merged.flagged ? /* @__PURE__ */ import_react24.default.createElement(
      "span",
      {
        className: "vwb-badge vwb-badge--bad",
        title: "连续 3 次交件检查未过，core 标记为交开哥处理"
      },
      "已交 ",
      merged.attempts ?? "?",
      " 次未过 · 交开哥处理"
    ) : null, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-chip" }, "更新 ", merged.updatedAtLabel || "—"), /* @__PURE__ */ import_react24.default.createElement("code", { className: "vwb-pipe-taskfile", title: merged.taskFile }, merged.taskFile)), /* @__PURE__ */ import_react24.default.createElement(
      StationActions,
      {
        station: { ...station, slug },
        merged,
        busyKind,
        note,
        onAction,
        onCopyTask,
        toolTab,
        onNavigate
      }
    )),
    /* @__PURE__ */ import_react24.default.createElement("label", { className: "vwb-pipe-note" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-note-label" }, "备注（退回必填；交件 / 通过可留空）", /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-note-count" }, note.length, " / 200")), /* @__PURE__ */ import_react24.default.createElement(
      "textarea",
      {
        className: "vwb-textarea vwb-pipe-note-input",
        rows: 2,
        value: note,
        onChange: (event) => onNote(event.target.value.slice(0, 200)),
        placeholder: merged.status === "awaiting_confirm" ? "例如：第二句太书面，改成口语；钩子直接说俯卧撑" : "例如：按检查器最后一条改完重交"
      }
    )),
    /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-grid" }, /* @__PURE__ */ import_react24.default.createElement("section", { className: "vwb-pipe-card", "aria-label": "工位卡" }, /* @__PURE__ */ import_react24.default.createElement("header", { className: "vwb-pipe-card-head" }, /* @__PURE__ */ import_react24.default.createElement("h4", { className: "vwb-pipe-card-title" }, "工位卡"), /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-muted vwb-mono" }, station.id, "/STATION.md")), /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-md" }, renderMarkdown(stationMd) ?? /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-dim" }, "没读到 STATION.md（Host 的 stationMd 为空）：先确认 stations/", station.id, "/STATION.md 在不在。")), /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-source" }, "工位说明来自 stations/", station.id, "/STATION.md")), /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-side" }, /* @__PURE__ */ import_react24.default.createElement("section", { className: "vwb-pipe-card", "aria-label": "输入" }, /* @__PURE__ */ import_react24.default.createElement("header", { className: "vwb-pipe-card-head" }, /* @__PURE__ */ import_react24.default.createElement("h4", { className: "vwb-pipe-card-title" }, "输入"), /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-muted" }, "来自上游工位")), (merged.inputs ?? []).length > 0 ? /* @__PURE__ */ import_react24.default.createElement("ul", { className: "vwb-pipe-files" }, merged.inputs.map((input, index) => /* @__PURE__ */ import_react24.default.createElement(FileRow, { slug, raw: input, key: `in-${index}` }))) : /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-dim" }, "这一站不读上游文件。")), /* @__PURE__ */ import_react24.default.createElement("section", { className: "vwb-pipe-card", "aria-label": "输出与已交版本" }, /* @__PURE__ */ import_react24.default.createElement("header", { className: "vwb-pipe-card-head" }, /* @__PURE__ */ import_react24.default.createElement("h4", { className: "vwb-pipe-card-title" }, "输出"), /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-muted" }, versions.length > 0 ? `已交 ${versions.length} 版` : "还没交过")), /* @__PURE__ */ import_react24.default.createElement("ul", { className: "vwb-pipe-files" }, (merged.outputs ?? []).map((output, index) => /* @__PURE__ */ import_react24.default.createElement(FileRow, { slug, raw: output, key: `out-${index}` }))), /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-versions" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-versions-label" }, "已交版本"), versions.length > 0 ? versions.map((version) => /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-verchip", key: version }, version)) : /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-dim" }, "还没有版本"))), /* @__PURE__ */ import_react24.default.createElement("section", { className: "vwb-pipe-card", "aria-label": "任务包" }, /* @__PURE__ */ import_react24.default.createElement("header", { className: "vwb-pipe-card-head" }, /* @__PURE__ */ import_react24.default.createElement("h4", { className: "vwb-pipe-card-title" }, "任务包"), station.kind !== "auto" ? /* @__PURE__ */ import_react24.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--sm",
        onClick: () => onCopyTask(station),
        title: "复制任务包全文（通用规则 + STATION.md + 输入 + 示例 + 交件方式）"
      },
      /* @__PURE__ */ import_react24.default.createElement(Icon, { name: "copy", size: 11 }),
      "复制任务包"
    ) : null), task ? /* @__PURE__ */ import_react24.default.createElement("details", { className: "vwb-pipe-fold" }, /* @__PURE__ */ import_react24.default.createElement("summary", null, "任务包全文（", Math.round(task.length / 1024), " KB，可复制给接单模型）"), /* @__PURE__ */ import_react24.default.createElement("pre", { className: "vwb-pipe-pre" }, task)) : station.kind === "auto" ? /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-dim" }, "自动工位不用任务包：点「运行」让工作台工具直接跑，跑完回来「交件」让检查器核产物。") : /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-dim" }, "还没有任务包：先点「领工位」生成 stations-run/", station.id, "/task.md，再回来复制。")), example ? /* @__PURE__ */ import_react24.default.createElement("details", { className: "vwb-pipe-fold vwb-pipe-card", "aria-label": "输出示例" }, /* @__PURE__ */ import_react24.default.createElement("summary", null, "输出示例 output.example.json（EP.05 真实结构）"), /* @__PURE__ */ import_react24.default.createElement("pre", { className: "vwb-pipe-pre" }, JSON.stringify(example, null, 2))) : null)),
    /* @__PURE__ */ import_react24.default.createElement("section", { className: "vwb-pipe-card vwb-pipe-checkcard", "aria-label": "检查结果" }, /* @__PURE__ */ import_react24.default.createElement("header", { className: "vwb-pipe-card-head" }, /* @__PURE__ */ import_react24.default.createElement("h4", { className: "vwb-pipe-card-title" }, "检查结果"), /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-muted" }, checks.length > 0 ? `${passedCount}/${checks.length} 条通过${warnCount > 0 ? ` · ${warnCount} 条提醒` : ""}${passedCount === checks.length ? " · 全过" : " · 有 ✗ 按「怎么改」改"}` : "还没跑过")), checks.length > 0 ? /* @__PURE__ */ import_react24.default.createElement(ChecksList, { checks }) : /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-dim" }, "交件后会自动跑检查；也可以点「跑检查」。检查结果逐条来自检查器（", station.id, "）， 带 ✗ 的会写清怎么改。"), /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-source" }, "检查项来自检查器（packages/core/src/stations/checks/", station.id, ".js），不是工位卡里抄的"))
  );
}
function PipelinePage({ slug, pushToast, onNavigate }) {
  const [list, setList] = (0, import_react24.useState)({ status: "loading", stations: [], summary: null, error: "" });
  const [refreshing, setRefreshing] = (0, import_react24.useState)(false);
  const [openId, setOpenId] = (0, import_react24.useState)("");
  const [details, setDetails] = (0, import_react24.useState)({});
  const [busyKey, setBusyKey] = (0, import_react24.useState)("");
  const [notes, setNotes] = (0, import_react24.useState)({});
  const [feedback, setFeedback] = (0, import_react24.useState)(null);
  const openIdRef = (0, import_react24.useRef)(openId);
  openIdRef.current = openId;
  const detailsRef = (0, import_react24.useRef)(details);
  detailsRef.current = details;
  const load = (0, import_react24.useCallback)(
    async (options = {}) => {
      const silent = Boolean(options.silent);
      if (!slug) return;
      if (silent) setRefreshing(true);
      else setList({ status: "loading", stations: [], summary: null, error: "" });
      try {
        const data = await getStations(slug);
        setList({
          status: "ready",
          stations: Array.isArray(data.stations) ? data.stations : [],
          summary: data.summary ?? null,
          error: ""
        });
        const current = openIdRef.current;
        if (current) {
          try {
            const detail = await getStation(slug, current);
            setDetails((rest) => ({
              ...rest,
              [current]: { loading: false, error: "", data: detail }
            }));
          } catch {
          }
        }
      } catch (cause) {
        const message = messageOf7(cause);
        if (silent) pushToast?.(`刷新流水线失败：${message}`, "bad");
        else setList({ status: "error", stations: [], summary: null, error: message });
      } finally {
        if (silent) setRefreshing(false);
      }
    },
    [pushToast, slug]
  );
  (0, import_react24.useEffect)(() => {
    load();
  }, [load]);
  (0, import_react24.useEffect)(() => {
    setOpenId("");
    setDetails({});
    setNotes({});
    setFeedback(null);
  }, [slug]);
  const loadDetail = (0, import_react24.useCallback)(
    async (stationId) => {
      setDetails((rest) => ({
        ...rest,
        [stationId]: { ...rest[stationId] ?? {}, loading: true, error: "" }
      }));
      try {
        const detail = await getStation(slug, stationId);
        setDetails((rest) => ({ ...rest, [stationId]: { loading: false, error: "", data: detail } }));
      } catch (cause) {
        setDetails((rest) => ({
          ...rest,
          [stationId]: { loading: false, error: messageOf7(cause), data: rest[stationId]?.data ?? null }
        }));
      }
    },
    [slug]
  );
  const toggleRow = (0, import_react24.useCallback)(
    (stationId) => {
      if (openIdRef.current === stationId) {
        setOpenId("");
        return;
      }
      setOpenId(stationId);
      setFeedback(null);
      const current = detailsRef.current[stationId];
      if (!current?.data) loadDetail(stationId);
    },
    [loadDetail]
  );
  const refreshOne = (0, import_react24.useCallback)(
    async (stationId) => {
      try {
        const data = await getStations(slug);
        setList({
          status: "ready",
          stations: Array.isArray(data.stations) ? data.stations : [],
          summary: data.summary ?? null,
          error: ""
        });
      } catch (cause) {
        setList((rest) => ({ ...rest, error: messageOf7(cause) }));
      }
      try {
        const detail = await getStation(slug, stationId);
        setDetails((rest) => ({ ...rest, [stationId]: { loading: false, error: "", data: detail } }));
      } catch (cause) {
        setDetails((rest) => ({
          ...rest,
          [stationId]: {
            loading: false,
            error: messageOf7(cause),
            data: rest[stationId]?.data ?? null
          }
        }));
      }
    },
    [slug]
  );
  const describeResult = (0, import_react24.useCallback)((kind, station, result) => {
    if (!result) return "完成。";
    if (kind === "claim") {
      return `任务包已生成：${result.taskFile ?? ""}（复制给接单模型；写完点「交件」）。`;
    }
    if (kind === "submit") {
      const version = result.version ? `${result.version} ` : "";
      if (result.status === "rejected") {
        return `交件完成（${version}）但检查未过：${result.reason || "看下面的检查结果"}`;
      }
      if (result.status === "awaiting_confirm") {
        return `交件完成（${version}），确认点：等开哥点「通过」或「退回」。`;
      }
      return `交件完成（${version}），检查全过，下游解锁。`;
    }
    if (kind === "check") {
      return `检查通过（${result.version ?? ""}，${(result.results ?? []).length} 条）。`;
    }
    if (kind === "run") {
      if (result.queued) {
        return `已入队：${result.job?.label ?? "任务"}（排队中）。到「成片」页能看队列进度；跑完回来「交件」。`;
      }
      return result.message || "运行完成。";
    }
    if (kind === "approve") return `已通过 ${station.id}，下游解锁。`;
    if (kind === "reject") return `已退回 ${station.id}，原因写进确认记录，下一轮按它改。`;
    return "完成。";
  }, []);
  const handleAction = (0, import_react24.useCallback)(
    async (kind, station, note) => {
      if (!station?.id || busyKey) return;
      const key = `${station.id}:${kind}`;
      setBusyKey(key);
      setFeedback(null);
      try {
        let result = null;
        if (kind === "claim") result = await claimStation(slug, station.id, { by: "model" });
        else if (kind === "submit") result = await submitStation(slug, station.id, { note });
        else if (kind === "check") result = await checkStation(slug, station.id);
        else if (kind === "run") result = await runStation(slug, station.id);
        else if (kind === "approve") result = await approveStation(slug, station.id, note);
        else if (kind === "reject") result = await rejectStation(slug, station.id, note);
        if (result === null) return;
        const text = describeResult(kind, station, result);
        const tone = kind === "reject" ? "warn" : kind === "submit" && result.status === "rejected" ? "warn" : "ok";
        setFeedback({ id: station.id, tone, title: `${ACTION_TITLE[kind]}完成`, message: text });
        pushToast?.(text, tone);
        if (kind !== "submit" || result.status !== "rejected") {
          setNotes((rest) => ({ ...rest, [station.id]: "" }));
        }
      } catch (cause) {
        const message = messageOf7(cause);
        setFeedback({
          id: station.id,
          tone: "bad",
          title: ACTION_FAIL_TITLE[kind] ?? "操作没有完成",
          message
        });
      } finally {
        setBusyKey("");
        await refreshOne(station.id);
      }
    },
    [busyKey, describeResult, pushToast, refreshOne, slug]
  );
  const handleCopyTask = (0, import_react24.useCallback)(
    async (station) => {
      const task = String(detailsRef.current[station.id]?.data?.task ?? "");
      if (task.trim() === "") {
        setFeedback({
          id: station.id,
          tone: "warn",
          title: "还没有任务包",
          message: station.kind === "auto" ? "自动工位没有任务包：点「运行」让工作台工具直接跑。" : `先点「领工位」生成任务包（stations-run/${station.id}/task.md），再回来复制。`
        });
        return;
      }
      const ok = await copyText(task);
      if (ok) {
        pushToast?.(
          `任务包已复制（${stationLabel(station)} ${station.name}，${Math.round(task.length / 1024)} KB）。`,
          "ok"
        );
        setFeedback({
          id: station.id,
          tone: "ok",
          title: "任务包已复制",
          message: "粘贴给接单模型即可；模型只需要看这一份，不用看别的工位卡。"
        });
      } else {
        setFeedback({
          id: station.id,
          tone: "bad",
          title: "复制失败",
          message: "浏览器不允许写剪贴板：展开下面的「任务包全文」，手动选中复制。"
        });
      }
    },
    [pushToast]
  );
  const stations = list.stations;
  const byId = (0, import_react24.useMemo)(() => new Map(stations.map((station) => [station.id, station])), [stations]);
  const total = stations.length > 0 ? stations.length : 14;
  const counts = list.summary?.counts ?? {};
  const countsComputed = (0, import_react24.useMemo)(() => {
    const result = {};
    for (const station of stations) result[station.status] = (result[station.status] ?? 0) + 1;
    return result;
  }, [stations]);
  const summaryCounts = Object.keys(counts).length > 0 ? counts : countsComputed;
  const openStation = stations.find((station) => station.id === openId) ?? null;
  if (list.status === "loading") {
    return /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-page vwb-pipe" }, /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react24.default.createElement("div", null, /* @__PURE__ */ import_react24.default.createElement("h2", { className: "vwb-page-title" }, "流水线"), /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-page-sub" }, "正在读取 14 个工位的状态…"))), /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-list", "aria-hidden": "true" }, Array.from({ length: 8 }, (_, index) => /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-skel vwb-pipe-skel", key: index }))));
  }
  if (list.status === "error") {
    return /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-page vwb-pipe" }, /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react24.default.createElement("div", null, /* @__PURE__ */ import_react24.default.createElement("h2", { className: "vwb-page-title" }, "流水线"), /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-page-sub" }, "项目：", slug || "未选择"))), /* @__PURE__ */ import_react24.default.createElement(
      ErrorPanel,
      {
        title: "流水线没加载出来",
        message: list.error,
        onRetry: () => load(),
        retryLabel: "重新加载"
      }
    ));
  }
  return /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-page vwb-pipe" }, /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react24.default.createElement("div", null, /* @__PURE__ */ import_react24.default.createElement("h2", { className: "vwb-page-title" }, "流水线"), /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-page-sub" }, "14 个工位一站一站做：模型领任务包写产物，自动站一键跑，4 个确认点等开哥点头；上游出新版本会把下游标成「过期」。")), /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react24.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: refreshing,
      "aria-label": "刷新流水线状态"
    },
    /* @__PURE__ */ import_react24.default.createElement(Icon, { name: "refresh", size: 13, className: refreshing ? "vwb-spin" : "" }),
    refreshing ? "刷新中…" : "刷新"
  ))), /* @__PURE__ */ import_react24.default.createElement("section", { className: "vwb-pipe-summary", "aria-label": "14 站进度汇总" }, /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-counts" }, SUMMARY_KEYS.map((item) => /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-count", "data-tone": item.tone, key: item.key }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-count-num" }, summaryCounts[item.key] ?? 0), item.label))), /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-total" }, "共 ", /* @__PURE__ */ import_react24.default.createElement("strong", null, total), " 站 · 通过 ", /* @__PURE__ */ import_react24.default.createElement("strong", null, summaryCounts.passed ?? 0), "/", total)), list.error ? /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-error", role: "alert" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-error-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react24.default.createElement(Icon, { name: "alert", size: 14 })), /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-error-body" }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-error-title" }, "刷新失败（列表还是上一次的）"), /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-error-text" }, list.error))) : null, /* @__PURE__ */ import_react24.default.createElement("ol", { className: "vwb-pipe-list" }, stations.map((station) => {
    const open = openId === station.id;
    const kind = kindMeta(station.kind);
    const tone = statusToneOf(station);
    const confirmText = confirmHint(station.confirm);
    return /* @__PURE__ */ import_react24.default.createElement(
      "li",
      {
        className: "vwb-pipe-row",
        "data-status": station.status,
        "data-open": open ? "true" : "false",
        key: station.id
      },
      /* @__PURE__ */ import_react24.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-pipe-rowhead",
          onClick: () => toggleRow(station.id),
          "aria-expanded": open,
          "aria-controls": `pipe-detail-${station.id}`,
          title: `${station.id} ${station.name}：${statusLabelOf(station)}`
        },
        /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-icon", "aria-hidden": "true", title: kind.label }, kind.icon),
        /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-num" }, stationLabel(station)),
        /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-name" }, station.name, isConfirmStation(station) ? /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-gate", title: confirmText || "确认点" }, "🛑") : null, station.flagged ? /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-badge vwb-badge--bad", title: "连续 3 次交件检查未过，交开哥处理" }, "交开哥") : null),
        /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pill", "data-tone": tone }, /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pill-dot", "aria-hidden": "true" }), statusLabelOf(station)),
        /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-version vwb-mono" }, station.version || "—"),
        /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-by", title: `接单人：${station.claimedBy || "还没人接"}` }, station.claimedBy || "未接单"),
        /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-deps" }, depsHint(station, byId)),
        /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-down" }, downstreamHint(station, stations)),
        /* @__PURE__ */ import_react24.default.createElement("span", { className: "vwb-pipe-chev", "aria-hidden": "true" }, open ? "▾" : "▸")
      ),
      station.status === "expired" ? /* @__PURE__ */ import_react24.default.createElement("div", { className: "vwb-pipe-reason", role: "note" }, /* @__PURE__ */ import_react24.default.createElement("span", { "aria-hidden": "true" }, "⚠"), /* @__PURE__ */ import_react24.default.createElement("span", null, expiredReason(station, byId))) : null,
      open ? /* @__PURE__ */ import_react24.default.createElement(
        StationDetail,
        {
          slug,
          station,
          detail: details[station.id],
          busyKind: busyKey.startsWith(`${station.id}:`) ? busyKey.slice(station.id.length + 1) : "",
          note: notes[station.id] ?? "",
          feedback,
          onNote: (value) => setNotes((rest) => ({ ...rest, [station.id]: value })),
          onAction: handleAction,
          onCopyTask: handleCopyTask,
          onNavigate,
          onDismissFeedback: () => setFeedback(null)
        }
      ) : null
    );
  })), openStation ? null : /* @__PURE__ */ import_react24.default.createElement("p", { className: "vwb-pipe-hint" }, "点任意一行展开：工位卡 / 输入 / 输出 / 任务包 / 检查结果 / 操作按钮。"));
}

// client-src/pages/CopyEditorPage.jsx
var import_react28 = __toESM(require("react"), 1);

// client-src/components/CopyMetricsBar.jsx
var import_react25 = __toESM(require("react"), 1);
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
  return /* @__PURE__ */ import_react25.default.createElement(
    "section",
    {
      className: "vwb-metrics",
      "data-over": over ? "true" : "false",
      "aria-label": "文案实时指标"
    },
    /* @__PURE__ */ import_react25.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-label" }, "总字数"), /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react25.default.createElement("strong", null, data.chars), /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-unit" }, "/ ", data.maxChars, " 字"))),
    /* @__PURE__ */ import_react25.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-label" }, "口播秒"), /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react25.default.createElement("strong", null, formatSeconds(data.spokenSeconds)), /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-unit" }, "s"))),
    /* @__PURE__ */ import_react25.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-label" }, "示范动作"), /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react25.default.createElement("strong", null, data.demoActions), /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-unit" }, "个 × ", formatSeconds(data.demoSec), " s"))),
    /* @__PURE__ */ import_react25.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-label" }, "估算总长"), /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react25.default.createElement("strong", null, formatSeconds(data.estimatedSeconds)), /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-unit" }, "s / ", data.maxSec, " s"))),
    /* @__PURE__ */ import_react25.default.createElement("div", { className: "vwb-metric vwb-metric--status", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-badge", "data-over": over ? "true" : "false" }, over ? "⚠ " : "✓ ", budgetText), analyzing ? /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-analyzing" }, /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-dot vwb-dot--pulse", "aria-hidden": "true" }), "实时检查中…") : /* @__PURE__ */ import_react25.default.createElement("span", { className: "vwb-metric-analyzing vwb-muted" }, data.lines, " 句口播", data.silentLines > 0 ? ` · ${data.silentLines} 句静音` : ""))
  );
}

// client-src/components/ProblemList.jsx
var import_react26 = __toESM(require("react"), 1);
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
  const titleId = (0, import_react26.useId)();
  const sorted = sortProblems(problems);
  const errors = sorted.filter((problem) => problem.code === "banned").length;
  const warnings = sorted.length - errors;
  return /* @__PURE__ */ import_react26.default.createElement("section", { className: "vwb-panel vwb-problems", "aria-labelledby": titleId }, /* @__PURE__ */ import_react26.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react26.default.createElement("h3", { className: "vwb-panel-title", id: titleId }, "问题清单"), /* @__PURE__ */ import_react26.default.createElement("span", { className: "vwb-panel-count" }, sorted.length === 0 ? "无问题" : `${warnings + errors} 条`)), sorted.length === 0 ? /* @__PURE__ */ import_react26.default.createElement("p", { className: "vwb-problems-empty" }, "没有发现问题：禁词 0、数字都有出处、句子没超长。保存前再通读一遍语气就行。") : /* @__PURE__ */ import_react26.default.createElement("ul", { className: "vwb-problem-list" }, sorted.map((problem, index) => /* @__PURE__ */ import_react26.default.createElement("li", { key: `${problem.key}-${problem.code}-${index}` }, /* @__PURE__ */ import_react26.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-problem",
      "data-tone": CODE_TONE[problem.code] ?? "style",
      "data-active": activeKey === problem.key ? "true" : "false",
      onClick: () => onJump?.(problem.key),
      title: `跳到 ${problem.key} 句`
    },
    /* @__PURE__ */ import_react26.default.createElement("span", { className: "vwb-problem-key" }, problem.key),
    /* @__PURE__ */ import_react26.default.createElement("span", { className: "vwb-problem-body" }, /* @__PURE__ */ import_react26.default.createElement("span", { className: "vwb-problem-label" }, CODE_LABEL[problem.code] ?? "提示"), /* @__PURE__ */ import_react26.default.createElement("span", { className: "vwb-problem-message" }, problem.message))
  )))), /* @__PURE__ */ import_react26.default.createElement("p", { className: "vwb-problem-legend" }, /* @__PURE__ */ import_react26.default.createElement("span", null, /* @__PURE__ */ import_react26.default.createElement("span", { className: "vwb-legend-dot", "data-tone": "bad", "aria-hidden": "true" }), "禁词"), /* @__PURE__ */ import_react26.default.createElement("span", null, /* @__PURE__ */ import_react26.default.createElement("span", { className: "vwb-legend-dot", "data-tone": "warn", "aria-hidden": "true" }), "数字 / 长句"), /* @__PURE__ */ import_react26.default.createElement("span", null, /* @__PURE__ */ import_react26.default.createElement("span", { className: "vwb-legend-dot", "data-tone": "todo", "aria-hidden": "true" }), "风格"), analyzing ? /* @__PURE__ */ import_react26.default.createElement("span", { className: "vwb-muted" }, "检查中…") : null));
}

// client-src/components/ModelPanel.jsx
var import_react27 = __toESM(require("react"), 1);
var STREAM_TAIL = 400;
function messageOf8(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function ModelPanel({
  slug,
  pushToast,
  seedAction = "",
  seedSeq = 0,
  onApplyProposal
}) {
  const titleId = (0, import_react27.useId)();
  const [status, setStatus] = (0, import_react27.useState)({ loading: true, data: null, error: "" });
  const [running, setRunning] = (0, import_react27.useState)(null);
  const [elapsed, setElapsed] = (0, import_react27.useState)(0);
  const [result, setResult] = (0, import_react27.useState)(null);
  const [runError, setRunError] = (0, import_react27.useState)("");
  const runSeq = (0, import_react27.useRef)(0);
  const seedHandled = (0, import_react27.useRef)(0);
  const startedAt = (0, import_react27.useRef)(0);
  const loadStatus = (0, import_react27.useCallback)(async () => {
    setStatus({ loading: true, data: null, error: "" });
    try {
      const data = await getModelStatus();
      setStatus({ loading: false, data: data.model ?? null, error: "" });
    } catch (cause) {
      setStatus({ loading: false, data: null, error: messageOf8(cause) });
    }
  }, []);
  (0, import_react27.useEffect)(() => {
    loadStatus();
  }, [loadStatus]);
  (0, import_react27.useEffect)(() => {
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
  const labelOf = (0, import_react27.useCallback)(
    (actionId) => actions.find((item) => item.id === actionId)?.label ?? actionId,
    [actions]
  );
  const run = (0, import_react27.useCallback)(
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
        setRunError(messageOf8(cause));
        if (cause && cause.code === "model-unavailable") loadStatus();
      }
    },
    [labelOf, loadStatus, pushToast, running, slug, status.data]
  );
  (0, import_react27.useEffect)(() => {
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
  return /* @__PURE__ */ import_react27.default.createElement("section", { className: "vwb-panel vwb-model", "aria-labelledby": titleId }, /* @__PURE__ */ import_react27.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react27.default.createElement("h3", { className: "vwb-panel-title", id: titleId }, /* @__PURE__ */ import_react27.default.createElement(Icon, { name: "spark", size: 13 }), "模型助手"), /* @__PURE__ */ import_react27.default.createElement(
    "span",
    {
      className: "vwb-model-state",
      "data-available": status.loading ? "checking" : available ? "yes" : "no",
      title: status.data?.reason || ""
    },
    status.loading ? "检查中…" : status.error ? "状态未知" : available ? `${status.data.provider ?? "模型"} / ${status.data.model ?? ""}` : "不可用"
  )), status.loading ? /* @__PURE__ */ import_react27.default.createElement("p", { className: "vwb-muted vwb-model-line" }, "正在检查模型是否可用…") : status.error ? /* @__PURE__ */ import_react27.default.createElement("div", { className: "vwb-model-off" }, /* @__PURE__ */ import_react27.default.createElement("p", { className: "vwb-model-reason", role: "alert" }, /* @__PURE__ */ import_react27.default.createElement(Icon, { name: "alert", size: 13 }), "读不到模型状态：", status.error), /* @__PURE__ */ import_react27.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: loadStatus }, "重新检查")) : !available ? /* @__PURE__ */ import_react27.default.createElement("div", { className: "vwb-model-off" }, /* @__PURE__ */ import_react27.default.createElement("p", { className: "vwb-model-reason", role: "status" }, /* @__PURE__ */ import_react27.default.createElement(Icon, { name: "alert", size: 13 }), status.data?.reason || "模型暂不可用：宿主没有配置可用的模型。"), /* @__PURE__ */ import_react27.default.createElement("p", { className: "vwb-model-hint" }, "按钮先禁用。模型 key / 供应商由 DSH 宿主侧配置，去设置页可以检查运行环境。", /* @__PURE__ */ import_react27.default.createElement("a", { className: "vwb-link", href: "#/settings" }, "去设置"), /* @__PURE__ */ import_react27.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: loadStatus }, "重新检查")), /* @__PURE__ */ import_react27.default.createElement("div", { className: "vwb-model-actions" }, actions.map((item) => /* @__PURE__ */ import_react27.default.createElement(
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
  )))) : /* @__PURE__ */ import_react27.default.createElement(import_react27.default.Fragment, null, /* @__PURE__ */ import_react27.default.createElement("p", { className: "vwb-model-line vwb-muted" }, "只产出草稿，不自动落盘；用「填入编辑器」再自己保存新版本。"), /* @__PURE__ */ import_react27.default.createElement("div", { className: "vwb-model-actions" }, actions.map((item) => /* @__PURE__ */ import_react27.default.createElement(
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
    /* @__PURE__ */ import_react27.default.createElement(Icon, { name: "spark", size: 12 }),
    item.label
  )))), runError ? /* @__PURE__ */ import_react27.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react27.default.createElement(Icon, { name: "alert", size: 13 }), /* @__PURE__ */ import_react27.default.createElement("span", null, runError)) : null, running ? /* @__PURE__ */ import_react27.default.createElement("div", { className: "vwb-model-running", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react27.default.createElement("p", { className: "vwb-model-running-line" }, /* @__PURE__ */ import_react27.default.createElement("span", { className: "vwb-dot vwb-dot--pulse", "aria-hidden": "true" }), "正在", labelOf(running.action), "… 已用 ", elapsed.toFixed(1), " s"), running.text ? /* @__PURE__ */ import_react27.default.createElement("pre", { className: "vwb-model-stream", "aria-hidden": "true" }, running.text.slice(-STREAM_TAIL)) : /* @__PURE__ */ import_react27.default.createElement("p", { className: "vwb-muted vwb-model-line" }, "模型正在生成；接口一次性返回时，这里先显示这行，结果出来后展开看全文。")) : null, result ? /* @__PURE__ */ import_react27.default.createElement("div", { className: "vwb-model-result", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react27.default.createElement("div", { className: "vwb-model-result-head" }, /* @__PURE__ */ import_react27.default.createElement("strong", null, labelOf(result.action), "完成"), /* @__PURE__ */ import_react27.default.createElement("span", { className: `vwb-badge ${savedVersion ? "vwb-badge--ok" : "vwb-badge--dim"}` }, savedVersion ? `已保存为 ${savedVersion}` : "仅供参考（未保存）")), /* @__PURE__ */ import_react27.default.createElement("p", { className: "vwb-model-result-meta" }, result.model ? `模型 ${result.model}` : "", usage.totalTokens ? `${result.model ? " · " : ""}${usage.totalTokens} tokens` : "", proposalCount ? ` · 提案 ${proposalCount}` : ""), proposalCount ? /* @__PURE__ */ import_react27.default.createElement("p", { className: "vwb-model-line vwb-muted" }, "草稿还没写进页面：点「填入编辑器」检查后再保存成新版本。") : null, /* @__PURE__ */ import_react27.default.createElement("details", { className: "vwb-report" }, /* @__PURE__ */ import_react27.default.createElement("summary", null, "查看完整结果（", String(result.text ?? "").length, " 字）"), /* @__PURE__ */ import_react27.default.createElement("pre", { className: "vwb-report-text" }, result.text)), /* @__PURE__ */ import_react27.default.createElement("div", { className: "vwb-btn-row" }, canApply ? /* @__PURE__ */ import_react27.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-btn--primary",
      onClick: () => onApplyProposal?.(result)
    },
    "填入编辑器"
  ) : null, /* @__PURE__ */ import_react27.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: onCopyResult }, "复制结果"))) : null);
}

// client-src/pages/CopyEditorPage.jsx
var ANALYZE_DEBOUNCE_MS = 250;
var CPS = 5;
function messageOf9(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function blankLine(key = "") {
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
function templateNameOf(template, key) {
  const scene = (template?.scenes ?? []).find((item) => item.key === key);
  return scene?.name ?? "";
}
function CopyEditorPage({ slug, pushToast }) {
  const [loading, setLoading] = (0, import_react28.useState)(true);
  const [error, setError] = (0, import_react28.useState)("");
  const [doc, setDoc] = (0, import_react28.useState)(null);
  const [versions, setVersions] = (0, import_react28.useState)([]);
  const [lines, setLines] = (0, import_react28.useState)([]);
  const [live, setLive] = (0, import_react28.useState)({ metrics: null, problems: [], ready: false });
  const [analyzing, setAnalyzing] = (0, import_react28.useState)(false);
  const [saving, setSaving] = (0, import_react28.useState)(false);
  const [viewId, setViewId] = (0, import_react28.useState)(null);
  const [historyView, setHistoryView] = (0, import_react28.useState)(null);
  const [diff, setDiff] = (0, import_react28.useState)(null);
  const [report, setReport] = (0, import_react28.useState)(null);
  const [activeKey, setActiveKey] = (0, import_react28.useState)("");
  const [announce, setAnnounce] = (0, import_react28.useState)("");
  const [seed, setSeed] = (0, import_react28.useState)({ action: "", seq: 0 });
  const [template, setTemplate] = (0, import_react28.useState)({
    status: "loading",
    src: "",
    scenes: [],
    keys: [],
    error: ""
  });
  const [skeleton, setSkeleton] = (0, import_react28.useState)(null);
  const [copyGate, setCopyGate] = (0, import_react28.useState)(null);
  const [saveNotice, setSaveNotice] = (0, import_react28.useState)(null);
  const analyzeSeq = (0, import_react28.useRef)(0);
  const lineNodes = (0, import_react28.useRef)(/* @__PURE__ */ new Map());
  const textareaRefs = (0, import_react28.useRef)(/* @__PURE__ */ new Map());
  const skeletonSeeded = (0, import_react28.useRef)("");
  const applyProjectGate = (0, import_react28.useCallback)((project) => {
    if (!project || typeof project !== "object") return;
    const stages = Array.isArray(project.stages) ? project.stages : [];
    const stage = stages.find((item) => item?.id === "copy") ?? null;
    if (!stage) {
      setCopyGate(null);
      return;
    }
    const stale = project.stale && typeof project.stale === "object" ? project.stale : {};
    setCopyGate({
      state: stage.state,
      stateLabel: stage.stateLabel ?? "",
      version: stage.version ?? "",
      note: stage.note ?? "",
      staleCount: Object.keys(stale).length
    });
  }, []);
  (0, import_react28.useEffect)(() => {
    let alive = true;
    getTemplate().then((data) => {
      if (!alive) return;
      const scenes = Array.isArray(data?.scenes) ? data.scenes : [];
      setTemplate({
        status: "ready",
        src: String(data?.src ?? ""),
        scenes,
        keys: Array.isArray(data?.keys) ? data.keys : scenes.map((scene) => scene.key),
        error: ""
      });
    }).catch((cause) => {
      if (!alive) return;
      setTemplate((current) => ({
        ...current,
        status: "error",
        error: messageOf9(cause)
      }));
    });
    return () => {
      alive = false;
    };
  }, []);
  const load = (0, import_react28.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const [data, projectData] = await Promise.all([
          getCopy(slug),
          getProject(slug).catch(() => null)
        ]);
        const copy = data.copy ?? null;
        const nextVersions = Array.isArray(data.versions) ? data.versions : [];
        let nextLines = cloneLines(copy?.lines);
        let nextSkeleton = null;
        if (nextLines.length === 0 && nextVersions.length > 0) {
          const candidate = nextVersions.find((item) => item.current) ?? nextVersions[0];
          const lineCount = Number(candidate?.lines) || 0;
          const chars = Number(candidate?.chars) || 0;
          if (lineCount > 0 && chars === 0) {
            nextSkeleton = { version: candidate.id, note: candidate.note ?? "" };
          }
        }
        setDoc(copy);
        setVersions(nextVersions);
        setLines(nextLines);
        setSkeleton(nextSkeleton);
        if (!nextSkeleton) skeletonSeeded.current = "";
        setLive({ metrics: copy?.metrics ?? null, problems: copy?.problems ?? [], ready: true });
        setViewId(null);
        setHistoryView(null);
        setDiff(null);
        applyProjectGate(projectData?.project ?? null);
        setSaveNotice(null);
      } catch (cause) {
        if (silent) pushToast?.(`刷新失败：${messageOf9(cause)}`, "bad");
        else setError(messageOf9(cause));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [applyProjectGate, pushToast, slug]
  );
  (0, import_react28.useEffect)(() => {
    load();
  }, [load]);
  (0, import_react28.useEffect)(() => {
    if (!skeleton || lines.length > 0) return;
    if (template.status !== "ready" || template.scenes.length === 0) return;
    if (skeletonSeeded.current === skeleton.version) return;
    skeletonSeeded.current = skeleton.version;
    setLines(template.scenes.map((scene) => blankLine(scene.key)));
  }, [lines.length, skeleton, template]);
  (0, import_react28.useEffect)(() => {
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
  (0, import_react28.useEffect)(() => {
    for (const node of textareaRefs.current.values()) {
      node.style.height = "auto";
      node.style.height = `${Math.min(340, node.scrollHeight + 2)}px`;
    }
  }, [lines, viewId, historyView]);
  const editable = !viewId;
  const draftLines = editable ? lines : cloneLines(historyView?.lines);
  const templateKeys = (0, import_react28.useMemo)(
    () => new Set((template.scenes ?? []).map((scene) => scene.key)),
    [template]
  );
  const templateReady = template.status === "ready" && template.scenes.length > 0;
  const skeletonLines = (0, import_react28.useMemo)(
    () => skeleton && templateReady ? template.scenes.map((scene) => blankLine(scene.key)) : [],
    [skeleton, template.scenes, templateReady]
  );
  const baselineLines = doc && Array.isArray(doc.lines) && doc.lines.length > 0 ? doc.lines : skeletonLines;
  const dirty = (0, import_react28.useMemo)(() => {
    if (!doc) return false;
    if (skeleton && lines.length === 0) return false;
    return linesSignature(lines) !== linesSignature(baselineLines);
  }, [baselineLines, doc, lines, skeleton]);
  const unknownKeys = (0, import_react28.useMemo)(() => {
    if (!templateReady) return [];
    return lines.map((line) => String(line.key ?? "").trim()).filter((key) => key !== "" && !templateKeys.has(key));
  }, [lines, templateKeys, templateReady]);
  const filledSceneCount = (0, import_react28.useMemo)(() => {
    if (!templateReady) return 0;
    return lines.filter(
      (line) => templateKeys.has(line.key) && (String(line.text ?? "").trim() !== "" || line.silent)
    ).length;
  }, [lines, templateKeys, templateReady]);
  const draftSpoken = draftLines.filter((line) => !line.silent).length;
  const draftFilled = draftLines.filter(
    (line) => !line.silent && String(line.text ?? "").trim() !== ""
  ).length;
  const metrics = viewId ? historyView?.metrics ?? null : live.metrics ?? doc?.metrics ?? null;
  const problems = viewId ? historyView?.problems ?? [] : live.ready ? live.problems : doc?.problems ?? [];
  const currentVersionId = doc?.version ?? null;
  const viewedVersion = viewId ? versions.find((item) => item.id === viewId) ?? null : null;
  const versionValue = viewId ?? currentVersionId ?? "";
  const hasPrevious = versions.length >= 2;
  const problemCounts = (0, import_react28.useMemo)(() => {
    const counts = { error: 0, warn: 0, style: 0 };
    for (const problem of problems) {
      if (problem.code === "banned") counts.error += 1;
      else if (problem.code === "style") counts.style += 1;
      else counts.warn += 1;
    }
    return counts;
  }, [problems]);
  const focusLine = (0, import_react28.useCallback)((key) => {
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
    if (skeleton && value === skeleton.version) {
      setViewId(null);
      setHistoryView(null);
      pushToast?.("这一版是模板骨架（正文待填）：直接在编辑区填，保存后会生成新版本。", "info");
      return;
    }
    if (versions.length < 2) {
      pushToast?.("只有一版历史：保存出新版本后才能单独回看旧版。", "info");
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
      setHistoryView({ loading: false, lines: [], metrics: null, problems: [], meta, error: messageOf9(cause) });
    }
  };
  const updateLine = (index, patch) => {
    if (!editable) return;
    setLines((current) => current.map((line, at) => at === index ? { ...line, ...patch } : line));
  };
  const addLine = () => {
    if (!editable) return;
    setLines((current) => [...current, blankLine("")]);
    setAnnounce("已在末尾加一句：先选段落键，再写正文");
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
    setLines(cloneLines(baselineLines));
    pushToast?.(
      skeleton && !doc?.version ? "已回到模板骨架（正文全空），继续填你要用的段落。" : "已放弃未保存的改动，回到当前版本内容。",
      "ok"
    );
  };
  const save = async () => {
    if (!dirty || saving || !editable) return;
    setSaving(true);
    setSaveNotice(null);
    const wasCopyDone = copyGate?.state === "done";
    try {
      const data = await saveCopy(slug, lines);
      const copy = data.copy ?? null;
      const nextVersions = Array.isArray(data.versions) ? data.versions : versions;
      setDoc(copy);
      setVersions(nextVersions);
      setLines(cloneLines(copy?.lines));
      setLive({ metrics: copy?.metrics ?? null, problems: copy?.problems ?? [], ready: true });
      setSkeleton(null);
      skeletonSeeded.current = "";
      const projectData = await getProject(slug).catch(() => null);
      applyProjectGate(projectData?.project ?? null);
      if (unknownKeys.length > 0) {
        const text = `已保存为 ${copy?.version ?? "新版本"}，但模板不认识这些段落键：${unknownKeys.join("、")}。模板渲染会被拦，建议在段落键下拉里改成模板段落。`;
        setSaveNotice({ tone: "warn", text });
        pushToast?.(text, "warn");
      } else {
        pushToast?.(`已保存为 ${copy?.version ?? "新版本"}：新建版本，旧版没被覆盖。`, "ok");
      }
      if (wasCopyDone) {
        setSaveNotice((current) => current ?? {
          tone: "info",
          text: `文案已改（${copy?.version ?? "新版本"}）：copy 退回「待开哥确认」，需要回「看板」再通过一次。`
        });
      }
    } catch (cause) {
      pushToast?.(`保存失败：${messageOf9(cause)}`, "bad");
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
      setReport({ loading: false, error: messageOf9(cause), ok: false, text: "", files: [] });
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
        error: messageOf9(cause),
        from: previousId,
        to: currentVersionId,
        rows: [],
        summary: null
      });
    }
  };
  const applyProposal = (0, import_react28.useCallback)(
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
    setLines([blankLine(""), blankLine(""), blankLine("")]);
    setAnnounce("已新建 3 个空行：先选段落键再写正文");
    pushToast?.("已新建 3 个空行：段落键留空，按模板顺序提示 hook / load / gap…；写完点「保存为新版本」。", "ok");
  };
  const lineProblems = (0, import_react28.useMemo)(() => {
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
  return /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-page vwb-copy-page" }, /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react28.default.createElement("div", null, /* @__PURE__ */ import_react28.default.createElement("h2", { className: "vwb-page-title" }, "文案编辑器"), /* @__PURE__ */ import_react28.default.createElement("p", { className: "vwb-page-sub" }, loading ? `正在读取 ${slug} 的口播稿…` : doc?.version ? `当前版本 ${doc.version} · 更新 ${doc.updatedAtLabel || "—"} · ${versions.length} 个版本（保存只会新建版本）` : skeleton ? `按模板新建的骨架 ${skeleton.version}：${templateReady ? `${template.scenes.length} 段` : "模板段落读取中"}（正文待填）· 编辑区 ${draftSpoken} 句 · 保存后生成新版本` : draftLines.length > 0 ? `草稿 ${draftSpoken} 句（未保存）：保存后才有第一个版本；现在没定稿，配音/渲染都还读不到。` : "还没有文案版本：可以从模型写一版，也可以手动新建。")), /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react28.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: loading
    },
    /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "refresh", size: 13, className: loading ? "vwb-spin" : "" }),
    "刷新"
  ))), error ? /* @__PURE__ */ import_react28.default.createElement(
    ErrorPanel,
    {
      title: "文案没加载出来",
      message: error,
      onRetry: () => load(),
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react28.default.createElement(InlineSkeleton, { lines: 6 }) : diff ? /* @__PURE__ */ import_react28.default.createElement("section", { className: "vwb-diff", "aria-label": "版本对比" }, /* @__PURE__ */ import_react28.default.createElement("header", { className: "vwb-diff-head" }, /* @__PURE__ */ import_react28.default.createElement("div", null, /* @__PURE__ */ import_react28.default.createElement("h3", { className: "vwb-diff-title" }, "版本对比 ", /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-mono" }, diff.from), " →", " ", /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-mono" }, diff.to)), /* @__PURE__ */ import_react28.default.createElement("p", { className: "vwb-diff-summary", "aria-live": "polite" }, diff.summary ? `改 ${diff.summary.changed} 句 · 增 ${diff.summary.added} · 删 ${diff.summary.removed}${diff.summary.same ? ` · 未变 ${diff.summary.same}` : ""}` : "正在读取两个版本…")), /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-btn-row" }, /* @__PURE__ */ import_react28.default.createElement("button", { type: "button", className: "vwb-btn", onClick: () => setDiff(null) }, "返回编辑"), /* @__PURE__ */ import_react28.default.createElement("button", { type: "button", className: "vwb-btn", onClick: openDiff, disabled: diff.loading }, /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "refresh", size: 13, className: diff.loading ? "vwb-spin" : "" }), "重新对比"))), diff.loading ? /* @__PURE__ */ import_react28.default.createElement(InlineSkeleton, { lines: 6 }) : diff.error ? /* @__PURE__ */ import_react28.default.createElement(ErrorPanel, { title: "对比没取到", message: diff.error, onRetry: openDiff, retryLabel: "重新对比" }) : /* @__PURE__ */ import_react28.default.createElement("ol", { className: "vwb-diff-list" }, diff.rows.map((row) => /* @__PURE__ */ import_react28.default.createElement("li", { className: "vwb-diff-row", "data-change": row.change, key: row.key }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-diff-key" }, row.key), /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-diff-side", "data-side": "from" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-diff-tag" }, "上一版"), /* @__PURE__ */ import_react28.default.createElement("p", { className: "vwb-diff-text" }, row.from === null ? /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-diff-empty" }, "（这一版新增）") : row.from || "（空句）")), /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-diff-side", "data-side": "to" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-diff-tag" }, "这一版"), /* @__PURE__ */ import_react28.default.createElement("p", { className: "vwb-diff-text" }, row.to === null ? /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-diff-empty" }, "（这一版删除）") : row.to || "（空句）")))))) : empty ? /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-copy-layout" }, /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-copy-main" }, /* @__PURE__ */ import_react28.default.createElement(
    EmptyState,
    {
      icon: "film",
      title: "还没有口播稿",
      text: "先确认选题三件套已定，再让模型按 STYLE 写一版；也可以手动新建 3 句先搭结构。保存后每次都是一版新版本，旧版不会被覆盖。",
      actions: /* @__PURE__ */ import_react28.default.createElement(import_react28.default.Fragment, null, /* @__PURE__ */ import_react28.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--primary", onClick: startFromModel }, /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "spark", size: 14 }), "从模型写一版"), /* @__PURE__ */ import_react28.default.createElement("button", { type: "button", className: "vwb-btn", onClick: startManual }, /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "plus", size: 14 }), "手动新建"))
    }
  )), /* @__PURE__ */ import_react28.default.createElement("aside", { className: "vwb-copy-side" }, /* @__PURE__ */ import_react28.default.createElement(
    ModelPanel,
    {
      slug,
      pushToast,
      seedAction: seed.action,
      seedSeq: seed.seq,
      onApplyProposal: applyProposal
    }
  ), /* @__PURE__ */ import_react28.default.createElement(ProblemList, { problems: [], activeKey, analyzing: false, onJump: focusLine }))) : /* @__PURE__ */ import_react28.default.createElement(import_react28.default.Fragment, null, templateReady ? /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-banner vwb-copy-template", role: "status" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "film", size: 13 })), /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-text" }, "本模板需要这 ", /* @__PURE__ */ import_react28.default.createElement("strong", null, template.scenes.length), " 个段落：", /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-copy-template-keys" }, template.scenes.map((scene) => `${scene.key} ${scene.name}`).join(" · ")), "。只填你要用的段落即可，没填的不进成片。"), skeleton ? /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-badge vwb-badge--brand" }, "骨架 ", skeleton.version) : null) : template.status === "error" ? /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-banner", role: "status" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "alert", size: 13 })), /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-text" }, "模板段落没读出来（", template.error, "）：今天没有段落键下拉和中文段名，但文案照常能编辑、保存。")) : null, copyGate?.state === "needs_review" ? /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-banner vwb-copy-gate", role: "status" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "shield", size: 13 })), /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-text" }, copyGate.staleCount > 0 ? `文案已改（${copyGate.version || "新版本"}），需要重新通过：回「看板」点「通过」后，配音 / 时间线 / 渲染才会继续。` : `文案已保存（${copyGate.version || "新版本"}），copy 阶段在「待开哥确认」：回「看板」点「通过」才会继续往下走。`, copyGate.staleCount > 0 ? ` 下游 ${copyGate.staleCount} 个阶段（配音 / 时间线 / 画面合成 / 关键帧自查 / 渲染 / 质检）已标记过期，需要重跑。` : ""), /* @__PURE__ */ import_react28.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => {
        window.location.hash = `#/p/${encodeURIComponent(slug)}`;
      }
    },
    "去看板通过"
  )) : null, unknownKeys.length > 0 && editable ? /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-banner vwb-copy-unknown", role: "status" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "alert", size: 13 })), /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-text" }, "模板不认识的段落键：", /* @__PURE__ */ import_react28.default.createElement("strong", null, unknownKeys.join("、")), "（模板渲染会出不了 3D，Host 会拦）。可以在每行「段落键」下拉里改成模板段落键； 保存不会被拦，内容先保住。")) : null, saveNotice ? /* @__PURE__ */ import_react28.default.createElement(
    "div",
    {
      className: `vwb-banner${saveNotice.tone === "warn" ? " vwb-banner--bad" : ""}`,
      role: "status"
    },
    /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react28.default.createElement(Icon, { name: saveNotice.tone === "warn" ? "alert" : "check", size: 13 })),
    /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-text" }, saveNotice.text),
    /* @__PURE__ */ import_react28.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--sm",
        onClick: () => setSaveNotice(null),
        "aria-label": "收起这条保存提示"
      },
      "知道了"
    )
  ) : null, /* @__PURE__ */ import_react28.default.createElement(CopyMetricsBar, { metrics, analyzing: editable && analyzing }), /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-copy-layout" }, /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-copy-main" }, viewId ? /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-banner vwb-banner--info", role: "status" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "🔖"), /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-text" }, "正在查看历史版本 ", /* @__PURE__ */ import_react28.default.createElement("strong", { className: "vwb-mono" }, viewId), viewedVersion?.createdAtLabel ? ` · ${viewedVersion.createdAtLabel}` : "", viewedVersion?.chars ? ` · ${viewedVersion.chars} 字` : "", "（只读）", dirty ? "；当前草稿有未保存改动，切回当前版会保留。" : "。"), /* @__PURE__ */ import_react28.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => switchVersion(currentVersionId)
    },
    "切回当前版"
  )) : dirty ? /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-banner", role: "status" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "✎"), /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-banner-text" }, "有未保存改动：保存会新建一版，旧版保留。"), /* @__PURE__ */ import_react28.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: discardDraft }, "放弃改动")) : null, viewId && historyView?.loading ? /* @__PURE__ */ import_react28.default.createElement(InlineSkeleton, { lines: 6 }) : viewId && historyView?.error ? /* @__PURE__ */ import_react28.default.createElement(
    ErrorPanel,
    {
      title: "这一版没读出来",
      message: historyView.error,
      onRetry: () => switchVersion(viewId)
    }
  ) : /* @__PURE__ */ import_react28.default.createElement("ol", { className: "vwb-lines" }, draftLines.map((line, index) => {
    const items = lineProblems.get(line.key) ?? [];
    const chars = countChars(line.text);
    const sceneName = templateNameOf(template, line.key);
    const keyKnown = line.key === "" || templateKeys.has(line.key);
    const suggested = template.scenes[index] ?? null;
    const blankText = !line.silent && String(line.text ?? "").trim() === "";
    return /* @__PURE__ */ import_react28.default.createElement(
      "li",
      {
        key: `${line.key}-${index}`,
        className: "vwb-line",
        "data-silent": line.silent ? "true" : "false",
        "data-active": activeKey === line.key ? "true" : "false",
        "data-key-unknown": !keyKnown && templateReady ? "true" : "false",
        "data-blank": blankText ? "true" : "false",
        ref: (node) => {
          if (node) lineNodes.current.set(line.key, node);
          else lineNodes.current.delete(line.key);
        }
      },
      /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-line-head" }, editable && templateReady ? /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-line-keypick" }, /* @__PURE__ */ import_react28.default.createElement(
        "select",
        {
          className: "vwb-select vwb-select--sm vwb-line-key-select",
          value: line.key,
          "aria-label": `第 ${index + 1} 行段落键（模板段落）`,
          onChange: (event) => updateLine(index, { key: event.target.value })
        },
        /* @__PURE__ */ import_react28.default.createElement("option", { value: "" }, "选段落键…"),
        template.scenes.map((scene) => /* @__PURE__ */ import_react28.default.createElement("option", { key: scene.key, value: scene.key }, scene.key, " ", scene.name)),
        !keyKnown && line.key !== "" ? /* @__PURE__ */ import_react28.default.createElement("option", { value: line.key }, line.key, "（模板不认）") : null
      ), line.key === "" ? /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-line-scene-hint" }, suggested ? `第 ${index + 1} 段建议 ${suggested.key} ${suggested.name}` : "还没选段落键") : keyKnown ? null : /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-line-scene-name", "data-tone": "bad" }, "模板不认")) : /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-line-key", title: "句子 key" }, line.key || "（未选段落）", sceneName ? /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-line-scene-name" }, sceneName) : null), blankText ? /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-line-todo", title: "正文还没填，这一行不会进成片" }, "待填") : null, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-line-stat" }, line.silent ? `静音 ${formatSeconds(line.silent)} s · 不计字` : `${chars} 字 · 估 ${formatSeconds(chars / CPS)} s`), items.length > 0 ? /* @__PURE__ */ import_react28.default.createElement(
        "span",
        {
          className: "vwb-line-flag",
          "data-tone": items.some((item) => item.code === "banned") ? "error" : "warn",
          title: items.map((item) => item.message).join("；")
        },
        items.length,
        " 条提示"
      ) : null, editable ? /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-line-actions" }, /* @__PURE__ */ import_react28.default.createElement(
        "label",
        {
          className: "vwb-line-silent-toggle",
          title: "标记为静音句（只留停顿/示范，不计字）"
        },
        /* @__PURE__ */ import_react28.default.createElement(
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
      ), line.silent ? /* @__PURE__ */ import_react28.default.createElement(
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
      ) : null, /* @__PURE__ */ import_react28.default.createElement(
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
      ), /* @__PURE__ */ import_react28.default.createElement(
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
      ), /* @__PURE__ */ import_react28.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--icon",
          "aria-label": `删除 ${line.key} 句`,
          title: "删除这一句",
          onClick: () => removeLine(index)
        },
        /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "close", size: 12 })
      )) : null),
      editable ? /* @__PURE__ */ import_react28.default.createElement(
        "textarea",
        {
          className: "vwb-line-input",
          rows: 2,
          value: line.text,
          "aria-label": `${line.key} 句口播`,
          placeholder: line.silent ? "静音句可以写画面提示（不计字数）" : "写这一句口播…",
          onChange: (event) => updateLine(index, { text: event.target.value }),
          ref: (node) => {
            if (node) textareaRefs.current.set(index, node);
            else textareaRefs.current.delete(index);
          }
        }
      ) : /* @__PURE__ */ import_react28.default.createElement("p", { className: "vwb-line-readonly" }, line.text || "（空句）")
    );
  })), editable && !(viewId && historyView?.loading) ? /* @__PURE__ */ import_react28.default.createElement("button", { type: "button", className: "vwb-add-line", onClick: addLine }, /* @__PURE__ */ import_react28.default.createElement(Icon, { name: "plus", size: 14 }), "加一句") : null, report ? /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-report-card" }, report.loading ? /* @__PURE__ */ import_react28.default.createElement("p", { className: "vwb-muted" }, "正在跑文案自检…") : report.error ? /* @__PURE__ */ import_react28.default.createElement(
    ErrorPanel,
    {
      title: "自检没跑成",
      message: report.error,
      onRetry: runCheck,
      retryLabel: "重新自检"
    }
  ) : /* @__PURE__ */ import_react28.default.createElement("details", { className: "vwb-report", open: !report.ok }, /* @__PURE__ */ import_react28.default.createElement("summary", null, "文案自检报告 ·", " ", /* @__PURE__ */ import_react28.default.createElement("strong", { "data-verdict": reportVerdict === "PASS" ? "ok" : "bad" }, reportVerdict), reportVerdict === "FAIL" ? "（展开看哪句要改）" : ""), /* @__PURE__ */ import_react28.default.createElement("pre", { className: "vwb-report-text" }, report.text), report.files.length > 0 ? /* @__PURE__ */ import_react28.default.createElement("p", { className: "vwb-report-files" }, "写出的文件：", report.files.join("、")) : null)) : null), /* @__PURE__ */ import_react28.default.createElement("aside", { className: "vwb-copy-side" }, /* @__PURE__ */ import_react28.default.createElement(ModelPanel, { slug, pushToast, onApplyProposal: applyProposal }), /* @__PURE__ */ import_react28.default.createElement(
    ProblemList,
    {
      problems,
      activeKey,
      analyzing: editable && analyzing,
      onJump: focusLine
    }
  ), /* @__PURE__ */ import_react28.default.createElement("section", { className: "vwb-panel", "aria-label": "问题统计" }, /* @__PURE__ */ import_react28.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react28.default.createElement("h3", { className: "vwb-panel-title" }, "本版概况")), /* @__PURE__ */ import_react28.default.createElement("ul", { className: "vwb-mini-list" }, /* @__PURE__ */ import_react28.default.createElement("li", null, /* @__PURE__ */ import_react28.default.createElement("span", null, "禁词"), /* @__PURE__ */ import_react28.default.createElement("strong", { "data-tone": problemCounts.error > 0 ? "bad" : "ok" }, problemCounts.error, " 处")), /* @__PURE__ */ import_react28.default.createElement("li", null, /* @__PURE__ */ import_react28.default.createElement("span", null, "数字 / 长句"), /* @__PURE__ */ import_react28.default.createElement("strong", { "data-tone": problemCounts.warn > 0 ? "warn" : "ok" }, problemCounts.warn, " 条")), /* @__PURE__ */ import_react28.default.createElement("li", null, /* @__PURE__ */ import_react28.default.createElement("span", null, "风格提示"), /* @__PURE__ */ import_react28.default.createElement("strong", null, problemCounts.style, " 条")), /* @__PURE__ */ import_react28.default.createElement("li", null, /* @__PURE__ */ import_react28.default.createElement("span", null, "句数"), /* @__PURE__ */ import_react28.default.createElement("strong", null, metrics?.lines ?? draftSpoken, " 句口播")), templateReady ? /* @__PURE__ */ import_react28.default.createElement("li", null, /* @__PURE__ */ import_react28.default.createElement("span", null, "模板段落"), /* @__PURE__ */ import_react28.default.createElement("strong", { "data-tone": filledSceneCount > 0 ? "ok" : "warn" }, "已填 ", filledSceneCount, " / ", template.scenes.length, " 段")) : null)))), /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-actionbar" }, /* @__PURE__ */ import_react28.default.createElement("label", { className: "vwb-version-pick" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-version-label" }, "版本"), /* @__PURE__ */ import_react28.default.createElement(
    "select",
    {
      className: "vwb-select",
      value: versionValue,
      "aria-label": "切换查看文案版本",
      onChange: (event) => switchVersion(event.target.value),
      disabled: versions.length === 0
    },
    versions.length === 0 ? /* @__PURE__ */ import_react28.default.createElement("option", { value: "" }, "还没有版本") : null,
    versions.map((item) => /* @__PURE__ */ import_react28.default.createElement("option", { key: item.id, value: item.id }, item.id, item.current ? "（当前）" : "", " · ", item.createdAtLabel || "时间未知", " · ", item.chars, " ", "字", item.ok ? "" : " · 有问题"))
  )), /* @__PURE__ */ import_react28.default.createElement("div", { className: "vwb-actionbar-right" }, /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-actionbar-state", role: "status", "aria-live": "polite" }, dirty ? "有未保存改动" : currentVersionId ? `已保存 ${currentVersionId}` : "未保存"), /* @__PURE__ */ import_react28.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn",
      onClick: openDiff,
      disabled: !hasPrevious || Boolean(viewId) || Boolean(diff),
      title: hasPrevious ? "与上一版逐句对比" : "只有一版，没有上一版可对比"
    },
    "与上一版对比"
  ), /* @__PURE__ */ import_react28.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn",
      onClick: runCheck,
      disabled: Boolean(report?.loading)
    },
    report?.loading ? "自检中…" : "跑文案自检"
  ), /* @__PURE__ */ import_react28.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: save,
      disabled: !dirty || saving || !editable,
      title: dirty ? "保存为新版本（旧版保留）" : "没有改动"
    },
    saving ? "保存中…" : "保存为新版本"
  )))), /* @__PURE__ */ import_react28.default.createElement("span", { className: "vwb-visually-hidden", "aria-live": "polite" }, announce));
}

// client-src/pages/StoryboardPage.jsx
var import_react29 = __toESM(require("react"), 1);
function messageOf10(cause) {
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
  const [loading, setLoading] = (0, import_react29.useState)(true);
  const [error, setError] = (0, import_react29.useState)("");
  const [doc, setDoc] = (0, import_react29.useState)(null);
  const [versions, setVersions] = (0, import_react29.useState)([]);
  const [rows, setRows] = (0, import_react29.useState)([]);
  const [errors, setErrors] = (0, import_react29.useState)({});
  const [saving, setSaving] = (0, import_react29.useState)(false);
  const [viewId, setViewId] = (0, import_react29.useState)(null);
  const [announce, setAnnounce] = (0, import_react29.useState)("");
  const [seed, setSeed] = (0, import_react29.useState)({ action: "", seq: 0 });
  const rowNodes = (0, import_react29.useRef)(/* @__PURE__ */ new Map());
  const rowSeq = (0, import_react29.useRef)(0);
  const nextId = (0, import_react29.useCallback)(() => `row-${++rowSeq.current}`, []);
  const load = (0, import_react29.useCallback)(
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
        if (silent) pushToast?.(`刷新失败：${messageOf10(cause)}`, "bad");
        else setError(messageOf10(cause));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [nextId, pushToast, slug]
  );
  (0, import_react29.useEffect)(() => {
    load();
  }, [load]);
  const editable = !viewId;
  const dirty = (0, import_react29.useMemo)(
    () => doc ? JSON.stringify(toApiRows(rows)) !== JSON.stringify(apiRowsFromDoc(doc.rows)) : false,
    [doc, rows]
  );
  const missingRows = (0, import_react29.useMemo)(
    () => rows.filter((row) => String(row.asset ?? "").trim() === ""),
    [rows]
  );
  const invalidRows = (0, import_react29.useMemo)(
    () => rows.filter((row) => rowSeconds(row) <= 0),
    [rows]
  );
  const total = (0, import_react29.useMemo)(() => totalSeconds(rows), [rows]);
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
      pushToast?.(`保存失败：${messageOf10(cause)}`, "bad");
    } finally {
      setSaving(false);
    }
  };
  const applyProposal = (0, import_react29.useCallback)(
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
  return /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-page vwb-sb-page" }, /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react29.default.createElement("div", null, /* @__PURE__ */ import_react29.default.createElement("h2", { className: "vwb-page-title" }, "分镜表"), /* @__PURE__ */ import_react29.default.createElement("p", { className: "vwb-page-sub" }, loading ? `正在读取 ${slug} 的分镜表…` : doc?.version ? `当前版本 ${doc.version} · 更新 ${doc.updatedAtLabel || "—"} · ${versions.length} 个版本（保存只会新建版本）` : "还没有分镜版本：可以从模型写一版，也可以手动新建。")), /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react29.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: loading
    },
    /* @__PURE__ */ import_react29.default.createElement(Icon, { name: "refresh", size: 13, className: loading ? "vwb-spin" : "" }),
    "刷新"
  ))), error ? /* @__PURE__ */ import_react29.default.createElement(
    ErrorPanel,
    {
      title: "分镜表没加载出来",
      message: error,
      onRetry: () => load(),
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react29.default.createElement(InlineSkeleton, { lines: 6 }) : viewId ? /* @__PURE__ */ import_react29.default.createElement("section", { className: "vwb-panel vwb-version-view", "aria-label": "历史版本摘要" }, /* @__PURE__ */ import_react29.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react29.default.createElement("h3", { className: "vwb-panel-title" }, "历史版本 ", /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-mono" }, viewId)), /* @__PURE__ */ import_react29.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => setViewId(null)
    },
    "返回当前版"
  )), /* @__PURE__ */ import_react29.default.createElement("p", { className: "vwb-note-box" }, "契约里只有「当前分镜」的读接口，没有按版本取内容的接口，所以这里只展示这一版的摘要（行数 / 总时长 / 缺素材 / 备注 / 时间）。要改内容请切回当前版，保存后会再新建一版。"), /* @__PURE__ */ import_react29.default.createElement("ul", { className: "vwb-mini-list" }, /* @__PURE__ */ import_react29.default.createElement("li", null, /* @__PURE__ */ import_react29.default.createElement("span", null, "时间"), /* @__PURE__ */ import_react29.default.createElement("strong", null, historyMeta?.createdAtLabel || "—")), /* @__PURE__ */ import_react29.default.createElement("li", null, /* @__PURE__ */ import_react29.default.createElement("span", null, "行数"), /* @__PURE__ */ import_react29.default.createElement("strong", null, historyMeta?.rows ?? 0, " 行")), /* @__PURE__ */ import_react29.default.createElement("li", null, /* @__PURE__ */ import_react29.default.createElement("span", null, "总时长"), /* @__PURE__ */ import_react29.default.createElement("strong", null, historyMeta?.seconds ?? 0, " s")), /* @__PURE__ */ import_react29.default.createElement("li", null, /* @__PURE__ */ import_react29.default.createElement("span", null, "缺素材"), /* @__PURE__ */ import_react29.default.createElement("strong", { "data-tone": (historyMeta?.missing ?? 0) > 0 ? "bad" : "ok" }, historyMeta?.missing ?? 0, " 行")), /* @__PURE__ */ import_react29.default.createElement("li", null, /* @__PURE__ */ import_react29.default.createElement("span", null, "备注"), /* @__PURE__ */ import_react29.default.createElement("strong", null, historyMeta?.note || "（无）"))), /* @__PURE__ */ import_react29.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12 } }, "版本列表：", versions.map((item) => item.id).join(" · "))) : empty ? /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-sb-layout" }, /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-sb-main" }, /* @__PURE__ */ import_react29.default.createElement(
    EmptyState,
    {
      icon: "film",
      title: "还没有分镜表",
      text: "分镜表把口播拆成「场景 / 口播 / 画面 / 素材 / 时长」。可以让模型按文案拆一版，也可以先手动建 3 行。",
      actions: /* @__PURE__ */ import_react29.default.createElement(import_react29.default.Fragment, null, /* @__PURE__ */ import_react29.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--primary", onClick: startFromModel }, /* @__PURE__ */ import_react29.default.createElement(Icon, { name: "spark", size: 14 }), "从模型写一版"), /* @__PURE__ */ import_react29.default.createElement("button", { type: "button", className: "vwb-btn", onClick: startManual }, /* @__PURE__ */ import_react29.default.createElement(Icon, { name: "plus", size: 14 }), "手动新建"))
    }
  )), /* @__PURE__ */ import_react29.default.createElement("aside", { className: "vwb-sb-side" }, /* @__PURE__ */ import_react29.default.createElement(
    ModelPanel,
    {
      slug,
      pushToast,
      seedAction: seed.action,
      seedSeq: seed.seq,
      onApplyProposal: applyProposal
    }
  ))) : /* @__PURE__ */ import_react29.default.createElement(import_react29.default.Fragment, null, /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-sb-summary", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react29.default.createElement("span", null, "共 ", /* @__PURE__ */ import_react29.default.createElement("strong", null, rows.length), " 行"), /* @__PURE__ */ import_react29.default.createElement("span", null, "总时长 ", /* @__PURE__ */ import_react29.default.createElement("strong", null, total), " s"), /* @__PURE__ */ import_react29.default.createElement("span", { "data-missing": missingRows.length > 0 ? "true" : "false" }, "缺素材 ", /* @__PURE__ */ import_react29.default.createElement("strong", null, missingRows.length), " 行"), invalidRows.length > 0 ? /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-sb-summary-warn" }, invalidRows.length, " 行时长不合法（必须 > 0）") : null, /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-sb-summary-right" }, doc?.version ? /* @__PURE__ */ import_react29.default.createElement(import_react29.default.Fragment, null, /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-chip vwb-mono" }, doc.version), " 更新", " ", doc.updatedAtLabel || "—") : null)), /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-sb-layout" }, /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-sb-main" }, dirty ? /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-banner", role: "status" }, /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "✎"), /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-banner-text" }, "有未保存改动：保存会新建一版，旧版保留。")) : null, /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-sb-scroll" }, /* @__PURE__ */ import_react29.default.createElement("table", { className: "vwb-sb-table" }, /* @__PURE__ */ import_react29.default.createElement("caption", { className: "vwb-visually-hidden" }, "分镜表：场景、口播、画面、素材、时长（秒）"), /* @__PURE__ */ import_react29.default.createElement("thead", null, /* @__PURE__ */ import_react29.default.createElement("tr", null, /* @__PURE__ */ import_react29.default.createElement("th", { scope: "col", className: "vwb-sb-col-index" }, "行"), /* @__PURE__ */ import_react29.default.createElement("th", { scope: "col" }, "场景"), /* @__PURE__ */ import_react29.default.createElement("th", { scope: "col" }, "口播"), /* @__PURE__ */ import_react29.default.createElement("th", { scope: "col" }, "画面"), /* @__PURE__ */ import_react29.default.createElement("th", { scope: "col" }, "素材"), /* @__PURE__ */ import_react29.default.createElement("th", { scope: "col", className: "vwb-sb-col-seconds" }, "时长（秒）"), /* @__PURE__ */ import_react29.default.createElement("th", { scope: "col", className: "vwb-sb-col-flag" }, "标记"))), /* @__PURE__ */ import_react29.default.createElement("tbody", null, rows.map((row, index) => {
    const missing = String(row.asset ?? "").trim() === "";
    const invalid = Boolean(errors[row.rid]);
    return /* @__PURE__ */ import_react29.default.createElement(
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
      /* @__PURE__ */ import_react29.default.createElement("td", { className: "vwb-sb-col-index" }, /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-sb-rownum" }, index + 1), /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-sb-rowbtns" }, /* @__PURE__ */ import_react29.default.createElement(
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
      ), /* @__PURE__ */ import_react29.default.createElement(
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
      ), /* @__PURE__ */ import_react29.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--icon",
          "aria-label": `删除第 ${index + 1} 行`,
          title: "删除这一行",
          onClick: () => removeRow(index)
        },
        /* @__PURE__ */ import_react29.default.createElement(Icon, { name: "close", size: 12 })
      ))),
      /* @__PURE__ */ import_react29.default.createElement("td", null, /* @__PURE__ */ import_react29.default.createElement(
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
      /* @__PURE__ */ import_react29.default.createElement("td", null, /* @__PURE__ */ import_react29.default.createElement(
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
      /* @__PURE__ */ import_react29.default.createElement("td", null, /* @__PURE__ */ import_react29.default.createElement(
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
      /* @__PURE__ */ import_react29.default.createElement("td", null, /* @__PURE__ */ import_react29.default.createElement(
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
      /* @__PURE__ */ import_react29.default.createElement("td", { className: "vwb-sb-col-seconds" }, /* @__PURE__ */ import_react29.default.createElement(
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
      ), invalid ? /* @__PURE__ */ import_react29.default.createElement("p", { className: "vwb-field-error" }, errors[row.rid]) : null),
      /* @__PURE__ */ import_react29.default.createElement("td", { className: "vwb-sb-col-flag" }, missing ? /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-badge vwb-badge--bad" }, "缺素材") : null)
    );
  })))), /* @__PURE__ */ import_react29.default.createElement("button", { type: "button", className: "vwb-add-line", onClick: addRow }, /* @__PURE__ */ import_react29.default.createElement(Icon, { name: "plus", size: 14 }), "加一行")), /* @__PURE__ */ import_react29.default.createElement("aside", { className: "vwb-sb-side" }, /* @__PURE__ */ import_react29.default.createElement(ModelPanel, { slug, pushToast, onApplyProposal: applyProposal }), /* @__PURE__ */ import_react29.default.createElement("section", { className: "vwb-panel", "aria-labelledby": `${slug}-missing-title` }, /* @__PURE__ */ import_react29.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react29.default.createElement("h3", { className: "vwb-panel-title", id: `${slug}-missing-title` }, "缺素材"), /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-panel-count" }, missingRows.length, " 行")), missingRows.length === 0 ? /* @__PURE__ */ import_react29.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12 } }, "所有行都有素材 id。") : /* @__PURE__ */ import_react29.default.createElement("ul", { className: "vwb-missing-list" }, missingRows.map((row) => {
    const index = rows.findIndex((item) => item.rid === row.rid);
    return /* @__PURE__ */ import_react29.default.createElement("li", { key: row.rid }, /* @__PURE__ */ import_react29.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-problem",
        "data-tone": "error",
        onClick: () => jumpToRow(row.rid, "asset"),
        title: "跳到这一行补素材 id"
      },
      /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-problem-key" }, "#", index + 1),
      /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-problem-body" }, /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-problem-label" }, "缺素材"), /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-problem-message" }, row.scene || "（未命名场景）"))
    ));
  }))))), /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-actionbar" }, /* @__PURE__ */ import_react29.default.createElement("label", { className: "vwb-version-pick" }, /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-version-label" }, "版本"), /* @__PURE__ */ import_react29.default.createElement(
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
    versions.length === 0 ? /* @__PURE__ */ import_react29.default.createElement("option", { value: "" }, "还没有版本") : null,
    versions.map((item) => /* @__PURE__ */ import_react29.default.createElement("option", { key: item.id, value: item.id }, item.id, item.current ? "（当前）" : "", " · ", item.createdAtLabel || "时间未知", " · ", item.rows, " 行 · ", item.seconds, " s", item.missing > 0 ? ` · 缺 ${item.missing}` : ""))
  )), /* @__PURE__ */ import_react29.default.createElement("div", { className: "vwb-actionbar-right" }, /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-actionbar-state", role: "status", "aria-live": "polite" }, dirty ? "有未保存改动" : currentVersionId ? `已保存 ${currentVersionId}` : "未保存"), /* @__PURE__ */ import_react29.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: save,
      disabled: !dirty || saving || invalidRows.length > 0,
      title: invalidRows.length > 0 ? "还有时长不合法（必须 > 0）的行，先改完再保存" : dirty ? "保存为新版本（旧版保留）" : "没有改动"
    },
    saving ? "保存中…" : "保存为新版本"
  )))), /* @__PURE__ */ import_react29.default.createElement("span", { className: "vwb-visually-hidden", "aria-live": "polite" }, announce));
}

// client-src/pages/VoicePage.jsx
var import_react31 = __toESM(require("react"), 1);

// client-src/components/ProgressTrack.jsx
var import_react30 = __toESM(require("react"), 1);
function ProgressTrack({ percent: percent2, label, detail, tone = "brand" }) {
  const known = percent2 !== null && percent2 !== void 0 && Number.isFinite(Number(percent2));
  const value = known ? Math.max(0, Math.min(100, Math.round(Number(percent2)))) : null;
  return /* @__PURE__ */ import_react30.default.createElement("div", { className: "vwb-progress" }, /* @__PURE__ */ import_react30.default.createElement("div", { className: "vwb-progress-head" }, /* @__PURE__ */ import_react30.default.createElement("span", { className: "vwb-progress-label", role: "status", "aria-live": "polite" }, label), /* @__PURE__ */ import_react30.default.createElement("span", { className: "vwb-progress-value" }, value === null ? "进行中…" : `${value}%`)), /* @__PURE__ */ import_react30.default.createElement(
    "div",
    {
      className: "vwb-progress-track",
      role: "progressbar",
      "aria-label": label,
      "aria-valuemin": 0,
      "aria-valuemax": 100,
      "aria-valuenow": value === null ? void 0 : value,
      "data-indeterminate": value === null ? "true" : "false",
      "data-tone": tone
    },
    /* @__PURE__ */ import_react30.default.createElement(
      "span",
      {
        className: "vwb-progress-fill",
        style: value === null ? void 0 : { width: `${value}%` }
      }
    )
  ), detail ? /* @__PURE__ */ import_react30.default.createElement("p", { className: "vwb-progress-detail" }, detail) : null);
}

// client-src/pages/VoicePage.jsx
var POLL_INTERVAL_MS = 1500;
var POLL_TIMEOUT_MS = 5 * 60 * 1e3;
var FAILED_STATUS = /* @__PURE__ */ new Set(["failed", "interrupted"]);
var ACTIVE_STATUS = /* @__PURE__ */ new Set(["queued", "running"]);
var STATUS_META = {
  ready: { label: "已配", tone: "ok" },
  pending: { label: "待配", tone: "warn" },
  needRender: { label: "需重配", tone: "warn" },
  silent: { label: "静音", tone: "todo" }
};
function displayStatusOf(line) {
  if (line.silent) return "silent";
  if (line.needRender) return "needRender";
  return line.status === "ready" ? "ready" : "pending";
}
var JOB_STATUS_LABEL = {
  queued: "排队中",
  running: "执行中",
  completed: "完成",
  failed: "失败",
  cancelled: "已取消",
  interrupted: "被中断"
};
function messageOf11(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function pad22(value) {
  return String(value).padStart(2, "0");
}
function formatSeconds2(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number.toFixed(2);
}
function relFromUrl(url) {
  const raw = String(url ?? "");
  if (raw === "") return null;
  try {
    const query = raw.slice(raw.indexOf("?") + 1);
    return new URLSearchParams(query).get("rel");
  } catch {
    return null;
  }
}
function lineRel(voice, line) {
  if (!line || line.silent) return null;
  const fromUrl = relFromUrl(line.url);
  if (fromUrl) return fromUrl;
  if (!voice?.version) return null;
  return `stages/voice/${voice.version}/voice/zh/${pad22(line.index)}-${line.key}.wav`;
}
function VoiceStatus({ status }) {
  const meta = STATUS_META[status] ?? STATUS_META.pending;
  return /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-pill", "data-tone": meta.tone, title: `配音状态：${meta.label}` }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-pill-dot", "aria-hidden": "true" }), meta.label);
}
function VoicePageInner({ slug, pushToast, openMedia }) {
  const [loading, setLoading] = (0, import_react31.useState)(true);
  const [error, setError] = (0, import_react31.useState)("");
  const [voice, setVoice] = (0, import_react31.useState)(null);
  const [plan, setPlan] = (0, import_react31.useState)(null);
  const [submitting, setSubmitting] = (0, import_react31.useState)(false);
  const [brokenAudio, setBrokenAudio] = (0, import_react31.useState)({});
  const [queueState, setQueueState] = (0, import_react31.useState)({
    job: null,
    polling: false,
    startedAt: 0,
    timedOut: false,
    error: ""
  });
  const [pollToken, setPollToken] = (0, import_react31.useState)(0);
  const jobIdRef = (0, import_react31.useRef)("");
  const [copyStage, setCopyStage] = (0, import_react31.useState)(null);
  const [voiceStage, setVoiceStage] = (0, import_react31.useState)(null);
  const load = (0, import_react31.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const data = await getVoice(slug);
        setVoice(data.voice ?? null);
        setPlan(data.plan ?? null);
      } catch (cause) {
        if (silent) pushToast?.(`刷新配音数据失败：${messageOf11(cause)}`, "bad");
        else setError(messageOf11(cause));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [pushToast, slug]
  );
  (0, import_react31.useEffect)(() => {
    load();
  }, [load]);
  const loadCopyStage = (0, import_react31.useCallback)(async () => {
    if (!slug) return;
    try {
      const data = await getProject(slug);
      const stages = Array.isArray(data?.project?.stages) ? data.project.stages : [];
      const stage = stages.find((item) => item?.id === "copy") ?? null;
      setCopyStage(
        stage ? {
          state: stage.state,
          stateLabel: stage.stateLabel ?? "",
          version: stage.version ?? ""
        } : null
      );
      const voice2 = stages.find((item) => item?.id === "voice") ?? null;
      setVoiceStage(
        voice2 ? {
          state: voice2.state,
          stateLabel: voice2.stateLabel ?? "",
          version: voice2.version ?? "",
          stale: voice2.stale && typeof voice2.stale === "object" ? voice2.stale : { stale: false }
        } : null
      );
    } catch {
      setCopyStage(null);
      setVoiceStage(null);
    }
  }, [slug]);
  (0, import_react31.useEffect)(() => {
    loadCopyStage();
  }, [loadCopyStage]);
  const adoptJob = (0, import_react31.useCallback)((job2) => {
    if (!job2?.id) return;
    jobIdRef.current = job2.id;
    setQueueState({ job: job2, polling: true, startedAt: Date.now(), timedOut: false, error: "" });
    setPollToken((value) => value + 1);
  }, []);
  (0, import_react31.useEffect)(() => {
    if (!slug) return void 0;
    let alive = true;
    getQueue().then((data) => {
      if (!alive || jobIdRef.current) return;
      const jobs = Array.isArray(data?.jobs) ? data.jobs : [];
      const job2 = jobs.find((item) => {
        if (item?.stage !== "voice" || !ACTIVE_STATUS.has(item.status)) return false;
        const label = String(item.label ?? "");
        return label === "" || label.includes(slug);
      }) ?? null;
      if (job2) adoptJob(job2);
    }).catch(() => {
    });
    return () => {
      alive = false;
    };
  }, [adoptJob, slug]);
  const startVoice2 = (0, import_react31.useCallback)(
    async (options = {}) => {
      if (!slug || submitting || queueState.polling) return;
      setSubmitting(true);
      try {
        const data = await startVoice(slug, options);
        if (!data || data.queued !== true) {
          pushToast?.(data?.reason || "这次没有需要配音的句子。", "info");
          if (data?.plan) setPlan(data.plan);
          return;
        }
        const job2 = data.job ?? null;
        jobIdRef.current = job2?.id ?? "";
        setQueueState({
          job: job2,
          polling: Boolean(job2?.id),
          startedAt: Date.now(),
          timedOut: false,
          error: ""
        });
        setPollToken((value) => value + 1);
        if (data.plan) setPlan(data.plan);
        const keyCount = Array.isArray(options.keys) ? options.keys.length : 0;
        pushToast?.(
          keyCount === 1 ? `已入队：只重配 ${options.keys[0]} 这一句（${job2?.label ?? "配音任务"}）。` : keyCount > 0 ? `已入队：重配 ${keyCount} 句（${job2?.label ?? "配音任务"}），跑完自动刷新。` : `已入队：${job2?.label ?? "配音任务"}。跑完会自动刷新这一页。`,
          "ok"
        );
      } catch (cause) {
        pushToast?.(`开始配音失败：${messageOf11(cause)}`, "bad");
      } finally {
        setSubmitting(false);
      }
    },
    [pushToast, queueState.polling, slug, submitting]
  );
  (0, import_react31.useEffect)(() => {
    if (!pollToken) return void 0;
    const jobId = jobIdRef.current;
    if (!jobId) return void 0;
    let cancelled = false;
    let timer = null;
    const tick = async () => {
      if (cancelled) return;
      try {
        const data = await getQueue();
        if (cancelled) return;
        const jobs = Array.isArray(data.jobs) ? data.jobs : [];
        const job2 = jobs.find((item) => item.id === jobId) ?? null;
        if (!job2) {
          setQueueState((current) => ({
            ...current,
            polling: false,
            error: "队列里已经看不到这个任务（可能被清理了），手动刷新看看结果。"
          }));
          return;
        }
        if (job2.status === "completed") {
          setQueueState((current) => ({ ...current, job: job2, polling: false }));
          await load({ silent: true });
          await loadCopyStage();
          if (cancelled) return;
          const detail = String(job2.progress?.line ?? "").replace(/^完成[:：]\s*/, "").trim() || job2.label;
          pushToast?.(`配音完成：${detail}。`, "ok");
          return;
        }
        if (job2.status === "cancelled") {
          setQueueState((current) => ({ ...current, job: job2, polling: false }));
          pushToast?.(`配音已取消：${job2.label ?? jobId}。已配好的句子保留。`, "warn");
          return;
        }
        if (FAILED_STATUS.has(job2.status)) {
          setQueueState((current) => ({ ...current, job: job2, polling: false }));
          const detail = job2.error || job2.exitSummary?.stderrTail || job2.exitSummary?.stdoutTail || job2.progress?.line || `任务状态：${job2.status}`;
          pushToast?.(`配音失败：${detail}`, "bad");
          return;
        }
        setQueueState((current) => ({ ...current, job: job2 }));
      } catch (cause) {
        if (cancelled) return;
        setQueueState((current) => ({ ...current, polling: false, error: messageOf11(cause) }));
        return;
      }
      timer = window.setTimeout(tick, POLL_INTERVAL_MS);
    };
    timer = window.setTimeout(tick, 200);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [pollToken, load, pushToast]);
  (0, import_react31.useEffect)(() => {
    if (!queueState.polling) return void 0;
    const startedAt = queueState.startedAt || Date.now();
    const timer = window.setInterval(() => {
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        setQueueState((current) => ({ ...current, polling: false, timedOut: true }));
        pushToast?.("等了 5 分钟还没跑完：任务还在队列里，可以稍后点「刷新」看结果。", "warn");
      }
    }, 5e3);
    return () => window.clearInterval(timer);
  }, [pushToast, queueState.polling, queueState.startedAt]);
  const lines = Array.isArray(voice?.lines) ? voice.lines : [];
  const spoken = (0, import_react31.useMemo)(() => lines.filter((line) => !line.silent), [lines]);
  const readyCount = (0, import_react31.useMemo)(
    () => spoken.filter((line) => displayStatusOf(line) === "ready").length,
    [spoken]
  );
  const pending = spoken.length === 0 ? 0 : spoken.filter((line) => displayStatusOf(line) !== "ready").length;
  const lineTodoKeys = (0, import_react31.useMemo)(
    () => spoken.filter((line) => displayStatusOf(line) !== "ready").map((line) => line.key),
    [spoken]
  );
  const planTodoKeys = (0, import_react31.useMemo)(
    () => Array.isArray(plan?.todo) ? plan.todo.map((item) => item.key) : [],
    [plan]
  );
  const todoKeys = planTodoKeys.length === pending ? planTodoKeys : lineTodoKeys;
  const spokenKeys = (0, import_react31.useMemo)(() => spoken.map((line) => line.key), [spoken]);
  const voiceStale = Boolean(voiceStage?.stale?.stale);
  const staleReason = String(voiceStage?.stale?.reason ?? "");
  const batchKeys = !voice?.version ? [] : voiceStale || pending === 0 ? spokenKeys : todoKeys;
  const runBatch = () => startVoice2({
    force: voiceStale || pending === 0,
    ...batchKeys.length > 0 ? { keys: batchKeys } : {}
  });
  const job = queueState.job;
  const jobCancelled = job?.status === "cancelled";
  const jobRunning = Boolean(job && ACTIVE_STATUS.has(job.status));
  const jobPercent = job?.status === "completed" ? 100 : job?.progress && Number.isFinite(Number(job.progress.percent)) ? Number(job.progress.percent) : null;
  const copyReady = copyStage?.state === "done";
  const copyKnown = Boolean(copyStage);
  const copyLabel = copyStage?.version ? ` ${copyStage.version} ` : " ";
  const jobBox = job ? /* @__PURE__ */ import_react31.default.createElement(
    "section",
    {
      className: "vwb-voice-progress",
      "data-tone": job.status === "completed" ? "ok" : FAILED_STATUS.has(job.status) ? "bad" : jobCancelled ? "warn" : "run",
      "aria-label": "配音任务进度"
    },
    /* @__PURE__ */ import_react31.default.createElement(
      ProgressTrack,
      {
        percent: jobPercent,
        label: `配音队列 · ${JOB_STATUS_LABEL[job.status] ?? job.status}`,
        detail: job.progress?.line || job.label,
        tone: job.status === "completed" ? "ok" : jobCancelled ? "warn" : "brand"
      }
    ),
    /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-voice-progress-meta" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-chip vwb-mono" }, job.id), /* @__PURE__ */ import_react31.default.createElement("span", null, job.label), job.startedAtLabel ? /* @__PURE__ */ import_react31.default.createElement("span", null, "开始 ", job.startedAtLabel) : null, job.finishedAtLabel ? /* @__PURE__ */ import_react31.default.createElement("span", null, "结束 ", job.finishedAtLabel) : null, queueState.polling ? /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-voice-polling" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-dot vwb-dot--pulse", "aria-hidden": "true" }), "每 1.5 s 查一次队列") : null),
    queueState.timedOut ? /* @__PURE__ */ import_react31.default.createElement("p", { className: "vwb-voice-progress-warn", role: "alert" }, "等了 5 分钟还没完成，已停止自动刷新；任务还在队列里，稍后点「刷新」看结果。") : null,
    FAILED_STATUS.has(job.status) ? /* @__PURE__ */ import_react31.default.createElement("p", { className: "vwb-voice-progress-warn", role: "alert" }, "配音失败：", job.error || job.exitSummary?.stderrTail || job.exitSummary?.stdoutTail || job.progress?.line || "任务没有跑完") : null,
    jobCancelled ? /* @__PURE__ */ import_react31.default.createElement("p", { className: "vwb-voice-progress-warn", role: "status" }, "已取消：", job.progress?.line || "任务被取消，已配好的句子保留。") : null,
    queueState.error ? /* @__PURE__ */ import_react31.default.createElement("p", { className: "vwb-voice-progress-warn", role: "alert" }, queueState.error) : null
  ) : null;
  const previewLine = (line) => {
    const rel = lineRel(voice, line);
    if (!rel || typeof openMedia !== "function") return;
    openMedia({
      project: slug,
      rel,
      kind: "audio",
      title: `第 ${line.index} 句 · ${line.key}`
    });
  };
  return /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-page vwb-voice-page" }, /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react31.default.createElement("div", null, /* @__PURE__ */ import_react31.default.createElement("h2", { className: "vwb-page-title" }, "配音"), /* @__PURE__ */ import_react31.default.createElement("p", { className: "vwb-page-sub" }, loading ? `正在读取 ${slug} 的配音计划…` : voice?.version ? `当前版本 ${voice.version} · 更新 ${voice.updatedAtLabel || "—"} · 口播 ${spoken.length} 句，已配 ${readyCount} 句${pending > 0 ? `，还差 ${pending} 句` : "，全部已配"}` : copyReady ? `文案${copyLabel}已定稿，可以开始配音：点「开始配音」逐句合成 wav，跑完这里自动刷新。` : copyKnown ? "还没有配音版本：先在「文案」页定稿，再来这里配音。" : "还没有配音版本：点「开始配音」会先检查文案有没有定稿。")), /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react31.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: loading,
      "aria-label": "刷新配音数据"
    },
    /* @__PURE__ */ import_react31.default.createElement(Icon, { name: "refresh", size: 13, className: loading ? "vwb-spin" : "" }),
    "刷新"
  ))), jobRunning ? /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-voice-running", role: "status", "aria-live": "polite" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-dot vwb-dot--pulse", "aria-hidden": "true" }), /* @__PURE__ */ import_react31.default.createElement("span", null, "正在配音…", queueState.polling ? "进度每 1.5 秒从队列取，完成后自动刷新配音版本。" : "任务还在队列里，点「刷新」看最新进度。")) : null, voiceStale ? /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-banner vwb-voice-stale", role: "status" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react31.default.createElement(Icon, { name: "alert", size: 13 })), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-banner-text" }, "文案已更新，需要重新配音", staleReason ? `（${staleReason}）` : "", "：现在 ", pending, " 句待配， 整批重配会把所有口播句按最新文案重新合成，跑完这里的过期标记自动清掉。"), /* @__PURE__ */ import_react31.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary vwb-btn--stale",
      "data-stale": "true",
      onClick: runBatch,
      disabled: submitting || queueState.polling,
      "aria-label": `重配整批（${spoken.length} 句，文案已更新）`,
      title: "整批重配：提交全部口播句的 key，队列 label 会写「重配整批」"
    },
    /* @__PURE__ */ import_react31.default.createElement(Icon, { name: "refresh", size: 13, className: submitting ? "vwb-spin" : "" }),
    "重配整批（",
    spoken.length,
    " 句）"
  )) : null, error ? /* @__PURE__ */ import_react31.default.createElement(
    ErrorPanel,
    {
      title: "配音数据没加载出来",
      message: error,
      onRetry: () => load(),
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react31.default.createElement(InlineSkeleton, { lines: 8 }) : lines.length === 0 ? /* @__PURE__ */ import_react31.default.createElement(import_react31.default.Fragment, null, jobBox, /* @__PURE__ */ import_react31.default.createElement(
    EmptyState,
    {
      icon: "spark",
      title: "还没有配音版本",
      text: copyReady ? `文案${copyLabel}已定稿，不用再改稿：点「开始配音」会把每一句合成 wav，跑完自动刷新本页。` : copyKnown ? "配音是把定稿文案逐句合成成 wav。先去「文案」页保存一版文案，再回这里点「开始配音」。" : "配音是把定稿文案逐句合成成 wav。点「开始配音」会先检查文案有没有定稿。",
      actions: /* @__PURE__ */ import_react31.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--primary",
          onClick: runBatch,
          disabled: submitting || queueState.polling,
          "aria-label": "开始配音（还没有配音版本，点它会先入队一次配音）"
        },
        "开始配音"
      )
    }
  )) : /* @__PURE__ */ import_react31.default.createElement(import_react31.default.Fragment, null, /* @__PURE__ */ import_react31.default.createElement("section", { className: "vwb-metrics", "aria-label": "配音概况" }, /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-label" }, "音色"), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-value vwb-metric-value--sm" }, /* @__PURE__ */ import_react31.default.createElement("strong", { className: "vwb-mono" }, voice.voice || "—")), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-unit" }, "语速 ", voice.rate || "—", " · 音调 ", voice.pitch || "—")), /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-label" }, "总时长"), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react31.default.createElement("strong", null, formatSeconds2(voice.totalSeconds)), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-unit" }, "s")), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-unit" }, "静音句按它自己的秒数算")), /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-label" }, "待配"), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react31.default.createElement("strong", { "data-tone": pending > 0 ? "warn" : "ok" }, pending), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-unit" }, "句")), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-unit" }, "已配 ", readyCount, " / 口播 ", spoken.length, " 句")), /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-metric vwb-metric--status" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-badge", "data-over": pending > 0 ? "true" : "false" }, pending > 0 ? `还差 ${pending} 句` : "全部已配"), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-metric-analyzing" }, "更新 ", voice.updatedAtLabel || "—"))), jobBox, /* @__PURE__ */ import_react31.default.createElement("ul", { className: "vwb-voice-list", "aria-label": "逐句配音" }, lines.map((line) => {
    const status = displayStatusOf(line);
    const meta = STATUS_META[status] ?? STATUS_META.pending;
    const hasAudio = Boolean(line.url);
    const rel = lineRel(voice, line);
    return /* @__PURE__ */ import_react31.default.createElement(
      "li",
      {
        className: "vwb-voice-row",
        key: `${line.index}-${line.key}`,
        "data-tone": meta.tone,
        "data-audio": hasAudio ? "true" : "false"
      },
      /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-voice-index", "aria-hidden": "true" }, pad22(line.index)),
      /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-voice-main" }, /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-voice-line" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-chip vwb-mono" }, line.key), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-voice-text" }, line.silent ? "（静音句：这段只留画面和动作声）" : line.text || "（空文本）")), /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-voice-meta" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-voice-duration" }, line.silent ? `静音 ${formatSeconds2(line.silent)}s` : line.durationSeconds != null ? `${formatSeconds2(line.durationSeconds)} s` : "时长未知（待配）"), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-voice-sep", "aria-hidden": "true" }, "·"), /* @__PURE__ */ import_react31.default.createElement("span", null, line.needRender ? line.fileExists ? "wav 是旧版，等重配" : "wav 没生成" : line.fileExists ? "wav 已生成" : "wav 没生成"))),
      /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-voice-side" }, /* @__PURE__ */ import_react31.default.createElement(VoiceStatus, { status }), hasAudio && !brokenAudio[`${line.index}-${line.key}`] ? /* @__PURE__ */ import_react31.default.createElement(
        "audio",
        {
          className: "vwb-voice-audio",
          src: line.url,
          controls: true,
          preload: "none",
          "aria-label": `播放第 ${line.index} 句（${line.key}）`,
          onError: () => {
            setBrokenAudio((current) => ({
              ...current,
              [`${line.index}-${line.key}`]: true
            }));
            pushToast?.(
              `第 ${line.index} 句音频加载失败（演示数据没有真实 wav；正式环境才会有字节流）。`,
              "warn"
            );
          }
        }
      ) : /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-voice-audio-missing" }, line.silent ? "静音句无音频" : hasAudio ? "音频加载失败" : "没有音频"), /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-voice-buttons" }, /* @__PURE__ */ import_react31.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: () => previewLine(line),
          disabled: !rel || typeof openMedia !== "function",
          "aria-label": `在右栏预览第 ${line.index} 句音频`,
          title: rel ? "在右栏「媒体预览」里打开这句音频" : "还没有音频文件，先配音"
        },
        "预览"
      ), /* @__PURE__ */ import_react31.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: () => startVoice2({ force: true, keys: [line.key] }),
          disabled: submitting || queueState.polling,
          "aria-label": `只重配第 ${line.index} 句（${line.key}）`,
          title: "只重配这一句：提交 keys:[本行 key]，队列 label 会写「重配 1 句」"
        },
        "重配这句"
      )))
    );
  })), pending > 0 ? /* @__PURE__ */ import_react31.default.createElement("p", { className: "vwb-note-box" }, "还有 ", pending, " 句待配：", todoKeys.join("、"), "。改过文案的句子会自动出现在这里。") : null), /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-actionbar" }, /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-actionbar-state", role: "status", "aria-live": "polite" }, queueState.polling ? "正在配音：进度从队列里取，完成会自动刷新。" : voiceStale ? `文案已更新：${pending} 句待配。点「重配整批」按最新文案重配；只想改一句就点那一行的「重配这句」（队列 label 会区分整批 / N 句）。` : pending > 0 ? `${pending} 句待配：点「开始配音」入队，跑完自动刷新。只改了一句就点那一行的「重配这句」。` : lines.length > 0 ? `全部已配（口播 ${spoken.length} 句）；要重配就点「重配整批」，只想改一句点那一行的「重配这句」。` : "还没有配音版本。"), /* @__PURE__ */ import_react31.default.createElement("div", { className: "vwb-actionbar-right" }, lines.length > 0 ? /* @__PURE__ */ import_react31.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      "data-stale": voiceStale ? "true" : "false",
      onClick: runBatch,
      disabled: loading || submitting || queueState.polling,
      "aria-label": voiceStale ? `重配整批（文案已更新，${spoken.length} 句）` : pending > 0 ? `开始配音（${pending} 句待配）` : `重配整批（全部已配，${spoken.length} 句）`,
      title: voiceStale ? "文案改过：点它按最新文案整批重配（提交全部口播句 key）" : pending > 0 ? "把待配的句子丢进队列，界面每 1.5 秒查一次进度" : "全部已配。要整批重配就点这个（提交全部口播句 key）；只想改一句点那一行的「重配这句」。"
    },
    /* @__PURE__ */ import_react31.default.createElement(Icon, { name: pending > 0 || voiceStale ? "spark" : "refresh", size: 13 }),
    queueState.polling ? "配音中…" : voiceStale ? `重配整批（${spoken.length} 句）` : pending > 0 ? `开始配音（${pending} 句）` : "重配整批"
  ) : null)), /* @__PURE__ */ import_react31.default.createElement("span", { className: "vwb-visually-hidden", "aria-live": "polite" }, job ? `任务状态 ${JOB_STATUS_LABEL[job.status] ?? job.status}` : ""));
}
function VoicePage(props) {
  return /* @__PURE__ */ import_react31.default.createElement(ErrorBoundary, { label: "配音" }, /* @__PURE__ */ import_react31.default.createElement(VoicePageInner, { ...props }));
}

// client-src/pages/TimelinePage.jsx
var import_react33 = __toESM(require("react"), 1);

// client-src/components/Waveform.jsx
var import_react32 = __toESM(require("react"), 1);
var VIEW_HEIGHT = 100;
var MIN_BAR = 2;
function buildPath(peaks) {
  const parts = [];
  for (let index = 0; index < peaks.length; index += 1) {
    const value = Math.max(0, Math.min(1, Number(peaks[index]) || 0));
    const height = Math.max(MIN_BAR, value * (VIEW_HEIGHT - 8));
    const top = (VIEW_HEIGHT - height) / 2;
    const bottom = (VIEW_HEIGHT + height) / 2;
    const x = index + 0.5;
    parts.push(`M${x} ${top.toFixed(2)}L${x} ${bottom.toFixed(2)}`);
  }
  return parts.join("");
}
function Waveform({ peaks, silent = false, title }) {
  const list = Array.isArray(peaks) ? peaks : [];
  if (silent) {
    return /* @__PURE__ */ import_react32.default.createElement("span", { className: "vwb-tl-wave vwb-tl-wave--silent", "aria-hidden": "true" }, /* @__PURE__ */ import_react32.default.createElement("span", { className: "vwb-tl-wave-tag" }, "静音"));
  }
  if (list.length === 0) {
    return /* @__PURE__ */ import_react32.default.createElement("span", { className: "vwb-tl-wave vwb-tl-wave--empty", "aria-hidden": "true" }, /* @__PURE__ */ import_react32.default.createElement("span", { className: "vwb-tl-wave-tag" }, "没有波形"));
  }
  return /* @__PURE__ */ import_react32.default.createElement(
    "svg",
    {
      className: "vwb-tl-wave",
      viewBox: `0 0 ${list.length} ${VIEW_HEIGHT}`,
      preserveAspectRatio: "none",
      "aria-hidden": "true",
      focusable: "false"
    },
    title ? /* @__PURE__ */ import_react32.default.createElement("title", null, title) : null,
    /* @__PURE__ */ import_react32.default.createElement(
      "path",
      {
        d: buildPath(list),
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "1",
        strokeLinecap: "round",
        vectorEffect: "non-scaling-stroke"
      }
    )
  );
}

// client-src/pages/TimelinePage.jsx
var MIN_SEGMENT_SEC = 0.05;
var KEY_STEP_SEC = 0.05;
var HARD_EXTEND_SEC = 30;
var ISSUE_LABEL = {
  overlap: "重叠",
  zero: "零时长",
  "missing-asset": "缺素材",
  unmapped: "未对齐分镜"
};
function messageOf12(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function round32(value) {
  return Math.round(value * 1e3) / 1e3;
}
function pad23(value) {
  return String(value).padStart(2, "0");
}
function formatSeconds3(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number.toFixed(2);
}
function keyOfIssue(issue) {
  const match = /「(.+?)」/.exec(String(issue?.message ?? ""));
  return match ? match[1] : "";
}
function cloneScenes(raw) {
  return (Array.isArray(raw) ? raw : []).map((scene) => ({
    ...scene,
    peaks: Array.isArray(scene?.peaks) ? scene.peaks.slice(0, 240) : []
  }));
}
function applyBoundary(scenes, index, end) {
  const list = scenes.map((scene2) => ({ ...scene2 }));
  const scene = list[index];
  if (!scene) return scenes;
  scene.end = end;
  scene.duration = round32(end - scene.start);
  if (index < list.length - 1) {
    const next = list[index + 1];
    next.start = end;
    next.duration = round32(next.end - end);
  }
  return list;
}
function boundsOf(scenes, index, hardMax) {
  const scene = scenes[index];
  const minEnd = round32(scene.start + MIN_SEGMENT_SEC);
  if (index < scenes.length - 1) {
    return { minEnd, maxEnd: Math.max(minEnd, round32(scenes[index + 1].end - MIN_SEGMENT_SEC)) };
  }
  return { minEnd, maxEnd: Math.max(minEnd, round32(hardMax)) };
}
function relFromUrl2(url) {
  const raw = String(url ?? "");
  if (raw === "") return null;
  try {
    return new URLSearchParams(raw.slice(raw.indexOf("?") + 1)).get("rel");
  } catch {
    return null;
  }
}
function TimelinePageInner({ slug, pushToast, openMedia }) {
  const [loading, setLoading] = (0, import_react33.useState)(true);
  const [error, setError] = (0, import_react33.useState)("");
  const [doc, setDoc] = (0, import_react33.useState)(null);
  const [scenes, setScenes] = (0, import_react33.useState)([]);
  const [voice, setVoice] = (0, import_react33.useState)(null);
  const [dirty, setDirty] = (0, import_react33.useState)(false);
  const [busy, setBusy] = (0, import_react33.useState)("");
  const [highlight, setHighlight] = (0, import_react33.useState)("");
  const [playingKey, setPlayingKey] = (0, import_react33.useState)("");
  const [audioError, setAudioError] = (0, import_react33.useState)("");
  const [announce, setAnnounce] = (0, import_react33.useState)("");
  const rowNodes = (0, import_react33.useRef)(/* @__PURE__ */ new Map());
  const dragRef = (0, import_react33.useRef)(null);
  const audioRef = (0, import_react33.useRef)(null);
  const highlightTimer = (0, import_react33.useRef)(0);
  const hardMaxRef = (0, import_react33.useRef)(90);
  const load = (0, import_react33.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const [timelineResult, voiceResult] = await Promise.allSettled([
          getTimeline(slug, { buckets: 160 }),
          getVoice(slug)
        ]);
        if (timelineResult.status !== "fulfilled") throw timelineResult.reason;
        const timeline = timelineResult.value?.timeline ?? null;
        setDoc(timeline);
        setScenes(cloneScenes(timeline?.scenes));
        setDirty(false);
        setHighlight("");
        setPlayingKey("");
        setAudioError("");
        const total = Number(timeline?.totalSeconds) || 0;
        hardMaxRef.current = Math.max(total, MIN_SEGMENT_SEC) + HARD_EXTEND_SEC;
        setVoice(voiceResult.status === "fulfilled" ? voiceResult.value?.voice ?? null : null);
      } catch (cause) {
        if (silent) pushToast?.(`刷新时间线失败：${messageOf12(cause)}`, "bad");
        else setError(messageOf12(cause));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [pushToast, slug]
  );
  (0, import_react33.useEffect)(() => {
    load();
  }, [load]);
  (0, import_react33.useEffect)(
    () => () => {
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
    },
    []
  );
  const relByKey = (0, import_react33.useMemo)(() => {
    const map = /* @__PURE__ */ new Map();
    for (const line of voice?.lines ?? []) {
      if (!line || line.silent) continue;
      const fromUrl = relFromUrl2(line.url);
      const rel = fromUrl ?? (voice?.version ? `stages/voice/${voice.version}/voice/zh/${pad23(line.index)}-${line.key}.wav` : null);
      if (rel) map.set(line.key, rel);
    }
    return map;
  }, [voice]);
  const relOf = (0, import_react33.useCallback)(
    (scene) => {
      if (!scene || scene.silent) return null;
      const known = relByKey.get(scene.key);
      if (known) return known;
      if (!voice?.version) return null;
      return `stages/voice/${voice.version}/voice/zh/${pad23(scene.index)}-${scene.key}.wav`;
    },
    [relByKey, voice]
  );
  const fps = Number(doc?.fps) > 0 ? Math.round(Number(doc.fps)) : 30;
  const issues = Array.isArray(doc?.issues) ? doc.issues : [];
  const liveTotal = (0, import_react33.useMemo)(
    () => round32(scenes.reduce((max, scene) => Math.max(max, Number(scene.end) || 0), 0)),
    [scenes]
  );
  const frameCount = Math.round(liveTotal * fps);
  const playScene = (0, import_react33.useCallback)(
    (scene) => {
      const rel = relOf(scene);
      const node = audioRef.current;
      if (!rel || !node) {
        pushToast?.(scene?.silent ? "静音段没有音频，只画画面。" : "这段还没配音：先点「按配音重建」前那次配音。", "info");
        return;
      }
      const url = mediaUrl(slug, rel);
      setAudioError("");
      setPlayingKey(scene.key);
      node.src = url;
      const promise = node.play();
      if (promise && typeof promise.catch === "function") {
        promise.catch(() => {
          setPlayingKey("");
          setAudioError(
            `第 ${scene.index} 段（${scene.key}）音频没播起来：可能还没配音，或演示数据没有真实 wav。`
          );
        });
      }
    },
    [pushToast, relOf, slug]
  );
  const handleDragStart = (index, event) => {
    if (event.button !== 0) return;
    const scene = scenes[index];
    if (!scene) return;
    const track = event.currentTarget.parentElement?.querySelector("[data-track]");
    const rect = track && typeof track.getBoundingClientRect === "function" ? track.getBoundingClientRect() : null;
    const width = rect && rect.width > 0 ? rect.width : 0;
    if (width === 0) return;
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
    }
    const { minEnd, maxEnd } = boundsOf(scenes, index, hardMaxRef.current);
    dragRef.current = {
      index,
      pointerId: event.pointerId,
      startX: event.clientX,
      width,
      // 整条波形宽度 = 这一段当前的时长：拖多少比例就改多少比例，短段也能拖得动
      span: Math.max(0.2, round32(scene.end - scene.start)),
      startEnd: scene.end,
      minEnd,
      maxEnd,
      lastEnd: scene.end
    };
  };
  const handleDragMove = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    const perPixel = drag.span / Math.max(1, drag.width);
    let end = round32(drag.startEnd + (event.clientX - drag.startX) * perPixel);
    end = round32(Math.min(Math.max(end, drag.minEnd), drag.maxEnd));
    if (end === drag.lastEnd) return;
    drag.lastEnd = end;
    setScenes((current) => applyBoundary(current, drag.index, end));
    setDirty(true);
  };
  const handleDragEnd = (event) => {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) return;
    dragRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
    }
    if (drag.lastEnd !== drag.startEnd) {
      setDirty(true);
      setAnnounce(
        `第 ${drag.index + 1} 段段尾改为 ${formatSeconds3(drag.lastEnd)} 秒，下一段起点已跟随。`
      );
    }
  };
  const nudge = (index, delta) => {
    const scene = scenes[index];
    if (!scene) return;
    const { minEnd, maxEnd } = boundsOf(scenes, index, hardMaxRef.current);
    const end = round32(Math.min(Math.max(scene.end + delta, minEnd), maxEnd));
    if (end === scene.end) return;
    setScenes((current) => applyBoundary(current, index, end));
    setDirty(true);
    setAnnounce(`第 ${index + 1} 段段尾 ${formatSeconds3(end)} 秒`);
  };
  const handleKeyDown = (index, event) => {
    const step = event.shiftKey ? KEY_STEP_SEC * 10 : KEY_STEP_SEC;
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      nudge(index, -step);
    } else if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      nudge(index, step);
    } else if (event.key === "Home") {
      event.preventDefault();
      const { minEnd } = boundsOf(scenes, index, hardMaxRef.current);
      setScenes((current) => applyBoundary(current, index, minEnd));
      setDirty(true);
    } else if (event.key === "End") {
      event.preventDefault();
      const { maxEnd } = boundsOf(scenes, index, hardMaxRef.current);
      setScenes((current) => applyBoundary(current, index, maxEnd));
      setDirty(true);
    }
  };
  const focusIssue = (0, import_react33.useCallback)(
    (issue) => {
      const key = keyOfIssue(issue);
      let index = scenes.findIndex((scene2) => scene2.key === key);
      if (index < 0) {
        const at = Number(issue?.at);
        if (Number.isFinite(at)) {
          index = scenes.findIndex((scene2) => at >= scene2.start - 1e-6 && at < scene2.end + 1e-6);
        }
      }
      if (index < 0) index = 0;
      const scene = scenes[index];
      if (!scene) return;
      const node = rowNodes.current.get(scene.key);
      if (node && typeof node.scrollIntoView === "function") {
        node.scrollIntoView({ block: "center", behavior: "smooth" });
      }
      setHighlight(scene.key);
      if (highlightTimer.current) window.clearTimeout(highlightTimer.current);
      highlightTimer.current = window.setTimeout(() => {
        setHighlight("");
        highlightTimer.current = 0;
      }, 1500);
    },
    [scenes]
  );
  const rebuild = async () => {
    if (busy) return;
    setBusy("building");
    try {
      const data = await buildTimeline(slug);
      const timeline = data?.timeline ?? null;
      setDoc(timeline);
      setScenes(cloneScenes(timeline?.scenes));
      setDirty(false);
      const total = Number(timeline?.totalSeconds) || 0;
      hardMaxRef.current = Math.max(total, MIN_SEGMENT_SEC) + HARD_EXTEND_SEC;
      pushToast?.(
        `已按配音重建为 ${data?.built ?? timeline?.version ?? "新版本"}：${timeline?.scenes?.length ?? 0} 段 / ${formatSeconds3(total)} s${dirty ? "（本页未保存的拖拽已丢弃）" : ""}。`,
        "ok"
      );
    } catch (cause) {
      pushToast?.(`按配音重建失败：${messageOf12(cause)}`, "bad");
    } finally {
      setBusy("");
    }
  };
  const save = async () => {
    if (!dirty || busy) return;
    setBusy("saving");
    try {
      const payload = scenes.map((scene) => ({
        key: scene.key,
        start: round32(scene.start),
        end: round32(scene.end),
        silent: Boolean(scene.silent),
        text: String(scene.text ?? ""),
        picture: String(scene.picture ?? ""),
        asset: String(scene.asset ?? ""),
        status: String(scene.status ?? "mapped")
      }));
      const data = await saveTimeline(slug, payload);
      const timeline = data?.timeline ?? null;
      setDoc(timeline);
      setScenes(cloneScenes(timeline?.scenes));
      setDirty(false);
      const total = Number(timeline?.totalSeconds) || 0;
      hardMaxRef.current = Math.max(total, MIN_SEGMENT_SEC) + HARD_EXTEND_SEC;
      pushToast?.(`已保存为 ${timeline?.version ?? "新版本"}：新建版本，旧版没被覆盖。`, "ok");
    } catch (cause) {
      pushToast?.(`保存时间线失败：${messageOf12(cause)}`, "bad");
    } finally {
      setBusy("");
    }
  };
  const empty = !loading && !error && scenes.length === 0;
  return /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-page vwb-tl-page" }, /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react33.default.createElement("div", null, /* @__PURE__ */ import_react33.default.createElement("h2", { className: "vwb-page-title" }, "时间线"), /* @__PURE__ */ import_react33.default.createElement("p", { className: "vwb-page-sub" }, loading ? `正在读取 ${slug} 的时间线…` : doc?.version ? `当前版本 ${doc.version} · 创建 ${doc.createdAtLabel || "—"} · ${fps} fps` : "还没有时间线版本：配音配好之后点「按配音重建」。")), /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react33.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: loading || Boolean(busy),
      "aria-label": "刷新时间线"
    },
    /* @__PURE__ */ import_react33.default.createElement(Icon, { name: "refresh", size: 13, className: loading ? "vwb-spin" : "" }),
    "刷新"
  ), /* @__PURE__ */ import_react33.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: rebuild,
      disabled: loading || Boolean(busy),
      "aria-label": "按配音重建时间线",
      title: "按当前配音的每句时长重新排一遍（会新建版本；本页未保存的拖拽会丢弃）"
    },
    /* @__PURE__ */ import_react33.default.createElement(Icon, { name: "spark", size: 13 }),
    busy === "building" ? "重建中…" : "按配音重建"
  ), /* @__PURE__ */ import_react33.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary vwb-btn--sm",
      onClick: save,
      disabled: !dirty || Boolean(busy),
      "aria-label": "保存时间线新版本",
      title: dirty ? "保存为新版本（旧版保留）" : "没有改动，先拖一下段尾"
    },
    busy === "saving" ? "保存中…" : "保存新版本"
  ))), error ? /* @__PURE__ */ import_react33.default.createElement(
    ErrorPanel,
    {
      title: "时间线没加载出来",
      message: error,
      onRetry: () => load(),
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react33.default.createElement(InlineSkeleton, { lines: 8 }) : empty ? /* @__PURE__ */ import_react33.default.createElement(
    EmptyState,
    {
      icon: "film",
      title: "还没有时间线",
      text: "时间线按配音的每句时长把画面段排成一条轨。先配好音，再点「按配音重建」，之后可以拖段尾微调节奏。",
      actions: /* @__PURE__ */ import_react33.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--primary",
          onClick: rebuild,
          disabled: Boolean(busy),
          "aria-label": "按配音重建时间线（还没有时间线版本）"
        },
        /* @__PURE__ */ import_react33.default.createElement(Icon, { name: "spark", size: 14 }),
        "按配音重建"
      )
    }
  ) : /* @__PURE__ */ import_react33.default.createElement(import_react33.default.Fragment, null, /* @__PURE__ */ import_react33.default.createElement("section", { className: "vwb-metrics", "aria-label": "时间线概况" }, /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-label" }, "总长"), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react33.default.createElement("strong", null, formatSeconds3(liveTotal)), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-unit" }, "s")), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-unit" }, "拖动时实时变")), /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-label" }, "帧数"), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react33.default.createElement("strong", null, frameCount), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-unit" }, "帧 @ ", fps, " fps")), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-unit" }, formatSeconds3(liveTotal), " s × ", fps, " fps")), /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-label" }, "段数"), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react33.default.createElement("strong", null, scenes.length), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-unit" }, "段")), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-unit" }, scenes.filter((scene) => scene.silent).length, " 段静音")), /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-metric vwb-metric--status" }, /* @__PURE__ */ import_react33.default.createElement(
    "span",
    {
      className: "vwb-metric-badge",
      "data-over": issues.length > 0 ? "true" : "false"
    },
    issues.length > 0 ? `⚠ ${issues.length} 个问题` : "✓ 没有发现问题"
  ), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-metric-analyzing" }, dirty ? "有未保存改动（issues 还是上次保存的）" : doc?.version ? `已保存 ${doc.version}` : "未保存"))), dirty ? /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-banner", role: "status" }, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "✎"), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-banner-text" }, "有未保存改动：保存会新建一版，旧版保留；下面的 issues 还是上次保存时算的。")) : null, issues.length > 0 ? /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-banner", role: "status", "aria-label": "时间线问题" }, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "!"), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-banner-text" }, issues.length, " 个问题"), /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-banner-list" }, issues.map((issue, index) => /* @__PURE__ */ import_react33.default.createElement(
    "button",
    {
      key: `${issue.type}-${issue.at}-${index}`,
      type: "button",
      className: "vwb-banner-link",
      onClick: () => focusIssue(issue),
      "aria-label": `定位到 ${ISSUE_LABEL[issue.type] ?? issue.type}：${issue.message}（${formatSeconds3(issue.at)} 秒）`,
      title: "点一下跳到对应段并高亮 1.5 秒"
    },
    ISSUE_LABEL[issue.type] ?? issue.type,
    " · ",
    issue.message,
    " ·",
    " ",
    formatSeconds3(issue.at),
    "s"
  )))) : null, audioError ? /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-banner", role: "alert" }, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "!"), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-banner-text" }, audioError)) : null, /* @__PURE__ */ import_react33.default.createElement("p", { className: "vwb-tl-hint" }, "点波形条播放这一段的音频；拖每段右边的柄改段尾（下一段起点自动跟随）；拖拽柄聚焦后按 ←/→ 微调", " ", KEY_STEP_SEC, " s。"), /* @__PURE__ */ import_react33.default.createElement("ol", { className: "vwb-tl-list", "aria-label": "时间线分段" }, scenes.map((scene, index) => {
    const rel = relOf(scene);
    const { minEnd, maxEnd } = boundsOf(scenes, index, hardMaxRef.current);
    const active = highlight === scene.key;
    return /* @__PURE__ */ import_react33.default.createElement(
      "li",
      {
        key: scene.key,
        className: "vwb-tl-row",
        "data-active": active ? "true" : "false",
        "data-silent": scene.silent ? "true" : "false",
        "data-issue": scene.asset === "" || scene.status === "unmapped" ? "true" : "false",
        ref: (node) => {
          if (node) rowNodes.current.set(scene.key, node);
          else rowNodes.current.delete(scene.key);
        }
      },
      /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-tl-row-head" }, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-tl-index", "aria-hidden": "true" }, pad23(scene.index)), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-chip vwb-mono" }, scene.key), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-tl-times" }, /* @__PURE__ */ import_react33.default.createElement("strong", null, formatSeconds3(scene.start)), /* @__PURE__ */ import_react33.default.createElement("span", { "aria-hidden": "true" }, " → "), /* @__PURE__ */ import_react33.default.createElement("strong", null, formatSeconds3(scene.end)), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-tl-unit" }, " s")), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-tl-duration" }, formatSeconds3(scene.duration), " s"), scene.silent ? /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-badge vwb-badge--dim" }, "静音") : null, scene.asset === "" ? /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-badge vwb-badge--bad" }, "缺素材") : null, scene.status === "unmapped" ? /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-badge vwb-badge--warn" }, "未对齐分镜") : null, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-tl-row-actions" }, playingKey === scene.key ? /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-tl-playing", role: "status" }, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-dot vwb-dot--pulse", "aria-hidden": "true" }), "播放中") : null, rel ? /* @__PURE__ */ import_react33.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: () => openMedia?.({
            project: slug,
            rel,
            kind: "audio",
            title: `第 ${scene.index} 段 · ${scene.key}`
          }),
          disabled: typeof openMedia !== "function",
          "aria-label": `在右栏预览第 ${scene.index} 段音频`,
          title: "在右栏「媒体预览」里打开这段音频"
        },
        "预览"
      ) : /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-tl-noplay" }, "先配音"))),
      /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-tl-trackwrap" }, /* @__PURE__ */ import_react33.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-tl-track",
          "data-track": "",
          onClick: () => playScene(scene),
          disabled: !rel,
          "aria-label": rel ? `播放第 ${scene.index} 段（${scene.key}）音频` : `第 ${scene.index} 段（${scene.key}）还没有音频，先配音`,
          title: rel ? "点一下播放这段音频" : "还没有音频：先配音"
        },
        /* @__PURE__ */ import_react33.default.createElement(
          Waveform,
          {
            peaks: scene.peaks,
            silent: scene.silent,
            title: `${scene.key} 波形`
          }
        )
      ), /* @__PURE__ */ import_react33.default.createElement(
        "span",
        {
          role: "slider",
          tabIndex: 0,
          className: "vwb-tl-handle",
          "aria-label": `第 ${index + 1} 段（${scene.key}）的段尾，单位秒`,
          "aria-valuemin": minEnd,
          "aria-valuemax": maxEnd,
          "aria-valuenow": Number(formatSeconds3(scene.end)),
          "aria-valuetext": `${formatSeconds3(scene.end)} 秒`,
          title: `拖动改段尾；←/→ 微调 ${KEY_STEP_SEC} s（Shift 加大步长），下一段起点自动跟随`,
          onPointerDown: (event) => handleDragStart(index, event),
          onPointerMove: handleDragMove,
          onPointerUp: handleDragEnd,
          onPointerCancel: handleDragEnd,
          onLostPointerCapture: () => {
            dragRef.current = null;
          },
          onKeyDown: (event) => handleKeyDown(index, event)
        },
        /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-tl-handle-grip", "aria-hidden": "true" })
      )),
      scene.picture ? /* @__PURE__ */ import_react33.default.createElement("p", { className: "vwb-tl-picture" }, scene.picture) : null
    );
  })), /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-actionbar" }, /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-actionbar-state", role: "status", "aria-live": "polite" }, dirty ? `总长改成了 ${formatSeconds3(liveTotal)} s（${frameCount} 帧）：保存后才会落成新版本。` : doc?.version ? `已保存 ${doc.version}：拖动段尾后记得保存新版本。` : "还没保存过。"), /* @__PURE__ */ import_react33.default.createElement("div", { className: "vwb-actionbar-right" }, /* @__PURE__ */ import_react33.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: save,
      disabled: !dirty || Boolean(busy),
      "aria-label": "保存时间线新版本"
    },
    busy === "saving" ? "保存中…" : "保存新版本"
  )))), /* @__PURE__ */ import_react33.default.createElement(
    "audio",
    {
      ref: audioRef,
      className: "vwb-tl-audio",
      preload: "none",
      "aria-hidden": "true",
      onEnded: () => setPlayingKey(""),
      onError: () => {
        setPlayingKey("");
        setAudioError("音频加载失败：可能还没配音，或演示数据没有真实 wav 文件。");
      }
    }
  ), /* @__PURE__ */ import_react33.default.createElement("span", { className: "vwb-visually-hidden", "aria-live": "polite" }, announce));
}
function TimelinePage(props) {
  return /* @__PURE__ */ import_react33.default.createElement(ErrorBoundary, { label: "时间线" }, /* @__PURE__ */ import_react33.default.createElement(TimelinePageInner, { ...props }));
}

// client-src/pages/AssetsPage.jsx
var import_react34 = __toESM(require("react"), 1);
var KIND_LABEL = { video: "视频", image: "图片", audio: "音频" };
var DEFAULT_RUN_DIR = "F:\\PoseHub-v3\\runs\\20261206_ep05-revisions-c5e396e5";
var DEFAULT_REVIEWER = "";
var DEFAULT_ASSETS_REPO = "E:\\AII-3D\\3D-Pose-Hub";
var DEFAULT_ASSETS_REF = "fd841453";
var DEFAULT_ASSETS_DIR = "deliver/ep05-wrist";
var SLOT_ALIAS_PLACEHOLDER = "hook-handstand=intro-handstand-A,hook-freeze=intro-sanjiaocheng-A,hook-flare=intro-thomas-A";
var RUN_LANGS = [
  { id: "zh", label: "中文版（zh）" },
  { id: "en", label: "英文版（en）" }
];
function messageOf13(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function shortStamp(value) {
  const text = String(value ?? "");
  const match = /^(\d{4}-\d{2}-\d{2} \d{2}:\d{2})/.exec(text);
  return match ? match[1] : text || "—";
}
function parseIdList(text) {
  return String(text ?? "").split(/[\s,，、]+/).map((item) => item.trim()).filter(Boolean);
}
function parseSlotAliases(text) {
  const raw = String(text ?? "").trim();
  if (raw === "") return {};
  const aliases = {};
  const parts = raw.split(/[\s,，;；\n]+/).map((item) => item.trim()).filter(Boolean);
  for (const part of parts) {
    const match = /^([^=＝\s]+)\s*[=＝]\s*([^=＝\s]+)$/.exec(part);
    if (!match) {
      throw new Error(`slot 别名格式不对：「${part}」，要写成 slot=id（例如 ${SLOT_ALIAS_PLACEHOLDER.split(",")[0]}）。`);
    }
    aliases[match[1]] = match[2];
  }
  return aliases;
}
function formatBox(box) {
  if (!Array.isArray(box) || box.length < 4) return "—";
  return box.slice(0, 4).map((value) => {
    const number = Number(value);
    return Number.isFinite(number) ? number.toFixed(3) : "—";
  }).join(", ");
}
function formatMb(bytes) {
  const number = Number(bytes);
  if (!Number.isFinite(number) || number <= 0) return "0 MB";
  return `${(number / 1024 / 1024).toFixed(1)} MB`;
}
function PoseClipTable({ rows, showKp = false }) {
  if (!Array.isArray(rows) || rows.length === 0) return null;
  return /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-pose-table-wrap" }, /* @__PURE__ */ import_react34.default.createElement("table", { className: "vwb-pose-table" }, /* @__PURE__ */ import_react34.default.createElement("thead", null, /* @__PURE__ */ import_react34.default.createElement("tr", null, /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "id"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "frames"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "fps"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "step"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "box (x0,y0,x1,y1)"), showKp ? /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "kp") : null, showKp ? /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "revision") : null)), /* @__PURE__ */ import_react34.default.createElement("tbody", null, rows.map((row) => /* @__PURE__ */ import_react34.default.createElement("tr", { key: row.id }, /* @__PURE__ */ import_react34.default.createElement("th", { scope: "row", className: "vwb-mono" }, row.id, row.slotOf ? /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-pose-slot" }, "← ", row.slotOf) : null), /* @__PURE__ */ import_react34.default.createElement("td", null, row.frames ?? "—"), /* @__PURE__ */ import_react34.default.createElement("td", null, row.fps ?? "—"), /* @__PURE__ */ import_react34.default.createElement("td", null, row.step ?? "—"), /* @__PURE__ */ import_react34.default.createElement("td", { className: "vwb-mono" }, formatBox(row.box)), showKp ? /* @__PURE__ */ import_react34.default.createElement("td", null, row.kp ? `${row.kp.joints} 关节 / ${row.kp.frames} 帧` : "—") : null, showKp ? /* @__PURE__ */ import_react34.default.createElement("td", { className: "vwb-mono" }, row.revision || "—") : null)))));
}
function formatKb(bytes) {
  const number = Number(bytes);
  if (!Number.isFinite(number) || number <= 0) return "0 KB";
  return `${Math.max(1, Math.round(number / 1024))} KB`;
}
function AssetCard({ item, slug, openMedia }) {
  const [broken, setBroken] = (0, import_react34.useState)(false);
  const kind = KIND_LABEL[item.kind] ?? item.kind ?? "素材";
  const brokenHint = "文件加载失败：可能还没交付，或演示数据里没有真实媒体文件";
  return /* @__PURE__ */ import_react34.default.createElement("li", { className: "vwb-asset-card", "data-kind": item.kind ?? "other" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-asset-media" }, broken ? /* @__PURE__ */ import_react34.default.createElement(
    "div",
    {
      className: "vwb-asset-broken",
      role: "img",
      "aria-label": `${item.id} 预览不可用`,
      title: brokenHint
    },
    /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "film", size: 20 }),
    /* @__PURE__ */ import_react34.default.createElement("span", null, "预览不可用")
  ) : item.kind === "video" ? /* @__PURE__ */ import_react34.default.createElement(
    "video",
    {
      className: "vwb-asset-video",
      src: item.url,
      preload: "metadata",
      muted: true,
      playsInline: true,
      "aria-label": `${item.id} 视频`,
      title: brokenHint,
      onError: () => setBroken(true)
    }
  ) : item.kind === "image" ? /* @__PURE__ */ import_react34.default.createElement(
    "img",
    {
      className: "vwb-asset-image",
      src: item.url,
      alt: `${item.id} 图片素材`,
      loading: "lazy",
      onError: () => setBroken(true)
    }
  ) : item.kind === "audio" ? /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-asset-audio" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "spark", size: 16 }), /* @__PURE__ */ import_react34.default.createElement(
    "audio",
    {
      className: "vwb-asset-audio-el",
      src: item.url,
      controls: true,
      preload: "none",
      "aria-label": `${item.id} 音频`,
      onError: () => setBroken(true)
    }
  )) : /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-asset-broken", role: "img", "aria-label": `${item.id} 类型未知` }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "alert", size: 18 }), /* @__PURE__ */ import_react34.default.createElement("span", null, "未知类型"))), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-asset-meta" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-asset-title-row" }, /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-asset-id vwb-mono", title: item.id }, item.id), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-badge vwb-badge--dim" }, kind)), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-asset-meta-row" }, /* @__PURE__ */ import_react34.default.createElement("span", null, formatKb(item.bytes)), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-asset-sep", "aria-hidden": "true" }, "·"), /* @__PURE__ */ import_react34.default.createElement("span", null, item.modifiedAtLabel || "时间未知")), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-asset-meta-row vwb-asset-rel", title: item.rel }, /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, item.rel || "—")), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-asset-actions" }, /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => openMedia?.({
        project: slug,
        rel: item.rel,
        kind: item.kind,
        title: item.id
      }),
      disabled: !item.rel || typeof openMedia !== "function",
      "aria-label": `在右栏预览 ${item.id}`,
      title: "在右栏「媒体预览」里打开这个素材"
    },
    "预览"
  ))));
}
function AssetsPageInner({ slug, pushToast, openMedia }) {
  const [loading, setLoading] = (0, import_react34.useState)(true);
  const [error, setError] = (0, import_react34.useState)("");
  const [assets, setAssets] = (0, import_react34.useState)(null);
  const [missingOpen, setMissingOpen] = (0, import_react34.useState)(true);
  const [checksOpen, setChecksOpen] = (0, import_react34.useState)(false);
  const loadedRef = (0, import_react34.useRef)(false);
  const load = (0, import_react34.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const data = await getAssets(slug);
        setAssets(data.assets ?? null);
        loadedRef.current = true;
      } catch (cause) {
        if (silent) pushToast?.(`刷新素材失败：${messageOf13(cause)}`, "bad");
        else setError(messageOf13(cause));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [pushToast, slug]
  );
  (0, import_react34.useEffect)(() => {
    load();
  }, [load]);
  const [specDoc, setSpecDoc] = (0, import_react34.useState)(null);
  const [specLoading, setSpecLoading] = (0, import_react34.useState)(true);
  const [specError, setSpecError] = (0, import_react34.useState)("");
  const [specBusy, setSpecBusy] = (0, import_react34.useState)("");
  const [specMissingOpen, setSpecMissingOpen] = (0, import_react34.useState)(false);
  const [assetStage, setAssetStage] = (0, import_react34.useState)(null);
  const [reviewOpen, setReviewOpen] = (0, import_react34.useState)(false);
  const [reviewBy, setReviewBy] = (0, import_react34.useState)(DEFAULT_REVIEWER);
  const [reviewNote, setReviewNote] = (0, import_react34.useState)("");
  const [reviewBusy, setReviewBusy] = (0, import_react34.useState)(false);
  const [reviewError, setReviewError] = (0, import_react34.useState)("");
  const loadSpec = (0, import_react34.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setSpecLoading(true);
      try {
        const data = await getAssetSpec(slug);
        setSpecDoc({
          version: data?.version ?? null,
          review: data?.review && typeof data.review === "object" ? data.review : null,
          spec: data?.spec && typeof data.spec === "object" ? data.spec : null
        });
        setSpecError("");
      } catch (cause) {
        if (silent) pushToast?.(`刷新素材单失败：${messageOf13(cause)}`, "bad");
        else setSpecError(messageOf13(cause));
      } finally {
        if (!silent) setSpecLoading(false);
      }
    },
    [pushToast, slug]
  );
  const loadAssetStage = (0, import_react34.useCallback)(async () => {
    if (!slug) return;
    try {
      const data = await getProject(slug);
      const stages = Array.isArray(data?.project?.stages) ? data.project.stages : [];
      setAssetStage(stages.find((stage) => stage.id === "asset-spec") ?? null);
    } catch {
      setAssetStage(null);
    }
  }, [slug]);
  (0, import_react34.useEffect)(() => {
    loadSpec();
    loadAssetStage();
  }, [loadAssetStage, loadSpec]);
  const specVersion = specDoc?.version ?? null;
  const specReview = specDoc?.review ?? null;
  const specCounts = specDoc?.spec?.counts ?? null;
  const specMissing = Array.isArray(specDoc?.spec?.missing) ? specDoc.spec.missing : [];
  const specApproved = assetStage?.state === "done";
  const generateSpec = (0, import_react34.useCallback)(async () => {
    if (!slug || specBusy) return;
    setSpecBusy("generate");
    setSpecError("");
    try {
      const data = await generateAssetSpec(slug);
      setSpecDoc({
        version: data?.version ?? null,
        review: data?.review && typeof data.review === "object" ? data.review : null,
        spec: data?.spec && typeof data.spec === "object" ? data.spec : null
      });
      setSpecMissingOpen(false);
      pushToast?.(
        `素材单已生成：${data?.version ?? "新版本"}（要 ${data?.spec?.counts?.total ?? 0} 条 / 缺 ${data?.spec?.counts?.missing ?? 0} 条），已进「待开哥确认」。`,
        "ok"
      );
      await Promise.all([loadAssetStage(), load({ silent: true })]);
    } catch (cause) {
      const message = messageOf13(cause);
      setSpecError(`生成素材单失败：${message}`);
      pushToast?.(`生成素材单失败：${message}`, "bad");
    } finally {
      setSpecBusy("");
    }
  }, [load, loadAssetStage, pushToast, slug, specBusy]);
  const openReview = (0, import_react34.useCallback)(() => {
    setReviewOpen(true);
    setReviewBy(DEFAULT_REVIEWER);
    setReviewNote("");
    setReviewError("");
  }, []);
  const closeReview = (0, import_react34.useCallback)(() => {
    if (reviewBusy) return;
    setReviewOpen(false);
    setReviewError("");
  }, [reviewBusy]);
  const submitReview = (0, import_react34.useCallback)(async () => {
    if (!slug || reviewBusy) return;
    const by = reviewBy.trim();
    if (by === "") {
      setReviewError("写清是谁看的样帧（默认「开哥」）。");
      return;
    }
    setReviewBusy(true);
    setReviewError("");
    try {
      const data = await recordSampleReview(slug, { by, note: reviewNote });
      const review = data?.review && typeof data.review === "object" ? data.review : null;
      setSpecDoc((current) => current ? { ...current, review } : current);
      setReviewOpen(false);
      pushToast?.(`已记录：样帧看过（${review?.by ?? by}）。现在可以「通过素材单」了。`, "ok");
      await loadAssetStage();
    } catch (cause) {
      setReviewError(messageOf13(cause));
    } finally {
      setReviewBusy(false);
    }
  }, [loadAssetStage, pushToast, reviewBusy, reviewBy, reviewNote, slug]);
  const approveSpec = (0, import_react34.useCallback)(async () => {
    if (!slug || specBusy) return;
    if (!specReview) {
      pushToast?.("样帧还没人看过：先点「记录样帧已看」，approve 会被 core 拦住。", "warn");
      return;
    }
    setSpecBusy("approve");
    setSpecError("");
    try {
      await approveStage(slug, "asset-spec");
      pushToast?.(`通过素材单 ${specVersion ?? ""}：阶段进入「已定」。`, "ok");
      await Promise.all([loadAssetStage(), loadSpec({ silent: true }), load({ silent: true })]);
    } catch (cause) {
      const message = messageOf13(cause);
      setSpecError(`通过素材单失败：${message}`);
      pushToast?.(`通过素材单失败：${message}`, "bad");
    } finally {
      setSpecBusy("");
    }
  }, [load, loadAssetStage, loadSpec, pushToast, slug, specBusy, specReview, specVersion]);
  const [poseInfo, setPoseInfo] = (0, import_react34.useState)(null);
  const [poseTableOpen, setPoseTableOpen] = (0, import_react34.useState)(false);
  const [poseFormOpen, setPoseFormOpen] = (0, import_react34.useState)(false);
  const [poseBusy, setPoseBusy] = (0, import_react34.useState)(false);
  const [poseError, setPoseError] = (0, import_react34.useState)("");
  const [poseReport, setPoseReport] = (0, import_react34.useState)(null);
  const [poseRepo, setPoseRepo] = (0, import_react34.useState)(DEFAULT_ASSETS_REPO);
  const [poseRef, setPoseRef] = (0, import_react34.useState)(DEFAULT_ASSETS_REF);
  const [poseDir, setPoseDir] = (0, import_react34.useState)(DEFAULT_ASSETS_DIR);
  const [poseIds, setPoseIds] = (0, import_react34.useState)("");
  const [poseSlotAliases, setPoseSlotAliases] = (0, import_react34.useState)("");
  const poseLockRef = (0, import_react34.useRef)(false);
  const loadPoseInfo = (0, import_react34.useCallback)(async () => {
    if (!slug) return;
    try {
      const data = await getImportedAssets(slug);
      setPoseInfo({
        assetsDir: data?.assetsDir ?? "",
        exists: data?.exists === true,
        ids: Array.isArray(data?.ids) ? data.ids : [],
        actions: data?.actions && typeof data.actions === "object" ? data.actions : {}
      });
    } catch {
      setPoseInfo(null);
    }
  }, [slug]);
  (0, import_react34.useEffect)(() => {
    loadPoseInfo();
  }, [loadPoseInfo]);
  const poseClipIds = (0, import_react34.useMemo)(
    () => (poseInfo?.ids ?? []).filter(
      (id) => !(poseInfo?.actions?.[id] && poseInfo.actions[id].slotOf)
    ),
    [poseInfo]
  );
  const poseSlotCount = (poseInfo?.ids?.length ?? 0) - poseClipIds.length;
  const poseStateLabel = !poseInfo ? "读取中…" : poseInfo.exists ? `已导入 ${poseClipIds.length} 个 clip${poseSlotCount > 0 ? ` · ${poseSlotCount} 个 slot` : ""}` : "还没导入过";
  const submitPoseImport = (0, import_react34.useCallback)(async () => {
    if (!slug || poseLockRef.current) return;
    let ids = [];
    let slotAliases = {};
    try {
      ids = parseIdList(poseIds);
      slotAliases = parseSlotAliases(poseSlotAliases);
    } catch (cause) {
      setPoseError(messageOf13(cause));
      return;
    }
    poseLockRef.current = true;
    setPoseBusy(true);
    setPoseError("");
    try {
      const data = await importAssetsFrom(slug, {
        repo: poseRepo,
        ref: poseRef,
        dir: poseDir,
        ids,
        slotAliases
      });
      const report = data?.report && typeof data.report === "object" ? data.report : null;
      setPoseReport(report);
      setPoseTableOpen(true);
      const clips = Array.isArray(report?.clips) ? report.clips.length : 0;
      pushToast?.(
        `素材导入完成：${clips} 个 clip${report?.bytes ? `（${formatMb(report.bytes)}）` : ""}，已写 assets/pose/。`,
        "ok"
      );
      await Promise.all([loadPoseInfo(), load({ silent: true })]);
    } catch (cause) {
      const message = messageOf13(cause);
      setPoseError(`素材导入失败：${message}`);
      pushToast?.(`素材导入失败：${message}`, "bad");
    } finally {
      poseLockRef.current = false;
      setPoseBusy(false);
    }
  }, [load, loadPoseInfo, poseDir, poseIds, poseRef, poseRepo, poseSlotAliases, pushToast, slug]);
  const [poseHubCatalog, setPoseHubCatalog] = (0, import_react34.useState)(null);
  const [poseHubLoading, setPoseHubLoading] = (0, import_react34.useState)(false);
  const [poseHubError, setPoseHubError] = (0, import_react34.useState)("");
  const [poseHubSearch, setPoseHubSearch] = (0, import_react34.useState)("");
  const [poseHubPack, setPoseHubPack] = (0, import_react34.useState)("");
  const [poseHubOpenId, setPoseHubOpenId] = (0, import_react34.useState)("");
  const [poseHubRef, setPoseHubRef] = (0, import_react34.useState)("");
  const [poseHubStart, setPoseHubStart] = (0, import_react34.useState)("0");
  const [poseHubCount, setPoseHubCount] = (0, import_react34.useState)("30");
  const [poseHubStep, setPoseHubStep] = (0, import_react34.useState)("2");
  const [poseHubImporting, setPoseHubImporting] = (0, import_react34.useState)(false);
  const [poseHubImportError, setPoseHubImportError] = (0, import_react34.useState)("");
  const [poseHubResult, setPoseHubResult] = (0, import_react34.useState)(null);
  const poseHubLoadLockRef = (0, import_react34.useRef)(false);
  const poseHubImportLockRef = (0, import_react34.useRef)(false);
  const loadPoseHub = (0, import_react34.useCallback)(
    async ({ search = "", pack = "" } = {}) => {
      if (!slug || poseHubLoadLockRef.current) return;
      poseHubLoadLockRef.current = true;
      setPoseHubLoading(true);
      setPoseHubError("");
      try {
        const data = await getPoseHubCatalog(slug, {
          search: String(search).trim(),
          pack: String(pack).trim(),
          limit: 60
        });
        setPoseHubCatalog(data && typeof data === "object" ? data : null);
      } catch (cause) {
        setPoseHubCatalog(null);
        setPoseHubError(messageOf13(cause));
      } finally {
        poseHubLoadLockRef.current = false;
        setPoseHubLoading(false);
      }
    },
    [slug]
  );
  (0, import_react34.useEffect)(() => {
    loadPoseHub();
  }, [loadPoseHub]);
  const searchPoseHub = (0, import_react34.useCallback)(() => {
    if (poseHubImporting) return;
    setPoseHubOpenId("");
    setPoseHubImportError("");
    setPoseHubResult(null);
    loadPoseHub({ search: poseHubSearch, pack: poseHubPack });
  }, [loadPoseHub, poseHubImporting, poseHubPack, poseHubSearch]);
  const togglePoseHubRow = (0, import_react34.useCallback)(
    (action) => {
      if (poseHubImporting || !action?.id) return;
      setPoseHubImportError("");
      setPoseHubResult(null);
      if (poseHubOpenId === action.id) {
        setPoseHubOpenId("");
        return;
      }
      const rev = action.mediaRevision || action.revision || "";
      setPoseHubOpenId(action.id);
      setPoseHubRef(rev ? `${action.id}@${rev}` : action.id);
      setPoseHubStart("0");
      setPoseHubCount("30");
      setPoseHubStep("2");
    },
    [poseHubImporting, poseHubOpenId]
  );
  const submitPoseHubImport = (0, import_react34.useCallback)(async () => {
    if (!slug || poseHubImportLockRef.current) return;
    const ref = poseHubRef.trim();
    if (ref === "") {
      setPoseHubImportError("先填 ref（id@rev，从动作库点「导入」会自动填好）。");
      return;
    }
    poseHubImportLockRef.current = true;
    setPoseHubImporting(true);
    setPoseHubImportError("");
    setPoseHubResult(null);
    try {
      const data = await importFromPoseHub(slug, {
        ref,
        pack: poseHubPack.trim(),
        start: poseHubStart,
        count: poseHubCount,
        step: poseHubStep
      });
      const entry = data?.entry && typeof data.entry === "object" ? data.entry : {};
      setPoseHubResult({
        actionId: poseHubOpenId || data?.id || ref,
        id: data?.id ?? ref,
        rev: data?.rev ?? "",
        pack: data?.pack ?? "",
        catalogSha: data?.catalogSha ?? "",
        catalogShaPinned: data?.catalogShaPinned === true,
        frames: entry.frames ?? null,
        fps: entry.fps ?? null,
        step: entry.step ?? null,
        box: Array.isArray(entry.box) ? entry.box : null,
        hands: Number.isFinite(Number(data?.hands)) && data?.hands !== null ? Number(data.hands) : Array.isArray(entry.hands) ? entry.hands.length : null,
        assetsDir: data?.assetsDir ?? ""
      });
      pushToast?.(
        `已从 PoseHub 导入 ${data?.id ?? ref}${data?.rev ? `@${data.rev}` : ""}：${entry.frames ?? "—"} 帧，写到 ${data?.assetsDir ?? "—"}。`,
        "ok"
      );
      await Promise.all([loadPoseInfo(), load({ silent: true })]);
    } catch (cause) {
      const message = messageOf13(cause);
      setPoseHubImportError(`PoseHub 导入失败：${message}`);
      pushToast?.(`PoseHub 导入失败：${message}`, "bad");
    } finally {
      poseHubImportLockRef.current = false;
      setPoseHubImporting(false);
    }
  }, [
    load,
    loadPoseInfo,
    poseHubCount,
    poseHubOpenId,
    poseHubPack,
    poseHubRef,
    poseHubStart,
    poseHubStep,
    pushToast,
    slug
  ]);
  const poseHubActions = Array.isArray(poseHubCatalog?.actions) ? poseHubCatalog.actions : [];
  const poseHubSha = poseHubCatalog?.catalogSha ? String(poseHubCatalog.catalogSha) : "";
  const poseHubTotal = Number.isFinite(Number(poseHubCatalog?.total)) ? Number(poseHubCatalog.total) : poseHubActions.length;
  const [run, setRun] = (0, import_react34.useState)(null);
  const [importOpen, setImportOpen] = (0, import_react34.useState)(false);
  const [runFrom, setRunFrom] = (0, import_react34.useState)("");
  const [runLang, setRunLang] = (0, import_react34.useState)("zh");
  const [importing, setImporting] = (0, import_react34.useState)(false);
  const [importError, setImportError] = (0, import_react34.useState)("");
  const loadRun = (0, import_react34.useCallback)(async () => {
    if (!slug) return null;
    try {
      const data = await getImportedRun(slug);
      const next = data?.run && typeof data.run === "object" ? data.run : { exists: false };
      setRun(next);
      return next;
    } catch {
      setRun(null);
      return null;
    }
  }, [slug]);
  (0, import_react34.useEffect)(() => {
    loadRun();
  }, [loadRun]);
  const openImport = (0, import_react34.useCallback)(() => {
    setImportOpen(true);
    setRunFrom("");
    setRunLang("zh");
    setImportError("");
  }, []);
  const closeImport = (0, import_react34.useCallback)(() => {
    if (importing) return;
    setImportOpen(false);
    setImportError("");
  }, [importing]);
  const submitImport = (0, import_react34.useCallback)(async () => {
    if (!slug || importing) return;
    const from = runFrom.trim();
    if (from === "") {
      setImportError("先填 run 目录（渲染机上那一份 run 的绝对路径）。");
      return;
    }
    setImporting(true);
    setImportError("");
    try {
      const data = await importRunFrom(slug, { from, lang: runLang });
      const next = data?.run && typeof data.run === "object" ? data.run : null;
      if (next) setRun(next);
      setImportOpen(false);
      const copied = Array.isArray(data?.imported?.copied) ? data.imported.copied.length : 0;
      pushToast?.(
        `已导入${runLang === "en" ? "英文" : "中文"}真画面：复制 ${copied} 个文件到 assets/run-${runLang}/。`,
        "ok"
      );
      await load({ silent: true });
      await loadRun();
    } catch (cause) {
      setImportError(messageOf13(cause));
    } finally {
      setImporting(false);
    }
  }, [importing, load, loadRun, pushToast, runFrom, runLang, slug]);
  const runMeta = run?.exists === true ? run.sourceMeta ?? null : null;
  const runChip = runMeta ? `已导入真画面：${[
    runMeta.width && runMeta.height ? `${runMeta.width}×${runMeta.height}` : "",
    runMeta.fps ? `${runMeta.fps}fps` : "",
    Number.isFinite(Number(runMeta.durationSeconds)) && Number(runMeta.durationSeconds) > 0 ? `${Number(runMeta.durationSeconds).toFixed(1)}s` : "",
    Number(runMeta.frames) > 0 ? `${Number(runMeta.frames)} 帧` : ""
  ].filter(Boolean).join(" · ")}` : "";
  const items = Array.isArray(assets?.items) ? assets.items : [];
  const counts = assets?.counts ?? { video: 0, image: 0, audio: 0 };
  const missing = Array.isArray(assets?.missing) ? assets.missing : [];
  const checks = Array.isArray(assets?.checks) ? assets.checks : [];
  const found = (0, import_react34.useMemo)(() => checks.filter((check) => check.found).length, [checks]);
  const empty = !loading && !error && items.length === 0;
  return /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-page vwb-assets-page" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react34.default.createElement("div", null, /* @__PURE__ */ import_react34.default.createElement("h2", { className: "vwb-page-title" }, "素材"), /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-page-sub" }, loading ? `正在扫描 ${slug} 的素材目录…` : items.length > 0 ? `素材目录里的媒体文件（stages/asset-spec/<版本>/media、media/、assets/），按分镜对账` : "素材还没到：素材单派出去之后，交付的 mp4 / png / wav 会出现在这里。"), run?.exists === true ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-page-sub vwb-run-line" }, /* @__PURE__ */ import_react34.default.createElement(
    "span",
    {
      className: "vwb-chip vwb-chip--brand",
      title: `源 run：${run.source || "—"}（${run.lang || "zh"}，导入于 ${run.importedAt || "—"}）`
    },
    runChip
  ), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-run-hint" }, "渲染时可换用这份画面：", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, "vwb render ", slug, " --picture run"), "（工作台界面暂未提供切换开关）。")) : null), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-btn--primary",
      onClick: generateSpec,
      disabled: specLoading || Boolean(specBusy),
      "aria-label": "生成素材单（POST asset-spec，进「待开哥确认」）",
      title: "按分镜 + 素材对账生成素材单，写进 stages/asset-spec/<版本>/，状态变「待开哥确认」"
    },
    specBusy === "generate" ? /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }) : /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "spark", size: 13 }),
    specBusy === "generate" ? "生成中…" : "生成素材单"
  ), /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: openReview,
      disabled: !specVersion || Boolean(specBusy) || specReview !== null,
      "aria-label": "记录样帧已看（POST review-samples）",
      title: !specVersion ? "还没有素材单版本：先生成素材单，样帧才有东西可看" : specReview ? `已经记录过：${specReview.by} / ${shortStamp(specReview.at)}` : "记录「谁看过样帧」——approve 之前必须有这条记录"
    },
    /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "check", size: 13 }),
    specReview ? "样帧已记录" : "记录样帧已看"
  ), /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: approveSpec,
      disabled: specLoading || Boolean(specBusy) || !specReview || !specVersion || specApproved,
      "aria-label": "通过素材单（approve asset-spec）",
      title: specApproved ? "素材单已经通过了（阶段已定）" : !specVersion ? "还没有素材单：先点「生成素材单」" : !specReview ? "样帧还没人看过：先点「记录样帧已看」，否则 approve 会被 core 拦住" : "approve 素材单：阶段进「已定」，后面的 05 / 08 / 09 才能继续"
    },
    specBusy === "approve" ? /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }) : /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "shield", size: 13 }),
    specApproved ? "素材单已通过" : "通过素材单"
  ), /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: openImport,
      disabled: loading,
      "aria-label": "从渲染机 run 导入真画面素材",
      title: "把渲染机 run 里的 video-only.mp4 与参考成片复制进项目 assets/run-<lang>/，不动原 run"
    },
    /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "folder", size: 13 }),
    "导入 run 素材…"
  ), /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: loading,
      "aria-label": "重新扫描素材"
    },
    /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: loading ? "vwb-spin" : "" }),
    "重新扫描"
  ))), /* @__PURE__ */ import_react34.default.createElement("section", { className: "vwb-spec-bar", "aria-label": "素材单状态" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-spec-bar-main" }, specLoading ? /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-spec-loading" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 12, className: "vwb-spin" }), "正在读素材单…") : /* @__PURE__ */ import_react34.default.createElement(import_react34.default.Fragment, null, /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-spec-version" }, specVersion ? `素材单 ${specVersion}` : "还没有素材单"), specReview ? /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-spec-review", "data-state": "seen" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "check", size: 12 }), "样帧看过：", specReview.by || "—", " / ", shortStamp(specReview.at), String(specReview.note ?? "").trim() !== "" ? ` / ${specReview.note}` : "") : specVersion ? /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-spec-review", "data-state": "missing" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "alert", size: 12 }), "样帧还没人看过，approve 会被拦（先点「记录样帧已看」）") : /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-spec-review", "data-state": "empty" }, "点「生成素材单」把分镜里的素材需求派出去，再记录样帧、通过。"), assetStage ? /* @__PURE__ */ import_react34.default.createElement(
    "span",
    {
      className: `vwb-badge ${assetStage.state === "done" ? "vwb-badge--ok" : "vwb-badge--warn"}`,
      title: assetStage.note || ""
    },
    assetStage.stateLabel ?? assetStage.state
  ) : null)), specCounts ? /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-spec-counts", "aria-label": "素材单计数" }, /* @__PURE__ */ import_react34.default.createElement("span", null, "要 ", specCounts.total ?? 0, " 条"), /* @__PURE__ */ import_react34.default.createElement("span", null, "已就绪 ", specCounts.ready ?? 0, " 条"), /* @__PURE__ */ import_react34.default.createElement("span", { "data-over": (specCounts.missing ?? 0) > 0 ? "true" : "false" }, (specCounts.missing ?? 0) > 0 ? `缺 ${specCounts.missing} 条` : "✓ 齐了"), specMissing.length > 0 ? /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => setSpecMissingOpen((value) => !value),
      "aria-expanded": specMissingOpen,
      "aria-label": specMissingOpen ? "收起素材单缺失清单" : "展开素材单缺失清单"
    },
    specMissingOpen ? "收起清单" : `缺的 ${specMissing.length} 条`
  ) : null) : null, specMissingOpen && specMissing.length > 0 ? /* @__PURE__ */ import_react34.default.createElement("ul", { className: "vwb-spec-missing", "aria-label": "素材单缺失清单" }, specMissing.map((wanted) => /* @__PURE__ */ import_react34.default.createElement("li", { key: wanted }, /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, wanted), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-spec-missing-tag" }, "待 Pose-Hub 出片")))) : null, specError ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-queue-error", role: "alert" }, specError) : null), /* @__PURE__ */ import_react34.default.createElement("section", { className: "vwb-pose", "aria-label": "从渲染机导入素材" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-pose-head" }, /* @__PURE__ */ import_react34.default.createElement("h3", { className: "vwb-pose-title" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "folder", size: 13 }), "从渲染机导入素材（RGB-alpha 交付）"), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-pose-state", "data-exists": poseInfo?.exists ? "true" : "false" }, poseStateLabel), /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => setPoseFormOpen((value) => !value),
      "aria-expanded": poseFormOpen,
      "aria-label": poseFormOpen ? "收起素材导入表单" : "展开素材导入表单"
    },
    poseFormOpen ? "收起表单" : "从渲染机导入…"
  )), /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-pose-hint" }, "这是看板 ", /* @__PURE__ */ import_react34.default.createElement("strong", null, "04 / 05"), " 的正式入口：从渲染机的 git 交付里取出 RGB-alpha mp4，转成 ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, "assets/pose/<id>/NNN.webp"), " +", " ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, "pose.json"), "（fps 15、step 2、640px WebP q88）； 清单里的 sha256 校验不过会直接报错停下，不会写出半套素材。"), poseInfo?.exists ? /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-pose-target" }, /* @__PURE__ */ import_react34.default.createElement("span", null, "目标目录 ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, poseInfo.assetsDir || "—")), poseReport ? null : /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => setPoseTableOpen((value) => !value),
      "aria-expanded": poseTableOpen,
      "aria-label": poseTableOpen ? "收起已导入素材表格" : "展开已导入素材表格"
    },
    poseTableOpen ? "收起表格" : `展开 ${poseInfo.ids.length} 个 clip`
  )) : null, poseFormOpen || !poseInfo?.exists ? /* @__PURE__ */ import_react34.default.createElement(import_react34.default.Fragment, null, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-pose-form" }, /* @__PURE__ */ import_react34.default.createElement(Field, { id: "vwb-pose-repo", label: "仓库路径", required: true, hint: "渲染机上的 3D-Pose-Hub 仓库；只读 git show。" }, /* @__PURE__ */ import_react34.default.createElement(
    "input",
    {
      id: "vwb-pose-repo",
      className: "vwb-input vwb-input--mono",
      type: "text",
      value: poseRepo,
      onChange: (event) => setPoseRepo(event.target.value),
      placeholder: DEFAULT_ASSETS_REPO,
      autoComplete: "off",
      spellCheck: false,
      disabled: poseBusy
    }
  )), /* @__PURE__ */ import_react34.default.createElement(Field, { id: "vwb-pose-ref", label: "ref", required: true, hint: "分支 / tag / commit。" }, /* @__PURE__ */ import_react34.default.createElement(
    "input",
    {
      id: "vwb-pose-ref",
      className: "vwb-input vwb-input--mono",
      type: "text",
      value: poseRef,
      onChange: (event) => setPoseRef(event.target.value),
      placeholder: DEFAULT_ASSETS_REF,
      autoComplete: "off",
      spellCheck: false,
      disabled: poseBusy
    }
  )), /* @__PURE__ */ import_react34.default.createElement(Field, { id: "vwb-pose-dir", label: "交付目录", required: true, hint: "仓库里的交付目录（含 index.json）。" }, /* @__PURE__ */ import_react34.default.createElement(
    "input",
    {
      id: "vwb-pose-dir",
      className: "vwb-input vwb-input--mono",
      type: "text",
      value: poseDir,
      onChange: (event) => setPoseDir(event.target.value),
      placeholder: DEFAULT_ASSETS_DIR,
      autoComplete: "off",
      spellCheck: false,
      disabled: poseBusy
    }
  )), /* @__PURE__ */ import_react34.default.createElement(Field, { id: "vwb-pose-ids", label: "只导入这些 id（可选）", hint: "逗号分隔；留空=清单里全部。" }, /* @__PURE__ */ import_react34.default.createElement(
    "input",
    {
      id: "vwb-pose-ids",
      className: "vwb-input vwb-input--mono",
      type: "text",
      value: poseIds,
      onChange: (event) => setPoseIds(event.target.value),
      placeholder: "intro-handstand-A,intro-thomas-A",
      autoComplete: "off",
      spellCheck: false,
      disabled: poseBusy
    }
  )), /* @__PURE__ */ import_react34.default.createElement(
    Field,
    {
      id: "vwb-pose-slots",
      label: "slot 别名（可选）",
      hint: "格式 slot=id：把一个交付 clip 挂到分镜里的 slot 名上。"
    },
    /* @__PURE__ */ import_react34.default.createElement(
      "input",
      {
        id: "vwb-pose-slots",
        className: "vwb-input vwb-input--mono",
        type: "text",
        value: poseSlotAliases,
        onChange: (event) => setPoseSlotAliases(event.target.value),
        placeholder: SLOT_ALIAS_PLACEHOLDER,
        autoComplete: "off",
        spellCheck: false,
        disabled: poseBusy
      }
    )
  )), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-pose-actions" }, /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: submitPoseImport,
      disabled: poseBusy,
      "aria-label": "开始从渲染机导入素材（POST import-assets）",
      title: "一次导入 30–60 秒：转 WebP 序列、算 alpha 外框、校验 sha256"
    },
    poseBusy ? /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }) : /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "folder", size: 13 }),
    poseBusy ? "导入中…" : "开始导入"
  ), poseBusy ? /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-pose-progress", role: "status" }, "正在导入：真机 30–60 s（转 WebP + 算 box + 校验 sha256），别刷新页面") : null)) : null, poseError ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-queue-error", role: "alert" }, poseError) : null, poseReport ? /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-pose-report" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-pose-report-head" }, /* @__PURE__ */ import_react34.default.createElement("span", null, "导入报告 · ", Array.isArray(poseReport.clips) ? poseReport.clips.length : 0, " 个 clip ·", " ", formatMb(poseReport.bytes)), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, poseReport.createdAt || "—")), /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-pose-source" }, "来源 ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, poseReport.source || "—")), /* @__PURE__ */ import_react34.default.createElement(PoseClipTable, { rows: poseReport.clips, showKp: true })) : null, poseInfo?.exists && poseTableOpen && !poseReport ? /* @__PURE__ */ import_react34.default.createElement(
    PoseClipTable,
    {
      rows: poseInfo.ids.map((id) => ({
        id,
        ...poseInfo.actions?.[id] && typeof poseInfo.actions[id] === "object" ? poseInfo.actions[id] : {}
      }))
    }
  ) : null), /* @__PURE__ */ import_react34.default.createElement("section", { className: "vwb-posehub", "aria-label": "PoseHub 动作库" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-head" }, /* @__PURE__ */ import_react34.default.createElement("h3", { className: "vwb-posehub-title" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "inbox", size: 13 }), "PoseHub 动作库"), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-readonly" }, "只读"), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-head-hint" }, "以后每集选动作的主入口")), /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-posehub-hint" }, "搜 id / 中文名 / 肌群 / 器械，找到动作后点「导入」，按", " ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, "start / count / step"), " ", "取一段帧写进这一期。只读浏览 PoseHub 仓库：不改那边的文件、不切指针、不上传。"), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-toolbar" }, /* @__PURE__ */ import_react34.default.createElement(
    "input",
    {
      id: "vwb-posehub-search",
      className: "vwb-input",
      type: "search",
      value: poseHubSearch,
      onChange: (event) => setPoseHubSearch(event.target.value),
      onKeyDown: (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          searchPoseHub();
        }
      },
      placeholder: "搜索 id / 中文名 / 肌群 / 器械",
      "aria-label": "搜索 PoseHub 动作（id / 中文名 / 肌群 / 器械）",
      autoComplete: "off",
      spellCheck: false,
      disabled: poseHubLoading
    }
  ), /* @__PURE__ */ import_react34.default.createElement(
    "input",
    {
      id: "vwb-posehub-pack",
      className: "vwb-input vwb-input--mono",
      type: "text",
      value: poseHubPack,
      onChange: (event) => setPoseHubPack(event.target.value),
      onKeyDown: (event) => {
        if (event.key === "Enter") {
          event.preventDefault();
          searchPoseHub();
        }
      },
      placeholder: "stable",
      title: "留空=stable 通道；历史 pack 填 r2-v39 这种",
      "aria-label": "PoseHub pack（留空用 stable）",
      autoComplete: "off",
      spellCheck: false,
      disabled: poseHubLoading
    }
  ), /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: searchPoseHub,
      disabled: poseHubLoading,
      "aria-label": "搜索 PoseHub 动作"
    },
    poseHubLoading ? /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }) : null,
    "搜索"
  ), /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: searchPoseHub,
      disabled: poseHubLoading,
      "aria-label": "刷新 PoseHub 动作库",
      title: "按当前搜索词 / pack 重新读一次动作库"
    },
    /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13 }),
    "刷新动作库"
  )), poseHubCatalog ? /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-meta", role: "status", "aria-label": "动作库版本信息" }, /* @__PURE__ */ import_react34.default.createElement("span", null, "pack ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, poseHubCatalog.pack || "—")), /* @__PURE__ */ import_react34.default.createElement("span", { "aria-hidden": "true" }, "·"), /* @__PURE__ */ import_react34.default.createElement("span", { title: poseHubSha || void 0 }, "catalog ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, poseHubSha ? `${poseHubSha.slice(0, 8)}…` : "—")), /* @__PURE__ */ import_react34.default.createElement("span", { "aria-hidden": "true" }, "·"), /* @__PURE__ */ import_react34.default.createElement("span", null, poseHubTotal, " 个动作"), /* @__PURE__ */ import_react34.default.createElement("span", { "aria-hidden": "true" }, "·"), poseHubCatalog.catalogShaPinned ? /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-pinned" }, "已 pin") : /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-unpinned" }, "历史 pack，catalog sha 本地自算"), poseHubActions.length < poseHubTotal ? /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-meta-sub" }, "当前显示 ", poseHubActions.length, " 条") : null) : null, poseHubLoading && !poseHubCatalog ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-posehub-loading", role: "status" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }), "正在读动作库（PoseHub 只读）…") : null, poseHubError ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-queue-error", role: "alert" }, poseHubError) : null, poseHubCatalog && poseHubActions.length > 0 ? /* @__PURE__ */ import_react34.default.createElement(
    "div",
    {
      className: "vwb-posehub-table-wrap",
      role: "region",
      "aria-label": "PoseHub 动作列表",
      tabIndex: 0
    },
    /* @__PURE__ */ import_react34.default.createElement("table", { className: "vwb-posehub-table" }, /* @__PURE__ */ import_react34.default.createElement("thead", null, /* @__PURE__ */ import_react34.default.createElement("tr", null, /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "id"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "中文名"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "肌群"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "器械"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "frames · fps"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "现版本 revision"), /* @__PURE__ */ import_react34.default.createElement("th", { scope: "col" }, "操作"))), /* @__PURE__ */ import_react34.default.createElement("tbody", null, poseHubActions.map((action) => {
      const open = poseHubOpenId === action.id;
      const revision = action.revision || action.mediaRevision || "—";
      const muscle = Array.isArray(action.muscleGroupsZh) && action.muscleGroupsZh.length > 0 ? action.muscleGroupsZh.join("、") : "—";
      const equipment = Array.isArray(action.equipmentZh) && action.equipmentZh.length > 0 ? action.equipmentZh.join("、") : "—";
      return /* @__PURE__ */ import_react34.default.createElement(import_react34.default.Fragment, { key: action.id }, /* @__PURE__ */ import_react34.default.createElement("tr", { "data-open": open ? "true" : "false" }, /* @__PURE__ */ import_react34.default.createElement("th", { scope: "row", className: "vwb-mono" }, action.id), /* @__PURE__ */ import_react34.default.createElement("td", { title: action.nameEn || void 0 }, action.nameZh || action.nameEn || "—"), /* @__PURE__ */ import_react34.default.createElement("td", null, muscle), /* @__PURE__ */ import_react34.default.createElement("td", null, equipment), /* @__PURE__ */ import_react34.default.createElement("td", { className: "vwb-mono" }, action.frames ?? "—", " 帧 · ", action.fps ?? "—", " fps"), /* @__PURE__ */ import_react34.default.createElement(
        "td",
        {
          className: "vwb-mono",
          title: action.mediaRevision ? `mediaRevision ${action.mediaRevision}` : void 0
        },
        revision
      ), /* @__PURE__ */ import_react34.default.createElement("td", null, /* @__PURE__ */ import_react34.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: () => togglePoseHubRow(action),
          disabled: poseHubImporting,
          "aria-expanded": open,
          "aria-label": open ? `收起 ${action.id} 的导入参数` : `导入动作 ${action.id}`
        },
        open ? "收起" : "导入"
      ))), open ? /* @__PURE__ */ import_react34.default.createElement("tr", { className: "vwb-posehub-params-row" }, /* @__PURE__ */ import_react34.default.createElement("td", { colSpan: 7 }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-params" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-param-grid" }, /* @__PURE__ */ import_react34.default.createElement(
        "label",
        {
          className: "vwb-posehub-param",
          htmlFor: `vwb-posehub-start-${action.id}`
        },
        /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-param-label" }, "start（起始帧）"),
        /* @__PURE__ */ import_react34.default.createElement(
          "input",
          {
            id: `vwb-posehub-start-${action.id}`,
            className: "vwb-input vwb-input--mono",
            type: "number",
            min: "0",
            step: "1",
            value: poseHubStart,
            onChange: (event) => setPoseHubStart(event.target.value),
            disabled: poseHubImporting
          }
        )
      ), /* @__PURE__ */ import_react34.default.createElement(
        "label",
        {
          className: "vwb-posehub-param",
          htmlFor: `vwb-posehub-count-${action.id}`
        },
        /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-param-label" }, "count（取几帧）"),
        /* @__PURE__ */ import_react34.default.createElement(
          "input",
          {
            id: `vwb-posehub-count-${action.id}`,
            className: "vwb-input vwb-input--mono",
            type: "number",
            min: "1",
            step: "1",
            value: poseHubCount,
            onChange: (event) => setPoseHubCount(event.target.value),
            disabled: poseHubImporting
          }
        )
      ), /* @__PURE__ */ import_react34.default.createElement(
        "label",
        {
          className: "vwb-posehub-param",
          htmlFor: `vwb-posehub-step-${action.id}`
        },
        /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-param-label" }, "step（隔几帧取）"),
        /* @__PURE__ */ import_react34.default.createElement(
          "input",
          {
            id: `vwb-posehub-step-${action.id}`,
            className: "vwb-input vwb-input--mono",
            type: "number",
            min: "1",
            step: "1",
            value: poseHubStep,
            onChange: (event) => setPoseHubStep(event.target.value),
            disabled: poseHubImporting
          }
        )
      ), /* @__PURE__ */ import_react34.default.createElement(
        "label",
        {
          className: "vwb-posehub-param vwb-posehub-param--wide",
          htmlFor: `vwb-posehub-ref-${action.id}`
        },
        /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-param-label" }, "ref（id@rev，可改）"),
        /* @__PURE__ */ import_react34.default.createElement(
          "input",
          {
            id: `vwb-posehub-ref-${action.id}`,
            className: "vwb-input vwb-input--mono",
            type: "text",
            value: poseHubRef,
            onChange: (event) => setPoseHubRef(event.target.value),
            placeholder: `${action.id}@${action.mediaRevision || action.revision || "rev"}`,
            autoComplete: "off",
            spellCheck: false,
            disabled: poseHubImporting
          }
        )
      )), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-param-actions" }, /* @__PURE__ */ import_react34.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--primary vwb-btn--sm",
          onClick: submitPoseHubImport,
          disabled: poseHubImporting,
          "aria-label": `确认从 PoseHub 导入 ${action.id}`,
          title: "只读 PoseHub 源：下载 rgb-alpha → 取帧段 → 写 assets/"
        },
        poseHubImporting ? /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }) : /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "folder", size: 13 }),
        poseHubImporting ? "导入中…" : "确认导入"
      ), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-param-hint" }, "默认 0 / 30 / 2：从第 0 帧起，每 2 帧取 1 帧、共 30 帧；只读源，不动 PoseHub 仓库。")), poseHubImportError ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-queue-error", role: "alert" }, poseHubImportError) : null, poseHubResult && poseHubResult.actionId === action.id ? /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-result", role: "status" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-result-head" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "check", size: 13 }), /* @__PURE__ */ import_react34.default.createElement("span", null, "已导入", " ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, poseHubResult.id, "@", poseHubResult.rev || "—")), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-posehub-result-pack" }, "pack ", poseHubResult.pack || "—", " ·", " ", poseHubResult.catalogShaPinned ? "已 pin" : "历史 pack，catalog sha 本地自算")), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-result-line" }, "frames ", /* @__PURE__ */ import_react34.default.createElement("strong", null, poseHubResult.frames ?? "—"), " · fps", " ", /* @__PURE__ */ import_react34.default.createElement("strong", null, poseHubResult.fps ?? "—"), " · step", " ", /* @__PURE__ */ import_react34.default.createElement("strong", null, poseHubResult.step ?? "—"), " · hands", " ", /* @__PURE__ */ import_react34.default.createElement("strong", null, poseHubResult.hands ?? "—", " 帧"), " · box", " ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, formatBox(poseHubResult.box))), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-posehub-result-line" }, "目标目录", " ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, poseHubResult.assetsDir || "—"))) : null))) : null);
    })))
  ) : poseHubCatalog ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-posehub-empty" }, "没搜到动作：换个关键词，或把 pack 清空用 stable 通道再试。") : null), error ? /* @__PURE__ */ import_react34.default.createElement(
    ErrorPanel,
    {
      title: "素材没加载出来",
      message: error,
      onRetry: () => load(),
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react34.default.createElement(InlineSkeleton, { lines: 6 }) : empty ? /* @__PURE__ */ import_react34.default.createElement(
    EmptyState,
    {
      icon: "inbox",
      title: "素材还没到，去素材单里派单",
      text: "分镜表里写好的素材 id 就是派单口径：把素材单发给做素材的人（或 3D 机器人），交付的文件放进项目的 media/ 或 assets/ 之后点「重新扫描」。",
      actions: /* @__PURE__ */ import_react34.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--primary",
          onClick: () => load({ silent: true }),
          "aria-label": "重新扫描素材（素材还没到，扫描一次看有没有新文件）"
        },
        /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 14 }),
        "重新扫描"
      )
    }
  ) : /* @__PURE__ */ import_react34.default.createElement(import_react34.default.Fragment, null, /* @__PURE__ */ import_react34.default.createElement("section", { className: "vwb-metrics", "aria-label": "素材概况" }, /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-metric-label" }, "素材总数"), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react34.default.createElement("strong", null, assets?.total ?? items.length), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-metric-unit" }, "个文件")), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-metric-unit" }, "视频 ", counts.video ?? 0, " · 图片 ", counts.image ?? 0, " · 音频 ", counts.audio ?? 0)), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-metric-label" }, "分镜对账"), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react34.default.createElement("strong", null, found, "/", checks.length), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-metric-unit" }, "个素材 id 已到位")), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-metric-unit" }, "分镜表 ", assets?.storyboardRows ?? 0, " 行")), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-metric vwb-metric--status" }, /* @__PURE__ */ import_react34.default.createElement(
    "span",
    {
      className: "vwb-metric-badge",
      "data-over": missing.length > 0 ? "true" : "false"
    },
    missing.length > 0 ? `缺 ${missing.length} 个素材` : "✓ 素材齐了"
  ), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-metric-analyzing" }, assets?.ok ? "对账通过" : "有素材没到位"))), isMockMode() ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-note-box" }, "演示数据里没有真实媒体文件：卡片会显示「预览不可用」占位。正式环境里这些卡片从 /video-workbench/media 读字节流，视频出首帧、图片直接显示、音频可播。") : null, missing.length > 0 ? /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-banner vwb-banner--bad", role: "status", "aria-label": "缺失素材" }, /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, "!"), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-banner-text" }, "缺 ", missing.length, " 个素材"), /* @__PURE__ */ import_react34.default.createElement("div", { className: "vwb-banner-list" }, missingOpen ? missing.map((wanted) => /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-missing-chip", key: wanted }, /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, wanted))) : null), /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => setMissingOpen((value) => !value),
      "aria-expanded": missingOpen,
      "aria-label": missingOpen ? "收起缺失素材列表" : "展开缺失素材列表"
    },
    missingOpen ? "收起" : "展开"
  )) : null, /* @__PURE__ */ import_react34.default.createElement("ul", { className: "vwb-asset-grid", "aria-label": "素材文件" }, items.map((item, index) => /* @__PURE__ */ import_react34.default.createElement(
    AssetCard,
    {
      key: `${item.rel || item.id}-${index}`,
      item,
      slug,
      openMedia
    }
  ))), checks.length > 0 ? /* @__PURE__ */ import_react34.default.createElement("section", { className: "vwb-panel", "aria-label": "素材对账明细" }, /* @__PURE__ */ import_react34.default.createElement("header", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react34.default.createElement("h3", { className: "vwb-panel-title" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "check", size: 13 }), "素材对账明细"), /* @__PURE__ */ import_react34.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => setChecksOpen((value) => !value),
      "aria-expanded": checksOpen,
      "aria-label": checksOpen ? "收起素材对账明细" : `展开 ${checks.length} 条素材对账明细`
    },
    checksOpen ? "收起" : `展开 ${checks.length} 条`
  )), /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-muted", style: { fontSize: 12 } }, "分镜表里写的素材 id → 盘上有没有对应文件。找不到的会出现在上面的红条里。"), checksOpen ? /* @__PURE__ */ import_react34.default.createElement("ul", { className: "vwb-check-list" }, checks.map((check) => /* @__PURE__ */ import_react34.default.createElement("li", { key: `${check.key}-${check.wanted}`, "data-found": check.found ? "true" : "false" }, /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, check.key), /* @__PURE__ */ import_react34.default.createElement("span", { "aria-hidden": "true" }, "→"), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, check.wanted), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-badge vwb-badge--ok", hidden: !check.found }, "已找到"), /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-badge vwb-badge--bad", hidden: check.found }, "缺")))) : null) : null), reviewOpen ? /* @__PURE__ */ import_react34.default.createElement(
    Modal,
    {
      title: "记录「样帧已看」",
      description: "素材单 approve 之前，core 要求有一条「谁在什么时候看过样帧」的记录；写进当前素材单版本的 sample-review.json。",
      onClose: closeReview,
      busy: reviewBusy,
      footer: /* @__PURE__ */ import_react34.default.createElement(import_react34.default.Fragment, null, /* @__PURE__ */ import_react34.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: closeReview,
          disabled: reviewBusy
        },
        "取消"
      ), /* @__PURE__ */ import_react34.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm vwb-btn--primary",
          onClick: submitReview,
          disabled: reviewBusy || reviewBy.trim() === "",
          "aria-label": "保存样帧查看记录"
        },
        reviewBusy ? /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }) : null,
        reviewBusy ? "记录中…" : "记录"
      ))
    },
    /* @__PURE__ */ import_react34.default.createElement(
      Field,
      {
        id: "vwb-review-by",
        label: "谁看的",
        required: true,
        hint: "写谁真正看了样帧（默认空、必填）。审核记录不能替别人签；approve 时 core 会认这条记录。"
      },
      /* @__PURE__ */ import_react34.default.createElement(
        "input",
        {
          id: "vwb-review-by",
          className: "vwb-input",
          type: "text",
          value: reviewBy,
          onChange: (event) => setReviewBy(event.target.value),
          placeholder: "写你的名字（真实看样帧的人）",
          autoComplete: "off",
          disabled: reviewBusy,
          "data-autofocus": true
        }
      )
    ),
    /* @__PURE__ */ import_react34.default.createElement(
      Field,
      {
        id: "vwb-review-note",
        label: "备注（可选）",
        hint: "例如「内旋那帧手腕角度清楚，外旋补一个顶视角」。"
      },
      /* @__PURE__ */ import_react34.default.createElement(
        "input",
        {
          id: "vwb-review-note",
          className: "vwb-input",
          type: "text",
          value: reviewNote,
          onChange: (event) => setReviewNote(event.target.value),
          placeholder: "样帧看下来的结论/要改的点",
          autoComplete: "off",
          disabled: reviewBusy
        }
      )
    ),
    /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-note-box" }, "记录写进 ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, `stages/asset-spec/${specVersion ?? "…"}/sample-review.json`), "；之后「通过素材单」才会被 core 放行。"),
    reviewError ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-dialog-error", role: "alert" }, reviewError) : null
  ) : null, importOpen ? /* @__PURE__ */ import_react34.default.createElement(
    Modal,
    {
      title: "从渲染机 run 导入",
      description: "把渲染机已经跑完的那次 run 里的真画面与参考成片复制进这一期；源目录只读，不会被动。",
      onClose: closeImport,
      busy: importing,
      footer: /* @__PURE__ */ import_react34.default.createElement(import_react34.default.Fragment, null, /* @__PURE__ */ import_react34.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: closeImport,
          disabled: importing
        },
        "关闭"
      ), /* @__PURE__ */ import_react34.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm vwb-btn--primary",
          onClick: submitImport,
          disabled: importing || runFrom.trim() === "",
          "aria-label": `开始从 run 导入${runLang === "en" ? "英文" : "中文"}画面素材`
        },
        importing ? /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }) : null,
        importing ? "正在复制…" : "开始导入"
      ))
    },
    /* @__PURE__ */ import_react34.default.createElement(
      Field,
      {
        id: "vwb-run-from",
        label: "run 目录",
        required: true,
        hint: "填渲染机上的绝对路径；占位值是 EP.05 那次 run 的示例，按实际目录改。"
      },
      /* @__PURE__ */ import_react34.default.createElement(
        "input",
        {
          id: "vwb-run-from",
          className: "vwb-input vwb-input--mono",
          type: "text",
          value: runFrom,
          onChange: (event) => setRunFrom(event.target.value),
          placeholder: DEFAULT_RUN_DIR,
          autoComplete: "off",
          spellCheck: false,
          disabled: importing,
          "data-autofocus": true
        }
      )
    ),
    /* @__PURE__ */ import_react34.default.createElement(
      Field,
      {
        id: "vwb-run-lang",
        label: "语言",
        hint: "复制 run/<lang>/ 那一套：zh = 中文版，en = 英文版。"
      },
      /* @__PURE__ */ import_react34.default.createElement(
        "select",
        {
          id: "vwb-run-lang",
          className: "vwb-select",
          value: runLang,
          onChange: (event) => setRunLang(event.target.value),
          disabled: importing
        },
        RUN_LANGS.map((option) => /* @__PURE__ */ import_react34.default.createElement("option", { key: option.id, value: option.id }, option.label))
      )
    ),
    /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-note-box" }, "只读源目录；会把 video-only.mp4 与参考成片", /* @__PURE__ */ import_react34.default.createElement("strong", null, "复制"), "进项目", " ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, `assets/run-${runLang}/`), "，不动原 run。 视频文件较大（约 60 MB/个），确认 E 盘有余量。"),
    run?.exists === true ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-field-hint" }, "这个项目已经导入过（", run.importedAt || "时间未知", "，来源 ", run.source || "—", "）。 再次导入会覆盖 ", /* @__PURE__ */ import_react34.default.createElement("span", { className: "vwb-mono" }, `assets/run-${runLang}.json`), "；大小相同的文件会跳过复制。") : null,
    importing ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-import-progress", role: "status" }, /* @__PURE__ */ import_react34.default.createElement(Icon, { name: "refresh", size: 13, className: "vwb-spin" }), "正在复制…两个视频文件约 120 MB，请稍等") : null,
    importError ? /* @__PURE__ */ import_react34.default.createElement("p", { className: "vwb-dialog-error", role: "alert" }, importError) : null
  ) : null);
}
function AssetsPage(props) {
  return /* @__PURE__ */ import_react34.default.createElement(ErrorBoundary, { label: "素材" }, /* @__PURE__ */ import_react34.default.createElement(AssetsPageInner, { ...props }));
}

// client-src/pages/FinalPage.jsx
var import_react40 = __toESM(require("react"), 1);

// client-src/components/QcTable.jsx
var import_react35 = __toESM(require("react"), 1);
var GROUP_LABEL = {
  video: "画面",
  audio: "声音",
  file: "文件",
  timeline: "时间线"
};
var TONE_MARK = { ok: "✅", warn: "⚠️", bad: "❌" };
var TONE_LABEL = { ok: "通过", warn: "提醒", bad: "不合格" };
function toneOf(qc, check) {
  const id = String(check?.id ?? "");
  const errors = Array.isArray(qc?.errors) ? qc.errors : [];
  const warnings = Array.isArray(qc?.warnings) ? qc.warnings : [];
  if (errors.includes(id)) return "bad";
  if (warnings.includes(id)) return "warn";
  if (check?.ok === false) return check.level === "warn" ? "warn" : "bad";
  return "ok";
}
function openReport(url) {
  const target = String(url ?? "");
  if (target === "") return;
  window.open(target, "_blank", "noopener,noreferrer");
}
function QcTable({ qc }) {
  const exists = qc?.exists === true;
  const checks = Array.isArray(qc?.checks) ? qc.checks : [];
  const errors = Array.isArray(qc?.errors) ? qc.errors : [];
  const warnings = Array.isArray(qc?.warnings) ? qc.warnings : [];
  const passed = Number.isFinite(Number(qc?.passed)) ? Number(qc.passed) : checks.filter((check) => check?.ok !== false).length;
  const total = Number.isFinite(Number(qc?.total)) ? Number(qc.total) : checks.length;
  const verdictTone = !exists ? "todo" : qc.ok === true ? "ok" : "bad";
  const reportUrl = String(qc?.url ?? "");
  return /* @__PURE__ */ import_react35.default.createElement("section", { className: "vwb-panel vwb-qc", "aria-label": "成片质检" }, /* @__PURE__ */ import_react35.default.createElement("div", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react35.default.createElement("h3", { className: "vwb-panel-title" }, "成片质检", /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-panel-count" }, exists ? `${passed}/${total} 项通过` : "还没有报告")), /* @__PURE__ */ import_react35.default.createElement("div", { className: "vwb-qc-head-right" }, exists ? /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-qc-verdict", "data-tone": verdictTone }, qc.ok === true ? "通过" : "不合格") : null, /* @__PURE__ */ import_react35.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => openReport(reportUrl),
      disabled: !exists || reportUrl === "",
      "aria-label": "在新标签页打开质检报告",
      title: reportUrl === "" ? "这次没有可打开的报告文件（演示数据里没有真实的 md 报告）" : "在新标签页打开 md 报告"
    },
    "打开报告"
  ))), !exists ? /* @__PURE__ */ import_react35.default.createElement("p", { className: "vwb-qc-empty" }, "还没有质检报告：成片渲完后点「跑质检」，会跑 21 项检查（规格 / 响度 / 时长 / 抽帧 / 时间线）， 并写一份 md 报告。") : /* @__PURE__ */ import_react35.default.createElement(import_react35.default.Fragment, null, /* @__PURE__ */ import_react35.default.createElement("div", { className: "vwb-qc-summary" }, /* @__PURE__ */ import_react35.default.createElement("span", null, "通过", " ", /* @__PURE__ */ import_react35.default.createElement("strong", { "data-tone": verdictTone }, passed, "/", total)), qc.createdAt ? /* @__PURE__ */ import_react35.default.createElement("span", null, "报告时间 ", qc.createdAt) : null, errors.length > 0 ? /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-qc-bad" }, "不合格 ", errors.length, " 项") : null, warnings.length > 0 ? /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-qc-warn" }, "提醒 ", warnings.length, " 项") : null), errors.length > 0 || warnings.length > 0 ? /* @__PURE__ */ import_react35.default.createElement("ul", { className: "vwb-qc-issues", "aria-label": "不通过的检查项" }, checks.filter((check) => toneOf(qc, check) !== "ok").map((check) => {
    const tone = toneOf(qc, check);
    const id = String(check?.id ?? check?.label ?? "");
    return /* @__PURE__ */ import_react35.default.createElement("li", { key: id, "data-tone": tone }, /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-qc-mark", "data-tone": tone, "aria-hidden": "true" }, TONE_MARK[tone]), /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-qc-issue-label" }, check?.label || id), /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-qc-issue-detail" }, "期望 ", check?.expected ?? "—", " · 实际 ", check?.actual ?? "—"));
  })) : null, /* @__PURE__ */ import_react35.default.createElement("div", { className: "vwb-qc-scroll" }, /* @__PURE__ */ import_react35.default.createElement("table", { className: "vwb-qc-table" }, /* @__PURE__ */ import_react35.default.createElement("thead", null, /* @__PURE__ */ import_react35.default.createElement("tr", null, /* @__PURE__ */ import_react35.default.createElement("th", { scope: "col" }, "检查项"), /* @__PURE__ */ import_react35.default.createElement("th", { scope: "col" }, "期望"), /* @__PURE__ */ import_react35.default.createElement("th", { scope: "col" }, "实际"), /* @__PURE__ */ import_react35.default.createElement("th", { scope: "col" }, "结果"))), /* @__PURE__ */ import_react35.default.createElement("tbody", null, checks.map((check) => {
    const tone = toneOf(qc, check);
    const id = String(check?.id ?? check?.label ?? "");
    return /* @__PURE__ */ import_react35.default.createElement("tr", { className: "vwb-qc-row", "data-tone": tone, key: id }, /* @__PURE__ */ import_react35.default.createElement("td", { className: "vwb-qc-item" }, /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-qc-label" }, check?.label || id), /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-qc-meta" }, /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-chip" }, GROUP_LABEL[check?.group] ?? check?.group ?? "其他"), /* @__PURE__ */ import_react35.default.createElement("span", { className: "vwb-mono" }, id))), /* @__PURE__ */ import_react35.default.createElement("td", { className: "vwb-qc-expected" }, check?.expected ?? "—"), /* @__PURE__ */ import_react35.default.createElement("td", { className: "vwb-qc-actual" }, check?.actual ?? "—"), /* @__PURE__ */ import_react35.default.createElement("td", { className: "vwb-qc-result" }, /* @__PURE__ */ import_react35.default.createElement(
      "span",
      {
        className: "vwb-qc-mark",
        "data-tone": tone,
        role: "img",
        "aria-label": TONE_LABEL[tone],
        title: TONE_LABEL[tone]
      },
      TONE_MARK[tone]
    )));
  })))), /* @__PURE__ */ import_react35.default.createElement("p", { className: "vwb-qc-legend" }, /* @__PURE__ */ import_react35.default.createElement("span", { "data-tone": "ok" }, "✅ 通过"), /* @__PURE__ */ import_react35.default.createElement("span", { "data-tone": "warn" }, "⚠️ 提醒（不挡交付）"), /* @__PURE__ */ import_react35.default.createElement("span", { "data-tone": "bad" }, "❌ 不合格（必须修）"))));
}

// client-src/components/RenderQueuePanel.jsx
var import_react38 = __toESM(require("react"), 1);

// client-src/components/ConfirmDialog.jsx
var import_react36 = __toESM(require("react"), 1);
function ConfirmDialog({
  title,
  description,
  children,
  confirmLabel = "确认",
  cancelLabel = "先不",
  tone = "danger",
  busy = false,
  error = "",
  onConfirm,
  onClose
}) {
  return /* @__PURE__ */ import_react36.default.createElement(
    Modal,
    {
      title,
      description,
      onClose,
      busy,
      footer: /* @__PURE__ */ import_react36.default.createElement(import_react36.default.Fragment, null, /* @__PURE__ */ import_react36.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: onClose,
          disabled: busy,
          "data-autofocus": true
        },
        cancelLabel
      ), /* @__PURE__ */ import_react36.default.createElement(
        "button",
        {
          type: "button",
          className: `vwb-btn vwb-btn--sm${tone === "danger" ? " vwb-btn--danger" : " vwb-btn--primary"}`,
          onClick: onConfirm,
          disabled: busy
        },
        busy ? "处理中…" : confirmLabel
      ))
    },
    children,
    error ? /* @__PURE__ */ import_react36.default.createElement("p", { className: "vwb-dialog-error", role: "alert" }, error) : null
  );
}

// client-src/components/JobLog.jsx
var import_react37 = __toESM(require("react"), 1);
var TAIL_LINES = 20;
function tailLines(text, limit = TAIL_LINES) {
  const raw = String(text ?? "").replace(/\r\n?/g, "\n");
  if (raw.trim() === "") return [];
  const lines = raw.split("\n");
  return lines.slice(Math.max(0, lines.length - limit));
}
var ERROR_LABEL = {
  cancelled: "任务被取消：没有跑到最后，已产出的文件保留",
  "cancelled before start": "排队中就取消了：没有开始跑"
};
function jobReason(job) {
  const error = String(job?.error ?? "").trim();
  const mapped = ERROR_LABEL[error];
  if (mapped) return mapped;
  if (error !== "") return error;
  const stderr = tailLines(job?.exitSummary?.stderrTail, 1)[0];
  if (stderr) return stderr.trim();
  const stdout = tailLines(job?.exitSummary?.stdoutTail, 1)[0];
  if (stdout) return stdout.trim();
  return "";
}
function JobLog({
  job,
  onRetry,
  retrying = false,
  variant = "list",
  retryLabel = "重试"
}) {
  const [open, setOpen] = (0, import_react37.useState)(false);
  const canResume = Boolean(job?.canResume) && typeof onRetry === "function";
  const stderrTail = tailLines(job?.exitSummary?.stderrTail);
  const stdoutTail = tailLines(job?.exitSummary?.stdoutTail);
  const error = String(job?.error ?? "").trim();
  const reason = jobReason(job);
  const expandable = error !== "" || stderrTail.length > 0 || stdoutTail.length > 0;
  if (!expandable && !canResume) return null;
  const tone = job?.status === "cancelled" ? "warn" : "bad";
  return /* @__PURE__ */ import_react37.default.createElement(
    "div",
    {
      className: `vwb-joblog vwb-joblog--${variant}`,
      "data-open": open ? "true" : "false",
      "data-tone": tone
    },
    /* @__PURE__ */ import_react37.default.createElement("div", { className: "vwb-joblog-head" }, reason !== "" ? /* @__PURE__ */ import_react37.default.createElement("span", { className: "vwb-joblog-reason", title: reason }, /* @__PURE__ */ import_react37.default.createElement(Icon, { name: "alert", size: 12 }), /* @__PURE__ */ import_react37.default.createElement("span", null, reason)) : /* @__PURE__ */ import_react37.default.createElement("span", { className: "vwb-joblog-reason vwb-joblog-reason--dim" }, "任务没有留下日志尾部"), expandable ? /* @__PURE__ */ import_react37.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--sm vwb-joblog-toggle",
        onClick: () => setOpen((value) => !value),
        "aria-expanded": open,
        "aria-label": open ? `收起任务 ${job?.id ?? ""} 的日志` : `查看任务 ${job?.id ?? ""} 的日志`
      },
      open ? "收起日志" : "看日志"
    ) : null, canResume ? /* @__PURE__ */ import_react37.default.createElement(
      "button",
      {
        type: "button",
        className: "vwb-btn vwb-btn--sm vwb-joblog-retry",
        onClick: () => onRetry(job),
        disabled: retrying,
        "aria-label": `重试任务 ${job?.id ?? ""}（重新入队）`,
        title: "重新入队：失败 / 被中断 / 已取消的任务都可以再跑一次"
      },
      retrying ? /* @__PURE__ */ import_react37.default.createElement(Icon, { name: "refresh", size: 12, className: "vwb-spin" }) : null,
      retrying ? "重试中…" : retryLabel
    ) : null),
    open ? /* @__PURE__ */ import_react37.default.createElement("div", { className: "vwb-joblog-body" }, error !== "" ? /* @__PURE__ */ import_react37.default.createElement("section", { className: "vwb-joblog-section" }, /* @__PURE__ */ import_react37.default.createElement("span", { className: "vwb-joblog-label" }, "队列原因"), /* @__PURE__ */ import_react37.default.createElement("pre", { className: "vwb-joblog-pre" }, error)) : null, stderrTail.length > 0 ? /* @__PURE__ */ import_react37.default.createElement("section", { className: "vwb-joblog-section" }, /* @__PURE__ */ import_react37.default.createElement("span", { className: "vwb-joblog-label" }, "stderr 最后 ", stderrTail.length, " 行"), /* @__PURE__ */ import_react37.default.createElement("pre", { className: "vwb-joblog-pre" }, stderrTail.join("\n"))) : null, stdoutTail.length > 0 ? /* @__PURE__ */ import_react37.default.createElement("section", { className: "vwb-joblog-section" }, /* @__PURE__ */ import_react37.default.createElement("span", { className: "vwb-joblog-label" }, "stdout 最后 ", stdoutTail.length, " 行"), /* @__PURE__ */ import_react37.default.createElement("pre", { className: "vwb-joblog-pre" }, stdoutTail.join("\n"))) : null) : null
  );
}

// client-src/components/RenderQueuePanel.jsx
var QUEUE_POLL_INTERVAL_MS = 2e3;
var RECENT_LIMIT = 5;
var ACTIVE_STATUS2 = /* @__PURE__ */ new Set(["queued", "running"]);
var TERMINAL_STATUS = /* @__PURE__ */ new Set(["completed", "failed", "cancelled", "interrupted"]);
var FAILED_STATUS2 = /* @__PURE__ */ new Set(["failed", "interrupted"]);
var CANCELLABLE_STATUS = ACTIVE_STATUS2;
var RESUMABLE_STATUS = /* @__PURE__ */ new Set(["failed", "interrupted", "cancelled"]);
var JOB_STATUS_LABEL2 = {
  queued: "排队中",
  running: "执行中",
  completed: "完成",
  failed: "失败",
  cancelled: "已取消",
  interrupted: "被中断"
};
var JOB_STATUS_TONE = {
  queued: "todo",
  running: "run",
  completed: "ok",
  failed: "bad",
  cancelled: "warn",
  interrupted: "bad"
};
function messageOf14(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function percentOf(job) {
  if (!job) return null;
  if (job.status === "completed") return 100;
  const value = Number(job?.progress?.percent);
  return Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : null;
}
function detailOf(job) {
  return job?.error || job?.exitSummary?.stderrTail || job?.exitSummary?.stdoutTail || job?.progress?.line || `任务状态：${job?.status ?? "未知"}`;
}
function JobStatus({ status }) {
  const label = JOB_STATUS_LABEL2[status] ?? status ?? "未知";
  const tone = JOB_STATUS_TONE[status] ?? "todo";
  return /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-pill", "data-tone": tone, title: `任务状态：${label}` }, /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-pill-dot", "aria-hidden": "true" }), label);
}
function RenderQueuePanel({
  slug,
  pushToast,
  onJobDone,
  canQc = true,
  renderBlocked = false,
  renderBlockedHint = "",
  /** 过期阶段 id 列表（W8 第二轮）：render / qc 过期时对应按钮高亮「需重跑」。 */
  staleStages = [],
  onFixRender,
  fixingRender = false
}) {
  const staleSet = new Set(Array.isArray(staleStages) ? staleStages : []);
  const [jobs, setJobs] = (0, import_react38.useState)([]);
  const [summary, setSummary] = (0, import_react38.useState)(null);
  const [jobsLoading, setJobsLoading] = (0, import_react38.useState)(true);
  const [jobsError, setJobsError] = (0, import_react38.useState)("");
  const [submitting, setSubmitting] = (0, import_react38.useState)("");
  const [runError, setRunError] = (0, import_react38.useState)("");
  const [active, setActive] = (0, import_react38.useState)(null);
  const [pollError, setPollError] = (0, import_react38.useState)("");
  const [cancelTarget, setCancelTarget] = (0, import_react38.useState)(null);
  const [cancelling, setCancelling] = (0, import_react38.useState)(false);
  const [retryingId, setRetryingId] = (0, import_react38.useState)("");
  const [runImported, setRunImported] = (0, import_react38.useState)(false);
  const [pictureMode, setPictureMode] = (0, import_react38.useState)(false);
  const [cancelError, setCancelError] = (0, import_react38.useState)("");
  const activeJobIdRef = (0, import_react38.useRef)("");
  const activeKindRef = (0, import_react38.useRef)("");
  const cancelFlowJobRef = (0, import_react38.useRef)("");
  const lastStatusRef = (0, import_react38.useRef)(null);
  const onJobDoneRef = (0, import_react38.useRef)(onJobDone);
  const submitLockRef = (0, import_react38.useRef)("");
  (0, import_react38.useEffect)(() => {
    onJobDoneRef.current = onJobDone;
  }, [onJobDone]);
  const handleFinished = (0, import_react38.useCallback)(
    (finishedJobs) => {
      const own = finishedJobs.find((job) => job.id === activeJobIdRef.current);
      if (own) {
        const kindLabel = activeKindRef.current === "mix" ? "混音" : "渲染";
        const inCancelFlow = own.id === cancelFlowJobRef.current;
        if (own.status === "completed") {
          setRunError("");
          if (!inCancelFlow) {
            pushToast?.(`${kindLabel}完成：${own.label ?? own.id}。成片数据已刷新。`, "ok");
          }
        } else if (own.status === "cancelled") {
          setRunError("");
          if (!inCancelFlow) {
            pushToast?.(`${kindLabel}已取消：${own.label ?? own.id}。已产出的文件保留。`, "warn");
          }
        } else if (!inCancelFlow) {
          const detail = detailOf(own);
          setRunError(`${kindLabel}失败：${detail}`);
          pushToast?.(`${kindLabel}失败：${detail}`, "bad");
        }
        setActive({ job: own, kind: activeKindRef.current });
        activeJobIdRef.current = "";
        activeKindRef.current = "";
      }
      onJobDoneRef.current?.();
    },
    [pushToast]
  );
  const applyQueue = (0, import_react38.useCallback)(
    (data) => {
      const list = Array.isArray(data?.jobs) ? data.jobs : [];
      const previous = lastStatusRef.current;
      const next = /* @__PURE__ */ new Map();
      for (const job of list) {
        if (job && job.id) next.set(job.id, job.status);
      }
      lastStatusRef.current = next;
      setJobs(list);
      setSummary(data?.summary ?? null);
      setJobsError("");
      setPollError("");
      if (previous) {
        const finished = list.filter((job) => {
          const before = previous.get(job.id);
          return Boolean(before) && ACTIVE_STATUS2.has(before) && TERMINAL_STATUS.has(job.status);
        });
        if (finished.length > 0) handleFinished(finished);
      }
      const trackedId = activeJobIdRef.current;
      if (trackedId) {
        const tracked = list.find((job) => job.id === trackedId);
        if (tracked) setActive({ job: tracked, kind: activeKindRef.current });
      }
      return list;
    },
    [handleFinished]
  );
  const loadQueue = (0, import_react38.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return null;
      if (!silent) setJobsLoading(true);
      try {
        const data = await getQueue();
        return applyQueue(data);
      } catch (cause) {
        const message = messageOf14(cause);
        if (silent) setPollError(message);
        else setJobsError(message);
        return null;
      } finally {
        if (!silent) setJobsLoading(false);
      }
    },
    [applyQueue, slug]
  );
  (0, import_react38.useEffect)(() => {
    loadQueue();
  }, [loadQueue]);
  (0, import_react38.useEffect)(() => {
    let alive = true;
    if (!slug) return void 0;
    getImportedRun(slug).then((data) => {
      if (alive) setRunImported(Boolean(data?.run?.exists));
    }).catch(() => {
      if (alive) setRunImported(false);
    });
    return () => {
      alive = false;
    };
  }, [slug]);
  const hasActiveJobs = jobs.some((job) => ACTIVE_STATUS2.has(job.status));
  (0, import_react38.useEffect)(() => {
    if (!slug || !hasActiveJobs) return void 0;
    let cancelled = false;
    let timer = null;
    const tick = async () => {
      if (cancelled) return;
      try {
        const data = await getQueue();
        if (cancelled) return;
        applyQueue(data);
      } catch (cause) {
        if (cancelled) return;
        setPollError(messageOf14(cause));
      }
      if (!cancelled) timer = window.setTimeout(tick, QUEUE_POLL_INTERVAL_MS);
    };
    timer = window.setTimeout(tick, QUEUE_POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, [applyQueue, hasActiveJobs, slug]);
  const takeOver = (0, import_react38.useCallback)((job, kind) => {
    activeJobIdRef.current = job.id;
    activeKindRef.current = kind;
    setActive({ job, kind });
    setPollError("");
    setRunError("");
  }, []);
  const trackedJob = activeJobIdRef.current ? jobs.find((job) => job.id === activeJobIdRef.current) ?? null : null;
  const polling = Boolean(trackedJob && ACTIVE_STATUS2.has(trackedJob.status));
  const startJob = (0, import_react38.useCallback)(
    async (kind) => {
      if (!slug) return;
      if (submitLockRef.current) {
        pushToast?.("已在提交中：等这一下返回，不要重复点（重复点不会多入队）。", "info");
        return;
      }
      if (polling) {
        pushToast?.("已经在队列里了：等当前任务跑完再点，避免重复渲染。", "info");
        return;
      }
      if (retryingId) {
        pushToast?.("正在重试另一条任务：等它进队列再操作。", "info");
        return;
      }
      submitLockRef.current = kind;
      setSubmitting(kind);
      setRunError("");
      try {
        const data = kind === "mix" ? await startMix(slug) : await startRender(slug, pictureMode ? { picture: "run" } : {});
        const job = data?.job ?? null;
        if (!data || data.queued !== true || !job?.id) {
          setRunError("服务端没有返回任务号：稍后点「刷新队列」看看有没有排进去。");
          return;
        }
        takeOver(job, kind);
        await loadQueue({ silent: true });
        pushToast?.(
          `已入队：${job.label ?? (kind === "mix" ? "混音任务" : "渲染任务")}。队列每 2 秒自动刷新，完成会刷新成片。`,
          "ok"
        );
      } catch (cause) {
        setRunError(messageOf14(cause));
        pushToast?.(`入队失败：${messageOf14(cause)}`, "bad");
      } finally {
        submitLockRef.current = "";
        setSubmitting("");
      }
    },
    [loadQueue, polling, pushToast, retryingId, slug, takeOver]
  );
  const runQcNow = (0, import_react38.useCallback)(async () => {
    if (!slug) return;
    if (submitLockRef.current) {
      pushToast?.("已有一个操作在提交中，稍等再跑质检。", "info");
      return;
    }
    submitLockRef.current = "qc";
    setSubmitting("qc");
    setRunError("");
    try {
      const data = await runQc(slug);
      const report = data?.report ?? null;
      await onJobDone?.("qc");
      const passed = Number(report?.passed) || 0;
      const total = Number(report?.total) || 0;
      const warnings = Array.isArray(report?.warnings) ? report.warnings.length : 0;
      const errors = Array.isArray(report?.errors) ? report.errors.length : 0;
      pushToast?.(
        report?.ok ? `质检完成：通过 ${passed}/${total}${warnings > 0 ? `（${warnings} 项提醒）` : ""}。` : `质检不合格：${passed}/${total}，${errors} 项必须修。`,
        report?.ok ? "ok" : "bad"
      );
    } catch (cause) {
      const message = messageOf14(cause);
      setRunError(`跑质检失败：${message}`);
      pushToast?.(`跑质检失败：${message}`, "bad");
    } finally {
      submitLockRef.current = "";
      setSubmitting("");
    }
  }, [onJobDone, pushToast, slug]);
  const retryJob = (0, import_react38.useCallback)(
    async (job) => {
      if (!job?.id || retryingId || submitLockRef.current) return;
      if (polling) {
        pushToast?.("已经在跑一条任务：等它结束再重试，避免两条渲染抢同一份中间产物。", "info");
        return;
      }
      setRetryingId(job.id);
      setRunError("");
      try {
        const data = await resumeQueueJob(job.id);
        const fresh = data?.job ?? null;
        await loadQueue({ silent: true });
        if (fresh?.id) takeOver(fresh, fresh.stage === "mux" ? "mix" : "render");
        pushToast?.(
          `已重新入队：${job.label ?? job.id}${fresh?.attempts ? `（第 ${fresh.attempts} 次尝试）` : ""}。`,
          "ok"
        );
      } catch (cause) {
        const message = messageOf14(cause);
        setRunError(`重试失败：${message}`);
        pushToast?.(`重试失败：${message}`, "bad");
      } finally {
        setRetryingId("");
      }
    },
    [loadQueue, polling, pushToast, retryingId, takeOver]
  );
  const openCancel = (0, import_react38.useCallback)((job) => {
    setCancelTarget(job);
    setCancelError("");
  }, []);
  const closeCancel = (0, import_react38.useCallback)(() => {
    if (cancelling) return;
    setCancelTarget(null);
    setCancelError("");
  }, [cancelling]);
  const confirmCancel = (0, import_react38.useCallback)(async () => {
    const job = cancelTarget;
    if (!job || cancelling) return;
    setCancelling(true);
    setCancelError("");
    cancelFlowJobRef.current = job.id;
    try {
      const data = await cancelQueueJob(job.id);
      const list = await loadQueue({ silent: true });
      const fresh = (Array.isArray(list) ? list : []).find((item) => item.id === job.id) ?? null;
      if (activeJobIdRef.current === job.id && fresh) {
        setActive({ job: fresh, kind: activeKindRef.current });
      }
      const after = fresh?.status ?? data?.status;
      if (data?.changed === false) {
        pushToast?.(`这个任务已经结束（状态：${after ?? "未知"}），不用再取消。`, "info");
      } else if (after === "cancelled") {
        pushToast?.(`已取消：${job.label ?? job.id}。已产出的文件保留。`, "warn");
      } else if (after === "completed" || after === "failed" || after === "interrupted") {
        pushToast?.(
          `任务刚好已经结束（${JOB_STATUS_LABEL2[after] ?? after}），取消没有生效。`,
          "info"
        );
      } else {
        pushToast?.(
          `取消信号已发出：${job.label ?? job.id}，会在当前 ffmpeg 收尾后标记为「已取消」。`,
          "warn"
        );
      }
      setCancelTarget(null);
    } catch (cause) {
      const message = messageOf14(cause);
      setCancelError(message);
      pushToast?.(`取消失败：${message}`, "bad");
    } finally {
      cancelFlowJobRef.current = "";
      setCancelling(false);
    }
  }, [cancelTarget, cancelling, loadQueue, pushToast]);
  const activeJob = active?.job ?? null;
  const activePercent = percentOf(activeJob);
  const activeCancelled = activeJob?.status === "cancelled";
  const activeFailed = Boolean(activeJob && FAILED_STATUS2.has(activeJob.status));
  const busy = polling || Boolean(submitting) || cancelling || Boolean(retryingId);
  const renderDisabled = busy || renderBlocked;
  const recent = [...jobs].sort((a, b) => (Number(b?.seq) || 0) - (Number(a?.seq) || 0)).slice(0, RECENT_LIMIT);
  const activeTone = !activeJob ? "run" : activeJob.status === "completed" ? "ok" : activeCancelled ? "warn" : activeFailed ? "bad" : "run";
  const runningCount = jobs.filter((job) => ACTIVE_STATUS2.has(job.status)).length;
  const totalCount = Number(summary?.total) || jobs.length;
  return /* @__PURE__ */ import_react38.default.createElement("section", { className: "vwb-panel vwb-queue", "aria-label": "渲染队列" }, /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react38.default.createElement("h3", { className: "vwb-panel-title" }, "渲染队列", /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-panel-count" }, jobsLoading && jobs.length === 0 ? "读取中…" : totalCount > 0 ? `共 ${totalCount} 条 · ${runningCount} 个在跑` : "队列空"), hasActiveJobs ? /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-auto", title: "检测到未结束的任务：每 2 秒自动读一次 GET /queue" }, /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-dot vwb-dot--pulse", "aria-hidden": "true" }), "每 2 s 自动刷新") : null), /* @__PURE__ */ import_react38.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => loadQueue({ silent: true }),
      disabled: jobsLoading,
      "aria-label": "刷新渲染队列",
      title: "重新读 GET /queue"
    },
    /* @__PURE__ */ import_react38.default.createElement(Icon, { name: "refresh", size: 13, className: jobsLoading ? "vwb-spin" : "" }),
    "刷新队列"
  )), renderBlocked ? /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-queue-gate", role: "status" }, /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-gate-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react38.default.createElement(Icon, { name: "alert", size: 13 })), /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-gate-text" }, "渲染被前置挡住：", renderBlockedHint || "09 关键帧自查还没跑过", "。先做关键帧自查，再渲染。"), /* @__PURE__ */ import_react38.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-btn--primary",
      onClick: onFixRender,
      disabled: fixingRender || typeof onFixRender !== "function",
      "aria-label": "先做关键帧自查（用 TEMPLATE src 抽 6 帧）",
      title: "用上面的 TEMPLATE src 抽 6 帧拼图，跑完这里会自动放开渲染"
    },
    fixingRender ? /* @__PURE__ */ import_react38.default.createElement(Icon, { name: "refresh", size: 12, className: "vwb-spin" }) : null,
    fixingRender ? "正在抽帧…" : "先做关键帧自查"
  )) : null, /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-queue-actions" }, runImported ? /* @__PURE__ */ import_react38.default.createElement("label", { className: "vwb-queue-picture", title: "用已导入的 run 真画面当画面源（不叠我们的字幕），音轨仍用工作台自己的混音" }, /* @__PURE__ */ import_react38.default.createElement(
    "input",
    {
      type: "checkbox",
      checked: pictureMode,
      onChange: (event) => setPictureMode(event.target.checked),
      disabled: busy
    }
  ), "用导入的真画面渲染") : null, /* @__PURE__ */ import_react38.default.createElement(
    "button",
    {
      type: "button",
      className: `vwb-btn vwb-btn--primary${staleSet.has("render") ? " vwb-btn--stale" : ""}`,
      "data-stale": staleSet.has("render") ? "true" : "false",
      onClick: () => startJob("render"),
      disabled: renderDisabled,
      "aria-label": "渲染成片（入队跑 CLI render）",
      title: staleSet.has("render") ? "render 阶段过期（上游改过）：点它会按最新上游重跑，跑完过期标记自动清掉" : renderBlocked ? "前置阶段没走完：先做关键帧自查（09）再渲染" : polling ? "已有任务在队列里，跑完再点（重复点不会多入队）" : "入队跑 CLI render：混音 + 字幕 + 编码 + 抽帧，通常 15–60 s"
    },
    /* @__PURE__ */ import_react38.default.createElement(Icon, { name: "film", size: 13 }),
    submitting === "render" ? "入队中…" : "渲染成片"
  ), /* @__PURE__ */ import_react38.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn",
      onClick: () => startJob("mix"),
      disabled: busy,
      "aria-label": "只混音（入队跑 CLI mix）",
      title: "入队跑 CLI mix：tighten + 拼音频 + 响度归一，不重新编码画面"
    },
    /* @__PURE__ */ import_react38.default.createElement(Icon, { name: "spark", size: 13 }),
    submitting === "mix" ? "入队中…" : "只混音"
  ), /* @__PURE__ */ import_react38.default.createElement(
    "button",
    {
      type: "button",
      className: `vwb-btn${staleSet.has("qc") ? " vwb-btn--stale" : ""}`,
      "data-stale": staleSet.has("qc") ? "true" : "false",
      onClick: runQcNow,
      disabled: busy || !canQc,
      "aria-label": "跑质检（同步执行 21 项检查）",
      title: staleSet.has("qc") ? "qc 阶段过期（上游改过）：重跑质检才会按最新成片重新判" : canQc ? "同步跑 CLI qc：规格 / 响度 / 时长 / 抽帧 / 时间线，几秒出报告" : "还没有成片：先点「渲染成片」，渲完再跑质检"
    },
    /* @__PURE__ */ import_react38.default.createElement(Icon, { name: "shield", size: 13 }),
    submitting === "qc" ? "质检中…" : "跑质检"
  ), /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-note" }, hasActiveJobs ? `队列里还有 ${runningCount} 个任务在跑：每 2 秒自动刷新，跑完自动刷新本页` : "渲染可以取消：排队中立即取消，运行中会等当前 ffmpeg 收尾")), runError ? /* @__PURE__ */ import_react38.default.createElement("p", { className: "vwb-queue-error", role: "alert" }, runError) : null, pollError ? /* @__PURE__ */ import_react38.default.createElement("p", { className: "vwb-queue-warn", role: "alert" }, "队列自动刷新失败：", pollError, "（还在重试，也可以点右上「刷新队列」手动读一次）") : null, activeJob ? /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-queue-live", "data-tone": activeTone }, /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-queue-live-head" }, /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-chip vwb-mono" }, activeJob.id), /* @__PURE__ */ import_react38.default.createElement("strong", { className: "vwb-queue-live-label" }, activeJob.label), /* @__PURE__ */ import_react38.default.createElement(JobStatus, { status: activeJob.status }), polling ? /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-polling" }, /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-dot vwb-dot--pulse", "aria-hidden": "true" }), "每 2 s 查一次队列") : null), /* @__PURE__ */ import_react38.default.createElement(
    ProgressTrack,
    {
      percent: activePercent,
      label: `${active?.kind === "mix" ? "混音" : "渲染"}任务 · ${JOB_STATUS_LABEL2[activeJob.status] ?? activeJob.status}`,
      detail: activeJob.progress?.line || (FAILED_STATUS2.has(activeJob.status) ? "任务失败：看下面的日志尾部" : "等待服务端回报进度…"),
      tone: activeTone === "bad" ? "bad" : activeTone === "ok" ? "ok" : "brand"
    }
  ), /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-queue-live-meta" }, activeJob.startedAtLabel ? /* @__PURE__ */ import_react38.default.createElement("span", null, "开始 ", activeJob.startedAtLabel) : null, activeJob.finishedAtLabel ? /* @__PURE__ */ import_react38.default.createElement("span", null, "结束 ", activeJob.finishedAtLabel) : null, polling ? /* @__PURE__ */ import_react38.default.createElement("span", null, "进度每 2 s 刷一次") : null), activeJob.status === "failed" || activeJob.status === "interrupted" ? /* @__PURE__ */ import_react38.default.createElement(
    JobLog,
    {
      job: activeJob,
      variant: "live",
      retrying: retryingId === activeJob.id,
      onRetry: retryJob
    }
  ) : null, activeCancelled ? /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-joblog vwb-joblog--live", "data-open": "false" }, /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-joblog-head" }, /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-warn", role: "status" }, "已取消：", activeJob.progress?.line || "任务已取消，已产出的文件保留。"), activeJob.canResume ? /* @__PURE__ */ import_react38.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-joblog-retry",
      onClick: () => retryJob(activeJob),
      disabled: Boolean(retryingId),
      "aria-label": "重试这个已取消的任务"
    },
    retryingId === activeJob.id ? "重试中…" : "重试"
  ) : null)) : null) : null, jobsError ? /* @__PURE__ */ import_react38.default.createElement("p", { className: "vwb-queue-error", role: "alert" }, "队列没读出来：", jobsError) : null, /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-queue-recent" }, /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-queue-recent-head" }, /* @__PURE__ */ import_react38.default.createElement("span", null, "队列最近 ", recent.length > 0 ? recent.length : "", " 条"), /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-muted" }, "按 seq 倒序 · 最多 5 条")), recent.length === 0 ? /* @__PURE__ */ import_react38.default.createElement("p", { className: "vwb-muted vwb-queue-empty" }, jobsLoading ? "正在读队列…" : "队列里还没有任务：点上面的「渲染成片」入队。") : /* @__PURE__ */ import_react38.default.createElement("ol", { className: "vwb-queue-list" }, recent.map((job) => {
    const isActive = job.id === activeJob?.id;
    const percent2 = percentOf(job);
    const resumable = RESUMABLE_STATUS.has(job.status) && job.canResume !== false;
    return /* @__PURE__ */ import_react38.default.createElement(
      "li",
      {
        className: "vwb-queue-item",
        key: job.id,
        "data-active": isActive ? "true" : "false",
        "data-status": job.status
      },
      /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-seq vwb-mono" }, "#", job.seq ?? "—"),
      /* @__PURE__ */ import_react38.default.createElement("div", { className: "vwb-queue-item-main" }, /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-item-label" }, job.label, isActive ? /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-badge vwb-badge--brand" }, "当前") : null), /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-item-line" }, job.progress?.line || job.startedAtLabel || "—")),
      /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-pct vwb-mono" }, percent2 === null ? "—" : `${percent2}%`),
      /* @__PURE__ */ import_react38.default.createElement("span", { className: "vwb-queue-item-tail" }, /* @__PURE__ */ import_react38.default.createElement(JobStatus, { status: job.status }), CANCELLABLE_STATUS.has(job.status) ? /* @__PURE__ */ import_react38.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm vwb-btn--danger vwb-queue-cancel",
          onClick: () => openCancel(job),
          disabled: cancelling,
          "aria-label": `取消任务：${job.label}`,
          title: job.status === "queued" ? "排队中：立即取消，不会开始跑" : "运行中：发取消信号，等当前 ffmpeg 收尾"
        },
        "取消"
      ) : null),
      resumable ? /* @__PURE__ */ import_react38.default.createElement(
        JobLog,
        {
          job,
          variant: "row",
          retrying: retryingId === job.id,
          onRetry: retryJob
        }
      ) : null
    );
  }))), cancelTarget ? /* @__PURE__ */ import_react38.default.createElement(
    ConfirmDialog,
    {
      title: "取消这个任务？",
      description: `${cancelTarget.label}（${cancelTarget.id}）`,
      confirmLabel: "确认取消",
      cancelLabel: "保留任务",
      tone: "danger",
      busy: cancelling,
      error: cancelError,
      onClose: closeCancel,
      onConfirm: confirmCancel
    },
    /* @__PURE__ */ import_react38.default.createElement("p", { className: "vwb-dialog-text" }, cancelTarget.status === "running" ? "运行中的任务会先发取消信号，等当前 ffmpeg 收尾后标记为「已取消」；已产出的文件保留。" : "排队中的任务会立即取消，不会开始跑；已产出的文件保留。")
  ) : null);
}

// client-src/components/StageFlowBar.jsx
var import_react39 = __toESM(require("react"), 1);
function pipelineHash() {
  if (typeof window === "undefined") return "";
  const match = /^#\/p\/([^/]+)/.exec(String(window.location.hash || ""));
  return match ? `#/p/${match[1]}/pipeline` : "";
}
function StageFlowBar({ steps, busyId = "", title = "机器阶段：把渲染前置补上", note }) {
  const busy = busyId !== "";
  return /* @__PURE__ */ import_react39.default.createElement("section", { className: "vwb-flow", "aria-label": title }, /* @__PURE__ */ import_react39.default.createElement("div", { className: "vwb-flow-head" }, /* @__PURE__ */ import_react39.default.createElement("h3", { className: "vwb-flow-title" }, /* @__PURE__ */ import_react39.default.createElement(Icon, { name: "spark", size: 13 }), title), /* @__PURE__ */ import_react39.default.createElement("span", { className: "vwb-flow-sub" }, "按 05 → 08 → 09 顺序走；09 没过闸门，渲染会被挡住"), pipelineHash() ? /* @__PURE__ */ import_react39.default.createElement("a", { className: "vwb-flow-link", href: pipelineHash(), title: "打开这一期的「流水线」页，看 14 个工位" }, "去流水线看 14 个工位", /* @__PURE__ */ import_react39.default.createElement(Icon, { name: "right", size: 11 })) : null), /* @__PURE__ */ import_react39.default.createElement("ol", { className: "vwb-flow-steps" }, steps.map((step, index) => {
    const stepBusy = busyId === step.id;
    const actionLabel2 = stepBusy ? "执行中…" : step.actionLabel ?? (step.done ? "重跑" : "执行");
    return /* @__PURE__ */ import_react39.default.createElement(
      "li",
      {
        className: "vwb-flow-step",
        key: step.id,
        "data-done": step.done ? "true" : "false",
        "data-state": step.state ?? "todo",
        "data-stale": step.stale ? "true" : "false"
      },
      /* @__PURE__ */ import_react39.default.createElement(
        "span",
        {
          className: "vwb-flow-index",
          "aria-hidden": "true",
          title: step.done ? "这一步已经跑过" : "这一步还没跑"
        },
        step.done ? "✓" : index + 1
      ),
      /* @__PURE__ */ import_react39.default.createElement("div", { className: "vwb-flow-main" }, /* @__PURE__ */ import_react39.default.createElement("span", { className: "vwb-flow-step-title" }, step.title, step.done ? /* @__PURE__ */ import_react39.default.createElement("span", { className: "vwb-badge vwb-badge--ok" }, "已做") : null, step.stale ? /* @__PURE__ */ import_react39.default.createElement("span", { className: "vwb-badge vwb-badge--warn" }, "过期，需重跑") : null), step.hint ? /* @__PURE__ */ import_react39.default.createElement("span", { className: "vwb-flow-step-hint" }, step.hint) : null),
      /* @__PURE__ */ import_react39.default.createElement(
        "button",
        {
          type: "button",
          className: `vwb-btn vwb-btn--sm${step.done ? "" : " vwb-btn--primary"}${step.stale ? " vwb-btn--stale" : ""}`,
          "data-stale": step.stale ? "true" : "false",
          onClick: step.onClick,
          disabled: stepDisabled(step, busy),
          "aria-label": step.disabledHint || `${step.title}：${actionLabel2}`,
          title: step.disabledHint || step.hint || step.title
        },
        stepBusy ? /* @__PURE__ */ import_react39.default.createElement(Icon, { name: "refresh", size: 12, className: "vwb-spin" }) : null,
        actionLabel2
      )
    );
  })), note ? /* @__PURE__ */ import_react39.default.createElement("div", { className: "vwb-flow-note" }, note) : null);
}
function stepDisabled(step, busy) {
  return Boolean(step.disabled) || busy;
}

// client-src/pages/FinalPage.jsx
var PLACEHOLDER_MODE = "placeholder-subtitles";
var IMPORTED_MODE = "imported-run-video";
var FLOW_STEPS = [
  {
    id: "scaffold",
    title: "05 工程搭建",
    hint: "复制 TEMPLATE src 到项目 src/template，填 episode.json 与品牌资源"
  },
  {
    id: "compose",
    title: "08 画面合成",
    hint: "写 assets/tl-zh.json：把时间线、场景、字幕块合成可渲的工程"
  },
  {
    id: "sheet",
    title: "09 关键帧自查",
    hint: "抽 6 帧拼成一张图先看画面；没过这一步渲染会被闸门挡住"
  }
];
var DEFAULT_TEMPLATE_SRC = "E:\\AII-DeepSeek-Harness\\DS-Pose-Video-Worker\\workbench\\TEMPLATE\\src";
var DEFAULT_RUN_VIDEO = "assets/run-zh/video-only.mp4";
var MODE_LABEL = {
  "placeholder-subtitles": "占位画面（字幕）",
  "imported-run-video": "导入画面（渲染机 run）",
  "rendered-frames": "真实渲帧",
  "template-frames": "模板渲帧"
};
function messageOf15(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function validateCopyScenesLocally(copyLines, scenes) {
  const templateKeys = new Set(scenes.map((scene) => scene.key));
  const nameOf = new Map(scenes.map((scene) => [scene.key, scene.name]));
  const copyKeys = (Array.isArray(copyLines) ? copyLines : []).map((line) => String(line?.key ?? "")).filter(Boolean);
  const unknown = copyKeys.filter((key) => !templateKeys.has(key));
  const used = copyKeys.filter((key) => templateKeys.has(key));
  const ok = unknown.length === 0 && used.length > 0;
  if (ok) return { ok, message: "" };
  const describe = (key) => `${key}${nameOf.get(key) ? `（${nameOf.get(key)}）` : ""}`;
  const parts = [];
  parts.push("文案段落和模板对不上，模板渲染会出不了 3D 画面。");
  parts.push(`模板需要这些段落键：${scenes.map((scene) => describe(scene.key)).join("、")}`);
  if (copyKeys.length) parts.push(`你现在的文案键：${copyKeys.join("、")}`);
  if (unknown.length) {
    parts.push(
      `模板不认识的键：${unknown.join("、")}（请到「文案」页把它们改成模板段落键，或按模板新建项目）`
    );
  }
  if (used.length === 0) parts.push("至少要有 1 个段落键与模板一致才能渲 3D。");
  return { ok, message: parts.join("\n") };
}
function formatDuration(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return `${number.toFixed(1)}s`;
}
function formatMb2(bytes) {
  const number = Number(bytes);
  if (!Number.isFinite(number) || number <= 0) return "0.00 MB";
  return `${(number / 1024 / 1024).toFixed(2)} MB`;
}
function formatDb(value, unit) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return `${number.toFixed(1)} ${unit}`;
}
function formatCount(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number.toLocaleString("en-US");
}
function pickNumber(...values) {
  for (const value of values) {
    if (value === null || value === void 0 || value === "") continue;
    const number = Number(value);
    if (Number.isFinite(number)) return number;
  }
  return null;
}
function relFromUrl3(url) {
  const raw = String(url ?? "");
  if (raw === "" || !raw.includes("?")) return null;
  try {
    return new URLSearchParams(raw.slice(raw.indexOf("?") + 1)).get("rel");
  } catch {
    return null;
  }
}
var RECOMPOSED_STORE_PREFIX = "vwb-final-recomposed-dismissed:";
function recomposedKeyOf(slug, final) {
  return `${slug || "unknown"}:${final?.name || final?.file || "final"}:${final?.createdAt || ""}`;
}
function recomposedDismissed(key) {
  try {
    return window.sessionStorage.getItem(RECOMPOSED_STORE_PREFIX + key) === "1";
  } catch {
    return false;
  }
}
function markRecomposedDismissed(key) {
  try {
    window.sessionStorage.setItem(RECOMPOSED_STORE_PREFIX + key, "1");
  } catch {
  }
}
function finalRelPathOf(slug, final) {
  const file = String(final?.file || final?.name || "").replace(/^[\\/]+/, "");
  if (file === "") return "";
  const sub = /[\\/]/.test(file) ? file : `out/${file}`;
  return `projects/${slug}/${sub}`;
}
function FinalPageInner({ slug, pushToast, openMedia }) {
  const [loading, setLoading] = (0, import_react40.useState)(true);
  const [error, setError] = (0, import_react40.useState)("");
  const [bundle, setBundle] = (0, import_react40.useState)(null);
  const [videoBroken, setVideoBroken] = (0, import_react40.useState)(false);
  const [sheetBroken, setSheetBroken] = (0, import_react40.useState)(false);
  const [recomposedNote, setRecomposedNote] = (0, import_react40.useState)(null);
  const queueRef = (0, import_react40.useRef)(null);
  const [project, setProject] = (0, import_react40.useState)(null);
  const [srcPath, setSrcPath] = (0, import_react40.useState)(DEFAULT_TEMPLATE_SRC);
  const [videoRel, setVideoRel] = (0, import_react40.useState)(DEFAULT_RUN_VIDEO);
  const [timesText, setTimesText] = (0, import_react40.useState)("");
  const [flowBusy, setFlowBusy] = (0, import_react40.useState)("");
  const [flowError, setFlowError] = (0, import_react40.useState)("");
  const [sheetResult, setSheetResult] = (0, import_react40.useState)(null);
  const [sheetResultBroken, setSheetResultBroken] = (0, import_react40.useState)(false);
  const flowLockRef = (0, import_react40.useRef)("");
  const [templateBusy, setTemplateBusy] = (0, import_react40.useState)(false);
  const [templateError, setTemplateError] = (0, import_react40.useState)(null);
  const [templateJob, setTemplateJob] = (0, import_react40.useState)(null);
  const [queueNonce, setQueueNonce] = (0, import_react40.useState)(0);
  const templateLockRef = (0, import_react40.useRef)(false);
  const prevTimelineVersionRef = (0, import_react40.useRef)("");
  const load = (0, import_react40.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const next = await getFinal(slug);
        const finalDoc = next.final && typeof next.final === "object" ? next.final : { exists: false };
        setBundle({
          final: finalDoc,
          mix: next.mix && typeof next.mix === "object" ? next.mix : null,
          qc: next.qc && typeof next.qc === "object" ? next.qc : { exists: false },
          placeholder: next.placeholder === true
        });
        setVideoBroken(false);
        setSheetBroken(false);
        const timelineVersion = String(finalDoc.mix?.timelineVersion ?? finalDoc.timelineVersion ?? "");
        const previousTimelineVersion = prevTimelineVersionRef.current;
        prevTimelineVersionRef.current = timelineVersion;
        const versionChanged = previousTimelineVersion !== "" && timelineVersion !== "" && previousTimelineVersion !== timelineVersion;
        const reflowed = finalDoc.exists === true && (finalDoc.recomposed === true || versionChanged);
        if (reflowed) {
          const key = recomposedKeyOf(slug, finalDoc);
          if (!recomposedDismissed(key)) {
            setRecomposedNote({
              key,
              name: finalDoc.name || finalDoc.file || "",
              timelineVersion,
              versionChanged
            });
          }
        } else {
          setRecomposedNote(null);
        }
      } catch (cause) {
        if (silent) pushToast?.(`刷新成片数据失败：${messageOf15(cause)}`, "bad");
        else setError(messageOf15(cause));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [pushToast, slug]
  );
  const loadProject = (0, import_react40.useCallback)(async () => {
    if (!slug) return;
    try {
      const data = await getProject(slug);
      setProject(data?.project && typeof data.project === "object" ? data.project : null);
    } catch {
      setProject(null);
    }
  }, [slug]);
  (0, import_react40.useEffect)(() => {
    load();
  }, [load]);
  (0, import_react40.useEffect)(() => {
    loadProject();
  }, [loadProject]);
  const stageOf = (0, import_react40.useCallback)(
    (stageId) => {
      const stages = Array.isArray(project?.stages) ? project.stages : [];
      return stages.find((stage) => stage.id === stageId) ?? null;
    },
    [project]
  );
  const stageDone = (0, import_react40.useCallback)(
    (stageId) => stageOf(stageId)?.state === "done",
    [stageOf]
  );
  const sheetStage = stageOf("contact-sheet");
  const contactSheetKnown = Boolean(project);
  const contactSheetDone = contactSheetKnown ? sheetStage?.state === "done" : true;
  const renderBlocked = contactSheetKnown && !contactSheetDone;
  const staleStages = (0, import_react40.useMemo)(() => {
    const stages = Array.isArray(project?.stages) ? project.stages : [];
    return stages.filter((stage) => stage?.stale?.stale).map((stage) => ({
      id: stage.id,
      title: stage.title ?? stage.id,
      reason: String(stage.stale.reason ?? "")
    }));
  }, [project]);
  const staleById = (0, import_react40.useMemo)(
    () => new Map(staleStages.map((item) => [item.id, item])),
    [staleStages]
  );
  const staleReason = staleStages.find((item) => item.reason)?.reason ?? "";
  const goTimeline = (0, import_react40.useCallback)(() => {
    window.location.hash = `#/p/${encodeURIComponent(slug)}/timeline`;
  }, [slug]);
  const runFlowStep = (0, import_react40.useCallback)(
    async (stepId, options = {}) => {
      if (!slug) return;
      if (flowLockRef.current) {
        pushToast?.("上一步还在执行：等它跑完再点，别重复提交。", "info");
        return;
      }
      const mode = options.mode === "video" ? "video" : "template";
      const src = String(options.src ?? srcPath).trim();
      if (stepId !== "sheet" || mode === "template") {
        if (src === "") {
          setFlowError("先填 TEMPLATE src 路径（默认是 workbench\\TEMPLATE\\src）。");
          return;
        }
      }
      const video = String(options.video ?? videoRel).trim();
      if (stepId === "sheet" && mode === "video" && video === "") {
        setFlowError("从视频抽帧要填视频相对路径（默认 assets/run-zh/video-only.mp4）。");
        return;
      }
      const times = mode === "video" ? String(timesText).split(/[\s,，]+/).map((item) => Number(item)).filter((value) => Number.isFinite(value) && value >= 0) : [];
      flowLockRef.current = stepId;
      setFlowBusy(stepId);
      setFlowError("");
      try {
        if (stepId === "scaffold") {
          const data = await runScaffold(slug, { src });
          pushToast?.(`工程搭建完成：${data?.version ?? "新版本"}（从 ${src} 复制）。`, "ok");
        } else if (stepId === "compose") {
          const data = await runCompose(slug, { src });
          pushToast?.(
            `画面合成完成：${data?.version ?? "新版本"}，写了 ${Array.isArray(data?.manifest?.wrote) ? data.manifest.wrote.join("、") : "assets/tl-zh.json"}。`,
            "ok"
          );
        } else {
          const data = mode === "video" ? await runContactSheet(slug, { video, times }) : await runContactSheet(slug, { src, times });
          setSheetResult({ ...data, mode: data?.mode ?? mode, times: data?.times ?? times });
          setSheetResultBroken(false);
          pushToast?.(
            `关键帧自查完成：${(data?.times ?? times).length} 帧拼图已出，可以直接看画面了。`,
            "ok"
          );
        }
        await Promise.all([load({ silent: true }), loadProject()]);
      } catch (cause) {
        const message = messageOf15(cause);
        setFlowError(`${FLOW_STEPS.find((step) => step.id === stepId)?.title ?? stepId}失败：${message}`);
        pushToast?.(`执行失败：${message}`, "bad");
      } finally {
        flowLockRef.current = "";
        setFlowBusy("");
      }
    },
    [load, loadProject, pushToast, slug, srcPath, timesText, videoRel]
  );
  const runTemplateRender = (0, import_react40.useCallback)(async () => {
    if (!slug) return;
    if (templateLockRef.current) {
      pushToast?.("模板渲染正在提交：等这一下返回，别重复点（重复点不会多入队）。", "info");
      return;
    }
    if (renderBlocked) {
      setTemplateError({ title: "模板渲染没开始", message: "09 关键帧自查还没跑过：先做关键帧自查，再模板渲染。", status: null });
      pushToast?.("先做 09 关键帧自查，再模板渲染。", "info");
      return;
    }
    templateLockRef.current = true;
    setTemplateBusy(true);
    setTemplateError(null);
    try {
      const copyData = await getCopy(slug).catch(() => null);
      const tplData = await getTemplate(srcPath).catch(() => null);
      const scenes = Array.isArray(tplData?.scenes) ? tplData.scenes : [];
      if (scenes.length > 0) {
        const check = validateCopyScenesLocally(copyData?.copy?.lines ?? [], scenes);
        if (!check.ok) {
          setTemplateError({
            title: "模板渲染没开始：文案段落键和模板对不上",
            message: check.message,
            status: 400
          });
          pushToast?.("模板渲染被拦下：文案段落键和模板对不上，红条里有完整原因。", "bad");
          return;
        }
      }
      const data = await startTemplateRender(slug, { src: srcPath });
      const job = data?.job ?? null;
      setQueueNonce((value) => value + 1);
      if (data?.deduped === true) {
        setTemplateJob(job);
        pushToast?.("已在渲染中，已合并本次点击（不会重复入队）。", "info");
        return;
      }
      if (!job?.id) {
        setTemplateError({
          title: "模板渲染没入队",
          message: "服务端没有返回任务号：看下面「渲染队列」里有没有排进去。",
          status: null
        });
        return;
      }
      setTemplateJob(job);
      await load({ silent: true });
      pushToast?.(`模板渲染已入队：${job.label ?? `模板渲染 ${slug}`}。进度在下面「渲染队列」里看。`, "ok");
    } catch (cause) {
      const message = messageOf15(cause);
      const mismatch = cause?.status === 400;
      setTemplateError({
        title: mismatch ? "模板渲染没开始：文案段落键和模板对不上" : "模板渲染失败",
        message,
        status: cause?.status ?? null
      });
      pushToast?.(
        mismatch ? "模板渲染被拦下：文案段落键和模板对不上，红条里有完整原因。" : `模板渲染失败：${message}`,
        "bad"
      );
    } finally {
      templateLockRef.current = false;
      setTemplateBusy(false);
    }
  }, [load, pushToast, renderBlocked, slug, srcPath]);
  const templateRenderDisabled = templateBusy || renderBlocked || Boolean(flowBusy);
  const templateRenderTitle = renderBlocked ? "前置阶段没走完：先做关键帧自查（09）再模板渲染" : templateBusy ? "正在提交：等这一下返回" : flowBusy ? "三步流程还在跑：等它跑完再模板渲染" : "入队跑 CLI template-render：TEMPLATE 逐帧渲画面 + 烧我们自己的字幕，不需要导入 run 画面";
  const flowSteps = (0, import_react40.useMemo)(
    () => FLOW_STEPS.map((step) => ({
      id: step.id,
      title: step.title,
      hint: step.hint,
      state: stageOf(step.id === "sheet" ? "contact-sheet" : step.id)?.state ?? "todo",
      done: stageDone(step.id === "sheet" ? "contact-sheet" : step.id),
      // 上游改过 → 这一步过期，按钮高亮（W8 第二轮 B）。
      stale: staleById.has(step.id === "sheet" ? "contact-sheet" : step.id),
      busy: flowBusy === step.id,
      onClick: () => runFlowStep(step.id)
    })),
    [flowBusy, runFlowStep, stageOf, stageDone, staleById]
  );
  const handleJobDone = (0, import_react40.useCallback)(async () => {
    await load({ silent: true });
  }, [load]);
  const final = bundle?.final ?? { exists: false };
  const mix = bundle?.mix ?? null;
  const qc = bundle?.qc ?? { exists: false };
  const hasFinal = final.exists === true;
  const placeholder = hasFinal && (final.mode ? final.mode === PLACEHOLDER_MODE : bundle?.placeholder === true);
  const importedPicture = hasFinal && final.mode === IMPORTED_MODE;
  const finalPath = (0, import_react40.useMemo)(() => hasFinal ? finalRelPathOf(slug, final) : "", [final, hasFinal, slug]);
  const copyFinalPath = (0, import_react40.useCallback)(async () => {
    if (!finalPath) return;
    const ok = await copyText(finalPath);
    pushToast?.(
      ok ? `成片路径已复制：${finalPath}` : "复制失败，请手动选中路径文字复制。",
      ok ? "ok" : "warn"
    );
  }, [finalPath, pushToast]);
  const dismissRecomposed = (0, import_react40.useCallback)(() => {
    if (recomposedNote?.key) markRecomposedDismissed(recomposedNote.key);
    setRecomposedNote(null);
  }, [recomposedNote]);
  const lufs = pickNumber(final.mix?.lufs, mix?.lufs);
  const truePeak = pickNumber(final.mix?.truePeak, mix?.truePeak);
  const qcExists = qc.exists === true;
  const qcPassed = Number.isFinite(Number(qc.passed)) ? Number(qc.passed) : null;
  const qcTotal = Number.isFinite(Number(qc.total)) ? Number(qc.total) : null;
  const qcWarnings = Array.isArray(qc.warnings) ? qc.warnings.length : 0;
  const qcTone = !qcExists ? "todo" : qc.ok === true ? qcWarnings > 0 ? "warn" : "ok" : "bad";
  const qcText = qcExists && qcPassed !== null && qcTotal !== null ? `${qcPassed}/${qcTotal}` : "—";
  const qcNote = !qcExists ? "还没跑质检" : qc.ok !== true ? `${Array.isArray(qc.errors) ? qc.errors.length : 0} 项不合格` : qcWarnings > 0 ? `通过 · ${qcWarnings} 项提醒` : "全部通过";
  const sheetRel = (0, import_react40.useMemo)(() => relFromUrl3(final.contactSheetUrl), [final.contactSheetUrl]);
  const scrollToQueue = (0, import_react40.useCallback)(() => {
    const node = queueRef.current;
    if (node && typeof node.scrollIntoView === "function") {
      node.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    pushToast?.("下面的「渲染队列」里点「渲染成片」就会入队，跑完这里会自动刷新。", "info");
  }, [pushToast]);
  const openSheet = (0, import_react40.useCallback)(() => {
    const url = String(final.contactSheetUrl ?? "");
    if (sheetRel && typeof openMedia === "function") {
      openMedia({ project: slug, rel: sheetRel, kind: "image", title: "成片 6 帧抽图" });
      return;
    }
    if (url !== "" && !url.startsWith("data:")) {
      window.open(url, "_blank", "noopener,noreferrer");
    }
  }, [final.contactSheetUrl, openMedia, sheetRel, slug]);
  const canOpenSheet = Boolean(sheetRel) && typeof openMedia === "function";
  const sheetImageUrl = (0, import_react40.useMemo)(() => {
    if (!sheetResult) return "";
    if (sheetResult.sheetUrl) return String(sheetResult.sheetUrl);
    return sheetResult.sheet ? mediaUrl(slug, sheetResult.sheet) : "";
  }, [sheetResult, slug]);
  const sheetTimes = Array.isArray(sheetResult?.times) ? sheetResult.times : [];
  return /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-page vwb-final-page" }, /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react40.default.createElement("div", null, /* @__PURE__ */ import_react40.default.createElement("h2", { className: "vwb-page-title" }, "成片"), /* @__PURE__ */ import_react40.default.createElement("p", { className: "vwb-page-sub" }, loading ? `正在读取 ${slug} 的成片数据…` : hasFinal ? `成片 ${final.name || final.file || "—"} · 渲染于 ${final.createdAt || "—"} · 响度与 QC 都以这一版为准` : "这一期还没有成片：在下面的渲染队列里点「渲染成片」，跑完这里会自动刷新。")), /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: loading,
      "aria-label": "刷新成片数据"
    },
    /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "refresh", size: 13, className: loading ? "vwb-spin" : "" }),
    "刷新"
  ))), error ? /* @__PURE__ */ import_react40.default.createElement(
    ErrorPanel,
    {
      title: "成片数据没加载出来",
      message: error,
      onRetry: () => load(),
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react40.default.createElement(InlineSkeleton, { lines: 8 }) : /* @__PURE__ */ import_react40.default.createElement(import_react40.default.Fragment, null, recomposedNote ? /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-banner vwb-final-banner vwb-final-recomposed", role: "status" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "alert", size: 13 })), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-banner-text" }, "配音已更新，已按新配音重排画面（这次模板渲染用的是最新配音）。", "自动重排会压缩句间停顿", recomposedNote.timelineVersion ? `，时间线已写入新版本 ${recomposedNote.timelineVersion}` : "", "，所以成片时长会比配音总时长略短；音轨与画面时长已经对齐，可以直接重跑质检。"), recomposedNote.name ? /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-banner-note vwb-mono" }, recomposedNote.name) : null, /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-final-recomposed-dismiss",
      onClick: dismissRecomposed,
      "aria-label": "知道了，收起这条提示",
      title: "同一条成片只提示一次"
    },
    "知道了"
  )) : null, staleStages.length > 0 ? /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-banner vwb-final-banner vwb-final-stale", role: "status" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "alert", size: 13 })), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-banner-text" }, "上游改过，这步需要重跑：", /* @__PURE__ */ import_react40.default.createElement("strong", null, staleStages.map((item) => item.title).join("、")), staleReason ? `（原因：${staleReason}）` : "", "。重跑成功后过期标记会自动清掉。"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-stale-actions" }, staleById.has("timeline") ? /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-btn--stale",
      "data-stale": "true",
      onClick: goTimeline,
      "aria-label": "去时间线页按最新配音重建时间线",
      title: "时间线过期：先回时间线页「按配音重建」，再回来渲染"
    },
    "去时间线重建"
  ) : null, staleById.has("compose") ? /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-btn--stale",
      "data-stale": "true",
      onClick: () => runFlowStep("compose"),
      disabled: Boolean(flowBusy)
    },
    "重跑画面合成"
  ) : null, staleById.has("contact-sheet") ? /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-btn--stale",
      "data-stale": "true",
      onClick: () => runFlowStep("sheet"),
      disabled: Boolean(flowBusy)
    },
    "重跑关键帧自查"
  ) : null, staleById.has("render") || staleById.has("qc") || staleById.has("mux") ? /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-btn--primary vwb-btn--stale",
      "data-stale": "true",
      onClick: scrollToQueue,
      "aria-label": "滚到渲染队列，重跑渲染 / 质检"
    },
    "去重跑渲染 / 质检"
  ) : null)) : null, placeholder ? /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-banner vwb-final-banner", role: "status" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "alert", size: 13 })), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-banner-text" }, "当前是占位画面（深色底 + 逐句字幕），3D 素材到位后同一管线替换为真实渲帧。"), final.note ? /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-banner-note" }, final.note) : null) : null, importedPicture ? /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-banner vwb-banner--info vwb-final-banner", role: "status" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-banner-icon", "aria-hidden": "true" }, /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "spark", size: 13 })), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-banner-text" }, "画面来自渲染机 run（已导入），音轨是工作台自己的混音。")) : null, /* @__PURE__ */ import_react40.default.createElement("section", { className: "vwb-metrics", "aria-label": "成片指标" }, /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-label" }, "时长"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react40.default.createElement("strong", null, hasFinal ? formatDuration(final.durationSeconds) : "—")), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-unit" }, mix && mix.exists === true ? `音轨 ${formatDuration(mix.durationSeconds)} · ${mix.channels ?? 1} 声道` : "成片渲完后按时长自动量")), /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-label" }, "帧数 · fps"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react40.default.createElement("strong", null, hasFinal ? formatCount(final.frames) : "—"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-unit" }, "帧")), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-unit" }, final.fps ? `${final.fps} fps` : "—", final.width && final.height ? ` · ${final.width}×${final.height}` : "")), /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-label" }, "响度"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react40.default.createElement("strong", null, lufs === null ? "—" : formatDb(lufs, "LUFS"))), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-unit" }, "真峰 ", truePeak === null ? "—" : formatDb(truePeak, "dB"), mix && mix.exists === true && Number.isFinite(Number(mix.placed)) ? ` · 铺了 ${Number(mix.placed)} 段音频` : "")), /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-metric" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-label" }, "QC 通过数"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-value" }, /* @__PURE__ */ import_react40.default.createElement("strong", { "data-tone": qcTone === "todo" ? void 0 : qcTone }, qcText)), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-metric-unit" }, qcNote))), /* @__PURE__ */ import_react40.default.createElement("section", { className: "vwb-final-stage", "aria-label": "成片播放区" }, hasFinal && final.url && !videoBroken ? /* @__PURE__ */ import_react40.default.createElement(
    "video",
    {
      key: `${final.name ?? ""}-${final.createdAt ?? ""}`,
      className: "vwb-final-video",
      src: final.url,
      controls: true,
      preload: "metadata",
      playsInline: true,
      "aria-label": "成片播放器",
      onError: () => setVideoBroken(true)
    }
  ) : hasFinal ? /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-final-missing", role: "img", "aria-label": "成片预览不可用" }, /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "film", size: 22 }), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-missing-title" }, "预览不可用"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-missing-text" }, final.url ? "浏览器加载不了这个地址（演示数据里没有真实 mp4；正式环境是 /video-workbench/media 的字节流）。成片本身的数据和 QC 仍然可看。" : "成片记录里没有可播放的地址，只能看下面的指标与 QC。")) : /* @__PURE__ */ import_react40.default.createElement(
    EmptyState,
    {
      icon: "film",
      title: "还没渲染成片",
      text: "成片是「混音 → 字幕 → 编码 → 抽帧」一次跑完的产物。往下滚到渲染队列，点「渲染成片」就会入队，跑完这里自动刷新。",
      actions: /* @__PURE__ */ import_react40.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--primary",
          onClick: scrollToQueue,
          "aria-label": "去渲染队列"
        },
        /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "film", size: 13 }),
        "去渲染"
      )
    }
  )), hasFinal ? /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-final-meta", "aria-label": "成片文件信息" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-item vwb-final-meta-item--path" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-key" }, "成片路径"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-path" }, /* @__PURE__ */ import_react40.default.createElement("code", { className: "vwb-mono", title: finalPath || "—" }, finalPath || "—"), /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-final-copy",
      onClick: copyFinalPath,
      disabled: finalPath === "",
      "aria-label": "复制成片完整路径",
      title: "复制 projects/<slug>/out/<文件名> 到剪贴板"
    },
    /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "copy", size: 12 }),
    "复制路径"
  ))), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-item" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-key" }, "大小"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-mono" }, formatMb2(final.sizeBytes))), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-item" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-key" }, "模式"), /* @__PURE__ */ import_react40.default.createElement("span", null, MODE_LABEL[final.mode] ?? final.mode ?? "—")), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-item" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-key" }, "渲染时间"), /* @__PURE__ */ import_react40.default.createElement("span", null, final.createdAt || "—")), mix && mix.exists === true && mix.stale === true ? /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-item vwb-final-meta-item--warn" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-meta-key" }, "提醒"), /* @__PURE__ */ import_react40.default.createElement("span", null, "混音比当前时间线旧，建议先「只混音」再渲染")) : null) : null, /* @__PURE__ */ import_react40.default.createElement(QcTable, { qc }), /* @__PURE__ */ import_react40.default.createElement("section", { className: "vwb-panel vwb-final-sheet", "aria-label": "6 帧抽图" }, /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react40.default.createElement("h3", { className: "vwb-panel-title" }, "6 帧抽图", /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-panel-count" }, final.contactSheet ? "关键帧自查" : "还没有抽帧图")), /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: openSheet,
      disabled: !canOpenSheet,
      "aria-label": "在右栏放大查看 6 帧抽图",
      title: canOpenSheet ? "在右栏「媒体预览」里看大图" : "演示数据没有真实 jpg；正式环境里会打开右栏大图"
    },
    "放大查看"
  )), final.contactSheetUrl && !sheetBroken ? /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-final-sheet-open",
      onClick: openSheet,
      disabled: !canOpenSheet,
      "aria-label": "点开 6 帧抽图看大图（右栏媒体预览）",
      title: canOpenSheet ? "在右栏「媒体预览」里看大图" : "演示数据没有真实 jpg；正式环境里会打开右栏大图"
    },
    /* @__PURE__ */ import_react40.default.createElement(
      "img",
      {
        className: "vwb-final-sheet-img",
        src: final.contactSheetUrl,
        alt: "成片 6 帧抽图（开头 / 三个动作 / 错误示范 / 收尾）",
        loading: "lazy",
        onError: () => setSheetBroken(true)
      }
    )
  ) : /* @__PURE__ */ import_react40.default.createElement(
    "div",
    {
      className: "vwb-final-missing vwb-final-missing--sheet",
      role: "img",
      "aria-label": hasFinal ? "6 帧抽图预览不可用" : "还没有抽帧图"
    },
    /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "film", size: 20 }),
    /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-missing-title" }, hasFinal ? "预览不可用" : "还没有抽帧图"),
    /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-final-missing-text" }, hasFinal ? "演示数据里没有真实 jpg；正式环境里这里是 out/check/*-frames.jpg 的 6 帧拼图。" : "成片渲完后会自动抽 6 张关键帧拼成一张图，用来在整片交付前抽查画面。")
  ), /* @__PURE__ */ import_react40.default.createElement("p", { className: "vwb-final-sheet-note" }, "一张图 6 帧：开头钩子 / 三个动作 / 错误示范 / 收尾，用来在整片渲完前抽查画面。")), /* @__PURE__ */ import_react40.default.createElement("section", { className: "vwb-panel vwb-render-flow", "aria-label": "渲染前置" }, /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react40.default.createElement("h3", { className: "vwb-panel-title" }, "渲染前置", /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-panel-count" }, "05 工程搭建 → 08 画面合成 → 09 关键帧自查")), /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: loadProject,
      disabled: Boolean(flowBusy),
      "aria-label": "重新读取三步的阶段状态",
      title: "重新读 GET /projects/<slug>，按阶段状态刷新 ✓"
    },
    /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "refresh", size: 12, className: flowBusy ? "vwb-spin" : "" }),
    "刷新阶段"
  )), /* @__PURE__ */ import_react40.default.createElement(
    Field,
    {
      id: "vwb-template-src",
      label: "TEMPLATE src",
      hint: "默认用 workbench 的模板 src；EP.05 的 3D 资产到位后，改成本期自己的 src 再跑 08 / 09。"
    },
    /* @__PURE__ */ import_react40.default.createElement(
      "input",
      {
        id: "vwb-template-src",
        className: "vwb-input vwb-input--mono",
        type: "text",
        value: srcPath,
        onChange: (event) => setSrcPath(event.target.value),
        placeholder: DEFAULT_TEMPLATE_SRC,
        autoComplete: "off",
        spellCheck: false,
        disabled: Boolean(flowBusy)
      }
    )
  ), /* @__PURE__ */ import_react40.default.createElement(StageFlowBar, { steps: flowSteps, busyId: flowBusy }), /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-flowsheet-extra" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-flowsheet-label" }, "或从已导入的 run 视频抽帧："), /* @__PURE__ */ import_react40.default.createElement(
    "input",
    {
      className: "vwb-input vwb-input--mono vwb-flowsheet-video",
      type: "text",
      value: videoRel,
      onChange: (event) => setVideoRel(event.target.value),
      placeholder: DEFAULT_RUN_VIDEO,
      "aria-label": "已导入视频的相对路径",
      autoComplete: "off",
      spellCheck: false,
      disabled: Boolean(flowBusy)
    }
  ), /* @__PURE__ */ import_react40.default.createElement(
    "input",
    {
      className: "vwb-input vwb-input--mono vwb-flowsheet-times",
      type: "text",
      value: timesText,
      onChange: (event) => setTimesText(event.target.value),
      placeholder: "时间点秒，留空=自动 6 帧",
      "aria-label": "抽帧时间点（秒，逗号分隔，留空自动）",
      autoComplete: "off",
      spellCheck: false,
      disabled: Boolean(flowBusy)
    }
  ), /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => runFlowStep("sheet", { mode: "video" }),
      disabled: Boolean(flowBusy),
      "aria-label": "从已导入的 run 视频抽 6 帧做关键帧自查",
      title: "传 { video, times } 抽帧：不用等模板工程，直接看已导入画面"
    },
    flowBusy === "sheet" ? /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "refresh", size: 12, className: "vwb-spin" }) : null,
    "从视频抽帧"
  )), flowError ? /* @__PURE__ */ import_react40.default.createElement("p", { className: "vwb-queue-error", role: "alert" }, flowError) : null, sheetResult ? /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-flowsheet-result", role: "status" }, sheetImageUrl !== "" && !sheetResultBroken ? /* @__PURE__ */ import_react40.default.createElement(
    "img",
    {
      className: "vwb-flowsheet-img",
      src: sheetImageUrl,
      alt: "关键帧自查拼图",
      loading: "lazy",
      onError: () => setSheetResultBroken(true)
    }
  ) : /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-flowsheet-missing", role: "img", "aria-label": "关键帧拼图预览不可用" }, /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "film", size: 18 }), /* @__PURE__ */ import_react40.default.createElement("span", null, sheetImageUrl === "" ? "拼图地址为空" : "预览不可用")), /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-flowsheet-meta" }, /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-flowsheet-title" }, "关键帧自查 · ", sheetResult.version ?? "新版本", " ·", " ", sheetResult.mode === "from-video" ? "从视频抽帧" : "模板抽帧"), /* @__PURE__ */ import_react40.default.createElement("span", null, "时间点（", sheetTimes.length, " 帧）：", sheetTimes.length > 0 ? sheetTimes.map((time) => `${time}s`).join(" / ") : "—"), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-mono" }, sheetResult.sheet || "—"))) : null), /* @__PURE__ */ import_react40.default.createElement("section", { className: "vwb-panel vwb-template-render", "aria-label": "模板渲染" }, /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-panel-head" }, /* @__PURE__ */ import_react40.default.createElement("h3", { className: "vwb-panel-title" }, "模板渲染（自己渲画面）", /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-panel-count" }, "TEMPLATE 逐帧 → 成片")), /* @__PURE__ */ import_react40.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm vwb-btn--primary",
      "data-stale": staleById.has("render") ? "true" : "false",
      onClick: runTemplateRender,
      disabled: templateRenderDisabled,
      "aria-label": "模板渲染成片（用 TEMPLATE 逐帧渲画面 + 烧字幕，入队）",
      title: staleById.has("render") ? "render 阶段过期（上游改过）：这版模板渲染重跑后才会清掉过期标记" : templateRenderTitle
    },
    templateBusy ? /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "refresh", size: 12, className: "vwb-spin" }) : /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "film", size: 12 }),
    templateBusy ? "入队中…" : "模板渲染成片"
  )), /* @__PURE__ */ import_react40.default.createElement("p", { className: "vwb-template-render-note" }, "用 TEMPLATE 逐帧渲画面 + 烧我们自己的字幕（等同 CLI", " ", /* @__PURE__ */ import_react40.default.createElement("code", null, "render --picture template"), "），不需要导入 run 画面。前置：09 关键帧自查完成。"), templateJob ? /* @__PURE__ */ import_react40.default.createElement("p", { className: "vwb-template-render-job", role: "status" }, /* @__PURE__ */ import_react40.default.createElement("strong", null, "已入队：", templateJob.label ?? `模板渲染 ${slug}`), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-mono" }, templateJob.id), /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-muted" }, "实时状态与进度以下面「渲染队列」为准：队列每 2 秒自动刷新，跑完本页自动刷新成片。")) : null, templateError ? /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-template-error", role: "alert" }, /* @__PURE__ */ import_react40.default.createElement("div", { className: "vwb-template-error-head" }, /* @__PURE__ */ import_react40.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react40.default.createElement("strong", null, templateError.title), templateError.status ? /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-chip vwb-mono" }, "HTTP ", templateError.status) : null), /* @__PURE__ */ import_react40.default.createElement("details", { className: "vwb-template-error-detail", open: true }, /* @__PURE__ */ import_react40.default.createElement("summary", null, "完整原因（", templateError.message.split("\n").length, " 行）", /* @__PURE__ */ import_react40.default.createElement("span", { className: "vwb-muted" }, " · 点开/收起")), /* @__PURE__ */ import_react40.default.createElement("pre", { className: "vwb-template-error-text" }, templateError.message))) : null), /* @__PURE__ */ import_react40.default.createElement("div", { ref: queueRef }, /* @__PURE__ */ import_react40.default.createElement(
    RenderQueuePanel,
    {
      key: `queue-${queueNonce}`,
      slug,
      pushToast,
      onJobDone: handleJobDone,
      canQc: hasFinal,
      renderBlocked,
      staleStages: staleStages.map((item) => item.id),
      renderBlockedHint: contactSheetKnown ? `09 关键帧自查 ${sheetStage?.stateLabel ?? "待定"}` : "",
      onFixRender: () => runFlowStep("sheet"),
      fixingRender: flowBusy === "sheet"
    }
  ))));
}
function FinalPage(props) {
  return /* @__PURE__ */ import_react40.default.createElement(ErrorBoundary, { label: "成片" }, /* @__PURE__ */ import_react40.default.createElement(FinalPageInner, { ...props }));
}

// client-src/pages/VersionsPage.jsx
var import_react41 = __toESM(require("react"), 1);
var PRUNE_KEEP_MIN = 1;
var PRUNE_KEEP_MAX = 20;
var DEFAULT_KEEP = 3;
var HISTORY_LABEL = { prune: "清理" };
var HISTORY_TONE = { prune: "warn" };
function messageOf16(cause) {
  return cause instanceof Error ? cause.message : String(cause);
}
function formatMb3(bytes) {
  const number = Number(bytes);
  if (!Number.isFinite(number) || number <= 0) return "0.00 MB";
  return `${(number / 1024 / 1024).toFixed(2)} MB`;
}
function formatCreatedAt(value) {
  const raw = String(value ?? "").trim();
  if (raw === "") return "—";
  if (!/^\d{4}-\d{2}-\d{2}T/.test(raw)) return raw;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return raw;
  const shifted = new Date(date.getTime() + 8 * 60 * 60 * 1e3);
  const pad = (number) => String(number).padStart(2, "0");
  return `${shifted.getUTCFullYear()}-${pad(shifted.getUTCMonth() + 1)}-${pad(shifted.getUTCDate())} ${pad(shifted.getUTCHours())}:${pad(shifted.getUTCMinutes())}`;
}
function sortVersions(versions) {
  return [...versions].sort((a, b) => String(b?.id ?? "").localeCompare(String(a?.id ?? "")));
}
function VersionsPageInner({ slug, pushToast }) {
  const [loading, setLoading] = (0, import_react41.useState)(true);
  const [error, setError] = (0, import_react41.useState)("");
  const [data, setData] = (0, import_react41.useState)(null);
  const [selectedId, setSelectedId] = (0, import_react41.useState)("");
  const [expanded, setExpanded] = (0, import_react41.useState)({});
  const [switching, setSwitching] = (0, import_react41.useState)("");
  const load = (0, import_react41.useCallback)(
    async ({ silent = false } = {}) => {
      if (!slug) return;
      if (!silent) setLoading(true);
      setError("");
      try {
        const next = await getVersions(slug);
        setData({
          stages: Array.isArray(next.stages) ? next.stages : [],
          history: Array.isArray(next.history) ? next.history : []
        });
      } catch (cause) {
        if (silent) pushToast?.(`刷新版本失败：${messageOf16(cause)}`, "bad");
        else setError(messageOf16(cause));
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [pushToast, slug]
  );
  (0, import_react41.useEffect)(() => {
    load();
  }, [load]);
  const stages = (0, import_react41.useMemo)(
    () => (data?.stages ?? []).filter(
      (stage) => Array.isArray(stage.versions) && stage.versions.length > 0
    ),
    [data]
  );
  const history = data?.history ?? [];
  (0, import_react41.useEffect)(() => {
    if (stages.length === 0) {
      if (selectedId !== "") setSelectedId("");
      return;
    }
    if (!stages.some((stage) => stage.id === selectedId)) setSelectedId(stages[0].id);
  }, [selectedId, stages]);
  const selected = stages.find((stage) => stage.id === selectedId) ?? stages[0] ?? null;
  const versions = (0, import_react41.useMemo)(
    () => selected ? sortVersions(selected.versions ?? []) : [],
    [selected]
  );
  const toggleExpanded = (0, import_react41.useCallback)((key) => {
    setExpanded((current) => ({ ...current, [key]: !current[key] }));
  }, []);
  const setCurrent = (0, import_react41.useCallback)(
    async (stage, version) => {
      if (!slug || switching) return;
      setSwitching(version.id);
      try {
        await setCurrentVersion(slug, stage.id, version.id);
        pushToast?.(
          `已把「${stage.title}」的当前版本切到 ${version.id}（旧版本不删不改，只挪指针）。`,
          "ok"
        );
        await load({ silent: true });
      } catch (cause) {
        pushToast?.(`切当前版本失败：${messageOf16(cause)}`, "bad");
      } finally {
        setSwitching("");
      }
    },
    [load, pushToast, slug, switching]
  );
  const [pruneOpen, setPruneOpen] = (0, import_react41.useState)(false);
  const [keep, setKeep] = (0, import_react41.useState)(DEFAULT_KEEP);
  const [preview, setPreview] = (0, import_react41.useState)(null);
  const [previewing, setPreviewing] = (0, import_react41.useState)(false);
  const [pruning, setPruning] = (0, import_react41.useState)(false);
  const [pruneError, setPruneError] = (0, import_react41.useState)("");
  const openPrune = (0, import_react41.useCallback)(() => {
    setKeep(DEFAULT_KEEP);
    setPreview(null);
    setPruneError("");
    setPruneOpen(true);
  }, []);
  const closePrune = (0, import_react41.useCallback)(() => {
    if (previewing || pruning) return;
    setPruneOpen(false);
    setPruneError("");
  }, [previewing, pruning]);
  const changeKeep = (0, import_react41.useCallback)((raw) => {
    const parsed = Number.parseInt(String(raw ?? ""), 10);
    const next = Number.isFinite(parsed) ? Math.min(PRUNE_KEEP_MAX, Math.max(PRUNE_KEEP_MIN, parsed)) : PRUNE_KEEP_MIN;
    setKeep(next);
    setPreview(null);
    setPruneError("");
  }, []);
  const previewPrune = (0, import_react41.useCallback)(async () => {
    if (!slug || previewing || pruning) return;
    setPreviewing(true);
    setPruneError("");
    try {
      const data2 = await pruneVersions(slug, { keep });
      const plan = data2?.plan ?? null;
      if (!plan || !Array.isArray(plan.stages)) throw new Error("服务端没有返回清理计划。");
      setPreview({ plan, keep });
    } catch (cause) {
      setPreview(null);
      setPruneError(messageOf16(cause));
    } finally {
      setPreviewing(false);
    }
  }, [keep, previewing, pruning, slug]);
  const previewed = Boolean(preview && preview.keep === keep && preview.plan?.dryRun === true);
  const removable = previewed ? Number(preview.plan?.removedTotal) || 0 : 0;
  const canConfirm = previewed && removable > 0 && !previewing && !pruning;
  const confirmHint2 = !previewed ? "先点「先看会删什么」，看过清单才能确认删除" : removable === 0 ? "所有阶段都在保留范围内，没有要删的版本" : "删除后不可恢复，请先核对上面的清单";
  const confirmPrune = (0, import_react41.useCallback)(async () => {
    if (!canConfirm) return;
    setPruning(true);
    setPruneError("");
    try {
      const data2 = await pruneVersions(slug, { keep, confirm: true });
      const removedTotal = Number(data2?.plan?.removedTotal) || 0;
      const next = data2?.versions ?? null;
      if (next) {
        setData({
          stages: Array.isArray(next.stages) ? next.stages : [],
          history: Array.isArray(next.history) ? next.history : []
        });
      }
      setPruneOpen(false);
      setPreview(null);
      pushToast?.(`已清理 ${removedTotal} 个旧版本`, "ok");
      await load({ silent: true });
    } catch (cause) {
      setPruneError(messageOf16(cause));
      pushToast?.(`清理旧版本失败：${messageOf16(cause)}`, "bad");
    } finally {
      setPruning(false);
    }
  }, [canConfirm, keep, load, pushToast, slug]);
  return /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-page vwb-ver-page" }, /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react41.default.createElement("div", null, /* @__PURE__ */ import_react41.default.createElement("h2", { className: "vwb-page-title" }, "版本历史"), /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-page-sub" }, loading ? `正在读取 ${slug} 的版本…` : stages.length > 0 ? `${stages.length} 个阶段有版本 · 最近操作 ${history.length} 条 · 版本永不覆盖，只是把「当前」指针挪过去` : "版本按阶段留档：每次产出都是新版本目录，旧版本不删不改。")), /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react41.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: openPrune,
      disabled: loading || Boolean(error),
      "aria-label": "清理旧版本（先预览将删除的版本目录）",
      title: "保留每个阶段当前版本 + 最近 N 个，其余版本目录永久删除；先预览再确认"
    },
    /* @__PURE__ */ import_react41.default.createElement(Icon, { name: "alert", size: 13 }),
    "清理旧版本…"
  ), /* @__PURE__ */ import_react41.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--sm",
      onClick: () => load({ silent: true }),
      disabled: loading,
      "aria-label": "刷新版本历史"
    },
    /* @__PURE__ */ import_react41.default.createElement(Icon, { name: "refresh", size: 13, className: loading ? "vwb-spin" : "" }),
    "刷新"
  ))), error ? /* @__PURE__ */ import_react41.default.createElement(
    ErrorPanel,
    {
      title: "版本数据没加载出来",
      message: error,
      onRetry: () => load(),
      retryLabel: "重新加载"
    }
  ) : loading ? /* @__PURE__ */ import_react41.default.createElement(InlineSkeleton, { lines: 8 }) : stages.length === 0 ? /* @__PURE__ */ import_react41.default.createElement(
    EmptyState,
    {
      icon: "inbox",
      title: "这个项目还没有任何版本",
      text: "阶段第一次产出时才会建 v001。先去「文案」「配音」「时间线」里跑一次，回来后这里就有版本可翻了。"
    }
  ) : /* @__PURE__ */ import_react41.default.createElement(import_react41.default.Fragment, null, /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-ver-layout" }, /* @__PURE__ */ import_react41.default.createElement("nav", { className: "vwb-ver-stages", "aria-label": "有版本的阶段" }, stages.map((stage) => {
    const active = stage.id === selected?.id;
    const count = stage.versions?.length ?? 0;
    return /* @__PURE__ */ import_react41.default.createElement(
      "button",
      {
        key: stage.id,
        type: "button",
        className: "vwb-ver-stage",
        "data-active": active ? "true" : "false",
        "aria-current": active ? "true" : void 0,
        onClick: () => setSelectedId(stage.id),
        "aria-label": `查看「${stage.title}」的版本（当前 ${stage.current || "无"}，共 ${count} 个）`
      },
      /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-ver-stage-head" }, /* @__PURE__ */ import_react41.default.createElement("strong", { className: "vwb-ver-stage-title" }, stage.title), /* @__PURE__ */ import_react41.default.createElement(
        "span",
        {
          className: "vwb-pill",
          "data-tone": STATE_TONE[stage.state] ?? "todo",
          title: `阶段状态：${stage.stateLabel ?? stage.state ?? "未知"}`
        },
        /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-pill-dot", "aria-hidden": "true" }),
        stage.stateLabel ?? stage.state ?? "未知"
      )),
      /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-ver-stage-meta" }, "当前 ", /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-mono" }, stage.current || "—"), /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-ver-sep", "aria-hidden": "true" }, "·"), count, " 个版本", stage.gate ? /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-ver-stage-gate" }, "开哥确认点") : null)
    );
  })), /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-ver-main", "aria-label": "版本列表" }, selected ? /* @__PURE__ */ import_react41.default.createElement(import_react41.default.Fragment, null, /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-ver-main-head" }, /* @__PURE__ */ import_react41.default.createElement("h3", { className: "vwb-ver-main-title" }, selected.title, " 的版本", /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-panel-count" }, "当前 ", selected.current || "—", " · 共 ", versions.length, " 个"))), /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-ver-scroll" }, /* @__PURE__ */ import_react41.default.createElement("table", { className: "vwb-ver-table" }, /* @__PURE__ */ import_react41.default.createElement("thead", null, /* @__PURE__ */ import_react41.default.createElement("tr", null, /* @__PURE__ */ import_react41.default.createElement("th", { scope: "col" }, "版本"), /* @__PURE__ */ import_react41.default.createElement("th", { scope: "col" }, "创建时间"), /* @__PURE__ */ import_react41.default.createElement("th", { scope: "col" }, "备注"), /* @__PURE__ */ import_react41.default.createElement("th", { scope: "col" }, "文件数"), /* @__PURE__ */ import_react41.default.createElement("th", { scope: "col" }, "大小"), /* @__PURE__ */ import_react41.default.createElement("th", { scope: "col" }, "操作"))), /* @__PURE__ */ import_react41.default.createElement("tbody", null, versions.map((version) => {
    const key = `${selected.id}:${version.id}`;
    const open = Boolean(expanded[key]);
    const isCurrent = version.current === true || selected.current === version.id;
    return /* @__PURE__ */ import_react41.default.createElement(import_react41.Fragment, { key }, /* @__PURE__ */ import_react41.default.createElement(
      "tr",
      {
        className: "vwb-ver-row",
        "data-current": isCurrent ? "true" : "false"
      },
      /* @__PURE__ */ import_react41.default.createElement("td", { className: "vwb-ver-idcell" }, /* @__PURE__ */ import_react41.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-ver-id vwb-mono",
          onClick: () => toggleExpanded(key),
          "aria-expanded": open ? "true" : "false",
          "aria-label": `${version.id} ${open ? "收起" : "展开"}文件计数`,
          title: "展开这个版本的文件计数（报告里没有逐文件名）"
        },
        version.id
      ), isCurrent ? /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-badge vwb-badge--ok" }, "当前") : null),
      /* @__PURE__ */ import_react41.default.createElement("td", { className: "vwb-ver-time", title: version.createdAt || "" }, formatCreatedAt(version.createdAt)),
      /* @__PURE__ */ import_react41.default.createElement("td", { className: "vwb-ver-note" }, version.note || "（无备注）"),
      /* @__PURE__ */ import_react41.default.createElement("td", { className: "vwb-ver-num" }, version.files ?? 0),
      /* @__PURE__ */ import_react41.default.createElement(
        "td",
        {
          className: "vwb-ver-num",
          title: `${Number(version.bytes) || 0} 字节`
        },
        formatMb3(version.bytes)
      ),
      /* @__PURE__ */ import_react41.default.createElement("td", { className: "vwb-ver-action" }, isCurrent ? /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-ver-current-note" }, "当前版本") : /* @__PURE__ */ import_react41.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: () => setCurrent(selected, version),
          disabled: Boolean(switching),
          "aria-label": `把「${selected.title}」的当前版本设为 ${version.id}`,
          title: "只挪指针：不复制、不删除任何版本"
        },
        switching === version.id ? "切换中…" : "设为当前"
      ))
    ), open ? /* @__PURE__ */ import_react41.default.createElement("tr", { className: "vwb-ver-detail" }, /* @__PURE__ */ import_react41.default.createElement("td", { colSpan: 6 }, "这个版本共 ", version.files ?? 0, " 个文件，合计", " ", formatMb3(version.bytes), "。版本报告里只有文件数与字节数， 没有逐文件名清单。")) : null);
  }))))) : /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-muted" }, "左边选一个阶段看版本。"))), /* @__PURE__ */ import_react41.default.createElement("section", { className: "vwb-history", "aria-label": "最近操作" }, /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-history-head" }, /* @__PURE__ */ import_react41.default.createElement("h3", { className: "vwb-history-title" }, "最近操作"), /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-history-count" }, history.length > 0 ? `最近 ${history.length} 条` : "暂无记录")), history.length === 0 ? /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-muted vwb-ver-hist-empty" }, "还没有操作记录。通过 / 退回 / 执行 / 播种都会写进这里，能回看谁在什么时候改了哪一版。") : /* @__PURE__ */ import_react41.default.createElement("ol", { className: "vwb-hist-list" }, history.map((entry, index) => {
    const stage = stages.find((item) => item.id === entry.stage) ?? null;
    const label = HISTORY_LABEL[entry.action] ?? actionLabel(entry.action);
    const tone = HISTORY_TONE[entry.action] ?? actionTone(entry.action);
    return /* @__PURE__ */ import_react41.default.createElement("li", { className: "vwb-hist-item", key: `${entry.at ?? ""}-${index}` }, /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-hist-dot", "data-tone": tone, "aria-hidden": "true" }), /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-hist-body" }, /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-hist-line" }, /* @__PURE__ */ import_react41.default.createElement("strong", null, label), /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-muted" }, stage ? stage.title : /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-mono" }, entry.stage || "项目"), entry.version ? ` · ${entry.version}` : ""), entry.by ? /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-by" }, entry.by) : null), entry.note ? /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-hist-note" }, entry.note) : null), /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-hist-time" }, entry.atLabel || entry.at || "—"));
  })))), pruneOpen ? /* @__PURE__ */ import_react41.default.createElement(
    Modal,
    {
      title: "清理旧版本",
      description: /* @__PURE__ */ import_react41.default.createElement(import_react41.default.Fragment, null, "保留每个阶段", /* @__PURE__ */ import_react41.default.createElement("strong", null, "当前版本 + 最近 ", keep, " 个"), "，其余版本目录会被", /* @__PURE__ */ import_react41.default.createElement("strong", null, "永久删除"), "（不可恢复）。"),
      onClose: closePrune,
      busy: previewing || pruning,
      footer: /* @__PURE__ */ import_react41.default.createElement(import_react41.default.Fragment, null, /* @__PURE__ */ import_react41.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: closePrune,
          disabled: previewing || pruning
        },
        "关闭"
      ), /* @__PURE__ */ import_react41.default.createElement(
        "button",
        {
          type: "button",
          className: "vwb-btn vwb-btn--sm",
          onClick: previewPrune,
          disabled: previewing || pruning,
          "data-autofocus": true,
          "aria-label": `预览保留 ${keep} 个时会删除哪些版本`
        },
        previewing ? "正在扫描…" : "先看会删什么"
      ), /* @__PURE__ */ import_react41.default.createElement(
        "button",
        {
          type: "button",
          className: `vwb-btn vwb-btn--sm${canConfirm ? " vwb-btn--danger" : ""}`,
          onClick: confirmPrune,
          disabled: !canConfirm,
          title: confirmHint2,
          "aria-label": canConfirm ? `确认删除预览里的 ${removable} 个旧版本（不可恢复）` : `确认删除（${confirmHint2}）`
        },
        pruning ? "删除中…" : "确认删除"
      ))
    },
    /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-prune-form" }, /* @__PURE__ */ import_react41.default.createElement("label", { className: "vwb-field-label", htmlFor: "vwb-prune-keep" }, "保留最近"), /* @__PURE__ */ import_react41.default.createElement(
      "input",
      {
        id: "vwb-prune-keep",
        className: "vwb-input vwb-prune-keep",
        type: "number",
        inputMode: "numeric",
        min: PRUNE_KEEP_MIN,
        max: PRUNE_KEEP_MAX,
        step: 1,
        value: keep,
        disabled: previewing || pruning,
        onChange: (event) => changeKeep(event.target.value)
      }
    ), /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-prune-unit" }, "个")),
    /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-field-hint" }, "范围 ", PRUNE_KEEP_MIN, "–", PRUNE_KEEP_MAX, "；每个阶段的当前版本永远保留，不受 N 影响。 改了 N 就要重新预览一次。"),
    previewed ? /* @__PURE__ */ import_react41.default.createElement("div", { className: "vwb-prune-plan", "aria-label": "清理预览" }, /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-prune-plan-head" }, removable > 0 ? `将删除 ${removable} 个版本目录（预览，还没有删任何东西）` : "没有需要清理的版本：所有阶段都在保留范围内"), /* @__PURE__ */ import_react41.default.createElement("ul", { className: "vwb-prune-stages" }, (preview.plan.stages ?? []).map((planStage) => {
      const title = stages.find((item) => item.id === planStage.stage)?.title ?? planStage.stage;
      const removed = Array.isArray(planStage.removed) ? planStage.removed : [];
      return /* @__PURE__ */ import_react41.default.createElement(
        "li",
        {
          className: "vwb-prune-stage",
          key: planStage.stage,
          "data-tone": removed.length > 0 ? "bad" : "ok"
        },
        /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-prune-stage-title" }, title),
        removed.length > 0 ? /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-prune-stage-del" }, "将删除 ", /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-mono" }, removed.join("、")), "（共", " ", removed.length, " 个）") : /* @__PURE__ */ import_react41.default.createElement("span", { className: "vwb-prune-stage-none" }, "无需清理")
      );
    })), /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-prune-note" }, "预览口径：保留脚本按版本号排序的最近 ", preview.keep, " 个 + 当前版本；删除的是 stages/<阶段>/v00x 目录本身。确认前不会动任何文件。")) : /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-note-box" }, "还没预览。先点「先看会删什么」列出每个阶段将删除的版本号，核对完「确认删除」才可点。"),
    pruneError ? /* @__PURE__ */ import_react41.default.createElement("p", { className: "vwb-dialog-error", role: "alert" }, pruneError) : null
  ) : null);
}
function VersionsPage(props) {
  return /* @__PURE__ */ import_react41.default.createElement(ErrorBoundary, { label: "版本历史" }, /* @__PURE__ */ import_react41.default.createElement(VersionsPageInner, { ...props }));
}

// client-src/pages/SettingsPage.jsx
var import_react42 = __toESM(require("react"), 1);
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
  const uid = (0, import_react42.useId)();
  const [form, setForm] = (0, import_react42.useState)(null);
  const [baseline, setBaseline] = (0, import_react42.useState)(null);
  const [loading, setLoading] = (0, import_react42.useState)(true);
  const [loadError, setLoadError] = (0, import_react42.useState)("");
  const [showErrors, setShowErrors] = (0, import_react42.useState)(false);
  const [saving, setSaving] = (0, import_react42.useState)(false);
  const [saveError, setSaveError] = (0, import_react42.useState)("");
  const [doctor, setDoctor] = (0, import_react42.useState)({ status: "idle", checks: [], error: "" });
  const load = (0, import_react42.useCallback)(async () => {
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
  (0, import_react42.useEffect)(() => {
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
    return /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react42.default.createElement("div", null, /* @__PURE__ */ import_react42.default.createElement("h2", { className: "vwb-page-title" }, "设置"), /* @__PURE__ */ import_react42.default.createElement("p", { className: "vwb-page-sub" }, "正在读取工作台设置…"))), /* @__PURE__ */ import_react42.default.createElement(SettingsSkeleton, null));
  }
  if (loadError || !form) {
    return /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react42.default.createElement("div", null, /* @__PURE__ */ import_react42.default.createElement("h2", { className: "vwb-page-title" }, "设置"), /* @__PURE__ */ import_react42.default.createElement("p", { className: "vwb-page-sub" }, "路径、声线、编码与自检"))), /* @__PURE__ */ import_react42.default.createElement(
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
  return /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-page" }, /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-page-head" }, /* @__PURE__ */ import_react42.default.createElement("div", null, /* @__PURE__ */ import_react42.default.createElement("h2", { className: "vwb-page-title" }, "设置"), /* @__PURE__ */ import_react42.default.createElement("p", { className: "vwb-page-sub" }, "路径、声线、编码与运行环境自检。改动只在点「保存设置」后生效。")), /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-page-actions" }, /* @__PURE__ */ import_react42.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn",
      onClick: reset,
      disabled: !dirty || saving,
      title: dirty ? "还原到上次保存的值" : "没有未保存的改动"
    },
    "还原"
  ), /* @__PURE__ */ import_react42.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: save,
      disabled: !dirty || saving,
      title: dirty ? "保存设置" : "没有改动"
    },
    saving ? "保存中…" : "保存设置"
  ))), /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-settings" }, saveError ? /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-form-error", role: "alert" }, /* @__PURE__ */ import_react42.default.createElement(Icon, { name: "alert", size: 14 }), /* @__PURE__ */ import_react42.default.createElement("span", null, saveError)) : null, /* @__PURE__ */ import_react42.default.createElement("section", { className: "vwb-section", "aria-labelledby": `${uid}-paths` }, /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-section-head" }, /* @__PURE__ */ import_react42.default.createElement("h3", { className: "vwb-section-title", id: `${uid}-paths` }, "路径"), /* @__PURE__ */ import_react42.default.createElement("p", { className: "vwb-section-desc" }, "本机工具链入口。缺什么就用下面的「运行环境自检」查出来，再回来改这里。")), /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-field-grid" }, PATH_FIELDS.map((field) => /* @__PURE__ */ import_react42.default.createElement(
    Field,
    {
      key: field.key,
      id: `${uid}-${field.key}`,
      label: field.label,
      wide: field.key === "projectsRoot" || field.key === "cacheRoot",
      hint: field.hint,
      error: showErrors ? errors[field.key] : ""
    },
    /* @__PURE__ */ import_react42.default.createElement(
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
  )))), /* @__PURE__ */ import_react42.default.createElement("section", { className: "vwb-section", "aria-labelledby": `${uid}-voice` }, /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-section-head" }, /* @__PURE__ */ import_react42.default.createElement("h3", { className: "vwb-section-title", id: `${uid}-voice` }, "音色"), /* @__PURE__ */ import_react42.default.createElement("p", { className: "vwb-section-desc" }, "声线是系列规格，只影响之后新生成的配音；已出的成片不会重配。")), /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-field-grid" }, VOICE_FIELDS.map((field) => {
    const options = field.options.includes(form[field.key]) ? field.options : [form[field.key], ...field.options];
    return /* @__PURE__ */ import_react42.default.createElement(
      Field,
      {
        key: field.key,
        id: `${uid}-${field.key}`,
        label: field.label,
        hint: field.hint
      },
      /* @__PURE__ */ import_react42.default.createElement(
        "select",
        {
          id: `${uid}-${field.key}`,
          className: "vwb-select",
          value: form[field.key],
          onChange: (event) => setField(field.key, event.target.value)
        },
        options.map((option) => /* @__PURE__ */ import_react42.default.createElement("option", { key: option, value: option }, option))
      )
    );
  }))), /* @__PURE__ */ import_react42.default.createElement("section", { className: "vwb-section", "aria-labelledby": `${uid}-output` }, /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-section-head" }, /* @__PURE__ */ import_react42.default.createElement("h3", { className: "vwb-section-title", id: `${uid}-output` }, "输出"), /* @__PURE__ */ import_react42.default.createElement("p", { className: "vwb-section-desc" }, "母版规格默认 1080×1920 / 30 fps / x264 crf18。NVENC 只用于草稿和预览，换母版编码要先问开哥。")), /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-field-grid" }, /* @__PURE__ */ import_react42.default.createElement(
    Field,
    {
      id: `${uid}-encoder`,
      label: "编码器",
      wide: true,
      hint: form.encoder === "nvenc" ? "已选 NVENC（草稿/预览用）。母版仍应为 x264 crf18。" : "x264 crf18 是母版默认；NVENC 更快但只建议草稿/预览。"
    },
    /* @__PURE__ */ import_react42.default.createElement(
      "select",
      {
        id: `${uid}-encoder`,
        className: "vwb-select",
        value: form.encoder,
        onChange: (event) => setField("encoder", event.target.value)
      },
      /* @__PURE__ */ import_react42.default.createElement("option", { value: "x264" }, "x264（母版默认，libx264 crf18）"),
      /* @__PURE__ */ import_react42.default.createElement("option", { value: "nvenc" }, "NVENC（草稿 / 预览）")
    )
  ), NUMERIC_FIELDS.map((field) => /* @__PURE__ */ import_react42.default.createElement(
    Field,
    {
      key: field.key,
      id: `${uid}-${field.key}`,
      label: field.label,
      hint: `${field.min}–${field.max}`,
      error: showErrors ? errors[field.key] : ""
    },
    /* @__PURE__ */ import_react42.default.createElement(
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
  )))), /* @__PURE__ */ import_react42.default.createElement("section", { className: "vwb-section", "aria-labelledby": `${uid}-doctor` }, /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-section-head" }, /* @__PURE__ */ import_react42.default.createElement("h3", { className: "vwb-section-title", id: `${uid}-doctor` }, "运行环境自检"), /* @__PURE__ */ import_react42.default.createElement("p", { className: "vwb-section-desc" }, "和 vwb doctor 同一套判定：node / python / edge-tts / ffmpeg / Chromium / TEMPLATE / 缓存重定向。✗ 的行下面会给一条能直接照做的修复建议。")), /* @__PURE__ */ import_react42.default.createElement("div", { className: "vwb-form-actions" }, /* @__PURE__ */ import_react42.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn",
      onClick: runDoctor2,
      disabled: doctor.status === "loading"
    },
    /* @__PURE__ */ import_react42.default.createElement(
      Icon,
      {
        name: "shield",
        size: 14,
        className: doctor.status === "loading" ? "vwb-spin" : ""
      }
    ),
    doctor.status === "loading" ? "自检中…" : "运行环境自检"
  ), doctor.status === "done" ? /* @__PURE__ */ import_react42.default.createElement("span", { className: "vwb-dirty-hint", role: "status" }, "共 ", doctor.checks.length, " 项 ·", " ", /* @__PURE__ */ import_react42.default.createElement("span", { style: { color: "var(--vwb-ok)" } }, doctorPassed, " 通过"), doctorFailed > 0 ? /* @__PURE__ */ import_react42.default.createElement(import_react42.default.Fragment, null, " · ", /* @__PURE__ */ import_react42.default.createElement("span", { style: { color: "var(--vwb-bad)" } }, doctorFailed, " 需处理")) : null) : null), doctor.status === "error" ? /* @__PURE__ */ import_react42.default.createElement(
    ErrorPanel,
    {
      title: "自检没跑起来",
      message: doctor.error,
      onRetry: runDoctor2,
      retryLabel: "再跑一次"
    }
  ) : null, doctor.status === "done" && doctor.checks.length > 0 ? /* @__PURE__ */ import_react42.default.createElement("ul", { className: "vwb-doctor-list", "aria-label": "环境自检结果" }, doctor.checks.map((check, index) => /* @__PURE__ */ import_react42.default.createElement("li", { className: "vwb-check", "data-ok": check.ok ? "true" : "false", key: `${check.name}-${index}` }, /* @__PURE__ */ import_react42.default.createElement("span", { className: "vwb-check-icon", "aria-hidden": "true" }, check.ok ? "✓" : "✗"), /* @__PURE__ */ import_react42.default.createElement("span", { className: "vwb-check-name" }, check.name, /* @__PURE__ */ import_react42.default.createElement("span", { className: "vwb-visually-hidden" }, check.ok ? "：通过" : "：未通过")), /* @__PURE__ */ import_react42.default.createElement("span", { className: "vwb-check-detail" }, check.detail), !check.ok && check.fix ? /* @__PURE__ */ import_react42.default.createElement("span", { className: "vwb-check-fix" }, check.fix) : null))) : null, doctor.status === "idle" ? /* @__PURE__ */ import_react42.default.createElement("p", { className: "vwb-muted", style: { fontSize: 11.5 } }, "还没跑过自检。第一次装好或换电脑后先跑一次。") : null)));
}

// client-src/MediaOverlay.jsx
var import_react43 = __toESM(require("react"), 1);

// client-src/mediaStore.js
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
function closeMedia() {
  setMedia(null);
}
function subscribeMedia(listener) {
  state.listeners.add(listener);
  return () => state.listeners.delete(listener);
}

// client-src/MediaOverlay.jsx
function mediaUrlOf(payload) {
  if (!payload?.project || !payload?.rel) return null;
  return `/video-workbench/media?project=${encodeURIComponent(payload.project)}&rel=${encodeURIComponent(payload.rel)}`;
}
function kindOfMedia(payload) {
  if (payload?.kind) return payload.kind;
  const rel = String(payload?.rel ?? "").toLowerCase();
  if (/\.(mp4|mov|webm|mkv)$/.test(rel)) return "video";
  if (/\.(wav|mp3|m4a|aac)$/.test(rel)) return "audio";
  if (/\.(png|jpe?g|webp|gif|svg)$/.test(rel)) return "image";
  return "video";
}
function MediaOverlay() {
  const [payload, setPayload] = import_react43.default.useState(getMedia());
  import_react43.default.useEffect(() => subscribeMedia(setPayload), []);
  import_react43.default.useEffect(() => {
    if (!payload?.inline) return void 0;
    const onKey = (event) => {
      if (event.key === "Escape") closeMedia();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [payload]);
  if (!payload?.inline) return null;
  const url = mediaUrlOf(payload);
  const kind = kindOfMedia(payload);
  const title = payload.title ?? payload.rel ?? "媒体预览";
  return /* @__PURE__ */ import_react43.default.createElement(
    "div",
    {
      className: "vwb-media-overlay",
      role: "dialog",
      "aria-modal": "true",
      "aria-label": "媒体预览",
      onClick: (event) => {
        if (event.target === event.currentTarget) closeMedia();
      }
    },
    /* @__PURE__ */ import_react43.default.createElement("div", { className: "vwb-media-overlay-card" }, /* @__PURE__ */ import_react43.default.createElement("header", { className: "vwb-media-overlay-head" }, /* @__PURE__ */ import_react43.default.createElement("span", { className: "vwb-media-overlay-title", title }, title), /* @__PURE__ */ import_react43.default.createElement("span", { className: "vwb-chip" }, kind), /* @__PURE__ */ import_react43.default.createElement("button", { type: "button", className: "vwb-btn vwb-btn--sm", onClick: closeMedia, "aria-label": "关闭预览" }, "关闭")), /* @__PURE__ */ import_react43.default.createElement("div", { className: "vwb-media-overlay-body" }, kind === "video" ? /* @__PURE__ */ import_react43.default.createElement("video", { className: "vwb-media-video", src: url, controls: true, autoPlay: true, preload: "metadata" }) : kind === "audio" ? /* @__PURE__ */ import_react43.default.createElement("audio", { className: "vwb-media-audio-player", src: url, controls: true, autoPlay: true, preload: "metadata" }) : /* @__PURE__ */ import_react43.default.createElement("img", { className: "vwb-media-image", src: url, alt: title })), /* @__PURE__ */ import_react43.default.createElement("footer", { className: "vwb-media-overlay-foot" }, /* @__PURE__ */ import_react43.default.createElement("code", { className: "vwb-mono" }, payload.rel)))
  );
}

// client-src/App.jsx
function mockFlags() {
  const mock = isMockMode();
  return { mock, sample: mock && Boolean(typeof window !== "undefined" && window.__VWB_MOCK__?.sample) };
}
var DEFAULT_ROUTE = { name: "projects" };
var TABS = /* @__PURE__ */ new Set([
  "stage",
  "board",
  "pipeline",
  "copy",
  "storyboard",
  "voice",
  "timeline",
  "assets",
  "final",
  "versions",
  "chat",
  "gates"
]);
var TAB_LABEL2 = {
  stage: "阶段工作台",
  board: "阶段看板",
  pipeline: "流水线",
  copy: "文案编辑器",
  storyboard: "分镜表",
  voice: "配音",
  timeline: "时间线",
  assets: "素材",
  final: "成片",
  versions: "版本历史",
  chat: "旧对话页",
  gates: "确认点"
};
function readRoute() {
  const raw = String(typeof window !== "undefined" ? window.location.hash : "").replace(/^#/, "");
  const segments = raw.split("/").filter(Boolean);
  if (segments.length === 0) return { ...DEFAULT_ROUTE };
  if (segments.length === 1 && segments[0] === "projects") return { ...DEFAULT_ROUTE };
  if (segments.length === 1 && segments[0] === "settings") return { name: "settings" };
  if (segments[0] === "p" && segments[1]) {
    const slug = decodeURIComponent(segments[1]);
    const tab = segments[2] ?? "stage";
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
  return route.tab && route.tab !== "stage" ? `${base}/${route.tab}` : base;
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
function App({ openMedia }) {
  const [route, setRoute] = (0, import_react44.useState)(() => readRoute() ?? { ...DEFAULT_ROUTE });
  const [wizardOpen, setWizardOpen] = (0, import_react44.useState)(false);
  const [boot, setBoot] = (0, import_react44.useState)({ status: "loading", data: null, error: "" });
  const [projects, setProjects] = (0, import_react44.useState)([]);
  const [toasts, setToasts] = (0, import_react44.useState)([]);
  const [boundaryRetry, setBoundaryRetry] = (0, import_react44.useState)(0);
  const { mock: MOCK, sample: SAMPLE } = mockFlags();
  const toastSeq = (0, import_react44.useRef)(0);
  const toastTimers = (0, import_react44.useRef)(/* @__PURE__ */ new Map());
  const dismissToast = (0, import_react44.useCallback)((id) => {
    const timer = toastTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts((list) => list.filter((toast) => toast.id !== id));
  }, []);
  const pushToast = (0, import_react44.useCallback)(
    (text, tone = "ok") => {
      if (!text) return;
      const id = ++toastSeq.current;
      setToasts((list) => [...list.slice(-3), { id, text, tone }]);
      const timer = window.setTimeout(() => dismissToast(id), 4600);
      toastTimers.current.set(id, timer);
    },
    [dismissToast]
  );
  const fallbackOpenMedia = (0, import_react44.useCallback)(
    (payload) => {
      if (payload && typeof payload === "object") {
        console.info("[video-workbench] openMedia（独立预览没有右侧栏）", payload);
      }
      pushToast?.(
        "已请求右栏预览：独立预览页没有右侧栏，正式环境里会打开「媒体预览」页签。",
        "info"
      );
    },
    [pushToast]
  );
  const openMediaFn = typeof openMedia === "function" ? openMedia : fallbackOpenMedia;
  (0, import_react44.useEffect)(
    () => () => {
      for (const timer of toastTimers.current.values()) window.clearTimeout(timer);
      toastTimers.current.clear();
    },
    []
  );
  (0, import_react44.useEffect)(() => {
    const sync = () => {
      const next = readRoute();
      if (!next) {
        window.history.replaceState(null, "", "#/projects");
        setRoute({ ...DEFAULT_ROUTE });
        setWizardOpen(false);
      } else {
        setRoute(next);
        if (next.name !== "projects") setWizardOpen(false);
      }
    };
    window.addEventListener("hashchange", sync);
    if (!readRoute()) window.history.replaceState(null, "", "#/projects");
    return () => window.removeEventListener("hashchange", sync);
  }, []);
  const navigate = (0, import_react44.useCallback)((next) => {
    if (!next) return;
    const hash = hashOf(next);
    if (window.location.hash === hash) {
      setRoute(next.name === "project" ? { ...next } : next);
      setWizardOpen(false);
      return;
    }
    window.location.hash = hash;
  }, []);
  const loadBootstrap = (0, import_react44.useCallback)(async () => {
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
  (0, import_react44.useEffect)(() => {
    loadBootstrap();
  }, [loadBootstrap]);
  const handleCreated = (0, import_react44.useCallback)(
    async (result) => {
      const project = result?.project;
      setWizardOpen(false);
      if (project?.slug) navigate({ name: "project", slug: project.slug, tab: "stage" });
      try {
        const data = await listProjects();
        setProjects(Array.isArray(data.projects) ? data.projects : []);
      } catch {
      }
      pushToast(
        `${project?.episode ? `${project.episode} ` : ""}「${project?.title ?? "新一期"}」已创建，从 ① 选题开始和 AI 聊。`,
        "ok"
      );
    },
    [navigate, pushToast]
  );
  const [creating, setCreating] = (0, import_react44.useState)(false);
  const quickCreate = (0, import_react44.useCallback)(async () => {
    if (creating) return;
    setCreating(true);
    try {
      const episode = projects.length > 0 ? suggestEpisode(projects) : boot.data?.defaults?.episode ?? suggestEpisode(projects);
      const payload = { draft: true, episode, fromTemplate: true };
      const templateSrc = String(boot.data?.defaults?.templateSrc ?? "").trim();
      if (templateSrc !== "") payload.templateSrc = templateSrc;
      const result = await createProject(payload);
      await handleCreated(result);
    } catch (cause) {
      pushToast?.(`新建失败：${cause instanceof Error ? cause.message : String(cause)}`, "bad");
    } finally {
      setCreating(false);
    }
  }, [boot.data, creating, handleCreated, projects, pushToast]);
  const handleProjectUpdated = (0, import_react44.useCallback)((project) => {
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
  const handleBoundaryRetry = (0, import_react44.useCallback)(() => {
    setBoundaryRetry((value) => value + 1);
    if (boot.status === "error") loadBootstrap();
  }, [boot.status, loadBootstrap]);
  const openProject = (0, import_react44.useCallback)(
    (project) => {
      const slug = typeof project === "string" ? project : project?.slug;
      if (!slug) return;
      navigate({ name: "project", slug, tab: "stage" });
    },
    [navigate]
  );
  const selectedSlug = route.name === "project" ? route.slug : "";
  const selectedProject = projects.find((project) => project.slug === selectedSlug) ?? null;
  const navKey = route.name === "settings" ? "settings" : route.name === "project" ? "board" : "list";
  const pageLabel = route.name === "projects" ? wizardOpen ? "新建一期" : "项目列表" : route.name === "settings" ? "设置" : TAB_LABEL2[route.tab] ?? TAB_LABEL2.board;
  const pageKey = `${route.name}:${route.name === "project" ? `${route.slug}:${route.tab}` : ""}:${wizardOpen ? "new" : ""}:${boundaryRetry}`;
  let content;
  if (route.name === "projects") {
    content = wizardOpen ? /* @__PURE__ */ import_react44.default.createElement(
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
    ) : /* @__PURE__ */ import_react44.default.createElement(
      ProjectListPage,
      {
        projects,
        loading: boot.status === "loading",
        error: boot.status === "error" ? boot.error : "",
        selectedSlug,
        onRetry: loadBootstrap,
        onOpenProject: openProject,
        onNewProject: quickCreate
      }
    );
  } else if (route.name === "settings") {
    content = /* @__PURE__ */ import_react44.default.createElement(SettingsPage, { pushToast });
  } else {
    content = /* @__PURE__ */ import_react44.default.createElement(import_react44.default.Fragment, null, /* @__PURE__ */ import_react44.default.createElement(
      ProjectTabs,
      {
        slug: route.slug,
        tab: route.tab,
        project: selectedProject,
        onNavigate: navigate
      }
    ), /* @__PURE__ */ import_react44.default.createElement(ErrorBoundary, { key: pageKey, label: pageLabel, onRetry: handleBoundaryRetry }, route.tab === "stage" ? /* @__PURE__ */ import_react44.default.createElement(
      StagePage,
      {
        key: route.slug,
        slug: route.slug,
        pushToast,
        onNavigate: navigate,
        onProjectUpdated: handleProjectUpdated
      }
    ) : route.tab === "chat" ? /* @__PURE__ */ import_react44.default.createElement(
      ChatPage,
      {
        key: route.slug,
        slug: route.slug,
        pushToast,
        onProjectUpdated: handleProjectUpdated
      }
    ) : route.tab === "gates" ? /* @__PURE__ */ import_react44.default.createElement(
      ConfirmGatesPage,
      {
        key: route.slug,
        slug: route.slug,
        pushToast,
        onProjectUpdated: handleProjectUpdated
      }
    ) : route.tab === "pipeline" ? /* @__PURE__ */ import_react44.default.createElement(
      PipelinePage,
      {
        key: route.slug,
        slug: route.slug,
        pushToast,
        onNavigate: navigate
      }
    ) : route.tab === "copy" ? /* @__PURE__ */ import_react44.default.createElement(CopyEditorPage, { key: route.slug, slug: route.slug, pushToast }) : route.tab === "storyboard" ? /* @__PURE__ */ import_react44.default.createElement(StoryboardPage, { key: route.slug, slug: route.slug, pushToast }) : route.tab === "voice" ? /* @__PURE__ */ import_react44.default.createElement(
      VoicePage,
      {
        key: route.slug,
        slug: route.slug,
        pushToast,
        openMedia: openMediaFn
      }
    ) : route.tab === "timeline" ? /* @__PURE__ */ import_react44.default.createElement(
      TimelinePage,
      {
        key: route.slug,
        slug: route.slug,
        pushToast,
        openMedia: openMediaFn
      }
    ) : route.tab === "assets" ? /* @__PURE__ */ import_react44.default.createElement(
      AssetsPage,
      {
        key: route.slug,
        slug: route.slug,
        pushToast,
        openMedia: openMediaFn
      }
    ) : route.tab === "final" ? /* @__PURE__ */ import_react44.default.createElement(
      FinalPage,
      {
        key: route.slug,
        slug: route.slug,
        pushToast,
        openMedia: openMediaFn
      }
    ) : route.tab === "versions" ? /* @__PURE__ */ import_react44.default.createElement(VersionsPage, { key: route.slug, slug: route.slug, pushToast }) : /* @__PURE__ */ import_react44.default.createElement(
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
  return /* @__PURE__ */ import_react44.default.createElement("div", { className: "vwb-app", "data-view": pageLabel }, /* @__PURE__ */ import_react44.default.createElement("header", { className: "vwb-topbar" }, /* @__PURE__ */ import_react44.default.createElement("div", { className: "vwb-brand" }, /* @__PURE__ */ import_react44.default.createElement("span", { className: "vwb-brand-mark", "aria-hidden": "true" }, /* @__PURE__ */ import_react44.default.createElement(Icon, { name: "logo", size: 22 })), /* @__PURE__ */ import_react44.default.createElement("span", { className: "vwb-brand-text" }, /* @__PURE__ */ import_react44.default.createElement("span", { className: "vwb-brand-title" }, "BREAKING 科普 · 出片工作台"), /* @__PURE__ */ import_react44.default.createElement("span", { className: "vwb-brand-sub" }, "6 个阶段 · 5 个关卡 · 版本永不覆盖"))), /* @__PURE__ */ import_react44.default.createElement("nav", { className: "vwb-nav", role: "tablist", "aria-label": "工作台视图" }, /* @__PURE__ */ import_react44.default.createElement(
    "button",
    {
      type: "button",
      role: "tab",
      className: "vwb-nav-btn",
      "aria-selected": navKey === "list",
      "aria-controls": "vwb-main",
      onClick: () => navigate({ name: "projects" })
    },
    /* @__PURE__ */ import_react44.default.createElement(Icon, { name: "film", size: 13 }),
    "项目列表"
  ), /* @__PURE__ */ import_react44.default.createElement(
    "button",
    {
      type: "button",
      role: "tab",
      className: "vwb-nav-btn",
      "aria-selected": navKey === "board",
      "aria-controls": "vwb-main",
      onClick: () => navigate(selectedSlug ? { name: "project", slug: selectedSlug, tab: "stage" } : { name: "projects" }),
      title: selectedSlug ? `打开 ${selectedSlug} 的阶段工作台（画布 + 对话坞）` : "先在项目列表里选一期"
    },
    /* @__PURE__ */ import_react44.default.createElement(Icon, { name: "spark", size: 13 }),
    "工作台",
    selectedProject ? /* @__PURE__ */ import_react44.default.createElement("span", { className: "vwb-nav-chip" }, selectedProject.episode || "工作台") : null
  ), /* @__PURE__ */ import_react44.default.createElement(
    "button",
    {
      type: "button",
      role: "tab",
      className: "vwb-nav-btn",
      "aria-selected": navKey === "settings",
      "aria-controls": "vwb-main",
      onClick: () => navigate({ name: "settings" })
    },
    /* @__PURE__ */ import_react44.default.createElement(Icon, { name: "settings", size: 13 }),
    "设置"
  )), /* @__PURE__ */ import_react44.default.createElement("div", { className: "vwb-topbar-actions" }, MOCK ? /* @__PURE__ */ import_react44.default.createElement(
    "span",
    {
      className: "vwb-mock-chip",
      "data-sample": SAMPLE ? "true" : "false",
      title: SAMPLE ? "示例数据（dev/mock.js sample:true）：手写样例，不连 Host；点到「采用」也只改演示内存" : "独立预览页使用 dev/mock.js 的手写数据，不连 Host"
    },
    SAMPLE ? "示例数据" : "预览数据"
  ) : null, route.name === "projects" ? /* @__PURE__ */ import_react44.default.createElement(
    "button",
    {
      type: "button",
      className: "vwb-btn vwb-btn--primary",
      onClick: quickCreate,
      disabled: creating
    },
    /* @__PURE__ */ import_react44.default.createElement(Icon, { name: "plus", size: 14 }),
    creating ? "新建中…" : "新建一期"
  ) : null)), /* @__PURE__ */ import_react44.default.createElement("main", { className: "vwb-main", id: "vwb-main", "aria-label": pageLabel }, /* @__PURE__ */ import_react44.default.createElement(ErrorBoundary, { key: pageKey, label: pageLabel, onRetry: handleBoundaryRetry }, content)), /* @__PURE__ */ import_react44.default.createElement(ToastViewport, { toasts, onDismiss: dismissToast }), /* @__PURE__ */ import_react44.default.createElement(MediaOverlay, null));
}

// client-src/SlotBoundary.jsx
var import_react45 = __toESM(require("react"), 1);
var SlotBoundary = class extends import_react45.default.Component {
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
    return /* @__PURE__ */ import_react45.default.createElement("div", { className: "vwb-crash", role: "alert" }, /* @__PURE__ */ import_react45.default.createElement("div", { className: "vwb-crash-title" }, "出片工作台出错了"), /* @__PURE__ */ import_react45.default.createElement("div", { className: "vwb-crash-body" }, this.props.name ? `位置：${this.props.name}。` : "", "界面已降级显示，不会影响其他功能。可以重试，或去 DSH 日志里看具体报错。"), /* @__PURE__ */ import_react45.default.createElement("div", { className: "vwb-crash-detail" }, String(this.state.error?.message ?? this.state.error)), /* @__PURE__ */ import_react45.default.createElement(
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

// client-src/MediaPreviewTab.jsx
var import_react46 = __toESM(require("react"), 1);
function mediaUrl2(payload) {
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
  const [payload, setPayload] = import_react46.default.useState(getMedia());
  import_react46.default.useEffect(() => subscribeMedia(setPayload), []);
  if (!payload) {
    return /* @__PURE__ */ import_react46.default.createElement("div", { className: "vwb-media-empty" }, /* @__PURE__ */ import_react46.default.createElement("div", { className: "vwb-media-empty-title" }, "还没有要预览的媒体"), /* @__PURE__ */ import_react46.default.createElement("div", { className: "vwb-media-empty-body" }, "在配音、时间线或素材页点「预览」，这个页签会显示对应的音频 / 视频 / 图片。"));
  }
  const url = mediaUrl2(payload);
  const kind = kindOf(payload);
  const title = payload.title ?? payload.rel ?? "媒体预览";
  return /* @__PURE__ */ import_react46.default.createElement("div", { className: "vwb-media-preview" }, /* @__PURE__ */ import_react46.default.createElement("div", { className: "vwb-media-preview-head" }, /* @__PURE__ */ import_react46.default.createElement("span", { className: "vwb-media-preview-title", title }, title), /* @__PURE__ */ import_react46.default.createElement("span", { className: "vwb-chip" }, kind)), /* @__PURE__ */ import_react46.default.createElement("div", { className: "vwb-media-preview-body" }, kind === "video" ? /* @__PURE__ */ import_react46.default.createElement("video", { className: "vwb-media-video", src: url, controls: true, preload: "metadata" }) : kind === "audio" ? /* @__PURE__ */ import_react46.default.createElement("div", { className: "vwb-media-audio" }, /* @__PURE__ */ import_react46.default.createElement("div", { className: "vwb-media-audio-name" }, title), /* @__PURE__ */ import_react46.default.createElement("audio", { src: url, controls: true, preload: "metadata" })) : /* @__PURE__ */ import_react46.default.createElement("img", { className: "vwb-media-image", src: url, alt: title })), /* @__PURE__ */ import_react46.default.createElement("div", { className: "vwb-media-preview-foot" }, /* @__PURE__ */ import_react46.default.createElement("code", { className: "vwb-mono" }, payload.rel)));
}
function MediaPreviewTab() {
  return /* @__PURE__ */ import_react46.default.createElement(SlotBoundary, { name: "媒体预览" }, /* @__PURE__ */ import_react46.default.createElement(MediaPreviewBody, null));
}

// client-src/index.jsx
var inject = ["slots", "layout", "sidebarRight", "sidebarRightTabs"];
var PANEL_ID = "pose-video";
var PANEL_LABEL = "出片工作台";
var MEDIA_TAB_ID = "@local/dsh-video-workbench/media";
var WORKBENCH_HASH = /^#\/(projects|settings|p\/)/;
function WorkbenchIcon(props) {
  const active = Boolean(props?.active);
  return /* @__PURE__ */ import_react47.default.createElement(
    "svg",
    {
      viewBox: "0 0 24 24",
      width: "20",
      height: "20",
      "aria-hidden": "true",
      style: { display: "block", opacity: active ? 1 : 0.85 }
    },
    /* @__PURE__ */ import_react47.default.createElement(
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
    /* @__PURE__ */ import_react47.default.createElement("path", { d: "M10 9.2l5 2.8-5 2.8z", fill: "currentColor" }),
    /* @__PURE__ */ import_react47.default.createElement("circle", { cx: "6.2", cy: "7.6", r: "0.9", fill: "currentColor" }),
    /* @__PURE__ */ import_react47.default.createElement("circle", { cx: "6.2", cy: "16.4", r: "0.9", fill: "currentColor" })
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
    setMedia({ ...payload, inline: true });
    try {
      ctx.sidebarRight.openTab("vwb-media");
      setMedia({ ...payload, inline: false });
    } catch (error) {
      console.warn(
        "[video-workbench] 右栏预览不可用，改用页内浮层：",
        error instanceof Error ? error.message : error
      );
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
    import_react47.default.useEffect(() => {
      syncPanelWithHash();
      const onHashChange = () => syncPanelWithHash();
      window.addEventListener("hashchange", onHashChange);
      return () => window.removeEventListener("hashchange", onHashChange);
    }, []);
    return /* @__PURE__ */ import_react47.default.createElement(SlotBoundary, { name: `侧栏入口 ${PANEL_LABEL}` }, /* @__PURE__ */ import_react47.default.createElement(WorkbenchIcon, { ...props }));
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
      () => /* @__PURE__ */ import_react47.default.createElement(SlotBoundary, { name: PANEL_LABEL }, /* @__PURE__ */ import_react47.default.createElement(App, { openMedia }))
    )
  );
}

    return module.exports;
  },
});
