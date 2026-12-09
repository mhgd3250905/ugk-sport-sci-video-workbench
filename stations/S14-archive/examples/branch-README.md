# Breaking 科普视频工程（交接分支 video/breaking-sci）

固定分支：Hark 推工程，本机渲染机拉取出片。不合 main，只追加提交。

## 目录
每期 `epNN-<slug>/`：`src/`（中文）、`src-en/`（英文）、`media/`（素材）、`audio/zh.m4a`、`audio/en.m4a`（定稿混音，直接用，不重做音频）。EP.05 中英都有（en 2026-12-06 加入）。

## 本轮任务（2026-12-03）：取景框四角居中重渲 8 条
改动只有 `index.html` header() 取景框：x0 70→115、x1 920→965（左右各留 115px）。

| 期 | 语言 | 工程 | 帧数 | 输出文件名 |
|---|---|---|---|---|
| EP.01 | zh | ep01-flare-hip/src | 2381 | breaking-sci-ep01-flare-hip-zh-1080x1920-v3.2.mp4 |
| EP.01 | en | ep01-flare-hip/src-en | 2129 | breaking-sci-ep01-flare-hip-en-1080x1920-v1.1.mp4 |
| EP.02 | zh | ep02-active-hip/src | 2608 | breaking-sci-ep02-active-hip-zh-1080x1920-v3.1.mp4 |
| EP.02 | en | ep02-active-hip/src-en | 2288 | breaking-sci-ep02-active-hip-en-1080x1920-v1.1.mp4 |
| EP.03 | zh | ep03-sit-fig4/src | 2540 | breaking-sci-ep03-sit-fig4-zh-1080x1920-v1.1.mp4 |
| EP.03 | en | ep03-sit-fig4/src-en | 2269 | breaking-sci-ep03-sit-fig4-en-1080x1920-v1.1.mp4 |
| EP.04 | zh | ep04-wgs/src | 2114 | breaking-sci-ep04-wgs-zh-1080x1920-v1.1.mp4 |
| EP.04 | en | ep04-wgs/src-en | 1999 | breaking-sci-ep04-wgs-en-1080x1920-v1.1.mp4 |

## 本轮任务（2026-12-06）：EP.05 zh v2.1 首次出片
工程 `ep05-wrist/src`（中文）；音频 `ep05-wrist/audio/zh.m4a`（定稿混音 −14.3 LUFS，79.700 s，直接用）。素材说明见 `ep05-wrist/media/README.md`（mp4 不在本分支，渲染不需要）。

| 期 | 语言 | 工程 | 帧数 | 输出文件名 |
|---|---|---|---|---|
| EP.05 | zh | ep05-wrist/src | 2391 | breaking-sci-ep05-wrist-zh-1080x1920-v2.1.mp4 |

命令（在 ep05-wrist/src 运行，方法同下方「渲染方法」）：
1. `node render.mjs zh <帧目录> range:0:2391` → f0000.jpg … f2390.jpg。控制台 5 条 404（promo 帧没有 kp-*.json、没有 slots.json）是正常的。
2. 编码同 make.sh video 步骤（1080×1920 30 fps libx264 medium crf 18 yuv420p bt709 tv high 4.1 bf 0）。
3. 封装：视频 copy + `../audio/zh.m4a` copy，`-movflags +faststart`，title「BREAKING 科普 EP.05 · 三个手腕训练动作」。
4. 自检：2391 帧、79.70 s、音频等长；抽 40.9 s（内旋箭头向左）、47.2 s（外旋向右）、55.5 s（前压右下）、79.0 s（片尾 tag）看一眼。

## 本轮任务（2026-12-06）：EP.05 en v1 首次出片
工程 `ep05-wrist/src-en`（中文 src 未动）；音频 `ep05-wrist/audio/en.m4a`（定稿混音 −14.0 LUFS，74.533 s，直接用）。素材同中文（已抽帧在 assets/pose，mp4 不在本分支）。

| 期 | 语言 | 工程 | 帧数 | 输出文件名 |
|---|---|---|---|---|
| EP.05 | en v1 | ep05-wrist/src-en | 2236 | breaking-sci-ep05-wrist-en-1080x1920-v1.mp4 |

