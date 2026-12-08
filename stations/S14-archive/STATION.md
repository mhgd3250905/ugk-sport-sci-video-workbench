# S14-archive · 交付归档

类型：⚙️ 自动工位（工作台执行 git；模型核对清单、写 README 一节和提交说明）　确认点：否

> 一句话：**本地每一版都留着（改名加版本号，从不覆盖）；定稿工程 + 定稿混音推到 3D-Pose-Hub 的固定分支 `video/breaking-sci`，目录 `breaking-sci/epNN-<slug>/{src,src-en,media,audio}`，mp4 一个都不进分支，README 渲染表加一节，本机渲染机照表出片。** 只追加提交，不合 main、不切指针、不打 tag、不 force push。

---

## 1. 目的

两件事：
1. **版本留档**：让任何一版（口播、配音、时间线、画面、混音、成片）都能找回来、对得上。
2. **交接分支**：把能直接出片的工程放到渲染机能拉到的固定位置，并写清这一轮要出哪几条、多少帧、叫什么名字、怎么自检。

## 2. 上下游

- 上游：S12-qc（中文成片开哥确认）；有英文版时还有 S13→S12(en)。
- 下游：无（本机渲染机按 README 渲染表出片，回报本机路径）。

## 3. 输入

| 输入 | 要求 |
|---|---|
| 本期工程 `src/`（及 `src-en/`） | S12 通过的那一版 |
| `audio/zh.m4a`（及 `audio/en.m4a`） | S11 输出，与工程里 `assets/tl-<lang>.json` 同一版时间线 |
| `media/`：`index.json`、`index-delivered.json`、`*.keypoints.json`、`clips-overview.jpg`、`contact-sheet-*.jpg` | S05 导入记录 + S09 拼图 |
| S10/S11/S12 读数 | 帧数、时长、LUFS、自检抽帧时间点 |

## 4. 输出

| 输出 | 说明 |
|---|---|
| 分支提交 | `video/breaking-sci` 上新增 1 个提交，40 位 SHA |
| `archive.json` | 本站记录（结构见 `output.example.json`）：分支、SHA、推了哪些目录、每条待渲染的帧数/输出名、本地留档清单 |
| `breaking-sci/README.md` 新的一节 | 本轮任务表 + 改动 + 命令 + 自检抽帧 + 交付要求 |

---

## 5. Hark 的做法（照做）

### 5.1 本地留档（每一站改东西之前就要做，这里核对一遍）

规则：**改之前先复制成 `-v<旧版>`，再改原名文件。** 原名文件永远是当前版。被否的稿改名 `*.rejected.md` / 移进 `void/`。

EP.05 本地真实留档（`examples/ep05-local-versions.txt`）：

| 类 | 当前版 | 留档 |
|---|---|---|
| 口播稿 | `script-v12.txt` | `script-v10.txt`、`script-v11.txt` |
| 英文稿 | `script-en-v1.1-lines.md` | `script-en-v1-lines.md` |
| 口播 lines | `src/lines/zh.json` | `zh-v10.json`、`zh-v11.json` |
| 配音 | `src/voice/zh/`、`zh-raw/` | `voice/zh-v10/`、`zh-v11/`、`zh-raw-v10/`、`zh-raw-v11/` |
| 时间线 | `assets/tl-zh.json` | `tl-zh-v10.json` 等 |
| 画面 | `index.html`、`episode.json` | `index-v1ph.html`、`index-v2pre11.html`、`index-v2.1pre.html`、`index-v2.2pre.html` 及同名 episode/README/storyboard |
| 混音 | `out/mix-zh.wav`、`music-zh.wav`、`zh.m4a` | `mix-zh-v10.wav`、`mix-zh-v2.1.wav`、`music-zh-v*.wav`、`en-v1.m4a` |
| 成片 | 名字自带版本 | `…-zh-540x960-preview-placeholder.mp4`、`-preview-v2.mp4`、`-preview-v2.1.mp4` 全留 |

成片名：`breaking-sci-epNN-<slug>-<zh|en>-1080x1920-v<版本>.mp4`，同名已存在就升版本号。每次改动在 `src/README.md` **顶部**加一段：CST 时间、谁要求、改了什么、只重配了哪几句、新时长/帧数、留档文件名、检查图路径（看 EP.05 src/README.md 顶部四段）。

