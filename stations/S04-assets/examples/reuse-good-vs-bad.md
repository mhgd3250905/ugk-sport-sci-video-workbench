# 复用库素材：对 vs 错（真实记录）

## 对：EP.02 v1 直接用库里带版本的动作（本目录 `ep02-reuse-list.txt`）
每条都写 `id` + **固定版本**（r2-v27 / r2-v40 / r2-v24 …），文件路径带版本目录，sha256 对过：
```
t-standing-straddle-hands-floor media/t-standing-straddle-hands-floor/r2-v27/…
n-half-split                    media/n-half-split/r2-v40/…
t-supine-straddle-open-close    media/t-supine-straddle-open-close/r2-v24/…
```
工作台对应写法：`posehub:t-supine-straddle-open-close@r2-v24`。不写版本 = 下次导入可能拿到别的版本，画面就变了。

## 错：复用了动作对、但「看起来」对不上口播的素材
- EP.02 v1 用 `n-straddle-fold r2-v40` 配「主动」前屈：**它手搭瑜伽砖，看不出主动发力**（Hark 01:14 自己记下的问题）→ v2 新做 5B「双手悬空分腿主动前屈」。
- EP.02 v2 用 5A 配「被动」：手撑地、腿自己张开，开哥：「更像主动张腿发力」→ 重做（见 `ep02-passive-4rounds.md`）。
- 判断规则：复用前把口播这一句的**主动/被动、方向、接触点（撑地/悬空/搭砖）、状态（已压开/卡住）**逐项对素材 note 和 3 帧拼图；任一项不一致 → 不复用，写新做单。

## 对：一期里能复用的就复用（EP.05）
- hook/load 用库里现成的 handstand r2-v20、sidehold r2-v18、frog r2-v24、Air Flare `vid-d-airflare-loop-q34`（qa/vid-library-r1 6f55b985），没有新做。
- dose 段直接复用 ex1 的 `t-supported-db-pronation-B`（165 帧节奏正好是「慢下两秒，停半秒，慢回两秒」），不另做。
- `gapB` 复用 `t-supported-db-pronation-A`。
