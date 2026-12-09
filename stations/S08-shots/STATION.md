# S08-shots · 画面编排

类型：🤖 模型工位　确认点：否（新镜头类型/新素材首次用时，S09 拼图给开哥看一眼）

> 这张卡是 Hark 做 EP.01–EP.05 画面的经验。你只填 `shots.json`，不写 JS/HTML。每一步照做；拿不准就照 5.8「配方库」抄最像的那个，再在 `handoff.questions` 里问。

---

## 1. 目的

把分镜（storyboard.json）变成镜头引擎能画的镜头表 `shots.json`：每个 key 选主镜头、填素材帧号、按口播节拍定时间、挂叠加层（字、圈、箭头）。
做对的标准只有一条：**观众听到哪个字，画面就正在做那个动作，箭头/圈就在那个关节上。**

## 2. 上下游

- 上游：S07-timeline（每段起止、每个节拍的秒数）、S05-import（素材帧数、sections、keypoints）、S03-storyboard（每段画面意图、用哪个素材、哪一拍发生什么）
- 下游：S09-review（按你的 shots.json 抽关键帧拼图逐帧看）

## 3. 输入

| 文件 | 你从里面读什么 |
|---|---|
| `storyboard.json` | 每个 key 的 `picture`（一句画面）、`assets`（素材 id 和 role：A 全景 / B 近景 / wrong / right）、`events`（`{beat, what}`） |
| `assets/tl-zh.json` | `scenes{key:[起,止]}`、`beats{key:[b0,b1,…]}` 秒数、`subs` 字幕。**只用来核对**，shots.json 里不写绝对秒 |
| `script.json`（或 `lines/zh.json`） | 每句口播原文。`|` 和 `^` 的位置就是节拍：句首 = b0，第 1 个 `|`/`^` 之后 = b1…… |
| `media/index.json` | 每个素材：`frames`、`fps`、`camera`（A/B）、`sections`（首静/下/停/回/尾静 的 startFrame–endFrame）、`box`（主体外框 0..1）、`keypoints` 文件 |
| `<id>.keypoints.json` | `joints`（可用关节名，**只能用这里有的**）、逐帧坐标（像素，除以 720 = 0..1） |
| `SHOTS.md` | 镜头库全文（类型与参数）。本卡第 9 节列了 SHOTS.md 还没有、但真实 EP 用过的扩展字段（⊕） |

## 4. 输出

- `shots.json`：结构见 SHOTS.md §4 + 本卡第 9 节「结构变更」。顶层：
  ```json
  { "episode": "EP.06", "lang": "zh",
    "names": { "ex-1": { "name": "俯卧撑+", "short": "俯卧撑+" } },
    "keys": [ { "key": "hook", "shots": [ … ] }, … ] }
  ```
  - `names`：每个动作的**标准名**，一处定义。所有标题、小窗名、大字、段落条都写 `@name`（本 key 的名）或 `@name:ex-2`（别的 key），不要把名字抄成字面量。英文版 S13 只换这里。
  - key 用 S02 定的那组，一个不改；`tag` 不写（片尾固定）。
- `handoff.json`（见第 8 节）。
- 完整示例：`output.example.json`（EP.05 ex1 + dose，检查器 0 FAIL）。整期示例：`examples/ep05-wrist/shots.json`。

---

## 5. 做法

### 5.1 开工前：先给每个 key 做一张节拍表（写在草稿里，不交）

对每个 key，从 script 和 tl-zh.json 抄出：

| 拍 | 秒 | 这一拍的字 | storyboard event |
|---|---|---|---|
| b0 | 37.75→38.05 | 第一个， | — |
| b1 | 38.70 | 单头哑铃内旋。 | 名字大字 |
| b2 | 40.17 | 慢慢往左倒下去， | 切近景开始倒 |
| b3 | 41.67 | 再回来。 | 到底、回正 |

（这是 EP.05 ex1 的真表，场景 37.752–43.922。）
后面所有时间都写成 `bN±秒`、`start±秒`、`end−秒`。**不写绝对秒**——英文版换了时间线，同一份 shots.json 自动跟上（EP.05 en 就是这样一轮过的）。

### 5.2 每个 key 选主镜头（照这张表选，不要自创）

| storyboard 里的画面 | 主镜头 | 抄哪个配方 |
|---|---|---|
| 讲解一个动作怎么做（「第 N 个，<名字>。慢慢……再回来」） | `ab-cut`：A 斜前全景 → B 近景，B 按口播驱动 | 5.8.2（EP.05 ex1/ex2/ex3） |
| 讲一个动作的多个步骤（跟练 13 步） | 多个 `clip` 共用**同一组** drive keys，按拍换机位 | 5.8.3（EP.04 demo） |
| 错误 vs 正确 | 先 `clip` 停在定格 + 「⚠ 注意」≤2 s，再 `compare` | 5.8.4（EP.04 wrong / EP.03 wrong） |
| 节奏/剂量（慢下 2 秒、停半秒……） | `clip` + `play.mode:"sections"`（真实速度一轮）+ `tempo` | 5.8.5（EP.05 dose） |
| 起始姿势、一句话走完一个推镜 | `clip` + 线性 drive 从第 0 帧到最后一帧 | 5.8.6（EP.05 setup） |
| 原因/机制（撑地时前臂锁住） | `clip` 慢放（线性 drive 一小段）+ `muscle` | 5.8.7（EP.05 load） |
| 钩子、片尾、氛围 | `clip` + `loop`；要强调时用 `speedKeys` 降速，**不定帧** | 5.8.1（EP.05 hook / outro） |
| 并列几个动作或道具 | `tiles`（2–4 格，每格都是循环动画） | 5.8.8（EP.05 kit） |
| 段落开头标题 | `section` ≤1.2 s，后面紧跟有素材的镜头 | 5.8.9（EP.01 ex1 改法） |
| 引导 App | `app` | 5.8.10（EP.05 app） |

