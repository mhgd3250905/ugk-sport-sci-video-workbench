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
