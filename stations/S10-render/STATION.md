# S10-render · 渲染编码（整片）

类型：⚙️ 自动工位（工作台渲染队列执行；模型只负责按本卡核对闸门、看日志、处理失败）　确认点：否

> 一句话：**素材全定稿、关键帧拼图过了，才把整片一段一段（每段 ≤300 帧）逐帧截图 → 编成裸 h264 → 核帧数 → 删帧，全部做完再拼成一条视频流。** 一次只跑一个重任务。任何一个 key 画不出 3D，就停，不许降级成「深色底 + 字幕」。

---

## 1. 目的

把 S08 编排好的画面（shots.json + 时间线 + 已导入素材）逐帧渲成 1080×1920 / 30 fps 的 H.264 视频流，交给 S11 混音合成。

## 2. 上下游

- 上游：S09-review（关键帧拼图自查通过）。间接依赖：S02 口播定稿、S04/S05 素材全部到货导入、S07 时间线。
- 下游：S11-mix。

## 3. 输入

| 输入 | 来自 | 要求 |
|---|---|---|
| `shots.json` | S08 | S09 已判通过的那一版 |
| `assets/tl-<lang>.json` | S07 | 当前版本；`duration` 决定总帧数 |
| `assets/pose/<id>/NNN.webp`、`assets/kp-<id>.json`、`assets/pose.json` | S05 | shots.json 里每个 asset 都在 |
| `episode.json` | S05/S08 | 所有占位开关为 false |

## 4. 输出

| 输出 | 说明 |
|---|---|
| `out/video-<lang>.h264` | 全片裸 Annex-B H.264 流（各段逐字节拼接，无 B 帧），帧数 = round(duration×30) |
| `out/render-<lang>.json` | 渲染记录（本卡新增，见 `output.example.json` 与「结构变更」） |
| 帧目录 | 渲染中临时用，**每段编完立即删 jpg**；全片完成后整个目录删掉 |

---

## 5. Hark 的做法（照做）

### 5.1 开跑前的闸门（7 条，任何一条不过 = 不开跑，交件写 `upstreamIssue`）

| # | 检查 | 怎么查 | 不过退回 |
|---|---|---|---|
| G1 | 口播已定稿 | S02 状态 = 已定（开哥确认过） | S02 |
| G2 | 素材全部定稿到货 | shots.json 里出现的每个 asset id 在 `assets/pose/<id>/` 至少 1 帧，且 `pose.json` 有它的 box | S04/S05 |
| G3 | 没有占位 | `episode.json` 里所有 `*Placeholder` / `exPlaceholder` / `wrongPlaceholder` 为 false；shots.json/episode.json 全文不含「占位」「待渲染」「待换」「NOT RENDERED」 | S05/S08 |
| G4 | 段落键对得上 | shots.json 的 key 集合 = 时间线 `scenes` 的 key 集合（`tag` 除外）。少一个、多一个、写错一个都不行 | S08 |
| G5 | 拼图自查过了 | S09 状态 = 通过，且 S09 用的 shots.json 版本 = 现在这版 | S09 |
| G6 | 上游没过期 | S02–S09 没有黄条「过期」 | 过期的那站 |
| G7 | 帧数算清 | N = round(duration × 30)；N ≤ 2700（90 s） | S07 |

为什么这么严：
- EP.02 v1 在草稿阶段就出了整片，口播后来改了，整片作废。
- EP.02 v3 用 5D 占位素材渲了 943 帧，开哥否了 5D、换 5E，943 帧白渲。
- EP.109（2026-12-08 工作台第二轮验收）：新项目的键 L1/L2/L3 跟模板的 hook/load/ex1 对不上，渲染**静默降级**成「深色底 + 逐句字幕」，整片没有一个 3D 人物，QC 还判了 20/21 通过。G2 + G4 就是拦这个的。

### 5.2 算分段

每段 300 帧，最后一段是余数。段号 p 从 0 开始。

| 例子 | 时长 | 总帧数 N | 段数 | 最后一段 |
|---|---|---|---|---|
| EP.03 zh v1 | 84.667 s | 2540 | 9（0–8） | 2400–2540，140 帧 |
| EP.04 zh v1 | 70.467 s | 2114 | 8（0–7） | 2100–2114，14 帧 |
| EP.05 zh v2.2 | 78.600 s | 2358 | 8（0–7） | 2100–2358，258 帧 |
| EP.05 en v1.1 | 73.567 s | 2207 | 8（0–7） | 2100–2207，107 帧 |
| AI 舞者 v3 | 63.1 s | 1893 | 7（0–6） | 1800–1893，93 帧 |

