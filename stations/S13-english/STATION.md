# S13-english · 英文版

类型：🤖 模型工位（翻译 + 画面字）+ ⚙️ 之后自动重跑 S06–S12（en）　确认点：否（开哥 2026-12-03 22:07 授权：「我英文也不太好，你翻译好之后自己审，审过了之后就推进制作」。发布仍要问）

> 一句话：**中文成片开哥过了才做。每句英文的 `|`+`^` 拍数和中文一模一样（画面驱动、箭头、A/B 切点就自动跟英文时间线走）；口语短句、用标准英文名；画面字逐条换、越短越好；然后 AndrewNeural 配音 → tighten 0.26 → 时间线 → 混音 → 渲染 → 质检。**

---

## 1. 目的

用同一套画面出英文版：只换口播和画面上的字，不改镜头、不改素材、不改 key。

## 2. 上下游

- 上游：S12-qc（中文成片 🛑 开哥已确认）。
- 下游：本站交件后自动重跑 S06-voice → S07-timeline → S10-render → S11-mix → S12-qc（`lang=en`），再进 S14-archive。

## 3. 输入

| 输入 | 用来 |
|---|---|
| `script.json`（中文定稿，= Hark 的 `lines/zh.json`） | 逐句翻译；拍数基准 |
| `shots.json` | 找出所有要译的画面字（section.title、overlays[].text / label、tiles.items[].label、compare.labelWrong/Right、app.cta） |
| `episode.json` | 标题、动作名（clips.exN.name）、App 名 |
| `assets/tl-zh.json` | 每句中文口播时长（speech 区间），算词数上限 |

## 4. 输出

| 输出 | 说明 |
|---|---|
| `script-en.json` | `lines[]`：key 与中文**同序同名**，`text` 带 `|` `^`，`rate`；静音 tag 原样保留 `{"key":"tag","text":"","silent":2.6}` |
| `text-en.json` | 画面字逐条中→英 + episode 英文字段（标题、动作全名/短名、App 名、徽章、署名） |
| `script-en-v<N>-lines.md` | 中英对照审稿表 + 画面字对照 + 审稿备注（Hark 的 gen_md.py 格式，留档） |
| 完整示例 | `output.example.json`（两个文件的结构都在里面） |

---

## 5. Hark 的做法（照做）

### 5.1 建英文工程（自动，模型只核对）

Hark 的做法：把 `src` 复制成 `src-en`，**排除**留档和中文配音：
```
mkdir -p src-en && tar -C src --exclude='./voice' --exclude='*-v1ph*' --exclude='*-v2pre*' --exclude='*pre.*' --exclude='*-v[0-9]*' --exclude='__pycache__' --exclude='./assets/bcam' -cf - . | tar -C src-en -xf -
```
- 中文 `src/` 一个文件都不动（EP.01–05 en 都是这样，README 第一句写「Chinese files untouched」）。
- 工作台里等价于：新建 `lang=en` 的工作区，共享 shots.json / 素材 / episode 结构。

### 5.2 写 script-en.json（模型做，最重要）

逐句做，6 条规则：

1. **key 顺序、个数与中文完全一致**。不合并句、不拆句、不加句。
2. **每句拍数相等**：把 text 按 `|` 和 `^` 切开，段数必须 = 中文。字幕切点（`|` 的个数）可以不同，但 `|`+`^` 总数一样。为什么：画面驱动（`drive` 的 b1/b3）、箭头出现时间、A→B 切点全部挂在第 n 个拍上，拍数一样，画面就自动落在同一个意思上。
   - 例（EP.05 kit，9 拍）：中文 `今天分享|三个手腕训练动作。|找一个能搭前臂的平面，|凳子、^桌子都行；|再找一个握把，|一头带点重量，|哑铃、^扫帚都可以。` → 英文 `Today, |three wrist exercises. |Find a flat surface for your forearm, |a stool ^or a table. |Then a handle |with some weight on one end, |like a dumbbell ^or a broom.` —— 「凳子 ^桌子」两个小窗分别在 stool / table 两个词上弹出。
   - 例（EP.01 cause）：中文的 `^` 在「后面的臀部」前，英文改成 `|`，让 "Your glutes barely work," 作为一整句上屏 —— **改的是切点类型，拍数没变**。
