# S04-assets · 素材选取与新做单

类型：🤖 模型工位　确认点：🛑 仅有新做素材时（样帧）
一句话：把分镜里每个画面落到一个**带版本的现成素材**或一份**写死规格的新做单**；新做的先看样帧、到货后抽查，才交给 S05。

---

## 1. 目的 / 上下游 / 输入 / 输出

- 上游：S03-storyboard（`storyboard.json` 每个 key 的 `assets[]`：现成 id 或 `{new:true, desc}`）。
- 下游：S05-import（只导入 `status` 为 `reuse` 或 `checked` 的素材；其余按占位导入）。
- 输入：
  - `storyboard.json`（S03 定版）
  - `script.json`（S02 定稿，用来逐句核对主动/被动、方向）
  - `PoseHub catalog（带版本）`：工作台提供，字段 id、名称、机位、帧数、sections、有无 keypoints、note、版本号。
  - 上期 `media/` 清单（可复用的本地素材，带来源 commit）
- 输出（文件名不变）：
  - `assets.json`：每个素材一条（结构见 §9、`output.example.json`）。
  - `asset-spec.md`：仅有新做素材时；派给 3D 动作机器人的原文，一次写全（模板见 §3.3）。
  - `samples/`：机器人回的样帧（png/jpg，原样存，文件名 `<id>-<机位>-<姿势>.png`）。
  - `arrival/<id>-sheet.jpg`：到货抽查拼图（0 / 中 / 末帧）。
  - `handoff.json`。

---

## 2. 固定规格（不讨论，派单里原样写）

| 项 | 规格 |
|---|---|
| 视频 | 720×1440，30 fps，H.264 yuv420p；**上半 720×720 = RGB，下半 720×720 = alpha 灰度（白 = 不透明）**；透明底，无地面阴影板，无背景 |
| 人体 | 默认人体（光头 V5 平涂风格，同库），**写明模型版本**（开哥 2026-12-07：交付要写模型版本）；无特效 |
| 机位 | `side`（正侧面）/ `q34`（斜前 3/4，机位方向 [0.7,0.2,0.7]）/ `q34r`（右前 3/4）/ `front` / `back`（身后上方）/ `turntable`（道具转台）——与 S03 `camera` 取值一致；讲解型再分 `A` 全景、`B` 近景（S03 `shot`），写清在哪，例「右肩后上方」 |
| keypoints | `<id>.keypoints.json`，每帧一组，**px，坐标系 = 上半 720×720 RGB**；关节名用 catalog 名（`rightWrist`、`leftHip` …）和道具点（`dumbbellHeadCenter`、`broomHeadCenter`、`supportTopCenter` …） |
| index.json 每条 | `id, camera, file, frames, size, fps, sha256, sections[{phase,startFrame,endFrame}], keypoints, loop, seconds, sourceCommit`（sections 端点含首尾帧） |
| 交付位置 | 3D-Pose-Hub 分支 `codex/vid-epNN-<slug>`（基于 main 某 SHA），目录 `deliver/epNN-<slug>/{clips, index.json, keypoints}`；Pose-Hub 本地建档；**不合 main、不切线上指针、不上传** |
| 留档 | 所有试做版本标注保存，不覆盖、不删（开哥 2026-12-01 10:33：「做好的动作都标记好保存起来，说不定以后可以用到」） |

---

## 3. Hark 的做法（照顺序做）

### 3.1 先复用，后新做
1. 对 storyboard 里每个素材需求，先在 catalog 按名称/动作搜；再看上期 `media/`。
2. 候选素材要过 **复用四项核对**，四项都写进 `assets.json.reuseCheck`：
   - `activePassive`：口播说主动/被动，素材看起来是不是（被动 = 靠体重或地面压，身体放松，没有举腿/发力动作）。
   - `direction`：口播的方向（往左/往右/往前）在**画面上**是不是这个方向。
   - `contact`：接触点对不对（撑地 / 悬空 / 搭砖 / 扶椅）。
   - `state`：状态对不对（「还没压开、卡住」 vs 标准完成态）。
   任一项不一致 → 不复用，转新做（EP.02 v1 `n-straddle-fold` 手搭瑜伽砖，看不出主动发力 → 新做 5B）。
