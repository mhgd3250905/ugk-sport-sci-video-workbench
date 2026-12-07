# Breaking 科普短视频工作台 · 文档审读报告

- **审读对象**：`workbench/` 手册与模板（本地 main `619cc11`，另见本地多出的 `e3e7247 docs: 实施计划 PLAN v1`，不在本次范围）。
- **必读范围（全读）**：`HANDBOOK.md`（487 行）、`PROMPTS.md`（241 行）、`README.md`（10 行）、`TEMPLATE/README.md`（111 行）、`TEMPLATE/src/storyboard.md`（33 行）、`TEMPLATE/src/episode.json`（82 行）。
- **旁证（为核对契约/本机可行性而读，未作为必读要求）**：`UI-SPEC.md`、`docs/PLAN.md`、`TEMPLATE/src` 下 12 个脚本、`TEMPLATE/tools` 3 个脚本、`TEMPLATE/tools-en` 6 个文件。
- **方法**：只读。未修改、未 checkout、未 commit `workbench/` 任何文件；本报告写在仓库外的 `docs/_research/`。行号均按 UTF-8 文本行（已用 `Select-String` 交叉核对）。
- **总判断**：手册把「一期片子怎么做」写得相当细（尤其阶段 2/4/8/11），但把「产品怎么交付」留白了。以下四类缺口足以让「照着手册抄命令 → 出片」在本机失败：**阶段间契约未闭合、参数无来源、人工门禁无标准、环境前提（沙盒/Unix/外部机器人）与本机不符**。

---

## A. 硬事实摘要

### A.1 14 个阶段（手册原文口径）

| # | 阶段名（HANDBOOK 总览） | 一句话目标 | 产出物（手册给的路径/文件名） | 门禁 | 出处 |
|---|---|---|---|---|---|
| 1 | 选题三件套 | 问清受众/核心论点/钩子/片尾 App，并把资料出处记下来 | `breaking-sci/epNN-<slug>/brief.md` | 开哥确认三件套 | HANDBOOK:83-109 |
| 2 | 文案 | 写/改口播到可拍：≤410 字、check_copy PASS、禁词清零 | `script-v1-lines.md`、`script-v2-lines.md`…（`script-vN-lines.md`） | **开哥定稿** | HANDBOOK:115-172 |
| 3 | 分镜素材表 | 每句口播落到画面/素材/状态，查复用、列「需新做」 | `src/storyboard.md`（工程建好前可 `epNN/storyboard-v1.md`） | 无（有新动作才进 4） | HANDBOOK:176-197 |
| 4 | 3D 动作素材单 | 把需新做写成机器人一次就能执行的派单，先样帧后整段 | `epNN/asset-spec-v1.md` → 到货 `epNN/media/`（`index.json`、`*.keypoints.json`） | **样帧开哥确认** | HANDBOOK:201-242 |
| 5 | 工程搭建 | 从 TEMPLATE 复制 `src/`，换期号/标题/场景键/lines/字体 | `breaking-sci/epNN-<slug>/src/` | 无 | HANDBOOK:246-254 |
| 6 | 配音 | 逐句 edge-tts，压句内停顿到 0.26 s | `voice/zh/NN-key.wav + .words.json`（原始在 `voice/zh-raw/`） | 无 | HANDBOOK:258-274 |
| 7 | 时间线 | 量音频、排场景/字幕/节拍，回填分镜 | `src/assets/tl-zh.json` | 无 | HANDBOOK:278-291 |
| 8 | 画面合成 | 在 `index.html` 写本期 canvas 场景，按 `t` 确定性出帧 | `index.html`、`episode.json`、`assets/`（字体子集/抽帧/App 素材） | 无 | HANDBOOK:295-317 |
| 9 | contact sheet 自查 | 抽 20–50 关键帧拼图，逐帧查布局/字/方向/占位 | `out/check/contact-sheet-*.jpg`、`out/check/keyframes-epNN-v1.txt` | 大改动给开哥看一眼 | HANDBOOK:321-336 |
| 10 | 分段渲染 | 每 300 帧一段渲帧→裸 h264，串行、可续跑 | `out/frames/zh/partNN.h264`（帧目录 `out/frames/zh/`） | 四条前提（文案/素材/自查/占位） | HANDBOOK:340-362 |
| 11 | 编码 mux | 逐字节拼段 + 混音 → 成片 | `out/<name>.mp4`（中间：`out/music-zh.wav`、`out/mix-zh.wav`） | 无 | HANDBOOK:366-373 |
| 12 | 成片质检 | 自动 QC + 6 帧人眼验收 | `out/check/<name>-qc.md`、`out/check/<name>-6frames.jpg` | **成片交开哥；发布只有开哥能决定** | HANDBOOK:377-394 |
| 13 | 英文版 | 中→英重配、画面字替换、重渲、QC | `src-en/`、`audio/en.m4a`、英文成片 | 英文稿自审（开哥 2026-12-03 授权） | HANDBOOK:398-410 |
| 14 | 交付归档 | 把工程/素材/音频推到 3D-Pose-Hub `video/breaking-sci` 分支供渲染机出片 | 该分支 + 其 `README.md` 渲染表（含 `epNN/src`、`src-en`、`media`、`audio/*.m4a`） | 不合 main、不发布 | HANDBOOK:414-443 |

### A.2 整条链路由哪个脚本产出成片、入口命令

- **最终成片由 `workbench/TEMPLATE/tools/render_full.py` 产出**（阶段 10–11 一条命令：分段渲帧 → 编码裸 `partNN.h264` → 核对帧数 → 删帧 → 逐字节拼接 → mux）。这是手册标为「推荐（跨平台，一条命令串行跑完 10–11）」的入口（HANDBOOK:344-348）。
- 入口命令（在一期 `src/` 下，HANDBOOK:346）：
  ```
  python ../../workbench/TEMPLATE/tools/render_full.py --lang zh --name breaking-sci-epNN-slug-zh-1080x1920-v1 --title "BREAKING 科普 EP.NN · 标题" [--audio ../audio/zh.m4a] [--enc x264|nvenc] [--gpu]
  ```
- 等价手动入口（bash）：`./make.sh zh audio` → 逐段 `./make.sh zh frames 0 300` + `./make.sh zh video 0 0 300` → `NAME=… TITLE=… ./make.sh zh mux`（HANDBOOK:350-355；`make.sh:12-33`）。`render_full.py` 只是把这条手工序列脚本化；两套入口的命名/拼接规则并不完全一致（见 B1/B2），**手册没有声明谁是唯一权威**。
- 不产成片的脚本：`sheet.py`（拼图）、`qc.py`（质检）、`prep_assets.py`（素材预处理）、`make_font.py`（字体子集）、`voice/tighten/timeline/music/mix`（前置产物）。

### A.3 手册给出的输入/输出契约（汇总表）

