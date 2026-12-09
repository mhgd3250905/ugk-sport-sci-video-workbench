# S07-timeline · 时间线

类型：⚙️ 自动 + 🤖 模型判定　确认点：否
一句话：把每句配音首尾相接排成整片时间线，算出每段起止、每个 `|` `^` 节拍的秒数、每段 A→B 切点；模型只填几个节奏参数，让演示动作有时间做完、全景不停太久。

---

## 1. 目的 / 上下游 / 输入 / 输出

- 上游：S06-voice（`voice/zh/NN-key.wav` + `.words.json`、`voice-report.json`），S03-storyboard（哪些 key 有演示动作、哪些是 A 全景→B 近景）。S04/S05 的素材 sections（动作各段秒数）。
- 下游：S08-shots（用 beats、cuts 填 `bN`/`cut`）、S11-mix（配乐打点读 scenes/beats）、S09/S10（关键帧时间、总帧数）。
- 输入：
  - `src/voice/zh/`（S06 成品）、`src/lines/zh.json`
  - `storyboard.json`（看 events：哪个 key 有「演完一轮」、哪个 key 是 ab-cut）
  - `media/index.json`（素材 sections，算 MINAFTER 秒数）
  - 上一版 `timing.json`（有就沿用再改）
- 输出（文件名不变）：
  - `timing.json`：**模型写**，节奏参数（结构见 §9、`output.example.json`）。
  - `src/assets/tl-zh.json`：**工具算**，`duration, scenes, voice, subs, beats` + 新增 `cuts`、`timelineVersion`。
  - 回填：`storyboard.json` 每个 key 的 `time` 字段 = `[起, 止]`（工具写）。
  - `handoff.json`。

---

## 2. 工具怎么算（`timeline.py zh`，模型不改代码，但要懂）

每句 i（key k）：
```
speech0 = t + LEAD[k]（默认 0.08）           第一个字落在这里
start   = speech0 − s0                      音频文件放置点（s0 = 文件开头静音长度，silencedetect −38 dB d 0.06）
end     = speech0 + (s1 − s0) + TAIL[k]（默认 0.15）
若 k 有 MINAFTER (第 i 拍, N 秒)：end = max(end, beat[i] + N)
scene[k] = [t, end]；t = end；silent 句直接排 silent 秒（tag 2.6）
duration = round(t × 30) / 30
```
节拍：把 text 里 `^` 当 `|` 切块，每块第一个字的 words.json `t0` + start = 该拍时间；句首是 b0。
字幕：只按 `|` 切；每条提前 0.05 s 出现，保持到下一条前 0.12 s 或本条结束 +0.5 s（取早的）。
words.json 对不上字（拼接 ≠ 原文）时，工具按字数平分时间（会不准，S06 的 `words-match` 会预警）。

---

## 3. Hark 的做法（模型要做的三件事）

### 3.1 LEAD / TAIL：照默认，只动这几个
| 参数 | 值 | 出处 |
|---|---|---|
| 默认 LEAD / TAIL | 0.08 / 0.15 | 所有期 |
| `hook` LEAD | 0.4（片头先给画面 0.4 s 再开口） | EP.02–05 |
| 段落第一个动作 key 的 LEAD | 0.35–0.5（留给 section 卡） | EP.02 ex1 0.5；EP.05 ex1 0.35、ex2/ex3 0.3 |
| 收尾句 TAIL | 0.2–0.35 | EP.05 outro 0.35、setup 0.25、load 0.2 |
| tag | silent 2.6，不写 LEAD/TAIL；tag 有口播时 LEAD 0.05、TAIL 0.12 | EP.05；EP.02 |
| 下限 | 除 tag 外，任何 LEAD < 0.08、TAIL < 0.15 都不许（EP.02 v2 已经压到这个最小值） | EP.02 v2 |