命令（在 ep05-wrist/src-en 运行，方法同下方「渲染方法」）：
1. `node render.mjs en <帧目录> range:0:2236` → f0000.jpg … f2235.jpg。控制台 5 条 404（kp-frog/handstand/sidehold/thomas.json、slots.json）是正常的。
2. 编码同 make.sh video 步骤：1080×1920 30 fps libx264 preset medium crf 18 bf 0 yuv420p bt709 tv high 4.1（例：`ffmpeg -framerate 30 -i <帧目录>/f%04d.jpg -vf "scale=in_range=pc:out_range=tv,format=yuv420p" -color_range tv -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:v libx264 -preset medium -crf 18 -bf 0 -pix_fmt yuv420p -profile:v high -level 4.1 v.h264`）。
3. 封装：视频 copy + `../audio/en.m4a` copy，`-movflags +faststart`，title「BREAKING SCIENCE EP.05 · 3 Wrist Exercises」（例：`ffmpeg -framerate 30 -i v.h264 -i ../audio/en.m4a -map 0:v -map 1:a -c copy -movflags +faststart -metadata title="..." breaking-sci-ep05-wrist-en-1080x1920-v1.mp4`）。
4. 自检：2236 帧、74.53 s、音频等长；抽 37.5 s（内旋 ← Tip left 箭头向左）、43.4 s（外旋 Tip right → 向右）、51.3 s（前压 Press ↘ 右下）、73.0 s（片尾 Wrist Trainer tag）看一眼。

## 本轮任务（2026-12-07）：EP.05 zh v2.2 + en v1.1 重渲（取代 zh v2.1 / en v1，旧两条不用再出）
改动：ex3 口播删「重的一头朝前 / Heavy end pointing forward」（与起始姿势矛盾），改为「手腕慢慢往前压下去 / Slowly press your wrist forward and down」，只重配这一句；A 段同名 chip 删除，方向提示保留「往前压 ↘ / Press ↘」；三个动作 A 全景静止段缩到约 1.7–2.0 s，B 近景从同一静止帧切入后立刻开始动作。音频 `audio/zh.m4a`、`audio/en.m4a` 已更新（直接用）。

| 期 | 语言 | 工程 | 帧数 | 时长 | 音频 | 输出文件名 |
|---|---|---|---|---|---|---|
| EP.05 | zh v2.2 | ep05-wrist/src | 2358 | 78.60 s | audio/zh.m4a（−14.4 LUFS） | breaking-sci-ep05-wrist-zh-1080x1920-v2.2.mp4 |
| EP.05 | en v1.1 | ep05-wrist/src-en | 2207 | 73.57 s | audio/en.m4a（−14.0 LUFS） | breaking-sci-ep05-wrist-en-1080x1920-v1.1.mp4 |

命令同上两节（`node render.mjs zh <帧目录> range:0:2358`、`node render.mjs en <帧目录> range:0:2207`；编码/封装参数不变，title 不变）。
自检抽帧：
- zh：41.4 s（内旋「往左倒 ←」弧箭头向左）、51.9 s（ex3 A→B 切点：近景同一静止姿势，名字大字淡出中）、54.5 s（前压「往前压 ↘」弧箭头右下）、78.0 s（片尾 tag）。
- en：37.8 s（"← Tip left" 向左）、48.1 s（ex3 A→B 切点）、50.3 s（"Press ↘" 右下）、72.8 s（Wrist Trainer tag）。

## 渲染方法
1. 逐帧：`node render.mjs <zh|en> <帧目录> range:0:<帧数>`（在对应 src 或 src-en 目录运行）。render.mjs 顶部写死了沙盒路径（createRequire('/workspace/work/pw148/')、chromium executablePath、--disable-gpu），本机改成你自己的 Playwright/Chromium 即可，可开 GPU、可多进程分段并行。帧为 f%04d.jpg（0 起）。时间轴 assets/tl-<lang>.json 已生成，不要重跑 timeline/voice/audio。
2. 编码：1080×1920、30fps、libx264 preset medium、crf 18、yuv420p、bt709、tv range、profile high level 4.1、bf 0（参考 make.sh 的 video 步骤）。也可整段一次编码。
3. 封装：视频流 copy + `audio/<lang>.m4a` copy，`-movflags +faststart`。
4. 自检：帧数等于上表、时长 = 帧数/30、音频长度一致、抽首/中/尾帧看四角左右对称（左右各 115px）。

## 交付
成片放本机，回报每条的本机绝对路径、帧数、时长、文件大小、SHA-256，并附 1 张 4 帧 contact sheet。不上传、不合并、不发布。