3. 复用写法：`posehub:<动作id>@<版本>`（例 `posehub:t-supine-straddle-open-close@r2-v24`）。**不写 `stable`/`beta`/`dev` 通道名**，只写具体版本。上期本地素材写 `local:<相对路径>@<sourceCommit 前 8 位>`。
4. 裁切 `crop {start, count, step}`：照 catalog sections 取覆盖口播需要的那一段。step 决定导入帧率（step 1 = 30 fps，2 = 15 fps，3 = 10 fps）；以后所有帧号（drive、keypoints）都按**源 30 fps 帧号**写，S05 换算。
5. 同一期里一个素材能用在几个 key 就用几个（EP.05 dose 复用 ex1 的 `t-supported-db-pronation-B`；gap 复用 pronation-A）。

### 3.2 新做：一次把全期要的都列全
- 开派前把这一期**所有**要新做的画面列在一张单上：动作、道具（凳子/桌子/哑铃/扫帚…）、推镜、片头。能建模的都建模，**不允许手绘示意、静图切换**（开哥 EP.05 2026-12-06）。
- EP.05 反例：第一单只有 6 段动作，开哥否掉手绘后追加 11 段（道具转台 4、setup 推镜 1、扫帚 3、片头 3），多等约 1 小时（`examples/ep05-17-slots.md`）。
- 新素材 id：小写短横线，`<类>-<动作>-<机位>`，同组错/对用 `-wrong-side` / `-right-side`（EP.03 `vid-b-sit-fig4-wrong-side`），全景/近景用 `-A` / `-B`（EP.05 `t-supported-db-pronation-A`）。id 定了之后全程不改；名字用**标准动作名**，不用方向词（开哥 EP.05 v2.1：「往左/往右」只是怎么做的解释）。

### 3.3 新做单每个动作必须写的 9 项（`asset-spec.md`）
按 `PROMPTS.md` 模板 C 的格式，每个动作一个 `N<n> <id>：` 段，9 项一个都不能空。S03 的新素材条目已经给了结构化字段，**逐项照抄再补数字**：`state`→1、`geometry.side`→2、`geometry.front`→3、`mode`→4、`timing`→5、`onlyMoves`→6、`camera`+`shot`→7、`loop`→8、`keypoints`→9；S03 里是形容词或空的项，按下表补成数字，补不出就问（不许编）。

| # | 项 | 写法（全是数字，不写形容词） | 真实例子 |
|---|---|---|---|
| 1 | **状态** | 这一期要的状态，不是标准完成态 | EP.02 5E「还在开胯训练中，压不到底，髋明显离地」 |
| 2 | **侧面几何** | 角度 / 距离 / 高度 | 5E「侧面躯干水平、两腿竖直向下约 90°，髋在脚上方」 |
| 3 | **正面几何** | 角度 / 距离 | 5E「正面两腿张开约 120°」；只出一个机位也要写另一视角的几何，机器人靠它定姿 |
| 4 | **主动 / 被动** | 二选一 + 一句怎么体现 | WGS「都是被动、舒展的拉伸，不是爆发动作」 |
| 5 | **每段秒数** | 首静 / 动作 / 停 / 回 / 尾静，相加 = 总秒数，× 30 = 帧数 | EP.05「首静 0.5 / 下 2 / 停 0.5 / 回 2 / 尾静 0.5，共 165 帧」；EP.03「0–0.5 坐直 \| 0.5–1.5 前倾 \| 1.5–3.5 定格 2 s \| 3.5–4.4 回正 \| 4.4–5 坐直，150 帧」 |
| 6 | **只动哪里** | 哪里动、哪里不动 | EP.05「只动手腕」；EP.03「只有脊柱和头不同，腿、脚、手、椅子逐帧一致」 |
| 7 | **机位** | side/q34 + A/B + 具体位置 | EP.05 B「右肩后上方，避免镜像」；ex3 B「右侧水平正侧面、不翻转、前臂朝画面右、铃头往画面右下」 |
| 8 | **循环** | 是否无缝循环、总秒数 | EP.03「5 s 循环，第 150 帧 = 第 0 帧」；props「3 s 转台，不循环」 |
| 9 | **keypoints** | 要哪些点（叠加层要用的关节 + 道具点） | EP.05「rightWrist, dumbbellHeadCenter, dumbbellGrip」 |

