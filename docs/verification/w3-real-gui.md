# W3 真机 GUI 验证记录（2026-12-08 02:2x–02:3x CST）

> 验证对象：`w3/copy-storyboard` 分支构建出的插件（`@local/dsh-video-workbench`），装在
> 本机 DSH（`dsh web`，重启后 node PID 17144，`127.0.0.1:3080`）里跑**真实界面**。
> 执行方式：Playwright headless 打开带令牌的 URL（令牌从 `ops/logs/dsh-launch.log`
> 最后一条带 token 的地址读取，**未落盘、未入群**），按真实用户路径点击。

截图见 `w3/copy-storyboard` 分支的 `docs/screenshots/w3-real/`（W3 合并后同样在 main 上）：

| 文件 | 内容 |
|---|---|
| `01-projects.png` | 真机项目列表 |
| `02-board.png` | 真机阶段看板（EP.09 真机点验三） |
| `03-approve-modal.png` | 「通过」确认模态（含备注输入） |
| `04-approve-done.png` | 通过后：选题三件套 → 已定 |
| `05-reject-modal.png` | 「退回」模态（原因必填） |
| `06-reject-done.png` | 退回后：文案 → 进行中 |
| `07-copy-editor.png` | 真机文案编辑器 |
| `08-copy-after-refresh.png` | hash 刷新后仍停在同一页（文案） |
| `09-storyboard.png` | 真机分镜表 |
| `10-settings.png` | 真机设置页 |

## 一、检查项与结果

| # | 检查项 | 结果 | 证据 |
|---|---|---|---|
| 1 | 插件恢复 `active` | ✅ | `list_plugins` → `include:video-workbench … fiberPhase: active` |
| 2 | 侧栏入口可见、可打开整页 | ✅ | `01-projects.png`；侧栏「出片工作台」高亮 |
| 3 | API 打通 | ✅ | 页面内 `fetch('/video-workbench/bootstrap')` → `200 application/json` |
| 4 | 看板渲染 14 阶段 | ✅ | `02-board.png`；计数「待定 11 · 待开哥确认 3」 |
| 5 | 通过（gate 阶段） | ✅ | 点「通过」→ 模态 → 填备注 → 确认；`04-approve-done.png` |
| 6 | 退回（原因必填） | ✅ | 点「退回」→ 模态 → 填原因 → 确认；`06-reject-done.png` |
| 7 | **数据真的变了** | ✅ | `vwb status`：`brief 已定`、`copy 进行中`；`vwb history` 有两条记录，备注是界面里填的原文 |
| 8 | hash 深链 | ✅ | 直接把 `#/p/ep09-clicks/copy` 打开即进入文案页 |
| 9 | hash 刷新保持 | ✅ | 刷新前后 `location.hash` 一致（`#/p/ep09-clicks/copy`），页面仍是文案编辑器 |
| 10 | 分镜表 / 设置页 | ✅ | `09-storyboard.png`、`10-settings.png` |
| 11 | 插件自身无控制台错误 | ✅ | 页面 0 个来自本插件的 error/pageerror |

`vwb history` 实据：

```
2026-12-08 02:33  退回  copy   v001  真机验证：这句再口语一点
2026-12-08 02:33  通过  brief  v001  真机验证：选题三件套可以，按这个来
2026-12-08 02:33  播种  brief  v001  自动起草
```

## 二、真机发现并修掉的两个 bug（都在 W3 分支）

### 1) 面板能开，但所有接口 404

- 现象：真机上侧栏入口能开、整页能渲染，但项目列表报「工作台服务返回了无法解析的内容（HTTP 404）」。
- 根因：`registerRoutes` 在 `apply()` 里只 `ctx.get('webServer')` 一次。插件可能在
  `webServer` 挂载之前被激活，那一刻取到 `undefined` 就直接 return，路由**永远没注册**。
- 修法：改用 `ctx.inject(['webServer'], …)`，等服务出现再挂；`connection`（信任围栏）
  改成**每个请求现取**，避免同类时序问题。

### 2) 直接打开 `#/p/<slug>/copy` 停在会话页

- 现象：带 hash 打开/刷新，页面停在会话视图，hash 里的页面不渲染。
- 根因：工作台是 `main` 面板里的内容，面板没被选中就不会挂载；光有 hash 不会开面板。
- 修法：侧栏入口（常驻组件）监听 hash，命中工作台路由时调 `ctx.layout.selectPanel('pose-video')`。
  这里还踩了一个 Cordis 细节：**客户端访问没在 `inject` 里声明的服务会直接抛**
  「cannot get property "layout" without inject」并把侧栏 slot 打成崩溃，所以：
  ① `inject` 里补 `'layout'`；② 整段包 try/catch；③ 失败时 `console.error` 而不是静默。

## 三、遗留

- 页面里唯一的 4xx/5xx 是**另一个插件**的请求：`503 /dsh-feishu/status`（飞书插件自己的路由），
  与本工作台无关，未处理。
- 真机只跑了 Chromium（Playwright 自带），没有在开哥常用浏览器里点过；
  若他那边的字体/缩放导致排版问题，按截图反馈调 CSS。

## 四、怎么复现

```bash
# 1) 装/更新插件（本机已装）
#    plugin_manager install_bundle → target = packages/dsh-plugin 绝对路径
# 2) 建一个待确认的项目
node packages/core/bin/vwb.js new <slug> --title "…" --episode EP.10 --from-template
# 3) 用带令牌的 GUI 地址打开，点侧栏「出片工作台」
#    令牌：ops/logs/dsh-launch.log 里最后一条带 token 的地址（只在本机用）
```
