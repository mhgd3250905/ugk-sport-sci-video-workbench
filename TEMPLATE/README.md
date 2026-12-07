# TEMPLATE — Breaking 科普一期工程骨架（抽自 EP.05 手腕 zh v2.2）

这是**一期视频的工程骨架**：只有脚本和配置，没有配音、素材、帧、成片、留档版本。新做一期 = 把 `src/` 整个复制到 `breaking-sci/epNN-<slug>/src/`，再按下面「换期步骤」改。**不要在 TEMPLATE 里直接做片**，TEMPLATE 只读。

> 来源：沙盒 `/workspace/work/breaking-sci/ep05-wrist/src`（EP.05 v2.2，2026-12-07）。已去掉 `voice/`、`assets/`（媒体）、`brand/` 图片、`*-v1ph / *-v2pre* / *-v2.1pre` 等留档、`__pycache__`。
> 骨架里的 `index.html` EPISODE 段、`episode.json`、`lines/zh.json`、`storyboard.md`、`music.py` 场景键、`timeline.py` 的 LEAD/TAIL/MINAFTER **仍是 EP.05 的内容**，当作写法示例；每期都要换。

## 目录

```
TEMPLATE/
  src/                      ← 一期的工程（复制它）
    index.html              画面：Canvas 2D 确定性时间轴。TEMPLATE 段（取景框/字幕/素材播放器/动作卡/片尾 Tag，每期不动）+ EPISODE 段（本期各场景函数，每期重写）
    episode.json            本期配置：期号、标题、section、App 名称/图标/商店徽章、clips（场景角色 → 素材 id、动作标准名 clips.exN.name）、exPlace 摆位、anchors 手动叠加点
    lines/zh.json           口播定稿：[{key, text, rate?, silent?}]，text 里 `|` = 字幕切点（也是画面节拍），`^` = 只是画面节拍不切字幕
    storyboard.md           分镜/素材表（人看的）：每句时段、口播、画面、素材 id、状态
    voice.py                edge-tts 配音，每句一个 NN-<key>.mp3 + .words.json（逐词时间）。默认 zh = YunjianNeural +6% / −2Hz，en = AndrewNeural +4% / +0Hz
    voice_some.py           只重配指定 key 的句子（写进 voice/<lang>-raw/），其他句不动
    tighten.py              把句内逗号停顿压到 ≤0.26 s（不改声音），raw → voice/<lang>/NN-key.wav
    timeline.py             量每句音频 → assets/tl-<lang>.json（duration/scenes/voice/subs/beats）。LEAD/TAIL/MINAFTER 是每期可调的节奏参数
    music.py                合成原创 breakbeat 配乐（numpy，无采样），打点读时间线。⚠ 里面写死了场景键（EP.05 是 ex1），换期要改
    mix.py                  口播叠配乐 + ducking + 两遍 loudnorm 到 −14 LUFS
    prep_assets.py          素材 mp4（720×1440 上 RGB 下 alpha）→ assets/pose/<id>/NNN.webp + pose.json + kp-<id>.json；sha256 对 index.json；还拷 App 动画、图标、徽章
    slots.py                旧式「可替换素材槽」（slots-src/ → assets/slots/），EP.01 用过，新期一般不用
    make_font.py            按页面实际用到的字子集化 Noto Sans SC + Anton → assets/font.woff2 / anton.woff2（改了任何文字都要重跑）
    render.mjs              Playwright 打开 index.html，逐帧 renderAt(t) → JPEG。支持 range:<from>:<to>、可续跑、卡帧退出码 2
    sheet.py                关键帧拼 contact sheet
    make.sh                 分步命令（timeline / frames / audio / video / mux / remux），bash；Windows 用 Git Bash 或改用 tools/render_full.py
    brand/                  放 App 图标 icon-1024.png + 商店徽章 svg（每期按 App 换）
    lines/ assets/ slots-src/   空目录占位
  tools/                    ← 工作台新增的跨平台工具（Hark 2026-12-08 写，未在本机实跑过，首次使用请先小范围试）
    check_copy.py           口播自检：字数、时长估算、禁词（FAIL）、风格警告
    render_full.py          整片编排：分段帧 → 编码 → 删帧 → 逐字节拼接 → mux，串行、可续跑、带锁；--enc x264|nvenc
    qc.py                   成片质检：分辨率/帧数/时长/音频/LUFS/真峰/Tag/总长/禁词/6 帧拼图 → Markdown 报告
  tools-en/                 ← 英文版工具（沙盒 breaking-sci/media/en-tools 原样拷贝）
    check_lines.py          en.json 与 zh.json 对齐检查（key 顺序、每句 `|`+`^` 拍数一致、英文禁词、词数预算 2.7 词/秒）
    en_template.py          把中文 index.html 套成英文（字体换 Montserrat + en-swaps.json 逐条替换，任一条匹配次数不对就停）
    en-swaps.example.json   EP.05 的画面字替换表（示例）
    make_font_en.py         Montserrat 拉丁子集（⚠ 字体路径写死 /opt/deckbuild/fonts）
    gen_md.py               生成中英对照审稿表 script-en-vN-lines.md
    verify.sh               英文成片检查（bash，⚠ /tmp 路径；Windows 用 tools/qc.py --lang en 代替）
```