每个 key 的主镜头按时间首尾相接：第一个 `from:"start"`，上一个的 `to` = 下一个的 `from`，最后一个 `to:"end"`。

### 5.3 填帧号：只从 media/index.json 的 sections 和 keypoints 读，不估

EP.05 渲染机交付的讲解型动作，165 帧，sections 如下（素材单就是这样规定的：首静 0.5 / 下 2 / 停 0.5 / 回 2 / 尾静 0.5 s）。别的素材一律以它自己的 index.json 为准：

| sections 原名 | SHOTS 里叫 | 帧（30 fps 源帧） | 秒 |
|---|---|---|---|
| 首静 | still-in | 0–14 | 0.5 |
| 下 | down | 15–74 | 2.0 |
| 停 | hold | 75–89 | 0.5 |
| 回 | up | 90–149 | 2.0 |
| 尾静 | still-out | 150–164 | 0.5 |

- A 全景停的「起始静止帧」= 首静中间：`restFrame: 8`。
- B 开始动 = 下.startFrame = 15；到底 = 停.startFrame = 75；停完 = 回.startFrame = 90；回正 = 尾静.startFrame = 150。
- 错/对、跟练这类素材没有统一 sections 时，看 index.json 给的相位（EP.04 r6：P2 i0 | P3 i30 | P4 定格 i78–123，定格读 **i99**；EP.03 r4：起身 0–18 | 前倾 18–45 | 定格 45–105 | 回正 105–132，点读 **f75**）。**同一个动作换一批素材，帧号会变**（EP.04 r5 的 P4 是 205，r6 是 99），每次都重读。
- 帧号永远是 **30 fps 源帧号**，0 ≤ 帧 ≤ frames−1。引擎自己换算抽帧步长（step 2/3）。

### 5.4 定时间：照公式算，不凭感觉

| 要定的时间 | 公式（Hark 定稿用的） | 来源 |
|---|---|---|
| ab-cut 切点 `cut` | `min(b下压 − 0.15, max(start + 1.5, b名字 + 0.8))`。EP.05 三个动作算出来都是 `b1+0.8`（A 停 1.70–1.77 s） | EP.05 v2.2 |
| B 第一键 | `cut + 0.2` → 帧 15（切入 0.2 s 后开始动） | EP.05 v2.2 |
| B 到底 | `b再回来 − 0.1` → 帧 75 | EP.05 |
| B 停完 | `b再回来 + 0.25` → 帧 90 | EP.05 |
| B 回正 | `b再回来 + 2.0`（且 ≤ `end − 0.1`）→ 帧 150。要 S07 在「再回来」后留 ≥2.25 s（MINAFTER） | EP.05 |
| 名字大字 `title @name` | `at: b名字`，`until: cut + 0.6`（跨过切点再停 0.3 s 淡出，不压近景） | EP.05 v2.2 |
| 手腕圈 `ring` | `at: cut + 0.2`（跟 B 开始动同时） | EP.05 |
| 方向弧 `arc-arrow` | `at: b再回来 − 0.8`，弧在 `b再回来 − 0.1` 画满，`until: b再回来 + 0.8` | EP.05 dirArrow |
| 「再回来」chip | `at: b再回来`，到段尾 | EP.05 |
| compare「对」半边 | drive `[[b对, 起帧], [b对 + 1.1, 定格帧]]` | EP.04 wrong |
| compare「错」半边 | drive `[[b错, 起帧], [b错 + 1.0, 定格帧]]` | EP.04 wrong |
| 定格后的叠加线/弧/章 | `at: 该半边最后一个 drive key 的时间 − 0.1 ~ +0`，点取定格帧（`frame`） | EP.03（b1+0.8，前倾 0.9 s）/ EP.04（b1+1.1） |
| dose 真实速度一轮 | `play.mode:"sections"`, `order:[down,hold,up]`, `at: b0`（= 线性 drive `[[b0,15],[b0+2,75],[b0+2.5,90],[b0+4.5,150]]`）。要 S07 在 b0 后留 ≥4.75 s | EP.05 dose |
| 推镜素材拉满一句 | 线性 drive `[["start",0],["b最后+0.3", 最后一帧]]`（让特写落在最后那拍） | EP.05 setup |
| 慢放 | 线性 drive，帧跨度 ÷ 时长 ≈ 原速 0.3–0.5×（EP.05 load：源帧 30→52 用了 b2−0.05→b4−0.05 = 2.47 s，≈0.3×） | EP.05 load |
| 每个关键词 chip | `at: 它那一拍`，`until: 下一拍`（一拍一个，不堆） | 全部 EP |

静止规则：**任何一段画面不动（hold、A 全景、drive 两键同帧、首键之前、末键之后）都 ≤ 2.0 s**。唯一例外：`compare` 的讲解定格可以停更久，但每 ≤2 s 必须有一个新叠加出现（EP.03 这样做，开哥「挺好的」一轮通过；EP.04 同法出片）。

### 5.5 定位置：用预设 + scale/dy，按素材 box 算

屏幕上人物的上下边 = `y + (box_y − 0.5) × s`，其中 `s = 980 × scale`，`y = 905 + dy`（`full` 预设）。box 贴边（< 0.02 或 > 0.98）的那条边引擎会做 20 % 渐隐，可见边缘往里收 `0.2 × s`。
目标：人物在 **y ≈ 600–1270**（字幕从 1272 起）。超出 560–1290 检查器判 FAIL；600–1270 之外 WARN，S09 重点看。

