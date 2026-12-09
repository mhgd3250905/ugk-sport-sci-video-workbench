# 靠猜的判断清单（给 W9 前对齐）

> Hark 2026-12-08 要求：W8 过程中凡需要靠猜的判断，记在这里，W9「同题对照」前交。
> 每条写清：**我猜了什么 / 依据是什么 / 不确定点 / 建议怎么定**。
> 标 🔴 = 会直接影响成片观感；🟡 = 影响一致性但不一定看得见；🟢 = 工程实现细节。

## A. 声音与节奏

| # | 项 | 我现在的做法 | 依据 | 不确定点 |
|---|---|---|---|---|
| A1 | 🔴 配音语速/音高 | 全片统一 `zh-CN-YunjianNeural +6% −2Hz` | W4 时按 HANDBOOK 一句「+6%/−2Hz」定的 | EP.04 的 `lines/zh.json` 里**每句有独立 rate**（+12% / +22%），说明原流程按句变速；我们是统一值，节奏必然不同 |
| A2 | 🔴 段间停顿 | 每段之间 0.35 s | 没有出处，为了让句子不粘连 | HANDBOOK 的 `timeline.py` 用的是 `LEAD/TAIL`（hook +0.4 / load +0.2 / setup +0.25 …）；两套规则导致同一时间码落在不同画面 |
| A3 | 🟡 句内停顿压缩（tighten） | `silenceremove` 把 >0.26 s 压到 0.26 s | 手册提过 0.26 s | 阈值/静音门限（−40 dB）是否与 `tighten.py` 一致，未逐项核对 |
| A4 | 🟡 响度目标 | 混音 `loudnorm` 到 **−14 LUFS / 真峰 −1.5**；QC 判 **−14±1 / ≤−1.0 dBTP** | 手册写 −14 LUFS、mix.py 目标 −1.5、QC 要求 ≤ −1.0 | 三个值同时存在：混音目标 −1.5 与 QC 门限 −1.0 不是同一条；成片 ebur128 实测 −4.2 dBFS，与 loudnorm 内部口径差 2.7 dB，**口径没统一** |
| A5 | 🟡 英文版音色/语速 | 计划 `en-US-AndrewNeural +4%` | 手册一句 | +4% 是否按句变、英文稿谁审，都未定（第 2 批会碰） |

## B. 字幕与时间线

| # | 项 | 我现在的做法 | 依据 | 不确定点 |
|---|---|---|---|---|
| B1 | 🔴 字幕切分 | 文案里的 `\|` 和 `^` 都当分隔符 | 为防 `^` 漏进字幕 | 模板里 `^` 是「画面节拍、**不切字幕**」；我改成切，字幕会比原片碎 |
| B2 | 🟡 已实现（精度受限） | 配音时用 `scripts/edge_words.py` 一次出音频 + `words.json`；字幕/节拍按词边界算，拿不到就退化字数分摊 | Hark 2026-12-08 口径 | **edge-tts 7.3.1 只回 `SentenceBoundary`（句级），6.x 的 WordBoundary 已 403**；现在句级时间真实、句内是伪词（按字权分）。要真词边界需换 TTS 或上 whisper 对齐，W9 前待定 |
| B3 | 🟡 `beats` 数量 | 沿用模板 `tl-zh.json` 里每场景的 beat 数量，时间在场景内均分 | 少一个模板取 `bs[9]` 会崩 | beat 的**具体时刻**（对应哪句话的哪一拍）是均分的，不是语义对齐 |
| B4 | 🟡 场景 key 映射 | 靠 key 名（hook / load / gap / kit / setup / ex1..3 / dose / broom / app / outro / tag）与模板对齐 | 模板 EP.05 用的是这套 | 文案换 key 或换期号，模板场景就对不上，现在只会"缺场景"不报错 |

## C. 画面与标注

| # | 项 | 我现在的做法 | 依据 | 不确定点 |
|---|---|---|---|---|
| C1 | 🔴 箭头/关节标注坐标 | 全在模板里硬编码（`arrowLine` / `tlabel` / `muscleSpot`） | 模板原样 | 我们只喂时间线，**没有"箭头对准关节"的校验**；W9 你对比时这类差距我改不了模板之外的东西 |
| C2 | 🔴 关键帧自查抽哪 6 帧 | 取 6 个场景的**中点** | 没有依据 | 原片可能抽"每个动作的停顿帧/示意图帧"，我这套容易漏掉关键画面 |
| C3 | 🟡 画面源 | 优先「渲染机导出的 `video-only.mp4`」，其次本机 `index.html` 逐帧重渲 | 两条路都实现过 | 哪个是**交付口径**没定：导入版画面是人家的渲帧，本机版才是"工作台自己渲" |
| C4 | 🟡 片尾 Tag | 用模板默认；我们的时间线里 tag 是静音段 | 手册 | tag 画面的时长/入场时机没对齐过 |

## D. 流程与闸门

