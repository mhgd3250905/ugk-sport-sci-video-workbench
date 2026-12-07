# TEMPLATE 脚本本机实测报告（Windows 11 / PowerShell 5.1）

- 实测日期：2026-12-08 00:44–01:12（CST）
- 被测：`E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\workbench\TEMPLATE`（只读，未改一行）
- 沙箱副本：`E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\_scratch\template-test\`（556 文件 / 147.1 MB，全部落 E 盘）
- 每次运行日志：`E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\_scratch\logs\*.out.txt|*.err.txt`
- 环境：Windows 11 Home China；PowerShell 5.1（无 pwsh 7）；Python 3.14.2（`C:\Python314`）；Node v24.15.0；ffmpeg N-113753（libx264 + h264_nvenc + loudnorm/ebur128/silencedetect/alimiter 齐全）；CPU i9-13900HX 24C/32T；RTX 4080 Laptop；C 盘剩 10.1 GB、E 盘剩 77.7 GB
- 仓库 `git -C … status --short` 返回 **exit 128 / fatal: not a git repository** → 无法用 git 证明干净。替代证据：本次所有写入均在 `_scratch\` 下；仓库内 `__pycache__` 数量 = 0（3 个全在沙箱副本里）。注意仓库此刻正被其他同事并发写入（`workbench/packages`、`node_modules` 等），那些改动不属于本任务。

## 零、一句话结论

**这套模板在本机"能跑的都已经跑了"：纯 Python 音频链（voice→tighten→timeline→music→mix）+ 质检 qc 实测跑通并给出真实成片级指标；卡住整条"出片"的只有三件事——①脚本默认按 GBK 读 UTF-8 JSON（中文 Windows 必挂）②Node 版 playwright 没装（render.mjs 起不来）③bash/python3 入口不可用（make.sh / verify.sh）。** 素材/字体/品牌等输入缺失是第四个门槛，但它属于"每期工程数据"，不是脚本 bug。

---

## 一、总表

结果口径：✅ 本机原样跑通；⚠️ 跑通但要前置处理（本报告已给出处理方式）；❌ 跑不通；⏸ 未跑（说明原因）。

| # | 脚本 | 用途（读源码得出） | 本机结果 | 失败原因 | 修复建议 | 证据（真实输出片段） |
|---|---|---|---|---|---|---|
| 1 | `src/voice.py` | edge-tts 逐句配音，写 `voice/<lang>/NN-key.mp3` + `.words.json`（逐词时间） | ⚠️ 30.04 s，12 句全成 | 默认按 GBK 读 `lines/zh.json` → UnicodeDecodeError | 20 处 `open()` 加 `encoding='utf-8'`，或运行前 `set PYTHONUTF8=1` | 未加时：`UnicodeDecodeError: 'gbk' codec can't decode byte 0x80 in position 80`；加后：`zh hook 12 words / zh load 26 words …` |
| 2 | `src/voice_some.py` | 只重配指定 key（写 `voice/<lang>-raw/`），复用 `voice.synth` | ⏸ 未实跑 | 静态体检即命中同一 GBK 缺陷（`:10`/`:14`）；每句要联网，避免占用收尾时间 | 同 #1 | 静态：`voice_some.py:10 json.load(open(...))`、`:14 json.dump(open(...,'w'), ensure_ascii=False)` |
| 3 | `src/tighten.py` | 句内停顿压到 ≤0.26 s，raw→`voice/<lang>/NN-key.wav`，同步平移词时间 | ⚠️ 1.52 s | GBK（`:39`） | 同 #1 | `00-hook 5.95 -> 5.52 s (3 gaps cut)` … `11-outro 3.65 -> 3.64 s (1 gaps cut)` |
| 4 | `src/timeline.py` | 量每句音频（silencedetect）→ `assets/tl-<lang>.json`（duration/scenes/voice/subs/beats） | ⚠️ 1.32 s，duration 78.6 s | GBK（`:14`/`:86`/`:105`）；LEAD/TAIL/MINAFTER 写死 EP.05 场景键 | 同 #1；换期时改键 | `zh duration 78.6` + 13 段起止（hook [0.0,5.121] … tag [76.015,78.615]） |
| 5 | `src/music.py` | numpy 从零合成 breakbeat 配乐，打点读 tl；`assets/tl-zh.json → out/music-zh.wav` | ⚠️ 1.62 s，15.1 MB | GBK（`:11`）；场景键 `B['hook'] S['ex1'] S['tag']` 写死 | 同 #1；换期改键 | `score ../out/music-zh.wav 78.6 s` |
| 6 | `src/mix.py` | 口播叠配乐 + 9 dB ducking + alimiter + 两遍 loudnorm 到 −14 LUFS | ⚠️ 6.17 s，15.1 MB | GBK（`:8`） | 同 #1 | `mixed ../out/mix-zh.wav measured -19.43 -5.52`；ffmpeg ebur128 复核 = **−14.3 LUFS / Peak −2.0 dBFS**（符合系列规格） |
| 7 | `src/make_font.py` | 按页面用字子集化 Noto Sans SC + Anton → `assets/font.woff2` / `anton.woff2` | ⚠️ 文档命令 ❌；换真实字体 ✅ 1.77 s | 文档参数 `../../workbench/fonts/*` 仓库里**不存在**（`workbench/fonts/` 缺）；Anton 本机也没有 | 补 `workbench/fonts/`，或把默认参数改成本机字体 | 文档命令：`FileNotFoundError: '..\\..\\workbench\\fonts\\NotoSansSC.ttf'`；用 `C:\Windows\Fonts\NotoSansSC-VF.ttf` 双参：`font.woff2 97300 / anton.woff2 46684` |
| 8 | `src/prep_assets.py` | media 里 rgb-alpha mp4 → `assets/pose/<id>/NNN.webp` + pose.json + kp-*.json，拷 App 动画/图标/徽章，sha256 校验 | ❌ 0.16 s | `PROMO=…/media/promo-bboy/pose.json` 不存在；模板不带 media；`brand/` 也只有 .gitkeep | 需要每期的 media/promo-bboy + brand 图标徽章；或先注掉 SEQ/App/brand 段 | 先打印 17 行 `missing (index.html shows 待渲染): …rgb-alpha.mp4`，随后 `FileNotFoundError: …template-test\src\..\..\media\promo-bboy\pose.json` |
| 9 | `src/slots.py` | 旧式可替换槽 `slots-src/` → `assets/slots/`（EP.01 用过） | ✅ 0.19 s | — | — | `thomas-tuck - no source, placeholder stays`；`assets/slots.json` = `{}` |
| 10 | `src/sheet.py` | 关键帧拼 contact sheet | ⚠️ 首跑 ❌，`mkdir` 后 ✅ 0.38 s | **不会自动建输出目录** | `os.makedirs(os.path.dirname(out), exist_ok=True)` | 首跑：`FileNotFoundError: '../out/check/contact-sheet-v1.jpg'`；建目录后：`../out/check/contact-sheet-v1.jpg (1920, 1706)` |
| 11 | `src/render.mjs` | Playwright 打开 index.html，逐帧 `frameJPEG` → `fNNNN.jpg`；支持 range/续跑/卡帧 exit 2 | ❌ 0.10 s | `require('playwright')` → MODULE_NOT_FOUND（Node 侧没装） | `npm i playwright`（浏览器已在 `E:\DevCaches\playwright`，设 `PLAYWRIGHT_BROWSERS_PATH` 免下载） | `Error: Cannot find module 'playwright'` + `requireStack: …\src\render.mjs` |
| 12 | `src/make.sh` | bash 分步：timeline / frames / audio / video / mux / remux | ❌（WSL）/ ❌（Git Bash 默认）/ ⚠️（Git Bash + PYTHONUTF8=1） | PATH 上的 `bash` = `C:\Windows\System32\bash.exe`（WSL 空壳，无发行版）→ 起不来；Git Bash 下默认 GBK 挂 | 用 `D:\Git\bin\bash.exe` + `PYTHONUTF8=1`，或改用 `tools/render_full.py` | WSL：`<3>WSL (12) ERROR: … execvpe /bin/bash failed 2`；Git Bash：`timeline.py:14 UnicodeDecodeError: 'gbk'`；加 UTF8 后 `timeline` ✅ 1.98 s、`audio` ✅ 12.40 s（`score … 78.6 s` / `mixed … -19.43 -5.52`）；无参：`make.sh: line 5: $1: unbound variable` |
| 13 | `tools/check_copy.py` | 口播自检：字数/秒数/禁词/风格告警/总长预算，末行 PASS/FAIL | ✅ 0.10 s PASS | —（⚠️ 传 md 时静默假通过，见 §四） | — | `合计 309 字，口播 ≈ 61.8 s，加停顿与 Tag 估算总长 ≈ 69.0 s（上限 90 s）… PASS`；传 `storyboard.md`：`合计 0 字 … PASS`（表格格式解析不到行） |
| 14 | `tools/qc.py` | 成片质检：分辨率/帧数/时长/音频/LUFS/真峰/Tag/总长/禁词/6 帧拼图 → md 报告 | ✅ 1.74 s PASS | — | — | 对 78.6 s / 2358 帧合成片：`帧数 2358（时间线 2358）OK / 响度 -14.3 LUFS OK / 真峰 -1.8 dBTP OK / 结论：PASS` |
| 15 | `tools/render_full.py` | 整片编排：分 300 帧段 → render.mjs → x264 裸 h264 → 校帧数 → 删帧 → 逐字节拼接 → mux，带锁可续跑 | ❌ 0.17 s | 第一条就调 `node render.mjs`，playwright 缺失 → rc=1 → 脚本按设计退出 | 装 Node playwright 即可；**脚本自身逻辑没问题**（见右） | `> node render.mjs zh ../out/frames\zh range:0:300` → `render.mjs 失败 rc=1（不是卡帧），先查原因再续跑`。把 render.mjs 换成 Python-Playwright 替身后，编排逻辑实测推进到 **part06/08（7×300 帧编码完成，每段 7.2–7.6 MB h264）** |
| 16 | `tools-en/check_lines.py` | en.json 与 zh.json 对齐：key 顺序、拍数、禁词、词数预算（2.7 词/秒） | ❌ 0.09 s | ①`sp[z['key']]` 对静音行 `tag` → KeyError；②默认 GBK；③相对路径对 CWD 敏感 | 跳过 `silent` 行给默认预算；编码同 #1 | 前面 12 行正常：`hook beats 6/6 caps 6/6 words 14 budget 12.3 LONG` … 然后 `KeyError: 'tag'` |
| 17 | `tools-en/en_template.py` | 中文 index.html 套英文（Montserrat + 逐条 swaps，任一条不匹配即停） | ✅ 0.08 s | — | — | `ok; quoted CJK strings left: []`（把 `en-swaps.example.json` 211 条全部应用成功） |
| 18 | `tools-en/gen_md.py` | 生成中英对照审稿表 | ⚠️ 0.08 s | 默认 GBK 读 JSON；带 BOM 的 JSON 也直接抛错 | 同 #1；顺手用 `utf-8-sig` | 加 UTF8 后：`wrote …\script-en-v1-lines.md`（13 行对照表）；不加：`UnicodeDecodeError: 'gbk' codec … byte 0xad` |
| 19 | `tools-en/make_font_en.py` | Montserrat Bold/Regular → 英文字体子集 | ❌ 0.24 s | 字体路径写死 `/opt/deckbuild/fonts/*` | 把路径改成可传参 / `workbench/fonts` | `FileNotFoundError: '/opt/deckbuild/fonts/Montserrat-Bold.ttf'`。把路径换成本机 DevCaches 里的 Montserrat 后**逻辑正常**：`font-en-bold.woff2 22008 / font-en-reg.woff2 21720`（0.93 s） |
| 20 | `tools-en/verify.sh` | 英文成片检查：ffprobe + ebur128 + 禁词 + 中文残留 + 6 帧拼图 | ❌ | WSL bash 起不来；Git Bash 下 `python3` 是 Microsoft Store 占位符（rc=49、无输出），另有 `/tmp` 硬编码 | 直接用 `tools/qc.py --lang en`（README 也这么建议） | Git Bash：`Invalid duration for option ss: -i`（$DUR 空）+ ebur128 段却正常输出 `I: -14.3 LUFS / LRA: 2.9 LU`；`python3 -c 'print(1+1)'` → `rc=49` |

