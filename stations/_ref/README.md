# 参考检查器与参考答案（Hark 维护，DS 不改）

**原则（开哥 2026-12-08 23:42/23:43）**：选题、口播、分镜是主观的，只挡明显的硬错（格式、字段、禁词、超时长、编造素材 id、改了没让改的句），风格类一律只提示（WARN），过不过由开哥在确认点定。真正严格验收的是后半段：稿、画面、配音都定了之后，出来的结果能不能对得上（时间线、字幕、切点、3D、时长、响度、片尾）。硬/软分级见 `../LEVELS.json`，检查器读它，不写死。

- `ref_check_brief.py`（S01）、`ref_check_script.py`（S02）：逐条照 STATION.md §6.1 实现，是检查器的「标准答案」。S08 的在 `../S08-shots/examples/ref_check_shots.py`。
- `ref_check_storyboard.py`（S03）。
- `cases/`：38 个输入。真实的有 EP.01–05 的 brief 与定稿口播（含被开哥打回的 EP.05 v10、EP.01/02 原受众），反例是在 EP.05 v12 定稿上每次只改一处，只应挂一条检查。
- `golden.json`：每个 case 每条检查的 PASS/WARN/FAIL/SKIP。

**验收**：JS 检查器 `S01-brief.js` / `S02-script.js` 对每个 case 的输出，按 id 取最严级别后，必须与 golden.json 的 `expect` 一模一样（SKIP 的那条可以不出；msg 不比）。请写成 core 测试 `test/w9-golden.test.js`，读这里的文件跑。

改卡或改参考检查器后：`python3 make_golden.py` 重生成。