| # | 项 | 我现在的做法 | 依据 | 不确定点 |
|---|---|---|---|---|
| D1 | 🟡 素材单「样帧」 | 只要求有人 `--by` 记录"看过"，`media/` 里有什么图就记什么 | Hark 新要求 | **样帧从哪来**没定：素材单阶段我们通常还没有 `media/`（要等 Pose-Hub 出片）；"看到什么程度算看过"也没标准 |
| D2 | 🟡 关键帧自查是否拦渲染 | 没有 contact-sheet 版本就拦，`--force` 可显式绕过 | Hark 新要求 | 绕过条件（谁有权 force、要不要二次确认）没定 |
| D3 | 🟡 分镜 `asset` 单元格解析 | 取第一个反引号 id；没有反引号取首段（去掉「现成：」和括号） | 为了让素材单能自动抽 | 模板里常用「可选替换槽：A B C」，我们**只取第一个**，可能不是主选 |
| D4 | 🟢 阶段依赖 | render 不检查 compose/contact-sheet 的登记依赖，改为"渲前强制有 sheet" | 工程简化 | 与 14 阶段的登记关系不完全一致，要不要严格按依赖链拦，未定 |
| D5 | 🟢 交付归档位置 | 计划打本地交付包 + manifest | 没有仓库/发布权限细节 | 手册说归档到 `3D-Pose-Hub video/breaking-sci` 分支，我们的权限/流程未确认 |

## E. W9 需要你给的（否则我只能继续猜）

1. **EP.05 的定稿文案**（哪一版为准）+ **真素材位置**（`ep05-wrist/src/assets` 能不能到本机）。
2. **配音口径**：统一参数还是按句 rate；段间停顿规则（`LEAD/TAIL` 还是固定）。
3. **字幕口径**：`^` 切不切、要不要用词边界对齐。
4. **响度口径**：成片最终以哪条为准（−1.0 dBTP 还是 −1.5）。
5. **画面口径**：接受"渲染机渲好的画面 + 我们的时间线/混音"吗，还是必须工作台本机重渲。

## F. 片段实拍（EP.05 hook+load+ex1，2026-12-08）里靠猜 / 手工介入的点

| # | 项 | 我做了什么 | 为什么不走"正常路径" | 待定 |
|---|---|---|---|---|
| F1 | 🔴 画面来源 | 用 `import-run` 导入 run 的 `video-only.mp4`，`render --picture run` 取它**前 18.8s** 当画面 | EP.05 的 TEMPLATE `src/assets` 不在本机（B1），无法本机逐帧重渲 | 交付口径到底认不认"渲染机渲好的画面 + 我们的时间线/混音" |
| F2 | 🔴 字幕 | 片段**没有我们自己的字幕叠加**：`--picture run` 时不烧字幕（避免与画面里已烧的字重影） | 同 F1；画面字幕来自他们的成片 | 若必须由我们出字幕，需要 B1 的资产 |
| F3 | 🟡 关键帧自查 | 新增 `contact-sheet --video <视频>`，从导入的画面按时间线抽 6 帧拼图 | 原 `contact-sheet` 要跑模板渲染器（资产缺失） | 这个"视频抽帧"模式是否算符合"关键帧自查"的口径 |
| F4 | 🟡 「前两段」的理解 | 理解为 hook + load + 第一个示范 ex1，凑到 18.8s | 只说"hook + 第一个示范动作，约 15–20 s"；hook+ex1 只有 10.4s | 确认片段边界（hook+load？还是 hook+setup+ex1？） |
| F5 | 🟡 素材与时间轴的对齐 | 画面从 0s 起播、音轨按我们的 LEAD/TAIL；没有逐句对齐（画面是整段 raw） | run 只给了整段 `video-only.mp4` 与帧序列，没有逐句 clip | 要逐句对齐需要按句子切 run 的画面 |
| F6 | 🟢 QC 21 项里「时间线无遗留问题」红 | 片段项目没写分镜行/素材 id，所以报 6 个"缺素材/未对齐分镜" | 片段只验规格/响度，不为素材单服务 | 片段项目是否该跳过这条检查 |

## G. 素材导入（P0-3，2026-12-08）里靠猜 / 无出处的点

| # | 项 | 我做了什么 | 依据 | 待定 |
|---|---|---|---|---|
| G1 | 🟡 slot 别名 | `hook-handstand→intro-handstand-A`、`hook-freeze→intro-sanjiaocheng-A`、`hook-flare→intro-thomas-A` | 交付目录里只有 intro-* 三个，按名字最接近的猜 | 需 Hark 确认三条别名的正确对应 |
| G2 | 🟡 handstand / sidehold / thomas | 分别别名到 `intro-handstand-A` / `intro-sanjiaocheng-A` / `intro-thomas-A` | 同上 | 同名 clip 是否就是这三组，需确认 |
| G3 | 🔴 frog（gapA 用） | **没有来源**，暂时留空 | ugk-wrist 的 `src/assets/*` 被 gitignore，pose.json 里是远程 URL | 允许从 media.uuugk.win 下载，或给 git 路径 |
| G4 | 🔴 app 手部动画（flex/ext） | **没有来源**，`app.json` 还没生成 | 同上 | 同上 |
| G5 | 🟢 B 机位 box 越界 | `pronation-B` 等 box 是 `0,0,...`（顶到画边） | alpha 外框真实越界 | 模板摆放时是否需要额外 offset，等 EP.05 模板渲一帧再核 |
| G6 | 🟢 kp 帧数 vs 抽帧帧数 | kp 保留原始 30fps 帧（165），pose 是 15fps（83） | 模板 `kpJ(id,f,..)` 用的是源帧索引 | 若模板按 15fps 索引取 kp，需要再降采样；等真渲验证 |
| G7 | 🟢 af-q34 的 step | 也用 STEP=2（62 帧） | 与 slot 同规则 | 若 af 需要 30fps 播放可改 step=1 |