直接抄这些真实值（同类外框的素材复用旧坐标）：

| 素材类型（例） | box y | place / scale / dy | 屏幕 y |
|---|---|---|---|
| 讲解动作 A 斜前全身（t-supported-db-*-A） | .094–.941 | full / 0.78 / +25 | 621–1266 |
| 讲解动作 B 近景（*-B，贴边） | .000–.998 | full / 0.80 / +35 | 705–1173（渐隐后） |
| dose 近景（下方留节奏条 y1150–1214） | .000–.998 | full / 0.685 / −85 | 618–1020 |
| Air Flare q34（af-q34） | .081–.916 | full / 0.80 / +30 | 606–1261 |
| 世界最伟大拉伸 q34（wgs-q34） | .053–.944 | full / 0.755 / +35 | 609–1269 |
| 世界最伟大拉伸 侧面（wgs-side） | .142–.853 | full / 0.816 / +45 | 664–1232 |
| compare 侧面一对（wgs-wrong/right） | .143–.842 | left·right / — / +55 | 764–1155 |
| compare 坐姿一对（fig4-wrong/right） | .055–.944 | left·right / — / +70 | 726–1223 |
| EP.01 拉伸动作（s-kneel-hipflex，宽画框） | .186–.814 | full / 1.0 / 0 | 597–1213 |

新素材没有现成值时：`scale = 650 / ((y1 − y0) × 980)`（人物高约 650 px），`dy` 让人物中心落在 y≈935。算完用 5.7 的检查器跑一遍位置。
**不要直接用 full 默认 980 宽**：EP.05 A 素材在 980 宽时人物 y 507–1337，压进字幕区（见 `examples/ep05-wrist/check-bad-v2.1-ex3.txt`）。

固定位置（引擎画，你不用填坐标，但要知道会不会撞）：段落条 `pos:"section"` 左上 (100,400)；`pos:"top"` chip 中心 y545；大字 title y580；机位小字 `view` 右下 (960,1250)；字幕 y≥1272；右侧 x>940 不放字。

### 5.6 挂叠加层

1. **点只从 keypoints 来**。`joint` 只能写该素材 keypoints 文件 `joints` 里有的名字（EP.05 B 素材只有 `rightWrist` / `dumbbellHeadCenter` / `dumbbellGrip`）。引擎另外认 3 个推算点：`chest`（双肩中点→双髋中点 30 %）、`pelvis`（双髋中点）、`neck`（双肩中点），前提是素材有那 4 个基本关节。要的点素材里没有（例：头、肘）→ 不要编，写 `upstreamIssue: {station:"S04-assets", what:"<素材> 需要 <关节> 关键点"}`。
2. **动作还在动时，点跟当前帧走**（默认）；**讲解定格时，点取定格帧**：写 `"frame": 99`。
3. ab-cut 的叠加写 `"on": "A"` 或 `"on": "B"`，说明点取哪个素材；compare 写 `"on": "wrong"` / `"right"`。
4. 方向弧：讲解动作一律写 `path`：以手腕为心、穿过道具真实轨迹（`path.joint` 在 f15→f75 的位置）外侧 70 px 的弧。`dir` 必须和这条轨迹一致：铃头 f15→f75 x 变小 = `left`，变大 = `right`，往右下 = `front`。**先看 keypoints 再写 dir**（EP.05 B 机位：内旋铃头往画面左，外旋往画面右，前压往画面右下——开哥 21:14 更正过 Hark 画成左下）。
5. 叠加出现时间：照 5.4 的表。定格类叠加要等动作到位再出现，不要和动作同时开始。
6. 文字长度（中文按字数，空格不算）：title ≤10、chip ≤8、段落条 ≤16、stamp ≤5、弧箭头 label ≤6、直线箭头/肌肉 label ≤8。
7. **同时最多 2 个文字层**（title / chip / stamp / 带 label 的箭头或肌肉）。不算在内：段落条、`view` 小字、checklist、tempo、小窗名字、行标题。compare 每半边各算 2 个。超了就合并（EP.05 gap「场地」「器械」「要求低」3 个 → 「场地 · 器械」+「要求低」）或用 `until` 让上一个先走（EP.04 wrong 左半边每拍换一句）。
8. 名字：标题、小窗名、段落条里的动作名都写 `@name` / `@name:<key>`。`names.<key>.name` 必须和口播里的名字一字不差（检查器会查）。方向词（往左倒 ←）只能出现在弧箭头的 label 里，不能当名字。

### 5.7 交件前自检

1. 跑检查器（`vwb station check <项目> S08-shots`；DS 实现前可用 `examples/ref_check_shots.py`）。FAIL 必须清零；WARN 写进 `handoff.notes` 让 S09 重点看。
2. 走一遍 6.2「自审清单」。
3. 写 handoff.json（第 8 节）。

下面 5.8–5.11 是配方、例子、正反例和坑，动手前先读。

---

### 5.8 配方库（SHOTS.md 每种镜头都有真实片段对照）

每个配方：真实片段 → 为什么这样 → shots.json 片段（完整版在 examples/）。

#### 5.8.1 `clip` + `loop`（钩子 / 片尾）— EP.05 hook、outro