为什么 300：沙盒单条命令上限 120 s；300 帧截图约 40–75 s，加 Chromium 启动和编码，单段约 85–95 s，留得出余量。450 帧会贴着 120 s 上限。本机（RTX 4080）没有这个上限，但仍按 300 分段：续跑粒度细，卡一段只重跑一段。

### 5.3 每一段做两步（顺序不能反）

**① 截帧**（等价于 `make.sh <lang> frames a b`）
```
node render.mjs <lang> <帧目录> range:<a>:<b>
```
- 输出 `<帧目录>/f%04d.jpg`，帧号从 0 起，全片连续编号（第 2 段是 f0300…f0599）。
- 可续跑：已经在盘上的帧跳过。
- 某帧卡死 → render.mjs 打印 `HANG at …` 并 **退出码 2**。处理：原样重跑同一段（脚本里最多重试 3 次，en 脚本 4 次）。同一段连续 3 次都卡 → 停下，看日志里 `page:` / `ERR` 行找原因，不要第 4 次盲试。
- 正常日志长这样（EP.03 zh，每段一组）：
  ```
  launched 69858
  ready 72574
  zh 0 / 300 0.2s
  zh 100 / 300 17.5s
  zh 200 / 300 34.9s
  done 300 52.3s
  part 1 done 08:46:01
  ```
  `page: Failed to load resource: 404` 出现几条是正常的（旧序列帧没有 kp-*.json、没有 slots.json，EP.04/05 都有）。`ERR` 开头的行不正常。

**② 编码这一段**（等价于 `make.sh <lang> video p a b`，参数一个都不改）
```
ffmpeg -v error -y -framerate 30 -start_number <a> -i <帧目录>/f%04d.jpg -frames:v <b-a> \
  -vf "scale=in_range=pc:out_range=tv,format=yuv420p" -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 \
  -c:v libx264 -preset medium -crf 18 -bf 0 -pix_fmt yuv420p -profile:v high -level 4.1 -threads 2 -f h264 <帧目录>/part<p>.h264
```
然后立即：
1. 数包：`ffprobe -v error -count_packets -select_streams v -show_entries stream=nb_read_packets -of csv=p=0 part<p>.h264`，必须 = b−a，否则退出码 3，停。
2. 删掉这一段的 jpg（f<a>…f<b−1>）。不删的话 2500 帧 jpg 会把磁盘和内存压满。

### 5.4 全部段做完：拼接

```
cat $(ls <帧目录>/part*.h264 | sort -V) > <帧目录>/all.h264
```
- 必须 `sort -V`（自然序）：普通字典序会把 part10 排到 part2 前面。
- 逐字节拼接裸 h264，**不要用 mp4 concat demuxer**：它在每个段边界丢 1 帧（踩过，8 段就少 7 帧）。能字节拼接的前提是每段都 `-bf 0`、`-f h264`。
- 拼完数一次包：= N。然后把 all.h264 存为 `out/video-<lang>.h264`，写 `out/render-<lang>.json`。
- （Hark 的 make.sh 把「拼接 + mux」合成一步 `mux`；工作台拆成 S10 拼接、S11 mux，命令一样。）

### 5.5 怎么跑：一个顺序脚本放后台，不是一条条手敲

Hark 的真实写法（看 `examples/ep03-run-full-v1.sh`，EP.03 zh 一次跑通）：
```bash
#!/usr/bin/env bash
set -uo pipefail
cd /workspace/work/breaking-sci/ep03-sit-fig4/src
export FRAMES_DIR=/tmp/ep3-frames NAME=breaking-sci-ep03-sit-fig4-zh-1080x1920-v1
N=2540; S=300; p=0
/workspace/bin/heavy -- ./make.sh zh audio || exit 1
for ((a=0; a<N; a+=S)); do b=$((a+S)); ((b>N)) && b=$N
  for try in 1 2 3; do /workspace/bin/heavy -- ./make.sh zh frames $a $b && break; done
  /workspace/bin/heavy -- ./make.sh zh video $p $a $b || exit 3; p=$((p+1)); echo "part $p done $(date +%T)"
done
/workspace/bin/heavy -- ./make.sh zh mux || exit 4
echo ALLDONE
```
要点：
1. **脚本写成文件**（`render-<lang>-v<版本>.sh`），再后台启动：`nohup setsid bash render-zh-v1.sh > render-zh-v1.log 2>&1 &`。日志和脚本放在项目根，留档不删。
2. 每个重步骤都包 `/workspace/bin/heavy --`（全局锁，一次一个；可用内存 < 2500 MB 拒绝启动；< 800 MB 杀掉任务）。
3. 只用退出码判断：frames 失败重试，video 失败直接 exit 3，mux 失败 exit 4，最后一行 `ALLDONE`。
4. 主对话里**每 ≤10 分钟**看一次日志最后几行（`tail -5 render-zh-v1.log`），不要守着，也不要在同一批工具调用里再排别的重任务。
5. N 不要手写死：en 通用脚本 `examples/en-run-full.sh` 从时间线算：`N=$(python3 -c "import json;print(round(json.load(open('assets/tl-en.json'))['duration']*30))")`。