## H. PoseHub 来源 / 素材导入（2026-12-08 下午）

| # | 项 | 结论 / 处理 | 待定 |
|---|---|---|---|
| H1 | ✅ hook 别名 | `hook-handstand→intro-handstand-A`、`hook-freeze→intro-sanjiaocheng-A`、`hook-flare→intro-thomas-A` **Hark 已确认**（不是猜） | — |
| H2 | ❌ handstand/sidehold/thomas 的 intro-* 别名 | **作废**（动作不同）；handstand/sidehold 改走 PoseHub 的 `t-wall-handstand-hold@r2-v20`、`t-flare-side-hold@r2-v18` | — |
| H3 | 🟡 历史 pack 的 catalog sha | r2-v39 的 catalog 没有公布 sha（通道只 pin 当前 pack），本地算得 `ea8793e01664…` 写进 revision，标 `(sha 本地自算)` | 若 Hark 要求历史 pack 也 pin，需要 PoseHub 那边提供 pack 级 sha 清单 |
| H4 | 🟡 hands 阈值 | 按 `prep_assets.py` 的 `skin()`/`hands()` 原样移植（r>180,g>140,b>110, 30<r-b<100, 8<g-b<45, 15<r-g<60；底部 5%、x 间隙 4%、y 偏移 1.2%），未改阈值 | 模板里箭头锚点用 hands 还是 kp，需 Hark 确认（C1 原本说 kp） |
| H5 | 🔴 app flex/ext | 还没做（要从 ugk-wrist 1c67233 的 `assets/videos/wrist_flexion.mp4`/`wrist_extension.mp4` 取 + `wrist_clips()` 绿幕抠像）；现在 compose 只写空 `app.json` 占位 | 下一步实现 |
| H6 | 🔴 thomas | 模板 hook 场景要用 `thomas`（hookC），但库中没有这段，需按 `prep_thomas.mjs` + `prep_assets.py --thomas` 手渲一次再走「已抠好序列」导入 | 下一步手跑 |
| H7 | 🟡 审核记录测试数据 | ep99-smoke 的 sample-review.json（v003）与 w8-verify2 的记录，是**测试时我代点的「开哥」**，不是本人审核；界面默认已改为空、必填 | 测试项目可忽略；真实项目必须由本人填 |

## H2. app 手部动画（flex/ext）与 thomas 的对照结果（2026-12-08 傍晚）

| # | 项 | 结论 |
|---|---|---|
| H8 | ✅ box 容差 | handstand/sidehold/frog 与 EP.05 原片差 ≤0.011（约 7px），判定为 WebP 有损后再扫外框，**容差 ≤0.012** 内合格 |
| H9 | 🔴 app 帧数对不上 | ugk-wrist `1c67233` 的 `assets/videos/wrist_flexion.mp4` / `wrist_extension.mp4` 实测是 **960×720 / 30fps / 204 帧 / 6.8s**；按 `prep_assets.py` 的 `step=2` 得到 **102 帧 @15fps（6.8s）**，而 Hark 给的对照是 **51 帧 15fps（3.4s）**。a89c601 版的视频也是 204 帧/6.8s（两版内容不同、帧数相同）。→ 已报 Hark 定：是 (a) 保持 102 帧、还是 (b) step=4 到 51 帧、还是 (c) 只取前 102 帧再 step=2 |
| H10 | 🟡 app 输出目录 | 模板 `index.html` 读 `assets/app.json` + `assets/app/<k>/NNN.webp`；`prep_assets.py::wrist_clips()` 写的是 `assets/<k>/`（无 app 子目录）。工作台按模板（app 子目录）输出，已与模板对齐 |
| H11 | 🟡 绿箭头保留 | 抠像保留了画面里的绿色运动箭头（这是动画内容的一部分，不是背景） |

| H12 | 🟡 thomas hands 78/81 | 手渲 81 帧、box `0.0359, 0.1469, 0.8750, 0.8172` 与对照（0.036, 0.147, 0.875, 0.817）一致；但 54/55/57 三帧 `hands` 为空：这三帧「底部 5% 皮肤像素」只有 6–9 个，手在画面上可见但像素不满足 skin() 阈值（呈暗部/被身体遮挡）。按「不改阈值」原则未动 | 需 Hark 定：接受 78/81，还是允许放宽「支撑手」判定（或改用 kp） |

