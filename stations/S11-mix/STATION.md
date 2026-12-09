# S11-mix · 混音合成

类型：⚙️ 自动工位（工作台执行；模型核对参数、读数、处理失败）　确认点：否

> 一句话：**music.py 按时间线现合成一条原创碎拍底乐 → mix.py 把逐句配音铺上去、说话时底乐压 −9 dB → 限幅 → 两遍 loudnorm 到 −14 LUFS → 和 S10 的视频流 mux 成 mp4（视频 copy，AAC 192k 48k）。** 视频和混音必须来自同一版时间线。

---

## 1. 目的

出成片 mp4：配音 + 底乐/音效混成 −14 LUFS、真峰 ≤ −1.0 dBTP 的立体声，与 S10 的 `out/video-<lang>.h264` 合成，带 faststart 和标题元数据；同时出归档用的 `audio/<lang>.m4a`。

## 2. 上下游

- 上游：S10-render（视频流）、S07-timeline（时间线）、S06-voice（逐句配音）。
- 下游：S12-qc。

## 3. 输入

| 输入 | 要求 |
|---|---|
| `voice/<lang>/NN-<key>.wav`（或 .mp3/.m4a） | S06 的当前版本；tag 无口播就没有这个文件 |
| `assets/tl-<lang>.json` | **必须与 S10 `render-<lang>.json.timelineVersion` 是同一版** |
| `out/video-<lang>.h264` | S10 输出，包数 = round(duration×30) |
| `episode.json` | 读期号、标题（写进 mp4 title） |

## 4. 输出

| 输出 | 说明 |
|---|---|
| `out/music-<lang>.wav` | 底乐（48 kHz 16 bit 立体声，时长 = duration） |
| `out/mix-<lang>.wav` + `out/mix-<lang>.meta.json` | 混音；meta 记 timelineVersion、voiceVersion、实测 I / TP |
| `out/<name>.mp4` | 成片，`<name>` = `breaking-sci-epNN-<slug>-<lang>-1080x1920-v<版本>`；同名已存在就升版本号，**不覆盖** |
| `audio/<lang>.m4a` | mix-<lang>.wav 转的 AAC 192k 48k，给 S14 归档、渲染机直接 copy 用 |

---

## 5. Hark 的做法（照做）

### 5.1 先核场景键（复制上期工程后第一件事）

music.py 用三个场景键定节奏点：

| 用途 | music.py 里的写法 | EP.01/02 | EP.03/04 | EP.05 | AI 舞者 |
|---|---|---|---|---|---|
| 鼓点进来（第一句口播的第一个字） | `groove0 = B['<首句 key>'][0]` | hook | hook | hook | ask |
| 演示段前抽空一小节 + 1.6 s 上扬 | `S['<首个演示 key>'][0]` | ex1 | demo | ex1 | one |
| 片尾 Tag 重击 | `S['tag'][0]` | tag | tag | tag | tag |

做法：`grep -n "S\['\|B\['" music.py`，每个键都必须在本期 `tl-<lang>.json` 的 `scenes`/`beats` 里。工作台里这两个键是参数：`music.firstKey` = S02 的第一个 key，`music.dropKey` = S03 分镜里第一个演示（STEP 1）的 key。键不在 → 报错停下，不要默认值。
为什么：EP.03 复制 EP.02 工程，music.py 还写着 `S['ex1']`，EP.03 没有 ex1，audio 步骤 KeyError；改成 `demo` 后通过（备份 music-v1ex1.py）。先跑 audio 最早暴露这个错。

### 5.2 底乐 music.py（参数不改，看 `examples/ep05-music.py`）

- 98 BPM，16 步一小节；kick 步 {0:1, 3:.5, 6:.9, 10:1, 11:.55}，snare 步 {4:1, 12:1, 7/9/15 鬼音 .2–.28}，偶数步 hi-hat，第 14 步开镲。
- 贝斯 E1 = 41.2 Hz 小调五声音阶 riff；每 4 小节一次搓碟过门。
- 每个 key 的第 1 个节拍：boom(.8) + 搓碟；其余节拍：和弦 stab（.22）。hook 第 1 拍 boom(1)。
- 开头：0.04 s boom + 搓碟，0.5 s 再一记；首句前 ≥1 s 时加上扬。
- 演示段（dropKey）开始前 −0.5 s 到 +0.4 s 抽掉鼓（留空一小节），前 1.6 s 上扬。
- 片尾：Tag 前 1.4 s 上扬，Tag 起点 boom(1.2) + 低音和弦；DUR−1.2 s 最后一记 boom；最后 0.8 s 线性淡出。
- 随机种子固定 `default_rng(11)`：同一时间线每次生成的底乐逐样本相同。
- 峰值归一到 0.89，48 kHz 16 bit 立体声。