四种变体（都在 examples/ 里，选对的那个）：

| 情况 | 用哪个 | 真实例子 |
|---|---|---|
| 第一次出整片（音频也要生成） | `ep03-run-full-v1.sh` / `en-run-full.sh`：audio → 各段 → mux | EP.03 zh、EP.01–04 en |
| 音频已定稿不变，只重渲画面 | `ai-dancer-render-v3.sh`：没有 audio 步，各段 → mux | AI 舞者 v2/v3（配音和混音没动） |
| 中途断了，只补某几段 | `ep04-render-parts-v1.sh 3 4 5`：参数是段号 k，第 k 段 = 300k…min(300k+300,N) | EP.04 zh v1 |
| 只改了片尾（改动全在某个 300 帧边界之后） | `en-tailfix.sh <src> <帧目录> <NAME> <F>`：从成片拷出前 F 帧（F 是 300 的倍数，正好是段边界的 IDR 帧），只重渲 F 之后，再拼 | EP.01/02 en：片尾署名行从 y1530 移到 y1262，只重渲最后 1–2 段，约 1.5 分钟（整片要 12 分钟），见 `en-tailfix.log` |

### 5.6 耗时（真实日志，用来判断「正常」还是「卡了」）

| 片 | 帧数 | 机器 | 总耗时 | 来源 |
|---|---|---|---|---|
| EP.03 zh v1 | 2540 | 沙盒 CPU | ≈13 min（含 audio、mux） | examples/ep03-run-full-v1.log |
| EP.02 en v1 | 2288 | 沙盒 | 11 min 53 s（14:31:24→14:43:17） | examples/ep02-en-run-full-v1.log |
| EP.03 en v1 | 2269 | 沙盒 | 12 min 13 s | run-full-en-v1.log |
| EP.04 en v1 | 1999 | 沙盒 | 10 min 44 s | run-full-en-v1.log |
| EP.01 en v1 | 2129 | 沙盒 | 11 min 14 s | run-full-en-v1.log |
| EP.05 zh v2.1 | 2391 | 本机渲染 1 号（RTX 4080） | 派单 22:18 → 交片 22:27，≈9 min（含拉分支） | 2026-12-06 日志 |

判断规则：
- 沙盒每段截帧 40–75 s（`done 300 xx.xs`），整段（截帧 + 编码 + 启动）约 85–95 s。单段截帧 > 110 s 或 `zh 100 / 300` 一行间隔 > 40 s → 内存吃紧，看 `free -m`，不要再加任务。
- EP.03 zh 第 7 段截帧 75.1 s（其他 40–53 s），那一段画面最复杂，属正常波动。
- 整片按 ≈0.31 s/帧 估（沙盒）；超过估计 1.5 倍还没 ALLDONE → 看日志。

### 5.7 本机 vs 沙盒

- 开哥 2026-12-06 22:08 起：沙盒不出 1080 整片，工程推到 3D-Pose-Hub `video/breaking-sci` 分支（S14），本机渲染机出片。工作台跑在本机，就在本机跑本站。
- 本机可以 `GPU=1` 开 Chromium GPU（先对比同一帧 GPU/CPU 截图逐像素一致），可以用 NVENC 出**预览**；**母版只用 x264 crf18**，换 NVENC 出母版先问开哥。
- 本机渲染机可以多进程分段并行截帧（README「渲染方法」写了允许）；工作台默认仍串行，不并行。

---

## 6. 真实例子（看 examples/，注意为什么这样）