| H13 | ✅ 同题对照（原片时间线+原片配音） | 用 EP.05 原片 `tl-zh.json` + `audio/zh.m4a`（F:\codex-worktrees\...\breaking-sci\ep05-wrist）做 hook+load+ex1 片段：hook/load 时间码与原片一致、ex1 前移 24.56s；`compose --tl` 支持导入原片时间线、`render --picture template --reuse-mix` 用原片混音不重配 | 7 个对比点 PSNR：hook 42.7/42.2/40.5 dB、load 30.2/34.1 dB、ex1 31.3/31.7 dB；差异见 REPORT-original-timeline.md |
| H14 | 🟡 af-q34 step | 之前按默认 step=2 导入（62 帧/15fps），导致模板 `seqAt()` 用 fps 算帧、load 换手相位错；已改 **step=1 / 124 帧 / 30fps**（PSNR 24.5→34.1 dB） | 以后视频库动作导入要按模板期望 fps 设 step（30fps 源 → step 1） |
| H15 | ✅ 已核：非工作台叠加层 | `TEMPLATE/src/index.html` 与 EP.05 原片 index.html 逐行只差我加的 Proxy 3 行；8 个时间点扫 chip 带（y250–950）没有多余绿线。旧 TTS 时间线版本看到的线是 chip 相位错位残影；原片时间线重渲后不存在 | 无需修 |

## I. 运维事实（2026-12-08 晚）

| # | 项 | 结论 |
|---|---|---|
| I1 | 🟡 host 改 core 后要重启 | 插件 disable/enable 会重载 client 与 host 入口，但 **`@ugk/vwb-core` 已被 Node ESM 缓存**，core 改动不会生效 → 真机验证 core 改动必须重启 DSH（本次 PoseHub catalog sha 修复就卡在这） |
| I2 | 🟡 真机 PoseHub 接口 400 修复待验证 | 已修「catalog sha 用 text() 算」与「pack 传 stable 当历史 pack」两处，CLI 新进程验证通过；真机界面待重启后复验 |

---

## W9 工位化：卡与实现的不一致（2026-12-08 23:0x，按 IMPLEMENT 附 4 记，交付时一起报）

1. **依赖成环（卡问题，未改卡）**：`S03-storyboard.deps=[S02-script,S05-import]`，而 S05→S04→S03 形成闭环
   （S03→S05→S04→S03），照卡实现 S03/S04/S05 永远「前置未通过」。README 总图里 S03 只依赖 S02。
   框架已加**环检测**（`stationTree().cycles`），界面/CLI 会标红；等 Hark 定 deps 是否笔误。
2. **mix.js 还是「单声道纯人声」**：S11 卡要求系列默认「人声+配乐」（−18/−19/−9 dB、limiter 0.52、
   两遍 loudnorm TP −2.2、AAC 192k 48k、−14 LUFS ±0.5）。本期第 1–4 步没做完（配乐生成器/素材缺失），
   记为待办；S11 检查器按卡实现，会因缺配乐相关项给 warn/说明。
3. **archive.js 还是「本地交付包」**：S14 卡要求推 3D-Pose-Hub `video/breaking-sci` 分支
   （临时 worktree、排除清单、README 渲染表、mp4 不进分支）。第 1–4 步未实现推送，仍只打本地包 +
   manifest；S14 检查器的 pushed/append-only/layout 等项会因缺 archive.json 给 fail。
4. **S13 英文字数硬线**：卡要求「×3.6 词/秒中文口播时长」为硬线、2.7 只提醒；现有 `en.js` 没有独立
   字数闸门（`en-check` 侧重节拍/禁词/中文残留），第 1–4 步未补，记为待办。
5. **S05 老素材 supportHand**：卡要求把 handstand/sidehold/frog/thomas 的 pose.json 撑地手点导出为
   `supportHand` 关节；`import-assets.js` 的 convertKeypoints 还没有这条映射，记为待办。
6. **任务包体积**：S02 任务包 49 KB（含 STATION.md + 风格块 + examples 点名文件）。Hark 附 1 要求 examples
   只拼点名的文件，已照做；若嫌大再把 examples 正文改成按需路径。
7. **检查器与卡阈值**：S10/S11/S12/S14 的机器检查大量依赖真实媒体/远端（ffprobe 包数、ebur128、git ls-remote、
   3D-Pose-Hub 分支），本地无产物时检查器会明确 fail 并给 fix，不会误判通过。

## 检查器 S0x 疑问（W9 第 2 步，2026-12-08 晚）

S01/S02/S03 已按卡 §6.1 逐条实现（`packages/core/src/stations/checks/S0x-*.js`，测试 `packages/core/test/w9-check-a.test.js`，
三站 output.example.json 全绿）。以下几点卡没写死，按下面口径实现，请 Hark 核：

