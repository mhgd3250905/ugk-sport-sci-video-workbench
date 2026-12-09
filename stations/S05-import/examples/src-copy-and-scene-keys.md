# 建工程：复制上期 src + 清上期场景键（真实记录）

## 每期从哪复制（上一期文件一律不改）
| 期 | 复制自 | 记录 |
|---|---|---|
| EP.02 active-hip | `../../flare-hip/src`（EP.01） | README：「copied from ../../flare-hip/src (EP.01 untouched)」 |
| EP.03 sit-fig4 | `../../ep02-active-hip/src` | README：「copied from ../../ep02-active-hip/src」；index.html/episode.json 先还是 EP.02 内容，EPISODE 段重写 |
| EP.05 wrist | `../../ep04-wgs/src`，v2 再把 index.html 模板段整段换成 `../../ep03-sit-fig4/src/index.html`（深色） | 开哥 21:10：不用 EP.04 的米色 |
| 工作台 TEMPLATE | EP.05 v2.2 src，去掉 voice/、assets 媒体、brand 图片、`*-v1ph / *-v2pre* / *-v2.1pre` 留档、`__pycache__` | TEMPLATE/README.md |

复制命令（按 EP.05 英文版的复制规则「tar，排除 voice/、*-v1ph / *-v2pre* 等留档、__pycache__」写成；中文新一期同理，另排除 assets/pose 与 assets/tl-*）：
```
tar -C <上期>/src --exclude='voice' --exclude='assets/pose' --exclude='*-v1ph*' --exclude='*-v2pre*' --exclude='*-v[0-9]*.*' --exclude='__pycache__' --exclude='assets/tl-*' -cf - . | tar -C <本期>/src -xf -
```

## 上期场景键残留 → 本期 KeyError / 静默降级

### EP.03：music.py 写死了 EP.02 的 `ex1`（本目录 `ep03-music-key-diff.txt`）
```
121c121
<     sparse = S['ex1'][0] - .5 < t < S['ex1'][0] + .4
>     sparse = S['demo'][0] - .5 < t < S['demo'][0] + .4
146c146
< add(riser(1.6), S['ex1'][0] - 1.6, 0, .25)
> add(riser(1.6), S['demo'][0] - 1.6, 0, .25)
```
EP.03 没有 `ex1` 这个 key → audio 步骤 `KeyError: 'ex1'`。改成本期的 `demo`，旧文件留档 `music-v1ex1.py`。
教训：**复制后先跑一次 配音 → 时间线 → audio**，最早暴露残留键。

### TEMPLATE 里写死场景键的位置（EP.05 内容，每期都要换）
- `music.py`：`B['hook'][0]`（第 111 行）、`S['ex1']`（第 121、146 行）、`key == 'hook'`（第 139 行）。
- `timeline.py`：`LEAD/TAIL/MINAFTER` 的键（hook ex1 ex2 ex3 load setup outro dose）。
- `episode.json`：`clips.ex1/ex2/ex3/setup/dose/broom…`。
- `index.html` EPISODE 段：`sceneEx(t,'ex1')` 等。

### 工作台 2026-12-08 第二轮验收（EP.109）：同一类问题，更隐蔽
新项目段落键是 `L1/L2/L3`，模板里写死 `hook/load/ex1` → 渲染时找不到场景，**静默降级成只有字幕、没有 3D 人物**的成片，QC 还误判通过。Hark 定：模板声明 requiredScenes，渲染前强校验报错。
→ 本站规则：本期 key 集合 = S02 script.json 的 key；工程里出现的任何其他场景键都算残留，**报错停下**，不许跳过。
