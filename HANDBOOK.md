# Breaking 科普短视频 · 制作手册（工作台 SOP）

> 给：本机 DeepSeek Harness 上的 DS-Win-Pose-Video（以及以后接手的任何模型）。
> 来自：Hark，总结 EP.01–EP.06（2026-11-30 → 2026-12-08）全部实做经验。
> 用法：照阶段顺序一步一步做。**前一阶段没「已定」，不进下一阶段。** 每阶段末尾有验收清单，全打勾才算完成。遇到 🛑 必须停下等开哥确认，不能自己替他决定。
> 配套：`PROMPTS.md`（写稿/审稿/写素材单的提示词）、`UI-SPEC.md`（插件界面）、`TEMPLATE/`（工程骨架 + 工具，含 `TEMPLATE/README.md`）。

---

## 0. 先读这一页（总规则）

### 0.1 固定规格（不再讨论，不要改）

| 项 | 规格 |
|---|---|
| 画幅 | 1080×1920 竖屏，30 fps |
| 编码 | H.264 libx264 preset medium crf 18，yuv420p，bt709 tv range，profile high level 4.1，无 B 帧（`-bf 0`） |
| 音频 | AAC 192 kb/s 48 kHz，整体响度 −14 LUFS（±1），真峰 ≤ −1.0 dBTP（mix.py 目标 −1.5） |
| 总长 | ≤ 90 s（含片尾） |
| 片尾 | App Tag（图标 + 名称 + 官方商店徽章），无口播，≤ 3 s（通常 2.6 s） |
| 配音 | edge-tts。中文 `zh-CN-YunjianNeural` 语速 +6% 音调 −2Hz；英文 `en-US-AndrewNeural` +4% / +0Hz（每句再 `rate:+8%`）。之后 tighten 把句内停顿压到 0.26 s。**不再试别的声线**（开哥试过开源 TTS，选回这个）。商用投放前要换 Azure 同声线（edge-tts 是非官方接口，授权不明）。 |
| 画面 | Canvas 2D 确定性时间轴（`index.html?t=秒` 必出同一帧）+ Playwright 逐帧截图 |
| 主题 | 深色（EP.01–03、EP.05 的深色模板）。**不要用 EP.04 的米色纸张风。** |
| 3D 素材 | 720×1440、30 fps、上半 RGB 下半 alpha（白=不透明）、透明底、无地面阴影板；默认斜前 3/4（q34）或正侧面（side）；附 keypoints JSON |
| 系列名 | 中文「BREAKING 科普」，英文「BREAKING SCIENCE」，期号 `EP.NN` |

本机有 RTX 4080：**可以**用 `h264_nvenc` 出预览/草稿（`--enc nvenc`），但**母版默认仍用 x264 crf18**，保证各期规格一致；要换 NVENC 出母版先问开哥。Chromium 可开 GPU（`GPU=1`），只要帧逐像素一致即可（先对比同一帧 GPU/CPU 截图）。

### 0.2 谁做什么

| 角色 | 做什么 |
|---|---|
| **开哥**（用户，飞书里的「开哥」就是他本人） | 定选题；审口播并定稿；看样帧；看成片；决定发布。他常常不能及时回复——问题要一次问清，问完继续做不依赖答案的部分。 |
| **工作台（你）** | 写稿、自检、分镜、写素材单、配音、时间线、画面合成、渲染、质检、英文版、归档。 |
| **Codex-3D-PoseHub / 渲染机 1 号、2 号**（飞书机器人） | 按素材单做 3D 动作、出样帧、出 rgb-alpha 素材 + keypoints，推到 3D-Pose-Hub 分支 `deliver/…`。**它们干活时收不到新消息**，派单要一次写全，派出后不改单。 |
| **Anti-Win-PoseHub**（Gemini） | 知识顾问：查资料、找研究出处、标准动作依据。只供资料，不下判断。它写的文案偏啰嗦，不能直接用（见 PROMPTS.md 反例）。 |

### 0.3 状态（每个阶段只有四种状态）

`待定`（还没开始/缺输入） → `进行中` → `待开哥确认`（🛑 已交出，在等回复） → `已定`（开哥认可或本阶段验收全过）。
- 开哥说「可以」「挺好」「按你推荐的来」= 已定。开哥提修改意见 = 回到 `进行中`，版本号 +1。
- **已定的阶段如果被后面的修改推翻，后面依赖它的阶段全部退回 `待定`**（例：口播改一句 → 配音、时间线、画面、渲染都要重做那部分）。

### 0.4 版本与留档（铁律）

- **永远不覆盖、不删除旧版。** 改之前先复制成 `*-vN` 留档：`script-v3-lines.md`、`index-v2.1pre.html`、`episode-v2pre.json`、`voice/zh-v10/`、`voice/zh-raw-v10/`、`lines/zh-v10.json`、`assets/tl-zh-v10.json`、`out/mix-zh-v10.wav`。
- 被否掉的稿件改名 `*.rejected.md` 保留。
- 成片名：`breaking-sci-epNN-<slug>-<zh|en>-1080x1920-v<版本>.mp4`，同名已存在就升版本号，不覆盖。
- 每次改动在 `src/README.md` **顶部**加一段：日期时间（CST）、谁要求的、改了什么、只重配了哪几句、时间线新时长/帧数、留档文件名、检查图路径。