- 真片：hook 倒立 → 定格 → Flare 各自实速循环，一拍换一招；说到「手腕」Flare **降到 0.3× 慢放**（v1 是定帧，被换掉）。outro 托马斯循环 + 撑地手圈 + 「本钱」圆章。
- 片段（examples/ep05-wrist/shots.json `hook` 第 3 个镜头）：
  ```json
  { "type": "clip", "asset": "hook-flare", "from": "b2", "to": "end", "place": "full", "scale": 0.92, "dy": -25,
    "play": { "mode": "loop", "speedKeys": [["b5", 0.3]] },
    "overlays": [
      { "type": "chip", "text": "Flare", "at": "b2", "until": "b3", "pos": "top", "color": "coral" },
      { "type": "chip", "text": "全身的重量", "at": "b3", "until": "b4", "pos": "top", "color": "yellow" },
      { "type": "question", "at": "b4+0.1", "until": "b5" },
      { "type": "ring", "joint": "rightWrist", "at": "b5" },
      { "type": "title", "text": "手腕", "at": "b5", "pos": "mid", "color": "coral" } ] }
  ```

#### 5.8.2 `ab-cut`（讲解一个动作）— EP.05 ex1 / ex2 / ex3

- 真片：A 斜前全身停在起始静止帧 f8 + 慢推镜（6 %），1.70–1.77 s 后切 B 近景；B 从同一起始姿势 f15 开始，0.2 s 后开始倒，在「再回来」到底，停 0.35 s，约 1.75 s 回正。名字大字跨切点再停 0.3 s 淡出。到底前 0.8 s 出方向弧。
- 为什么：A 若自己实速播，切到 B 时 B 从头开始 = 相位跳（v2 踩过）；A 停 4 s 开哥嫌太静（v2.1 ex3）。
- 片段：`output.example.json` 的 `ex1`（就是 EP.05 定稿）。ex2 只换素材、`dir:"right"`、label「往右倒 →」；ex3 `dir:"front"`、label「往前压 ↘」、`labelAt:"mid"`（字放弧中段外侧，不压铃头）。

#### 5.8.3 多个 `clip` 共用一条 drive（跟练多步、换机位）— EP.04 demo

- 真片：一条曲线把源帧 0→300 分给 13 步口播，q34 和侧面两台机同帧；b3–b4、b11–b13 切侧面看腿，其余 q34。每个叠加只在自己那拍亮（`until` 下一拍）。
- 关键：4 个 clip 镜头里的 `play.keys` **一字不差**，切机位时动作不跳。
- 片段：`examples/ep04-wgs/shots.json` 的 `demo`。

#### 5.8.4 `compare`（错/对分屏）— EP.04 wrong、EP.03 wrong

- 真片 EP.04：先 `clip` q34 停在 P4（1.52 s）+「⚠ 注意」；b1「转体是胸口在转」右半「对」用 1.1 s 从 i30 转到 i99 定格；b2「不是屁股翻过去」左半「错」用 1.0 s 重放同一段；两边停 i99，之后每拍来一个叠加：胸口旋转弧（定格后 b1+1.1）、「对」章、左半「骨盆一翻 / 人就侧躺了 / 胸椎：没练到 ✗」逐拍替换、骨盆亮斑 + 旋转弧、「侧躺了」章、胸口 ✗。
- 真片 EP.03：错的那半 b1 前倾 0.9 s 到定格；对的那半**灰着停在起始帧**，到 b5「是胸口往前」才前倾；脊柱红弧在 b1+0.8 才淡入（前倾快做完）。
- 为什么：讲解型分屏不能让 5 秒循环素材自己播——观众听到「弓着背往下趴」时画面可能正在回正（EP.03 skill 原话）。
- 片段（EP.04，完整见 `examples/ep04-wgs/shots.json`）：
  ```json
  { "type": "compare", "wrong": "wgs-wrong", "right": "wgs-right", "layout": "side", "from": "b1", "to": "end",
    "placeWrong": { "dy": 55 }, "placeRight": { "dy": 55 },
    "playRight": { "mode": "drive", "keys": [["b1", 30], ["b1+1.1", 99]] }, "rightFrom": "b1",
    "playWrong": { "mode": "drive", "keys": [["b2", 30], ["b2+1.0", 99]] }, "wrongFrom": "b2", "before": "hidden",
    "overlays": [
      { "type": "stamp", "text": "对", "on": "right", "icon": "check", "at": "b1+0.35", "color": "green" },
      { "type": "arc-arrow", "joint": "chest", "on": "right", "frame": 99, "dir": "turn", "at": "b1+1.1", "color": "green" },
      { "type": "title", "text": "胸口在转", "on": "right", "pos": "low", "at": "b1+1.1", "color": "green" },
      { "type": "title", "text": "屁股翻过去 ✗", "on": "wrong", "pos": "low", "at": "b2", "until": "b3", "color": "red" } ] }
  ```
- 素材前提（不满足 → upstreamIssue S04）：错/对同机位、同帧数、逐帧对齐、只差一个部位，差异夸张到手机上一眼可见（EP.01 托马斯缩腿差异太小被嫌）。

#### 5.8.5 `clip` + `sections`（节奏一轮）— EP.05 dose

- 真片：B 近景从第一个字起按素材真实速度走一轮（下 2 / 停 0.5 / 回 2 s），下方节奏条播放头同步走。
- 片段：`output.example.json` 的 `dose`。

#### 5.8.6 `clip` + 线性 drive 拉满一句（推镜 / 起始姿势）— EP.05 setup

- 真片：setup-A 本身是推镜（全身 → 前臂特写），120 帧线性拉到「只动手腕」后 0.3 s，特写正好落在最后一拍；五个关键词一拍一个，「只动手腕」盖章在 (820,470)（默认位置压头，v2.2 挪的）。v1 是手绘侧面静图，开哥否。
- 片段：`examples/ep05-wrist/shots.json` 的 `setup`。

#### 5.8.7 `clip` 慢放 + `muscle`（讲机制）— EP.05 load

- 真片：「撑地时」Air Flare 单手撑地源帧 30→52 线性慢放（v1 是定帧 44），撑地手腕圈；「前臂肌群把它锁住」前臂亮斑 + 引线标签 +「锁住」chip；「换手时」回到实速循环（从帧 16 接相位），圈跟着撑地那只手。
- 片段：`examples/ep05-wrist/shots.json` 的 `load` 第 3、4 个镜头。