再加两条全局：
- **错/对一对**：「与 N1 完全同帧对齐，只在 <哪一段> 相反：<具体差异，带数字>」，**同机位、同取景、同椅/垫、逐帧对齐、只差一个部位、错误要夸张**。幅度一开始就往大写：EP.03 错版腰屈 46°、头 45°；EP.01 托马斯缩腿第一版差异太小，改成「骨盆下沉 10–15 cm、膝屈 30–40°」；EP.06 拱背 5 cm 画面上不明显，开哥要求 8–10 cm。
- **流程**：「先发样帧：每个机位 × 每个关键姿势 1 张，合计 2–4 张（分解动作 ≥4 个关键姿势时每机位每姿势 1 张，如 WGS P1–P5 共 10 张）；过了再出整段；所有试做版本留档标注，不覆盖、不删。」

拿不准几何（写不出 2、3 项的数字）→ 不派单，先在 `handoff.questions` 请开哥给一张示意图或参考视频（EP.02 开哥画了侧面示意后一轮过）。

### 3.4 样帧 🛑
1. 机器人回样帧 → 存 `samples/`。
2. 先按 `PROMPTS.md` 模板 E 自审，逐张填表：方向对不对 / 错对差异缩到手机大小还看不看得出 / 和口播一致吗 / 有没有关节反折、穿模、悬空 / 被动是否像在发力。
3. 自审有问题 → 直接回机器人改（这一轮不打扰开哥）；自审过 → 交开哥确认（工作台确认点）。
4. 开哥说「可以 / 我看了可以」= 通过，`status: samples-ok`，记下时间和原话；才让机器人出整段。
5. **同一效果第 2 轮还不对 → 停**，在 handoff.questions 问开哥要不要换画法或给示意图，不派第 3 轮（EP.06 开哥：「不要再试，浪费时间」）。

### 3.5 等货期间
- 素材状态 `spec-sent` / `samples-ok` 时，S05 按占位导入，S06–S09 照常往下做（时间线、关键帧拼图都能出），**S10 整片不许开始**（EP.02 v3 用 5D 占位渲了 943 帧白费）。

### 3.6 到货抽查（每条新素材都做，写进 `assets.json.arrival`）
1. 只读取货：`git fetch` 后 `git show <分支>:deliver/.../<file>` 或 `git archive` 到临时目录；不切分支、不提交。
2. `sha256sum <file>` = index.json 的 `sha256`。
3. `ffprobe -v error -select_streams v:0 -count_packets -show_entries stream=width,height,r_frame_rate,nb_read_packets -of csv=p=0 <file>` → 必须 `720,1440,30/1,<frames>`，frames = index.json。
4. 拼图（0 / 中间 / 末帧，只取上半 RGB）：
   ```
   ffmpeg -v error -y -i <file> -vf "select='eq(n\,0)+eq(n\,75)+eq(n\,150)',crop=720:720:0:0,scale=360:360,tile=3x1" -vsync vfr -frames:v 1 arrival/<id>-sheet.jpg
   ```
   中间帧取「停」段中间（EP.05 165 帧取 75），不是 frames/2 随手取。
