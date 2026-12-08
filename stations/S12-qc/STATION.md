# S12-qc · 成片质检

类型：⚙️ 自动（qc 脚本）+ 🤖 模型判定（看拼图）　确认点：🛑 是（开哥看成片）

> 一句话：**机器先量规格（帧数、时长、响度、真峰、Tag、禁词），再逐段确认每个该有 3D 人物的 key 真有 3D 人物；模型看 6 帧拼图和关键时刻帧；全过才把本机路径 + 读数 + 拼图交开哥。** 有一条 fail 就不交。

---

## 1. 目的

在开哥看之前拦住所有能机器发现的问题，尤其是「规格全对但画面是空的」这种（EP.109）。

## 2. 上下游

- 上游：S11-mix（成片 mp4）。复核时还读 S10 的 `render-<lang>.json`、S08 的 `shots.json`、S07 的时间线。
- 下游：开哥确认后 → S13-english（中文过了才做英文）、S14-archive。

## 3. 输入

| 输入 | 用来 |
|---|---|
| `out/<name>.mp4` | 被检对象 |
| `assets/tl-<lang>.json` | 帧数、时长、每个 key 的起止、tag 长度 |
| `shots.json` | 哪些 key 有 3D 镜头、3D 镜头的 from/to |
| `out/render-<lang>.json` | S10 的 keyProbe（逐段 3D 探测）、timelineVersion |
| `lines/<lang>.json` + `episode.json` + shots.json 里的文字 | 禁词、英文版残留中文 |
| 本期 README「自检抽帧」时间点 | 关键时刻（每条 3–4 个 + 片尾） |

## 4. 输出

| 输出 | 谁写 |
|---|---|
| `out/check/<name>-qc.json` + `<name>-qc.md` | 自动 |
| `out/check/<name>-6frames.jpg`（6 帧，每帧 360×640，横排 2160×640，左下角黄字时间） | 自动 |
| `out/check/<name>-keyframes.jpg`（README 关键时刻 + 每个 3D key 中点一帧） | 自动 |
| `qc-review.json` | 模型（结构见 `output.example.json`） |

---

## 5. Hark 的做法（照做）

### 5.1 机器量规格（命令都是只读、轻量的）

```
ffprobe -v error -count_packets -show_entries stream=codec_type,width,height,r_frame_rate,nb_read_packets,duration:format=duration,size -of json <mp4>
ffmpeg -hide_banner -nostats -i <mp4> -af ebur128=peak=true -f null -    # 取 Summary 里 I: 和 Peak:
```
（Hark 英文版用的就是这两条，见 `examples/en-verify.sh`；工作台 `TEMPLATE/tools/qc.py` 同口径。）

### 5.2 逐段查 3D 人物在场（必须做，不能用全片平均）

对 shots.json 里每个含 3D 镜头（`clip` / `ab-cut` / `compare` / `tiles`）的 key：
1. 取该 key 3D 镜头的 from→to 区间，在 25 %、50 %、75 % 三个时间点各抽 1 帧：`ffmpeg -ss <t> -i <mp4> -frames:v 1 -f rawvideo -pix_fmt rgb24 -`。
2. 在人物区 x 120–960、y 600–1270（字幕区 y ≥ 1272 不算）每隔 2 像素取样，亮度 `0.2126R+0.7152G+0.0722B > 90` 的占比 = subjectRatio。
3. 三帧取最大值。**每个 key 单独判** ≥ 0.02；EP.05 真片实测 0.10–0.20。
4. 再和 S10 `render-<lang>.json.keyProbe` 对一遍：S10 说有、S12 量不到 → 也算 fail（说明 mux 用错了视频）。
5. 列表要全：shots.json 有 3D 镜头的 key 数 = 被检 key 数。漏检一个 = fail。

为什么：EP.109（2026-12-08 工作台第二轮验收）键对不上，整片静默降级成「深色底 + 字幕」，QC 用的是「全片若干帧亮像素**平均**」，字幕和标题字够亮，20/21 判通过。逐 key + 每 key 三帧 + 对 S10 记录，三道一起才拦得住。