3. **标记前留空格**：`word |next`、`word ^next`。不能 `word|next`（检查器报 NOSPACE）。
4. **语速 rate 每句写**：讲解句 `+8%`；甩卖腔的叫卖句（joke/sell/pitch/bogo/outro）`+16%`；有口播的 tag `+22%`；静音 tag 不写 rate。
   - EP.03/04 en：叫卖 +16%、讲解 +8%（对应中文 +22% / +12%）。EP.05 en：没有叫卖句，全部 +8%。EP.01/02 en：每句不加，只有 tag +22%（早期做法，之后统一按上面写）。
5. **标准英文名，方向词只当提示**（开哥 2026-12-06 对中文的同一条规定）：动作名 Dumbbell Pronation / Dumbbell Supination / Dumbbell Wrist Lever；「往左倒/往右倒/往前压」只出现在怎么做的句子里（"Slowly tip it to the left"）和画面方向提示（"← Tip left" / "Tip right →" / "Press ↘"）。
6. **口语、短句，不翻成说明书**；禁词英文表同样适用（见 9.1）。

术语表（EP.01–05 已定，照用，别另译）：

| 中文 | 英文 | 出处 |
|---|---|---|
| 开胯（bboy 说法，不说横叉/一字马） | hip opening | EP.02 |
| 被动 / 主动柔韧性 | passive / active flexibility | EP.02 |
| 髋外展肌 / 髋屈肌 | hip abductors / hip flexors | EP.01/02 |
| 等长收缩 | isometric contraction（卡片上拆 Isometric 大字 + contraction） | EP.02 |
| 找不到腰（EP.01 breaking 黑话） | can't find your hips（结尾大字 NO HIPS） | EP.01 |
| 腰（EP.03，手放的下背） | lower back | EP.03 |
| 腰没劲 | weak core | EP.01 |
| 臀肌失忆 / 发力链 | glute amnesia / power chain | EP.03 |
| 托马斯 / 定格 / 倒立 | Thomas flare / Freeze / Handstand | EP.01/05 |
| 世界最伟大的拉伸 | the World's Greatest Stretch | EP.04 |
| 胸椎旋转 | thoracic rotation（节点标签 T-spine） | EP.04 |
| 单头哑铃内旋 / 外旋 / 前压抬起 | Dumbbell Pronation / Supination / Wrist Lever | EP.05 |
| 本钱 | your biggest asset（印章 ASSET） | EP.05 |
| 手腕 App / FlareLab | Wrist Trainer / FlareLab | EP.05 / EP.03 |
| 腰酸背痛 | a stiff back（不出现 pain/ache） | EP.03 |

### 5.3 词数与时长（模型写稿时就数）

- AndrewNeural 实际语速 3.1–3.7 词/秒，英文成片比中文短 5–12 %（见下表）。
- 硬上限：全稿词数 ≤ 中文口播总时长 × 3.6；英文时间线 ≤ 中文时间线，且 ≤ 90 s。
- 软提醒：单句词数 > 该句中文口播秒数 × 2.7 × 1.12 → 标 LONG，**只提醒不退回**（EP.03/05 en 大部分句都是 LONG，成片照样比中文短，都已交付）。

| 期 | 英文词数 | 中文口播 | 词/中文秒 | 英/中时长 | 成片 |
|---|---|---|---|---|---|
| EP.01 | 184 | 66.9 s | 2.75 | 0.894 | 70.97 s / 2129 帧 |
| EP.02 | 240 | 83.5 s | 2.87 | 0.877 | 76.27 s / 2288 帧 |
| EP.03 | 252 | 81.6 s | 3.09 | 0.893 | 75.63 s / 2269 帧 |
| EP.04 | 217 | 67.8 s | 3.20 | 0.946 | 66.63 s / 1999 帧 |
| EP.05 v1.1 | 233 | 66.1 s | 3.52 | 0.936 | 73.567 s / 2207 帧 |

### 5.4 写 text-en.json（画面字）

