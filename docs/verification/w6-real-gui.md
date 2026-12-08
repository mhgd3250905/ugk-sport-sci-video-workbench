# W6 真机验证记录（真画面渲染 / 取消任务 / 版本清理）

> 对象：`main`（含 PR #7 #8）装在本机 DSH（第三次重启后 node PID 60244，`127.0.0.1:3080`），
> 真实界面 + 真实数据（`projects/ep05`）。令牌从 `ops/logs/dsh-launch.log` 最后一条 `token=` 读，
> 未落盘、未入群。截图在 `docs/screenshots/w6-real/`。

## 一、三项点验结果

| # | 检查项 | 结果 | 证据 |
|---|---|---|---|
| 1 | **导入真画面渲染** | ✅ `GET /import-run` → `exists:true`（1080×1920/30fps/78.6s/2358 帧）；成片页出现「用导入的真画面渲染」勾选；勾选后点「渲染成片」→ 队列 running → completed；成片 `mode=imported-run-video`、77.2 s、55.4 MB | `01-picture-checkbox.png`、`02-final-real-mode.png` |
| 2 | **取消运行中任务** | ✅ 入队 `j-0cb7adc6`（running）→ 队列行「取消」→ 确认框「取消这个任务？」→「确认取消」→ 队列状态变 `cancelled`，页面黄字「已取消」不重复弹 toast | `05-cancel-confirm.png`、`06-cancelled.png` |
| 3 | **版本页真清理** | ✅ 预览 → 确认删除（保留 3）：`timeline 6→3`、`mux 9→3`、`qc 4→3`，版本列表与历史即时刷新 | `03-prune-preview.png`、`04-prune-done.png` |

## 二、真机暴露并已修掉的问题

1. **`POST /render` 返回 400（`ReferenceError: args is not defined`）**
   - 现象：点「渲染成片」报「工作台操作未完成」，队列里没有任何新任务。
   - 根因：我在 W6 收尾批改用脚本替换 `startRender` 时，只替换了函数体后半段（`args:` 改成 `args,`），
     `const args = [...]` 那一段没插进去，函数引用了一个未声明的变量。
   - 修法：重写 `startRender(slug, options)`，显式构造 `args`，并在 `picture:'run'` 时追加 `--picture run`；
     未导入真画面时给中文错误。
   - 教训：**批量文本替换改代码必须随后 `node --check` + 真机点一次**；这次就是靠真机点验抓到的。

2. **自动化脚本误判「确认删除」一直是 disabled**（非产品缺陷）
   - 用 `get_by_text('确认删除')` 会命中提示文案里的同名片段；改成
     `locator('[role=dialog] button').filter(has_text='确认删除')` 后状态变化正常
     （预览后由 disabled → enabled）。

## 三、复现步骤

```bash
# 1) DSH 已重启（Anti），令牌在 ops/logs/dsh-launch.log 最后一条 token URL
# 2) 打开 GUI → 出片工作台 → ep05 → 顶部「成片」
#    · 勾「用导入的真画面渲染」→「渲染成片」→ 等队列完成
#    · 再点一次「渲染成片」，在队列行点「取消」→「确认取消」
# 3) 顶部「版本」→「清理旧版本…」→「先看会删什么」→「确认删除」
```

## 四、遗留

- 取消运行中的任务要等当前 ffmpeg 收尾（SIGTERM → 宽限 → SIGKILL），到 `cancelled` 有秒级延迟。
- 真画面渲染用的是渲染机已导出的 `video-only.mp4`；用 `index.html` 逐帧重渲是 W7 的事。
