# 出片工作台（DeepSeek Harness 插件）

Breaking 科普短视频的**界面层**：左侧栏一个「出片工作台」入口，点开是一个整页工作台，
包含项目列表、新建向导、14 阶段看板、设置。

业务逻辑不在这里——它在 [`packages/core`](../../core/README.md)，纯 Node、不依赖 DSH，
所以同一个仓库既能在插件里点，也能在终端里用 `vwb` 命令做完一期。插件只做三件事：
注册 HTTP 路由、把 core 的结果映射成界面要的形状、把开哥确认点接成按钮。

## 它有什么

| 页面 | 做什么 |
|---|---|
| 项目列表 | 每期一张卡：期号、标题、进度（已定/14）、下一个阶段、更新时间；空态引导新建 |
| 新建向导 | 3 步：期号+标题 → 选题三件套四问 → 确认；一次调用就建好项目并播种模板内容 |
| 阶段看板 | 14 阶段按 6 组展示；状态色、版本号、阻塞原因、🛑 标记；**开哥确认点可直接「通过 / 退回」**（退回必须填原因） |
| 设置 | 项目根/缓存根/python/ffmpeg/node/chromium 路径、中英音色、编码器（x264/nvenc）、分辨率帧率；一键环境自检 |

界面中文；时间一律 +08:00；状态色走 DSH 主题 token，亮/暗主题都跟宿主走。

## 装与跑

```bash
# 1) 构建前端产物（仓库根执行）
node packages/dsh-plugin/build.mjs            # 产出 packages/dsh-plugin/client.js
node packages/dsh-plugin/build.mjs --preview  # 额外产出 dev/preview.build.js（无 DSH 也能截图）

# 2) 装进 profile（本地目录安装）
#    DSH 的 Plugins 页面 → Add plugin → 选 packages/dsh-plugin
#    或用 plugin_manager 工具 install_bundle，target 指向本目录绝对路径

# 3) 启用后刷新页面，左侧栏出现「出片工作台」
```

禁用/启用可以直接热生效（`disable → enable`），不需要重启 DSH 进程；但**替换已安装包
必须重启进程**才会加载新的 JS 代际，跨版本还要刷新页面。

## 无令牌预览

DSH 的 GUI 需要启动终端里打印的令牌。没有令牌时用独立预览页截图：

```bash
node packages/dsh-plugin/build.mjs --preview
# 然后用浏览器打开 packages/dsh-plugin/dev/preview.html（用 mock 数据，不连 Host）
```

## 限制（诚实清单）

1. **相对导入 core**：`host/core.js` 直接 `import '../../core/src/index.js'`。因为插件是
   `link:` 装在本仓库里的，这样 Web 与 CLI 跑同一份代码。**打包分发**（复制到 profile、
   pnpm pack）时这个相对路径会断，届时必须改成对 `@ugk/vwb-core` 的依赖声明。
2. **HTTP 路由而不是 Remote**：第三方插件不能给 DSH 的 Remote 装配加命名空间，所以走
   `ctx.webServer` 注册 `/video-workbench/*`，并复用宿主的 connection 信任围栏。
3. **没有 agent tools**（W2）：`video_*` 工具随阶段实现一起在 W3 落地。当前 agent 要驱动
   工作台，用 `vwb` CLI。
4. **单用户假设**：确认点的 `by` 固定写「开哥」。多人协作要加身份。
5. **dev 预览不连真数据**：`dev/mock.js` 是手写数据，只用于截图与样式验收。

---

## W4 新增（配音 / 时间线 / 素材 / 媒体预览）

- **配音页**：每句一行（文本、时长、已配/待配/静音、播放、预览）。「开始配音」把活丢进**持久队列**跑 CLI
  （一个 HTTP 请求里不跑 50 秒的 TTS），界面 1.5 s 轮询 `/queues` 看进度。
- **时间线页**：13 段波形（SVG 单 path，160 桶/段），拖右边缘改段尾、下一段起点自动跟随；
  `role="slider"` 支持 ←/→ 微调 0.05 s（Shift 加速）；有问题（缺素材/未对齐分镜）黄条列出并可定位。
- **素材页**：视频/图片/音频网格，顶部对账「分镜要 M 个、盘上有 N 个、缺 K 个」。
- **媒体预览**：`/video-workbench/media?project=&rel=` 是带认证的字节流路由，`<audio>/<video>/<img>` 可直接用。

### 已知限制（真机验证后确认）

1. **右栏预览在工作台整页不可用**：`sidebar.right.pane.tab` 是会话作用域座位，而工作台是 `main` 整页，
   真机上打开工作台时没有挂载会话表面，`sidebarRight.openTab` 会抛 `no session surface is mounted`。
   已实现**页内浮层兜底**（`MediaOverlay`），用户照样能看能听；右栏页签保留给会话视图使用。
2. **拖拽是像素比例映射**：没有吸附、没有数值输入、没有撤销；只能拖段尾，不能拖段首或整体平移后续段。
3. **拖完波形不重采样**：波形按新宽度铺开，与真实音频长度会脱节（想更准要服务端按新时长重算 peaks）。
4. **拖动过程中不重算 issues**：显示的是上次保存的结果，靠「有未保存改动」提示区分。
5. **没有连续播放**：一次只播一段，没有播放头与多段连播。
6. **「只重配这句」当前会整批重配**：服务端 `startVoice` 只认 `force`，忽略 `keys`。
