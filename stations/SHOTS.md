# 镜头库（S08 画面编排用；镜头引擎按此实现）

> 来源：EP.01–05 index.html 里反复出现的画面写法（sceneEx / sceneExercise / sceneHook / sceneLoad / sceneDose / sceneTag 等），归纳成固定镜头类型。模型只选类型、填参数；引擎负责画。
> 固定层（每期都有，模型不管）：背景、页头（系列名 + 期号 + 标题条）、大字幕（来自口播）、颗粒/扫描线、片尾 Tag。

## 0. 时间怎么写（全部相对本 key，不写绝对秒）

- `start` / `end`：本 key 场景起止（来自时间线）。
- `b0` `b1` …：本 key 口播里第 n 个节拍（S02/S03 在口播里打的 `|` 和 `^`，按出现顺序从 0 数；句首算 b0）。
- 可加偏移：`b2+0.3`、`end-0.1`、`start+1.5`。
- 引擎在 S08 检查时把它们换成秒；越界（早于 start、晚于 end）判不合格。

## 1. 位置怎么写（预设，不写像素）

| place | 含义 | 约当于 |
|---|---|---|
| `full` | 人物全身居中（默认） | 中心 x540 y905，宽 980 |
| `close` | 近景，放大到局部 | 宽 1250，按 `focus` 关节居中 |
| `left` / `right` | 左右并排的一半 | x 300 / 780，宽 560 |
| `top` / `bottom` | 上下两格 | y 760 / 1100，宽 700 |
| `grid-2x2` / `row-3` | 多小窗（只用于 tiles） | 引擎排版 |

可选微调：`scale`（0.7–1.4）、`dy`（−120~+120 px）、`focus`（close 时对准的关节名，如 `rightWrist`）。安全区由引擎保证：人物 y≈600–1270，字幕区 y≥1272 不放东西。

## 2. 主镜头（每个 key 至少 1 个，按时间先后列）

每个主镜头都有 `from`、`to`（时间写法见 §0），不写就是 `start`/`end`。

| type | 用来 | 必填参数 | 可选 |
|---|---|---|---|
| `clip` | 播一段 3D 素材 | `asset`（素材 id） | `place`、`play`（见下）、`speed`（0.2–1.5） |
| `ab-cut` | 全景→近景（同一动作两个机位） | `assetA`、`assetB`、`cut`（时间） | `restFrame`（A 停的起始帧，默认 8）、`playB`（B 的 play） |
| `compare` | 错/对对比（同机位、只差一处） | `wrong`、`right`（素材 id） | `layout`：`side`（左右，默认）/`seq`（先错后对，需 `switch` 时间）；`labelWrong`/`labelRight`（默认 ✗ / ✓） |
| `tiles` | 2–4 个小窗同时循环 | `items: [{asset, label, at}]` | `layout`：`row-3`/`grid-2x2`；`at` 是该小窗出现时间 |
| `section` | 段落标题卡（短，≤1.2 s，后面必须接素材镜头） | `step`（如 `STEP 1/3`）、`title` | — |
| `app` | App 引导（App 手部动画 + 图标） | `appClip`（App 动画素材 id） | `cta`（默认「跟着练 ▶」） |

**play（素材怎么动）**——讲解型素材不要自己循环乱播，按口播驱动：
- `{"mode":"loop"}`：实速循环（钩子、氛围段可用）。
- `{"mode":"hold","frame":N}`：停在第 N 帧（只允许 ≤2 s，引擎检查）。
- `{"mode":"drive","keys":[["b1",15],["b3-0.1",75],["b3+0.25",90],["end-0.1",150]]}`：在这些时间点到这些源帧，中间缓动，两端停住。源帧号从素材 `sections`（start/down/hold/up = index.json 的 首静/下/停/回）或 keypoints 找，**不要估**。
- `{"mode":"sections","order":["down","hold","up"],"at":"b2"}`：从 b2 起按素材自带分段真实速度播一轮（dose 段用）。

## 3. 叠加层（挂在某个主镜头上，`overlays: [...]`）