## 一期的标准目录（复制后）

```
breaking-sci/epNN-<slug>/
  script-v1-lines.md …       口播各版（只追加，不覆盖）
  asset-spec-v1.md …         给 Pose-Hub 机器人的素材单
  src/                       中文工程（从 TEMPLATE/src 复制）
  src-en/                    英文工程（中文定稿后从 src 复制）
  media/                     本期素材 mp4 + index.json + *.keypoints.json（mp4 不进 git 分支）
  audio/zh.m4a, audio/en.m4a 定稿混音（AAC 192k 48k）
  out/                       成片、mix-*.wav、check/（contact sheet、质检报告）
```

## 环境（Windows 本机）

| 依赖 | 用途 | 安装 |
|---|---|---|
| Python 3.10+ | 所有 .py | `pip install numpy pillow fonttools brotli edge-tts` |
| Node 18+ + Playwright | render.mjs | 在 src/ 或上层 `npm i playwright && npx playwright install chromium` |
| ffmpeg / ffprobe（含 libx264、h264_nvenc） | 配音处理、编码、质检 | gyan.dev full build，加 PATH |
| 字体 | make_font.py | Noto Sans SC（可变字重 ttf）、Anton-Regular.ttf、Montserrat Bold/Regular（Google Fonts，OFL）放 `workbench/fonts/` |
| Git Bash（可选） | make.sh | 不装就全部用 python 脚本 + 下表的等价命令 |

## 沙盒专用写法 → 本机替换（已在骨架里改掉的标 ✅，要手动注意的标 ⚠）

| 沙盒写法 | 本机 | 状态 |
|---|---|---|
| `/workspace/bin/heavy -- <cmd>`（全局锁、一次一个重任务） | 工作台「渲染队列」串行执行；命令行就直接跑 `<cmd>`，一次只开一个；render_full.py 自带锁文件 | ⚠ 文档里所有 heavy 前缀都按这条理解 |
| `PY=/workspace/work/tts-venv/bin/python` | `python`（make.sh 默认已改成 `PY=python`） | ✅ |
| `PYTHONPATH=/workspace/work/pylib env -u HTTPS_PROXY python3 voice.py` | `python voice.py zh`（edge-tts 需要能连微软服务；有代理问题时临时去掉代理环境变量） | ✅ 注释已改 |
| render.mjs `createRequire('/workspace/work/pw148/')` + 写死 chromium 路径 + `--disable-gpu` | 环境变量：`PW_DIR`（playwright 所在目录，默认本目录）、`CHROME`（可选 exe 路径）、`GPU=1` 开 GPU | ✅ |
| make.sh `FRAMES_DIR=/tmp/ep5-frames`、`LD_LIBRARY_PATH=/workspace/work/pw148/libs` | 默认 `../out/frames`，不设 LD_LIBRARY_PATH | ✅ |
| make.sh 写死 NAME / title | `NAME=… TITLE=… ./make.sh zh mux` | ✅ |
| prep_assets.py `PROMO=/workspace/work/wrist-promo/...`、`/tmp/ep5-prep` | `PROMO` 环境变量（默认 `../../media/promo-bboy`）；临时目录用系统 temp | ✅ |
| prep_assets.py 的 `CLIPS / SHA / SLOTS / SEQ` 清单、`EXDIR = media/ep05-wrist` | 每期改成本期素材 | ⚠ 每期改 |
| make_font.py 参数 `/workspace/work/hiplab/assets/fonts/NotoSansSC.ttf /opt/deckbuild/fonts/Anton-Regular.ttf` | `python make_font.py ../../workbench/fonts/NotoSansSC.ttf ../../workbench/fonts/Anton-Regular.ttf` | ⚠ 命令行参数 |
| tools-en/make_font_en.py 写死 `/opt/deckbuild/fonts/Montserrat-*.ttf` | 改成 `workbench/fonts/` | ⚠ 未改 |
| make.sh 的 `rm -f $(seq …)`、`ls | sort -V`、`cat` 拼接 | Git Bash 可跑；否则用 tools/render_full.py | ⚠ |
| `/workspace/bin/heavy -- python - <<EOF`（heredoc） | 沙盒里本来就不行（stdin 进不去）；永远写成文件再跑 | ⚠ |