| 文件 | 是什么 | 注意 |
|---|---|---|
| `examples/ep03-run-full-v1.sh` + `.log` | EP.03 zh v1 整片，2540 帧一次跑通 | 先 audio（最早暴露 music.py 场景键 KeyError），再 9 段，最后 mux；日志里每段一组 launched/ready/done |
| `examples/ep05-make.sh` | EP.05 的 make.sh，S10/S11 所有命令的原型 | `frames` 可续跑；`video` 数包不对 exit 3、编完删 jpg；`mux` 在帧目录（/tmp）里 faststart 再拷到 out；`LD_LIBRARY_PATH` 默认 `/workspace/work/pw148/libs` |
| `examples/ep04-render-parts-v1.sh` | 按段号补渲 | 断了不用从头来，只给缺的段号 |
| `examples/ai-dancer-render-v3.sh` | 音频不动只重渲画面 | 没有 audio 步；NAME 带 `-v3-voiceonly`，不覆盖 v1/v2 |
| `examples/en-run-full.sh` | 英文通用整片脚本 | N 从 tl-en.json 算，不手写 |
| `examples/en-tailfix.sh` + `en-tailfix.log` | 只重渲片尾 | 头部用 `-bsf:v h264_mp4toannexb` 从旧 mp4 拷出前 F 帧并数包核对；旧成片先备份到 /tmp/<NAME>.pre-tailfix.mp4 |
| `examples/heavy.sh` | `/workspace/bin/heavy` 原文 | 第 13 行 `nice -n 10 "$@" &`：命令在后台跑，**stdin 接不进去**，所以 heredoc 不行 |

---

## 7. 好 vs 差

| 判断 | 差（真实发生过） | 好（定稿做法） |
|---|---|---|
| 什么时候开渲 | EP.02 v3：5D 还是占位就开渲，943 帧白费 | EP.03：等素材期间用占位接好全片、做拼图；r4 素材 16:40 到，换完 + 拼图复查后 16:4x 开渲，16:57 出片，0 帧白渲 |
| 怎么排任务 | EP.05 v2.1：同一批工具调用里连排多段 heavy，后面的排在锁后面超时，留下僵尸 Chromium | 一个顺序脚本后台跑，每 ≤10 分钟看一次日志 |
| 喂脚本 | `/workspace/bin/heavy -- python - <<EOF … EOF`：heavy 把命令放后台，heredoc 的 stdin 进不去，脚本**静默不跑**，还以为跑完了 | 先 `write_file` 写成 `xxx.py`，再 `heavy -- python xxx.py` |
| 分段大小 | 一次 450 帧：接近 120 s 上限，偶尔被杀 | 每段 ≤300 帧 |
| 拼接 | mp4 concat demuxer：每个段边界丢 1 帧 | 裸 h264（`-bf 0 -f h264`）`cat` 字节拼接 |
| 缺素材时 | EP.109：键对不上，静默画成字幕-only 整片 | 闸门 G2/G4 不过就报错停下，写清缺哪个 key / 哪个 asset |
| 改了片尾 | 整片重渲 12 分钟 | tailfix 只重渲边界后的 1–2 段，1.5 分钟 |

---

## 8. 踩过的坑

- 不要在素材没全定稿时跑整片，要先用占位做时间线和拼图，因为 EP.02 v3 白渲 943 帧（EP.02）。
- 不要在文案没定稿时出片，因为 EP.02 v1 整片作废（EP.02）。
- 不要 `heavy -- <cmd> <<EOF`，要先写文件再 heavy，因为 heavy 把命令放后台、stdin 进不去，脚本静默不跑（EP.05）。
- 不要在同一批工具调用里排多段 heavy，要一个顺序脚本后台跑，因为排在锁后面的会超时、留下僵尸 Chromium（EP.05 v2.1）。
- 不要一段 450 帧，要 ≤300 帧，因为 450 帧接近 120 s 命令上限（EP.02/03）。
- 不要用 mp4 concat 拼段，要裸 h264 字节拼接，因为每个段边界丢一帧（EP.01/02）。
- 不要按字典序拼 part 文件，要 `sort -V`，因为 part10 会排到 part2 前面（make.sh 写法）。
- 不要在 Chromium 报 `libatk-1.0.so.0` 找不到时反复重试，要先 `export LD_LIBRARY_PATH=/workspace/work/pw148/libs`，因为沙盒的 Chromium 依赖库在那里（AI 舞者 2026-12-08 13:2x 样帧重渲失败过一次）。
- 不要缺键、缺素材时继续渲（降级成深色底 + 字幕），要报错停下，因为 EP.109 整片没有 3D 人物还被 QC 判通过（工作台第二轮验收，2026-12-08）。
- 不要复用旧版本的画面去配新时间线，要在 render-<lang>.json 记 `timelineVersion`，因为 EP.103 复用旧 compose + 新混音，画面 22.03 s、音轨 18.83 s（工作台 2026-12-08 18:41）。
- 不要忘了编完一段就删 jpg，要每段编完、数包对了就删，因为 2500 帧 1080×1920 jpg 会把 /tmp 塞满。
- 不要沙盒重启后等下一次巡检才续跑，要马上用分段脚本补缺的段，因为开哥 2026-11-23 因此丢过约 1 小时。注意 /tmp 帧目录重启后可能已清空：已编好的 `part*.h264` 也在 /tmp 时要先查哪些段还在。