| type | 用来 | 必填 | 可选 |
|---|---|---|---|
| `title` | 大字（动作名、关键词砸出来） | `text`、`at` | `until`、`pos`：`top`/`mid`/`low`（默认 top），`color`：`white`/`coral`/`teal`/`yellow` |
| `chip` | 小标签（关键词、STEP 条） | `text`、`at` | `until`、`pos`、`color` |
| `stamp` | 盖章（强调一个词，如「被忽略」「本钱」） | `text`、`at` | `color` |
| `ring` | 关节/接触点脉冲圈 | `joint`（keypoints 名）、`at` | `until`、`color` |
| `arc-arrow` | 方向弧箭头（绕关节，沿真实轨迹） | `joint`、`dir`（`left`/`right`/`front`/`up`/`down`）、`at` | `until`、`label`（如「往左倒 ←」，≤6 字） |
| `line-arrow` | 直线箭头（重量往下压等） | `from`、`to`（关节名或 place 内 0..1 坐标）、`at` | `label` |
| `muscle` | 肌肉部位高亮 | `region`（`forearm`/`serratus`/`hip-flexor`/`glute`/`core`/`hamstring`/`shoulder`）、`at` | `label` |
| `checklist` | 2–4 行对勾/问号清单 | `items:[{text, mark:"ok"|"q"|"x", at}]` | — |
| `tempo` | 节奏条（下/停/回 秒数 + 播放头） | `segments:[{label,sec}]`、`at` | — |
| `question` | 大问号 | `at` | `until` |

规则（引擎和检查器都执行）：
- 叠加点**只能**用 keypoints 里有的关节名；素材没有 keypoints 就不能用 `ring`/`arc-arrow`（检查器拦）。
- `at` 不得早于它所在主镜头的 `from`；文字类叠加层每段同时最多 2 个。
- 文字也查禁词。
- 不提供「画一张示意图」「放一张静图」的类型——这是故意的（开哥：不要手绘、不要静图切换）。

## 4. 完整例子（一个 key）

```json
{
  "key": "ex1",
  "shots": [
    { "type": "section", "step": "STEP 1/3", "title": "单头哑铃内旋", "from": "start", "to": "start+0.9" },
    { "type": "ab-cut", "assetA": "t-supported-db-pronation-A", "assetB": "t-supported-db-pronation-B",
      "from": "start+0.9", "cut": "b1+0.8",
      "playB": { "mode": "drive", "keys": [["b1+1.0", 15], ["b3-0.1", 75], ["b3+0.25", 90], ["end-0.1", 150]] },
      "overlays": [
        { "type": "title", "text": "单头哑铃内旋", "at": "b1", "until": "b1+1.2", "color": "coral" },
        { "type": "ring", "joint": "rightWrist", "at": "b1+1.0" },
        { "type": "arc-arrow", "joint": "rightWrist", "dir": "left", "label": "往左倒 ←", "at": "b2", "until": "b3+0.5" },
        { "type": "chip", "text": "再回来", "at": "b3", "color": "teal" }
      ] }
  ]
}
```

## 5. 引擎实现要点（给 DS）

- 新文件 `TEMPLATE/engine/shots-engine.js`：读 `episode.json` + `shots.json` + 时间线，`renderAt(t)` 依次画固定层底 → 每个 key 的主镜头与叠加层 → 字幕 → 页头 → 收尾。只依赖 t。
- 每个镜头类型、叠加类型一个函数，直接从 TEMPLATE/src/index.html 现有函数搬（`drawImg`/`slot`/`drive`/`edgeFaded`/`anchor`/`dirArrow`/`wristRing`/`slam`/`chip`/`stamp`/`ring`/`sceneTag` 等），不要重写画法。
- 引擎验收：用 shots.json 重新表达 EP.05 的 `hook`、`ex1`、`dose` 三个 key，与原片同时间点抽帧对比 PSNR ≥ 28 dB（只为证明引擎画得对，不再做整片复现）。

## 9. 以 S08 卡为准的扩展与修正（2026-12-08，Hark 审定）
S08 卡「第 9 节」列的 22 项 ⊕ 扩展全部并入本镜头库，镜头引擎按它实现，检查器按它放行。要点：
- compare 两半各自驱动、各自出场：`playWrong/playRight/wrongFrom/rightFrom`。
- 叠加点：`frame`（取定格帧 keypoints）、`on`（A/B/wrong/right 哪个素材）；方向弧 `path` 穿过道具真实轨迹；`ease:linear`、`speedKeys`（循环中途降速）。
- 标准名只在 `episode.json clips.exN.name` 定义一次，镜头里用 `@name` 引用。
- 新增叠加类型：段落条 `sectionBar`、机位小字 `camLabel`、关节连线 `jointLine`、✗✓ `verdict`、剂量圈 `dose`。
- `full` 不是固定 980 宽：按素材外框缩放到人物 y≈600–1270（EP.05 A 素材约 0.78 倍）。
- 「同时 ≤2 个文字层」：compare 每半边各算；段落条、机位小字不计。
- 「hold ≤2 s」：compare 讲解定格例外，条件是每 2 s 内有新叠加出现。
- `ab-cut` 的切点不由 S08 填：读 S07 `cuts[key].tc`；弧箭头在「再回来」拍前 0.8 s（`b3-0.8`）出现。
- 英文字长：方向提示 ≤ 14 字符、名字大字按 x≤940 clamp（细则见 S13）。