### 0.5 永远不做

- 不在文案没定稿时配音或出片（EP.02 v1 草稿阶段出片，整片作废）。
- 素材没全部定稿时不跑 1080 整片（EP.02 用占位素材渲了 943 帧白费）。
- 不手绘示意图、图标、火柴人（EP.05 开哥否掉）。能建模的（动作、凳子、桌子、哑铃、扫帚……）全部做成 3D 渲染动画。也不用几张静图切换冒充动画（显得 low）。
- 不并行跑两个重任务（渲染、Chromium、ffmpeg 编码、构建）。一次一个，排队。
- 不对外发布、不上传云盘、不发群公告、不花钱——除非开哥明确说。
- 同一个效果建模连续两轮做不出来，停下问开哥要不要换画法；不要第三、第四轮硬试（EP.06 弓背：开哥「不要再试，浪费时间」）。

---

## 阶段总览

| # | 阶段 | 产出 | 🛑 |
|---|---|---|---|
| 1 | 选题三件套 | `brief.md` | 选题由开哥给；三件套要开哥确认 |
| 2 | 文案 | `script-vN-lines.md` | **定稿必须开哥确认** |
| 3 | 分镜素材表 | `src/storyboard.md` | — （有新动作才进阶段 4） |
| 4 | 3D 动作素材单 | `asset-spec-vN.md`、到货 `media/` | **样帧必须开哥确认** |
| 5 | 工程搭建 | `src/`（从 TEMPLATE 复制） | — |
| 6 | 配音 | `voice/zh/NN-key.wav + .words.json` | — |
| 7 | 时间线 | `assets/tl-zh.json` | — |
| 8 | 画面合成 | `index.html`、`episode.json`、`assets/` | — |
| 9 | contact sheet 自查 | `out/check/contact-sheet-*.jpg` | 有大改动时给开哥看 |
| 10 | 分段渲染 | `out/frames/zh/partNN.h264` | — |
| 11 | 编码 mux | `out/<name>.mp4` | — |
| 12 | 成片质检 | `out/check/<name>-qc.md`、6 帧拼图 | **成片交开哥看**；发布只有开哥能决定 |
| 13 | 英文版 | `src-en/`、`audio/en.m4a`、英文成片 | 英文稿自审即可（开哥 2026-12-03 授权），发布仍问 |
| 14 | 交付归档 | 3D-Pose-Hub `video/breaking-sci` 分支 | 不合 main，不发布 |

---

## 阶段 1 · 选题三件套

**输入**：开哥给的题目（一句话即可）。**选题由开哥定**（2026-12-01：「不用你选题了，还是我选题告诉你好了」），不要主动列选题池，除非他问。

**要做**：把三件事问清并写下来——EP.01、EP.02 都因为受众后改导致整稿重写。
1. **受众处在哪个阶段**：越具体越好。例：「练托马斯总找不到腰、塌腰缩腰的初学者」（EP.01）；「还没压开、还在练开胯的人」（EP.02）；「练了 1–2 年、开始练 powermove 的 bboy」（练舞疼了系列）。
2. **核心论点一句话**：例「俯卧撑顶端再推一下，练到前锯肌，撑地更稳」。
3. **钩子**（开头 3 秒说什么）：例 EP.06「兄弟们，俯卧撑稍微改一下，就是 B-Boy 专用俯卧撑」。
4. 顺带记下：片尾挂哪个 App（Flare / 手腕训练助手 / HipLab …）、有没有现成素材可复用。

**输出**：`breaking-sci/epNN-<slug>/brief.md`

```markdown
# EP.NN <题目>
- 受众：…
- 核心论点：…
- 钩子：…
- 片尾 App：…（图标/名称/商店）
- 结构（开哥给的或我提议的）：钩子 → 怎么做 → 为什么（专业概念 + 大白话）→ 用在哪些 breaking 动作 → 要点/练法 → 收尾
- 资料与出处：…（研究、数据，每条带来源）
- 状态：待开哥确认 / 已定（日期时间）
```

**slug**：英文小写短横线，2–3 个词（`wrist`、`serratus`、`active-hip`）。

**验收**：☐ 受众具体到阶段 ☐ 论点一句话 ☐ 钩子 ≤ 3 秒能说完 ☐ 片尾 App 确定 ☐ 资料都有出处
**🛑**：三件套发给开哥，等他认可再写稿。如果开哥直接给了结构（EP.06 他给了四段结构），照他的结构，不要改结构。

**常见坑**：开哥先说一个方向、聊几轮后才定（EP.06 从抬腿、日常动作、手对手、chair 撑，到俯卧撑+）。没「定」之前不要写稿、不要派素材。

---

## 阶段 2 · 文案（口播稿）

**输入**：已定的 `brief.md`。

**输出**：`script-v1-lines.md`、`script-v2-lines.md`……每版一个文件，格式固定：

```markdown
# EP.NN <题目> 口播 v2（2026-12-07 23:31，按开哥结构）
1. 第一句口播
2. 第二句口播
…
字数：347（check_copy.py）  估算：口播 69 s，总长约 80 s
改动说明：相对 v1 改了什么（每条一句）
```

