# S06-voice · 配音

类型：⚙️ 自动工位　确认点：否
一句话：定稿口播每句一个音频 + 逐字时间；第一次全配，之后**只重配内容变了的句子**，其他句 md5 一个字节不变。

---

## 1. 目的 / 上下游 / 输入 / 输出

- 上游：S02-script（定稿 `script.json`），S05-import（已生成 `src/lines/zh.json`）。
- 下游：S07-timeline（量每句时长、读 words.json 定节拍）。
- 输入：
  - `src/lines/zh.json`（= script.json 逐字，含 `|` `^`、可选 `rate`、`silent`）
  - 上一版 `voice-report.json`（有就读，用来判断哪些句要重配）
  - `brief.json` 的风格字段（是否「甩卖腔」，决定是否允许逐句 rate）
- 输出（文件名不变）：
  - `src/voice/zh/NN-<key>.wav` + `NN-<key>.words.json`（压过停顿的成品，S07 用这个）
  - `src/voice/zh-raw/NN-<key>.mp3` + `NN-<key>.words.json`（edge-tts 原始输出，tighten 的源）
  - 留档：`src/voice/zh-vN/`、`src/voice/zh-raw-vN/`、`src/lines/zh-vN.json`（N = 上一版版本号）
  - `voice-report.json`（新增，结构见 §9、`output.example.json`）
  - `handoff.json`（自动）

`NN` = 这句在 `lines/zh.json` 里的序号（两位，从 00 起，silent 句也占号但没有文件）。

---

## 2. 固定参数（不讨论，改了就退回）

| 项 | 值 | 出处 |
|---|---|---|
| 中文声线 | `zh-CN-YunjianNeural` | voice.py `DEF['zh']`，EP.01–EP.05 全部一样 |
| 语速 / 音调 | `+6%` / `-2Hz` | 同上；EP.01 v3 试过 +12%（75.7 s），留 +6%（78.7 s） |
| 逐句 rate | 默认不许有。例外 ①：tag 有口播时该句 `+22%`（要塞进 3 s）；例外 ②：brief 风格为「甩卖腔」时按 EP.03/EP.04：甩卖段 `+22%`、其余 `+12%` | EP.02 tag；EP.03/04 lines/zh.json |
| 片尾 | 无口播 `{"key":"tag","text":"","silent":2.6}`，不生成音频 | EP.05 |
| tighten | 句内静音 > 0.26 s 的压到 0.26 s（切掉中间，切口 15 ms 淡入淡出），首尾静音不动；检测 `silencedetect=noise=-38dB:d=0.1`；输出 24 kHz 单声道 16-bit wav | tighten.py |
| 失败重试 | edge-tts 每句最多 4 次，间隔 2 s；还失败 → 报「网络/代理」错并停，**不换声线** | voice.py `synth()` |
| 英文 | `en-US-AndrewNeural +4% / +0Hz`，每句 `+8%`（归 S13，本站不做） | EP.05 en |

开哥试过开源 TTS 后选回这个声线，**不再试别的**。商用投放前换 Azure 同声线（edge-tts 是非官方接口），不在本站做。

---

## 3. Hark 的做法

### 3.1 判断要重配哪些句（每次运行第一步）
对 `lines/zh.json` 每句算 `spoken = text 去掉 | 和 ^`，`spokenHash = sha1(spoken)`。和上一版 `voice-report.json` 按 **key** 比：

| 情况 | 动作 |
|---|---|
| 没有上一版（第一次） | 全配（§3.2） |
| `spokenHash` 和 `rate` 都没变 | **不重配**。只挪了 `\|` `^` 也算没变：配音读的是去掉标记的文字，节拍由 S07 重算 |
| `spokenHash` 或 `rate` 变了 | 重配这一句 |
| 新增的 key | 配这一句 |
| 删掉的 key | 删它的 raw 和成品，后面的句子**改名挪号，不重配** |
| 有 silent 的 key | 跳过，不生成文件 |
| 改动句数 ≥ 总句数一半 | 仍然逐句重配（`voice_some.py` 列出这些 key），不要改用 voice.py 全配 |