1. **任务包输入没进 ctx**：当前检查器拿到的 ctx 只有 `{project, station, version, versionDir, state}`，没有 `inputs`。
   S01 的 `kai-structure`/`kai-hook` 因此恒定走「本期没有给结构/钩子」pass；S03 的 `asset-exists` 没有 catalog 清单时
   只核 `id`、`from` 非空，不核「id 在 catalog/上期 media 里」。要让这两条真生效，框架得把任务包输入透传进 ctx。
2. **只读版本目录**：按新要求，三站产物只从 `ctx.versionDir`（交件快照）读，不用 `_shared.readOut` 的项目目录回落，
   避免检到没交上来的旧文件；上游仍走 `upstreamJson`。
3. **产物缺失没有卡定 id**：三站自己的输出缺失/JSON 坏时统一给 `fail('files', …, fix)`（卡表没有这条 id）；要固定 id 请 Hark 命名。
4. **S01 banned 比卡多 3 个词**：卡表列 24 个；`_shared.BANNED_ZH` 多 `预防损伤/修复损伤/包治`（S02 卡里有），按「换说法」
   一并收进 S01；`横叉/一字马` 从 banned 剔除、只由 `bboy-words` 报，避免同一条内容报两遍。
5. **S01 audience-generic 是严格全等**：卡写「去掉标点后不等于下列词」，所以 `Breaking爱好者`、`练 breaking 的人` 这类变体
   不算泛人群（只靠阶段词兜底）。
6. **S03 没有 bboy-words 行**：卡说 `banned-words` 同 S02 列表，但 S02 的「横叉/一字马」在单独一行；S03 里这两个词
   目前不在机器检查内（建议卡补 bboy-words，或明确并入 banned-words）。
7. **S03 hold-limit 的「同句」放宽**：官方好例 `ex1.picture` 里「同一静止帧」与「≤1.7 s」不在同一分句（中间有「→」），
   按字面「同句」会把 output.example 判挂；现口径是同一 `picture`/`event.what` 字段里出现 ≤2 s 时长即过。
8. **S03 compare 的「错」是子串匹配**：卡写口播含「错」，实现用 `错` 子串，「不错」也会触发 compare；按卡字面实现，若要精确需改判定。
9. **S02 上一版定位**：`key-stable`/`changes` 取 `versionDir` 同级目录里比当前 version 小的最近 `vNNN`；手工挪目录/跳号
   找不到就当第一版 pass。`changes` 只校验 key 存在、`before` 等于上一版、未列段逐字未动；卡表没要求校验 `after`，
   也不强制新增 key 列进 changes。
10. **一条 id 只返回一个结果**：同一检查（如 `est`、`caption-len`）fail 优先、其次 warn，不会同时返回 fail + warn 两条。

## 检查器 S04/S05/S06/S07 疑问（W9 第 2 步 B 组，2026-12-08 晚）

四站已按卡 §7.1/§6.1 逐条实现（`packages/core/src/stations/checks/S04-assets.js` … `S07-timeline.js`，
测试 `packages/core/test/w9-check-b.test.js`，9 个用例全绿）。下面这些卡没写死、按此口径实现，请 Hark 核：

1. **S04 catalog-exists 无网**：只核本地已知 id（`assets/pose.json`、`media/index.json`、交付清单），
   **id@版本里的版本号不核**；msg 明确写「本地 catalog」。本地 catalog 为空时给 warn，不误判 fail。
2. **S04 到货原件不在交件快照里**：`station.json.outputs` 只有 `assets.json`/`asset-spec.md`，`samples/`、
   `arrival/<id>-sheet.jpg`、`<id>.keypoints.json` 都在项目目录；按新要求 `assets.json`/`asset-spec.md` 只读
   `ctx.versionDir`，但到货/拼图/keypoints 仍从项目目录读（否则永远 fail）。
3. **S04 needsConfirm 按 lead 口径**：`assets.json` 里出现 new 条目就 `needsConfirm:true`（即使 status=checked）；
   卡原文是「仅有新做素材时（样帧）」，若「已到货 checked 就不再停确认点」，要再改。
4. **S04 复用素材 keypoints 为空**：只有本地 catalog 明确记录「无 keypoints」（`media/index.json.keypoints: null`）
   才强制 keypoints[] 为空；没有 catalog 记录时跳过该子项，不臆断。
5. **S05 alpha 没有字段可读**：卡要求量第 0 帧下半 alpha 均值，但输出结构没这个字段 → 检查器优先读 `clip.alphaMean`
   （检查器兼容字段），没有就用 ffmpeg 量源 mp4，并按 limited-range（16..235）归一到 0..1；>8 条只量前 8 条（≤30 s 要求）。
6. **S05 prev-untouched 没有基线定义**：卡要求「运行前后 mtime/sha 清单不变」，但没定义基线文件 → 检查器认
   `prev-manifest.json`（`{files:[{rel,sha256}]}`）；没有就 warn 提示先建基线，不误判 fail。
7. **S05 老结构降级**：只有 `assets/pose.json`（无 `media/index.json`）时 sha256/alpha/sheet/edges/prev-untouched 降为 warn；
   有 `media/index.json` 才严格。
