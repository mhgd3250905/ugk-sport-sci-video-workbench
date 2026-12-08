# W8 P0/P1 真机复验（重启后，2026-12-08 16:2x）

> 环境：DSH 重启后新 PID 45636，`http://127.0.0.1:3080`，令牌取自 `ops/logs/dsh-launch.log` 最后一条。
> 复验方式：Playwright 打开真机页面操作（不是 preview、不是 mock），截图在 `docs/screenshots/w8-p0-real/`。
> 原始结果：`_scratch/w8-p0-real/results-v2.json`、`results-v5.json`。

## 0. 新 client / host 是否加载

- 新 host 接口直接请求成功：`GET /projects/ep99-smoke/asset-spec` → 200（返回 `version`、`review`）；
  `GET /projects/ep99-smoke/import-assets` → 200（返回 `assetsDir`）；`GET /queue` → 200（jobs 带新字段）。
- 新 client 在页面上可见：素材页有「生成素材单 / 记录样帧已看 / 通过素材单」「从渲染机导入…」；成片页有「工程搭建 / 画面合成 / 关键帧自查」。

## 1. 素材单闸门（P0-2）

状态：为 ep99-smoke 新生成素材单 **v004**（无样帧记录）。

| 步 | 操作 | 结果 | 截图 |
|---|---|---|---|
| 1 | 打开素材页 | 状态条提示「样帧还没人看过 / approve 会被拦」，`通过素材单` 存在 | `01-asset-spec-blocked.png` |
| 2 | 点「记录样帧已看」→ 弹框确认 | 记录成功，状态条显示 **开哥 / 2026-12-08 16:2x** | `02-asset-spec-reviewed.png` |
| 3 | 点「通过素材单」 | 通过成功（v004 已定） | `03-asset-spec-approved.png` |

结果：**PASS**（未记录时被拦、记录后可过）。

## 2. 三步流程条 → 渲染解锁（P0-2）

项目 `w8-verify2`（新建，只到文案/配音/时间线；无工程/合成/关键帧）。

| 步 | 操作 | 结果 | 截图 |
|---|---|---|---|
| 1 | 打开成片页 | 存在「工程搭建 / 画面合成 / 关键帧自查」，渲染按钮禁用 + 黄条「渲染被前置挡住：09 关键帧自查 待定」 | （v2 系列截图） |
| 2 | 点「工程搭建」 | 05 已做（✓ 已做） | （v2 系列） |
| 3 | 点「画面合成」 | 08 已做（✓ 已做） | （v2 系列） |
| 4 | 点「关键帧自查」→ 模板模式 | 进入「执行中…」后失败：EP.05 模板缺 `handstand/sidehold/thomas` 三个 pose（Hark 裁定的库/渲染来源，尚未导入），属资产缺口 | （v2-08） |
| 5 | 改点「从视频抽帧」（真机一次成功） | 09 完成，黄条消失，**渲染按钮变为可用** | `04-final-render-unlocked.png` |

结果：**PASS**（界面可真正推进 04/05/08/09；闸门解除后渲染解锁。模板模式在 EP.05 资产补齐前会失败，这是已知资产缺口）。

## 3. 失败诊断 + 重试（P0-1）

用队列里已有的真实失败任务（j-52340b16，0% 失败，reason 是「整片渲染前必须先做关键帧自查」）。

| 步 | 操作 | 结果 | 截图 |
|---|---|---|---|
| 1 | 点失败条目的「看日志」 | 展开显示 `error`：`退出码 1：✗ 整片渲染前必须先做关键帧自查…` | `05-queue-failed-log.png` |
| 2 | 点「重试」 | 任务重新入队（`POST /queue {action:'resume'}`），队列状态刷新 | `06-queue-retried.png` |

结果：**PASS**。

## 4. 素材页导入入口（P0-2b）

项目 `w8-verify2` 素材页 → 「从渲染机导入…」展开表单（repo=3D-Pose-Hub、ref=fd841453、dir=deliver/ep05-wrist、ids、slot 别名）。

| 步 | 操作 | 结果 | 截图 |
|---|---|---|---|
| 1 | 展开导入表单 | 显示 6 个输入（repo/ref/dir/ids/slots）与目标目录 | `07-import-form.png` |
| 2 | 真实点击「开始导入」（真实 git + ffmpeg） | 导入成功，report 出现（含 props-stool / pronation-A 的 frames/box） | `08-import-result.png` |

结果：**PASS**（真机真跑，不是 mock；`results-v5.json` 中 `check4_imported: true`）。

## 结论

四条 P0/P1 复验全部通过（check2 的模板模式失败 = 已知 EP.05 资产缺口，视频模式通过并解锁渲染）。
真机截图：`docs/screenshots/w8-p0-real/01..08`。