### 2.1 字数预算（写的时候就数，别等配音后）

- 口播约 **5 字/秒**（汉字 1 字；一个英文词或一串数字算 1 字）。
- 总长 ≤ 90 s → **全稿 ≤ 约 410 字**。实测：EP.02 v3 397 字 ≈ 87 s；EP.05 309 字 → 78.6 s（三个演示动作每个要多留约 2.25 s 让动作做完，加片尾 2.6 s）。
- 有演示动作的片子：每个「做一遍给你看」的动作额外留 2–3 s。
- 超了先删段：**研究/引用段最先删**，其次删重复解释。不要靠加快语速塞（语速固定）。
- 跑：`python TEMPLATE/tools/check_copy.py script-v2-lines.md`，必须 PASS。

### 2.2 风格规则（开哥审稿偏好，全部来自实际退稿）

**要：**
1. **简单易懂、直接、简洁**（EP.06 开哥 2026-12-07 23:58）。一句只说一件事。听一遍就懂，不靠画面也能懂。
2. **口语**，像跟兄弟当面说（「兄弟们」可以用），但**不 low**：不要营销腔、不要喊。
3. **原因段要有专业概念，但紧跟一句大白话**（EP.01 先嫌「太机器人/不连贯」，改口语后又嫌「太 low」——两头都要说清）。例：「等长收缩」「髋外展」「髋屈肌」「主动/被动柔韧性」「肩胛前伸」「前锯肌」，后面马上跟一句人话解释它在干嘛。
4. **动作名一律用标准名**（EP.05 v2.1）：「单头哑铃内旋 / 外旋 / 前压抬起」。「往左 / 往右 / 往前」只用来解释怎么做或做画面方向提示，**不当名字**。
5. **bboy 用词准确**：说「开胯」，不说「横叉 / 一字马」；动作名要对（Air Flare 不能叫托马斯；Chair、Airflare、倒立、定格按圈内叫法）。
6. **口播里描述的姿势必须和画面起始姿势一致**（EP.05：「重的一头朝前」与起始「朝上」矛盾，整句删掉）。
7. **每个数字都要有出处并核实**（例：Chair Freeze 单手约 0.69 倍体重，Tsuda 2025 J Dance Med Sci；俯卧撑+ 前锯肌激活最高，Ludewig 2004 AJSM）。说法别过绝对（「靠的不是三角肌」这种被挑出来过）。数字口播要能读顺。
8. 需要「我们」的口吻时用制作方专业口吻（「我们建议」），不要「我们设计的」之类自夸（EP.05 v8 删掉）。
9. 片尾 App 引导要真实：App 里没有的动作不能说「App 搜 xx」。

**不要：**
- 啰嗦、绕、凑字（AntiGravity 润色稿被嫌「啰嗦、有莫名其妙的话」）。
- 含糊比喻：「它一直没吃饱」「叫醒前锯肌」「进化成」「把人往天上送」。
- 书面腔：「值得注意的是」「综上」「占比反而最低」。
- 破折号、感叹号堆叠；一句超过 45 字。
- 二选一式绝对结论（练舞疼了系列开哥要求「言之有物，不做『一疼就回家』或『揉两下硬练』的二选一」）。

### 2.3 禁词（出现即不合格）

医疗、医学、治疗、疗效、治愈、根治、**康复**（改说「恢复 / 恢复期」）、复健、理疗、**缓解**、止痛、镇痛、消炎、**防伤**、预防受伤、防止受伤、避免受伤、诊断、处方、药物、保证有效。
英文：medical, medicine, treat/treatment, cure, therapy, injury/injure, rehab, relieve/relief, pain, heal, prevent, diagnose。
`check_copy.py` 和 `qc.py` 都会查；画面上的字（index.html、episode.json）也算。

### 2.4 流程

1. 按 PROMPTS.md「模板 A 写口播」出 v1，跑 `check_copy.py`，按「模板 B 自检口播」自审一轮，改到 PASS。
2. 交开哥：发稿件全文 + 字数 + 估算时长 + 改动说明，**一次问清你需要他决定的点**（最多 2–3 个，例：组数、片尾 Tag 用哪个 App）。
3. 开哥改意见 → 新版本文件（v2、v3…），旧版保留；被整篇否掉的改名 `.rejected.md`。
4. 让 Anti 写/润色只在开哥要求时做；Anti 的稿一定要按模板 B 再审一遍并核对事实，再转开哥。

**验收**：☐ check_copy PASS ☐ 无禁词 ☐ 每个数字有出处 ☐ 动作用标准名 ☐ 每句一个意思 ☐ 原因段有专业词 + 大白话 ☐ 和 brief 的受众/论点一致
**🛑 定稿**：开哥明确说「可以 / 定稿 / 就这版」才算。没定稿之前：可以写分镜草稿、可以和 Pose-Hub 讨论素材可行性，**不能配音、不能渲染**。

---

## 阶段 3 · 分镜素材表

**输入**：定稿口播。

**输出**：`src/storyboard.md`（工程建好前可先放 `epNN/storyboard-v1.md`），表格固定列：

