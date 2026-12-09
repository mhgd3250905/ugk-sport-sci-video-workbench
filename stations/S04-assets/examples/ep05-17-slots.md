# EP.05 手腕：17 个新做槽位的真实需求单与到货结果（2026-12-06）

来源：`ep05-wrist/src/storyboard.md`（v2.1）、`ep05-wrist/src/README.md`（v2/v2.1/v2.2 段）、交付 `index.json`（本目录 `ep05-wrist-index.json`，3D-Pose-Hub `codex/vid-ep05-wrist` @fd841453 `deliver/ep05-wrist/`）、Hark 日志 daily/2026-12-06 20:45–22:40。

## 两次派单
1. **20:45 第一单**（口播 v10 定稿后立刻派，渲染 1 号）：三个动作 × A 全身 / B 近景 = 6 段，先样帧。B 机位**更正为「右肩后上方」**（原写法会镜像，左右方向和口播「往左/往右」对不上）。
2. **21:12 追加单**（开哥 21:10 否掉手绘示意和静图切换后）：道具转台 4 段、setup 推镜 1 段、扫帚版 3 段、片头三招 3 段（可选）= 11 段。
3. 样帧：20:58 B 机位内旋/外旋过；前压 B 改「右侧正侧面」重发样帧（开哥 21:14：右侧水平正侧面、**不翻转**、前臂朝画面右、铃头往画面**右下**压）。21:37 追加 6 项样帧全过；扫帚版动作与已过的内旋相同，免样帧。
4. 21:5x 17 段 + keypoints 一次交齐，sha256 全对。

## 17 槽位表（id = 文件名去掉 `.rgb-alpha.mp4`）

| # | id | 机位 | 帧数 / 秒 | sections（源帧，含端点） | keypoints | 用在 |
|---|---|---|---|---|---|---|
| 1–2 | t-supported-db-pronation-A / -B | A 斜前全身 / B 右肩后上方 | 165 / 5.5 | 首静 0–14 · 下 15–74 · 停 75–89 · 回 90–149 · 尾静 150–164 | rightWrist, dumbbellHeadCenter, dumbbellGrip | gap、kit 小窗、ex1、dose |
| 3–4 | t-supported-db-supination-A / -B | 同上 | 165 / 5.5 | 同上 | 同上 | kit、ex2 |
| 5–6 | t-supported-db-wrist-lever-A / -B | A 斜前 / B **右侧水平正侧面不翻转** | 165 / 5.5 | 同上 | 同上 | kit、ex3 |
| 7–10 | props-stool / props-table / props-dumbbell / props-broom | turntable 转台 | 90 / 3.0，不循环 | 转台 0–89 | supportTopCenter 等 | kit「凳子、桌子、哑铃、扫帚」逐个出现 |
| 11 | setup-A | A 推镜（全身 → 前臂/手/哑铃特写） | 120 / 4.0，不循环 | 推镜 0–119 | rightWrist, dumbbellHeadCenter | setup |
| 12–13 | broom-pronation-A / -B | A / B | 165 / 5.5 | 同 1–2 | rightWrist, broomHeadCenter, broomGrip | broom |
| 14 | broom-slide-A | A | 90 / 3.0，不循环 | 静止 0–14 · 滑手 15–59 · 停 60–89 | rightWrist, broomHeadCenter, broomGrip | broom「手往扫帚头那边挪」 |
| 15–17 | hook-handstand / hook-freeze / hook-flare（可选） | A | 90 / 3.0 循环 | 定格 / 循环 0–89 | rightWrist | hook（交付名 intro-handstand-A / intro-sanjiaocheng-A / intro-thomas-A，到货后改名） |

动作段统一节奏：**首静 0.5 / 下 2 / 停 0.5 / 回 2 / 尾静 0.5 = 165 帧**。这正好对应口播「慢下两秒，停半秒，慢回两秒」，dose 段可以直接按真实速度播一轮。

## 到货抽查（照做的原样记录）
- sha256：17/17 与 index.json 一致；尺寸 720×1440、30 fps、帧数与 index.json 一致。
- 抽 0 / 75 / 150 帧拼图看方向：pronation-B 铃头画面**左**倒、supination-B 画面**右**倒、wrist-lever-B 前臂朝右、铃头往画面**右下**。
- 改名：`*.kp.json` → `*.keypoints.json`（prep_assets 只认这个名字）；`intro-*` → `hook-*`，`index.json` 的 `file` 改新名、原名写进 `deliveredFile`，未改的原件另存 `index-delivered.json`。
- 注意：交付的 index.json 里 A、B 两条的 `id` 相同（都是 `t-supported-db-pronation`，靠 `camera` 区分）→ 本地一律按 **file** 去重和对账，不按 id。

## 从这一期学到的
- 派单前先把**全部**需要的画面列全（含道具、推镜、片头）。EP.05 第一单只列了 6 段动作，开哥否掉手绘后又追加 11 段，多花了约 1 小时。
- 方向词（往左/往右/往前）一定要写成「画面上往哪」，并给机位（B 右肩后上方）。
- 要求随素材附 keypoints（手腕、道具头），叠加点和方向箭头从 keypoints 读，不手量。