### 5.3 混音 mix.py（参数不改，看 `examples/ep05-mix.py`）

| 步骤 | 参数 |
|---|---|
| 铺配音 | 每句按 `tl.voice[i].start` 放进单声道轨，采样率 48000 |
| 配音电平 | 有声样本（|x| > 1e-3）的 RMS → −18 dBFS |
| 底乐电平 | 整条 RMS → −19 dBFS（宣传片，底乐偏前） |
| 闪避 ducking | 每句 `speech` 区间压 −9 dB；提前 0.25 s 开始压，结束后 0.5 s 恢复 |
| 防削波 | 峰值 > 0.89 时整体缩放到 0.89 |
| 限幅 | `alimiter=limit=0.52:attack=4:release=60:level=false:asc=1`（先削掉少数语音尖峰，否则线性 loudnorm 的增益会把真峰推过线） |
| 响度第 1 遍 | `loudnorm=I=-14:TP=-2.2:LRA=11:print_format=json` 测量 |
| 响度第 2 遍 | 带 measured_I/TP/LRA/thresh/offset，`linear=true`，`aresample=48000`，输出 pcm_s16le 立体声 |

TP 定 −2.2 是给 AAC 编码留余量，编完 mp4 仍要 ≤ −1.0 dBTP（mix.py 注释写的是目标 −1.5）。
mix.py 打印 `mixed <out> measured <input_i> <input_tp>`，这是**归一前**的读数，用来看原始电平是否离谱：

| 片 | 打印 | 说明 |
|---|---|---|
| EP.03 zh v1 | `measured -18.03 -5.48` | 正常 |
| EP.02 en v1 | `measured -16.63 -5.39` | 正常 |
| EP.04 en v1 | `measured -16.77 -5.11` | 正常 |
| EP.01 en v1 | `measured -17.57 -4.91` | 正常 |

`input_i` 在 −20 ～ −15 之间、`input_tp` 在 −7 ～ −4 之间为正常；超出这个范围先查是否有句子没铺上（某句文件缺失、start 为负）。

### 5.4 只要人声的变体（开哥选择时才用）

AI 舞者（2026-12-08 12:05 开哥「自己配乐」）：`make.sh audio` 改成 `mix.py zh voice none out/mix-zh.wav`，mix.py 里 `music_wav == 'none'` → 底乐全零；成片名带 `-voiceonly`。看 `examples/mix-ep05-vs-ai-dancer-voiceonly.diff`、`make-ep05-vs-ai-dancer-voiceonly.diff`。**科普系列默认有底乐**，没有开哥的话不要去掉。

### 5.5 mux（等价于 `make.sh <lang> mux` 的后半）

```
ffmpeg -v error -y -framerate 30 -i out/video-<lang>.h264 -i out/mix-<lang>.wav -map 0:v -map 1:a -c:v copy \
  -c:a aac -b:a 192k -ar 48000 -movflags +faststart \
  -metadata title="BREAKING 科普 EP.05 · 三个手腕训练动作" /tmp/<name>.mp4
cp /tmp/<name>.mp4 out/<name>.mp4
```
- 视频 **copy**，不重编码（母版画质只在 S10 定一次）。
- 先写到本地临时目录再拷：在 JuiceFS 这类网络盘上直接写，faststart 第二遍改写会 I/O error（2026-12-02 EP.04 踩过）。
- title：中文 `BREAKING 科普 EP.NN · <标题>`，英文 `BREAKING SCIENCE EP.NN · <Title>`（例：`BREAKING SCIENCE EP.05 · 3 Wrist Exercises`）。
- 已有定稿 `audio/<lang>.m4a`（渲染机场景）：`-i ../audio/zh.m4a -c copy`，不重做音频。

### 5.6 只改音频、时间线没变：remux，不重渲

`make.sh <lang> remux`：
```
ffmpeg -v error -y -i out/<name>.mp4 -i out/mix-<lang>.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -shortest -movflags +faststart -metadata title="…" /tmp/<name>.mp4
```
前提：新混音的 timelineVersion = 旧成片的 timelineVersion。时间线变了（哪怕只差一句）→ 必须回 S10 重渲。成片名升版本号。

### 5.7 归档音频