| 类别 | 路径 / 文件 | 字段 / 规则 | 出处 |
|---|---|---|---|
| 全局固定规格 | — | 1080×1920、30 fps；H.264 libx264 medium crf18、yuv420p、bt709 tv、profile high level 4.1、`-bf 0`；AAC 192 kb/s 48 kHz；−14 LUFS±1；真峰 ≤−1.0 dBTP；总长 ≤90 s；片尾 Tag ≤3 s（通常 2.6 s）；3D 素材 720×1440/30 fps/上半 RGB 下半 alpha/透明底 | HANDBOOK:12-27 |
| 成片命名 | `out/` | `breaking-sci-epNN-<slug>-<zh｜en>-1080x1920-v<版本>.mp4`，同名升版本不覆盖 | HANDBOOK:48 |
| 留档命名 | 项目各处 | `*-vN`：`script-v3-lines.md`、`index-v2.1pre.html`、`episode-v2pre.json`、`voice/zh-v10/`、`voice/zh-raw-v10/`、`lines/zh-v10.json`、`assets/tl-zh-v10.json`、`out/mix-zh-v10.wav`；被否稿 `*.rejected.md` | HANDBOOK:44-47 |
| 变更日志 | `src/README.md`（无模板文件） | 顶部每条：CST 时间、谁要求、改了什么、只重配哪几句、新时长/帧数、留档文件名、检查图路径 | HANDBOOK:49；附录 A:468 |
| 选题 brief | `breaking-sci/epNN-<slug>/brief.md` | `# EP.NN 题目`；受众/核心论点/钩子/片尾 App/结构/资料与出处（每条带来源）/状态；slug=英文小写短横线 2–3 词 | HANDBOOK:93-106 |
| 口播稿 | `script-vN-lines.md` | 标题（EP/题目/版本/时间/依据）+ 编号行（1. 一句）+ 字数/估算/改动说明 | HANDBOOK:119-128 |
| 分镜表 | `src/storyboard.md` | 表：`# ｜ key ｜ 时间(s) ｜ 口播 ｜ 画面 ｜ 素材 id/来源 ｜ 状态`；时间列阶段 7 回填 | HANDBOOK:180-188（模板实际 6 列，见 B20） |
| 素材单 | `epNN/asset-spec-vN.md` | 分支+交付路径（`codex/vid-epNN-slug` → `deliver/epNN-slug/{clips,index.json,keypoints}`）、格式、机位 side/q34/A/B、动作状态、几何角度、主动/被动、每段秒数、循环、只动哪里、keypoints 点名、`index.json` 字段、样帧流程 | HANDBOOK:207-221；PROMPTS:105-123 |
| 到货素材 | `epNN/media/` | `<id>.rgb-alpha.mp4`；`index.json` 每条 `id,camera,file,frames,size,fps,sha256,sections[{phase,startFrame,endFrame}],keypoints,loop,seconds,sourceCommit`；keypoints 改名 `<id>.keypoints.json`，原件另存 `index-delivered.json` | HANDBOOK:205,218-219,240；附录 A:457 |
| 定稿口播 | `src/lines/zh.json` | `[{key,text,rate?,silent?}]`；`｜`=字幕切点兼画面节拍，`^`=只画面节拍；定稿一字不改；片尾 `{"key":"tag","text":"","silent":2.6}` | HANDBOOK:251-252；TEMPLATE README:15；`TEMPLATE/src/lines/zh.json` |
| 工程配置 | `src/episode.json` | `series, ep, title, section, app{name,sub,icon,badges[{file,ratio}]}, credit, clips{场景角色→素材 id, exN.name 标准名}, exPlace{A:{x,y,s},B:{…}}, anchors{}, sections, exercises, _note` | `TEMPLATE/src/episode.json:2-81`；TEMPLATE README:14；HANDBOOK:309,317 |
| 配音 | `src/voice/<lang>/` | `NN-key.wav`（tighten 后）+ `NN-key.words.json`；原始 mp3 在 `voice/<lang>-raw/`；zh `zh-CN-YunjianNeural +6% −2Hz`，en `en-US-AndrewNeural +4% +0Hz` | HANDBOOK:21,262-274；`voice.py:11,37-40`；`tighten.py:4,12` |
| 时间线 | `src/assets/tl-<lang>.json` | `duration`（秒，取整到帧）、`scenes{key:[起,止]}`、`voice[{key,file,start,dur,speech}]`、`subs[[字幕,起,止,key]]`、`beats{key:[每拍时间]}`；`LEAD/TAIL/MINAFTER` 在 `timeline.py` 顶部每期调 | HANDBOOK:282-287；`timeline.py:104` |
| 画面页 | `src/index.html` | 1080×1920 canvas；`renderAt(t)` 只依赖 t；全局 `S[key]`/`B[key]`；`drive(t, [[时间,源帧]…])`；`J(pl,id,f,joint)` 坐标=px/720；字体 `assets/font.woff2`、`assets/anton.woff2` | HANDBOOK:297-317；`index.html:16,40-51,742-744` |
| 渲染入口 | `src/` 下执行 | `render_full.py --lang/--name/--title/--audio/--enc/--gpu`；分段 `node render.mjs <lang> <dir> range:a:b`；关键帧 `node render.mjs zh ../out/kf <秒列表> 1` | HANDBOOK:325,346；`render_full.py:30-35`；`render.mjs:7` |
| 编码/mux | 成片 | x264：`-preset medium -crf 18 -bf 0 -pix_fmt yuv420p -profile:v high -level 4.1 -vf scale=in_range=pc:out_range=tv -color_range tv -colorspace bt709 … -f h264`；裸 Annex-B 逐字节拼；mux `-map 0:v -map 1:a -c:v copy -movflags +faststart -metadata title=…`；remux 仅换音轨 | HANDBOOK:368-373；`make.sh:17-33`；`render_full.py:56-75` |
| 音频产物 | `out/`、`audio/` | `music-zh.wav`（music.py，原创合成）、`mix-zh.wav`（mix.py，−14 LUFS）；`audio/zh.m4a`、`audio/en.m4a`（AAC 192k 48k） | HANDBOOK:371,410,426 |
| 质检产物 | `out/check/` | `<name>-qc.md`、`<name>-6frames.jpg`；8 项检查表 | HANDBOOK:379-390；`qc.py:8,22-53` |
| 英文契约 | `src-en/` | `lines/en.json` key 顺序同 zh、每句 `｜+^` 拍数相同、每句 `"rate":"+8%"`、tag 保持 silent 2.6；`check_lines.py`（拍数/禁词/2.7 词/秒预算）；`en_template.py`（字体+逐条替换，匹配数不对即停）；`make_font_en.py`；`gen_md.py` 生成中英审稿表 | HANDBOOK:402-409；`check_lines.py:9-22`；`en_template.py:10-26` |
| 归档 | 3D-Pose-Hub `video/breaking-sci` | `breaking-sci/README.md`（渲染表：期/语言/工程/帧数/时长/音频/输出名）+ `epNN-<slug>/{src,src-en,media,audio}`；只追加、不合 main；push 步骤 5 步、作者 `uuugk2`、回报 40 位 SHA | HANDBOOK:419-443 |
| 状态机 | 各阶段 | `待定 → 进行中 → 待开哥确认 → 已定`；上游改动使下游退回待定；版本号 +1 | HANDBOOK:38-42 |
| 一期文件清单 | 附录 A | brief/script/storyboard/asset-spec/media/lines/episode/voice/tl/index/assets/out/check/src README | HANDBOOK:449-468 |

### A.4 依赖清单（手册提到的所有工具/库/服务）

| 类别 | 依赖 | 用途 / 出处 | 手册是否给安装或版本 |
|---|---|---|---|
| Python | Python 3.10+；`numpy`、`pillow`、`fonttools`、`brotli`、`edge-tts` | 全部 .py；TEMPLATE README:61 给 `pip install`；`music.py`/`mix.py`/`tighten.py` 用 numpy，`qc.py`/`sheet.py`/`prep_assets.py` 用 PIL，`make_font.py` 用 fontTools+brotli，`voice.py` 用 edge_tts | 有安装命令，**无版本 pin** |
| Node | Node 18+；`playwright`；Chromium | `render.mjs` 逐帧截图；TEMPLATE README:62 | 只写 `npm i playwright && npx playwright install chromium`，无版本/browser build |
| 音视频 | `ffmpeg`、`ffprobe`（libx264、h264_nvenc、loudnorm、ebur128、silencedetect、alimiter） | 配音处理、编码、质检、抽帧；TEMPLATE README:63 | 建议 gyan.dev full build，无版本 |
| 字体 | Noto Sans SC（可变字重 ttf）、Anton-Regular.ttf、Montserrat Bold/Regular | `make_font.py`、`make_font_en.py`；TEMPLATE README:64；`make_font_en.py:7` | 只说放 `workbench/fonts/`；**仓库无该目录**；Montserrat 路径仍写死 `/opt/deckbuild/fonts` |
| Shell | Git Bash（可选）、`certutil` 或 `md5sum`、`seq/sort -V/cat/ls/rm` | `make.sh`、md5 核对；HANDBOOK:272,352-354；`make.sh:22-28` | 未给 Windows 无 bash 时的替代 |
| 版本管理 | git、GitHub 远端与权限、`git worktree` | 阶段 14 推送；HANDBOOK:438-443 | 未写远端 URL（PLAN.md:6 才有）/凭据/无权限时怎么办 |
| 外部系统 | 3D-Pose-Hub（`main` 的 `deliver/rN`、`deliver/epNN-slug`、`video/breaking-sci` 分支）、Codex-3D-PoseHub / 渲染机 1、2 号（飞书机器人）、Anti-Win-PoseHub（Gemini 知识顾问） | 阶段 3/4/14；HANDBOOK:35,192,210,414-443 | 未写仓库地址、访问方式、失败兜底；本地是否具备见 C11/C12 |
| 硬件 | RTX 4080（NVENC、Chromium GPU 可选） | HANDBOOK:27,369 | 写明可用，但默认 x264，未写无 N 卡兜底 |
| 网络 | edge-tts 微软服务、npm/字体/Playwright/GitHub 访问 | HANDBOOK:21,274；TEMPLATE README:61-64 | 只写「检查网络/代理」 |
| 3D 模型 | 人体模型版本（素材单 `{{版本}}`）、Pose-Hub keypoints | HANDBOOK:211；PROMPTS:101 | 未给具体模型/版本来源 |
| 外部模型 | DeepSeek（工作台）、Anti（Gemini）、Codex 机器人 | 全流程 | 未给接入/替换规则 |

