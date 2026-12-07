# workbench/ — 短视频制作工作台（DeepSeek Harness 插件）资料

| 文件 | 用途 |
|---|---|
| `HANDBOOK.md` | 全链路分阶段 SOP（选题 → 文案 → 分镜 → 素材单 → 配音 → 时间线 → 合成 → 自查 → 渲染 → 质检 → 英文版 → 归档），每阶段输入/输出/命令/验收/坑/🛑 |
| `PROMPTS.md` | 给 DeepSeek 的提示词模板（写口播、自检、写素材单、写分镜、审样帧、英文翻译）+ 开哥风格块 + 正例/反例 |
| `UI-SPEC.md` | 插件界面与可用性需求：信息架构、页面线框、交互、空状态与出错提示 |
| `TEMPLATE/` | 一期工程骨架（抽自 EP.05）+ 跨平台工具 `tools/`（check_copy / render_full / qc）+ 英文工具 `tools-en/`；见 `TEMPLATE/README.md` |

Hark 2026-12-08 编写。只在此分支 `workbench/handbook` 维护，不合 main。tools/ 下三个新脚本只做过语法与文本检查（check_copy 用 EP.05/EP.06 稿实跑过），render_full.py / qc.py 未实跑渲染，首次使用请先用短片段试。