5. 看拼图写一句方向结论到 `arrival.direction`，例 EP.05：「pronation-B 铃头画面左倒；supination-B 右倒；wrist-lever-B 前臂朝右、铃头往右下」。错/对一对要并排看差异。
6. 改名：交付的 `*.kp.json` → `<id>.keypoints.json`；文件名与分镜 id 不同就改名（EP.05 `intro-thomas-A` → `hook-flare`），原名写进 index.json 的 `deliveredFile`，未改的原件存 `index-delivered.json`。
7. 全过 → `status: checked`。任一项不过 → 回机器人，不进 S05。

---

## 4. 真实例子（都在 `examples/`）

| 文件 | 看什么 | 为什么这样 |
|---|---|---|
| `ep02-passive-4rounds.md` | 被动开胯 5A→5C→5D→5E 四轮，每轮派单写法、开哥原话 | 前三轮缺「状态」和「两视角几何」；第四轮写成「侧面躯干水平、腿竖直 90°；正面 120°」一轮过 |
| `ep03-fig4-pair-oneshot.md` + `ep03-fig4-pair-spec.js.txt` | 坐姿四字错/对一对，一次写死，一轮交付 | 同一函数生成两半，只差脊柱和头，错版幅度 46°/45°；节奏写到 0.1 s |
| `ep04-wgs-spec-v1.txt` | 世界最伟大拉伸派单原文（P1–P5 五个关键姿势） | 先样帧（每机位 5 张）、每个姿势写侧面/斜前几何、手撑地重点、被动舒展 |
| `ep05-17-slots.md` + `ep05-wrist-index.json` | 17 个槽位的真实需求与交付 index.json | 动作统一 165 帧 5 段节奏；方向写成「画面上往哪」；keypoints 含道具点；A/B 同 id 要按 file 对账 |
| `ep02-reuse-list.txt` + `reuse-good-vs-bad.md` | 复用写法（带版本）与复用失败的例子 | 版本固定；复用前过四项核对 |

---

## 5. 好 vs 差

| 判断 | 差（被打回） | 好（定稿） |
|---|---|---|
| 状态 | EP.02 5C「分腿坐往前趴，胸口贴地」→ 开哥：「看起来都已经把胯打开了」 | 5E「四足撑地、两后腿向两侧张开、**还在训练中压不到底**，髋明显离地」 |
| 几何 | 5D「腿只开一半多，压不下去」（形容词） | 5E「侧面躯干水平、两腿竖直向下约 90°（髋在脚上方）；正面两腿张开约 120°」 |
| 被动观感 | 5A 手撑地、腿自己张开 → 「更像主动张腿发力」 | 被动 = 靠体重/地面压下去、身体放松、没有举腿 |
| 错对差异 | EP.01 托马斯缩腿第一版差异太小 | 「骨盆下沉 10–15 cm、膝屈 30–40°」；EP.03 腰屈 46°、头 45° |
| 方向 | EP.05 第一版 B 机位会镜像，「往左」在画面上朝右 | 「B：右肩后上方，避免镜像；pronation 铃头画面**左**倒」 |
| 名字 | 「往左偏 / 往右偏 / 往前偏」当动作名 | 标准名「单头哑铃内旋 / 外旋 / 前压抬起」，方向词只做提示 |
| 范围 | EP.05 第一单只列 6 段动作 | 一张单列全 17 段（动作 + 道具转台 + 推镜 + 扫帚 + 片头） |

---

## 6. 踩过的坑

