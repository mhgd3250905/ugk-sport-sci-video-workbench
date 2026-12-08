# W8 P0/P1 界面修复验证（素材单闸门 / 机器阶段入口 / 失败原因+重试 / 配音状态）

> 面向 Hark 的 P0-1、P0-2 交付记录。
> 环境：本机 `dev/preview.html`（mock 传输层）用 Playwright 跑 **55 项断言全绿、控制台 0 error**；
> **真机（host，127.0.0.1:3080）本轮未能复验**：插件热重载报 `HMR transactions cannot be nested`，
> 需要一次重启才能把新 client 与 host 一起加载（已在飞书单独说明）。

## 一、修了什么

| # | 问题（来自 `_scratch/ui-test/issues.md`） | 修法 |
|---|---|---|
| P0-1 | 渲染失败只显示「任务状态 failed」，没有原因/日志/重试 | 队列条目显示 `error` + `stderrTail`/`stdoutTail`（默认收起，点「看日志」展开最后 20 行）；`canResume` 给「重试」（`POST /queue {action:'resume'}`）；同一批加 `exitSummary.stderrTail` 到接口 |
| P0-2 | 看板 04/05/08/09 没有任何执行入口，渲染被前置永久卡住 | 素材页加「生成素材单 / 记录样帧已看 / 通过素材单」+ 状态条（谁、何时看得样帧）；成片页加「工程搭建 → 画面合成 → 关键帧自查」三步条（与 CLI 同一套 host 接口）；`contact-sheet` 阶段未 done 时**渲染按钮禁用**并给「先做关键帧自查」一键入口 |
| P0-2b | 素材导入没有界面入口 | 素材页新增「从渲染机导入素材（RGB-alpha）」：repo/ref/dir/ids/slotAliases → 真实 POST（30–60s loading、防连点）、report 表格（id/frames/fps/step/box/kp/revision）、失败显示 error |
| P1-a | 「渲染成片」连点会重复入队 | 提交/轮询/重试全局 busy + 同步 ref 锁（同帧连点只入队 1 条，二次点提示「已在提交中/已在队列」） |
| P1-b | 取消后显示「失败」，与真失败混淆 | `cancelled` → 黄色「已取消」，不再走红色失败样式；与 failed 分色 |
| P1-c | 配音页「已配 2」却写「还差 2 句」、两个「开始配音」 | pending 以逐句状态为准（`voice.lines`），顶部/徽章/底部文案/主按钮同一口径；pending=0 只留禁用的「全部已配」；无版本时只留一个空态主按钮 |

## 二、证据（截图在 `docs/screenshots/w8-p0/`）

- `01-asset-spec-no-review.png`：素材单没有样帧记录时，状态条写「样帧还没人看过，approve 会被拦」且按钮禁用
- `02-stage-flow-bar.png`：成片页「工程搭建 / 画面合成 / 关键帧自查」三步条
- `03-render-blocked.png`：关键帧自查未做 → 渲染被拦 + 「先做关键帧自查」
- `04-queue-failed-log-retry.png` / `05-final-page-queue-log.png`：失败任务展开日志（error + stderr/stdout）+ 「重试」
- `06-voice-unified-state.png`：配音页统一状态（不再自相矛盾）
- `07-render-dedupe.png`：连点只入队一次
- `08-pose-import-report.png`：素材导入 report 表（id/frames/fps/step/box/kp/revision）

## 三、自测

```bash
node packages/dsh-plugin/build.mjs --preview   # exit 0：client.js 563.3 KB / preview 1831.2 KB
# Playwright（python）打开 dev/preview.html：
#   55/55 断言通过，控制台 0 error
#   mock 覆盖：素材单（已看/未看/无）、队列（failed/cancelled/running/completed）、配音矛盾态、
#             素材导入成功/失败/已导入、contact-sheet 结果
```

## 四、遗留

1. **真机复验待一次重启**（HMR 报 `HMR transactions cannot be nested`，插件 disable/enable 都失败）。重启后要复验：素材单三按钮→approve 被拦/通过、成片页三步条真实执行、失败任务日志与重试、配音页状态。
2. 失败队列仍只显示最近 5 条（issue #23「查看全部」未做）。
3. 导出/下载 mp4 入口、分镜同步、文案未保存拦截属于其它 issue 轮次，本轮未做。
4. 素材导入界面只验证到 mock 的 loading/成功/失败路径，**未连真实 host 跑 git/ffmpeg 导入**（随真机复验一起）。