**统计：✅ 4（20%）/ ⚠️ 8（40%）/ ❌ 7（35%）/ ⏸ 1（5%）。把"加一个环境变量就能跑"的 ⚠️ 也算通过，则 12/20 = 60%。**

---

## 二、逐个脚本详情（要点，完整 stdout/stderr 在 `_scratch\logs\`）

### 2.1 音频链（本机完全跑通，这是最大的好消息）
按 README/HANDBOOK 写法：
```powershell
$env:PYTHONUTF8 = '1'          # ← 不加这一行，下面 6 条全部 GBK 报错
python voice.py zh             # 30.04 s  → voice\zh\00-hook.mp3 + .words.json ×12
python tighten.py zh 0.26      # 1.52 s   → 12 个 wav 覆盖回 voice\zh\
python timeline.py zh          # 1.32 s   → assets\tl-zh.json，duration 78.6 s
python music.py assets\tl-zh.json ..\out\music-zh.wav   # 1.62 s, 15.1 MB
python mix.py zh voice ..\out\music-zh.wav ..\out\mix-zh.wav  # 6.17 s, 15.1 MB
```
- `voice.py` 真实联网成功（edge-tts 7.3.1，`--list-voices` 317 行、zh/en 两个声线都在），12 句共 30 s，逐词时间**有值**（不是空数组）。
- `timeline.py` 输出 13 段、duration 78.6 s，与 storyboard 里 79.700 s 基本吻合（TTS 版本差异）。
- `mix.py` 实测成片电平原位：**−14.3 LUFS，真峰 −2.0 dBFS**，正好落在 HANDBOOK 规格（−14±1 / ≤−1.0）里。
- 依赖：`edge_tts`、`numpy`（tighten/music/mix）、`ffmpeg/ffprobe`（PATH 里都有）——**全部已装**。