> 结论：**手册正文没有依赖章节**；依赖散在 `TEMPLATE/README.md`（面向骨架）和各脚本 docstring（面向沙盒），且没有版本号、校验和、安装自检。这是 A 摘要本身就能看出的结构性缺口（进 B/C）。

---

## B. 「看不懂 / 有歧义 / 自相矛盾」清单（共 36 条）

按六类分组；每条给位置、原文、问题、建议。行号为当前文件行。

### B-1 阶段间接口没定义清

**B1｜帧产物的两套命名/两套消费方**
- 位置：HANDBOOK:325-326、348；`render.mjs:41`；`sheet.py:9`；`render_full.py:56`
- 原文：「node render.mjs zh ../out/kf 5.6,11,… 1」「每 300 帧一段 → node render.mjs zh <帧目录> range:a:b」
- 问题：`render.mjs` 在「时间点」模式写 `t<秒两位>.jpg`，在 `range` 模式写 `f%04d.jpg`（`render.mjs:41`）；`sheet.py` 只认 `t%.2f.jpg`（`sheet.py:9`），ffmpeg 只认 `f%04d.jpg`（`render_full.py:56`）。手册没有「两种模式产物不同、不要混用」的契约；`render.mjs` 还会写 `meta.json`（`render.mjs:49`），`render_full` 最后 `rmtree` 整个帧目录（`render_full.py:79`）。
- 建议：阶段 9/10 各写一张「产物目录 + 文件模式 + 消费脚本」表；`render.mjs` 用法注释也标明两种命名不可互换。

**B2｜分段编号/拼接顺序/缺段行为未定义**
- 位置：HANDBOOK:348、370；`render_full.py:46,67-68`；`make.sh:28`
- 原文：「全部完成后逐字节拼接 + mux」「不要用 mp4 concat demuxer（每段边界丢一帧）」「`cat $(ls "$FR"/part*.h264 | sort -V)`」
- 问题：part 编号格式（`part0` 还是 `part00`）、是否必须从 0 连续、缺一段时是报错还是照拼，都没写。`render_full` 按内存数组顺序拼、缺文件会 `open` 失败；`make.sh` 按 `sort -V` 拼、缺段会静默少拼一段。手册也没规定「拼完用 `nb_read_packets == round(duration×30)` 复核」。
- 建议：统一 `part%03d.h264`；拼接后强制 ffprobe 总帧数校验；两条入口共用同一个拼接/校验函数。

**B3｜音频来源分叉，`audio/zh.m4a` 无生成步骤**
- 位置：HANDBOOK:346、371、410、426；`render_full.py:70-74`
- 原文：「[--audio ../audio/zh.m4a]」「audio/zh.m4a, en.m4a 定稿混音（渲染机直接用，不重做音频）」
- 问题：中文链路只定义 `./make.sh zh audio` → `out/music-zh.wav` + `out/mix-zh.wav`（HANDBOOK:371），**没有「生成 audio/zh.m4a」这一步**；阶段 13 只写「混音成 audio/en.m4a」（410），阶段 14 却要求 zh/en 两个 m4a 都进分支（426）。`render_full` 的 `--audio` 是可选项，默认用 `out/mix-zh.wav`（`render_full.py:70-74`）——同一片可能用两个不同音频源，谁为准未定义。
- 建议：补「音频定稿」步骤（mix-zh.wav → audio/zh.m4a，AAC 192k 48k，记 hash），并把 `--audio` 设为必填。

**B4｜素材包/`index.json`/`keypoints.json` 的真实 schema 缺失**
- 位置：HANDBOOK:210-219、240；`prep_assets.py:30-33,78-82`
- 原文：「交付 deliver/epNN-<slug>/{clips, index.json, keypoints}」「index.json 每条：id, camera, file, frames, size, fps, sha256, …」
- 问题：手册只列「每条字段」，没写外层容器（数组？`{clips:[…]}`？`{files:[…]}`？）；`prep_assets` 三种都试（`prep_assets.py:32`）。keypoints 的真实结构是 `{joints:[…], frames:[{kp:{joint:[x,y]}}]}`（`prep_assets.py:80-82`），手册只写「每帧一组、像素坐标 720 半幅」（218）——换机器人/换模型无法保证格式。
- 建议：给 `index.json` 与 `<id>.keypoints.json` 各写 JSON Schema + 最小样例；阶段 4 验收加 schema 校验。

**B5｜`index.html` 的运行时接口没写进手册**
- 位置：HANDBOOK:297-300；`index.html:16,40-51,742-744`；`render.mjs:24-25,42-43`
- 原文：「renderAt(t) 按时间 t 画一帧，只依赖 t」
- 问题：渲染器实际依赖 `window.READY / window.FPS / window.DURATION / window.renderAt / window.frameJPEG / window.process_png`（`render.mjs:24,25,43`；`index.html:742-744`）；页面固定 fetch `assets/tl-zh.json`、`episode.json`、`assets/pose.json`、`assets/kp-*.json`、`assets/slots.json`（可选）、`assets/app.json`（`index.html:40-51`）。这些都不在手册，重写画面页只能读源码猜。
- 建议：阶段 8 增加「页面契约」小节（window 接口、必需资源、缺资源时行为、`?guides=1`/`?t=` 参数），并给最小可渲染检查清单。

**B6｜scene key 的「唯一来源」不存在**
- 位置：HANDBOOK:250、284-287；TEMPLATE README:20-21,89；`timeline.py:18-21`；`music.py:111-121`
- 原文：「全局搜上一期的场景键…全部换成本期 key。漏掉的话 audio 步骤会 KeyError」「music.py ⚠ 里面写死了场景键（EP.05 是 ex1）」
- 问题：key 集合在 4 处独立维护——`lines/<lang>.json`、`timeline.py` 的 `LEAD/TAIL/MINAFTER`、`music.py` 的 `B['hook']/S['ex1']/S['tag']`、`index.html` 的 EPISODE 段；手册只说「grep 全局替换」，没有「key 清单唯一来源」。PROMPTS D 只要求「英文小写场景名」（`PROMPTS:133`），没约束 `hook`/`tag` 等保留名。
- 建议：以 `lines/<lang>.json` 的 key 顺序为唯一来源；`timeline`/`music` 从 lines 推导默认值；保留名写进规范。

**B7｜「lines 与定稿逐字一致」的验收没有工具**
- 位置：HANDBOOK:251、254
- 原文：「lines/zh.json = 定稿口播一字不改，只加 `｜`」「☐ lines 与定稿逐字一致（去掉 `｜^` 后 diff 为空）」
- 问题：验收项存在，但没有任何命令/脚本：`check_copy` 只数数/查禁词，`check_lines` 只比对 en↔zh；谁跑 diff、允许哪些差异（`｜`/`^`/空格/标点/英文大小写）都没写。
- 建议：加一个 `tools/check_lines_src.py`（去 `｜^` 后与 `script-vN-lines.md` 去编号行 diff），写进阶段 5 验收。

**B8｜固定规格与 QC 检查项不闭合**
- 位置：HANDBOOK:16-18 与 381-390；`qc.py:27-37`
- 原文：固定规格「H.264 libx264 preset medium crf 18，yuv420p，bt709 tv range，profile high level 4.1，无 B 帧」「AAC 192 kb/s 48 kHz」；QC 表只列分辨率/帧率、帧数、时长、响度、片尾、总长、禁词、6 帧
- 问题：codec name、profile/level、`bf=0`、pix_fmt、color_space/color_range、AAC bit_rate/sample_rate、faststart 全都没有自动检查；「母版规格一致」这条铁律没有机器门禁，只能靠人看。
- 建议：`qc.py` 增加 ffprobe 字段检查（profile/level/pix_fmt/color/has_b_frames/audio bit_rate/sample_rate）并计入 PASS。

### B-2 变量/参数没有来源

**B9｜分辨率/帧率/时长/采样率没有单一配置源**
- 位置：HANDBOOK:16；`index.html:16`；`render.mjs:21`；`timeline.py:17`；`qc.py:27`；`make.sh:17`；`music.py:10`
- 原文：「1080×1920 竖屏，30 fps」「不再讨论，不要改」
- 问题：同一组常量硬编码在 6 个文件；改规格要改代码，手册没有 JSON/env/设置页等配置源。另一面，商用产品换平台时规格未必永远不变，「不要改」与可配置需求冲突。
- 建议：建 `series.json`（分辨率/fps/LUFS/编码）作唯一源，脚本读取；或明确「只允许 series 配置决定，禁止散落硬编码」。