- shots.json 里每一条中文字都要有一条英文，一条不漏（检查器扫 CJK）。
- 越短越好。上限：方向提示 ≤ 2 个词 + 箭头（"Press ↘"，不要 "Press forward ↘"）；印章 1 个词（TIGHT、LAZY、NOPE、LEGIT、FREE、SIDEWAYS、OVERLOOKED、ASSET）；chip ≤ 3 个词；动作全名 ≤ 3 个词，小窗用 `short`（Pronation / Supination / Wrist Lever）。
- 宽度：字按 Montserrat 估算，chip 宽 + 字号×1.2 ≤ 900 px；页头标题 ≤ 770 px；所有字在 x 24–940 内（右边 140 px 是平台按钮）；字幕两行时最低一行在 y 1520 之上（底部 400 px 是平台 UI）。
- Hark 的做法：`en-swaps.json` = `[[中文原句, 英文句, 次数?], …]`，用 `en_template.py` 套在**每次新拷的** `../src/index.html` 上（任一条匹配次数不对就停）；工作台没有 index.html，同样内容写进 text-en.json，由镜头引擎换字。看 `examples/ep05-wrist/en-swaps.json`。
- episode 英文字段：series `BREAKING SCIENCE`、title、section、clips.exN.name / short、app.name、商店徽章换官方英文版（app-store-en.svg / google-play-en.svg）、credit `3D motion: UGK Pose-Hub`。

### 5.5 自检（模型交件前跑）

```
python3 tools/check_lines.py <src> <src-en> 2.7
```
输出每句 `beats en/zh caps en/zh words budget [BEATS/NOSPACE/BANNED/LONG]`。BEATS / NOSPACE / BANNED 必须为零；LONG 只看 5.3 的硬上限。
注意：静音 tag 没有配音，这个脚本会 `KeyError: 'tag'`（EP.05 实测）——判定时跳过 `silent` 句。

### 5.6 之后自动重跑（工具做，模型看结果）

1. 配音：`PYTHONPATH=/workspace/work/pylib env -u HTTPS_PROXY python3 voice.py en` —— en-US-AndrewNeural `+4%` / `+0Hz`，每句再用 script-en.json 的 rate。edge_tts 在 `/workspace/work/pylib`，**不在 tts-venv**。
2. `tighten.py en 0.26` → `timeline.py en` → `assets/tl-en.json`（timeline.py 的 LEAD/TAIL/MINAFTER 随工程复制过来，不改）。
3. 字体：`/workspace/work/tts-venv/bin/python make_font_en.py src-en`（Montserrat Bold/Regular OFL 子集，含 ←→↘✓✗；要 tts-venv，因为它有 brotli）。
4. 关键帧拼图（S09 en）：抽中文同一批关键时刻在英文时间线上的对应点（例 EP.05 en v1.1 24 帧：`examples/ep05-wrist/keyframes-ep05-en-v1.1.txt`），专查 5.7 的长字问题。
5. S10/S11/S12 en：同中文，成片名 `…-en-1080x1920-v1.mp4`，title `BREAKING SCIENCE EP.NN · <Title>`，−14 LUFS，`audio/en.m4a`。
6. 审稿表：`gen_md.py <episode dir> "<表头>" md-extra.json` → `script-en-v1-lines.md`。

### 5.7 英文长字常见问题（拼图必查，真实出现过）

| 问题 | 出处 | 修法 |
|---|---|---|
| 方向提示超出 x 940 | EP.05 en | 提示加宽度 clamp 进 x 24–940 |
| "Press forward ↘" 压到头（B 近景右上方空间小） | EP.05 en v1.1 试过退回 | 用 "Press ↘" |
| 印章压住 section chip | EP.05 en | 印章挪位或换短词 |
| kit 小窗名过长 | EP.05 en | 用 `clips.exN.short` |
| 侧标签压到脚 | EP.05 en | 标签上移 / 缩短（3/4 VIEW） |
| 片尾署名行在 y 1530，掉进底部 400 px | EP.01/02 en | 移到 y 1262（徽标下方），只重渲片尾两段（S10 tailfix） |
| 错/对分屏两边 chip 撞在一起 | EP.02 en | chip 缩成 Passive / Active，完整术语放字幕 |
| 术语卡放不下 | EP.02 en | 拆成大字 + 小字两行（Isometric / contraction） |
| 圆环里的字溢出 | EP.02 en | 字号压到 27 px |

---

