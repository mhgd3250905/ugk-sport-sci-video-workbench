# 已知问题清单

> 累计整理自 W1–W7。每条给**严重度**（🔴 高 / 🟡 中 / 🟢 低）与**是否阻塞开哥验收**。
> 口径：阻塞验收 = 开哥按 [USER-GUIDE](USER-GUIDE.md) 走一遍会当场卡住或看到明显错误。

## 阻塞验收（开哥走流程会遇到）

| # | 问题 | 严重度 | 阻塞 | 说明 / 缓解 |
|---|---|---|---|---|
| B1 | **EP.05 不在本机重渲（Hark 2026-12-08 定 (b)）** | 🔴 | 否（已决定不走这条路） | **引擎就绪、资产在渲染机、本机缺 `src/assets`**：`core/src/template.js` + `vwb template-render` 能跑真渲染器（ep04 实测 Chromium + ANGLE/RTX 4080，60 帧 3.5 s）；但 `F:\PoseHub-v3\work\breaking-sci-…` 只有 ep01–ep04，`runs\20261206_ep05-…` 只有成片产物，EP.05 的 `ep05-wrist/src/assets` 不在本机，且模板对 pose 缺失**不兜底**（hook 场景直接抛错）。**换真画面走「导入渲染机 video-only」已验证可用**（77.2 s / QC 21/21） |
| B2 | **改过 `packages/core` 后必须重启 DSH 才生效** | 🟡 | 否（运维问题） | HMR 只重载插件包内模块，core 是另一个工作区包。表现：接口 400 / `core.xxx is not a function`。→ 走飞书申请重启，由 Anti 执行 |
| B3 | **发布环节（平台规格/封面/标题/话题）未做** | 🟡 | 否（不在本轮范围） | 工作台只负责"到成片"，发布仍手工 |

## 影响体验但不阻塞

| # | 问题 | 严重度 | 阻塞 | 说明 / 缓解 |
|---|---|---|---|---|
| N1 | 渲染占位画面时，画面是"深色底 + 字幕"，不是 3D 真画面 | 🟡 | 否 | 成片页有醒目横幅；可用「导入 run 真画面」或（资产到位后）`--picture run` |
| N2 | 取消运行中的任务要等当前 ffmpeg 收尾 | 🟢 | 否 | SIGTERM → 宽限 → SIGKILL；UI 提示"已发出取消信号" |
| N3 | 队列执行器是插件进程内 2 秒轮询 | 🟢 | 否 | 进程挂了任务停在 running；重启后 `recover()` 标 interrupted |
| N4 | 导入 run 会复制约 120 MB 文件 | 🟢 | 否 | E 盘余量足够；暂不支持只引用不复制 |
| N5 | 清理旧版本不可恢复 | 🟡 | 否（有防护） | 默认只预览、改 N 作废预览、二次确认；永远保留 current + 最近 N |
| N6 | QC 表不能按 group 折叠 / 单项定位 | 🟢 | 否 | 顶部有"不通过清单" |
| N7 | 「展开版本」只显示文件数/字节数 | 🟢 | 否 | core 的版本清单不含文件名 |
| N8 | 素材视频卡没有 controls，要播放得点预览 | 🟢 | 否 | 悬停预览留到后续 |
| N9 | 时间线拖拽无吸附/无数值输入/无撤销 | 🟡 | 否 | 键盘 ←/→ 微调 0.05 s 可用 |
| N10 | 拖完波形不重采样（波形与新时长会脱节） | 🟢 | 否 | 保存后重开即按新时长重算 |
| N11 | 拖动中不重算 issues（显示上次保存结果） | 🟢 | 否 | 有「有未保存改动」提示 |
| N12 | 没有连续播放（一次只播一段，无播放头） | 🟢 | 否 | 成片页有整片播放器 |
| N13 | 模型助手依赖会话模型；没配模型时相关按钮不可用 | 🟢 | 否 | 设置页可配；不配置也能手写文案 |
| N14 | 英文版流程未自动化（只保留 ZH 全链路） | 🟡 | 否 | 等 EP.05 en 素材与文案 |
| N15 | 右栏媒体预览在整页工作台下不可用（无会话表面） | 🟢 | 否 | 已做页内浮层兜底 |

## 工程/维护类

| # | 问题 | 严重度 | 阻塞 | 说明 |
|---|---|---|---|---|
| E1 | `host/core.js` 用工作区包名 `@ugk/vwb-core` 引用 core | 🟡 | 否（本机） | 打包分发前要改成正式依赖；干净克隆必须先 `pnpm install` |
| E2 | 成片文件名带时间戳，重渲会累积 | 🟢 | 否 | `vwb versions-prune` 清版本；`out/` 下的旧成片手动清 |
| E3 | 队列/项目数据都在 E 盘 `projects/`，不在仓库 | 🟢 | 否 | 有意如此（C 盘零写入） |
| E4 | mock 预览里视频/图片/报告链接是死链 | 🟢 | 否 | 只影响 `dev/preview.html`，真机有真实字节流 |
| E5 | 两代 TEMPLATE 渲染器环境变量不一致（`PW_DIR/CHROME` vs `BREAKING_PLAYWRIGHT/BREAKING_CHROME`） | 🟢 | 否 | `src/template.js` 两套都注入 |

## 已修复（留档，避免重复踩）

- ✅ `webServer` exact 路由同一 path 注册两次 → `duplicate exact route`（W2）
- ✅ `ctx.get('webServer')` 在 `apply()` 里读太早 → 全部 404（W3）
- ✅ sidebar 深链接不切面板 → 停止在会话页（W3）
- ✅ `cannot get property "layout" without inject`（W3）
- ✅ 跨包 ESM 代际 → `core.registerModelAdapter is not a function`（W3/W5/W6，靠重启）
- ✅ `silentLines` 把 `undefined` 当"非空"（W3）
- ✅ `parseTimeRange` 负数时长（W3）
- ✅ ebur128 取首个 `I:` → 读到 −70 LUFS（W5）
- ✅ Windows libass 不做 CJK 断行 + `\N` 二次转义显示字面量（W5）
- ✅ 插件没有队列消费者 → 点「渲染成片」只排队不动（W6）
- ✅ `startRender` 的 `args` 声明被批量替换漏掉 → `/render` 400（W7；已补 3 条合同测试）