### 3.2 MINAFTER：凡是「画面要把动作演完」的 key 必须写
- 找 key：storyboard 的 events 里有「下 → 停 → 回」「演完一轮」「真实速度播一轮」的 key；或 shots 会用 `drive` 播到素材末帧、`sections` 播完整一轮的 key。
- 写法：`"<key>": ["b<i>", 秒]`，含义「场景结束 ≥ 第 i 拍 + 秒」。
- 第几拍：动作「开始收尾」的那一拍。EP.05 ex1–3 = 「再回来/再抬回来」那拍（b3）；dose = 第一个字（b0）。
- 秒数 = 从那一拍起素材还要播的秒数（看素材 sections）+ **0.25 s 余量**：
  - ex1：「回」段 f90→f149 = 60 帧 = 2.0 s → **2.25**。
  - dose：真实速度一轮 下 2 + 停 0.5 + 回 2 = 4.5 s → **4.75**。
- 口播改了块数（删/加 `|` `^`），**重新数拍号**：EP.05 v2.2 ex3 从 5 拍变 4 拍，MINAFTER 从 `(4, 2.25)` 改成 `(3, 2.25)`。

### 3.3 ABCUT：A 全景 → B 近景的 key 写名字拍和下压拍
- 找 key：storyboard 里同一动作有 role A 和 role B 的 key（S08 会用 `ab-cut`）。
- 写法：`"<key>": {"nameBeat": "b1", "downBeat": "b2"}`。名字拍 = 口播说出动作标准名的那一块；下压拍 = 口播开始描述动作（「慢慢往左倒下去」）的那一块。
- 工具算切点并写进 `tl-zh.json.cuts`：
  ```
  tc = min( downBeat − 0.15 ,  max( s0 + 1.5 , nameBeat + 0.8 ) )
  aHold = tc − s0         必须 1.0 ≤ aHold ≤ 2.0
  ```
  EP.05 v2.2 实值：ex1 tc 39.503（aHold 1.75 s）、ex2 45.618（1.70 s）、ex3 51.846（1.77 s）。
- 为什么：A 全景停太久画面显得死（EP.05 v2.1 切点是「下压拍 − 0.15」，ex3 A 静止 4.1 s）；s0+1.5 保证全景至少看清 1.5 s；名字拍 +0.8 让名字大字先出来；不晚于下压拍，动作从 B 开始做。
- `aHold > 2.0`：说明名字拍太晚或下压拍前空太多 → 不改公式，在 handoff 提给 S02（例：把名字挪到更前一块）。`aHold < 1.0`：下压拍离段首太近 → 同样报 S02。

### 3.4 运行与回填
1. 写好 `timing.json` → 工作台「算时间线」（`python timeline.py zh`，读 timing.json）。
2. 工具打印总时长和每段 `[起, 止] [拍…]`，写 `tl-zh.json`（含 cuts、timelineVersion），回填 storyboard.json 的 time。
3. 对照估算：S02 按 5 字/秒估的时长 + 每个 MINAFTER 段多出的秒数 + tag 2.6，和实际差 > 5 s 就在 handoff.notes 写原因（EP.05：315 字估 63 s，实际 78.6 s，多出来的是 4 个 MINAFTER 和 tag）。
4. **超 90 s**：不压参数、不改语速。handoff 写：超几秒、每段时长排序、哪段是研究/引用类（最先删）→ `upstreamIssue: {station:"S02-script", what:"总长 99.5 s 超 9.5 s；最长 cause 20.6 s；study 段 12.5 s 为研究引用，建议删"}`（EP.02 v2 → v3 删 study 得 86.93 s）。

---

## 4. 真实例子（`examples/`）

| 文件 | 看什么 | 为什么 |
|---|---|---|
| `ep05-abcut-minafter.md` | 节拍怎么从 `\|` `^` 来；MINAFTER 2.25 / 4.75 怎么算；三段 tc 实算；v2.1→v2.2 拍号改动 | 动作要演完、全景 ≤ 2 s 的全部数字 |
| `ep05-tl-zh-v2.2.json` / `ep05-tl-zh-v2.1.json` | 改一句前后的完整时间线（78.600 s / 79.700 s） | 看 scenes、beats、subs 的真实结构，以及改一句后面全部顺延 |
| `ep02-over-90s.md` | 104.2 → 99.47（压到最小）→ 86.93（删句） | 超时只能删句 |
| `timeline-version-not-duration.md` | 工作台「时长相等内容不同」复用 bug | 下游复用只认 timelineVersion |
| `tl-zh-new-fields.example.json` | cuts / timelineVersion 的真实算值（EP.05 v2.2：版本 f07eb8ba9bf51716） | 工具输出新增字段长这样 |