## 6. 真实例子（看 examples/，注意为什么这样）

| 文件 | 是什么 | 注意 |
|---|---|---|
| `examples/ep05-wrist/lines-zh.json` / `lines-en.json` | EP.05 中英口播 | 逐句拍数相等（hook 6/6、kit 9/9、ex3 4/4）；每句 rate +8%；tag 静音原样 |
| `examples/ep05-wrist/en-swaps.json` / `en-swaps-v1.json` | 画面字 52 条（v1.1）与上一版 53 条（v1） | v1 → v1.1 删了 "Heavy end forward" 这一条（与起始姿势「朝上」矛盾），没有覆盖旧文件 |
| `examples/ep05-wrist/episode-zh.json` / `episode-en.json` | episode 中英对照 | name/short 两套；徽章换英文官方版 |
| `examples/ep05-wrist/script-en-v1.1-lines.md`、`script-en-v1-lines.md`、`md-extra.json` | 审稿表两版 | 表头写来源版本、改了什么、配音参数；末尾 Review notes 写术语选择理由 |
| `examples/ep05-wrist/README-en-top.md` | src-en/README.md 顶部 | 每版一段：改动、只重配哪句、留档文件名、时间线时长/帧数、检查图 |
| `examples/ep02-04/ep0N-*` | EP.01–04 en 稿、中英 lines、en-swaps | EP.03/04 甩卖腔 +16% / +8% 的写法；EP.02 术语卡拆字；EP.01 改切点类型不改拍数 |
| `examples/tools/` | check_lines.py、en_template.py、gen_md.py、make_font_en.py 原文 | 工作台检查器照这几份的规则实现 |

---

## 7. 好 vs 差（真实）

| 判断 | 差 | 好（定稿） |
|---|---|---|
| 方向提示长度 | "Press forward ↘"（EP.05 en v1.1 试过，压到头） | "Press ↘" |
| 口播与起始姿势一致 | "Heavy end pointing forward"（起始是重的一头朝上，矛盾） | 删掉；ex3 "Slowly press your wrist forward and down, then lift it back up." |
| 直译 vs 英语习惯 | 转起来才圆 → "round"（EP.02 审稿时判定英文读着别扭） | "smooth and stable"（EP.02） |
| 身体部位 | 腰没劲 → "weak waist"（示意：直译） | "weak core"（EP.01，英语里这事怪 core 不怪 waist） |
| 禁词边缘 | 腰酸背痛 → "back pain"（示意：直译即踩禁词 pain） | "a stiff back"（EP.03） |
| 动作名 | 中文口播 v10「第一个，往左偏」把方向当动作名，开哥 2026-12-06 打回 → v11「单头哑铃内旋」 | "Dumbbell Pronation"，方向只做提示 "← Tip left" |
| 拍数 | 为了通顺把两拍并成一拍（示意：后面的箭头会提前一拍出现） | 拍数不变，只调切点类型（EP.01 cause） |

---

## 8. 踩过的坑

- 不要改变拍数，要逐句 `|`+`^` 与中文相等，因为画面驱动、箭头、A→B 切点都按第 n 拍走（EP.05 en 一轮过就靠这个）。
- 不要在旧的 src-en/index.html 上再套一次 swaps，要每次从 `../src/index.html` 新拷一份再套，因为中文画面改过（EP.05 v2.2 节奏），旧英文文件会丢改动、替换会对不上。
- 不要用 tts-venv 跑 voice.py，要 `PYTHONPATH=/workspace/work/pylib`，因为 edge_tts 装在那里；反过来 make_font_en.py 要用 tts-venv（有 brotli）（EP.05）。
- 不要把 2.7 词/秒当硬线退稿，要用 5.3 的硬上限，因为 EP.03/05 en 大部分句「LONG」但成片比中文短 6–11 %，都已交付。
- 不要让 check_lines.py 的 `KeyError: 'tag'` 卡住，静音 tag 跳过（EP.05）。
- 不要拷 src 时带上占位图，要排除 `assets/bcam`，因为 EP.05 src-en 里还留着 6 张占位样帧（中文分支版已去掉）。
- 不要新造术语，要用 5.2 术语表，因为同系列前后要一致（EP.01–04 共用一份）。