### 5.3 6 帧拼图 + 关键时刻

- 6 帧位置固定：时长 × 6 % / 22 % / 42 % / 62 % / 82 % / 98.5 %。98.5 % 必须落在 tag 里（tag 起点 < 0.985×时长）。
- 关键时刻：抄本期 README「自检抽帧」的时间点，例 EP.05 zh v2.2：41.4 s（内旋「往左倒 ←」弧箭头向左）、51.9 s（ex3 A→B 切点，近景同一静止姿势，名字大字淡出中）、54.5 s（前压「往前压 ↘」弧箭头右下）、78.0 s（片尾 tag）。en v1.1：37.8 / 48.1 / 50.3 / 72.8 s。
- 再加每个 3D key 的中点一帧，拼成 keyframes 图。

### 5.4 模型看图（逐帧写进 qc-review.json）

每一帧判这 8 条，任一条不对 = 这一帧 `ok: false`，写清哪条：
1. 有 3D 人物（section 标题卡、app 段、tag 除外）。
2. 人物在 y≈600–1270，不被字幕压住。
3. 字幕整行在画内，没有截断；英文字幕在 x 24–940 内、底部 400 px 之上。
4. 没有「待渲染」「占位素材 · 待换」「NOT RENDERED」「placeholder」字样。
5. 箭头/圈对准关节（手腕、铃头）；方向与口播一致（内旋向左、外旋向右、前压右下——EP.05）。
6. 取景框四角左右对称（左右各约 115 px，x0 115 / x1 965）。
7. 英文版：没有中文字。
8. 最后一帧是 Tag：图标 + App 名 + App Store / Google Play 两个徽章 + 署名行，不压字幕。

### 5.5 交开哥（🛑）

全部 OK 才交。一条消息里写：
```
EP.05 zh v2.2 成片：<本机绝对路径>
78.60 s / 2358 帧 / 1080×1920 30 fps / <大小> MB / −14.4 LUFS / 真峰 <TP> dBTP / SHA-256 <64 位>
QC 全过（14/14），逐段 3D：12/12 段在场
附：6 帧拼图、关键帧图
```
- 只报**本机绝对路径**，不上传云盘（开哥 2026-12-03 23:38、2026-12-04 00:24「云盘旧版不用管，只要本机路径，自己去取」）。
- 不发布、不发群公告；发布只有开哥决定。
- 开哥说「可以」「挺好」「还可以」= 已定。真实：EP.02 v3「这一版做得挺好的」、EP.03 v1「挺好的」（一轮过）、EP.05 zh v2.1「还可以」+ 要中英都准备好。
- 开哥提意见 = 回到对应站，版本号 +1（例：2026-12-03 23:35 开哥看出取景框左右不对称 x0 70 / x1 920 → 改 x0 115 / x1 965，8 条中英全部重渲 v*.1/v3.2）。

---

## 6. 真实例子（看 examples/，注意为什么这样）

| 文件 | 是什么 | 注意 |
|---|---|---|
| `examples/en-verify.sh` | Hark 英文版成片检查脚本（EP.01–04 en 都跑过） | 一次输出：时间线 vs 帧数 vs 文件时长、tag 长度 OK/TOO LONG、禁词、残留中文、ebur128 I/Peak、6 帧拼图 |
| `examples/ep03-en-v1-6frames.jpg` | EP.03 en v1 的 6 帧拼图（4.5 / 16.6 / 31.8 / 46.9 / 62.0 / 74.5 s） | 前 5 帧都有 3D 人物（坐姿、臀肌标注、Air Flare 对比、坐姿四字、BUY 1 GET 1）；第 4 帧字幕在淡入淡出中有重影，是正常的过渡帧；第 6 帧是 FlareLab Tag（图标、名称、两个徽章、署名、Search "FlareLab"）。**合格的样子** |
| `examples/ep03-zh-v1-frames.jpg` | EP.03 zh v1 出片后 Hark 自己抽的帧 | 交片前自查用 |
| `examples/keyframes-ep05-zh-v2.2.txt` | EP.05 zh v2.2 的 24 个关键帧时间 | 3D 动作段（38.0–56.6 s）抽得最密：每个 A→B 切点前后各 1 帧 |