---

## 5. 好 vs 差

| 判断 | 差 | 好 |
|---|---|---|
| 演示段结束 | 不写 MINAFTER，口播「再回来」一说完就切下一段，铃头还在半空 | ex1 `["b3", 2.25]`，场景延到 43.922，回正后才切 |
| 全景停留 | EP.05 v2.1 切在下压拍前，ex3 A 静止 4.1 s | tc = max(s0+1.5, 名字拍+0.8)，三段都 ≈1.7 s |
| 超时 | EP.02 v2 把 LEAD/TAIL 压到最小，仍 99.47 s | 退 S02 删研究段，86.93 s |
| 拍号 | 删了一块还用旧拍号 `(4, 2.25)` | 重数块数改 `(3, 2.25)`（EP.05 v2.2） |
| 复用 | 新旧时间线时长一样就复用旧画面/混音 | 只比 timelineVersion |

---

## 6. 踩过的坑

- 不要为凑 90 s 压 LEAD/TAIL 或提语速，要退 S02 删句，因为压参数只省几秒、画面会挤（EP.02 v2：省 4.7 s 还超 9.5 s）。
- 不要漏写演示段 MINAFTER，要按素材「回」段秒数 + 0.25 写，因为口播比动作先结束（EP.05 ex1–3、dose）。
- 不要删改 `|` `^` 后沿用旧拍号，要重数，因为 MINAFTER/ABCUT 按序号取拍（EP.05 v2.2 ex3 4→3）。
- 不要让 A 全景静止超过 2 s，要用切点公式，因为太静（EP.05 v2.1 ex3 4.1 s）。
- 不要按总时长判断下游能不能复用，要比 timelineVersion，因为时长相等内容可能不同（工作台 2026-12-08 EP.103：画面 22.03 s、音轨 18.83 s）。
- 不要以为 tag 结束 = duration：EP.05 `scenes.tag` 到 78.611，duration 取整到帧是 78.600，差 0.011 s 属正常（< 1 帧）；总帧数一律用 `duration × 30`（2358）。
- 不要改了口播只重算时间线不重配：口播文字变了 S06 必须先重配，本站读的是 S06 新音频（voice-report 版本要对上）。
- 关键帧时间表跟着时间线走：时间线变了，S09 的关键帧时间要按新 scenes 重算（EP.05 v2→v2.1 关键帧从 37.75 s 起要顺延 0.55–2.02 s）。

---

## 7. 合格标准

### 7.1 机器检查（`checks/S07-timeline.js`）

