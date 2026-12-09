# 成片页「模板渲染成片」入口 · 真机验证

- 时间：2026-12-08 17:5x（DSH PID 41496 重启后；本次只改 host/client，热重载生效，无需重启）
- 页面：真机 `#/p/ep05-clip/final`

## 界面

「渲染前置」三步条（05 工程搭建 / 08 画面合成 / 09 关键帧自查）下方新增独立卡片
「模板渲染（自己渲画面）」+ 按钮「模板渲染成片」。

- 说明文字：用 TEMPLATE 逐帧渲画面 + 烧我们自己的字幕（等同 CLI `render --picture template`）
- disabled 条件与「渲染成片」一致（09 未完成 / 忙碌时禁用）
- 点击 → 入队 `模板渲染成片 <slug>`（`vwb render <项目> --picture template --src <src> --reuse-mix`）

## 真机一次出片

| 项 | 值 |
|---|---|
| 操作 | 成片页点「模板渲染成片」 |
| 队列 | 入队后约 4–5 分钟完成 |
| 产物 | `projects/ep05-clip/out/breaking-sci-ep05-clip-zh-1080x1920-template-2026-12-08-17-58.mp4` |
| 规格 | 1080×1920 / 30fps / **581 帧 / 19.362s** / mode=template-frames |
| 音频 | 原片拼接配音（`--reuse-mix`，19.362s，AAC 48k 立体声） |
| sha256 | `bed1c630562d5ab5ef9f480efebf0db06cfbdd17abacefce17fc485d13798c34` |
| 确定性 | 与之前 CLI 渲的版本**同 sha**（逐帧确定性） |

截图：`docs/screenshots/w8-template-real/`（卡片 / 入队 / 完成后状态）。

## 修复的缺口

上一轮只加了 `host/routes.js` 的路由，`host/service.js` 缺 `startTemplateRender`（真机点按钮会 500）——
本次补上后真机验证通过。

## 文档

`docs/USER-GUIDE.md`「成片」小节已写清两个按钮怎么选：

- 「渲染成片」＝占位画面 + 真配音，看节奏/听口播/验时长响度（几十秒）
- 「模板渲染成片」＝工作台用本期模板自己渲 3D + 烧字幕，成片级画面/交付对比（1–3 分钟）
  前置：工程搭建 → 画面合成 → 关键帧自查；模板由「渲染前置」里的 `TEMPLATE src` 决定