#### 5.8.8 `tiles`（并列）— EP.05 kit

- 真片：三个 B 近景小窗同时循环（依次 0.15 s 弹出），下方名字读标准名；道具（凳子/桌子/哑铃/扫帚）转台动画说到哪个才弹出，2×2，两行各一个行标题。v1 是静帧小卡 + 柱状表，开哥否。
- 已知不足：b2「找一个能搭前臂的平面」到 b3「凳子」之间 1.9 s 格子空着。新做时第一个道具放在行标题那拍出现。
- 片段：`examples/ep05-wrist/shots.json` 的 `kit`。

#### 5.8.9 `section`（段落标题卡）— EP.01 ex1（反例 → 改法）

- 真片 EP.01：「STEP 1 先拉开前侧」标题卡从段首挂到 b2，2.79 s 只有字（`examples/ep01-flare-hip/shots-bad.json`，检查器 FAIL）。
- 改法：标题卡 ≤1.2 s（写 `start+1.0`），后面马上上动作，段落名留在左上段落条（`examples/ep01-flare-hip/shots-fixed.json`）。EP.03–05 直接不用 section，只用段落条，更好。

#### 5.8.10 `app`（App 引导）— EP.05 app

- 真片：App 3D 手部动画「往下勾」「往上翘」各一拍（1.6× 速）→ 图标 → 名称 → 「跟着练 ▶」。片尾 Tag 是固定层，不在这里。
- 片段：`examples/ep05-wrist/shots.json` 的 `app`。

#### 5.8.11 叠加层对照表（每种都有真实出处）

| 叠加 | 真实片段 | shots.json 在哪 |
|---|---|---|
| `title` | EP.05 ex1「单头哑铃内旋」大字 b1→切点+0.6 | output.example.json ex1 |
| `chip` | EP.05 setup 五个关键词一拍一个 | ep05 shots.json setup |
| `stamp` | EP.05 gap「被忽略」、setup「只动手腕」、outro「本钱」圆章；EP.04「对」「侧躺了」 | ep05 gap/setup/outro，ep04 wrong |
| `ring` | EP.05 手腕圈 rightWrist（B 切入 +0.2 s）；扫帚头配重圈 broomHeadCenter | ep05 ex1、broom |
| `arc-arrow` | EP.05 内旋/外旋/前压方向弧（path 铃头 f15→f75）；EP.04 胸椎旋转弧 | ep05 ex1–3，ep04 wrong/demo |
| `line-arrow` | EP.05 hook 三支下压箭头；broom 手腕 f15→f59 滑动箭头；EP.04 右脚 f15→f50 | ep05 hook/broom，ep04 demo |
| `muscle` | EP.05 load 前臂肌群；EP.04 胸口打开、骨盆亮斑 | ep05 load，ep04 demo/wrong |
| `checklist` | EP.05 gap「力量✓ 柔韧✓ 核心✓ 手腕？」（叠在青蛙撑循环上，不是单独卡片） | ep05 gap |
| `tempo` | EP.05 dose 慢下 2 秒 / 停 / 慢回 2 秒 + 播放头 | output.example.json dose |
| `question` | EP.05 hook「最后都压在哪？」大问号 | ep05 hook |

---

### 5.9 真实例子（examples/，先看这些再动手）

| 文件 | 看什么 | 注意它为什么这样 |
|---|---|---|
| `examples/ep05-wrist/shots.json` | EP.05 全部 12 个 key 的配方 | 每个 key 的 `_why` 写了开哥意见和改动原因；`_violation` 标了原片不合现行规则的地方（broom A 停 2.75 s）和规则版写法 |
| `examples/ep05-wrist/scenes-excerpt.js` | 原 index.html 的 drive / anchor / edgeFaded / sceneEx / dirArrow / sceneDose | 引擎就是照这些画的；你填的参数最后进这些函数 |
| `examples/ep05-wrist/tl-zh.json`、`lines-zh.json` | 节拍秒数、口播原文 | 自己对一遍 ex1：b1 38.70 → 切点 39.50 |
| `examples/ep05-wrist/media-index.json`、`kp-t-supported-db-pronation-B.json` | sections 原样；keypoints 两份：`kp-raw-px-*` 是渲染机交付的像素原件，`kp-*` 是导入后 0..1（= 像素 ÷ 720） | 铃头 f15 (0.526, 0.118) = 像素 (379, 85) → f75 (0.206, 0.374) = (148, 269)：x 变小 = 往画面左 = `dir:"left"` |
| `examples/ep05-wrist/shots-bad-v2.1-ex3.json` + `check-bad-v2.1-ex3.txt` | v2.1 ex3 的问题写成 shots.json，检查器 7 FAIL | A 停 4.1 s、名字用方向词、编造 rightElbow、4 个字同屏、980 宽压字幕 |
| `examples/ep04-wgs/shots.json` + `scenes-excerpt.js` | compare 错/对、13 步跟练换机位 | 定格后才出叠加；多机位同一组 keys |
| `examples/ep03-sit-fig4/shots.json` + `scenes-excerpt.js` | compare 另一种：对的半边先灰着等 | 原片错的半边最后同屏 5 个字，这里改成逐拍替换 |
| `examples/ep01-flare-hip/shots-bad.json` / `shots-fixed.json` + `bad-excerpt.js` | 2.8 s 标题卡、定帧冒充新动作、缺素材画人偶 | 这些都是旧写法，现在全部不许 |
| `examples/ref_check_shots.py` | 检查器参考实现 | DS 写 checks/S08-shots.js 照它；四个 EP 正例都 0 FAIL |

