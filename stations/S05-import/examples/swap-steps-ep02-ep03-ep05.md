# 占位接入 + 到货换素材：三期的真实写法（摘自各期 src/README.md 顶部）

## EP.03（2026-12-01，「换素材五步」原文，到货后 17 分钟出整片）
占位：wrong 段左右两半都先用 o-seated-fig4（左去色 + 红色弯脊柱 + 「不算」章，右 + 绿色直脊柱 + 「正品」章），屏幕 y 1262 黄字「占位素材 · 待换 …」，由 `episode.json clips.wrongPlaceholder=true` 控制。
> (1) copy the two clips (720×1440 RGB-over-alpha, 30 fps) + keypoints into `../media/hark-r2/`, check sha256 against their index.json;
> (2) prep_assets.py: add `'fig4-wrong': ('hark-r2/<wrong-id>.mp4', 3, '<rev>')`, `'fig4-right': (…)` to CLIPS and their sha256 to SHA; run it via heavy (prints each box);
> (3) episode.json: `clips.wrong` / `clips.right` = those ids, `wrongPlaceholder` = false;
> (4) index.html sceneWrong: re-fit `WL` / `WR` ({x 285 / 795, y 985, s 480}, set for the 3/4 fig4 box y .069–.928) so each figure sits within y≈740–1190 …, and re-read `WP` (neck / pelvis / bow / chest / head / waist / glute, 0..1 frame points) off the new side frames — the keypoints.json shoulder/hip give neck/pelvis;
> (5) no voice/timeline change; re-run make_font.py only if text changed; keyframes 59.2,61.6,64.0,65.2,66.4 → sheet.py, then the full render (≤300 frames per heavy run).

结果（README v1 段）：「wrong/right = hark-sk r4 … frame-driven via leanF (upright 6 -> hold 30), **WL/WR s 560 y 975**, WPL/WPR points」→ 新 side 素材外框比 3/4 占位小，缩放 480 → 560 重调。

## EP.02 v3（2026-12-01，占位 5D → 到货 5E）
停在出片前时写的五步（摘）：
> (1) drop media/ep02-new/5E.mp4; (2) prep_assets.py: add '5E' to CLIPS and NEW, run it via heavy (prints the 5E box);
> (3) episode.json clips.passive = "5E"; (4) index.html, re-frame the passive clip at these spots (5D values now → **v2 5A values are the likely start, since 5E is wide like 5A**) …; (5) No voice/timeline/font/audio re-run needed.

到货结果：5E box `[0.0672, 0.2531, 0.9297, 0.7422]` 与 5A `[0.0688, 0.2594, 0.9312, 0.7375]` 每个分量差 ≤ 0.007 → **直接复用 v2 的 5A 坐标**（sceneBridge drawImg(540, 960, 860)；sceneMyth 540/930/900；split MLY/MLS 960/480）。5D box `[0.1938, 0.0672, 0.8047, 0.9297]`（窄高）当时用的是另一套坐标（600 / 540 / 460），差 0.13–0.19 → 必须重调。

## EP.05 v2（2026-12-06，17 个槽位，「到货换素材 6 步」）
占位方式：缺文件 → 深色底 + 小字「待渲染：<文件名>」（不画任何示意图）。prep_assets.py 按文件名自动发现 `<id>.rgb-alpha.mp4`。
> 1 取货（只读）… 放进 `../../media/ep05-wrist/`；2 抽查：sha256 对 index.json、720×1440、30 fps；动作片约 165 帧 …，抽 0/75/150 帧拼图看 B 视角方向；
> 3 prep（每 2 帧取 1）；4 叠加点（有 keypoints 时自动用 rightWrist / dumbbellHeadCenter）；5 复位：按 box 调 exPlace.A（540, 930, 760）/ exPlace.B（540, 900, 780），让人/手在 y≈600–1270；6 自查 → 整片。

到货结果（README v2.1 段）：「exPlace.B y 900 → 940；broom A y +45；setup『只动手腕』章移到 (820, 470) 不压头」；B 近景、setup 推镜末段、broom-B 底边被画框截断 → 加 `edgeFaded()` 20 % 渐隐（本目录 `ep05-edgeFaded.js`）。