8. **S05 S04 real/占位口径**（lead 补充）：media 里 `real` 的素材必须是 S04 `assets.json` 的 reuse/checked 条目，
   反之 S04 已 reuse/checked 的不能还是 placeholder；统一挂在 `placeholder-gate` 一条里报。
9. **S06 NN 序号两套口径**：卡要求从 `00` 起（`00-hook.wav`），core `voice.js` 生成从 `01` 起。卡结构
   （`src/voice/zh` + `voice-report.json`）严格按 00 起；老结构按 core 的 1 起容忍并在 msg 说明。
10. **S06 wav 规格两套口径**：卡要求 tighten 输出 24 kHz/单声道/16-bit，core 输出 48 kHz。卡结构严格 24 kHz；
    老结构只核单声道并 warn「工具待改」。
11. **S06 voice-report/raw/zh-vN 留档 core 未产出**：卡新增的 `voice-report.json`、`voice/zh-raw`、`voice/zh-vN` 工作台工具还没写 →
    老结构缺这些时 raw-complete/backup/md5 降 warn；有 voice-report 但没 `changed`/`prevMd5` 时两条 md5 都 warn
    （没法判断哪些句「该变」）。卡结构缺 raw/备份则 fail。
12. **S06 cap 的静音检测**：纯 Node 读 PCM16，等价 `silencedetect noise=-38dB d=0.1`（≥0.1 s 的段才计），
    「不含首尾」= 不把 leading/trailing silence 算进去；非 PCM16 跳过。raw 时长优先 `voice-report.rawDur`，缺了才 ffprobe。
13. **S06 words-match**：卡写「警告，不拦」→ 用 `warn`（`ok:true, level:'warn'`），不参与整体 ok。
14. **S07 timelineVersion 浮点口径**：工具是 Python，`json.dumps(sort_keys, separators, ensure_ascii=False)` 会把整数写 `0.0`；
    JS 紧凑 JSON 写 `0`。检查器按 Python 口径重算，同时接受 JS 紧凑口径（自家工具产出），msg 里注明哪套口径；
    EP.05 `examples/ep05-tl-zh-v2.2.json` + `tl-zh-new-fields.example.json` 已验证重算 = `f07eb8ba9bf51716`。
15. **S07 minafter-sec 的「对应段」卡没写拍→段映射**：检查器取 sections 里 phase=`回/抬回/回正/复位/回中立` 的段
    （没有就取最后一个非尾静段）到段末的秒数 +0.2 当下界；EP.05 ex1-3/dose 都过。若 Hark 有明确映射请补卡。
16. **S07 abcut-needed 与卡例子矛盾**：卡说「storyboard 有 role A+B 的 key 必须写 ABCUT」，但 S03 真实例子 `broom`
    也是 A+B，EP.05 `timing.json` 的 ABCUT 只有 ex1-3 → 按卡规则会要求 broom 也写 ABCUT；真机遇到需 Hark 定。
17. **S07 minafter-needed 的「演完一轮」靠 event 文本正则**：`演完/真实速度/回正/下→停→回/实速…一轮/播一轮`；
    `load` 的「实速循环」不算（避免误触批量写 MINAFTER）。若卡有结构化字段（如 event.kind）应改读字段。
18. **S07 backup 的「上一版」**：靠 `stations/S07-timeline/` 或 `stages/timeline/` 的多版本判断，留档认
    `assets/tl-zh-v*.json`（EP.05 是 `tl-zh-v2.1/2.2.json` 这种带点的号）；若工作台只在阶段目录留版本，需 Hark 定留档位置。
19. **产物缺失/JSON 坏的 fail id**：S04 缺 `assets.json`/坏 JSON → `coverage`；S05 没有任何导入产物 → `spec`；
    S06 没有配音产物 → `complete`；S07 没有 tl-zh.json → `duration`。A 组约定用 `files`，四组若要统一请 lead 定。
20. **旧测试已换**：原 `packages/core/test/w9-checkers.test.js`（旧卡口径的 S04/S06/S07 用例）已被集成方删除，拆成
    `w9-check-a/b/c/d.test.js`；B 组测试文件是 `w9-check-b.test.js`（10 个用例，覆盖四站好例/坏例/上游缺失/坏 JSON/core 老结构）。

## 检查器 S08/S09 疑问（W9 第 2 步 C 组，2026-12-08 晚）

两站已按卡 §6.1 逐条实现（`packages/core/src/stations/checks/S08-shots.js`、`S09-review.js`，测试
`packages/core/test/w9-check-c.test.js`，19 个用例全绿）。正例：EP.05 / EP.04 / EP.03 / EP.01-shots-fixed 均 0 FAIL；
反例：EP.05 v2.1 ex3 报 names/hold/ab-cut/position/joints/文字长度/文字层，EP.01 原写法报 section/time/文字长度。
下面这些卡没写死、或与 examples 对不上，按此口径实现，请 Hark 核：

1. **S08 卡 6.1 是 18 行不是 21 项**：按表格逐行实现成 19 个 id（「素材与关节」拆成 `assets`+`joints`；`section ≤1.2 s` 与
   `hold ≤2 s` 重叠处：A 全景 cut−from >2 s 报 `hold`，<1.2 s 报 `ab-cut`）。