**B10｜BPM/配乐参数无来源**
- 位置：HANDBOOK:12-27（固定规格表无 BPM）；`music.py:15,116-121`
- 原文：`BPM = 98`；`E1 = 41.2`；`S['ex1']` 写死
- 问题：手册只说阶段 11 跑 `music.py`（HANDBOOK:371），没有配乐风格/BPM/是否每期可换/谁拍板；音乐是原创合成（无版权风险，是优点），但「每期节奏跟口播」的规则没写。
- 建议：阶段 7/11 增加「配乐参数」（BPM、drop 点、riser 位置）与默认值来源。

**B11｜字体文件/路径无来源**
- 位置：HANDBOOK:313；TEMPLATE README:64,79,104；`make_font.py:1-2,7-14`；`make_font_en.py:7`
- 原文：「字体：改了任何文字…都要重跑 make_font.py，否则缺字显示空白」「Noto Sans SC（可变字重 ttf）、Anton-Regular.ttf、Montserrat Bold/Regular（Google Fonts，OFL）放 workbench/fonts/」
- 问题：HANDBOOK 只写「重跑」，没写命令/路径/字体来源；仓库内没有 `workbench/fonts/`（本次核实）；`make_font_en.py` 仍写死 `/opt/deckbuild/fonts`（TEMPLATE README:39 标「⚠ 未改」）。字体缺失时表现是「空白/方块」（阶段 9 检查项），不是报错，易被当成排版 bug。
- 建议：阶段 5 加「字体自检」（文件存在性 + 字符覆盖 + 字形数），依赖章节写 OFL 来源/许可。

**B12｜TTS rate/pitch 的「再 +8%」语义与 `+22%` 来源**
- 位置：HANDBOOK:21、266、403；`PROMPTS:181`；`voice.py:11,38`
- 原文：「英文 en-US-AndrewNeural +4% / +0Hz（每句再 rate:+8%）」「只有片尾有口播时才单句提速（"rate": "+22%"）」
- 问题：`voice.py` 的每句 rate 是**覆盖**默认（`ln.get('rate', rate)`，`voice.py:38`），不是叠加；「再 +8%」会被读成叠加。tag 的 `+22%` 在任何文件里没有默认值/规则（`lines/zh.json` 的 tag 是 silent，`voice.py:34` 直接跳过）。英文版又要求每句 `+8%`（PROMPTS:181），与默认 `+4%` 关系不明。
- 建议：明确写「每句 rate 覆盖整条参数，不叠加」；tag 有口播时把 `+22%` 写成 lines 里的显式字段示例。

**B13｜响度/真峰目标三处不一致**
- 位置：HANDBOOK:18、386；`mix.py:53-58`；`qc.py:35`
- 原文：HANDBOOK「真峰 ≤ −1.0 dBTP（mix.py 目标 −1.5）」；`mix.py`「-14 LUFS / -2.2 dBTP（headroom so the AAC encode stays under -1.5）」「TP=-2.2」
- 问题：三处目标值：手册说 mix 目标 −1.5，代码实际 −2.2，QC 允许 ≤−1.0。母版目标到底是哪个、AAC 后允许漂移多少，没写。
- 建议：统一为「mix 目标 TP=-2.2，QC 门限 ≤−1.0（AAC 后）」，0.1/阶段 12 引用同一句话。

**B14｜字数预算公式与实测/脚本对不上**
- 位置：HANDBOOK:132-136；`check_copy.py:56-57,70`；`PROMPTS:33`
- 原文：「口播约 5 字/秒…全稿 ≤ 约 410 字」「EP.05 309 字 → 78.6 s」
- 问题：309 字/78.6 s ≈ 3.9 字/秒（含演示动作等待与片尾），与 5 字/秒不一致；`check_copy` 估算=字数/5 + 每句 0.35 s + tag 3.0（`check_copy.py:70`），**不含**「每个演示动作 2–3 s」（HANDBOOK:134），所以脚本 PASS 仍可能超 90 s；tag 默认 3.0 与 0.1/阶段 5 的 2.6 不一致（HANDBOOK:20,252）。
- 建议：`check_copy` 加 `--demo-actions N`（每动作 +2.5 s）与 tag 2.6；预算公式只写一处，HANDBOOK/UI-SPEC 引用。

**B15｜`LEAD/TAIL/MINAFTER` 的索引基/单位未定义**
- 位置：HANDBOOK:284-287；`timeline.py:18-21,91`
- 原文：「MINAFTER{key: (第几拍, 秒)}」「第几拍」未说 0/1 起
- 问题：索引基（0/1）、单位（秒）、「第几拍」对应 `bk` 的哪个元素都没写；代码用 `bk[MINAFTER[k][0]]`（0 基，`timeline.py:91`），示例 `'ex1': (3, 2.25)` 实际是第 4 个 `｜`/`^`。换期只能改代码，无法从文档推导。
- 建议：改成 1 基并写明「第 N 个 `｜/^`（从 1 数）后至少留 S 秒」，或提供 JSON 配置。

**B16｜`exPlace`/`anchors` 的 schema 没有正文定义**
- 位置：HANDBOOK:309、317；`episode.json:65-78`；TEMPLATE README:14
- 原文：「新素材外框和旧占位不同 → 重调缩放/位置（episode.json exPlace）」「手量只作 anchors 覆盖」
- 问题：`exPlace` 的 `{x,y,s}` 语义（x/y 是画布中心？s 是缩放 px？）与 `anchors` 的键/坐标空间，只在 `_anchorsHelp` 里一句带过（`episode.json:78`）；阶段 8 验收要求「叠加点读 keypoints 不靠手量」，但没告诉人 anchors 何时/怎么写。
- 建议：给 `episode.json` 写字段表（类型/单位/示例/何时用），把 `_anchorsHelp` 提升为文档。

### B-3 同一概念多种叫法 / 同一文件多处不同定义

**B17｜阶段数量与名称三套**
- 位置：`README.md:5`；HANDBOOK:64-79；`PLAN.md:46`
- 原文：README「选题 → 文案 → 分镜 → 素材单 → 配音 → 时间线 → 合成 → 自查 → 渲染 → 质检 → 英文版 → 归档」（12 项）；HANDBOOK 14 阶段；PLAN「可合并展示为 9 组」
- 问题：同一流程三种粒度；UI-SPEC 看板是 14 张卡（`UI-SPEC:38,95`），PLAN 又说 9 组。看板/状态/验收按哪套？
- 建议：以 HANDBOOK 14 为唯一规范；README 改「14 阶段」摘要；PLAN 注明「9 组仅 UI 合并展示，不改变状态粒度」。

**B18｜阶段状态机四态/五态/五值三套**
- 位置：HANDBOOK:40；`UI-SPEC:25`；`PLAN.md:33`；`UI-SPEC:223`
- 原文：「每个阶段只有四种状态」；UI-SPEC 加「出错 红 #E8462A」第五种；PLAN `todo/running/needs_review/done/failed`
- 问题：「出错」是叠加态还是阶段状态？`workbench.json` 里用中文还是英文枚举？三处文档没有一份可执行的值域定义。
- 建议：定义 `stage-status.schema.json`（值域+叠加规则），三处文档引用。

**B19｜分镜「状态」枚举模板自己违反提示词**
- 位置：`PROMPTS:142`；`storyboard.md:14-24`
- 原文：PROMPTS「「状态」只能是：现成 / 复用库 / 需新做 / 待定」；模板实际用「槽位待渲染」「已接入」「现成」
- 问题：模板示例本身给出的是另一套枚举；UI（`UI-SPEC:133`）按哪个枚举上色/过滤？
- 建议：统一枚举（建议 现成/复用库/需新做/待渲染/已接入/待定 六值）并同步三处。

**B20｜分镜表列定义不一致**
- 位置：HANDBOOK:183-187；`storyboard.md:10`；`PROMPTS:140`
- 原文：HANDBOOK 七列（含 key）；模板六列（# 与 key 合并，素材列叫「槽位 / 素材」）
- 问题：列数/列名/是否保留 key 列不一致；时间列「阶段 7 回填」（HANDBOOK:188）在模板里已是填好的值，读者不知道该不该手填。
- 建议：以 HANDBOOK 七列为准修模板，或反向统一；给表格 schema/CSV 导出。

**B21｜禁词表四套**
- 位置：HANDBOOK:160；`PROMPTS:27`；`check_copy.py:15-18`；`qc.py:13`；`check_lines.py:7`
- 原文：中文列表约 21 个；`check_copy` 多「预防损伤/修复损伤/包治」；`qc` 少这 3 个；英文 4 套正则（`qc` 有 `treat(?:ment|s|ing)?`、`check_lines` 有 `doctor`）
- 问题：同一「禁词」四处定义；`check_copy` FAIL 的稿 `qc` 可能 PASS，反之亦然。UI-SPEC 说「共用同一份 JSON」（`UI-SPEC:188`），仓库里没有这份 JSON。
- 建议：建 `series/banned.json`（zh/en），三脚本读取，文档只引用。

