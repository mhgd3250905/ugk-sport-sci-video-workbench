# 各期配音参数（实测自各期 src/voice.py 与 lines/zh.json）

| 期 | 声线 / 语速 / 音调（voice.py `DEF`） | 逐句 rate | tighten | 配完时间线 | 说明 |
|---|---|---|---|---|---|
| EP.01 flare-hip | zh-CN-YunjianNeural +6% / −2Hz | 只有 tag `+22%` | 0.26 | v3.1 79.37 s | 「same voice/settings as the wrist bboy v3 zh cut」；v3 试过 +12%（75.7 s），留 +6%（78.7 s） |
| EP.02 active-hip | 同上 | 只有 tag `+22%` | 0.26 | v3 86.93 s | tag 有口播，要塞进 3 s |
| EP.03 sit-fig4 | 同上（DEF） | **全部逐句**：甩卖段 joke/sell/pitch/bogo/outro/tag `+22%`，其余 `+12%` | 0.26 | 84.67 s | 开哥定的「路边甩卖广告腔」；+6% 版留档 `voice/zh-r6` |
| EP.04 wgs | 同上 | 同 EP.03（sell/pitch/bogo/outro/tag +22%，其余 +12%） | 0.26 | 70.47 s | 风格同 EP.03 甩卖腔 |
| EP.05 wrist | 同上 | **无**（所有句同一语速） | 0.26 | v2.2 78.60 s | tag 改 `silent: 2.6`，无口播 |
| 英文（EP.05 en） | en-US-AndrewNeural +4% / +0Hz | 每句 `+8%` | 0.26 | 74.53 s | 归 S13；EP.03 的 voice.py 里 en 还是旧的 GuyNeural，不要用 |

规则（从上表得出）：
- 声线、音调永远不换（开哥试过开源 TTS 后选回 YunjianNeural；商用投放前换 Azure 同声线，不在本站做）。
- 默认所有句 `+6%`。只有 brief/风格块明确写了「甩卖腔」时，才用 EP.03/EP.04 的 `+12% / +22%` 逐句分档；写在 `lines/zh.json` 的 `rate` 字段里，不改 `DEF`。
- tag：无口播 → `silent: 2.6`；有口播 → 该句 `+22%` 且配完 ≤ 3 s。

调用（沙盒原样 / 本机）：
```
PYTHONPATH=/workspace/work/pylib env -u HTTPS_PROXY python3 voice.py zh     # 沙盒：edge_tts 在 pylib；去掉代理变量才能连微软
python voice.py zh                                                         # 本机 Windows
```
edge-tts 失败：`synth()` 自动重试 4 次、每次间隔 2 s，还失败就 `edge-tts failed` 退出 → 查网络/代理，**不换声线**。