---

## 9. 合格标准

### 9.1 机器检查（给 `checks/S10-render.js`）

| id | 判定规则 | 阈值 | fix（一句话怎么改） |
|---|---|---|---|
| `gate-final-copy` | S02 状态 = 已定 | 必须 | 等开哥定稿口播再渲 |
| `gate-assets` | shots.json 中每个 asset/assetA/assetB/wrong/right/items[].asset/appClip 在 `assets/pose/<id>/` 至少 1 帧且 pose.json 有 box | 缺 0 个 | 回 S05 导入缺的素材 |
| `gate-no-placeholder` | episode.json 所有键名含 `Placeholder` 的值为 false；shots.json + episode.json 文本不含 `占位` `待渲染` `待换` `NOT RENDERED` `placeholder` | 0 处 | 换上真素材、关掉占位开关 |
| `gate-keys` | set(shots.keys) == set(tl.scenes.keys) − {tag} | 完全相等 | 回 S08 按 S02 的 key 补/改 |
| `gate-review` | S09 = 通过，且 S09 记录的 shots 版本 = 当前 | 相等 | 重跑 S09 |
| `gate-fresh` | 上游无「过期」 | 0 站 | 先重做过期站 |
| `parts` | 每段帧数 ≤ 300；段数 = ceil(N/300)；每段 `nb_read_packets` = b−a | 全等 | 重渲出错的那段 |
| `frames` | `out/video-<lang>.h264` 包数 = round(tl.duration × 30) | 差 0 帧 | 查哪段少帧，补渲 |
| `spec` | ffprobe：1080×1920，r_frame_rate 30/1，h264 High，level 41，has_b_frames 0，yuv420p，color_range tv，color_space bt709 | 全等 | 用 5.3 ② 的原参数重编 |
| `timeline-version` | render-<lang>.json.timelineVersion = 当前 tl 版本 | 相等 | 时间线变了 → 整片重渲 |
| `key-3d-probe` | 每个含 3D 镜头（clip/ab-cut/compare/tiles）的 key，渲染时留它 3D 镜头中点那一帧，量 x 120–960、y 600–1270 区域亮度 > 90 的像素占比 | 每个 key ≥ 0.02（EP.05 实测 0.10–0.20）；逐 key 判，不取平均 | 这一 key 没画出 3D：查 asset id、键名，停下不再往下渲 |
| `cleanup` | 帧目录里没有剩余 jpg | 0 个 | 删掉 |

### 9.2 自审清单（看日志的人/模型）

- [ ] 日志最后一行是 `ALLDONE`（或工作台队列「完成」），中间没有 `HANG`、`ERR`、`exit 3/4`。
- [ ] 每段 `done <帧数> <秒>`：沙盒 40–75 s，没有 > 110 s 的段；有的话写进 handoff.notes。
- [ ] 404 行只来自 kp-*.json / slots.json 这类已知缺文件。
- [ ] 渲染用的 shots.json / 时间线版本号写进了 handoff。

## 10. 退回条件

- 任一闸门（G1–G7）不过还开渲 → 本站作废，退回对应上游站。
- `key-3d-probe` 有任一 key < 0.02 → 停渲，`upstreamIssue: {station: "S08-shots" 或 "S05-import", what: "key <x> 没有 3D 画面：<原因>"}`。
- 帧数不对、spec 不对 → 本站重做出错的段。

## 11. 交接

交件附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。notes 必须写一行：
`<lang> 时间线 v<NNN> <duration> s / <N> 帧 / <段数> 段，耗时 <mm:ss>，重试 <次数>（第几段），video-<lang>.h264 sha256 <前 8 位>`。
例：`zh 时间线 v007 84.667 s / 2540 帧 / 9 段，耗时 13:05，重试 0，video-zh.h264 sha256 1a2b3c4d`。

## 12. 结构变更

- 新增输出 `out/render-<lang>.json`（结构见本目录 `output.example.json`）：记录时间线版本、帧数、每段帧数与耗时、编码参数、每个 key 的 3D 探测值和 sha256。S11 用它的 `timelineVersion` 做「同源」检查，S12 用 `keyProbe` 做逐段 3D 复核。
- 合格标准新增 `gate-*` 六条与 `key-3d-probe`（原卡只有「帧数」「闸门」两条），`station.json.checks` 需同步（_gen.py 由 Hark 改）。