### 3.2 第一次全配
在 `src/` 下，一次一个（沙盒走 heavy；本机走工作台队列）：
```
python voice.py zh            # 写 voice/zh/NN-key.mp3 + .words.json（沙盒：PYTHONPATH=/workspace/work/pylib env -u HTTPS_PROXY python3 voice.py zh）
python tighten.py zh 0.26     # 发现 voice/zh 里有 .mp3 → 整个拷成 voice/zh-raw/，再把压好的 NN-key.wav + words.json 写回 voice/zh/
```

### 3.3 只重配改动句（EP.05 v2.2 原样流程，见 `examples/ep05-v2.2-revoice-one-line.md`）
1. **先备份到同级独立目录**：`voice/zh` → `voice/zh-vN/`，`voice/zh-raw` → `voice/zh-raw-vN/`，`lines/zh.json` → `lines/zh-vN.json`（N = 改之前的版本号，EP.05 是 v11）。
2. 有删句/插句：在 `voice/zh-raw/` 里删掉被删句的 `NN-key.mp3/.words.json`，其余按新序号改名（EP.02 v3：`05-turn` → `04-turn` … `10-tag` → `09-tag`，见 `examples/ep02-v3-delete-line-renumber.md`）。
3. `python voice_some.py zh <key1> <key2> …`：只把这几句写进 `voice/zh-raw/`（同声线同参数，读该句的 `rate`）。
4. `python tighten.py zh 0.26`：清空 `voice/zh/`，从 `voice/zh-raw/` **全部**重压一遍。算法确定，raw 没变的句子压出来逐字节相同。
5. **核 md5**：按 key 比 `voice/zh/*.wav` 与 `voice/zh-vN/*.wav`：改动句必须不同，其他句必须相同（EP.05：12 句里只有 07-ex3 变了）。不一致 → 停，见 §5。
6. 抽听改动句（工作台「试听」）：字对、没有吞字、没有奇怪停顿。
7. 写 `voice-report.json`，并在 `src/README.md` 顶部加一行：日期时间（CST）、谁要求、改了哪几句、留档目录名。

### 3.4 tighten 怎么工作（必须懂，坑全在这）
读 tighten.py 开头这几行就够：
```python
src, dst = voice/<lang>-raw, voice/<lang>
if not os.path.isdir(src) or glob(dst/*.mp3):   # dst 里有 mp3 = 刚跑过 voice.py 全配
    rmtree(src); copytree(dst, src)             #  → raw 整个被替换成 dst
for f in glob(dst/*): os.remove(f)              # 清空 dst（里面放了子目录会直接报错中断）
for mp3 in sorted(glob(src/*.mp3)): ...         # raw 顶层每个 mp3 都压一遍写回 dst
```
推出三条铁律：
- 备份不能放 `voice/zh/` 里（会被清空，放子目录还会让 `os.remove` 报错中断）。
- 备份不能以 `*.mp3` 放在 `voice/zh-raw/` 顶层（会被当成一句再压一遍，多出文件）。
- 改句后**不能**跑 `voice.py zh`（它把所有句写成 mp3 放进 voice/zh → tighten 把 raw 整个换掉 → 所有句重新合成，md5 全变）。只能用 `voice_some.py`。

---

## 4. 真实例子（`examples/`）

| 文件 | 看什么 | 为什么 |
|---|---|---|
| `ep05-v2.2-revoice-one-line.md` | 删「重的一头朝前」只重配 ex3；完整命令；12 句 md5 表 | 改一句只动一句，其他 11 句逐字节不变 |
| `ep02-v3-delete-line-renumber.md` | 删 study 句 → 后面序号挪位改名不重配；myth 改一词只重配 myth | 删句时按 key 比 md5，不按序号比 |
| `voice-params-by-episode.md` | EP.01–05 每期声线/语速/逐句 rate/时长 | 默认 +6% 全句同速；只有甩卖腔和有口播 tag 例外 |
| `ep05-lines-zh-v11.json` / `ep05-lines-zh-v12.json` | 改句前后的 lines | 只有 ex3 一行不同 |
| `ep05-07-ex3.raw.words.json` / `ep05-07-ex3.words.json` | tighten 前后的逐字时间 | 6.648 s → 6.152 s，切掉的停顿之后的字整体前移 |
| `ep03-lines-zh-rates.json` | 甩卖腔逐句 rate 的写法 | rate 写在每句里，不改 DEF |