### 5.10 好 vs 差（真实的打回 → 定稿）

| 判断 | 差（被打回 / 改掉的） | 好（定稿） |
|---|---|---|
| A 全景停多久 | EP.05 v2.1 ex3：A 静止 + 推镜 ≈4.1 s；Hark 问开哥「全景静止约 4 秒嫌不嫌长」，开哥「你来安排优化」 | v2.2：切点 `b1+0.8`，A 停 1.77 s，B 切入 0.2 s 后就动 |
| A 切 B 的相位 | EP.05 v2：A 实速播到一半切 B，B 从头再做一遍，看着跳 | v2.2：A 停 f8，B 从 f15（同一起始姿势）开始 |
| 强调一个瞬间 | EP.05 v1：hook「手腕」托马斯定帧；load「撑地」Air Flare 定帧 44 | v2：Flare 降到 0.3× 慢放；撑地源帧 30→52 慢放 |
| 画面来源 | EP.05 v1ph：setup 手绘侧面图、gap 柱状表/清单卡片、锁头图标、米色主题——开哥 21:10「不要手绘示意图」 | v2：全部是渲染机动画按口播驱动，文字只做关键词叠加，深色主题 |
| 动作名 | EP.05 v1ph/v2：「往左倒 / 往右偏 / 往前偏」当名字 | v2.1：标准名「单头哑铃内旋」等，方向词只在弧箭头上 |
| 方向弧 | EP.05 v1ph：手腕上方固定半径 r300 弧，手调角度；前压画成左下 | v2.2：以手腕为心、穿过铃头 kp f15→f75 外侧 70 px；前压右下（开哥 21:14 更正） |
| 错/对 | EP.03 v1ph：两半都是 o-seated-fig4 自己循环，差别靠手画脊柱线 | r4：同机位一对素材按帧驱动，定格后才画线 |
| 口播与画面 | EP.05 v2.1 ex3 画面加 chip「重的一头朝前」，与 setup「重的一头朝上」矛盾 | v2.2：删句、删 chip，方向只留弧上的「往前压 ↘」 |
| 英文方向提示 | EP.05 en：「Press forward ↘」压到 B 近景里的头 | 「Press ↘」（S13 用；你写中文时也让 label 短） |
| 标题卡 | EP.01：标题卡 2.79 s 只有字 | ≤1.2 s 后马上上动作 |

### 5.11 踩过的坑

1. 不要让讲解型素材自己循环播，要按口播 drive 到 sections 帧，因为循环会在错的相位上配错的话（EP.03 skill：「口播到这句才前倾，然后停在定格」）。
2. 不要 A 全景停 > 2 s，要用 5.4 的切点公式，因为开哥嫌 4 s 太静（EP.05 v2.1 ex3）。
3. 不要 A 播着切 B，要 A `restFrame: 8`、B 第一键帧 15，因为相位会跳（EP.05 v2）。
4. 不要抄上一期的帧号，要每次读本期 index.json，因为同一动作换批素材帧号全变（EP.04 r5 P4 = 205，r6 P4 = i99）。
5. 不要手量点位，要 keypoints，因为手量换素材就错位（EP.03 WPL、EP.04 HEAD 表是手抄的；EP.05 v2.2 全部改读 keypoints 后一轮对上）。缺关节 → upstreamIssue S04。
6. 不要凭口播猜 dir，要看 keypoints 轨迹，因为 B 机位的左右和人物的左右不一样（EP.05 前压 Hark 画成左下，开哥更正为右下）。
7. 不要用方向词当动作名，要 `@name` 标准名，因为开哥明确要求（EP.05 v2.1）。
8. 不要定帧冒充慢动作或新动作，要 `speedKeys` 或慢速 drive，因为定帧看着像卡住（EP.05 v1；EP.01 effect 用 thomas 定帧 40 冒充塌腰）。
9. 不要在没有 keypoints 的素材上用 `rightWrist`，promo 老素材（handstand / sidehold / frog / thomas）只有 pose.json 的撑地手点，写 `supportHand`，并在 handoff.notes 写明，因为 S05 要把它导成关节（EP.05 hook/load/outro）。
10. 不要画示意图、静图切换、火柴人、图标，也不要用文字卡顶替动作；缺素材 → upstreamIssue S04，因为开哥否过（EP.05 21:10；EP.01 缺素材时画 mannequin）。
11. 不要同一时刻堆 3 个以上字，要合并或 `until` 轮换，因为手机上读不过来（EP.05 gap 原片 3 个、EP.03 wrong 原片 5 个）。
12. 多机位跟练不要每个镜头各写一组 keys，要整组复制，因为切机位会跳（EP.04 demo）。
13. 不要让小窗/格子空着等，要第一个元素在行标题那拍出现，因为 1.9 s 空格子显得画面断了（EP.05 kit 已知问题）。
14. 发现口播描述和素材起始姿势矛盾（例「重的一头朝前」vs 朝上），不要自己删字或加字幕纠正，要写 upstreamIssue S02，因为口播只有开哥能定（EP.05 v2.2 是开哥同意后删的）。
15. 不要把叠加放进字幕区 y ≥ 1272，也不要让人物脚进 1272：dose 这种下方有节奏条的，人物上移（dy −85）（EP.05 dose）。
16. 不要直接用 `full` 默认 980 宽，要按 box 算 scale，因为大多数 720 素材在 980 宽时会压字幕（EP.05 A：507–1337）。

---

## 6. 合格标准

### 6.1 机器检查（checks/S08-shots.js 逐条跑；参考实现 examples/ref_check_shots.py）