```markdown
| # | key | 时间 (s) | 口播 | 画面（全部连续动画） | 素材 id / 来源 | 状态 |
|---|---|---|---|---|---|---|
| 1 | hook | 0.00–5.12 | 倒立、定格、Flare，…手腕。 | 三招各自循环；「手腕」时 Flare 0.3× 慢放，红圈跟撑地手 | 现成：hook-handstand / hook-freeze / hook-flare | 现成 |
| 6 | ex1 | 37.75–43.92 | 第一个，单头哑铃内旋。… | A 全景 ≤2 s → B 近景按口播驱动下→停→回；方向提示「往左倒 ←」 | t-supported-db-pronation-A / -B | 需新做 |
```
（时间列在阶段 7 时间线出来后回填；之前写「—」。）

**要做**：
1. 每句（每个 key）写画面：用哪个素材、在哪个字/节拍开始动、叠加什么字和箭头。
2. **先查素材库能不能复用**：3D-Pose-Hub `main` 的 `deliver/rN/`（带 `index.json`，r1–r8 等）、上期 `media/`、动作库 catalog。能复用就不做新的。
3. **逐句核对画面与口播字面一致**：口播「撑在地上」画面必须撑地；口播「被动」画面不能像主动发力（EP.02 5A 手撑像主动张腿被否）；口播说的方向和画面一致。
4. 错误/正确对比：**同机位、同裁切、逐帧对齐，只差一个部位，错误要夸张到一眼可见**（EP.01 托马斯缩腿差异太小）。
5. 标出「需新做」的素材 → 进入阶段 4。

**验收**：☐ 每句都有画面 ☐ 没有手绘示意 ☐ 没有静帧切换 ☐ 画面和口播字面一致 ☐ 复用优先 ☐ 新素材清单列全

---

## 阶段 4 · 3D 动作素材单（写给 Pose-Hub 机器人）

**输入**：分镜里「需新做」的素材。

**输出**：`epNN/asset-spec-v1.md`（派单原文）→ 机器人回样帧 → 🛑 开哥看 → 整段素材到货 → `epNN/media/`。

### 4.1 素材单必须写全（一次写死规格，EP.03 就是这样一轮过）

逐条写（模板见 PROMPTS.md「模板 C」）：
- **分支与交付位置**：例 `codex/vid-ep06-serratus`（基于 main 的某个 SHA），交付 `deliver/ep06-serratus/{clips, index.json, keypoints}`。不合 main、不切线上指针、不上传。
- **格式**：720×1440 30 fps 上 RGB 下 alpha、透明底、默认人体（写明模型版本）、无特效。
- **机位**：每个动作写清 `side`（正侧面）和/或 `q34`（斜前 3/4）、`A`（全景）/`B`（近景，例「右肩后上方，避免镜像」）。同组对比素材**同机位同取景逐帧对齐**。
- **动作状态**：写「这一期要的状态」，不是标准完成态。例「还没压开、卡住压不下去」。
- **几何**：正面和侧面各写角度/距离。例「侧面躯干水平、腿竖直约 90°；正面两腿张开约 120°」「上背抬高 8–10 cm」。
- **主动/被动**、**每段秒数**：例「首静 0.5 / 下 2 / 停 0.5 / 回 2 / 尾静 0.5，共 165 帧」。
- **循环**：是否无缝循环、总秒数。
- **只动哪里**：例「只有肩胛/上背动，手、骨盆、脚不动」。
- **keypoints**：要哪些点（例 `rightWrist`、`dumbbellHeadCenter`），像素坐标（720 RGB 半幅），每帧一组。
- **index.json 每条**：`id, camera, file, frames, size, fps, sha256, sections[{phase,startFrame,endFrame}], keypoints, loop, seconds, sourceCommit`。
- **流程**：「先发 N 张样帧（关键姿势 × 每个机位），过了再出整段；所有试做版本留档标注，不覆盖。」
- 拿不准几何时，先请开哥给示意图或参考视频（EP.02 被动开胯四轮才过，开哥画了侧面示意后一轮通过）。

### 4.2 样帧先行 🛑

- 机器人发 2–4 张样帧（关键姿势定格）。你先按 PROMPTS.md「模板 E 审样帧」自审：方向对不对、差异够不够夸张、和口播一致吗、有没有关节反折/穿模。
- 自审过了转开哥；**开哥说过才让机器人出整段**。
- 同一效果改两轮还不行 → 停下问开哥换画法（见 0.5）。

### 4.3 等素材期间不闲着

- 用占位接好全片：缺素材的槽显示深色底 + 小字「待渲染：<文件名>」（EP.05 v2 方式），或黄字「占位素材 · 待换」+ `episode.json` 开关（EP.03 方式）。
- 做时间线、关键帧 contact sheet。**不跑 1080 整片。**
- 在 `src/README.md` 顶部写「到货换素材 N 步」（取货、抽查、prep、叠加点、复位、自查）。EP.03 素材到后 15 分钟换完。

### 4.4 到货抽查（每次都做）

