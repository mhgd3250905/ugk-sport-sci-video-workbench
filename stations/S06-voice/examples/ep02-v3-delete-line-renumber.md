# EP.02 v3：删一整句 + 改一句（2026-12-01 10:50 CST）

来源：`ep02-active-hip/src/README.md`（v3 PAUSED 段：「study removed (lines/zh.json 10 lines, voice files renumbered 04-turn … 09-tag) … re-voiced myth only (voice_some.py + tighten 0.26, all other wavs byte-identical to v2)」）、`voice/zh` 与 `voice/zh-v2` 实测 md5。

## 改动
- 开哥 10:20「国外研究那个环节可以去掉」→ 删 `study` 整句（v6.2）。
- 误区段「趴在地上」→「撑在地上」（对齐新被动素材 5E 的四足撑地）→ 只重配 `myth`。

## 文件编号要跟着挪
NN = 这句在 lines/zh.json 里的序号。删掉第 04 句后，后面每句序号 −1。**没改内容的句子不重配，只改名**：

| v2（11 句） | v3（10 句） | md5（前 8 位） |
|---|---|---|
| 00-hook | 00-hook | 61f40340 = 61f40340 |
| 01-bridge | 01-bridge | d72e7314 = d72e7314 |
| 02-myth | 02-myth | **b109c3a1 → f15bf1ad（重配）** |
| 03-cause | 03-cause | 4808d486 = 4808d486 |
| 04-study | （删） | — |
| 05-turn | 04-turn | 832ac29d = 832ac29d |
| 06-ex1 | 05-ex1 | 4c241dbd = 4c241dbd |
| … | … | … |
| 10-tag | 09-tag | f8e50d52 = f8e50d52 |

做法：先备份 `voice/zh-v2/`、`voice/zh-raw-v2/`、`lines/zh-v2.json`；在 `voice/zh-raw/` 里删 `04-study.*`，把 05–10 的 `.mp3` 和 `.words.json` 依次改名成 04–09；`voice_some.py zh myth`；`tighten.py zh 0.26`；比 md5（按 key 比，不按序号比）。

## 注意
- 比 md5 要按 **key** 对：v2 的 `05-turn` 对 v3 的 `04-turn`。
- EP.02 的 tag 是有口播的（`rate: "+22%"`，要塞进 3 s）；EP.05 起 tag 改为无口播 `silent: 2.6`，不生成音频。