### 5.2 推分支（Hark 沙盒真实做法；本机同理）

```bash
cd <3D-Pose-Hub 克隆>                       # 沙盒是 /workspace/work/pose-hub
git fetch origin video/breaking-sci
WT=/tmp/vbs-$(date +%s); git worktree add --detach $WT origin/video/breaking-sci
D=$WT/breaking-sci/ep05-wrist; mkdir -p $D/audio $D/media
# 1) 工程：只拷当前版，留档全部排除
rsync -a --delete \
  --exclude='__pycache__' --exclude='slots-src' --exclude='assets/bcam' \
  --exclude='*-v[0-9]*' --exclude='*pre.*' --exclude='*pre[0-9]*.*' --exclude='*-v1ph*' --exclude='*.rejected.*' \
  --exclude='voice/*-v[0-9]*' --exclude='voice/*-raw-v[0-9]*' \
  <本地>/ep05-wrist/src/ $D/src/
rsync -a --delete （同上排除） <本地>/ep05-wrist/src-en/ $D/src-en/
# 2) 素材说明：不拷 mp4
cp <素材目录>/{index.json,index-delivered.json,*.keypoints.json} $D/media/
cp <本地>/out/check/{clips-overview.jpg,contact-sheet-<版本>.jpg} $D/media/   # 有就拷
# 写 $D/media/README.md（见 5.4）
# 3) 定稿音频
cp <本地>/out/zh.m4a $D/audio/zh.m4a; cp <本地>/out/en.m4a $D/audio/en.m4a
# 4) README 加一节（见 5.3）
# 5) 提交、推送
cd $WT && git add -A breaking-sci
git -c user.name=uuugk2 -c user.email=uuugk2@users.noreply.github.com commit -m "<提交说明，见 5.5>"
git push origin HEAD:video/breaking-sci          # 不加 -f
git rev-parse HEAD                               # 40 位 SHA 写进 archive.json
cd - && git worktree remove $WT
```
要点：
- 用 **detached worktree**，不在别人的工作目录里切分支。本机 `E:/AII-3D/3D-Pose-Hub` 主目录是 Anti-Win-PoseHub 在用的（分支 codex/default-human-polish-20261110），Codex-3D-PoseHub 用独立工作树；你也要用自己的临时 worktree。
- 每次推送 = 1 个提交，只追加。push 被拒（别人先推了）→ `git fetch` 后在新的 `origin/video/breaking-sci` 上重做 worktree 再提交，**不 rebase 别人的提交、不 force**。
- 进分支的 `src/` 里有当前版 `voice/<lang>/` 和 `voice/<lang>-raw/`（渲染不需要，但重配某句时要用）、`assets/pose/<id>/NNN.webp`（已抽帧素材）、`assets/kp-*.json`、`pose.json`、`tl-<lang>.json`、字体子集、`brand/`；**没有** `voice/zh-v10` 这类留档、`index-v*.html`、`assets/bcam` 占位图、`slots-src`。
- 体积参考（分支实测）：EP.01 66.9 MB、EP.02 73.6 MB、EP.03 66.2 MB、EP.04 42.3 MB、EP.05 84.2 MB（3185 个文件，大头是 assets/pose 的 webp）。单期 > 120 MB → 多半混进了 mp4 或留档，先查。

### 5.3 README 渲染表（每轮一节，加在旧节后面，旧节不删）