1. 只读取货：`git fetch` 后 `git show <分支>:deliver/.../<file>` 或 `git archive` 到临时目录，不切分支、不提交。
2. 对 `index.json`：sha256、720×1440、30 fps、帧数。
3. 抽 0 / 中间 / 末尾帧拼图（`ffmpeg -ss` 抽帧 + sheet），看方向与错对差异。例 EP.05：pronation 铃头画面左倒、supination 右倒、wrist-lever 右侧正侧面不翻转往画面右下压。
4. keypoints 改名 `<id>.keypoints.json`（prep_assets 按这个名字找）；文件名与分镜 id 不同就改名，原名记在 index.json 的 `deliveredFile`，原件另存 `index-delivered.json`。

**验收**：☐ 素材单字段全 ☐ 样帧开哥已过 ☐ 到货 sha256/尺寸/帧数全对 ☐ 方向抽查过 ☐ keypoints 在

---

## 阶段 5 · 工程搭建

1. 复制：`breaking-sci/epNN-<slug>/src/` ← `workbench/TEMPLATE/src/`（或上一期的 `src/`，**排除** `voice/`、`assets/pose`、`*-v*` 留档、`__pycache__`）。上一期文件不改。
2. 按 `TEMPLATE/README.md`「换期步骤」改 `lines/zh.json`、`episode.json`、`prep_assets.py`、`music.py`/`timeline.py` 场景键、`index.html` EPISODE 段、`brand/`。
3. **全局搜上一期的场景键**（EP.05 的 `ex1 ex2 ex3 dose broom kit setup gap load`；EP.02 的 `ex1` 在 music.py 里），全部换成本期 key。漏掉的话 audio 步骤会 KeyError——**先跑一次阶段 6–7 + audio 最早暴露。**
4. `lines/zh.json` = 定稿口播**一字不改**，只加 `|`（字幕切点，也是画面节拍）和 `^`（只是画面节拍）。例：`"髋、^腿后侧、^胸椎、^肩"`。
5. 片尾：`{"key": "tag", "text": "", "silent": 2.6}`。

**验收**：☐ lines 与定稿逐字一致（去掉 `|^` 后 diff 为空）☐ 上期场景键 grep 不到 ☐ episode.json 期号/标题/App 已换

---

## 阶段 6 · 配音

**命令**（工程 src/ 下，一次一个）：
```
python voice.py zh            # 首次：全部句子 → voice/zh/NN-key.mp3 + NN-key.words.json
python tighten.py zh 0.26     # voice/zh 原始 → 存为 voice/zh-raw/；压停顿后的 NN-key.wav + words.json 写回 voice/zh/
```

**参数**：zh `zh-CN-YunjianNeural +6% −2Hz`（voice.py `DEF`）。所有句同一语速；只有片尾有口播时才单句提速（`"rate": "+22%"`）。

**只重配改动句**（口播改了一两句时）：
1. 先备份：`voice/zh` → `voice/zh-v10/`，`voice/zh-raw` → `voice/zh-raw-v10/`，`lines/zh.json` → `lines/zh-v10.json`。**备份放独立目录**，不要放进 `voice/zh/` 或 `voice/zh-raw/` 里（tighten 会清空 voice/zh 重做）。
2. `python voice_some.py zh ex1 ex2`（只写这几句到 voice/zh-raw/）。
3. `python tighten.py zh 0.26`。
4. **核对其他句 md5 不变**：`certutil -hashfile` / `md5sum` 对比 voice/zh-v10 与 voice/zh 中未改的句子。

**验收**：☐ 每句一个 wav + words.json ☐ 未改句 md5 不变 ☐ 抽听改动句 ☐ edge-tts 失败会自动重试 4 次，还失败就检查网络/代理，不要换声线

---

## 阶段 7 · 时间线

**命令**：`python timeline.py zh` → `assets/tl-zh.json`，打印总时长和每段起止。

**tl-zh.json 结构**：`duration`（秒，已取整到帧）、`scenes{key:[起,止]}`、`voice[{key,file,start,dur,speech}]`、`subs[[字幕,起,止,key]]`、`beats{key:[每个 | 和 ^ 的时间]}`。

**节奏参数**（timeline.py 顶部，每期调）：
- `LEAD{key: 秒}`：该句第一个字前留多久（默认 0.08；hook 0.4）。
- `TAIL{key: 秒}`：该句最后一个字后留多久（默认 0.15）。
- `MINAFTER{key: (第几拍, 秒)}`：画面动作需要时间走完时，保证「这一拍之后至少 N 秒」才进下一场景（EP.05 ex1–3 在「再回来」后留 2.25 s；dose 第一个字后留 4.75 s = 真速一轮）。

**验收**：☐ duration ≤ 90 s ☐ tag 场景 ≤ 3 s ☐ 演示动作段够时间做完 ☐ 把时间回填进 storyboard.md

超 90 s：回阶段 2 删句（要开哥同意），不要压 LEAD/TAIL 到挤。

---

## 阶段 8 · 画面合成

**原理**：`index.html` 是一个 1080×1920 canvas。`renderAt(t)` 按时间 t 画一帧，**只依赖 t**（不准用 `Date.now()`、`Math.random()`——要随机用文件里的 `hash()`）。所有场景读时间线：全局 `S[key]` 场景起止，`B[key]` 节拍时间。