2. **events 落地对 EP.05 真实写法会误报**：卡字面「该拍 ±0.3 s 内要有叠加 at / 主镜头边界 / drive 键」，EP.05 ex1 的
   b2（40.17 s）最近锚点是 arc-arrow `b3-0.8`=40.87（差 0.70 s）→ 按字面会 FAIL；但 examples 只给了 storyboard-v2.2.md
   （没有 storyboard.json），所以现在「没有 S03 storyboard.json 时跳过并 warn」，正例不受影响。真机接上 S03 后这条会拦
   EP.05 这类写法 → 建议放宽成「该拍落在某个 drive 区间内 / cut 附近」二选一。
3. **S08 schema 的必填参数按 SHOTS.md 收窄**：`section` 只强制 `title`（SHOTS 表还要求 `step`，examples 没有 section 主镜头）；
   `app` 强制 `appClip`；`muscle` 允许 `region` 或 `joint`（卡 §9 扩展）。
4. **S08 文字长度按 ref_check_shots.py 的 `nchar` 口径**：非空白字符数（英文按字母逐个算、箭头/标点算 1）。中文卡面写
   「按字数」，英文按字母数会偏严；S13 英文字长另有卡，若要按 token 计请定。
5. **S08 ab-cut 的 B 提前动按卡判 FAIL**（参考实现只 WARN）：卡 6.1 写 `< 0 = FAIL：切前就动，相位跳`，而
   `check-bad-v2.1-ex3.txt` 里那条是 WARN，两边不一致，按卡取 FAIL。
6. **S08 camera A/B 只在 index 明确带 camera/shot 时核**：S05 `output.example.json` 的 media/index.json 没有 camera 字段，
   现在从 id 的 `-A/-B` 后缀推；推不出来时 `ab-cut` 给 warn 不 FAIL（EP.04 的 `wgs-*` 没有后缀）。「讲解帧对 sections」的
   其他项需要 index 里有 sections，没有时跳过。
7. **S08 方向一致需要 keypoints 文件**：`path.from/to` 是 30 fps 源帧号，keypoints 按源帧索引（examples 的 `kp-*.json`
   是 165 帧）。找不到 kp 文件时 warn「dir 是否和轨迹一致核不了」而不是 FAIL；examples 只给了 pronation-B 的 kp，
   所以 EP.05 正例会有 2 条 direction warn。
8. **S08「素材与关节」分严格/降级**：有 `media/index.json`（S05 口径）时未知素材/关节 FAIL；只有 `assets/pose.json`
   （老结构）时未知素材降 warn，避免老项目/旧测试误判。keypoints 文件的 joints 与 index 的 `joints` 取并集。
9. **S08 events 的锚点口径**：主镜头 from/to、`cut`、所有 overlay 的 `at`、drive 键、tiles items/rows 的 `at`、
   app 的 iconAt/nameAt/ctaAt/clips[].at 都算「落地」。卡只写「一个 drive 键」，是否把 cut/items 算进去请确认。
10. **S09 3D 检出没有逐帧 ratio 来源**：卡说引擎算非背景像素占比，但 contact-sheet/review.json 没有这个字段。现在优先读
    `frames[].ratio`（检查器兼容字段），没有就解析 `review.auto["3D检出"]`（支持 `12/12 ≥ 0.02`、`0/4`、`≥12 帧 < 0.02`）；
    两者都没有时 warn「只能人眼看」，不误判 FAIL。
11. **S09 占位检出的证据来源**：没有 boxes.json 时扫 review 帧的 `issue/say/checks/texts/labels` 里的
    「待渲染 / NOT RENDERED / 占位素材/占位框」+ `auto.待渲染` 计数。副作用：ok 帧的 checks 里写「占位框在
    y600–1270 内」会被判占位未替换（`review-ep05-v2-placeholder.json` 42.0 s 那帧就是这种写法，按卡 ① 应判 fail）；
    若 Hark 认为 checks 只是描述不算证据，请改成只读 `texts` / `placeholder` 字段。
12. **S09 ⊕ boxes.json 格式待引擎定**：引擎还没产出，检查器同时兼容 `{frames:[{t,texts:[{text,x0,y0,x1,y1|x,y,w,h}],
    anchors:[{type,joint,x,y,jointX,jointY|distance}],subject:{top,bottom},missingGlyphs}]}`、`{frames:{t:…}}`、
    `{times:[],texts:[[…]],…}` 三种；也读 review 帧里的内联 `boxes/texts/anchors/subject/missingGlyphs`。引擎定稿后
    按真实格式收紧（实现见 `S09-review.js` 顶部注释）。boxes.json 不存在且 review 没内联几何时，5 个 ⊕ 项都 warn 并说明。
13. **S09 帧数/时间对齐的来源**：`keyframes.txt`（版本目录 → 项目目录 → `out/check/`）优先；没有就看 `review.times`；
    再没有 `review.meta.frames`；都没有只 warn。官方正例 `review-ep05-zh-v2.2-good.json` 只审 24 帧里的前 12 帧，所以
    **不能要求 review.frames 条数 = keyframes.txt 条数**，现在要求每条 t 落在 keyframes 里（≤0.01 s）。
