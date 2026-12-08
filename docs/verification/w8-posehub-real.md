# PoseHub 动作库 · 真机验证（重启后）

- DSH：Anti 于 2026-12-08 17:4x 重启，PID 41496，`127.0.0.1:3080`，令牌 `dsh-launch.log` 第 151 行
- 页面：真机 `#/p/ep05-clip/assets`（非 preview/mock）
- 目的：确认 pack 锁在 stable 的 r2-v44、catalog sha 写进素材记录

## 步骤与结果

| 步 | 操作 | 结果 | 截图 |
|---|---|---|---|
| 1 | 打开素材页，等动作库自动加载 | `pack r2-v44 · catalog aebb8ff6… · 340 个动作 · 已 pin` | `01-real-search-frog.png`（含搜索前状态） |
| 2 | 搜索框输入 `frog` → 点「搜索」 | 结果表筛出 2 条：`s-frog`、`t-frog-stand` | `01-real-search-frog.png` |
| 3 | 点 `t-frog-stand` 行的「导入」 | 展开 start / count / step 与 ref `t-frog-stand@r2-v24` | `02-real-import-params.png` |
| 4 | 参数改 90 / 30 / 3 → 「确认导入」 | 成功：结果块显示目标目录与 frames/hands | `03-real-import-done.png` |

## 素材记录（`projects/ep05-clip/src/template/assets/pose.json`）

```json
{
  "id": "t-frog-stand",
  "frames": 30,
  "fps": 10,
  "step": 3,
  "box": [0.0667, 0.2111, 0.9319, 0.7861],
  "pack": "r2-v44",
  "mediaRevision": "r2-v24",
  "catalogSha": "aebb8ff664054fe9e0247d76cdb070ab7dcfa9866be0f8be6b1bb843284a8317",
  "mediaSha256": "a1408a675d5cb5d8a9cb0065f0421a493ff4596959a2f41e372ac9235a8d3dca",
  "hands": 30,
  "revision": "PoseHub r2-v44 r2-v24 catalog aebb8ff6…"
}
```

结论：**pack + catalog sha + 媒体 sha + rev 全部写进素材记录**，与 Hark 要求一致。

## 修复的两个 bug（真机 400 的根因）

1. `loadCatalog` 用 `response.text()` 字符串算 catalog sha（会被编码归一）→ 改为 `arrayBuffer` 原始字节
2. 界面把 `stable` 当历史 pack → `/pack/stable/catalog.json` 404 → core/service/api 三处归一：dev/beta/stable 视为通道

## 运维

改 `packages/core/**` 后必须**重启 DSH**（host 里 `@ugk/vwb-core` 有 ESM 缓存，disable/enable 不重载）——已写 HANDOFF 9.5 与 gaps I1。