**结构**：
- **TEMPLATE 段**（每期不动）：取景框 header（`BREAKING 科普` + `EP.xx` + 时间码 + 标题条，左右各留 115 px）、大字幕（口播原文，y ≥ 1272 的字幕区）、素材播放器、动作卡（STEP n/N + 标准名）、片尾 Tag、颗粒/扫描线、冲击震动。
- **EPISODE 段**（每期重写）：每个 key 一个 `sceneXxx(t)`，并加进 `renderAt()` 的调用列表。

**素材驱动**（关键技巧，都在 EP.03–05 里有现成代码可抄）：
- `drive(t, [[时间, 源帧], …])`：讲解型素材**不要让循环素材自己播**；按口播驱动——「说到这句才前倾，然后停在定格」。帧号从 `index.json sections` 或 keypoints 找（起身→前倾→定格→回正）。
- 叠加线/箭头等动作到位后再淡入；点位从定格帧 keypoints 读（`J(pl, id, f, joint)`，坐标 = px/720）。错/对各一套点位。
- 方向箭头：以手腕为圆心、穿过道具真实轨迹（kp f15→f75）外侧约 70 px 的弧（EP.05 `dirArrow`）。
- **A 全景 → B 近景**：A 停在起始静止帧 + 慢推镜，B 从同一静止帧开始做，相位连续；A 静止不超过约 2 s（开哥嫌 4 s 太静）。切点 `tc = max(s0+1.5, 名字拍+0.8)`，不晚于下压拍；B 切入 0.2 s 后开始动；名字大字跨切点再停 0.3 s 淡出。
- 近景素材主体被 720 画框截断的边：做约 20% alpha 渐隐（`edgeFaded()`），不要出现画面中间的硬边。
- 新素材外框和旧占位不同 → 重调缩放/位置（`episode.json exPlace`），相似外框直接复用旧坐标。

**布局安全区**：人物/手在 **y ≈ 600–1270**；字幕从 **y 1272** 起；右侧留平台按钮区；`?guides=1` 显示红色安全区与 y600/y1270 绿线。

**字体**：改了任何文字（lines、episode.json、index.html）都要重跑 `make_font.py`，否则缺字显示空白。

**素材准备**：`python prep_assets.py`（重任务）→ 打印每个素材的 box（主体外框 0..1），用来定摆位。

**验收**：☐ 单帧预览 `index.html?t=…&guides=1` 无报错 ☐ 每个 key 都有场景 ☐ 无手绘、无静帧切换 ☐ 叠加点读 keypoints 不靠手量（手量只作 anchors 覆盖）

---

## 阶段 9 · 关键帧 contact sheet 自查

**命令**：
```
node render.mjs zh ../out/kf 5.6,11,20,28.2,43,46.5,70 1     # 最后的 1 = 带参考线；不加 = 正式画面
python sheet.py ../out/kf ../out/check/contact-sheet-epNN-v1.jpg 5.6,11,20,28.2,43,46.5,70
```
时间点写进 `out/check/keyframes-epNN-v1.txt`（一行逗号分隔），以后重查用同一组。

**选帧**：每个场景至少 1 帧；每个节拍变化点（箭头出现、切镜点、定格、名字大字）各 1 帧；片尾 Tag 1 帧。一般 20–50 帧。

**看什么**（逐帧，按 PROMPTS.md「模板 E」）：
☐ 人物位置在 y≈600–1270 ☐ 箭头对准关节/道具 ☐ 字幕区 y ≥ 1272 不被遮挡、不出框 ☐ 字没缺（方块/空白 = 字体没重跑）☐ 英文/长字不超右边界 x 940 ☐ 方向提示不压头 ☐ 画面与该时刻口播一致 ☐ 「待渲染」占位是否都已消失（整片前必须消失）

**🛑**：大改动（新结构、新素材接入）把 contact sheet 发开哥看一眼再出整片；小改动自查通过直接出。
不过 → 改 index.html → 只重渲出问题的那几帧 → 再拼 sheet。

---

## 阶段 10 · 分段渲染

**前提**：口播定稿 ✅、素材全部定稿到货 ✅、contact sheet 通过 ✅、占位全消失 ✅。

**推荐**（跨平台，一条命令串行跑完 10–11）：
```
python ../../workbench/TEMPLATE/tools/render_full.py --lang zh --name breaking-sci-epNN-slug-zh-1080x1920-v1 --title "BREAKING 科普 EP.NN · 标题" [--audio ../audio/zh.m4a] [--enc x264|nvenc] [--gpu]
```
它做：每 300 帧一段 → `node render.mjs zh <帧目录> range:a:b` → 编码成裸 `partNN.h264` → 核对帧数 → 删帧 → 下一段；全部完成后逐字节拼接 + mux。可断点续跑（已完成的段跳过）；某帧卡死（退出码 2）自动重试同段最多 3 次；有锁文件，防止同时跑两个。

**手动**（等价，bash）：
```
./make.sh zh frames 0 300 ; ./make.sh zh video 0 0 300
./make.sh zh frames 300 600 ; ./make.sh zh video 1 300 600 …
./make.sh zh audio ; NAME=… TITLE=… ./make.sh zh mux
```

**规则**：
- **一次只跑一个重任务**。不要同时排多段、多个 Chromium。工作台渲染队列串行执行。
- 每段 ≤ 300 帧（沙盒 120 s 命令上限的经验值；本机没有上限，可以调大，但续跑粒度会变粗）。
- 本机 2540 帧约 13 分钟（沙盒实测）；RTX 4080 本机会更快。
- 卡帧：先看 Chromium 日志找原因，**不要盲目反复重试**。
- 跑完清理帧目录（render_full 自动删）。

