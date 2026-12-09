# S05-import · 建工程与素材导入

类型：⚙️ 自动工位　确认点：否
一句话：建好本期工程（复制骨架、清掉上期场景键），把 S04 定下的素材取进来、校验、抽帧、算外框，缺的素材先占位；到货后按固定五步换掉占位。模型不做判断，工具照本卡执行，检查器逐条拦。

---

## 1. 目的 / 上下游 / 输入 / 输出

- 上游：S04-assets（`assets.json`，只导入 `status` 为 `reuse` 或 `checked` 的；`spec-sent`/`samples-ok`/`delivered` 一律占位）。
- 下游：S08-shots（读 `media/index.json` 的 box、edges、refit、joints），S10-render（有占位就不许开始）。
- 输入：
  - `assets.json`
  - PoseHub 通道 / catalog（`posehub:id@版本`），新做素材交付分支（`codex/vid-epNN-<slug>` 的 `deliver/epNN-<slug>/`）
  - `script.json`（S02 定稿；用于生成 `lines/zh.json` 和本期 key 集合）
  - `brief.json`（期号、标题、App）
- 输出（文件名不变）：
  - `media/index.json`：每个素材一条（结构见 §9、`output.example.json`）。
  - `src/assets/pose/<id>/NNN.webp` + `src/assets/pose.json` + `src/assets/kp-<id>.json`。
  - `out/check/import/<id>-sheet.jpg`：每个真素材 0/中/末帧拼图（给 S09）。
  - `src/README.md` 顶部一段：本次导入记录 + 「到货换素材五步」（有占位时）。
  - `handoff.json`（自动生成）。

---

## 2. Hark 的做法

### 2.1 建工程（每期第一次跑本站时做一次）
1. 新建 `breaking-sci/epNN-<slug>/src/`，从 `TEMPLATE/src/` 复制（或上一期 `src/`），**排除** `voice/`、`assets/pose`、`assets/tl-*`、所有 `*-vN*` / `*-v1ph*` / `*-v2pre*` 留档、`__pycache__`。上一期目录一个字节都不改。
2. `lines/zh.json` 由 `script.json` 生成：`[{key, text, rate?, silent?}]`，text 原样（含 `|` `^`）。生成后检查：去掉 `|` `^` 后与 script.json 逐字相同。
3. `episode.json`：`ep`、`title`、`section`、`app{name, sub, icon, badges}` 从 brief 填；`clips` 只保留本期 key。
4. 片尾行固定：`{"key": "tag", "text": "", "silent": 2.6}`。
5. **清上期场景键**（必做，见 §2.5 检查 `stale-keys`）：本期 key 集合 = script.json 的 key。在 `music.py`、`mix.py`、`timeline.py`、`timing.json`、`episode.json`、`shots.json`（若已有）、`index.html` EPISODE 段里，用下面的正则找出所有场景键，不在本期集合里的全部列出，**报错停下**：
   ```
   S\[['"]([\w-]+)['"]\]     B\[['"]([\w-]+)['"]\]     key\s*===?\s*['"]([\w-]+)['"]
   scene\w*\(t,\s*['"]([\w-]+)['"]\)     ^(LEAD|TAIL|MINAFTER)\s*=\s*\{…\} 里的键
   ```
   例（EP.03）：music.py 第 121、146 行还是 EP.02 的 `S['ex1']` → audio 步骤 `KeyError: 'ex1'`，改成本期 `demo`，原文件存 `music-v1ex1.py`。
6. 建完立刻跑一次 S06 配音 → S07 时间线 → `make.sh zh audio`（工作台「混音」）：残留键最早在这里暴露。

### 2.2 取货与校验（每个素材）
1. **只读取货**：PoseHub 来源按 `id@版本` 从 catalog 下载；交付分支用 `git fetch` + `git show <分支>:deliver/…/<file> > media/…` 或 `git archive`，不切分支、不提交。
2. 文件放 `media/<本期子目录>/<id>.rgb-alpha.mp4`；keypoints 放同目录 `<id>.keypoints.json`。交付名是 `*.kp.json` 的改名；文件名与 id 不同的改名，原名写进 `deliveredFile`，交付原件存 `index-delivered.json`（EP.05 `intro-thomas-A` → `hook-flare`）。
3. 校验（任一不过即停）：
   - `sha256` = catalog / 交付 index.json 的值。历史 pack 没有官方 sha 时，自算并标 `shaSource: "local"`（工作台 2026-12-08 r2-v20/r2-v18/r2-v24 就是这样）。
   - `ffprobe` 得 `720,1440,30/1,<frames>`，frames = index.json。
   - alpha 有效：第 0 帧下半（alpha）灰度均值在 0.02–0.98 之间（全黑 = 没 alpha，全白 = 没抠底）。
   - **按 `file` 对账，不按 `id`**：EP.05 交付 index.json 的 A/B 两条 id 相同，只靠 camera 区分。
