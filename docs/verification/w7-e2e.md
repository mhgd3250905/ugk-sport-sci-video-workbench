# W7 全链路冒烟（EP.99 `ep99-smoke`）

> Hark W7 第 2 项：**新建一个空项目，从选题走到成片**，中途故意**退回一次**、**取消一次**、**重启 DSH 一次**，
> 验证都能续上。
> 时间：2026-12-08 11:03（Phase A）→ 11:04（重启前入队）→ 11:08 DSH 第四次重启（PID 46316）→ 11:09–11:21（Phase B）。
> 全部走工作台自己的 CLI（与 UI 同一套 core）；UI 侧的取消/清理已在 W6 真机验证过（PR #9）。

## 一、Phase A：从零建项 → 成片（17 步，33.8 秒）

`ep99-smoke` 是**不播种模板**的空项目（`vwb new` 不带 `--from-template`），从零开始：

| # | 步骤 | 结果 |
|---|---|---|
| 1 | `vwb new ep99-smoke --title … --episode EP.99` | ✅ 建项目 |
| 2 | `vwb brief`（受众/论点/钩子） | ✅ brief v001 |
| 3 | `vwb approve brief`（开哥确认点） | ✅ 已定 |
| 4 | `vwb copy-save` 第一版文案 | ✅ copy v001 |
| 5 | **`vwb reject copy`（故意退回，原因「第二句太书面」）** | ✅ 退回成功，阶段回进行中 |
| 6 | `vwb copy-save` 按意见改口语 | ✅ copy v002（**旧版 v001 保留**） |
| 7 | `vwb copy-check` | ⚠️ exit 2：文案自检有告警（预期行为，不是失败） |
| 8 | `vwb approve copy` | ✅ 已定 |
| 9 | `vwb storyboard-save` | ✅ storyboard v001 |
| 10 | `vwb approve asset-spec` | ⚠️ 跳过：纯 CLI 冒烟没有产出素材单（UI 里由模型助手出草稿） |
| 11 | `vwb voice`（真 TTS） | ✅ voice v001：6 句 / 19.368 s / 24.3 s 合成 |
| 12 | `vwb timeline --build` | ✅ timeline v002，6 段 |
| 13 | `vwb mix` | ✅ tighten 省 3.517 s，−14.5 LUFS / TP −1.5 |
| 14 | `vwb render` | ✅ 1080×1920 / 30 fps / **528 帧 / 17.6 s** |
| 15 | `vwb qc` | ✅ 通过；「时间线无遗留问题 = 0」 |
| 16 | `vwb final` | ✅ 成片 0.5 MB，混音 17.601 s |
| 17 | `vwb status` | ✅ **7/14 已定 · 0 失败 · 1 待确认**（成片质检按规则进「待开哥确认」） |

**退回语义验证**：copy 有 v001 与 v002 两个版本目录，`currentVersion` 指 v002，history 里能看到 `reject` 与两次 `save`。

## 二、重启验证（Phase B）

时间线：11:04:25 入队 `j-10942cf5` → 11:04:31 **完成**（4 秒，渲染任务本身很短）→ 11:08 DSH 重启。

| 检查 | 结果 |
|---|---|
| 重启前入队的任务 | `completed`（在重启前 4 秒跑完，**这一轮没被重启打断**，如实记录） |
| 重启后队列 | 6 个任务的状态都在（4 completed / 2 cancelled），seq 连续，没有丢任务 |
| 重启后新任务（走插件接口 + 插件队列执行器） | ✅ `POST /render` → `j-82d493e3` → `queued` → **`completed`**（5 秒） |
| 项目状态 | ✅ 7 个阶段的 state / currentVersion / 版本数全部保留（brief v001、copy v002、storyboard v001、voice v002、timeline v004、mux v005、qc needs_review） |
| 成片文件 | ✅ `out/…-11-04.mp4` 仍在（17.6 s / 528 帧） |
| 项目列表 | ✅ `ep99-smoke` 正常出现在项目列表 |

## 三、"任务被中断"专项测试（重启没打断，另做受控崩溃）

重启没有打断任务，所以补一个**受控崩溃测试**（强杀 runner 进程模拟断电）：

第一次测试（用当时部署的代码）**发现一个真缺陷**：
> 强杀 runner 后任务停在 `running`，再跑一个 runner 也不会自愈 —— 因为 `runOnce()` 不调用 `recover()`，
> 而 `recover()` 只把过期 running 标 `interrupted`、不自动续跑。结果是"僵尸任务永远在跑，活没人干"。

**已修**（`packages/core/src/queue.js`）：
1. `runOnce()` 每次开跑前先 `recover()` —— 任何一次 runner 启动都会自愈；
2. `recover()` 默认**自动续跑**（`interrupted → queued`），受 `maxAttempts`（默认 3）限制，反复崩溃不会无限重跑；
3. 新增 3 项测试：runOnce 自愈、autoResume 语义、超上限不再续跑。

修复后复测（全走 CLI 的新 core）：

```
1) enqueued: j-6919b6f2
2) running: attempts=1
3) 强杀 runner → 状态仍 running（心跳停住）
4) 等心跳过期 9 s
5) vwb queue recover → {"recovered":["j-6919b6f2"],"resumed":["j-6919b6f2"]} → 状态 queued
6) vwb queue run → j-6919b6f2 completed
FINAL: {"status":"completed","attempts":2}
```

## 四、本轮冒烟发现的另一个真问题（已修）

**W7 分支基于过期的本地 main**：本地 `main` 落后 origin/main（缺 PR #9 的 `startRender` 修复），
`git checkout -B w7/… main` 建分支后，第四次重启加载的就是**没修复的 host 代码** → 重启后 `POST /render` 又返回 400。
已 `git merge origin/main` 同步并由分支重新加载后恢复（`200 queued`）。
**规矩**：开分支前先 `git fetch && git log origin/main`，分支随时保持与 origin/main 同步；重启前确认工作树是主线代码。

## 五、已知限制（本轮如实记录）

1. 重启恰好发生在任务完成后，所以"重启打断任务"这条**没有在真实重启里命中**，用受控强杀补测（结论等价）。
2. 队列自愈的修复在 **Host 进程内**要等下次重启才生效（CLI 路径已生效）。PR #10 合并后那次重启即可。
3. `asset-spec` 在纯 CLI 冒烟里没有产出（要 UI 的模型助手），所以那一步跳过；`copy-check` 的 exit 2 是"有告警"的正常语义。

## 六、复现

```bash
node _scratch/w7-smoke/phase-a.mjs      # Phase A（33.8s，会先删掉旧 ep99-smoke 重来）
node _scratch/w7-smoke/crash-recover-v2.mjs   # 受控崩溃 + 恢复
```