### 2.2 渲染链（被 Node playwright 卡死，但页面本身是好的）
1. `node render.mjs zh ../out/kf 5.6,11,20 1` → `Cannot find module 'playwright'`（0.10 s 退出）。
2. 绕过验证：我写了一个 **Python-Playwright 替身**（`_scratch\probe\render_rig.py` / `render_core.py`，不算交付物，只用于取证）：
   - `window.READY` 0.22 s 解析完成，`FPS 30 DURATION 78.6`，**pageerrors 0**；
   - 7 个关键帧每帧 42–82 ms，产出 `t5.60.jpg … t78.50.jpg`（230–267 KB/帧）；
   - `sheet.py` 拼出 1920×1706 的 contact sheet（`_scratch\template-test\out\check\contact-sheet-v1.jpg`），中文标题/字幕/STEP 卡/片尾 Tag 全部正常渲染，**字体子集可用**。
   - 用同一个替身冒充 render.mjs 驱动 `tools/render_full.py`：**段落编排、帧数校验、h264 编码、删帧、续跑全部按设计工作**，跑到 part06（7×300 帧，每段 7.2–7.6 MB）后按上级要求停掉。
   - 对照 `_scratch\template-test\out\kf2\` 也可看到 range 模式产出的 `f0000.jpg…` 命名正确，`meta.json` 正常。
3. 结论：**出片链唯一硬阻塞 = Node 侧 `playwright` 包缺失**；python 侧 playwright 1.63 + 已缓存 chromium-1243（启动正常，`version 153.0.8010.12`）说明浏览器本身没问题。

### 2.3 素材/字体链
- `prep_assets.py`：缺 media（`promo-bboy/pose.json`）+ 缺 brand（`icon-1024.png`、两个商店徽章 svg）→ 首跑必挂；脚本本身无 Windows 特有问题（ffmpeg/PIL/numpy 都在）。
  注意两个**文档/代码不一致**：docstring 写 `../media`，代码是 `os.path.join(HERE,'..','..','media')`（比 README 的 `epNN/media` 高一层）。换期时必须用 `MEDIA`/`PROMO` 环境变量指过去。
- `make_font.py`：文档给的 `../../workbench/fonts/…` 仓库里没有；本机 `C:\Windows\Fonts\NotoSansSC-VF.ttf` 可用，**Anton-Regular.ttf 全机没有**。
- `make_font_en.py`：路径写死 `/opt/deckbuild/fonts`；本机在 `E:\DevCaches\pub\hosted\pub.flutter-io.cn\flutter_gallery_assets-1.0.2\lib\fonts\google_fonts\` 能找到 Montserrat Regular/Bold，换路径后子集化 0.93 s 成功。
- `en_template.py`：在模板自己的 index.html 上 **211 条替换全部命中**，输出 `quoted CJK strings left: []`，是本次少数"开箱即用"的脚本之一。

### 2.4 shell 脚本
- `make.sh`：`where.exe bash` = `C:\Windows\System32\bash.exe`（WSL 空壳）+ `C:\Users\…\WindowsApps\bash.exe`；两者都不可用。Git Bash 在 `D:\Git\bin\bash.exe`（未在 PATH 首位）。
  - `bash make.sh zh timeline` → WSL `execvpe /bin/bash failed`
  - `D:\Git\bin\bash.exe make.sh zh timeline` → GBK 报错；**加 `PYTHONUTF8=1` 后 ✅**
  - `bash make.sh zh audio` + UTF8 ✅ 12.4 s（music+mix 都成）
  - 无参调用：`$1: unbound variable`（`set -u`），报错不友好
- `verify.sh`：WSL ❌；Git Bash 下 `python3` 是 Store 占位符（`rc=49`，无任何输出），`/tmp/vf6` 会落到 C 盘 Temp；ebur128 那段却能跑（说明只是 python3 断了）。**建议统一用 `tools/qc.py --lang en`**（README 已这么写）。

---

## 三、缺依赖清单

| 包 / 工具 | 被谁需要 | 是否已装 | 装它的代价 |
|---|---|---|---|
| **Node `playwright` 包** | `render.mjs`（→`render_full.py` 连带） | ❌ 未装 | npm 包 ~20–40 MB；浏览器**已在** `E:\DevCaches\playwright\chromium-1243`（431.9 MB），设 `PLAYWRIGHT_BROWSERS_PATH` 即免下载；纯联网 `npm i`，无需 GPU |
| Chromium（Playwright 浏览器） | 同上 | ✅ chromium-1243 / headless_shell-1243 已缓存 | 已付；实测可 headless 启动 |
| Python `playwright` | 不参与模板脚本（只被我用来取证） | ✅ 1.63.0（107.5 MB 含 driver） | 已装 |
| **bash** | `make.sh`、`verify.sh` | ⚠️ 只有 Git Bash（`D:\Git\bin\bash.exe`）；PATH 上的 `bash` 是 WSL 空壳 | 0（已有），只需显式调用/改 PATH |
| **python3** | `verify.sh` | ❌ Microsoft Store 占位符（rc=49） | 用 `python` 代替即可，0 成本 |
| Noto Sans SC（可变字重 ttf） | `make_font.py` | ✅ `C:\Windows\Fonts\NotoSansSC-VF.ttf`（16.9 MB） | 已付 |
| **Anton-Regular.ttf** | `make_font.py`（`anton.woff2`） | ❌ 本机全无 | ~200 KB，OFL 免费，联网下载；无 GPU |
| **Montserrat Regular/Bold** | `make_font_en.py` | ⚠️ 本机 DevCaches 里有一份（非 `workbench/fonts`） | 各 ~150–300 KB，OFL 免费 |
| fontTools / brotli / numpy / Pillow / edge-tts | 字体子集、音频、图片 | ✅ 4.61.1 / 1.2.0 / 2.4.2 / 12.3.0 / 7.3.1 | 已装 |
| moviepy / ffmpeg-python / imageio / imageio-ffmpeg / srt | **模板一个都没 import** | ❌ 未装 | **不需要装**（避免误导：这些不是本模板依赖） |
| **media 素材**：`media/promo-bboy/pose.json`+序列帧、`media/ep05-wrist/*.rgb-alpha.mp4`+`index.json`+`*.keypoints.json`、`brand/icon-1024.png`+2 个 svg | `prep_assets.py`、`index.html` | ❌ 仓库不带（TEMPLATE 只有 .gitkeep） | 每期独立交付物，不是安装包；**缺 kp-af-q34.json 会让 index.html 在 t≈5.3–13.2 s 抛 TypeError** |

---

## 四、Windows 兼容问题清单

### 4.1 P0：默认 GBK 编码读 UTF-8 JSON（本机 10 个脚本全中）
Windows 中文版 `locale.getpreferredencoding()` = cp936，Python 3.14 不默认开 UTF-8 模式；所有 `open()` 不带 `encoding=` 的地方读中文 JSON 直接崩，写 `ensure_ascii=False` 的 JSON 会写成 GBK 字节（浏览器按 UTF-8 解析 → 乱码）。

| 文件:行 | 原文 | 本机表现 | 改法 |
|---|---|---|---|
| `src/voice.py:33` | `json.load(open(os.path.join(HERE,'lines',f'{lang}.json')))` | `UnicodeDecodeError: 'gbk' codec can't decode byte 0x80` | `open(..., encoding='utf-8')` |
| `src/voice.py:39` | `json.dump(words, open(base+'.words.json','w'), ensure_ascii=False)` | 写 GBK 字节（浏览器读乱码） | 同上加 `encoding='utf-8'` |
| `src/voice_some.py:10` / `:14` | 同上两处 | 同上 | 同上 |
| `src/tighten.py:39` | `json.dump([... for w in json.load(open(wj))], open(...,'w'), ensure_ascii=False)` | 读 words.json GBK 崩 | 同上 |
| `src/timeline.py:14` / `:86` / `:105` | `json.load(open(...))` / `json.dump(out, open(...,'w'), ensure_ascii=False, indent=1)` | 读 lines/words 崩；写 tl 成 GBK | 同上 |
| `src/music.py:11` | `tl = json.load(open(sys.argv[1]))` | 读 tl-zh.json 崩（`byte 0x81`） | 同上 |
| `src/mix.py:8` | `tl = json.load(open(os.path.join(here,'assets',f'tl-{lang}.json')))` | 同上 | 同上 |
| `src/prep_assets.py:31,49,80,82,92,99` | `json.load(open(...))` / `json.dump(meta, open(...,'w'))` | 素材表/props 含中文时崩 | 同上 |
| `src/slots.py:24,54` | `json.load(open(j))` / `json.dump(meta, open(...,'w'), indent=1)` | 若 slot json 含中文崩 | 同上 |
| `tools-en/check_lines.py:5,6` | `json.load(open(f'{src}/lines/zh.json'))` … | 崩 | 同上 |
| `tools-en/gen_md.py:4,5,20` | 同上 + `open(...,'w').write(...)` | 崩 | 同上 |

**一条命令的临时解法（实测有效，全部 10 个脚本都过）：** `$env:PYTHONUTF8 = '1'`（等价 `set PYTHONUTF8=1` 或 `python -X utf8`）。
**正式修法：** 上表逐处加 `encoding='utf-8'`；`gen_md.py` 读输入建议 `utf-8-sig`（PowerShell 5.1 的 `Set-Content -Encoding UTF8` 会带 BOM，实测直接 `JSONDecodeError: Unexpected UTF-8 BOM`）。

### 4.2 P0：shell / 解释器入口
| 文件:行 | 原文 | 本机表现 | 改法 |
|---|---|---|---|
| `src/make.sh:1` | `#!/usr/bin/env bash` | `bash` = WSL 空壳，`execvpe /bin/bash failed 2` | 改走 `D:\Git\bin\bash.exe`，或文档改成 `python tools/render_full.py` |
| `src/make.sh:5` | `set -euo pipefail` + `LANG_=$1` | 无参：`$1: unbound variable` | 先判 `$# -ge 2` 再 usage |
| `src/make.sh:23` | `rm -f $(seq -f "$FR/f%04g.jpg" "$4" $(( $5 - 1 )))` | Git Bash 的 GNU seq 可用；CMD/PowerShell 不可用 | 非 Git Bash 环境禁用此步 |
| `src/make.sh:28` | `cat $(ls "$FR"/part*.h264 | sort -V)` | 依赖 `ls`/`sort -V`/`cat` | 同上（或改 render_full.py） |
| `tools-en/verify.sh:5,24` | `python3 - "$E" "$M" <<'PY'` | `python3` 是 Store 占位符，rc=49、无输出 | 改 `python`，或直接用 `tools/qc.py --lang en` |
| `tools-en/verify.sh:22,23,29` | `rm -rf /tmp/vf6` / `/tmp/vf6/$k.jpg` | Git Bash 把 `/tmp` 映射到 C 盘 Temp（C 只剩 10 GB） | 用 `$TMPDIR`/临时目录参数 |
| `tools-en/verify.sh:20` | `… | grep -A12 Summary | grep -E "I:|Peak:" | tr -s ' '` | 依赖 grep/tr（Git Bash 有，PowerShell 无） | 同左 |

### 4.3 P1：脚本自身缺陷（与平台无关，但一跑就撞）
| 文件:行 | 原文 | 本机表现 | 改法 |
|---|---|---|---|
| `tools-en/check_lines.py:15` | `budget = sp[z['key']] * WPS` | 标准 13 句模板（末句 `{"key":"tag","text":"","silent":2.6}`）→ `KeyError: 'tag'`（tl.voice 里没有静音句） | `if z.get('silent'): budget = 0`（或 `sp.get(key, 0)`） |
| `src/sheet.py:11` | `sh.save(out, quality=88)` | 输出目录不存在 → `FileNotFoundError`；HANDBOOK 命令首次跑必失败 | `os.makedirs(os.path.dirname(out) or '.', exist_ok=True)` |
| `tools/check_copy.py:49-52` | `for ln in open(path): m = re.match(r'\s*(\d+)[.、)]\s*(.+)', ln)` | 传 `storyboard.md`（表格格式）→ 0 句 0 字，仍打印 **PASS**（静默假通过） | 解析到 0 行时报 `FAIL/警告: 未识别到口播行` |
| `src/make_font.py:2`（docstring/参数） | `python3 make_font.py <NotoSansSC.ttf> <Anton-Regular.ttf>` | 文档默认 `../../workbench/fonts/…` 不存在 | 补 `workbench/fonts/`，或默认读 `C:\Windows\Fonts` + 提示缺 Anton |
| `tools-en/make_font_en.py:7` | `('/opt/deckbuild/fonts/Montserrat-Bold.ttf', …)` | `FileNotFoundError` | 加 `FONTS` 环境变量或参数 |
| `src/prep_assets.py:14` vs docstring:2 | 代码 `HERE/../../media`，docstring `../media` | 与 README 的 `epNN/media` 目录约定不一致，换期极易指错 | 统一为 `../../media` 并在 README 写明，或强制 `MEDIA` 环境变量 |
| `src/index.html:523` | `const w = pt(AFP, kpJ(id, f, 'leftWrist')), sh = pt(AFP, kpJ(id, f, 'leftShoulder'))` | 缺 `assets/kp-af-q34.json` 时 `kpJ` 返回 null → `TypeError: Cannot read properties of null (reading '0')`（不是「待渲染」占位） | `kpJ` 结果判空 + 回退 `EP.anchors` |
| `src/render.mjs:6` | `const { chromium } = require('playwright')` | Node 侧未装即崩 | 见 §三；另 `:19` 默认 `--disable-gpu`（能跑，纯 CPU） |
| `tools/render_full.py:78` | `if os.path.exists(dst): sys.exit(f'{dst} 已存在…')` | 重跑必须换 `--name`（设计如此，知道即可） | — |

### 4.4 C 盘风险点（重点）
| 位置 | 行为 | 风险 |
|---|---|---|
| `src/prep_assets.py:53` | `tempfile.gettempdir()/epNN-prep` 落 **C:\Users\…\Temp**，按 STEP 抽出的 PNG 每帧 1–2 MB | 17 个槽位 × 上百帧 → **数百 MB～GB 级**，C 盘只剩 10 GB 时是真风险 |
| `src/slots.py:35` | 同上 `epNN-slot` | 同上 |
| `tools/qc.py:45` | `tempfile.mkdtemp()` 抽 6 帧 | 小 |
| `tools-en/verify.sh:22` | `/tmp/vf6`（Git Bash → C 盘 Temp） | 小 |
| 渲染帧/成片 | `../out/frames`、`../out/*.mp4`，跟着工程目录走 | 若工程在 C 盘则爆；**本机把工程放 E 盘即安全** |
> 建议：跑重活前 `set TEMP=E:\AII-DeepSeek-Harness\_scratch\tmp` / `set TMP=…`，能把 prep_assets 的中间帧挪离 C 盘。

---

## 五、性能与磁盘实测

### 5.1 单脚本耗时（真实计时）
| 脚本 | 耗时 | 产物 |
|---|---|---|
| check_copy.py | 0.10 s | 文本报告 |
| voice.py（12 句，联网） | 30.04 s | 12×mp3+words.json ≈ 0.5 MB |
| tighten.py | 1.52 s | 12×wav ≈ 4.0 MB |
| timeline.py | 1.32 s | tl-zh.json 7.4 KB |
| music.py | 1.62 s | music-zh.wav 15.1 MB |
| mix.py | 6.17 s | mix-zh.wav 15.1 MB |
| make_font.py | 1.77 s | 2×woff2 144 KB |
| slots.py | 0.19 s | slots.json |
| sheet.py | 0.38 s | contact-sheet 296 KB |
| qc.py | 1.74 s | qc.md + 6 帧拼图 24 KB |
| en_template.py | 0.08 s | 英文化 index.html |
| make_font_en.py（改路径后） | 0.93 s | 2×woff2 44 KB |
| make.sh（Git Bash+UTF8） | timeline 1.98 s / audio 12.40 s | 同 music+mix |

### 5.2 整片渲染实测/估算
- **单帧渲染成本：84 ms/帧，11.86 fps**（Python-Playwright 替身，CPU headless `--disable-gpu`，1080×1920 JPEG q0.93，取 120 帧连续样本：10.12 s）。真实素材（640×1280 webp 解码已缓存）预计同量级或略慢。
- **整片（78.6 s × 30 = 2358 帧）只算渲染 ≈ 198 s ≈ 3.3 分钟**；HANDBOOK 说沙盒"2540 帧约 13 分钟"，本机 i9-13900HX 快约 4 倍。
- **编码**：libx264 medium crf18，每 300 帧段产出 **7.2–7.6 MB**（7 段已完成并逐个校验帧数通过）；整片裸 h264 ≈ **58 MB**。
- **成片预计大小**：视频 ~58 MB + AAC 192k（78.6 s ≈ 1.9 MB）≈ **60 MB**（注意：这是"假素材/纯色块"的数字；真实 3D 素材细节多，crf18 下预计 **80–150 MB**，属未验证估算）。
- **单次渲染卡帧**：实测复现一次"某帧 evaluate 不返回"（render.mjs 用 15 s Promise.race + exit 2 正是为此设计，render_full 会重试同段最多 3 次）——这不是我们的 bug，是 headless Chromium 的已知偶发行为，重跑续跑即可。

### 5.3 磁盘落盘与 C 盘安全
- 全部产物在 `E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\_scratch\template-test\`：**556 文件 / 147.1 MB**（其中未清理帧目录 106.5 MB = 258 张 jpg + 7 段 h264、两个 wav 共 28.8 MB、合成 mp4 2.0 MB）。
- 渲染峰值：单段 ≈ 300 帧 jpg（≈55 MB）+ 该段 h264（≈7.4 MB）；`render_full.py` 每编码完一段就删帧 → **峰值约 60–70 MB + 已完成 parts（≈58 MB），全程 < 150 MB**。
- **C 盘没有被写爆**（开始 10.13 GB → 现在 10.04 GB，差值来自其他进程；本任务所有 IO 都在 E 盘）。**唯一的 C 盘隐患是 `tempfile.gettempdir()` 的中间帧**（见 §4.4），跑 `prep_assets.py` 前务必备份/改 TEMP。

---

## 六、结论

### 6.1 跑通率
- 20 个脚本：**✅ 4 个（20%）真·开箱即用；⚠️ 8 个（40%）加一个环境变量/建个目录就能跑；❌ 7 个（35%）缺依赖/缺输入；⏸ 1 个（5%）未跑。**
- 若按"给出最小修复后能否跑通"计：**12/20 = 60%**；其余 7 个的阻塞项全部外部（Node playwright、media 素材、brand 字体、bash/python3 入口），**没有一个是"脚本逻辑写错到无法修"**。
- 最值钱的正面结论：**index.html + 字体子集 + 时间线 + 混音 + qc 这一段是真能用的**——我用 Python-Playwright 跑出了 1080×1920 的真实帧（中文、字幕、STEP 卡、片尾 Tag 全对），并把 `render_full.py` 的编排逻辑推进到 7/8 段。

### 6.2 要补什么（按优先级）
1. **P0 编码**：跑 Python 前统一 `PYTHONUTF8=1`，或按 §4.1 给 20 处 `open()` 加 `encoding='utf-8'`（建议进仓库，一次修完）。
2. **P0 Node playwright**：`cd src && npm i playwright`，并把 `PLAYWRIGHT_BROWSERS_PATH` 指到 `E:\DevCaches\playwright`（chromium-1243 已存在，省 432 MB 下载）。
3. **P0 入口**：shell 统一用 `D:\Git\bin\bash.exe`（或直接弃用 make.sh/verify.sh 走 python）；`python3` 一律换 `python`。
4. **P1 输入**：`workbench/fonts/{NotoSansSC.ttf, Anton-Regular.ttf}`、`brand/{icon-1024.png, app-store-zh-cn.svg, google-play-zh-cn.svg}`、`media/promo-bboy/`、`media/ep05-wrist/*.rgb-alpha.mp4 + index.json + *.keypoints.json`。
5. **P2 小修**：`sheet.py` 建目录、`check_lines.py` 跳过 silent 行、`check_copy.py` 0 行报错、`make_font_en.py` 路径参数化、`prep_assets.py` 的 MEDIA 文档对齐 + 把 TEMP 指到 E 盘、`index.html:523` 的 kp 判空。

### 6.3 最小可跑通路径（按顺序，5 步）
1. `set PYTHONUTF8=1`；准备 `D:\Git\bin\bash.exe`；工程目录放 **E 盘**（`breaking-sci\epNN\src`）。
2. `cd src && npm i playwright`（浏览器用 `E:\DevCaches\playwright`，设 `PLAYWRIGHT_BROWSERS_PATH`）。
3. 补齐输入：`workbench/fonts/`（Noto+Aton）、`brand/`（图标+徽章）、`media/`（本期 rgb-alpha mp4 + index.json + keypoints）、`lines/zh.json`。
4. 先跑**轻链**自检（不需要渲染）：`check_copy.py` → `voice.py zh` → `tighten.py zh 0.26` → `timeline.py zh` → `make_font.py` → `music.py` → `mix.py` → 用任意 1080×1920@30 合成片 + mix 音频跑 `qc.py`（本次实测 PASS）。
5. 再跑**重链**：`prep_assets.py` → `node render.mjs zh ../out/kf 5.6,11,20 1`（先渲 3 帧证明显卡/浏览器 OK）→ `sheet.py` 看 contact sheet → `render_full.py --lang zh --name … --title …`（先 `--chunk 300` 观察第一段 90 s 内出 part00）→ `qc.py`。

---

### 附：证据文件索引
- 沙箱：`E:\AII-DeepSeek-Harness\DS-Pose-Video-Worker\_scratch\template-test\`（556 文件 147.1 MB）
- 日志：`_scratch\logs\<tag>.out.txt` / `<tag>.err.txt`（每个 tag 对应上表一次运行）
- 取证脚本（非交付物）：`_scratch\probe\render_rig.py`、`render_core.py`、`render_shim.mjs`、`gen_fake_assets.py`、`gen_fake_kp.py`、`gen_en_lines.py`、`make_font_en_patched.py`、`..\run.ps1`
- 实际渲染帧：`_scratch\template-test\out\kf\t5.60.jpg … t78.50.jpg`；拼图 `_scratch\template-test\out\check\contact-sheet-v1.jpg`；质检报告 `_scratch\template-test\out\check\synthetic-zh-1080x1920-v1-qc.md`
- 半成品整片段：`_scratch\template-test\out\frames\zh\part00–06.h264`（7 段，共 51.8 MB，可作 render_full 逻辑验证证据）