---

## 5. 好 vs 差

| 判断 | 差 | 好 |
|---|---|---|
| 改一句 | 重跑 voice.py 全配，12 句 md5 全变，开哥听到「整片配音变了」 | voice_some.py 只配 ex3，11 句 md5 不变（EP.05 v2.2） |
| 删一句 | 删句后把后面 6 句全部重配 | 改名挪号，只有被改内容的 myth 重配（EP.02 v3） |
| 备份位置 | `voice/zh/old/`、`voice/zh-raw/07-ex3-v11.mp3` | `voice/zh-v11/`、`voice/zh-raw-v11/` |
| 时长不够 | 为了塞进 90 s 把 DEF 提到 +12% | 声线语速不动；超 90 s 是 S02 的事（删句，要开哥同意） |
| tag | 有口播的 tag 用 +6% → 超过 3 s | 有口播 tag `+22%`；或直接 `silent: 2.6` |
| 失败 | edge-tts 连不上就换成别的 TTS | 重试 4 次 → 报错停下查代理 |

---

## 6. 踩过的坑

- 不要把旧语音备份放进 `voice/zh/` 或 `voice/zh-raw/`，要放 `voice/zh-vN/`、`voice/zh-raw-vN/`，因为 tighten 会清空 voice/zh 并重压 raw 顶层所有 mp3（EP.05 v2.1 定下的规矩，skill 记录）。
- 不要改句后跑 voice.py，要跑 voice_some.py，因为 voice.py 会让 tighten 用全新 raw 覆盖旧 raw，所有句子都变（HANDBOOK 附录 B「只改一句却整片配音变了」）。
- 不要按序号比 md5，要按 key 比，因为删/插句后序号会挪（EP.02 v3）。
- 不要在沙盒里直接 `python3 voice.py`，要 `PYTHONPATH=/workspace/work/pylib env -u HTTPS_PROXY python3 voice.py zh`，因为 edge_tts 装在 pylib、代理变量会让连接失败（EP.05）。
- 不要把 `|` `^` 送进 TTS，要先去掉（voice.py / voice_some.py 都 `.replace('|','').replace('^','')`），否则会读出怪音或停顿。
- 不要试新声线、开源 TTS，要固定 YunjianNeural（开哥选回，2026-11-30）。
- 不要文案没定稿就配音（EP.02 v1 草稿阶段出片整片作废）；S02 没有「已定」，本站不许运行。
- 不要只看 md5 不听：改动句至少抽听一遍（EP.05 v2.2 检查过 ex3 读音）。

---

## 7. 合格标准

### 7.1 机器检查（`checks/S06-voice.js`）

