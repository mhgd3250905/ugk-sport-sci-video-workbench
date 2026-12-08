# thomas 渲染配方（临时手工步骤，待做成正式阶段）

来源：ugk-wrist `a89c601` 的 `promo/2026-11-30-shorts/bboy/prep_thomas.mjs` + `prep_assets.py --thomas`。
PoseHub 库里没有「托马斯全旋」这段，只能渲染。

## 用法（本机 Windows）

1. 导出 3D-Pose-Hub 运行时（只读，不改仓库）：
   ```powershell
   git -C E:\AII-3D\3D-Pose-Hub archive origin/main tools/v5/runtime -o runtime.tar
   tar -xf runtime.tar -C <stage>
   # three.js 用 junction：<stage>/root/node_modules/three -> E:\AII-3D\3D-Pose-Hub\node_modules\three
   ```
2. 渲染 81 帧 × 2 遍（bodyL/bodyD）：
   `python render_thomas.py`（内部起 http.server + Playwright chromium；参数照 prep_thomas.mjs：
   hair=spiky、size=640、window 24/60/1160@1080 换算、bgL=#f3f2ef、bgD=#101013、N=81、STEP=2）
3. 合成直通 alpha + hands + box：
   `python merge_thomas.py` → 写 `TEMPLATE/src/assets/pose/thomas-flare-arm8legs/`

## 验收对比（2026-12-08）

- Hark 给的对照：81 帧 / 30fps / step 1 / box 0.036, 0.147, 0.875, 0.817 / 81 帧都有 hands
- 本次结果：81 帧 ✓、box `0.0359, 0.1469, 0.8750, 0.8172` ✓（差 ≤0.0004）、hands **78/81**（54/55/57 帧没检出）
- 待确认：那 3 帧手在旋转中被身体挡住，是否需要放宽「支撑手」定义（未擅自改阈值）
