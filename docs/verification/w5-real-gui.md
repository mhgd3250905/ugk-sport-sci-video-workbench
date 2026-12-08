# W5 真机验证记录（成片页 / 渲染队列 / 版本历史）

> 验证对象：`main`（含 PR #6）构建出的插件，装在本机 DSH（`dsh web`，重启后 node PID 63912，
> `127.0.0.1:3080`）里跑**真实界面 + 真实数据**（`projects/ep05`）。
> 令牌从 `ops/logs/dsh-launch.log` 里最后一条带 `token=` 的地址读取，**未落盘、未入群**。

截图在本目录 `docs/screenshots/w5-real/`。

## 一、三项点验结果

| # | 检查项 | 结果 | 证据 |
|---|---|---|---|
| 1 | **成片页真视频播放** | ✅ `video` readyState **4**、1080×1920、时长 77.2s；`GET /projects/ep05/final` → `200`，媒体字节流 `200 video/mp4`（2,232,940 字节） | `01-final-real-picture.png` |
| 2 | **QC 21 项** | ✅ `GET /final` 里 `qc = 21/21`；「跑质检」按钮点击后重新生成报告（版本 qc v005 → v006） | `05-qc-rerun.png` |
| 3 | **6 帧抽图** | ✅ 成片页「6 帧抽图」区显示 `out/check/…-frames.jpg`（均匀跨全片取样，见 W5 PR 修正） | `01-final-real-picture.png` 下半部 |
| 4 | **点「渲染成片」看队列** | ✅ 点击后任务入队并**被消费**：`{status:"running", pct:5}` → `{status:"completed"}`，队列计数 `completed 2 / total 3` | `03-render-running.png`、`04-render-done.png` |
| 5 | **版本页「设为当前」** | ✅ 选「时间线」阶段后点「设为当前」：`timeline.current` **v016 → v015**，旧版本目录不删 | `02-versions-switch.png` |

## 二、真机暴露并已修掉的问题（在 W6 PR 里）

1. **点「渲染成片」只排队、永远不动**。
   - 现象：`POST /render` 返回 `queued:true`，队列里状态一直是 `queued`，没有任何进程去跑它。
   - 根因：界面只负责**入队**，但插件里**没有队列消费者**（CLI 的 `vwb queue run` 才是消费者）。
   - 修法（W6 分支）：插件 `index.js` 里加一个 2 秒一次的队列执行器 `service.runQueueOnce()`，
     依赖 `Queue` 自带的 `runner.lock` 保证全局串行；抢不到锁就跳过。
   - 修复后真机实测：点击 → running 5% → completed（见 03/04 两张图）。

2. **版本页「设为当前」找不到按钮**（自动化脚本层面的坑，非产品缺陷）。
   - 按钮的 `aria-label` 是「把「时间线」的当前版本设为 v016」，用「设为当前」做 role name 精确匹配会落空；
     改为按可见文本定位即可。已记录在验证脚本备注里。

## 三、复现方法

```bash
# 1) 起 DSH（Anti 用 ops/restart-dsh.ps1），令牌在 ops/logs/dsh-launch.log 最后一条 token URL
# 2) 装插件（本机已装，改过 packages/core 之后必须重启进程）
# 3) 打开 http://127.0.0.1:3080/?token=… → 左侧栏「出片工作台」→ 期号 ep05 → 顶栏「成片」
# 4) 点「渲染成片」看队列；到「版本」页选一个阶段点「设为当前」
```

## 四、遗留

- 真机点击「渲染成片」渲的是**占位画面**（默认管线）；用真画面需要勾「用导入的真画面渲染」或跑
  `vwb render ep05 --picture run`，该入口在 W6 里加，**需要再重启一次**才在真机生效。
- 画面在 `<video>` 里显示时，Chromium 对无用户手势的 `currentTime` 跳转会被忽略（截图为第 0 帧），
  不影响播放与 QC。