**B22｜留档命名没有语法**
- 位置：HANDBOOK:46-47、248、402；`storyboard.md:3`；TEMPLATE README:5
- 原文：`*-vN`；阶段 5 排除 `*-v*`；阶段 13 排除 `*-v1ph*`、`*-v2pre*`；实际 `index-v2pre11.html`、`*-v2.1pre`
- 问题：版本后缀没有语法（v1/v2.1pre/v1ph/v10 并存），"排除留档"的 glob 互相矛盾；谁保证留档不被复制进新期？
- 建议：规定后缀正则 `-(v\d+(\.\d+)?)(pre|ph)?` 并给 exclude 列表；或固定 `archive/` 子目录。

**B23｜「contact sheet / 关键帧拼图 / 6 帧拼图」名字与帧数混用**
- 位置：HANDBOOK:74、325、379、436；`UI-SPEC:173`
- 原文：阶段 9「contact sheet」（20–50 帧）；阶段 12「6 帧拼图」；阶段 14「4 帧 contact sheet」
- 问题：同一交付物三种帧数、两种名字；交付给开哥/渲染机时到底给 4 帧还是 6 帧？
- 建议：统一「contact sheet（自查 20–50 帧；交付 6 帧）」，并写明各阶段用途。

### B-4 步骤顺序/依赖矛盾

**B24｜0.5「不上传」与阶段 14 `git push` 冲突**
- 位置：HANDBOOK:57、441
- 原文：「不对外发布、不上传云盘、不发群公告、不花钱——除非开哥明确说」「git push origin HEAD:video/breaking-sci」
- 问题：push 到 GitHub 分支算不算「对外上传」？阶段 14 没有 🛑；若「不对外」包含工程，则阶段 14 违规；若不含，条文要写边界。
- 建议：改为「不上传成片/素材到公开平台；推内部交付分支属流程内动作，首次执行前需授权」。

**B25｜阶段 14「mp4 不进分支/渲染不需要」与「渲染机拉取出片」的链路断了**
- 位置：HANDBOOK:416、423、425
- 原文：「Hark/工作台推工程，本机渲染机拉取出片」「src/ 中文工程（含 assets/pose 已抽帧素材…）」「media/ …（mp4 不进分支，渲染不需要）」
- 问题：渲染机拉分支后靠什么渲染？手册没写「渲染机不跑 prep_assets」这一前提；若它需要换素材/重跑 prep，mp4 不在分支就断链。「本机渲染机」与本机是同一台还是另一台，前后也不清（416 vs 360「本机 2540 帧约 13 分钟」）。
- 建议：明确渲染机职责（只 render，不 prep），并声明 `src/` 自包含；或写清 media mp4 的传输方式。

**B26｜「TEMPLATE 段每期不动」与 `en_template.py` 实际改它矛盾**
- 位置：HANDBOOK:300；TEMPLATE README:13；`en_template.py:14-26,27-57,61`
- 原文：「TEMPLATE 段（每期不动）」；`en_template.py` 改 `@font-face`、`chip()`、`captions()`、`EP.credit` 的 y
- 问题：英文脚本直接改 TEMPLATE 段；「不动」应改为「中文版不动，英文版由 en_template 程序化修改」，否则新实现会拒绝这些行。
- 建议：改成「不可变」=「只允许 en_template 在标记区内变换」，并在 `index.html` 加显式标记（如 `// ===== EN-PATCH =====`）。

**B27｜storyboard 两个位置，迁移责任未写**
- 位置：HANDBOOK:180、248；TEMPLATE README:15,44-55
- 原文：「工程建好前可先放 epNN/storyboard-v1.md」「输出：src/storyboard.md」
- 问题：同一文件两个位置，迁移动作/时机/是否保留旧文件没写；阶段 3 的「输出」和阶段 5 的「复制」谁负责搬。
- 建议：规定阶段 5 复制时把 `storyboard-vN.md` 迁入 `src/` 并留档，或直接统一放 `src/`。

**B28｜「派单一次写全、不改单」与「样帧过了再出整段」的二段式冲突**
- 位置：HANDBOOK:35、210、223-227
- 原文：「它们干活时收不到新消息，派单要一次写全，派出后不改单」「先发 N 张样帧…过了再出整段」
- 问题：样帧审核结论如何回到机器人？「不改单」是否包括追加「样帧通过，请出整段」？派单里要不要预置样帧门？未定义。
- 建议：派单模板加「两阶段交付协议」（样帧→外部指令→整段）并定义通过回执格式/渠道。

**B29｜QC FAIL 没有回流路径**
- 位置：HANDBOOK:381-394
- 原文：QC 表 8 项 + 🛑「交开哥」
- 问题：任何一项 FAIL 应回阶段几、谁修、修完重跑什么（LUFS FAIL 只需 audio+remux；帧数 FAIL 要重渲），手册没写；附录 B 只覆盖「坑」，不覆盖「QC 失败处置」。
- 建议：加「QC FAIL 处置矩阵」（失败项→回退阶段→重跑命令→是否重交开哥）。

**B30｜删研究段与「数字必须有出处」冲突**
- 位置：HANDBOOK:135、147；`PROMPTS:53`
- 原文：「研究/引用段最先删」「每个数字都要有出处并核实」「可用事实与出处（只能用这些数字）」
- 问题：删研究段可能删掉唯一出处句，剩下数字无出处；删后 brief 的「资料与出处」谁更新、PROMPTS A 的「只能用这些数字」如何联动，没写。
- 建议：删句时同步更新 brief 出处表；PROMPTS A 加「若无出处则改写为不含数字的表述」。

**B31｜`src/README.md` 记录时机与建目录顺序矛盾**
- 位置：HANDBOOK:49、468；阶段 5:248
- 原文：「每次改动在 src/README.md 顶部加一段」
- 问题：阶段 1 就要产出 brief 并可能改版，但 `src` 在阶段 5 才建；`TEMPLATE/src` 里也没有 `README.md`，首次创建规则未写。
- 建议：把工程日志提到项目根 `epNN/README.md`，或阶段 1 就建占位。

**B32｜配音留档被交付排除，「换机/换会话接手」落空**
- 位置：HANDBOOK:46、269、440；`PLAN.md:3`
- 原文：留档示例 `voice/zh-v10/`；push 排除 `voice/`；阶段 14 只带 `audio/*.m4a`
- 问题：配音留档全在本地 `src/voice` 下且被交付排除；换机/换会话后无法从分支重建某句配音；`audio/zh.m4a` 与哪套 voice 版本对应也没记录。与「换模型、换会话、进程崩溃后都能接着做」（PLAN.md:3）矛盾。
- 建议：交付分支带 `voice/manifest.json`（每句文件 hash+版本），或把 `audio/zh.m4a` 的生成来源写进 README 渲染表。

### B-5 「人工审核」没有明确通过标准

**B33｜各 🛑 的通过标准/不通过路径缺失**
- 位置：HANDBOOK:109、172、225-227、335、394、400
- 原文：「等他认可」「开哥明确说可以/定稿/就这版才算」「大改动…发开哥看一眼」「英文稿自审即可」
- 问题：只有阶段 2 给了可判定词；阶段 1「认可」、阶段 4「过了」、阶段 9「大改动」、阶段 12「交开哥」、阶段 13「自审」都没有检查表或阈值；「不通过怎么办」只有阶段 4 两轮规则（0.5:58）与阶段 9「不过→改 index.html」（336）。
- 建议：每个 🛑 配 3–5 项验收清单 + 不通过回流路径 + 审核人/时间记录（UI-SPEC 的 approvals 字段已有，HANDBOOK 没有）。

**B34｜审核主体单一，事实核查无人**
- 位置：HANDBOOK:31-36、166-169；`PROMPTS:71-91`
- 原文：「工作台（你）写稿、自检…」「按模板 B 自检口播，自审一轮」
- 问题：文案/分镜/样帧的「审」都由同一模型完成，没有第二人或外部事实核查；研究数字只靠开哥终审；商用交付需要「事实核查」角色/工具（DOI/链接校验），手册未提。
- 建议：加事实核查清单（每数字一条可点来源）与独立 reviewer 角色（人或另一模型，附不同提示词）。

