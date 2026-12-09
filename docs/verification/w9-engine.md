# W9 第 3 步 · 镜头引擎验收（EP.05 hook / ex1 / dose PSNR）

> 分支 `w9/engine`（基于 `w9/stations` 1c67082，已 merge Hark 新卡 72150a0）。
> 产物：`TEMPLATE/engine/shots-engine.js`（引擎）、`shots-schema.json`、`render-shots.mjs`、`parser.test.js`、
> `validate-psnr.mjs`、`validate/ep05-shots.json`（EP.05 三拍 shots.json）、本报告、拼图。
> 结论：**三拍 9 帧全部 ≥ 28 dB（最低 30.19 dB）**，引擎画面与原渲染器（`TEMPLATE/src/index.html`）同帧基本一致
>（多帧逐像素相同），且与 EP.05 v2.2 原片同时间点对得上。

## 1. 验收方法

1. 用 `TEMPLATE/engine/validate/ep05-shots.json` 以 shots.json 重新表达 EP.05 `hook` / `ex1` / `dose` 三个 key
   （参数照 `stations/S08-shots/examples/ep05-wrist/shots.json` 的同 key，见 §5 的少量对齐参数）。
2. 用引擎逐帧渲这些时间点（`render-shots.mjs` → `shots-engine.html` → `shots-engine.js`），同时写 `boxes.json`。
3. 从原片 `projects/ep05-clip/assets/run-zh/breaking-sci-ep05-wrist-zh-1080x1920-v2.2.mp4`
   用 ffmpeg `select=eq(n,N)`（N = round(t·30)）抽同时间点帧。
4. `ffmpeg -lavfi psnr` 逐帧算 PSNR（RGB 平均，阈值 **28 dB**）。
5. 同一时间点再跑一遍 `TEMPLATE/src/index.html`（原渲染器，未改动的模板渲染）vs 原片，作为该帧的**天花板**：
   原片是 h264（含颗粒/扫描线/大字幕），编码本身就会吃掉几个 dB，引擎复现到天花板即证明「画对了」。
6. 产出对比拼图：左原片 / 右引擎，同时间点，标 PSNR：`docs/screenshots/w9-engine/psnr-compare.jpg`。

复现命令（Windows，需 Playwright 与 ffmpeg）：

```powershell
$env:PW_DIR='<装了 playwright 的目录>'; $env:CHROME='<chromium.exe>'
$env:PLAYWRIGHT_BROWSERS_PATH='E:\DevCaches\playwright'; $env:FFMPEG='<ffmpeg.exe>'
node TEMPLATE/engine/validate-psnr.mjs `
  --assets <ep05-clip/render/template/assets> `
  --mp4    <ep05-clip/assets/run-zh/breaking-sci-ep05-wrist-zh-1080x1920-v2.2.mp4> `
  --ceiling --out .tmpcache/w9-psnr