---

## 9. 合格标准

### 9.1 机器检查（给 `checks/S13-english.js`）

| id | 判定规则 | 阈值 | fix |
|---|---|---|---|
| `keys` | script-en.json 的 key 列表 = script.json 的 key 列表（同序） | 完全相等 | 补/删/调序 |
| `beats` | 每句 `len(re.split('[|^]', text))` 相等（silent 句跳过） | 逐句相等 | 调切点，不改拍数 |
| `nospace` | 正则 `\S[|^]\S` 不出现 | 0 处 | 标记前加空格 |
| `rate` | 非 silent 句都有 rate，取值 ∈ {+8%, +16%, +22%} | 全有 | 按 5.2 第 4 条补 |
| `silent-tag` | tag 句 = `{"text":"","silent":<同中文>}` | 相等 | 原样拷 |
| `words-total` | 全稿词数 ≤ 中文 tl speech 总秒数 × 3.6 | ≤ | 删词（先删修饰语，不删拍） |
| `words-line`（提醒） | 单句词数 > 中文该句秒数 × 2.7 × 1.12 → warn | 不退回 | 看能否缩 |
| `banned-en` | `\b(medical|medicine|treat\w*|cure\w*|therap\w*|injur\w*|rehab\w*|reliev\w*|relief|pain\w*|heal\w*|prevent\w*|diagnos\w*|doctor|recover\w*)\b`（i），扫 script-en + text-en + episode 英文字段 | 0 | 换说法（stiff、sleepy、warm-up） |
| `cjk-left` | text-en.json 的 en 值、script-en、episode 英文字段里 `[\u4e00-\u9fff]` | 0 | 补译 |
| `text-coverage` | shots.json 中每条含中文的文字字段在 text-en.json 有对应条目 | 缺 0 | 补 |
| `text-short` | 方向提示 ≤ 2 词（不计箭头），印章 ≤ 1 词，chip ≤ 3 词，动作 short ≤ 2 词 | 全满足 | 缩短 |
| `text-width` | 估算宽度：chip (字宽+字号×1.2) ≤ 900 px；标题 ≤ 770 px | 全满足 | 缩短或缩字号 |
| `duration`（重跑后） | tl-en.duration ≤ tl-zh.duration 且 ≤ 90 s | ≤ | 删词 |

### 9.2 自审清单（交件前逐条打勾）

- [ ] 读一遍英文口播：像 bboy 教练在说话，不像说明书；没有一句是中文语序硬翻。
- [ ] 每个动作名是标准英文名；方向词只在怎么做的句子和箭头提示里。
- [ ] 描述姿势的短语与画面起始姿势一致（例：heavy end up）。
- [ ] 术语全部来自 5.2 表；新术语写进 handoff.notes 让 Hark 补表。
- [ ] 审稿表 `script-en-v<N>-lines.md` 的 Review notes 写了每个非直译的理由。

## 10. 退回条件

- `keys` / `beats` / `banned-en` / `cjk-left` / `text-coverage` 任一不过 → 本站重做。
- 中文成片开哥还没确认就开做 → 本站作废（中文改了英文全要跟着改）。
- 发现中文稿本身有问题（例：口播与起始姿势矛盾）→ 不在英文里偷偷改，`upstreamIssue: {station: "S02-script", what: "…"}`（EP.05「重的一头朝前」就是先改中文 v12、再改英文 v1.1）。

## 11. 交接

`handoff.json`：`{notes, questions[≤3], upstreamIssue}`。notes 写：中英对照表路径、拍数全等（n/n 句）、词数 / 上限、新术语（如有）。重跑完成后补一行 en 成片读数（同 S12 格式）。

## 12. 结构变更

- `output.example.json` 改为两个文件的完整示例：顶层 `"script-en.json"`（原来的 `lines` 结构，加 `rate`、`silent`）和 `"text-en.json"`（新：`texts[]` 逐条画面字 + `episode` 英文字段）。
- 「词数预算 2.7 词/秒」从硬检查改为提醒；新增硬检查 `words-total`（中文口播秒数 × 3.6）和重跑后的 `duration`。依据：EP.01–05 en 实测 2.75–3.52 词/中文秒，全部已交付。`station.json.checks` 需同步。