4. 拼图：取 0 / 中 / 末帧的上半 RGB 拼成 `out/check/import/<id>-sheet.jpg`；中帧优先取 sections 里「停/定格」段的中点（EP.05 165 帧取 75）。

### 2.3 抽帧、外框、keypoints（prep）
1. 跑 `prep_assets.py`（工作台渲染队列串行；沙盒里走 `/workspace/bin/heavy`，**先写成文件再跑**，heavy 不吃 heredoc）。
2. 每个素材按 `assets.json.crop.step` 抽帧：`select='not(mod(n,step))'`，缩放到 640×1280，上半 RGB 去预乘、下半 alpha 合成 RGBA WebP → `assets/pose/<id>/NNN.webp`。
   - 记 `step` 和 `importedFps = 30/step`。**以后所有帧号（drive、keypoints、sections）都写源 30 fps 帧号**，引擎用 `源帧 / step` 取图。EP.03 `leanF` 的 6 → 30 是 step 3 下的导入帧 = 源帧 18 → 90。
   - 已经抽过帧的来源不要再抽一次：工作台 2026-12-08 App 手部动画源 204 帧，promo 已每 2 取 1，EP.05 又 `[::2]` → 实际要 step 4、15 fps、51 帧（2 倍速）；按 step 2 导入就错了。
3. **box**：每帧 alpha > 20 的像素外框取并集，除以 640 → `[x0, y0, x1, y1]`（0..1，相对 RGB 半幅），写进 pose.json 和 media/index.json。
4. **edges**（近景截断边）：`left = x0 < 0.02`、`top = y0 < 0.02`、`right = x1 > 0.98`、`bottom = y1 > 0.98`。任一为真 → `edgeFade: 0.2`，引擎对这些边做 20 % 宽度的 alpha 渐隐（EP.05 `edgeFaded()`，本目录 `ep05-edgeFaded.js`）。EP.05 真实值：pronation-B box `[0.0, 0.0, 0.6844, 0.9984]` → left/top/bottom；setup-A `[0.0, 0.0, 0.9109, 0.9984]` → left/top/bottom；全景 A `[0.2, 0.0938, 0.8047, 0.9406]` → 无。
5. **refit**（外框变了要重调摆位）：若该素材替换了占位或上一版素材（`prevBox`），算 `boxDelta = max(|新−旧|)`：
   - `boxDelta ≤ 0.02` → `refit: false`，S08 直接复用旧坐标（EP.02 5E 对 5A：0.0063 → 复用 v2 坐标）。
   - `boxDelta > 0.02` → `refit: true`，S08 必须重调缩放/位置并用 4 张关键帧复查（EP.03 占位 3/4 → 新 side：缩放 480 → 560；EP.02 5D 对 5A 差 0.19，用了另一套坐标）。
6. keypoints：`<id>.keypoints.json` 的 px（720 RGB 半幅）÷ 720 → `assets/kp-<id>.json`：`{joints:[…], frames:[[[x,y]…]…]}`，长度 = 源帧数。
7. 素材多时拆步：EP.05 prep 17 段 + App 帧一步超过 120 s 命令上限 → App/图标/徽章拷贝拆成单独一步。

### 2.4 占位（S04 还没 `checked` 的素材）
- 不画示意图。media/index.json 写 `status: "placeholder"`，引擎在该槽画**深色底 + 小字「待渲染：<文件名>」**（EP.05 v2 方式）。
- 需要先看构图时可借一个现成素材当占位（EP.03 用 o-seated-fig4 ×2），此时 `status: "placeholder"`、`placeholderFrom: "<借用的 id>"`，引擎在 y 1262 加黄字「占位素材 · 待换」。
- 有任何占位：handoff.notes 写「n 个占位，S10 不得开始」；S06–S09 照常做。
- `src/README.md` 顶部写「到货换素材五步」（§2.5），把每个占位槽的当前摆位数值写进去，到货后只改数值。

