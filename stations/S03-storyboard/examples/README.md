# S03 例子

| 文件 | 是什么 | 看点 |
|---|---|---|
| `ep05-storyboard-v2.1.md` | EP.05 定稿分镜（13 行表） | 最完整的写法：每行写「在哪个字开始动」、素材 id、A 全景 → B 近景、方向提示只当叠加；「静帧排查」一节 |
| `ep05-storyboard-v1ph.REJECTED.md` | EP.05 第一版分镜（被开哥否） | 差例：kit 用「手绘图标」、setup 用「手绘侧面示意」、gap 用清单卡和柱状表、hook 定帧。开哥 21:10：不要手绘、不要静图切换、全部渲染动画 |
| `ep03-storyboard.md` | EP.03 分镜（甩卖腔） | wrong 段：错/对新做一对 side（弓背 vs 挺背），同椅同机位只差脊柱和头，一轮通过。注意：joke 段「鲤鱼打挺/后空翻 = 文字卡」是规则出来前的做法，**现在不允许**，要用库里动作或标需新做 |
| `ep04-storyboard.md` | EP.04 分镜 | 一个 12 s 素材按 keypoints 分阶段帧驱动（P1–P5 帧号写在表头）；wrong 段错/对：胸廓相对骨盆 6.8° vs 71.5°。注意：EP.04 是米色主题，**现在不用**；「¥999 价签」「贴纸」是 Canvas 叠加，不是素材 |
| `ep02-passive-5A-to-5E.md` | EP.02 被动开胯画面四轮 | 新素材描述要写状态 + 正侧面几何 + 主动/被动 |
| `ep05-asset-index.json` | EP.05 到货素材 index.json | 素材自带 `sections`（首静/下/停/回/尾静 的帧号）和 `camera`：分镜写节拍事件时，「开始下压」对的就是 sections.下.startFrame |
| `ep05-episode-clips.json` | EP.05 episode.json 的 clips | 分镜里定的素材 id 最后落到这里（ex1.A / ex1.B / name / dir） |
| `ep05-tl-beats.json` | EP.05 时间线 beats | 每个 key 的 b0、b1… 实际秒数；S03 的 `beat` 编号就是这个数组的下标 |