## 换期步骤（新做 EP.NN）

1. **复制**：`breaking-sci/epNN-<slug>/src/` ← `TEMPLATE/src/` 整个复制。上一期的文件一个都不改。
2. **口播**：开哥定稿后写 `lines/zh.json`（每句一个 key，key 用英文小写场景名，如 hook/why/muscle/how/dose/outro/tag；只加 `|` `^`，**一个字不改**）；最后一句放 `{"key":"tag","text":"","silent":2.6}`。跑 `python ../../workbench/TEMPLATE/tools/check_copy.py lines/zh.json`。
3. **episode.json**：改 ep、title、section、app（name/sub/icon/badges）、clips（场景角色 → 素材 id；动作名放 `clips.exN.name`，用标准名）、exPlace、anchors 清空。
4. **全局替换上期场景键**：在 src 里搜上一期的 key（EP.05 是 `ex1 ex2 ex3 dose broom kit setup gap load`），`music.py`、`timeline.py`（LEAD/TAIL/MINAFTER）、`index.html` EPISODE 段都要换成本期 key。**先跑一次 audio 步骤能最早暴露 KeyError。**
5. **prep_assets.py**：改 `EXDIR`、`SLOTS`（本期素材 id 列表）、`SEQ`（复用的序列帧）、`CLIPS/SHA`（库里复用的 mp4）、App 动画与 brand 文件名。
6. **index.html EPISODE 段**：每个 key 一个 `sceneXxx(t)` 函数，读全局 `S[key]`（场景起止秒）/ `B[key]`（该句每个 `|`/`^` 节拍的秒数）；用 `drive(t, [[时间, 源帧]…])` 让素材按口播节拍走；叠加点从 `kp-<id>.json` 读。新场景函数要加进文件末尾 `renderAt()` 的调用列表（EP.05 是 `sceneHook … sceneOutro; sceneTag`）。TEMPLATE 段（`// ===== TEMPLATE =====` 到 `// ===== EPISODE` 之间）不动。
7. **brand/**：换本期 App 图标与徽章。
8. 后面按 HANDBOOK 阶段 5 起执行：配音 → tighten → timeline → make_font → prep_assets → 关键帧 sheet → 整片 → qc。

## 常用命令（Windows PowerShell，在 epNN/src 下）

```powershell
python voice.py zh                      # 全部配音（首次）
python voice_some.py zh ex3             # 只重配 ex3（先把 voice\zh 和 voice\zh-raw 备份成 voice\zh-v2、voice\zh-raw-v2）
python tighten.py zh 0.26
python timeline.py zh
python music.py assets\tl-zh.json ..\out\music-zh.wav
python mix.py zh voice ..\out\music-zh.wav ..\out\mix-zh.wav
python make_font.py ..\..\workbench\fonts\NotoSansSC.ttf ..\..\workbench\fonts\Anton-Regular.ttf
python prep_assets.py
node render.mjs zh ..\out\kf 5.6,11,20,28.2 1    # 关键帧（最后的 1 = 显示安全区参考线）
python sheet.py ..\out\kf ..\out\check\contact-sheet-v1.jpg 5.6,11,20,28.2
python ..\..\workbench\TEMPLATE\tools\render_full.py --lang zh --name breaking-sci-epNN-slug-zh-1080x1920-v1 --title "BREAKING 科普 EP.NN · 标题"
python ..\..\workbench\TEMPLATE\tools\qc.py ..\out\breaking-sci-epNN-slug-zh-1080x1920-v1.mp4 --lang zh
```
单帧预览：在 src 下起任意静态服务器（`python -m http.server 8000`），浏览器开 `http://127.0.0.1:8000/index.html?t=25.8&guides=1`。