照 EP.05 这一节写（`examples/branch-README.md` 原文）：
```markdown
## 本轮任务（2026-12-07）：EP.05 zh v2.2 + en v1.1 重渲（取代 zh v2.1 / en v1，旧两条不用再出）
改动：ex3 口播删「重的一头朝前」…只重配这一句；… 音频 `audio/zh.m4a`、`audio/en.m4a` 已更新（直接用）。

| 期 | 语言 | 工程 | 帧数 | 时长 | 音频 | 输出文件名 |
|---|---|---|---|---|---|---|
| EP.05 | zh v2.2 | ep05-wrist/src | 2358 | 78.60 s | audio/zh.m4a（−14.4 LUFS） | breaking-sci-ep05-wrist-zh-1080x1920-v2.2.mp4 |
| EP.05 | en v1.1 | ep05-wrist/src-en | 2207 | 73.57 s | audio/en.m4a（−14.0 LUFS） | breaking-sci-ep05-wrist-en-1080x1920-v1.1.mp4 |

命令同上两节（`node render.mjs zh <帧目录> range:0:2358` …；编码/封装参数不变，title 不变）。
自检抽帧：
- zh：41.4 s（内旋「往左倒 ←」弧箭头向左）、51.9 s（ex3 A→B 切点…）、54.5 s（前压「往前压 ↘」弧箭头右下）、78.0 s（片尾 tag）。
- en：37.8 s / 48.1 s / 50.3 s / 72.8 s。
```
必须有的 6 样：
1. 标题：日期 + 期号 + 语言版本；取代旧条时写「取代 …，旧的不用再出」。
2. 改动一段（为什么重渲）。
3. 表格 7 列：期 / 语言 / 工程 / 帧数 / 时长 / 音频（含 LUFS）/ 输出文件名。帧数 = round(duration×30)，必须和工程里的 tl 对上。
4. 命令：`node render.mjs <lang> <帧目录> range:0:<帧数>` → 编码（1080×1920 30 fps libx264 medium crf 18 bf 0 yuv420p bt709 tv high 4.1）→ 封装（视频 copy + `../audio/<lang>.m4a` copy，`-movflags +faststart`，title）。
5. 已知正常的报错写明：「控制台 5 条 404（kp-frog/handstand/sidehold/thomas.json、slots.json）是正常的」。
6. 自检抽帧：每条 3–4 个关键时刻（写清画面上该看到什么）+ 片尾 tag。

文件末尾的「渲染方法」「交付」两节是固定的，不改：交付 = 回报每条的本机绝对路径、帧数、时长、文件大小、SHA-256 + 1 张 4 帧 contact sheet；不上传、不合并、不发布。

### 5.4 media/README.md（每期一份）

写清：素材来源分支 @ 40 位 SHA 和目录（例 `codex/vid-ep05-wrist @ fd841453… deliver/ep05-wrist/`）、规格（720×1440 30 fps 上 RGB 下 alpha）、**mp4 不在本分支**以及出片为什么不需要（assets/pose 已抽帧）、要重新 prep 时怎么取（`git archive origin/codex/vid-ep05-wrist deliver/ep05-wrist`）、交付文件名 → 工程 id 的改名表（`intro-thomas-A.*` → `hook-flare`、`<id>.kp.json` → `<id>.keypoints.json`）、沿用前几期的素材。原文看 `examples/ep05-media-README.md`。

### 5.5 提交说明格式

`Breaking 科普 EP.NN <短题> <lang 版本>[ + <lang 版本>]：<改了什么，一两句>；<lang> <时长> s / <帧数> 帧 <LUFS> LUFS[，…]，待本机出 1080 成片`
真实（`examples/branch-log.txt`）：
- `Breaking 科普 EP.05 手腕训练 zh v2.2 + en v1.1：ex3 删「重的一头朝前」改「手腕慢慢往前压下去」（只重配 ex3），A 全景静止缩到 ~1.7–2 s、B 同帧切入即动；zh 78.600 s / 2358 帧 −14.4 LUFS，en 73.567 s / 2207 帧 −14.0 LUFS，待本机出 1080 成片`
- `Breaking 科普 EP.05 三个手腕训练动作 zh v2.1：接入渲染机素材（codex/vid-ep05-wrist @fd841453），待本机出 1080 成片`

### 5.6 渲染机交回后