- 不要只写动作名，要写「这一期要的状态」，因为机器人默认做标准完成态（EP.02 5C）。
- 不要写形容词（自然一点、明显一点、稍微、适当），要写角度/厘米/秒，因为机器人没法执行形容词（EP.02 5D）。
- 不要让错误示范「差一点」，要夸张到手机上一眼可见，因为差异小观众看不出（EP.01 缩腿、EP.06 拱背 5 cm）。
- 不要写「往左」不说机位，要写「画面上往左 + B 机位在右肩后上方」，因为镜像机位会把方向反过来（EP.05）。
- 不要在样帧前就让出整段，要先 2–4 张样帧过开哥，因为整段返工最慢（EP.02 5E 样帧通过 2 分钟后就交货）。
- 不要第 3 轮硬试同一效果，要第 2 轮不对就停下要示意图（EP.02 四轮、EP.06 开哥「不要再试」）。
- 不要用占位素材跑整片，要等 `checked` 后再进 S10（EP.02 v3 渲 943 帧白费）。
- 不要按 index.json 的 `id` 对账，要按 `file`，因为 A/B 两条同 id（EP.05 交付）。
- 不要留 `*.kp.json` 原名，要改成 `<id>.keypoints.json`，因为 prep_assets 只认这个名字（EP.05）。
- 不要把被否的试做版删掉，要标注留档（开哥 2026-12-01 10:33）。
- 不要把素材名叫错（Air Flare 不能叫托马斯，EP.01/EP.02 复盘）；名称以 catalog / 交付 index.json 的 note 为准。
- 机器人干活时收不到新消息：派出后不改单；需求变了，立即通知它「停在出片前」，等新单。

---

## 7. 合格标准

### 7.1 机器检查（`checks/S04-assets.js`，每条返回 `{id, ok, msg, fix}`）

| id | 判定规则 | 阈值 / 例 | fix |
|---|---|---|---|
| `coverage` | storyboard 每个 key 的每个 `assets[]` 在 assets.json 都有一条（按 id，或按 new 的 key+role） | 缺 0 条 | 「补上 <key>/<role> 的素材条目」 |
| `version-pinned` | `source` 为 `posehub:` 时匹配 `^posehub:[a-z0-9-]+@r\d+-v\d+$`；为 `local:` 时带 `@` + 8 位 hex | 出现 `@stable/@beta/@dev` 或无 `@` 即失败 | 「写具体版本号，例 @r2-v24」 |
| `catalog-exists` | `posehub:` 的 id@版本 在 catalog 里存在 | — | 「id 或版本不存在，别编造」 |
| `reuse-check` | `status: reuse` 的条目 `reuseCheck` 四项（activePassive/direction/contact/state）都非空且 `ok:true` | 4/4 | 「逐项对口播核对后填写」 |
| `id-format` | 新素材 id 匹配 `^[a-z0-9]+(-[a-z0-9]+)*(-[AB])?$`；`kind: body` 的以 `-A`/`-B`/`-side`/`-q34`/`-q34r`/`-wrong-side`/`-right-side` 之一结尾；`kind: prop` 的以 `props-` 开头（EP.05 `props-stool`）；片头槽 `hook-*` 例外（EP.05 `hook-flare`）；与 S03 建议 id 一致 | — | 「按 <类>-<动作>-<机位> 命名，id 沿用 S03」 |
| `spec-fields` | asset-spec.md 每个 `N<n> <id>：` 段都含：状态、侧面、正面、主动/被动（含「主动」或「被动」）、秒数、只动、机位、循环、keypoints；文件头含 分支、交付、模型、720×1440、30fps、样帧 | 9/9 + 6/6 | 「<id> 缺 <项>」 |
| `no-vague` | spec 中出现 自然一点/明显一点/稍微/适当/尽量好看/大概 且同一句没有数字 | 0 处 | 「把形容词换成角度/cm/秒」 |
| `numbers` | 每个新素材段至少 3 个带单位的数字（°、cm、s/秒、帧） | ≥3 | 「几何和秒数写成数字」 |
| `sec-frames` | 每段秒数相加 = `seconds`（±0.05），`frames` = round(seconds×30) | EP.05 5.5 s ↔ 165 | 「秒数相加与总帧数对不上」 |
| `pair-aligned` | 有 `pairWith` 的两条：camera 相同、frames 相同、sections 相同；spec 段含「逐帧对齐」与「只差」 | 全等 | 「错/对必须同机位同帧数同分段」 |
| `keypoints-needed` | S03 events / S08 将要用的叠加关节（ring、arc-arrow、line-arrow 的 joint）都在该素材 `keypoints[]`；复用素材 catalog 无 keypoints 时 `keypoints[]` 必须为空 | — | 「补 keypoints 或去掉该叠加」 |
| `sample-gate` | 新素材 `status` ∈ {samples-ok, delivered, checked} 时必须有 `samples.approvedBy`、`approvedAt`、`quote` | — | 「样帧没过开哥」 |
| `round-limit` | 同一新素材 `samples.rounds` ≥ 3 且没有开哥给的参考图记录 → 失败 | rounds ≤ 2 | 「停下问开哥要示意图」 |
| `arrival` | `status: checked` 的条目：`arrival.sha256` = index.json sha256；`size` = [720,1440]；`fps` = 30；`frames` = index.json frames；`arrival/<id>-sheet.jpg` 存在；`direction` 非空 | 全等 | 「重做到货抽查」 |
| `kp-name` | 到货目录里不存在 `*.kp.json`；每个要 keypoints 的素材有 `<id>.keypoints.json` 且其 `frames` 长度 = 素材帧数 | — | 「改名 / 补 keypoints」 |