真实读数（全部交过开哥）：

| 片 | 帧数 | 时长 | 响度 | Tag |
|---|---|---|---|---|
| EP.02 zh v3 | 2608 | 86.93 s | −14.2 | 2.88 s |
| EP.03 zh v1 | 2540 | 84.67 s | −14.1 | — |
| EP.04 zh v1 | 2114 | 70.467 s | −14.1 | 2.88 s |
| EP.05 zh v2.2 | 2358 | 78.600 s | −14.4（zh.m4a） | 2.6 s（静音场景） |
| EP.01 en v1 | 2129 | 70.97 s | −14.1 | 2.2 s |
| EP.02 en v1 | 2288 | 76.27 s | −14.0 | 2.2 s |
| EP.03 en v1 | 2269 | 75.63 s | −14.0 | 2.2 s |
| EP.04 en v1 | 1999 | 66.63 s | −14.0 | 2.2 s |
| EP.05 en v1.1 | 2207 | 73.567 s | −14.0 | 2.6 s |

---

## 7. 好 vs 差

| 判断 | 差（真实发生过） | 好 |
|---|---|---|
| 3D 在不在 | EP.109：全片平均亮像素 ≥ 0.02 → 通过，实际整片没有 3D 人物 | 逐 key、每 key 3 帧、取最大，每 key ≥ 0.02，再对 S10 keyProbe |
| 音画同源 | EP.103 #7：画面 22.03 s、音轨 18.83 s —— 这一条 QC 拦住了（好例子） | 音视频时长差 ≤ 0.1 s 必查 |
| 取景框 | EP.01–04 v1：四角左右不对称（x0 70 / x1 920），QC 没查，开哥 2026-12-03 23:35 看出来，8 条重渲 | 第 6 条：拼图上量左右边距，各约 115 px |
| 中英一致 | EP.04：英文版渲染机在本机补了下方两个角，中文版只有上两角，改动没进分支 | 同一期中英拼图并排看一遍，版式差异写进 notes |
| 交付 | 传云盘、发群 | 只报本机绝对路径 + 读数 + 拼图 |

---

## 8. 踩过的坑

- 不要用全片平均判断有没有 3D，要逐 key 判，因为 EP.109 字幕-only 片被平均值判过（工作台 2026-12-08）。
- 不要只量 mix.wav，要量成片 mp4 的 I 和真峰，因为 AAC 编码后真峰会变（S11）。
- 不要只看 6 帧，要加 README 的关键时刻和每个 3D key 中点，因为 6 个百分比点常常落在字幕过渡或标题卡上，看不到箭头方向（EP.05 zh v2.2 的箭头方向要在 41.4 s、54.5 s 才看得出）。
- 不要把「待渲染」小字当成可接受，要判 fail，因为那是缺素材的占位（EP.05 v1ph / v2 预览阶段画面上有「待渲染：<文件名>」）。
- 不要漏查取景框对称，因为开哥一眼看出 x0 70 / x1 920 不对称，8 条全部重渲（2026-12-03）。
- 不要 qc 有 fail 还交开哥「先看看」，要先修，因为开哥只看最终结果（2026-11-30「我只看最后的结果」）。

---

## 9. 合格标准

### 9.1 机器检查（给 `checks/S12-qc.js`）