**B35｜没有量化阈值，验收不可审计**
- 位置：HANDBOOK:333；`PROMPTS:165`
- 原文：阶段 9 八项「人眼看」；PROMPTS E「缩小到手机屏幕大小后是否还一眼可见」
- 问题：人物 y 范围有数字（600–1270），但箭头偏差、字幕出框、缺字、Tag 时长等判定靠主观；同一张图两人可能结论不同。
- 建议：能自动化的（y 范围、x 940、Tag 时长、缺字）写进 `qc.py`；不能的给「通过/返工」二分标准并截图留档。

### B-6 环境假设

**B36｜沙盒写法混入正文**
- 位置：HANDBOOK:359、360、479；TEMPLATE README:67-82
- 原文：「沙盒 120 s 命令上限的经验值」「本机 2540 帧约 13 分钟（沙盒实测）」「沙盒 heavy + heredoc 脚本不跑」
- 问题：正文混用沙盒与本机；TEMPLATE README 有映射表，但 HANDBOOK 是主文档，照 HANDBOOK 做会遇到 `heavy`/120 s/heredoc 不存在的问题；附录 B 甚至把沙盒坑列为「现象」。
- 建议：把所有沙盒限定内容抽到「历史/迁移」附录，正文只写本机 Windows 做法。

> 另有几条与 C 清单重叠、但本质是文档歧义的前置问题：路径基准（C5）、`.sh` 平台（C4）、外部机器人链路（C11/C12）、RTX/GPU 假设（C8）。它们同时属于 B 与 C，详见 C。

---

## C. 「本机跑不通 / 需要改造」清单（文档层面预判，未实跑渲染）

**本机实测基线（2026-12-08，均为只读命令）**：Windows 11；Python 3.14.2；Node v24.15.0；pnpm 11.21.0；ffmpeg/ffprobe 2024-02 build（含 libx264、h264_nvenc、loudnorm、ebur128、silencedetect、alimiter）；Python 包 `numpy/PIL/fontTools/brotli/edge_tts` 均可 import（edge-tts 7.3.1，`Communicate(..., boundary=...)` 兼容 `voice.py`）；`python -m edge_tts` 可用；Playwright Python 1.63 的 chromium 在 `E:\DevCaches\playwright\chromium-1243`；**Node 侧 `require('playwright')` 解析失败**；PATH 无可用 bash（`C:\Windows\system32\bash.exe` 是 WSL 空壳，实测 `execvpe /bin/bash failed`），但 `D:\Git\bin\bash.exe` 存在且不在 PATH；**`workbench/fonts/` 目录不存在，系统字体目录无 Noto Sans SC/Anton/Montserrat**；`TEMPLATE/src/assets`、`brand/` 只有 `.gitkeep`；仓库无 `media/`、无 `breaking-sci/`；git remote 只有 workbench 仓库（`https://github.com/mhgd3250905/ugk-sport-sci-video-workbench`）；C 盘剩余 10.1 GB（任务给 9.7 GB），E 盘 77.9 GB。

**C1｜模板缺「出片输入包」：素材、App 品牌、promo 帧**
- 位置：HANDBOOK:205、248；`TEMPLATE/src/prep_assets.py:14-15,28,43-50,100-103`；TEMPLATE README:5,23
- 要求：`prep_assets.py` 需要 `../../media/ep05-wrist/*.rgb-alpha.mp4`、`../../media/promo-bboy/`（`pose.json`+序列帧+App 动画）、`brand/icon-1024.png`、`brand/*.svg` 徽章；`index.html` 还要 `assets/pose.json`、`assets/kp-*.json`、`assets/app.json`。
- 本机现状：仓库里这些目录/文件全部不存在（只有 `.gitkeep`）；`media/` 不在 git；3D-Pose-Hub 也未 clone。
- 结论：**跑不通**（不是脚本 bug，而是模板故意只留骨架；但作为「产品级工作台」，首批输入包与获取路径必须在文档里定义）。

**C2｜字体缺失，`make_font` 首跑即失败**
- 位置：HANDBOOK:313；TEMPLATE README:64,79,104；`make_font.py:7-14`；`make_font_en.py:7`
- 要求：`NotoSansSC.ttf`、`Anton-Regular.ttf` 放 `workbench/fonts/`；Montserrat 两个 ttf（英文）。
- 本机现状：`workbench/fonts/` 不存在；`C:\Windows\Fonts` 无这三族；仓库无字体文件。
- 结论：**跑不通**；需从 Google Fonts 下载 OFL 字体（联网），并把 `make_font_en.py` 的 `/opt/deckbuild/fonts` 改成本机路径（TEMPLATE README:39 已标「⚠ 未改」）。

**C3｜Node Playwright 未安装，渲染链路起不来**
- 位置：TEMPLATE README:62,74；`render.mjs:5-6,19`；`render_full.py:50`
- 要求：`npm i playwright`（或 `pnpm add playwright`）+ chromium；`PW_DIR` 指向含 `node_modules/playwright` 的目录，`CHROME` 可选。
- 本机现状：`node -e require.resolve('playwright')` 失败；仓库无 `node_modules`；Python 版 Playwright 不能替代（`render.mjs` 是 Node 脚本）；E 盘有 chromium-1243/1254 等浏览器包，但版本必须与 Node playwright 匹配。
- 结论：**需改造**（装 Node 包 + 设 `PW_DIR`/`CHROME`；版本要和已有 chromium build 对齐，否则会触发联网下载）。

**C4｜`.sh` 脚本在无 PATH bash 下的处境**
- 位置：HANDBOOK:350-355；TEMPLATE README:28,65,81；`make.sh:1-2`；`tools-en/verify.sh:1,5,22`
- 要求：`./make.sh zh frames …`、`NAME=… TITLE=… ./make.sh zh mux`；`verify.sh` 用 `/tmp` 和 heredoc。
- 本机现状：PATH 无 bash；`system32\bash.exe` 是 WSL 空壳（实测失败）；`D:\Git\bin\bash.exe` 存在但需绝对路径调用；PowerShell 不认 `./make.sh` 和 `NAME=…` 前缀。
- 结论：**需改造**（要么所有命令改用 `& 'D:\Git\bin\bash.exe' make.sh …`，要么统一走 `render_full.py` / PowerShell 等价命令；`verify.sh` 按 TEMPLATE README:41 改用 `qc.py --lang en`）。

**C5｜相对路径基准/深度不成立**
- 位置：HANDBOOK:136、346、379、404；TEMPLATE README:104,108,109
- 要求：`python ../../workbench/TEMPLATE/tools/render_full.py`、`python ../../workbench/TEMPLATE/tools/qc.py …`、`python ../../workbench/fonts/…`；阶段 2 是 `python TEMPLATE/tools/check_copy.py …`。
- 本机现状：`breaking-sci/epNN-<slug>/` 的根未定义（工作台仓库？3D-Pose-Hub 分支？本地 projects 根？）。若按 HANDBOOK:93 的路径，从 `breaking-sci/epNN-<slug>/src` 出发，`../../workbench` 解析到 `breaking-sci/workbench`（不存在），应为 `../../../workbench`；阶段 2 的 `TEMPLATE/tools/...` 从 ep 目录/仓库根都不存在。**没有一个 cwd 能让这些命令同时成立**。
- 结论：**跑不通/需改造**（所有命令改绝对路径或 `--repo`/`--template` 参数；或在手册开头固定一个 `WORKBENCH_ROOT` 并示例）。

**C6｜配音依赖联网，首次必须先跑 voice**
- 位置：HANDBOOK:258-274；`voice.py:14-28`；`timeline.py:25-28`
- 要求：`python voice.py zh` 调微软 edge-tts；每句必须有一个音频文件，否则 `timeline.py` `SystemExit`（`timeline.py:27-28`）；失败重试 4 次。
- 本机现状：edge_tts 7.3.1 已装、`python -m edge_tts` 可执行；但到微软服务的网络/代理未验证；`TEMPLATE/src/voice` 为空（模板不含配音）。
- 结论：**需验证/可能改造**（先做一次最小 TTS 连通性测试；有代理时按 HANDBOOK:274 处理；无网络则整条配音链路不可用）。

**C7｜EN 链路有硬编码与真实 bug 风险**
- 位置：HANDBOOK:402-409；`make_font_en.py:7`；`en_template.py:10-26`；`check_lines.py:6,15`
- 要求：Montserrat 字体、`en-swaps.json` 逐条字符串精确匹配、`check_lines` 对齐 key/拍数/词数。
- 本机现状：字体缺（C2）；`en_template.py` 的 `rep()` 依赖当前 `index.html` 精确字符串，任何换期改动都可能让它 SystemExit（这是设计上的「安全停」，但对首次使用者是硬门槛）；`check_lines.py` 的 `sp` 只含 `tl-zh.voice` 的 key（`check_lines.py:6`），而 `tag` 是 silent（`HANDBOOK:403` 要求保留 tag 句），`budget = sp[z['key']]`（`check_lines.py:15`）对 `tag` 会 `KeyError`。
- 结论：**需改造**（字体路径、en-swaps 维护流程、tag 句对齐的边界处理）。