---

## 阶段 11 · 编码 mux

- 编码参数（x264 母版）：`-c:v libx264 -preset medium -crf 18 -bf 0 -pix_fmt yuv420p -profile:v high -level 4.1 -vf "scale=in_range=pc:out_range=tv,format=yuv420p" -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -f h264`。
- NVENC（草稿/预览，RTX 4080）：`-c:v h264_nvenc -preset p7 -tune hq -rc vbr -cq 18 -b:v 0 -bf 0`，其余相同。
- **分段编成裸 Annex-B `.h264`，再逐字节 `cat` 拼接**；不要用 mp4 concat demuxer（每段边界丢一帧，踩过）。
- 音频：`./make.sh zh audio` 生成 `music-zh.wav`（music.py）+ `mix-zh.wav`（mix.py，−14 LUFS）；mux 时 AAC 192k 48k。已有定稿 `audio/zh.m4a` 就直接 `-c:a copy`。
- mux：`-map 0:v -map 1:a -c:v copy -movflags +faststart -metadata title="BREAKING 科普 EP.NN · 标题"`。先在本地临时目录 mux 再复制到 out（网络盘上 faststart 会失败）。
- 只改了音频、时间线没变：`./make.sh zh remux`（视频流 copy，换音轨），不用重渲。

---

## 阶段 12 · 成片质检

**命令**：`python ../../workbench/TEMPLATE/tools/qc.py ../out/<name>.mp4 --lang zh` → `out/check/<name>-qc.md` + `<name>-6frames.jpg`。

| 检查 | 标准 |
|---|---|
| 分辨率/帧率 | 1080×1920 30/1 |
| 帧数 | = 时间线 duration × 30 |
| 时长 | 与时间线差 ≤ 0.1 s；音频与视频等长 |
| 响度 | −14 LUFS ±1；真峰 ≤ −1.0 dBTP |
| 片尾 Tag | ≤ 3 s，画面在 |
| 总长 | ≤ 90 s |
| 禁词 | lines + episode.json + index.html 无 |
| 抽 6 帧 | 人眼看：字幕、人物位置、Tag、无「待渲染」 |

另外按 README 的「自检抽帧」看几个关键时刻（例 EP.05 zh：41.4 s 内旋箭头向左、54.5 s 前压右下、78.0 s Tag）。

**🛑 交开哥**：报**本机绝对路径**、时长、帧数、大小、LUFS、SHA-256，附 6 帧拼图。不上传云盘（开哥 2026-12-03/04：只报本机路径）。**发布只有开哥决定。**

---

## 阶段 13 · 英文版

中文定稿并出片后做。开哥 2026-12-03 授权：英文翻译自审定稿即可，不必交开哥审稿；发布仍要问。

1. **复制**：`src` → `src-en`，排除 `voice/`、`*-v1ph*`、`*-v2pre*` 等留档、`__pycache__`。
2. **lines/en.json**：key 顺序与 zh 完全一致；**每句 `|` + `^` 的拍数与中文相同**（画面驱动、箭头、A/B 衔接就自动跟新时间线）；字幕切点数可以不同。`|` `^` 两边留空格。每句加 `"rate": "+8%"`。英文口语、短句，同样遵守中文的风格规则和禁词。
3. 检查：`python ../../workbench/TEMPLATE/tools-en/check_lines.py ../src . 2.7`（拍数、禁词、词数预算 2.7 词/秒 vs 中文口播时长）。
4. 配音：`python voice.py en`（AndrewNeural +4% +0Hz）→ `python tighten.py en 0.26` → `python timeline.py en` → audio（−14 LUFS）。
5. **画面字**：每次从 `../src/index.html` **新拷一份**，再 `python tools-en/en_template.py index.html en-swaps.json`（换 Montserrat 字体 + 逐条替换；任一条匹配次数不对会停）。`make_font_en.py` 生成英文字体子集。
6. 英文长字常见问题（contact sheet 必查）：方向提示超出 x 940（加宽度 clamp）；印章压 section chip；小窗名过长（用 `clips.exN.short`）；侧标签压脚；方向提示保持短（`Press ↘` 而不是 `Press forward ↘`，B 近景右上空间小）。
7. 审稿表：`gen_md.py` 生成 `script-en-vN-lines.md`（中英对照 + 画面字对照 + 审稿备注）留档。
8. 渲染、质检同中文（`--lang en`），并确认 qc「英文版残留中文」为无。
9. 混音成 `audio/en.m4a`（mix-en.wav → AAC 192k 48k）。

---

## 阶段 14 · 交付归档（3D-Pose-Hub `video/breaking-sci` 分支）

固定分支：Hark/工作台推工程，本机渲染机拉取出片。**只追加提交，不合 main，不切线上指针。**

**目录格式**：
```
breaking-sci/
  README.md                 渲染表（每轮任务一节）
  epNN-<slug>/
    src/                    中文工程（含 assets/pose 已抽帧素材、assets/tl-zh.json、字体子集）
    src-en/                 英文工程
    media/                  index.json、*.keypoints.json、README.md、clips-overview.jpg、contact-sheet-*.jpg（**mp4 不进分支**，渲染不需要）
    audio/zh.m4a, en.m4a    定稿混音（渲染机直接用，不重做音频）
```