### 2.5 到货换素材五步（照 EP.03 原文，EP.03 到货后 17 分钟出整片）
1. **取货 + 校验**：同 §2.2（sha256 / 720×1440 / 30 fps / 帧数 / 拼图）。
2. **prep**：重跑本站导入，打印新 box、edges、boxDelta。
3. **切开关**：`media/index.json` 该条 `status: "real"`，episode.json 占位开关置 false（EP.03 `clips.wrongPlaceholder=false`）。
4. **复位与叠加点**：`refit: true` 的交 S08 重调（缩放、y）；叠加点改读新素材 keypoints 定格帧（EP.03 WPL/WPR 错对各一套）。
5. **自查**：不重配音、不改时间线；文字变了才重跑 make_font；S09 关键帧拼图过了再进 S10。

---

## 3. 真实例子（`examples/`）

| 文件 | 看什么 | 为什么 |
|---|---|---|
| `src-copy-and-scene-keys.md` | 每期从哪复制；EP.03 `ex1` 残留 KeyError；工作台 EP.109 `L1/L2/L3` 键静默降级成无 3D | 残留键必须报错停下，不能跳过 |
| `ep03-music-key-diff.txt` | music.py 里 `S['ex1']` → `S['demo']` 的真实 diff | 键写死在配乐脚本里，最容易漏 |
| `swap-steps-ep02-ep03-ep05.md` | 三期占位方式和换素材步骤原文、到货后的真实摆位改动 | 占位接全片 + 五步换货，到货十几分钟出片 |
| `pose-boxes-ep02-ep05.json` | 真实 box：5A/5D/5E、EP.05 17 段 | 用来理解 edges 和 boxDelta 阈值 |
| `ep05-edgeFaded.js` | 截断边 20 % 渐隐的原代码 | 引擎照搬，不重写 |

---

## 4. 好 vs 差

| 判断 | 差 | 好 |
|---|---|---|
| 上期键 | EP.03 复制后 music.py 留 `S['ex1']` → audio KeyError | 建工程后 grep 全部场景键，不在本期集合就报错；先跑 audio 暴露 |
| 缺键处理 | 工作台 EP.109：键对不上 → 静默降级为只有字幕 | 缺键/缺素材报错停下，QC 逐段检 3D 人物 |
| 占位 | EP.02 v3 用 5D 占位就渲了 943 帧 | 占位只做到关键帧拼图；有占位 S10 拦住 |
| 外框 | 新素材比占位小还用旧缩放（EP.03 480） | boxDelta > 0.02 → refit，EP.03 改 560 后 4 张关键帧复查 |
| 近景边 | EP.05 B 近景直接贴，画面中间一条硬边 | box 贴边的边做 20 % 渐隐 |
| 对账 | 按 index.json id 对账，A/B 同 id 互相覆盖 | 按 file 对账 |
| 抽帧 | App 动画按 step 2 导入（实际要 step 4） | 先查来源已抽过几次，再定 step，帧号一律用源 30 fps |

---

## 5. 踩过的坑

- 不要只看本期新写的文件，要 grep 整个 src 的场景键，因为上期键藏在 music.py / timeline.py（EP.03 `ex1`）。
- 不要缺键时降级出片，要报错停下，因为降级成片 QC 会误判通过（工作台 EP.109，2026-12-08）。
- 不要用占位跑 1080 整片，要等全部 `real`，因为素材一换整片作废（EP.02 v3 943 帧）。
- 不要在沙盒里 `heavy -- python - <<EOF`，要先写成 .py 文件再 heavy，因为 heavy 放后台、stdin 进不去，脚本静默不跑（EP.05）。
- 不要一步 prep 17 段 + App 帧，要把 App/图标拷贝拆开，因为超过 120 s 命令上限（EP.05）。
- 不要保留 `*.kp.json` 原名，要改 `<id>.keypoints.json`，因为 prep 按这个名字找（EP.05）。
- 不要要求每帧都有 hands 数据，要按来源实际：thomas 81 帧里 78 帧有 hands（54/55/57 空），与 EP.05 原片一致（工作台 2026-12-08 16:58，Hark 自己之前说错过）。
- 不要删被替换的素材，要留在 media/ 和 prep 清单里标「unused」（EP.02 5D「kept on disk but unused」）。
- 不要改上一期的任何文件，要复制后在本期改（每期 README 首行都写了「X untouched」）。

---

## 6. 合格标准

### 6.1 机器检查（`checks/S05-import.js`）