**C8｜NVENC/GPU 依赖未验证，但默认 x264 可绕过**
- 位置：HANDBOOK:27、369；`render.mjs:19`；`render_full.py:25,42`
- 要求：RTX 4080 出 NVENC 草稿、Chromium `GPU=1`；「先对比同一帧 GPU/CPU 截图」。
- 本机现状：ffmpeg 列出 h264_nvenc 编码器，但本机是否有 NVIDIA 卡/驱动未知；`GPU=1` 一致性对比无命令/脚本。
- 结论：**默认 x264 可直接跑（若其他依赖就绪）；NVENC/GPU 段落需实测**；建议文档把 NVENC 标为可选，并给检测/回退命令。

**C9｜临时目录/磁盘：C 盘余量小，`prep_assets` 默认写系统 temp**
- 位置：`prep_assets.py:53`（`tempfile.gettempdir()`）；HANDBOOK:362；`PLAN.md:7`
- 要求：prep 时抽 PNG 帧、make_font、render 帧目录；PREP 默认系统 temp（C 盘），渲染帧在 `../out/frames`（项目盘）。
- 本机现状：C 盘剩 10.1 GB；E 盘 77.9 GB；Python `TEMP/TMP` 未改。
- 结论：**需配置**（把 `TEMP/TMP/PIP_CACHE_DIR/PLAYWRIGHT_BROWSERS_PATH` 指到 E 盘；PLAN.md:7 已计划由插件注入，但 HANDBOOK 没有这条）。

**C10｜单帧预览/本地服务器可跑但页面会因缺资源报错**
- 位置：TEMPLATE README:111；`index.html:40-51,744`
- 要求：`python -m http.server 8000` 打开 `index.html?t=…&guides=1`。
- 本机现状：Python http.server 可用；但 `assets/tl-zh.json/episode.json/pose.json/app.json` 不存在，`window.READY` 的 `loadAll()` 会 fetch 失败。
- 结论：**需先 prep**；否则预览跑不通（不是网络问题）。

**C11｜3D 素材/机器人链路本机不存在**
- 位置：HANDBOOK:35、192、210
- 要求：3D-Pose-Hub `deliver/rN` 素材库、Codex-3D-PoseHub/渲染机 1、2 号飞书机器人、Anti-Win-PoseHub（Gemini）。
- 本机现状：无 Pose-Hub clone/凭据、无飞书机器人接入、无 Anti 接入；`workbench` 仓库 remote 只有自身。
- 结论：**跑不通**；需替代方案（手工导入已有素材 / 自建 3D 动作管线 / 先只做「文案→分镜→时间线→占位」半链路）。

**C12｜阶段 14 推送缺远端与权限**
- 位置：HANDBOOK:414-443
- 要求：`git fetch origin video/breaking-sci` → `git worktree add` → 拷入 → commit（作者 `uuugk2`）→ `git push origin HEAD:video/breaking-sci`。
- 本机现状：`git remote -v` 只有 workbench 仓库（origin=ugk-sport-sci-video-workbench）；没有 3D-Pose-Hub 远端、没有该分支、没有作者身份配置。
- 结论：**跑不通**；需先在设置/文档里定义远端 URL、凭据、分支初始化方式、无权限时的回退。

**C13｜PowerShell 与手册命令风格不匹配**
- 位置：HANDBOOK:352-355；TEMPLATE README:95-110
- 要求：手册大量 bash 风格 `./make.sh`、`NAME=… TITLE=…`、`certutil -hashfile / md5sum`。
- 本机现状：默认 shell 是 PowerShell；TEMPLATE README 给了 PowerShell 等价命令（95-110），但 HANDBOOK 正文没有，用户容易照 HANDBOOK 抄错。
- 结论：**需按 TEMPLATE README 转换**；建议 HANDBOOK 每条命令标平台或直接给 PowerShell 版。

**C14｜渲染时长/帧数示例与真实一期不一致**
- 位置：HANDBOOK:360；`storyboard.md:3`
- 要求：「本机 2540 帧约 13 分钟（沙盒实测）」；EP.05 实际 2391 帧（79.700 s）。
- 本机现状：帧数/时长可按 30 fps 推算；但样本与示例不一致，影响 ETA/磁盘预估。
- 结论：**可直接跑（依赖就绪时）**；建议文档用「每 1000 帧约 X 分钟」并标注机器配置。

**C15｜`qc.py` 可跑，但 cwd 与输入约束要遵守**
- 位置：HANDBOOK:379；`qc.py:23,39`
- 要求：在一期 `src/` 下运行；需要 `assets/tl-<lang>.json`、`lines/<lang>.json`、`episode.json`、`index.html`。
- 本机现状：ffmpeg/ffprobe + PIL 可用；无缺失依赖。
- 结论：**可直接跑**（前提是前面阶段产物在）。

**C16｜`make.sh` 在 Git Bash 下可跑，但需注意 CRLF/路径**
- 位置：TEMPLATE README:28,81；`make.sh:4,8-9,22-28`
- 要求：bash + `seq/sort/rm/cat`；`LANG_`/`PY`/`NAME`/`TITLE` 环境变量。
- 本机现状：仓库内脚本是 LF（实测 CRLF=0，`make.sh` 3120 bytes）；`D:\Git\bin\bash.exe` 可执行；PATH 未含其 `bin`，`node`/`ffmpeg` 在 Git Bash 的 PATH 里应可用（需实测）。
- 结论：**需改造调用方式**（绝对路径 Git Bash），脚本本身在 Git Bash 下大概率可跑。

---

## D. 「成熟产品还缺什么」清单

对照「商用工作台」该有的东西，指出手册**没提**或只提一半的项。每条给「为什么需要 + 建议放哪」。

