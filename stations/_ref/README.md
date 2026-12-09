# 参考检查器与参考答案（Hark 维护，DS 不改）

**原则（开哥 2026-12-08 23:42/23:43）**：选题、口播、分镜是主观的，只挡明显的硬错（格式、字段、禁词、超时长、编造素材 id、改了没让改的句），风格类一律只提示（WARN），过不过由开哥在确认点定。真正严格验收的是后半段：稿、画面、配音都定了之后，出来的结果能不能对得上（时间线、字幕、切点、3D、时长、响度、片尾）。硬/软分级见 `../LEVELS.json`，检查器读它，不写死。

- `ref_check_brief.py`（S01）、`ref_check_script.py`（S02）：逐条照 STATION.md §6.1 实现，是检查器的「标准答案」。S08 的在 `../S08-shots/examples/ref_check_shots.py`。
- `ref_check_storyboard.py`（S03）。
- `ref_check_voice.py`（S06）：§7.1 能从文件判定的全部 13 项（upstream-final、complete、raw-complete、voice-fixed、rate-rule、words-match、words-monotonic、tightened、cap、unchanged-md5、changed-md5、backup、tag）。输入是项目 `src/` 目录（+ upstream/brief/timing）；口径写在文件头。ffprobe（raw 时长）/ffmpeg（silencedetect）逐句串行。
- `make_neg_wav.sh`：从 EP.05 v2.2 成品 `07-ex3.wav` 造 S06 两个反例 wav 到 `/workspace/work/ref-neg/`（尾补 0.6 s、句内插 0.5 s，各几百 KB，两条 ffmpeg 串行）。
- `ref_check_timeline.py`（S07）：§7.1 能从文件判定的项（duration、frames、tag、lead-tail-floor、beats-count、beats-order、minafter-ref/met、abcut、version；要 storyboard/media/voice-report 的记 SKIP）。
- `ref_check_output.py`（S11+S12 的 mp4 客观项）：resolution、frames、duration、av-length、loudness、true-peak、audio-format、faststart、tag、total、banned-zh。一次 ffprobe `-count_packets` + 一次 `ffmpeg -vn -af ebur128=peak=true` + 读 mp4 顶层 box；ffprobe/ffmpeg 一次只跑一个。
- `make_neg_mp4.sh`：从 EP.03 zh v1 成片造 S12 反例到 `/workspace/work/ref-neg/`（全部 `-c:v copy`，几秒跑完；faststart 二次写在 JuiceFS 上会 I/O error，所以先写 /tmp 再搬）。
- `cases/`：S01–S03 共 38 个输入。真实的有 EP.01–05 的 brief 与定稿口播（含被开哥打回的 EP.05 v10、EP.01/02 原受众），反例是在 EP.05 v12 定稿上每次只改一处，只应挂一条检查。
  S07：EP.05 v2.2 / v2.1、EP.03 的真实交付时间线（正例），EP.05 v2.2 补上新字段 frames/cuts/timelineVersion 的完整版（正例，版本 f07eb8ba9bf51716 与卡上一致），以及在完整版上各改一处的 8 个反例（版本跟着重算，只挂一条）。
  S06：EP.05 zh v2.2（只重配 ex3、留档 v11、voice-report = `S06-voice/output.example.json` 实测值；正例全 PASS）、EP.03 zh v1（甩卖腔逐句 rate、tag 有口播；**真实成品违卡**：tag wav 3.552 s + LEAD 0.05 + TAIL 0.12 = 3.722 > 3.0，golden 照卡 FAIL，卡不改），以及在 EP.05 上各坏一处的 12 个反例。**wav/mp3 不进仓库**：每个 case 的 `tree.json` = `{项目内相对路径: {file: 仓库内副本} | {abs: 绝对路径, sha256} | {dir: true}}`；lines、words.json、voice.py 的副本在 `cases/S06-src/<ep>/`，反例专用的在 `cases/S06-neg-<名>.*`。物化到临时目录（wav/mp3 **复制**，不要软链：检查器用 `Dirent.isFile()` 列目录）后 `src/` 即输入；`voice-report` → `src/voice-report.json`，`timing`（timeline.py 的 LEAD/TAIL）→ `src/timing.json`，`upstream` = state.stations，`brief` 作 S01 上游。
  S12：EP.03 zh v1 成片（开哥已过，正例）+ 4 个只坏一处的 mp4（音量 −6 dB、截 2 s、无 faststart、音轨短 0.67 s）。**mp4 不进仓库**：case 只记 `mp4` 绝对路径和 `mp4Sha256`，输入里只有 tl/lines。
- `golden.json`：每个 case 每条检查的 PASS/WARN/FAIL/SKIP。

**验收**：JS 检查器 `S01-brief.js` / `S02-script.js` 对每个 case 的输出，按 id 取最严级别后，必须与 golden.json 的 `expect` 一模一样（SKIP 的那条可以不出；msg 不比）。请写成 core 测试 `test/w9-golden.test.js`，读这里的文件跑。S07/S12 同理：`S07-timeline.js`、`S12-qc.js`（S11 的 mp4 项可以由 S12 检查器一起出）逐条 id→level 对齐 golden（SKIP 可不出）。
- **mp4 类 case（station = S12-qc）**：`mp4` 路径不存在或 sha256 ≠ `mp4Sha256` 时，JS 测试**跳过**该 case（不算失败，打印 skip 原因）；CI 上没有成片是正常的。
- **timelineVersion 的 JS 复现**：= sha256(按键排序、紧凑、中文不转义的 JSON：`duration, scenes, voice, subs, beats`) 前 16 位，口径是 Python `json.dumps(sort_keys=True, separators=(",",":"), ensure_ascii=False)`。Python 把整数值的秒数写成 `0.0`，`JSON.stringify` 写 `0`——JS 里 `Number.isInteger(v)` 的数要写成 `` `${v}.0` ``，否则 EP.05 v2.2 算出 a63985871642d392 而不是 f07eb8ba9bf51716。
- 判定细节：frames 的「1/30 整数倍」按秒算 `|duration − round(duration×30)/30| < 0.001`；静音 tag（无文字）应有 1 拍（b0）；beats 在场景内允许 0.001 s 误差；abcut 重算 tc/aHold 与 cuts 字段差 ≤ 0.002 s；banned-zh 用 `common.BANNED` + 横叉/一字马（S12 卡表里有）。

改卡或改参考检查器后：`python3 make_golden.py` 重生成（S12 case 要本机有成片，反例先跑 `./make_neg_mp4.sh`；S06 要本机有 breaking-sci 真实工程，反例先跑 `./make_neg_wav.sh`）；没有成片的机器用 `--keep-mp4`、没有真实配音的用 `--keep-wav`，沿用现有 expect。所有 JSON 输入（含 EP.03 原件副本 `cases/src-ep03-sit-fig4.*`）都在仓库内，只有 mp4、wav/mp3 是绝对路径。
- JS 测试：S01–S03、S07 全部真跑；S06 默认跳过，`VWB_GOLDEN_WAV=1` 且 tree 里每个 abs 都在、sha 相符时才跑；S12 默认跳过（要跑 ffmpeg），`VWB_GOLDEN_MP4=1 pnpm test` 且本机有成片、sha 相符时才跑。