| id | 判定规则 | 阈值 | fix |
|---|---|---|---|
| `resolution` | width×height、r_frame_rate | 1080×1920，30/1 | 回 S10 |
| `frames` | 视频 nb_read_packets = round(tl.duration×30) | 差 0 | 回 S10 补段 |
| `duration` | format.duration 与 tl.duration | ≤ 0.1 s | 回 S11 |
| `av-length` | 音频流 duration 与视频 | ≤ 0.1 s | 回 S11（同源） |
| `loudness` | ebur128 Summary I | −14 ± 0.5 LUFS | 回 S11 |
| `true-peak` | ebur128 Summary Peak | ≤ −1.0 dBTP | 回 S11 |
| `tag` | tl.scenes.tag 长度 | 0 < len ≤ 3.0 s | 回 S07 |
| `total` | 时长 | ≤ 90 s | 回 S02（删句，要开哥同意） |
| `banned-zh` | lines/zh.json + episode.json + shots.json 文字（去注释）含：医疗 医学 治疗 疗效 治愈 根治 康复 复健 理疗 缓解 止痛 镇痛 消炎 防伤 预防受伤 防止受伤 避免受伤 诊断 处方 药物 横叉 一字马 | 0 处 | 回 S02/S08 |
| `banned-en` | 正则 `\b(medical|medicine|treat(ment|s|ing)?|cure[sd]?|therap\w*|injur\w*|rehab\w*|reliev\w*|relief|pain\w*|heal\w*|prevent\w*|diagnos\w*|doctor)\b`（i） | 0 处 | 回 S13 |
| `cjk-left`（仅 en） | 文字里 `[\u4e00-\u9fff]` | 0 处 | 回 S13 |
| `key-3d` | 5.2：每个 3D key 三帧最大 subjectRatio | 每 key ≥ 0.02 | 回 S08/S05，写明哪个 key |
| `key-3d-coverage` | 被检 key 数 = shots.json 中含 3D 镜头的 key 数，且每个都在 render-<lang>.json.keyProbe 里 ok | 全等 | 补检 |
| `no-placeholder-text` | shots.json/episode.json 文本无 `占位` `待渲染` `待换` `NOT RENDERED` | 0 | 回 S05/S08 |
| `tag-frame` | 98.5 % 时间点 ≥ tl.scenes.tag 起点 | 是 | 回 S07 |
| `sheet` | `<name>-6frames.jpg` 存在，2160×640 | 是 | 重抽 |

### 9.2 模型自审（写进 qc-review.json，每帧一条）

- [ ] 5.4 的 8 条逐帧判完，6 帧 + 关键时刻帧 + 3D key 中点帧都在列表里。
- [ ] 每个 `ok: false` 写了 `issues`（哪一条、画面上看到什么）和 `backTo`（退回哪一站）。
- [ ] 箭头方向与口播核对过（读 lines 里该 key 的原文）。

### 9.3 🛑 开哥

- [ ] 开哥回复「可以 / 挺好 / 还可以」→ 本站通过；提意见 → 记原话、退回对应站。

## 10. 退回条件

- 任一机器检查 fail → 不交开哥，按 fix 列退回。
- `key-3d` fail → `upstreamIssue: {station: "S08-shots", what: "key <x> 25/50/75 % 三帧 subjectRatio <a>/<b>/<c>，没有 3D 人物"}`（素材缺失则指 S05）。
- 模型判定有帧 `ok:false` → 退回 `backTo` 那一站。

## 11. 交接

`handoff.json`：`{notes, questions[≤3], upstreamIssue}`。notes = 5.5 交开哥的那三行原文。开哥的原话贴进 notes 末尾（带时间）。

## 12. 结构变更

- 新增 `output.example.json`（qc-review.json 的结构）。
- 机器检查新增 `key-3d`、`key-3d-coverage`、`no-placeholder-text`、`tag-frame`、`banned-en`、`cjk-left`；`station.json.checks` 需同步。
- 禁词表在 qc.py 的 BAN_ZH 基础上加了「横叉」「一字马」（bboy 说「开胯」，skill 用词规则），en 正则加了 `doctor`（与 check_lines.py 一致）。
- 现有 `packages/core/src/qc.js` 的 `template-3d-subject` 用的是多帧**平均**，且区域 y 450–1300 含部分字幕区：要改成 5.2 的逐 key、y 600–1270、三帧取最大。
