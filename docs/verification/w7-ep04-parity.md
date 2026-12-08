# W7 EP.04 同帧对比（工作台逐帧重渲 vs 渲染机时间线）

> Hark 2026-12-08 决定：EP.05 不在本机重渲（资产在渲染机，见 [KNOWN-ISSUES](../KNOWN-ISSUES.md) B1），
> **同帧对比改用 EP.04**（本机资产齐全）。
> 两版都**在本机跑同一个 `index.html` 逐帧重渲**，区别只在"谁的时间线 + 谁的音频"。

## 一、两版怎么来的

| | **参照版（ref）** | **工作台版（ours）** |
|---|---|---|
| 画面 | `ep04-wgs/src` 的完整资产（pose webp / slots / app / 字体） | 同一套资产（同一份 `index.html`） |
| 时间线 | **他们自己的** `assets/tl-zh.json`（`timeline.py` 生成，70.467 s） | **工作台自己的** timeline（我们的配音 → 时间线 → tighten 重建，79.361 s） |
| 音频 | 他们已有的 `ep04-wgs/audio/zh.m4a` | 我们 `edge-tts` 配的 10 句 + `mix-zh.wav`（−14.5 LUFS） |
| 渲染 | `render.mjs`（Chromium + ANGLE/NVIDIA RTX 4080 / D3D11） | 同 |

> 说明：F 盘 `ep04-wgs/out/` 是**空的**，没有现成 EP.04 成片文件。所以参照版是"用他们的时间线 + 他们的混音在本机渲一版"，
> 这等价于他们管线会产出的画面，**不是**我从别处找来的成片。

## 二、结果

| 指标 | 参照版 | 工作台版 | 差 |
|---|---|---|---|
| 时长 | **70.47 s** | **79.36 s** | **+8.89 s（+12.6%）** |
| 帧数 | 2114 | 2380 | +266 |
| 规格 | 1080×1920 / 30 fps / h264 high 4.1 / yuv420p / bt709 tv | 同 | 一致 |
| 整体响度 | **−14.1 LUFS** | **−14.5 LUFS** | 0.4 LU（都在 −14±1） |
| 真峰 | −0.6 dBFS | **−4.2 dBFS** | 3.6 dB（我们从混音到成片被压得更低） |

5 个相同时间码（取较短时长 70.47 s 的 6% / 28% / 50% / 72% / 94%）的左右对比见
`docs/screenshots/w7/01-ep04-side-by-side.jpg`（左 = 参照版，右 = 工作台版）。

## 三、差异原因（如实列出，不强行对齐）

1. **时长差 8.89 s（主因）**：配音不是同一套。他们是人工/渲染机的音频（`rate` 每句 +12%/+22% 写在 lines.json 里），
   我们是 `edge-tts` 固定 `+6% / −2Hz`；语速与句间停顿都不同。
2. **场景边界不同**：`timeline.py` 用 `LEAD/TAIL`（按 key 逐句配 0.4/0.2/0.35 s 等）与 `MINAFTER` 约束；
   我们用"段间 0.35 s + tighten 把句内停顿压到 0.26 s"，规则不同 → 同一时间码落在不同场景（对比图 3、4 行最明显）。
3. **字幕切分不同**：我们把 `^`（画面节拍不切字幕）也当分隔符处理，所以字幕更碎；他们的 47 条 vs 我们的 1 条/场景（本次 47 条，
   已修掉 `^` 漏进字幕的缺陷）。
4. **真峰差 3.6 dB**：我们混音内部 `loudnorm` 到 −1.5 dBTP，但成片 AAC 后用 ebur128 量到 −4.2；
   猜测是单声道 → 双声道 + AAC 编码的测量口径差异，**未深究**（不影响 QC 判定：QC 只看 ≤ −1.0 dBTP）。
5. **画面完全同源**：两版都是同一份 `index.html` + 同一套 pose 资产，所以**同一场景内的画面构图一致**（对比图 1、3 行可证）。

## 四、怎么复现

```bash
# 1) 工作台项目（EP.04 文案导入 → 我们自己的配音/时间线/混音）
node workbench/packages/core/bin/vwb.js voice ep04-wgs
node workbench/packages/core/bin/vwb.js timeline ep04-wgs --build
node workbench/packages/core/bin/vwb.js mix ep04-wgs

# 2) 两版逐帧重渲（参照版用他们的 tl-zh.json + zh.m4a；工作台版用我们的 timeline）
node _scratch/w7-template/run-ep04-parity.mjs     # ~200 s
node _scratch/w7-template/compare-ep04.mjs        # 抽帧 + 并排 + 响度
```

## 五、结论

- **"工作台能用自己的时间线驱动真渲染器出片"这条已经证实**：2380 帧全片、1080×1920/30fps、画面与参照版同源。
- 与参照版的差异**全部来自配音/时间线/字幕切分规则**，不是渲染质量差异。
- EP.05 若要同样做，只缺 `ep05-wrist/src/assets`（KNOWN-ISSUES B1）。