| id | 规则 | 阈值 / 判定 | fix 提示 |
|---|---|---|---|
| schema | 主镜头类型 ∈ {clip, ab-cut, compare, tiles, section, app}；叠加类型 ∈ SHOTS §3 + 第 9 节 ⊕；必填参数齐 | 缺任何必填 = FAIL；`_` 开头字段忽略 | 「<key> 的 <type> 缺 <参数>」 |
| 覆盖 | 每个非 tag key ≥1 主镜头；首镜头 from=start、末镜头 to=end、相邻首尾相接 | 误差 ≤ 1/30 s | 「<key> 在 <秒> 有空档」 |
| 时间可解 | 所有 at/until/from/to/cut/drive 时间能解析为 start/end/bN±x；bN 不超过本 key 拍数；不越出 [start,end]；until > at；叠加 at ≥ 所在主镜头 from、until ≤ to | 越界 1/30 s 以上 = FAIL | 「<key> b<N> 不存在，只有 b0..b<M>」 |
| 素材与关节 | 素材 id 在 media/index.json；每个 joint / path.joint / from / to（关节名）在该素材 keypoints joints 里，或是推算点 chest/pelvis/neck 且 4 个基本关节都在 | 编造 = FAIL | 「<素材> 没有 <关节>，可用：…」 |
| 帧号 | drive / hold / restFrame 帧 ∈ [0, frames−1]；drive 时间不倒退 | — | — |
| 讲解帧对 sections | ab-cut 的 playB 第一键帧 = 下.startFrame（±1）；restFrame ∈ 首静；dose `sections` 的 order 名在 index.json 里有对应段 | — | 「B 第一键应是 15（下 开始）」 |
| hold 时长 | 任何静止段 ≤ 2.0 s（hold、A 全景 = cut−from、drive 首键前/末键后/同帧两键之间）；compare 定格例外，但每 ≤ 2.0 s 要有新叠加 | > 2.0 s = FAIL | 「A 停 4.09 s，切点改 b1+0.8」 |
| ab-cut | A 停 1.2–2.0 s；B 第一键时间 − cut ∈ [0.1, 0.3]（< 0 = FAIL：切前就动，相位跳；> 0.3 = WARN）；assetA 的 camera = A、assetB 的 camera = B | — | — |
| compare | wrong/right 同 camera、同 frames；两边都有 drive（不许 loop） | 不同 = FAIL | 「错/对不是逐帧对齐的一对 → 退回 S04」 |
| section | ≤ 1.2 s，后面紧跟有素材的镜头；一个 key 不能只有 section/文字 | — | — |
| tiles | 2–4 格；每格素材存在 | — | — |
| 方向一致 | 有 path 的 arc-arrow：path.joint 在 from→to 两帧的 x 差 < −20 px ⇒ dir 必须 left；> +20 ⇒ right；front 要求 x、y 都变大 | 不一致 = FAIL | 「铃头 f15→f75 往画面左，dir 应为 left」 |
| 位置 | clip/ab-cut/compare 人物上下边（按 5.5 公式，贴边渐隐）在 560–1290 | 超出 = FAIL；超出 600–1270 = WARN | 「改 scale/dy，参考 5.5 表」 |
| 文字长度 | 见 5.6 第 6 条 | 超 = FAIL | — |
| 文字层 | 任一时刻同时文字层 ≤ 2（排除项见 5.6 第 7 条；compare 每半边各算） | 3 个 = FAIL | 「合并或加 until」 |
| names | 每个 `@name` 能在 names 里找到；names.<key>.name 在该 key 口播原文里 | — | 「标准名必须和口播一字不差」 |
| events 落地 | storyboard.events 每条 beat，在该拍 ±0.3 s 内有一个叠加的 at、一个主镜头边界或一个 drive 键 | 缺 = FAIL | 「<key> b2『开始下压』没有落地」 |
| 禁词 | 所有 text/label/title/names 查 PROMPTS 风格块禁词表 | 命中 = FAIL | — |

参考实现 `examples/ref_check_shots.py` 已覆盖：schema（类型）、覆盖、时间可解、素材与关节、帧号、hold 时长（含 compare 例外）、ab-cut（A 停时长、B 起动）、compare 帧数、section、位置、文字长度、文字层、names、禁词。**未覆盖**（要 index.json camera/sections、keypoints 全文、storyboard.json，DS 在 JS 版补上）：讲解帧对 sections、camera A/B、方向一致、events 落地、tiles 格数。实测：EP.05 / EP.04 / EP.03 / EP.01-fixed 0 FAIL；EP.05 v2.1 ex3 反例 7 FAIL；EP.01 原写法 3 FAIL（结果在各 examples 子目录 check*.txt）。方向一致的实测数据：内旋 B 铃头 f15 (379,85) → f75 (148,269) 左；外旋 (272,61) → (618,359) 右；前压 (381,159) → (593,386) 右下。

### 6.2 自审清单（检查器查不了，你自己对着节拍表逐 key 打勾，结果写进 handoff.notes）

- ☐ 每一拍：口播那个字出来时，画面上的动作正处在那个阶段（「慢慢倒下去」时在下、「再回来」时到底）。
- ☐ 口播说的方向（左/右/前/上）和画面方向一致；B 近景要按 keypoints 看，不按人体左右想。
- ☐ 被动动作看起来不像主动发力；「撑地」时画面里真的撑地（EP.02 5A 教训，见 skill）。
- ☐ 没有任何一段只有字没有 3D 人物/道具。
- ☐ 每个 key 至少有一处是「在动」的画面；相邻两个 key 不用同一个定格画面开头。
- ☐ 名字全部是 `@name`，没有方向词当名字。
- ☐ 每个 WARN（位置、B 起动晚）都写进 handoff.notes，让 S09 看。