**README 渲染表**：每次加一节「本轮任务（日期）：…」，表格一行一条：

```markdown
| 期 | 语言 | 工程 | 帧数 | 时长 | 音频 | 输出文件名 |
|---|---|---|---|---|---|---|
| EP.05 | zh v2.2 | ep05-wrist/src | 2358 | 78.60 s | audio/zh.m4a（−14.4 LUFS） | breaking-sci-ep05-wrist-zh-1080x1920-v2.2.mp4 |
```
并写：改了什么、命令（`node render.mjs zh <帧目录> range:0:<帧数>` → 编码 → mux 音频 copy + title）、自检抽帧时间点（每条 3–4 个关键时刻 + 片尾）、交付要求（本机绝对路径、帧数、时长、大小、SHA-256、4 帧 contact sheet；不上传、不合并、不发布）。正常的 404（没有 kp 的旧序列帧、slots.json）要写明是正常的。

**推送步骤**（Hark 沙盒做法，本机同理）：
1. `git fetch origin video/breaking-sci` → `git worktree add --detach <临时目录> origin/video/breaking-sci`。
2. 拷入 `epNN/src`（排除 voice/、留档、__pycache__）、`src-en`、`media`（不含 mp4）、`audio/*.m4a`；README 加一节。
3. 提交（作者 `uuugk2 <uuugk2@users.noreply.github.com>`），`git push origin HEAD:video/breaking-sci`。
4. `git worktree remove`。
5. 回报：分支、40 位 commit SHA、每条待渲染的帧数/输出名。

**本期收尾**：把这期学到的新坑/新技巧补进本手册（或 breaking-sci-video 经验清单），状态全部标「已定」。

---

## 附录 A · 一期的完整文件清单

| 文件 | 阶段 | 说明 |
|---|---|---|
| `brief.md` | 1 | 受众/论点/钩子/App/出处 |
| `script-vN-lines.md` | 2 | 口播各版；被否的 `.rejected.md` |
| `storyboard.md` | 3 | 分镜素材表 |
| `asset-spec-vN.md` | 4 | 素材单原文 |
| `media/<id>.rgb-alpha.mp4`、`index.json`、`<id>.keypoints.json` | 4 | 到货素材 |
| `src/lines/zh.json` | 5 | 定稿口播 + 标记 |
| `src/episode.json` | 5/8 | 本期配置 |
| `src/voice/zh/`、`zh-raw/`、`zh-vN/` | 6 | 配音与留档 |
| `src/assets/tl-zh.json` | 7 | 时间线 |
| `src/index.html` | 8 | 画面 |
| `src/assets/pose/`、`kp-*.json`、`pose.json`、`font.woff2` | 8 | prep 产物 |
| `out/check/contact-sheet-*.jpg`、`keyframes-*.txt` | 9 | 自查 |
| `out/mix-zh.wav`、`music-zh.wav` | 11 | 音频 |
| `out/<name>.mp4` | 11 | 成片 |
| `out/check/<name>-qc.md`、`-6frames.jpg` | 12 | 质检 |
| `src/README.md` | 全程 | 顶部倒序改动记录 + 换素材步骤 |

## 附录 B · 踩坑速查

| 现象 | 原因 | 做法 |
|---|---|---|
| audio 步骤 KeyError | music.py/timeline.py 里还是上期场景键 | grep 上期 key 全换 |
| 字显示空白/方块 | 改了文字没重跑 make_font | 重跑 make_font.py |
| 成片少几帧 | 用了 mp4 concat | 裸 h264 逐字节拼接 |
| 只改一句却整片配音变了 | tighten 清空了 voice/zh，备份放错目录 | 备份到 voice/zh-vN/，核 md5 |
| 渲染卡在某帧 | headless Chromium 偶发卡死 | render.mjs 退出码 2 → 续跑；反复卡先查原因 |
| 沙盒 heavy + heredoc 脚本不跑 | heavy 把命令放后台，stdin 进不去 | 写成文件再跑（本机无此问题，但同样建议） |
| prep_assets 太慢 | 一次处理太多段 | 拆成多步（app/icon 拷贝单独一步） |
| A 全景切 B 近景跳一下 | A 自己在循环播，相位不对 | A 停起始静止帧 + B 从同一帧开始 |
| 近景中间出现硬边 | 主体被画框截断 | edgeFaded 约 20% 渐隐 |
| 开哥嫌「太静」 | 全景静止 > 2 s | 缩到约 1.7 s，B 切入即动 |
| 开哥嫌「手绘/low」 | 用了示意图或静图切换 | 全部 3D 渲染动画，按口播驱动 |
| 错对对比看不出差别 | 差异太小、机位不同 | 同机位逐帧对齐，只差一处，夸张 |
| 子任务在需求变更时已开跑 | 机器人收不到中途消息 | 派单前定稿；变更立刻通知停在出片前 |
| 英文提示压到头/出框 | 英文比中文长 | 短写 + 宽度 clamp + contact sheet 查 |