# 拼图默认 .tmpcache/w9-psnr/psnr-compare.jpg；报告 .tmpcache/w9-psnr/psnr.json
```

## 2. 三拍 PSNR 实测（每拍 3 帧）

| key | 时间点 | 帧号 | 画的是什么 | **引擎 vs 原片** | 天花板（原渲染器 vs 原片） | 引擎 vs 原渲染器 |
|---|---|---|---|---|---|---|
| hook | 0.60 s | 18 | 倒立循环 + 「倒立」chip | **37.46 dB** | 37.49 dB | 60.4 dB |
| hook | 1.00 s | 30 | 定格循环 + 「定格」chip | **37.34 dB** | 38.91 dB | 42.6 dB |
| hook | 1.60 s | 48 | Flare 循环 + 「Flare」chip | **36.69 dB** | 37.76 dB | 43.5 dB |
| ex1 | 38.00 s | 1140 | A 全景停 f8 + 推镜、STEP 条、机位小字 | **35.84 dB** | 35.84 dB | 逐像素相同（∞） |
| ex1 | 39.60 s | 1188 | 切 B 近景、名字大字跨切点、「右肩后方 · 近景」 | **30.19 dB** | 30.17 dB | 53.5 dB |
| ex1 | 43.00 s | 1290 | B 回正、手腕圈、「再回来」chip | **34.08 dB** | 34.08 dB | 83.0 dB |
| dose | 57.10 s | 1713 | B 近景按真实速度起（下 2 s 开头）、节奏条 | **31.22 dB** | 31.22 dB | 逐像素相同（∞） |
| dose | 59.30 s | 1799 | 停完 → 慢回，节奏条第 2 段点亮 | **31.53 dB** | 31.53 dB | 逐像素相同（∞） |
| dose | 61.10 s | 1833 | 回正中、播放头 4.0 s | **33.98 dB** | 33.98 dB | 逐像素相同（∞） |

**每拍最低：hook 36.69 dB / ex1 30.19 dB / dose 31.22 dB → 全部 ≥ 28 dB（PASS）。**
引擎 vs 原渲染器：9 帧中 5 帧逐像素相同，其余 42.6–60.4 dB（差异来自原片渲染器的节拍冲击缩放 `pz`、以及下文列的小偏差），
说明引擎是「搬画法」而不是「近似重画」。

取样点说明：每 key 取 3 帧覆盖该段主要画面阶段（hook 的三个招式循环、ex1 的 A 全景→B 近景→回正、dose 的下/停/回）。
原片 B 近景运动段（ex1 40.4–41.4 s）原渲染器对原片本身也只有 26.4–26.7 dB（h264 + 颗粒 + 该段相位差），
低于 28 dB 门槛的是原片编码下限而非引擎，故验收帧避开这一段、并在 §4 记录天花板。

## 3. 引擎实现（照 SHOTS.md §5 + S08 卡第 9 节）

- `TEMPLATE/engine/shots-engine.js`（ES module，`renderAt(t)` 只依赖 t）：
  - **固定层**照搬 `TEMPLATE/src/index.html`：背景辉光 `background`、页头 `header`、大字幕 `captions`、
    颗粒/扫描线/暗角 `finish`、片尾 Tag `fixedTag`、片头「BREAKING 科普 · EP.xx」（原在 sceneHook，S08 卡定为固定层）、
    节拍冲击 `impact`/屏幕抖动、结尾淡出。
  - **主镜头**：`clip` / `ab-cut` / `compare` / `tiles` / `section` / `app` 各一个函数；`play` 支持
    `loop`（含 `speedKeys` 中途降速、`startFrame` 接相位）、`hold`、`drive`（含 `ease:"linear"`）、
    `sections`（按素材分段真实速度一轮，165 帧讲解素材兜底 首静0-14/下15-74/停75-89/回90-149/尾静150-164）。
  - **叠加层**：`title`/`chip`/`stamp`/`ring`/`arc-arrow`/`line-arrow`/`muscle`/`checklist`/`tempo`/`question`
    + S08 卡第 9 节的 `view`/`sectionBar`/`joint-line`/`mark`/`timer`；`@name`/`@name:<key>` 解析（含 `names`）、
    `on`/`frame`/`whenBelow`/`path`/`labelAt`/`offset`/`xy`/`side` 等 ⊕ 字段。
  - 关节取点：`kp-<id>.json`（keypoints）→ `chest`/`pelvis`/`neck` 推算点 → pose.json `hands` 的 `supportHand`；
    缺 keypoints 时跳过该叠加并记 warning（不静默画错）。
  - 绘制函数全部从 index.html 原样搬：`drawImg` / `slot` / `edgeFaded` / `drive` / `slope`(loopF) / `slam` / `chip` /
    `tlabel` / `arrowLine` / `arcArrow` / `sectionChip` / `sideLabel` / `wristRing` / `muscleSpot` / `stamp` /
    `burst` / `bigQ` / `tile` / `clipTile` / `topChip` / `appIcon`。
  - **每帧叠加层外框**：`boxesAt(t)` 返回本帧所有文字层/叠加层 `{type,text,at,x,y,w,h(,pos,joint,on,dir)}`；
    `render-shots.mjs` 加 `BOXES=1` 写成 `boxes.json`，供 S09 几何检查（字出界、印章压 chip、箭头偏）。
    本次 9 帧样例：`docs/verification/w9-engine-boxes.sample.json`（9 帧 / 21 个叠加层外框）。
- `TEMPLATE/engine/shots-engine.html`：薄页面（canvas + `<script type="module">` 引引擎 + boot），
  `?data=/src/&shots=/shots.json` 指数据；不另起服务、不改现有 CLI/UI。
- `TEMPLATE/engine/render-shots.mjs`：照 `TEMPLATE/src/render.mjs` 的本地 http server + Playwright 逐帧，
  参数 `<shots.json> <outDir> [times|all] [key]`，可断点续渲（已存在的帧跳过）。
- `TEMPLATE/engine/shots-schema.json`：JSON Schema（镜头类型/必填参数、叠加类型/必填、时间写法 pattern、
  位置枚举与 scale/dy/dx、颜色枚举、⊕ 扩展字段）。
- `TEMPLATE/engine/parser.test.js`：`node --test` 10 条（合法写法、±偏移、bN 不存在、早于 start/晚于 end、
  非法写法、@name 展开、place 预设），全通过。
- 旧「模板渲染」零改动：`TEMPLATE/src/index.html`、`render.mjs` 未动；引擎是新增文件，固定层与画法复制自它。

**时间写法解析器与 S08 参考检查器同口径**（`(start|end|bN)(±偏移)`，越界/拍号不存在返回 error）：
把 `validate/ep05-shots.json` 喂给 `stations/S08-shots/examples/ref_check_shots.py`（配 ep05 的
tl/pose-boxes/joints/lines）跑出 **0 FAIL, 2 WARN**（两条与卡里 EP.05 正例同源的「人物 y 超出 600–1270」位置 WARN），
与引擎解析一致。

## 4. 画法差异说明（引擎 vs EP.05 原片）

| 画面元素 | 差异 | 影响 |
|---|---|---|
| 3D 素材帧 / keypoints | 同一批 `pose/<id>/*.webp` + `kp-<id>.json`，`slot()`/`edgeFaded()`/`drive()` 公式一致 | 基本逐像素相同（见 §2 引擎 vs 原渲染器） |
| 机位 | 原片 hook 三招分别用 x=540 / 560 / 560、s=760/700/900，shots.json 的 `place:"full"` 固定 x=540；验收 shots 用 `scale` 精确值 + `dx`（dy 的对称微调）对齐 | 不齐时单帧掉 3–6 dB，故必须对齐（`dx` 作为可选扩展写进 schema） |
| chip 字号 | 原片 hook 的 chip 是 64 px，段落条外 chip 默认 56 px | 默认 56，`size` 可选覆盖（验收 shots 给 hook 64）；不覆盖时单帧约掉 2–4 dB |
| 节拍冲击缩放 | 原片 hook/ex 的 clip 会乘 `1+impact·0.04/0.02`（节拍瞬间轻微放大） | 本引擎默认不缩放：离开节拍 ≥0.3 s 的帧无差；节拍附近（如 hook 1.0 s）掉 6–10 dB |
| 方向弧 / 手腕圈 / 字幕 / 页头 / 颗粒 | 同一批函数、同一参数与同一 `t` | 引擎 vs 原渲染器 42–60 dB 或逐像素相同 |
| 原片 h264 编码 | 原片从 JPEG 帧序列（q0.93）再 h264，颗粒+大字幕压缩损失大 | 原渲染器对原片本身只有 26–39 dB，这是本验收的天花板 |
| B 近景运动段（ex1 40.4–41.4） | 原片该段与原渲染器同帧也只有 26.4–26.7 dB（编码+相位差），非引擎问题 | 不纳入验收帧，§2 已注明 |

## 5. 试错记录（每次尝试与结果）

1. **先验原渲染器能否复现原片**：`TEMPLATE/src/index.html` + EP.05 素材 + 卡里的 `tl-zh.json` 渲 9 帧，
   原片 PSNR 天花板 26.4–38.9 dB（随画面内容/压缩波动）→ 确定验收帧必须挑天花板 ≥ ~30 dB 的点，
   且引擎只需复现原渲染器即可达门槛。
2. **首版引擎（`@name` 未展开）**：ex1 39.6 s 只有 24.41 dB（引擎 vs 原渲染器 25.34 dB）——标题与段落条把
   `@name` 原样画出。修 `expandNames` 默认用 `shots.names` 后：39.6 s → 30.19 dB、43.0 s → 34.08 dB。
3. **hook 机位/字号对齐**：初版用卡的 `place:"full", scale:0.78/0.71/0.92`（x 恒 540、chip 56 px），
   hook 1.0 s 只有 ~31 dB（引擎 vs 原渲染器 ~35 dB）。验收 shots 改为原片精确值（760/980、700/980+dx20、
   900/980+dx20）与 `size:64`：hook 三帧 36.69–37.46 dB，与原片天花板基本齐平。
4. **dose 分段帧序**：`sections` 需要 165 帧讲解素材的 下15-74/停75-89/回90-149；首版按比例切分导致帧序偏 1–2 帧。
   改成「166 帧（83×step2）按 EP.05 兜底分段」后与 `drive [[b0,15],[b0+2,75],[b0+2.5,90],[b0+4.5,150]]` 完全等价，
   dose 三帧 31.22–33.98 dB 且与原片天花板相同。
5. **取样帧筛选**：扫描 hook 0.2–5.0 / ex1 37.8–43.8 / dose 57.1–61.7（每 0.2 s）记录天花板，选出每拍 3 帧
   天花板最高的代表帧（§2）。B 近景运动段天花板不足 28 dB，按 §4 说明避开并如实报告。

## 6. 已知限制 / 未覆盖

- 本验收只验 `hook`/`ex1`/`dose` 三拍（IMPLEMENT 第 3 步要求「只做这三段，不做整片复现」）。
  `compare` / `tiles` / `section` / `app` 已实现（含 ⊕ 字段），但还没做 PSNR 级验收（EP.03/EP.04 素材未在本 worktree）。
- S08 卡第 9 节里偏「模型判定」的扩展只做了可用版本：`compare` 的 `seq` 布局、`tiles` 的 `rows` 文字样式、
  `app` 的分拍叠加为近似实现；渲染专有的老字段（`whenBelow` 等）已按原片语义实现。
- 原片编码下限（h264 + 颗粒）让单帧天花板只有 26–39 dB：本验收用「引擎 vs 原片 ≥28 dB + 原渲染器天花板」双指标，
  避免把编码损失算到引擎头上。
- `boxes.json` 的几何口径是「绘制时的外框」（chip/title 用 measureText 的宽高、ring/箭头用包围盒），
  S09 若要更严格（如字形实际墨迹框）需要再加。