```
ffmpeg -v error -y -i out/mix-<lang>.wav -c:a aac -b:a 192k -ar 48000 audio/<lang>.m4a
```
真实：EP.05 `audio/zh.m4a` 78.600 s，AAC LC 48 kHz 2 声道 196 kb/s，1.94 MB，−14.4 LUFS；`audio/en.m4a` 73.567 s，−14.0 LUFS。旧版先改名 `audio/zh-v<旧版>.m4a` / `out/en-v1.m4a` 留档。

### 5.8 读数参考（成片实测，判断「正常」）

| 片 | 时长 | 响度 | 大小 | 视频码率 |
|---|---|---|---|---|
| EP.01 zh v3.1 | 79.37 s | −14.3 LUFS | 61.6 MB | ≈6 Mb/s |
| EP.02 zh v3 | 86.93 s | −14.2 | 68.3 MB | ≈6 Mb/s |
| EP.03 zh v1 | 84.667 s | −14.1 | 79.3 MB | 7.29 Mb/s，音频 196 kb/s |
| EP.04 zh v1 | 70.467 s | −14.1 | **269.6 MB** | ≈30 Mb/s（米色纸纹 + 点阵颗粒，x264 压不动） |
| EP.05 zh v2.1（本机） | 79.70 s | −14.3（mix） | 62.8 MB | — |
| AI 舞者 v3 | 63.1 s | −14.0 | 52.6 MB | — |

深色主题 60–90 s 正常 50–80 MB。> 150 MB → 画面有大面积颗粒/噪点：母版照留，另出分享版只在开哥要时做（EP.04：飞书版 3 Mb/s 27 MB、英文分享版 crf23 54 MB，母版保留）。

---

## 6. 真实例子（看 examples/，注意为什么这样）

| 文件 | 是什么 | 注意 |
|---|---|---|
| `examples/ep05-mix.py` | EP.01–05 共用的 mix.py（五期 md5 完全相同 3a6bb842…） | 五期没改过一个参数：不要「优化」它 |
| `examples/ep05-music.py` | EP.05 底乐 | 只有场景键和注释随期变（看 `music-ep04-vs-ep05.diff`：只改了 `S['demo']`→`S['ex1']` 两处） |
| `examples/music-ep04-vs-ep05.diff` | 两期 music.py 的全部差异 | 复制上期后唯一要改的就是场景键 |
| `examples/mix-ep05-vs-ai-dancer-voiceonly.diff` | 只要人声的改法 | 5 行改动；不是默认 |
| `examples/make-ep05-vs-ai-dancer-voiceonly.diff` | make.sh 的 audio 步和 title 改法 | title 每期改 |

---

## 7. 好 vs 差

| 判断 | 差（真实发生过） | 好 |
|---|---|---|
| 视频与音频同源 | EP.103（工作台 2026-12-08 18:41）：模板渲染复用了旧 compose 画面 + 新混音 → 画面 22.03 s、音轨 18.83 s，QC #7 不过 | mux 前比 render-<lang>.json.timelineVersion 与 mix meta.timelineVersion，不同就停（S10 重渲或重混） |
| 场景键 | EP.03 复制 EP.02 的 music.py，`S['ex1']` KeyError | 复制后先 grep 场景键，换成本期 key，先跑 audio |
| 写成片位置 | 直接在网络盘 out/ 写 faststart → I/O error | /tmp 里 mux，再 cp |
| 体积大 | 为了变小把母版改 crf23 | 母版不动 crf18；分享版另出、另命名 |
| 只改了一句的音量/音效 | 整片重渲 12 分钟 | 时间线没变就 remux |

---

## 8. 踩过的坑

- 不要复制上期工程后直接跑 audio，要先 grep `S['` `B['` 换成本期 key，因为 EP.03 KeyError（EP.03）。
- 不要拿旧画面配新混音，要比 timelineVersion，因为 EP.103 画面 22.03 s / 音轨 18.83 s（工作台 2026-12-08）。
- 不要在网络盘上直接 `-movflags +faststart` 写成片，要先写 /tmp 再拷，因为 JuiceFS 上写尾 I/O error（EP.04，2026-12-02）。
- 不要只看 mix.wav 的响度，要量成片 mp4，因为 AAC 编码会抬真峰（mix.py 因此把 TP 定在 −2.2）。
- 不要改 mix.py 的 −18/−19/−9 dB、0.52 限幅、TP −2.2，要原样用，因为 EP.01–05 五期都是这一份、五期成片都过了开哥验片；要改先在 handoff.questions 里问。
- 不要覆盖旧 mix/music/m4a，要先改名 `-v<旧版>` 留档（EP.05 有 mix-zh-v10.wav、mix-zh-v2.1.wav、en-v1.m4a）。
- 工作台现有 `packages/core/src/mix.js` 产出的是**单声道、无底乐**的混音（只有人声）——那只等于 AI 舞者的 voice-only 变体。科普系列要按 5.2/5.3 带底乐和闪避。