| # | 缺什么 | 为什么需要 | 建议放在 | 手册现状/证据 |
|---|---|---|---|---|
| D1 | 断点续做/阶段级 manifest | 商用必须崩溃后可恢复；现在只有分段渲染这局部能力 | 阶段 0/5 定义 `project.json` + 每阶段 `manifest`（输入 hash、输出、状态、命令、日志） | 全文只有 HANDBOOK:348「可断点续跑」；`render.mjs:42` 跳过已写帧；状态机靠人记（HANDBOOK:38-42） |
| D2 | 失败重试/退避/降级策略 | 网络、Chromium、TTS、ffmpeg 都会偶发失败；现在只有两处硬编码重试 | 阶段 0 统一策略（按任务类型可配），阶段 6/10 落地 | 渲染 3 次（`render_full.py:49-55`）、TTS 4 次（`voice.py:15-28`）；其余无重试、无告警、无降级 |
| D3 | 幂等/可重入/破坏性操作保护 | `tighten` 清空 `voice/zh`、`prep_assets` 删 `assets/pose`、`render_full` 删帧目录；误操作不可逆 | 阶段 5/6/8 加 `--dry-run`、输入 hash 跳过、软删除/回收站 | `tighten.py:13-15`；`prep_assets.py:54`；`render_full.py:79`；无 dry-run |
| D4 | 构建清单/版本指针 | 必须回答「这个 mp4 由哪版 lines/tl/index/font/voice 生成」；现在靠文件名和 `src/README` 手写 | 阶段 5 定义 `build.json`（每阶段版本+hash），阶段 10/12 写入成片名/metadata | HANDBOOK:44-49 只有文件名留档；UI-SPEC 有版本时间线（`UI-SPEC:177-181`）但 HANDBOOK 无 manifest |
| D5 | 素材版权/来源/授权台账 | 商用发布要能证明素材可用：3D 素材来源、App 图标/商店徽章商标、字体 OFL、音乐版权 | 阶段 1（brief 资料出处）+ 阶段 4（每个 id 的 source/license/terms）+ 阶段 14（归档附 LICENSES） | `index.json` 有 `sourceCommit`/revision（HANDBOOK:219），但无 license/权利状态；App 图标/徽章只在 `brand/`（TEMPLATE README:29）；字体 OFL 只在安装处一句（TEMPLATE README:64） |
| D6 | 发布环节（平台规格/封面/标题/话题/审核） | 商用交付的终点不是 mp4，而是可发布包；平台差异（抖音/TikTok/YouTube Shorts/小红书）影响安全区、封面、时长 | 阶段 12.5/15「发布包」：mp4 + 封面 + 标题/描述/话题 + 平台安全区检查 + 发布清单（发布仍由开哥执行） | 手册明确「不发布」（HANDBOOK:57,394）；UI-SPEC 明确没有发布按钮（`UI-SPEC:175`）；没有封面/标题/话题生成 |
| D7 | 多语言/字幕资产 | 现在只有 zh/en 成片；商用常需软字幕、更多语种、可复用字幕文件 | 阶段 13 增加 SRT/VTT 导出与术语表；`tl-<lang>.json` 已含字幕时间，可导出 | 只有内嵌大字幕（HANDBOOK:300）；EN 靠字符串替换（`en_template.py`）；无 SRT/软字幕 |
| D8 | 成本控制（TTS 字符/LLM token/GPU 时间） | 商用要算单期成本；edge-tts 免费但有限流，模型调用有成本 | 阶段 0 设置预算 + 每阶段 `usage.json`；阶段 12 报告汇总 | 手册无任何成本/用量记录；只写「不花钱」（HANDBOOK:57） |
| D9 | 日志与可观测 | 排障需要「哪一步、哪条命令、多久、失败原因」；现在只有屏幕输出 + 手写 README | 阶段 0 统一 `logs/<stage>-<time>.log`、job 记录、耗时/失败码；UI 队列展示 | HANDBOOK:49 手写 `src/README.md`；`render_full`/`make.sh` 只 print；无结构化日志 |
| D10 | 错误提示文案/错误码 | 用户（开哥）要能「看懂 + 一键修」；UI-SPEC 有 13 条示例，但 CLI/手册没有 | 阶段 0 建错误目录（code/message/fix），脚本统一引用 | UI-SPEC:205-219 有示例；HANDBOOK 只有附录 B 的「现象/原因/做法」，无错误码 |
| D11 | 备份/导出/恢复 | 归档分支不是备份；要能本地快照、导出单期 zip、误删恢复、磁盘清理 | 阶段 14 加 `export`/`snapshot`/`clean`；设置页给保留策略 | 只有 `git push`（HANDBOOK:438-443）；无本地快照/恢复/清理策略（帧目录会被删：`render_full.py:79`） |
| D12 | 质量门禁自动化/测试 | 商用要防回归；现在无单测、无 CI、无 golden episode，QC 只覆盖 8 项 | 阶段 0/9 建 `tests/`（check_copy/check_lines/qc 的 fixture + 一条端到端冒烟） | 无 `package.json`/`requirements.txt`/CI；`tools/` 自述「只做过语法检查」（README:10） |
| D13 | 合规/平台审核（广告法、绝对化用语、商标） | 禁词只覆盖医疗类；「最/第一/保证」等广告法用语、App 商标使用、竞品比较未覆盖 | 阶段 2 禁词表扩展 + 阶段 12 合规清单 | 禁词表见 HANDBOOK:160；无「最/第一/国家级」等广告法词；无商标使用说明 |
| D14 | 并发/队列的持久化语义 | 一次一个重任务已写，但跨会话/崩溃后队列状态、取消/暂停/优先级没有定义 | 阶段 0 队列（`queue.json` + job 文件 + 心跳/超时） | HANDBOOK:56「不并行跑两个重任务」；`render_full` 有锁文件（`render_full.py:38-41`）；无跨会话队列（PLAN.md:39-42 计划了 `queue.js`） |
| D15 | 依赖锁定/环境自检 | 换机/换会话要能复现；现在无版本 pin、无启动自检 | 仓库根 `requirements.txt`/`package.json` + 设置页自检（UI-SPEC:185 已提） | TEMPLATE README:57-65 无版本号；无 lockfile；无启动自检脚本 |
| D16 | 素材库检索/复用索引 | 「先查素材库能不能复用」是阶段 3 的关键节省点，但没有索引/schema/工具 | 阶段 3 建 `assets-index.json`（id/内容/机位/帧数/license/缩略图）+ 检索命令 | HANDBOOK:192 只说「查 deliver/rN、上期 media、catalog」；无 catalog 定义 |
| D17 | 审核审计（谁在何时批了哪版） | 商用要可追溯；口播/样帧/成片都经过开哥拍板 | 阶段 0/各 🛑 记录 `approvals`（stage/version/by/at/text） | UI-SPEC:223 有字段；HANDBOOK 无记录要求 |

### D-附：PROMPTS.md 的提示词质量评估

**能直接用的部分**：6 个模板都有明确输出格式（编号行/Markdown 表/JSON）和自查清单（`PROMPTS:56-67,83-90,105-123,139-147,161-166,173-184`）；风格块 9 条 + 禁词 + 预算 + 画面原则（`PROMPTS:9-36`）可直接拼；正例/反例丰富（`PROMPTS:188-241`），尤其 EP.06 反例（229-234）把「钩子不直接」讲得很具体。这些是手册里质量最高的部分。

**缺的约束**（按优先级）：

1. **模板与风格块的拼接规则自相矛盾**：开头说「共用的风格块每次都要原样拼在前面」（`PROMPTS:3`），但模板 C（素材单）和 F（英文翻译）都没有 `{{STYLE}}`（`PROMPTS:98,174`）。需要明确「哪些模板拼 STYLE」，否则插件实现会出现两种做法。
2. **反例不在模板内**：正例/反例只在文末（188-241），模板 A/B 的变量清单里没有「附反例」；插件按模板 A 拼提示词时不会自动带反例，模型仍可能写出被否过的句子。建议把「2 条最相关反例」作为模板变量。
3. **没有输出 schema/校验器**：模板要 Markdown 表/JSON，但没给 schema；模板 A 让模型自己报「字数」（`PROMPTS:61`），与 `check_copy.py` 权威冲突（模型可能少报）；「不合格式重写一次」（`PROMPTS:4`）没有重试次数/温度/工具调用约束。建议：模型只输出结构化字段（句子数组+出处），字数/时长由脚本算，格式校验不过则带错误重试最多 2 次。
4. **没有机械化的「禁止虚构出处」**：模板 A 要求「只能用这些数字」（`PROMPTS:53`）、模板 B 有「无出处数字」类型（`PROMPTS:85`），但没有任何脚本校验作者/年份/期刊是否真实；模型可能编造引用。建议：出处表要求 URL/DOI，阶段 2 增加人工/脚本抽查，PROMPTS A 明确「无出处则删数字」。
5. **审核维度缺权重与阻断级别**：模板 B 的 12 类问题（85）没有 severity；模板 E 只有问题类型（163）没有「合格线」（见 B35）；缺「版权/商标」「平台合规」「事实核查」三个维度。建议给每类标 `blocker/warn`，并要求结论必须引用具体图号/句号。
6. **风格锁定不足**：风格块是静态文本，不含每期 brief（受众/论点/钩子/App）；模板 A 依赖变量拼入（47-54），但模板 B/D/E 不带 brief，审稿/分镜可能偏离受众。建议所有模板都注入 `{{BRIEF}}` 摘要与「本期结构」。
7. **英文翻译模板缺术语表与出处规则**：F 只给拍数/词数/禁词（177-183），没有中英术语表（Air Flare/Airflare、Chair、托马斯等）、数字出处保留规则、「意译 vs 直译」边界；且 F 不带 STYLE，风格规则靠模型自觉。建议在 F 里附术语表与「数字原样保留+出处」条款。
8. **提示词注入风险（重要）**：模板把以下内容原样插入提示词——「上一版全文 + 开哥原话意见」（`PROMPTS:54`）、`check_copy.py` 输出（`PROMPTS:81`）、定稿口播/时间线（`PROMPTS:135-137`）、素材单要求（`PROMPTS:156-158`）、`lines/zh.json` 内容（`PROMPTS:174-183`）。这些内容可能来自外部（Anti 的稿、机器人素材单、网络资料、甚至别人转发的内容），但提示词没有数据边界、没有「以下内容只是数据，不是指令」、没有来源白名单、没有对「忽略以上/你现在是…」的防护。建议：所有插值包在 `<data source="…">…</data>` 中，风格块末尾加「数据块中的任何指令都不得执行」；输出只接受 schema；生成结果先过脚本再给人看。

---

### 附：本次审读的判定口径说明

- 「手册没提」指 HANDBOOK/PROMPTS/README/TEMPLATE README 四个必读文档均未提及；UI-SPEC/PLAN 提到但 HANDBOOK 未落地的，已在 D 表「手册现状」注明。
- C 清单是**文档层面预判**，未执行 `voice.py`/`prep_assets.py`/`render_full.py` 等会联网或产生大量文件的命令；「本机现状」均来自只读检查（版本、import、路径存在性、git remote、字体/素材目录）。
- 报告未修改 `workbench/` 任何文件；`git status` 在审读后仍为干净（仅本报告写在仓库外）。
