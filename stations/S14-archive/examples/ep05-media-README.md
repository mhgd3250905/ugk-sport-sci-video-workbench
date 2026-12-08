# EP.05 素材（三个手腕训练动作）

17 段渲染机素材：3D-Pose-Hub 分支 `codex/vid-ep05-wrist` @ `fd841453a6aea0ed7729f7e138859bcfe9a195fe` 的 `deliver/ep05-wrist/`（720×1440 30 fps，上 RGB 下 alpha）。
mp4 本身不放在本分支（照 EP.04 做法）：出片只需要 `../src/assets/pose/<id>/NNN.webp`（prep_assets.py 已从 mp4 抽好，每 2 帧取 1）和 `../src/assets/kp-<id>.json`，不必重跑 prep。
要重新 prep 时：`git archive origin/codex/vid-ep05-wrist deliver/ep05-wrist` 取出 mp4 放进 `<MEDIA>/ep05-wrist/`，按下表改名，`MEDIA=<目录> python prep_assets.py`（会校验 sha256）。

| 交付文件 | 工程里的 id |
|---|---|
| intro-handstand-A.* | hook-handstand |
| intro-sanjiaocheng-A.* | hook-freeze |
| intro-thomas-A.* | hook-flare（托马斯全旋循环，画面字「Flare」） |
| 其余 14 段 | 同名（去掉 .rgb-alpha.mp4） |
| `<id>.kp.json` | `<id>.keypoints.json` |

- `index.json`：交付 index，file 字段已按上表改名（原名在 deliveredFile）；`index-delivered.json` 是原件。
- `clips-overview.jpg`：素材原帧 + keypoints 点（红 = rightWrist，蓝 = 铃头/握点）。
- `contact-sheet-v2.2.jpg`：接入后 22 张关键帧自查（时间见 ../src/README.md 顶部）。
- Air Flare loop（af-q34）与 bboy 帧（handstand / sidehold / frog / thomas）沿用前几期，已在 assets/pose。
