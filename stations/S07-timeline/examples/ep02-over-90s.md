# EP.02：超 90 s 时压参数没用，删句才行（2026-12-01）

来源：`ep02-active-hip/src/timeline-v1.py`、`timeline-v2.py`、`timeline.py`、`src/README.md`、Hark 日志 daily/2026-12-01 09:30–11:16。

| 版本 | 口播 | LEAD / TAIL | 时间线 | 结果 |
|---|---|---|---|---|
| v1 | script-v1（10 句含 study） | LEAD hook .45 myth .25 cause .25 study .3 turn .25 ex1 .6；TAIL .25–1.0（ex3 1.0、ex1 .9） | 84.37 s | 文案被开哥改方向，整片作废（草稿阶段就出片） |
| v2 配音 | script-v6.1（更长） | 同 v1 | **104.2 s**（纯口播 95.9 s） | 超 90 s，停在出画面前报 Hark |
| v2 成片 | 同上 | **压到最小**：LEAD 只留 hook .4 / ex1 .5 / tag .05，其余默认 .08；TAIL 只留 cause .2 / ex .25 / outro .2 / tag .12，其余默认 .15 | **99.47 s** | 压完还是超 9.5 s；Hark 问开哥是否删原因段约 10 s |
| v3 | script-v6.2：开哥 10:20「国外研究那个环节可以去掉」，删 study 句 | 同 v2 | **86.933 s（2608 帧）** | 开哥「这一版做得挺好的」 |

结论：
- LEAD/TAIL 从「舒服」压到「最小」只省了约 4.7 s（104.2 → 99.47）。删一句研究段省了 12.5 s。
- 超 90 s 时本站**只报数字**：超多少秒、每段多长、哪段是「研究/引用类」（最先删），退 S02；不压 LEAD/TAIL 到默认值以下，不改语速。
- EP.02 v2 的最小 LEAD/TAIL 后来成了 EP.03、EP.04 的默认（它们的 timeline.py 原样沿用）。