渲染机回报本机路径 + 帧数 + 时长 + 大小 + SHA-256 + 4 帧拼图。核对：帧数 = 表里的数；拼图四角对称（左右各约 115 px）；关键时刻画面对。真实：渲染 1 号 2026-12-04 00:11 交中文 4 条 `F:\动作产物\breaking-sci-898dbb49-zh\`（EP.01 v3.2 2381 帧 / EP.02 v3.1 2608 / EP.03 v1.1 2540 / EP.04 v1.1 2114，各附 SHA），验收通过；2026-12-06 22:27 交 EP.05 zh v2.1 `F:\PoseHub-v3\runs\20261206_ep05-full-899953da\out\…-v2.1.mp4`（79.70 s，62.8 MB）。路径里带分支 SHA 前 8 位，能对上是哪一次提交出的片。

---

## 6. 真实例子（看 examples/，注意为什么这样）

| 文件 | 是什么 | 注意 |
|---|---|---|
| `examples/branch-README.md` | 分支 `breaking-sci/README.md` 全文（@56066a16） | 三轮任务各一节，旧节保留；末尾固定的「渲染方法」「交付」 |
| `examples/ep05-media-README.md` | EP.05 media/README.md | mp4 不进分支的理由和重新取货命令 |
| `examples/branch-log.txt` | 分支全部 6 个提交 | Hark 的 4 个都是 uuugk2 作者、一推一提交、说明带帧数和 LUFS |
| `examples/commit-c5e396e5-stat.txt` | EP.05 v2.2 那次提交改了哪些文件 | 只重配 ex3：voice 里只有 07-ex3 的 4 个文件变了；tl、index.html、README、m4a 跟着变 |
| `examples/ep05-tree-no-pose.txt` | EP.05 在分支里的文件清单（略去 assets/pose、assets/app 帧图）+ 字节数 | 照这个核对你推的东西：有 voice/zh、zh-raw，没有留档；media 里没有 mp4 |
| `examples/ep05-local-versions.txt` | EP.05 本地留档清单 | 本地什么都留，分支只放当前版 |

---

## 7. 好 vs 差

| 判断 | 差（真实） | 好 |
|---|---|---|
| mp4 进不进分支 | `ai-dancer/media/*.mp4`、`media-r2/*.mp4`（渲染 1 号 2026-12-08 以素材交付的名义直接推进了本分支，作者 mhgd3250905） | 科普各期：mp4 留在素材分支（codex/vid-ep05-wrist），本分支只放抽好的 webp + keypoints + index |
| 本机改动 | EP.04 en：渲染机在本机补了下方两个取景角，改动没进分支，中英版式从此不一致 | 渲染机要改画面 → 改动发回，Hark/工作台改工程、推新提交，再出片 |
| 推送方式 | 在别人在用的工作目录里 checkout 分支（示意：会打断 Anti/Codex 的工作） | 临时 detached worktree，推完 remove |
| 旧任务 | 改 README 旧节、删旧条（示意：渲染机对不上历史出片） | 新加一节，写「取代 …，旧两条不用再出」 |
| 留档 | 直接改 index.html，旧版没了（示意） | 先存 index-v2.2pre.html，再改 |

---

## 8. 踩过的坑

- 不要把 mp4 推进 `video/breaking-sci`，要放抽好的 `assets/pose` webp + keypoints，因为渲染不需要 mp4、分支会膨胀（EP.04 起的做法；AI 舞者那几段是例外，别学）。
- 不要把留档（`-vN`、`pre`、`v1ph`、`voice/zh-vN`）推进分支，要只推当前版，因为渲染机会拿错文件；留档在本地和 git 历史里都找得到。
- 不要把占位图推进分支，要排除 `assets/bcam`，因为 EP.05 src-en 里曾带着 6 张占位样帧（中文 src 推送时已排除）。
- 不要让渲染机的本机修改留在本机，要回推到分支，因为 EP.04 en 的下方两角没进分支，中文版只有上两角（2026-12-04）。
- 不要 force push 或 rebase 别人的提交，要在最新 origin 上重做一次提交，因为这个分支有两方（Hark 与渲染 1 号）在推。
- 不要上传云盘、发群公告、合 main、切线上指针、打 tag，因为开哥只要本机路径（2026-12-03 23:38、2026-12-04 00:24），这些都要先问。
- 不要在 README 里只写帧数不写自检点，要每条 3–4 个关键时刻 + 片尾，因为渲染机只看 README，它不知道哪一帧该是什么样。

---

## 9. 合格标准

### 9.1 机器检查（给 `checks/S14-archive.js`）

| id | 判定规则 | 阈值 | fix |
|---|---|---|---|
| `pushed` | `git ls-remote origin video/breaking-sci` 的 SHA = archive.json.sha | 相等 | 重推 |
| `append-only` | 新提交的父提交 = 推送前的 origin/video/breaking-sci | 是 | 不许 force |
| `author` | 提交作者 `uuugk2 <uuugk2@users.noreply.github.com>` | 是 | 改作者重提 |
| `layout` | 新增/改动路径全在 `breaking-sci/README.md` 或 `breaking-sci/epNN-<slug>/{src,src-en,media,audio}/` 下 | 0 个例外 | 挪位置 |
| `no-mp4` | 本期目录 `git ls-tree -r` 无 `.mp4` / `.mov` / `.wav` 结尾的文件（voice/ 下的 .wav 配音除外） | 0 个 | 删掉 |
| `no-archive-files` | 本期目录无匹配 `-v\d`、`pre\.`、`pre\d`、`v1ph`、`\.rejected\.`、`voice/[a-z]+(-raw)?-v\d`、`assets/bcam/`、`__pycache__` 的路径 | 0 个 | 按 5.2 排除重推 |
| `size` | 本期目录总大小 | ≤ 120 MB（EP.01–05 实测 42–84 MB） | 查混进来的大文件 |
| `audio` | `audio/<lang>.m4a` 存在；时长与 `src*/assets/tl-<lang>.json` duration 差 ≤ 0.05 s | 是 | 用 S11 的 m4a |
| `readme-row` | README 新一节的表里每行：帧数 = round(对应工程 tl.duration×30)；输出文件名匹配命名规则；音频列写了 LUFS | 全对 | 改表 |
| `readme-selfcheck` | 新一节每种语言至少 3 个自检时间点 + 1 个 tag 时间点 | ≥ 4 | 补 |
| `media-readme` | 本期 `media/README.md` 存在，含来源分支名 + ≥ 8 位 SHA | 是 | 补写 |
| `worktree-clean` | 推完后临时 worktree 已 remove（`git worktree list` 里没有） | 是 | remove |
| `local-kept` | 本地上一版成片 / mix / tl 文件仍在（被覆盖 = fail） | 是 | 从 git 历史恢复并改名留档 |

### 9.2 自审清单

- [ ] README 新一节读一遍：渲染机只看这一节能不能出对片（帧数、音频文件、输出名、自检点都在）。
- [ ] 提交说明按 5.5 格式，带时长 / 帧数 / LUFS。
- [ ] `src/README.md` 顶部有本次改动记录。
- [ ] archive.json 写了 40 位 SHA。

## 10. 退回条件

- `pushed` / `append-only` / `no-mp4` / `no-archive-files` 任一不过 → 本站重做（新提交修正，不改历史）。
- 分支里的 tl 帧数与 S12 质检的成片帧数不同 → 推错版本，`upstreamIssue: {station: "S12-qc", what: "归档工程 tl 与质检成片不同版"}`。

## 11. 交接

`handoff.json`：`{notes, questions[≤3], upstreamIssue}`。notes 写：
`video/breaking-sci @<40 位 SHA>；breaking-sci/epNN-<slug>/（src、src-en、media、audio）；待渲染：<lang 版本> <帧数> 帧 → <输出名>（每条一行）`。
例：`video/breaking-sci @c5e396e5113d9f9c6bff397b28b2f8636635a6ca；breaking-sci/ep05-wrist/；待渲染：zh v2.2 2358 帧 → breaking-sci-ep05-wrist-zh-1080x1920-v2.2.mp4；en v1.1 2207 帧 → breaking-sci-ep05-wrist-en-1080x1920-v1.1.mp4`。

## 12. 结构变更

- 新增输出 `archive.json`（`output.example.json`）。
- 合格标准从「推送成功」1 条扩成 13 条；`station.json.checks` 需同步。
- 现有 `packages/core/src/archive.js` 做的是「本地打交付包 deliver/<ep>-<lang>-<时间>/ + manifest sha256 + 平台规格」，不推分支。本卡定义的是推 `video/breaking-sci`；本地交付包可以保留为 5.1 留档的一部分，但不能代替推分支。
