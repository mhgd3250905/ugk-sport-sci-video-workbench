# W8 PoseHub 动作库浏览 UI（素材页）

> 交付：素材页「从渲染机导入素材」卡片下方新增「PoseHub 动作库」卡片。
> host 接口：`GET /projects/<slug>/posehub?search=&pack=&channel=`、`POST /projects/<slug>/posehub-import`。
> 验证方式：`dev/preview.html`（mock）+ 13 项交互自测；build exit 0。

## 界面

- 标题「PoseHub 动作库 · 只读 · 以后每集选动作的主入口」
- 工具栏：搜索框（id / 中文名 / 肌群 / 器械）＋ pack（placeholder `stable`，可填历史 pack 如 `r2-v39`）＋「搜索」「刷新动作库」
- meta 行：`pack r2-v44 · catalog aebb8ff6… · 340 个动作 · 已 pin`；历史 pack 时黄字「历史 pack，catalog sha 本地自算」
- 表格（最多 60 条、滚动、粘表头）：id / 中文名 / 肌群 / 器械 / frames·fps / 现版本 revision / 「导入」
- 行内展开：start / count / step（默认 0/30/2）＋ ref（自动填 `id@mediaRevision`，可改）＋「确认导入」
- 导入中全禁用防连点；成功 toast + 绿色结果块（frames / fps / step / box / hands 帧数 / 目标目录）；失败显示 error 文本

## 截图

- `docs/screenshots/w8-posehub/01-01-posehub-list.png`：动作库列表 + meta（已 pin）
- `docs/screenshots/w8-posehub/02-02-posehub-params.png`：导入参数展开
- `docs/screenshots/w8-posehub/03-03-posehub-imported.png`：导入成功结果块

## 自测（preview/mock）

- 13 项交互断言全 PASS：自动加载 / 搜索回车 / 清空搜索 / 换 pack / 刷新 / 展开参数 / 确认导入 / toast / 空 ref 报错 / 收起
- 控制台 0 error

## 未覆盖

- 只验证了 mock（3 个动作）；未连真实 host 跑一次真导入（等真机联调补）
- 60 条滚动上限未用大数据验证
- 「未 pin」黄标只在导入结果块里验证过（mock 列表恒 pinned）