## 7. 退回条件（S08 交件被打回）

- 写了 JS / HTML / CSS，或要求引擎「画一张示意图 / 放一张静图」。
- 编造关节名或素材 id（检查器 FAIL「素材与关节」）。
- 用文字卡、section 或 title 顶替本该有的动作画面。
- 讲解型素材用 `loop` 自己播（ab-cut 的 B、compare 两半、跟练）。
- 写了绝对秒数。
- 机器检查有 FAIL。

上游有问题时不要硬编：写 `upstreamIssue`，照最可能的做法先把其余 key 做完。
- 素材缺关节、错/对差异太小、机位不对 → `{station:"S04-assets", what:"…"}`
- 演示动作时间不够做完（B 回正键超过 end−0.1）→ `{station:"S07-timeline", what:"<key> 在 b<N> 后要 MINAFTER ≥ 2.25 s"}`
- 口播姿势/方向与素材矛盾 → `{station:"S02-script", what:"…"}`

## 8. 交接

交件时附 `handoff.json`：
```json
{
 "notes": "整体说明 + 自审清单结果 + 所有 WARN 的原因",
 "keyNotes": {
  "ex1": "A 斜前全景 1.75 s → B 近景，下压到底在「再回来」，到底前左向弧箭头，手腕圈跟 rightWrist",
  "dose": "B 近景真实速度一轮 2/0.5/2 s，节奏条播放头同步"
 },
 "firstUse": ["compare"],
 "questions": [],
 "upstreamIssue": null
}
```
- `keyNotes`：每个 key 一句画面要点，S09 逐帧对照用。
- `firstUse`：本项目第一次用到的镜头类型、⊕ 扩展字段、或第一次接入的新素材 id。S09 据此决定拼图要不要给开哥看。
- `questions` ≤ 3 条；照最可能的选项先做完再问。

---

## 9. 结构变更（相对 SHOTS.md 现版的扩展 ⊕，Hark 审后并入 SHOTS.md；并入前检查器按本表放行）

这些字段都在真实 EP 里用过，SHOTS.md 现版表达不了：

| 字段 | 挂在哪 | 含义 | 真实出处 |
|---|---|---|---|
| `names` + `@name` / `@name:<key>` / `@short` | 顶层；所有 text/label | 标准名一处定义；英文版只换这里 | EP.05 clips.exN.name / short |
| `placeA` / `placeB` | ab-cut | A、B 各自 place/scale/dy | EP.05 exPlace.A / B |
| `on` | 叠加层 | 点取哪个素材：A / B / wrong / right | 全部 |
| `frame` | 叠加层；`from`/`to` 可写 `{joint, frame}` | 点取固定源帧（定格帧、滑手前后） | EP.03 f75、EP.04 i99、EP.05 broom f15/f59 |
| `path {joint, from, to}`、`labelAt:"mid"` | arc-arrow | 以 joint 为心、穿过 path.joint 真实轨迹外侧 70 px 的弧 | EP.05 dirArrow |
| `dir: "turn"` / `"spin"` | arc-arrow | 旋转扁弧（胸椎/骨盆）、绕撑地手转 | EP.04 wrong/demo、EP.05 load |
| `playWrong` / `playRight` / `wrongFrom` / `rightFrom` / `before: hidden｜dim` / `placeWrong` / `placeRight` | compare | 两半各自驱动、各自出场时间 | EP.03 / EP.04 sceneWrong |
| `ease: "linear"` | play.drive | 匀速（慢放、推镜、节奏）；默认缓入缓出 | EP.05 load / setup / dose |
| `speedKeys: [[时间, 倍速]]` | play.loop | 循环中途降速，相位连续 | EP.05 hook 手腕 0.3× |
| `startFrame` | play.loop | 循环从某帧起，接上一镜相位 | EP.05 load 帧 16 |
| `whenBelow` + joint 数组 | ring / arc-arrow | 几只手里只圈撑地那只（y > 阈值） | EP.05 load afWrist |
| `pos: "section"` | chip | 左上段落条（STEP n/3 · 名字），≤16 字，不计文字层 | 全部 sectionChip |
| `view` | 叠加类型 | 右下机位小字（斜前 · 全身 / 慢放），不计文字层 | 全部 sideLabel |
| `joint-line`（`joints[]`、`bend`） | 叠加类型 | 沿关节连线发光（腿伸直、背挺直/弓背） | EP.03 脊柱线、EP.04 legLine |
| `mark`（`x`/`check`） | 叠加类型 | 关节上打 ✗/✓ | EP.03 / EP.04 xMark |
| `timer`（value、unit） | 叠加类型 | 左上剂量圈（30s 每侧保持） | EP.01–03 dose ring |
| `muscle.side` / `muscle.joint` | muscle | 左右侧、或直接按关节放亮斑 | EP.05 load leftWrist、EP.04 pelvis |
| `line-arrow.offset [dx0,dy0,dx1,dy1]` | line-arrow | 起止点相对关节的像素偏移（画在旁边不压身体） | EP.05 setup、EP.04 demo |
| `stamp.xy` / `round` / `icon` / `style:"burst"` | stamp | 章的位置、圆章、✓✗、爆炸贴纸 | EP.05 setup/outro/gap，EP.04 |
| `tiles.rows[{title, at}]`、item `labelAt` | tiles | 行标题；名字晚于小窗出现 | EP.05 kit |
| `app.clips[]` / `iconAt` / `nameAt` / `ctaAt` | app | App 引导分拍 | EP.05 app |
| handoff `keyNotes`、`firstUse` | handoff.json | 给 S09 对照、决定要不要开哥看 | 本卡 |

`output.example.json` 已按上表更新（EP.05 ex1 + dose）。