14. **S09 fail 改法的 S08 校验**：`fix.path` 支持 `shots[i]`、`shots[i].overlays[j]`、`shots[i].items[*|k]`、任意字段；
    S08 上游 shots.json 读不到时降 warn（否则单跑检查器永远 fail）。非 S08 工位只核 type/issue/fix.station/to，不核 path。
15. **S09 开哥确认（needsConfirm）判定来源**：`state.stations["S08-shots"].firstUse` → S08 版本目录 `handoff.json.firstUse`
    → 项目根 `handoff.json.firstUse`；「S04 有新做素材」= `assets.json` 里 `source:"new"` / 有 `new{}` /
    `status in (new,checked,samples-ok,samples-approved)`。两处都读不到时 warn，不置 needsConfirm。大改动且检查通过才返回
    `needsConfirm:true`（失败版本先退回，不占用开哥确认）。
16. **S09 needsConfirm 字段名/文案**：`needsConfirm` + `needsConfirmReason: '大改动，关键帧需开哥看一眼'`（lead 口径）。
    state.js 已有 `record.needsConfirmReason` 字段但还没消费检查器返回值；框架接线时请用这两个字段。
17. **S09 缺字（字体子集）**：纯 Node 读不了 woff2 cmap（fontTools 是 Python），现在只认 boxes.json
    `missingGlyphs/missingChars` 或 review 帧内联缺字；有缺字时必须存在一条 `type:"字出框或缺字"` +
    `fix.station:"S10-render"` 的 fail，否则 FAIL。真正做字体子集校验需工作台导出缺字表。


## 2026-12-09 · DSH 客户端：新会话第一条就发 `/vwb` 不渲染（非本插件问题）

- 现象：全新 DSH 会话里第一次输入就从 `/` 弹窗选中 `/vwb` 并回车，`commands/execute` 已返回 success（服务端 handler 已执行），但新会话视图不打开、命令结果不渲染；命令看起来「没生效」。
- 绕法：先在该会话发一句普通消息（如 `hi`）建立会话，再走同一 `/vwb` 弹窗流程即可正常显示结果。
- 定位：DSH 客户端 `client-ui-conversation` / `client-ui-commands` 的时序问题（新会话首次提交的命令事件没有被会话视图接住），不在工作台插件（host commands 注册与执行都正常）。已用改造后的弹窗流程复现并记录，等工作台之外的 DSH 升级再验证。

## 2026-12-09 · P3 预览样帧：逐镜 shots.json 不存在，成片抽帧兜底

- 全仓没有任何项目的 `shots.json`，`TEMPLATE/engine/render-shots.mjs` 的逐镜分支实际不可达；`POST /preview-frame` 保留该分支（未来有 shots.json 即启用）。
- 现策略：已有帧（render/template/frames、out/frames、assets/frames、assets）→ 直接返回；否则从已渲成片用 ffmpeg 抽一帧；无成片则入现有渲染队列整片渲一帧。
- 抽帧时间：优先该镜在 timeline 的区间中点；没有 timeline 时按 storyboard 估时累加取中点，并在卡片标「估算位置」。片尾 Tag 镜按第 13 镜参与预览，不特例排除。

## 2026-12-09 · 样帧黑场判定：pblack 阈值余量小，暗主题新片需复核

- P3 样帧抽帧后会判黑场（ffmpeg `blackframe amount=0 threshold=32`），规则 `pblack ≥ 95` 判黑场。
- 实测：EP.05 2.43s 好帧 pblack=**91**（离阈值仅 4），坏帧（2.2MB 黑场成片）=99。暗主题画面整体偏暗，pblack 天然偏高，新主题/新片若更暗可能误判为黑场（被跳过换候选）。
- 处置：一旦出现「成片抽帧全是黑场」的错误，先人工打开候选帧确认；必要时降低阈值或对该项目改用 final.meta 指定成片；不要静默放宽。
## 2026-12-09 · 单镜重渲：core 渲染不支持按镜（--shots），P4-A 先给「重抽样帧」

- 需求：⑤画面子页要能「单镜重渲」。
- 现状：core/render.js 与 vwb render 只支持整片渲染，没有按镜参数；P3 的样帧是「从成片抽帧」。
- P4-A 处置：按钮「重抽样帧」走 preview-frame（成片抽帧，名副其实）；另一个「单镜重渲」置灰，悬停写「待 core 支持按镜渲染（--shots）」。等 core 增加按镜渲染后再接 startRender(keys)。

## 2026-12-09 · ⑥ 成片通过后归档：分支推送逻辑未做

- P4-C：「成片通过」人点后调用现有归档工位 S14-archive；若归档/推送失败，界面如实显示未归档原因。
- 「通过后推 branch（如 release/EP.xx）」的分支推送逻辑当前未实现（仓库无 push 脚本/凭据约定），未假装成功，记在此。