| id | 判定规则 | 阈值 | fix |
|---|---|---|---|
| `voice-version` | tl-zh.json 记录的 `voiceVersion` = 当前 voice-report.json `version` | 相等 | 「配音已更新，重算时间线」 |
| `duration` | `duration ≤ 90.0` | ≤ 90 s | 「退 S02 删句，不许压参数」 |
| `frames` | `frames = round(duration × 30)`，duration 是 1/30 的整数倍（误差 < 0.001） | — | — |
| `tag` | `scenes.tag[1] − scenes.tag[0] ≤ 3.0`；`scenes.tag[1] − duration ≤ 0.034` | ≤ 3 s | 「tag 太长」 |
| `lead-tail-floor` | 除 tag 外 LEAD ≥ 0.08、TAIL ≥ 0.15；任何值 ≠ 0 | — | 「不许压到默认以下」 |
| `beats-count` | 每个 key：`beats[k]` 长度 = 该句 `\|` 与 `^` 个数 + 1（空块不算） | 全等 | 「words 对不上，查 S06」 |
| `beats-order` | 每个 key 的 beats 严格递增，且都在 `scenes[k]` 内 | — | — |
| `minafter-ref` | timing.json MINAFTER 的 `b<i>`：i < beats[k] 长度 | — | 「拍号越界，重数 `\|` `^`」 |
| `minafter-met` | `scenes[k][1] ≥ beats[k][i] + 秒 − 0.001` | — | — |
| `minafter-needed` | storyboard 里有「演完/下停回/一轮」事件，或 role 有 B 近景的 key，必须有 MINAFTER | 缺 0 个 | 「<key> 要写 MINAFTER」 |
| `minafter-sec` | MINAFTER 秒数 ≥ 该素材从对应段到末帧的秒数（按 media/index.json sections）+ 0.2 | — | 「秒数不够动作回正」 |
| `abcut` | storyboard 有 role A+B 的 key 必须在 ABCUT；`cuts[k].tc` 按公式重算一致；`1.0 ≤ aHold ≤ 2.0` | aHold ≤ 2.0 | 「全景停太久/太短，报 S02 调口播」 |
| `version` | `timelineVersion` = sha256(按键排序紧凑 JSON 的 duration/scenes/voice/subs/beats) 前 16 位；序列化以 Python `json.dumps(obj, sort_keys=True, separators=(',',':'), ensure_ascii=False)` 为准：秒数一律是浮点，整数值写 `X.0`（JS 的 `JSON.stringify` 会写成 `X`，须自行补 `.0`），中文不转义，UTF-8 编码后取 sha256 | 重算一致（EP.05 v2.2 = f07eb8ba9bf51716） | — |
| `backfill` | storyboard.json 每个 key 的 `time` = scenes[k]（保留 3 位小数） | — | 「回填」 |
| `backup` | 上一版 tl-zh.json 存为 `assets/tl-zh-vN.json` | — | 「先留档」 |

### 7.2 自审清单（模型写进 handoff.notes）
- [ ] 每个演示段：我知道它在哪一拍开始收尾、素材还要播几秒。
- [ ] 每个 ab-cut 段：aHold 在 1.0–2.0 s。
- [ ] 总长和 S02 估算差多少、差在哪，写清了。
- [ ] 时间线变了：在 handoff.notes 写「S08/S09/S10/S11 需按新 timelineVersion 重做」。

---

## 8. 退回条件 与 交接

退回本站：为凑时长把 TAIL/LEAD 压到默认以下或 0；拍号越界；漏 MINAFTER/ABCUT。
退回上游：
- 总长 > 90 s → S02（带超出秒数、各段时长、建议先删的研究/引用段）。
- aHold 超出 1.0–2.0 s → S02（名字拍位置）或 S03（这段不该用 ab-cut）。
- 拍数与 `|` `^` 不符 → S06（words.json 有问题）。

`handoff.json` 示例（EP.05 v2.2）：
```json
{
  "notes": "总长 78.600 s / 2358 帧（v2.1 79.700 s）。MINAFTER：ex1/ex2/ex3 [b3, 2.25]，dose [b0, 4.75]。ABCUT 三段 aHold 1.75/1.70/1.77 s。估算 315 字≈63 s，实际多 15.6 s（4 个 MINAFTER + tag 2.6）。timelineVersion 已变，S08–S11 需重做 ex3 之后各段。",
  "questions": [],
  "upstreamIssue": null
}
```

---

## 9. 结构变更（相对旧卡）

- `timing.json` 新增 `ABCUT: {key: {nameBeat, downBeat}}`；`MINAFTER` 值固定为 `["b<i>", 秒]`（工具转成 timeline.py 的 `(i, 秒)`）。可选 `_why: {key: 一句理由}`（给审的人看，工具忽略）。
- `tl-zh.json` 在 `duration, scenes, voice, subs, beats` 之外新增：`frames`、`cuts: {key: {tc, aHold, nameBeat, downBeat}}`、`timelineVersion`、`voiceVersion`。
- 新增留档 `assets/tl-zh-vN.json`。`output.example.json` = timing.json（模型输出）；tl-zh.json 新增字段见 `examples/tl-zh-new-fields.example.json`。