### 7.2 自审清单（交件前自己逐条打勾，写进 handoff.notes）
- [ ] 每个复用素材我都看过 3 帧拼图，不只看了名字。
- [ ] 每个新做动作：读一遍口播那句，再读 spec，状态和主动/被动对得上。
- [ ] 错误示范缩到手机大小（拼图宽 360 px）还能一眼看出和正确的差别。
- [ ] 所有方向都写成「画面上往哪」+ 机位。
- [ ] 动作名是标准名；方向词只出现在「怎么做」里。
- [ ] 本期所有要新做的画面都在这一张单上（道具、推镜、片头都算）。
- [ ] 样帧自审表（模板 E）已填，开哥确认原话已记录。

---

## 8. 退回条件 与 交接

退回本站（重做）：
- 来源不带版本、用了通道名、catalog 查无此 id。
- 新做单缺 9 项中任一项，或几何只有形容词。
- 错/对一对机位或帧数不同。
- 到货抽查不全（缺 sha / 帧数 / 拼图 / 方向结论）。

退回上游（`handoff.upstreamIssue`）：
- 分镜里某画面和口播字面矛盾（主动/被动、方向）→ `{station:"S03-storyboard", what:"<key> 口播说被动，画面要求的是主动举腿"}`。
- 口播描述的起始姿势和动作本身矛盾 → S02（EP.05「重的一头朝前」与「朝上」矛盾，删句）。

`handoff.json` 写：
```json
{
  "notes": "复用 7 条（全部 @版本，四项核对过）；新做 2 条：pushup-plus-right-side-B、pushup-plus-wrong-side-B（错/对一对，side，逐帧对齐只差上背），样帧 2 张已过开哥 23:10「可以」；到货抽查 2/2 过。自审清单 7/7。",
  "questions": [],
  "upstreamIssue": null
}
```
新做素材未到货时 notes 必须写：「<n> 条为占位，S10 不得开始」。

---

## 9. 结构变更（相对旧卡）

`assets.json` 每条在旧字段 `id, source, crop, keys, keypoints, spec` 之外新增：
- `status`：`reuse` | `spec-sent` | `samples-ok` | `delivered` | `checked`。
- `reuseCheck`（仅 reuse）：`{activePassive, direction, contact, state, ok}`。
- `new`（仅新做）：`{kind("body"|"prop"), camera, shot, seconds, frames, loop, sections[{phase,startFrame,endFrame}], pairWith?, onlyDiff?}`（kind/camera/shot 沿用 S03 取值）。
- `samples`（仅新做）：`{files[], rounds, approvedBy, approvedAt, quote}`。
- `arrival`（仅新做且已到货）：`{sha256, size, fps, frames, sheet, direction, renamedFrom?}`。
- `source` 新增 `local:<路径>@<commit8>` 写法。
新增输出目录 `samples/`、`arrival/`。`output.example.json` 已同步。
