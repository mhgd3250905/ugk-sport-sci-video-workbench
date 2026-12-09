# EP.03 坐姿四字 错/对一对：一次写死规格 → 一轮交付（2026-12-01）

来源：Hark 日志 daily/2026-12-01 14:03–16:57；交付配方头注释（本目录 `ep03-fig4-pair-spec.js.txt`，3D-Pose-Hub drill-anim/specs/vid-b-sit-fig4-{right,wrong}.js，r4 @afa1ac9）；`ep03-sit-fig4/src/prep_assets.py`、`src/README.md`、`index.html`。

口播（wrong 段，58.9–67.0 s）：讲「弓背低头趴下去不算，要挺着背从髋往前倾」。分镜：左右分屏，左「不算」红章 / 右「正品」绿章。

## 派单里写死的东西（hark-sk 照做，一轮过）
- **同椅、同机位、同取景、逐帧对齐**：两半出自同一个函数 `fig4(mode)`；椅子、坐在座位上的骨盆、两腿、搭起的脚、双手、时间轴、相机完全一样。
- **只差一个部位**：只有脊柱（髋折叠/腰弯/肩）和头不同。
- **数字**：对 = 从髋前倾 hips 34°、腰 −3°、头 0°；错 = hips 只 5°、腰屈 46°、肩前下压、下巴往膝盖 45°。**错误要夸张**（46° 弓背在手机上一眼看出）。
- **节奏（5 s 循环 150 帧）**：0–0.5 坐直 | 0.5–1.5 前倾 | 1.5–3.5 定格 2 s | 3.5–4.4 回正 | 4.4–5 坐直；第 150 帧 = 第 0 帧。
- **机位**：side（正侧面），这样脊柱弧线最清楚。
- **keypoints**：髋/膝/踝/肩/腕左右逐帧，px（720 RGB 半幅）。
- 交付：deliver/r4/clips + index.json + keypoints，sha256 与本地一致（prep_assets.py `SHA` 表：wrong `8aa52350…`、right `c785a7e7…`）。

## 等货期间
- 14:30 用 o-seated-fig4 ×2 当占位接好全片（左去色 + 红色弯脊柱线 + 「不算」，右 + 绿色直线 + 「正品」），屏幕底部黄字「占位素材 · 待换 坐姿四字 弓背/挺背」，`episode.json clips.wrongPlaceholder=true` 控制。
- README 顶部写好换素材五步（见 S05 examples）。没有跑整片。

## 到货后（16:40 到，16:57 出成片）
- sha 对上 → prep → `clips.wrong/right` 指向新 id、`wrongPlaceholder=false`。
- 新外框比占位小：分屏缩放 `WL/WR.s` **480 → 560**，y 985 → 975；叠加点 `WPL/WPR` 从定格帧 keypoints 重读（错、对各一套）。
- 讲解不让 5 s 循环自己播：`leanF(t,t0)` 让「口播说到这句才前倾，然后停在定格」，prep 帧 6（=源帧 18，坐直末）→ 30（=源帧 90，定格中）。
- 开哥 17:11「挺好的」。