---

## 9. 合格标准

### 9.1 机器检查（给 `checks/S11-mix.js`）

| id | 判定规则 | 阈值 | fix |
|---|---|---|---|
| `scene-keys` | music 参数 firstKey / dropKey 和 `tag` 都在 tl.scenes 里 | 全在 | 改成本期 key |
| `same-source` | mix-<lang>.meta.json.timelineVersion = render-<lang>.json.timelineVersion = 当前 tl 版本 | 相等 | 时间线变过：回 S10 重渲，或重混 |
| `voice-complete` | tl.voice 每一条在 voice/<lang>/ 有且只有一个文件 | 缺 0 | 回 S06 补配 |
| `av-length` | mp4 视频时长与音频时长之差 | ≤ 0.1 s（EP.03 实测 84.6658 vs 84.667） | 重 mux；差很多 = 不同源 |
| `duration` | mp4 时长与 tl.duration 之差 | ≤ 0.1 s | 同上 |
| `video-copied` | mp4 视频包数 = video-<lang>.h264 包数 = round(duration×30) | 相等 | mux 必须 `-c:v copy` |
| `loudness` | `ffmpeg -i <mp4> -af ebur128=peak=true -f null -` 的 Summary I | −14 ± 0.5 LUFS | 用原参数重混 |
| `true-peak` | 同一次的 Peak | ≤ −1.0 dBTP | 重混（限幅 0.52 / TP −2.2 有没有被改） |
| `audio-format` | AAC LC，48000 Hz，2 声道，码率 180–200 kb/s | 全符合 | 重 mux |
| `tail-silence` | silencedetect `noise=-50dB:d=0.3` 找到的末尾无声段 | ≤ 设计静音 + 0.9 s | 查底乐是否按 duration 生成 |
| `faststart` | moov 在 mdat 之前（`ffprobe -v trace` 或读前 64 KB 找 moov） | 是 | 加 `-movflags +faststart` |
| `title` | format tags.title 以 `BREAKING 科普 EP.` 或 `BREAKING SCIENCE EP.` 开头 | 是 | 补 `-metadata title=` |
| `name` | 文件名匹配 `^breaking-sci-ep\d{2}-[a-z0-9-]+-(zh|en)-1080x1920-v[\d.]+[a-z-]*\.mp4$`，且未覆盖已存在文件 | 是 | 升版本号 |
| `m4a` | audio/<lang>.m4a 存在，时长与 mix wav 差 ≤ 0.05 s | 是 | 重转 |

### 9.2 自审清单

- [ ] mix.py 打印的 `measured` 在正常范围（I −20～−15，TP −7～−4）。
- [ ] 抽听 3 处：首句（鼓点同时进）、演示段开头（有一小节抽空 + 上扬）、片尾 Tag（重击 + 淡出，不戛然而止）。
- [ ] 口播没有被底乐盖住（说话段底乐明显压低）。
- [ ] 文件大小落在 5.8 的范围；> 150 MB 写进 handoff.notes。

## 10. 退回条件

- `same-source` 不过 → 不 mux，退回 S10（画面旧）或重做本站（混音旧）。
- `scene-keys` 不过 → 本站修参数；键根本不存在 → `upstreamIssue: {station: "S07-timeline", what: "…"}`。
- 响度/真峰不过 → 本站重做；连续 2 次不过 → handoff.questions 问 Hark。

## 11. 交接

`handoff.json`：`{notes, questions[≤3], upstreamIssue}`。notes 写一行：
`<name>.mp4 <时长> s / <帧数> 帧 / <大小> MB / <I> LUFS / <TP> dBTP / 时间线 v<NNN>，mix measured <input_i> <input_tp>`。
例：`breaking-sci-ep03-sit-fig4-zh-1080x1920-v1.mp4 84.667 s / 2540 帧 / 79.3 MB / −14.1 LUFS / −1.6 dBTP / 时间线 v007，mix measured −18.03 −5.48`（TP 数值示意）。

## 12. 结构变更

- 输出新增 `audio/<lang>.m4a`（原卡没有，S14 归档要用）与 `out/music-<lang>.wav`；新增 `output.example.json`（mix meta + mp4 读数示例）。
- `out/mix-<lang>.meta.json` 需含 `timelineVersion`、`voiceVersion`、`measuredInputI`、`measuredInputTP`、`music`（`"score"` 或 `"none"`）。
- 合格标准从 2 条扩成 14 条；`station.json.checks` 需同步。
