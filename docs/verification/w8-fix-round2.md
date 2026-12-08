# 验收问题修复 + 真机自测（第二轮，PID 22940）

针对 EP.103 验收的 11 条 issues 修复后的真机自测记录。

## 修了什么

| issue | 修法 | 自测 |
|---|---|---|
| #7 画面/音轨时长对不上 | 模板渲染前：① 混音对应时间线 ≠ 当前时间线 → 自动重建混音；② 合成时间线版本 ≠ 混音版本（或 tl/mix 时长差 >1 帧）→ **自动按当前配音重排画面**；结果写 `final.recomposed`，成片页出黄条提示 | CLI：`混音用的是旧时间线 v024 → 重建 v026`；真机：`recomposed: true` + 黄条可见 ✓ |
| #7 尾静音未检 | QC 新增「成片末尾无声段 ≤0.5s」 | QC 20/21（唯一 ⚠️ 是片段项目无分镜行，属预期） |
| #6 队列完成后不刷新 | RenderQueuePanel 只要有 queued/running 就 2s 轮询；在跑数与条目同源；终态回调刷新成片页；completed 100% | 真机点模板渲染 → 页面自动更新为完成，无需刷新 ✓ |
| #1 新建要连点两下 | App.jsx：hashchange 不再关闭刚打开的向导 | 列表页单击即开 ✓ |
| #2 新项目预填 EP.05 全文 | 向导新建不再播种模板文案/选题（空稿） | 新项目文案页无 EP.05 文本 ✓ |
| #3 文案已定稿还让去文案页 | VoicePage 按 copy 状态判断 | 页头不再提示去文案页 ✓ |
| #4 配音中刷新状态丢失 | 进页读 /queue，有 voice 任务就接管轮询显示「正在配音…」 | 刷新后显示「正在配音…」、非空态 ✓ |
| #5 「只重配这句」文案矛盾 | 改「重配整批」，说明统一 | — |
| #9 角标写死 EP.05 | compose 用本期项目元数据改写 episode.json 的 `ep`/`title` | 新项目角标为期号/标题（模板渲染时生效） |
| #10 成片只显示文件名 | 显示完整路径 + 复制路径 | 页面显示 `projects/ep05-clip/out/…` ✓ |
| #11 完成条目 0% | completed 一律 100% | — |
| #8 抽帧图缺失 | 模板渲染也生成 `out/check/*-frames.jpg` 并写 meta.contactSheet | QC「抽帧图存在」通过 |

## 自测（真机，Playwright）

脚本：`_scratch/w8-selftest/selftest.py`、`selftest-v2a.py`、`selftest-v2b.py`；结果 JSON 同目录。
截图：`docs/screenshots/w8-selftest/`（13 张）。

关键结果：
```json
{
 "create_api": 200,
 "new_copy_empty": true,
 "voice_started": true,
 "template_started": true,
 "template_job": {"label": "模板渲染成片 ep05-clip", "status": "completed"},
 "recomposed_banner": true,
 "final_meta": {"frames": 565, "durationSeconds": 18.826, "recomposed": true},
 "full_path": true
}
```

## 遗留（报 Hark 定）

- 「按集换模板结构」属新阶段，未做（Hark 已知）
- 片段项目 QC 的「时间线无遗留问题」仍会 ⚠️（无分镜行），属数据缺口
- 之后若再发现 core 问题：只记 issues，等验收子代理交付后统一修（Hark 2026-12-08 指示）