| id | 判定规则 | 阈值 | fix |
|---|---|---|---|
| `upstream-final` | S02 状态 = 已定（开哥确认过） | — | 「口播没定稿，不许配音」 |
| `complete` | lines/zh.json 每个非 silent 句都有 `voice/zh/NN-key.wav` 和 `.words.json`；silent 句没有文件；NN 与序号一致；voice/zh 里没有多余文件 | 一一对应 | 「缺/多 <NN-key>」（备份目录命名 `zh-vN`；EP.03 的 `zh-r6` 为历史命名，新工程不用） |
| `raw-complete` | voice/zh-raw 顶层每个非 silent 句恰好一个 `NN-key.mp3` + `.words.json`，没有别的 mp3 | 一一对应 | 「raw 顶层有多余 mp3（备份放错位置）」；旧版遗留的 .wav 只提示不判挂 |
| `voice-fixed` | voice.py `DEF['zh']` = (`zh-CN-YunjianNeural`, `+6%`, `-2Hz`) | 全等 | 「声线/语速/音调不许改」 |
| `rate-rule` | 有 `rate` 的句：key 为 tag 且值 `+22%`；或 brief 风格为甩卖腔且值 ∈ {`+12%`, `+22%`}。其他情况出现 rate → 失败 | — | 「去掉逐句 rate」 |
| `words-match` | words.json 的 text 依次拼接 = spoken 去掉标点空白（不区分大小写） | 全等（EP.05 12/12） | 「逐字时间对不上，S07 会退回按字数平分」（警告，不拦） |
| `words-monotonic` | words.json 的 t0 递增、t0 < t1、最后 t1 ≤ wav 时长 + 0.05 | — | 「重配该句」 |
| `tightened` | 每句 wav 时长 ≤ 对应 raw mp3 时长 + 0.02；wav 为 24000 Hz、单声道 | — | 「重跑 tighten.py zh 0.26」 |
| `cap` | 每句 wav 内部（不含首尾）静音段 ≤ 0.30 s（silencedetect −38 dB，d 0.1） | ≤ 0.30 | 「tighten 没生效」 |
| `unchanged-md5` | 有上一版时：`changed:false` 的 key，wav md5 = 上一版同 key 的 md5 | 0 个不一致 | 「误重配了 <key>，从 voice/zh-raw-vN 恢复该句 mp3 后重跑 tighten」 |
| `changed-md5` | `changed:true` 的 key，md5 ≠ 上一版 | — | 「改动句没重配」 |
| `backup` | 有上一版时：`voice/zh-vN/`、`voice/zh-raw-vN/`、`lines/zh-vN.json` 都存在，且不在 voice/zh、voice/zh-raw 里面 | — | 「先备份到同级目录」 |
| `tag` | tag 有口播时，该句语音段（words.json 首字起点到末字终点，与 timeline.py 同口径）+ LEAD + TAIL ≤ 3.0 s；LEAD/TAIL 取 timing，缺省 0.08/0.15 | ≤ 3.0 | 「tag 太长：用 silent 或 +22%」 |

### 7.2 自审清单（自动站运行后，领工位的模型写进 handoff.notes）
- [ ] 改动句我听过一遍，字与定稿一致、没有吞字。
- [ ] voice-report.json 的 `changed` 列表 = S02 `changes` 里列的句子（不多不少）。
- [ ] README 顶部记录了：时间（CST）、改了哪几句、留档目录名。

---

## 8. 退回条件 与 交接

退回本站：换了声线/语速/音调；未改句 md5 变了；备份放错位置；缺文件。
退回上游：
- S02 未定稿就触发了本站 → `{station:"S02-script", what:"未定稿"}`。
- 配完总时长（S07 预估 > 90 s）不靠本站解决，由 S07 退 S02 删句。

`handoff.json` 示例（EP.05 v2.2）：
```json
{
  "notes": "重配 1 句：ex3（07-ex3.wav c4eeaa93→98e2791d，6.648→6.152 s）。其他 11 句 md5 不变。留档 voice/zh-v11、voice/zh-raw-v11、lines/zh-v11.json。已抽听 ex3。",
  "questions": [],
  "upstreamIssue": null
}
```

---

## 9. 结构变更（相对旧卡）

- 输出新增 `voice/zh-raw/`（原本就有，旧卡没写）、留档目录、`voice-report.json`。
- `voice-report.json`（`output.example.json`）：`{version, prevVersion, voice:{name,rate,pitch}, cap, lines:[{index, key, file, spokenHash, rate, silent, rawDur, dur, words, md5, prevMd5, changed}], changedKeys[], renamed[{from,to}], backup{voice, raw, lines}}`。
- 判断重配用 `spokenHash`（文字去掉 `|` `^`）+ `rate`，和工作台现有「文本 hash 判重」一致。