| id | 判定规则 | 阈值 | fix |
|---|---|---|---|
| `lines-exact` | `lines/zh.json` 每句去掉 `\|` `^` 后 = script.json 对应句；key 顺序一致；最后一条 `{key:"tag", text:"", silent:2.6}` | diff 为空 | 「lines 必须逐字等于定稿」 |
| `stale-keys` | 按 §2.1-5 正则扫描的场景键 ⊆ 本期 key 集合 ∪ {`tag`} | 0 个残留 | 「<文件>:<行> 还有上期键 <key>」 |
| `sha256` | 每个 `real` 素材 sha256 = 来源值（`shaSource:"local"` 的跳过比对但必须有值） | 全等 | 「重新取货」 |
| `spec` | width 720、height 1440、fps 30、frames = 来源 index/catalog | 全等 | 「素材规格不对，退 S04」 |
| `alpha` | 第 0 帧 alpha 半幅均值 ∈ [0.02, 0.98] | — | 「没有 alpha 或没抠底」 |
| `file-key` | media/index.json 里 `file` 唯一 | 0 重复 | 「按 file 去重」 |
| `keypoints` | assets.json 要求的 joints ⊆ kp 文件 joints；kp frames 长度 = 源帧数；坐标 ∈ [0, 720] | — | 「缺 <joint> 或帧数不符」 |
| `kp-name` | media 目录不存在 `*.kp.json` | 0 个 | 「改名 <id>.keypoints.json」 |
| `box` | 每个 real 素材有 box，0 ≤ x0 < x1 ≤ 1、0 ≤ y0 < y1 ≤ 1，面积 ≥ 0.02 | — | 「prep 失败或素材全透明」 |
| `edges` | `edges` 与 box 按 0.02 / 0.98 阈值重算一致；任一边为真时 `edgeFade = 0.2` | 一致 | 「重算 edges」 |
| `refit` | 有 `prevBox` 的：`boxDelta` 按 max 绝对差重算一致；`refit = boxDelta > 0.02` | 一致 | — |
| `step` | `importedFrames = ceil(frames / step)`，`importedFps = 30 / step` | 一致 | 「导入帧数不对」 |
| `sheet` | 每个 real 素材 `out/check/import/<id>-sheet.jpg` 存在 | — | 「补拼图」 |
| `placeholder-gate` | 统计 `status:"placeholder"` 数；>0 时 handoff.notes 含「S10 不得开始」，且 S10 状态不能是进行中 | — | 「有占位不许渲整片」 |
| `prev-untouched` | 上一期 src/ 目录 mtime 与 sha 清单在本站运行前后不变 | 0 变化 | 「不许改上一期文件」 |

### 6.2 自审清单（工具运行后由领工位的模型看一眼，写进 handoff.notes）
- [ ] 打开 3 张拼图：人物方向、错/对差异和 S04 `arrival.direction` 写的一致。
- [ ] `refit: true` 的素材都已在 handoff.notes 点名给 S08。
- [ ] `edges` 为真的素材都是近景/推镜（全景素材贴边 = 交付取景有问题，退 S04）。
- [ ] README 顶部这一段写了：日期时间（CST）、导入了哪些、占位哪些、换素材五步里每个槽当前数值。

---

## 7. 退回条件 与 交接

退回 S04（`upstreamIssue`）：sha 不符、规格不符、缺 keypoints、全景素材主体被截断、交付名与 assets.json 对不上。
本站重跑：stale-keys、lines-exact、step、box/edges 计算错。

`handoff.json`（自动生成）示例：
```json
{
  "notes": "导入 9 条（real 7 / placeholder 2：pushup-plus-right-side-B、pushup-plus-wrong-side-B，S10 不得开始）。refit：无。edges：t-x-B left/top/bottom → 渐隐 0.2。上期键残留 0。lines 逐字一致。",
  "questions": [],
  "upstreamIssue": null
}
```

---

## 8. 与其他卡的关系
- 摆位数值（缩放、y、叠加点）本站不定，只给 S08 `box / edges / refit / joints`。
- 到货抽查的「看方向、看差异」在 S04 做；本站只做机器能判的校验，并复用 S04 的结论。

---

## 9. 结构变更（相对旧卡）

旧卡只有 `media/index.json` 字段 `文件、帧数、fps、box、sha256、keypoints 文件`。本卡固定为（`output.example.json`）：
- 顶层：`episode`、`copiedFrom`、`keys[]`（本期 key 集合）、`staleKeys[]`（应为空）、`placeholders`（数量）、`clips[]`。
- 每条 clip：`id, file, source, deliveredFile?, sha256, shaSource("index"|"catalog"|"local"), size, fps, frames, step, importedFrames, importedFps, sections[], box, edges{left,top,right,bottom}, edgeFade, prevBox?, boxDelta?, refit, keypoints(路径), joints[], sheet, status("real"|"placeholder"), placeholderFrom?`。
- 新增输出 `out/check/import/<id>-sheet.jpg` 与 README 顶部导入记录。新增 `output.example.json`（旧卡没有）。
