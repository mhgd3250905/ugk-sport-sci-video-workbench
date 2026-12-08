# 生成 14 张工位卡（STATION.md + station.json + output.example.json）。改卡请改本文件后重跑：python stations/_gen.py
import json, os
D = os.path.dirname(os.path.abspath(__file__))

ST = []
def st(**k): ST.append(k)

st(id="S01-brief", name="选题三件套", kind="model", confirm=True, deps=[],
 purpose="把开哥给的一句话题目，写成受众、论点、钩子都具体的选题单，开哥认可后才开始写稿。",
 inputs=[("开哥的题目", "项目创建时填的 `topic`（一句话），以及他附带的结构或要求（可空）")],
 outputs=[("brief.json", "见 output.example.json")],
 how="""1. 受众写到「处在哪个阶段」：例「练托马斯总找不到腰、塌腰的初学者」，不要写「breaking 爱好者」。
2. 核心论点一句话，≤30 字，能被一个动作或一个画面证明。
3. 钩子 = 开头 3 秒说的话，≤15 字，要么是一个具体动作名，要么是一个反常识问题。
4. 开哥给了结构就原样照抄进 `structure`，不改顺序；没给就用：钩子 → 是什么/怎么做 → 为什么（专业概念 + 大白话）→ 用在哪些 breaking 动作 → 练法要点 → 收尾。
5. 片尾 App 从 {Flare, 手腕训练助手, HipLab, 无} 里选一个，并写 App 里**真有**的相关功能。拿不准写进 questions。
6. 每条事实/数字都要有出处（作者 年份 期刊 或 官方页面）；没有出处的不写。
7. 不主动列选题池，不改开哥的题目。""",
 checks=[("必填字段齐", "audience/claim/hook/structure/app/facts 都在且非空"),
         ("钩子长度", "hook ≤ 15 字"),
         ("论点长度", "claim ≤ 30 字"),
         ("出处", "facts 每条都有 source"),
         ("禁词", "全文无禁词（PROMPTS 风格块）"),
         ("🛑 开哥确认", "界面点「通过」才算")],
 reject=["受众写成泛人群", "事实无出处", "改了开哥给的结构"],
 handoff="写一句话说明你对受众的判断依据；questions 最多 3 条。",
 example={"topic":"俯卧撑+","audience":"练了 1–2 年、开始练 powermove 但撑地发虚的 bboy","claim":"俯卧撑顶端再推一下，练到前锯肌，撑地更稳","hook":"兄弟们，俯卧撑稍微改一下","structure":["钩子","怎么做","为什么：前锯肌 + 大白话","用在哪些 breaking 动作","练法要点","收尾"],"app":{"name":"Flare","feature":"动作库里有俯卧撑+ 跟练"},"facts":[{"text":"俯卧撑+ 前锯肌激活在常见练法里最高","source":"Ludewig 2004 AJSM"}],"questions":[]})

st(id="S02-script", name="口播稿", kind="model", confirm=True, deps=["S01-brief"],
 purpose="写出能直接配音的口播稿，分好段（key）、打好节拍，开哥定稿后全程不再改字。",
 inputs=[("brief.json", "S01 已通过的版本"), ("上一版 script.json + 开哥意见", "改稿时才有")],
 outputs=[("script.json", "lines[]：每段一个 key、一段口播；见示例")],
 how="""1. 先按 brief.structure 定段落，每段一个 key：英文小写短横线、表意（hook / how / why-serratus / moves / tips / outro）。**key 在这里定死，后面所有工位都用它。** 最后一段固定 `{"key":"tag","text":"","silent":2.6}`。
2. 每段 1–3 句。一句只说一件事，≤45 字。
3. 节拍标记：`|` = 字幕切点（也是画面节拍），`^` = 只是画面节拍。凡是画面要在某个字上变化（动作开始、箭头出现、切镜头），就在那个字前打一个。一段至少 1 个 `|`。
4. 字数预算：约 5 字/秒，全稿 ≤ 410 字；每个要演示的动作额外算 2.5 s；总估算 ≤ 90 s。
5. 风格与禁词照风格块（PROMPTS.md §0）。专业词后面紧跟一句大白话。动作用标准名。
6. 写完按 PROMPTS 模板 B 自审一遍，把自审发现的问题改掉再交。""",
 checks=[("key 格式", "全部匹配 ^[a-z][a-z0-9-]{1,23}$，不重复，最后是 tag"),
         ("check_copy", "TEMPLATE/tools/check_copy.py PASS（字数、禁词、单句长度）"),
         ("节拍", "每段（除 tag）至少 1 个 |"),
         ("估算时长", "≤ 90 s（含演示动作加时与 tag）"),
         ("与 brief 一致", "brief.hook 出现在 hook 段；structure 每项都有对应段"),
         ("🛑 开哥定稿", "开哥点「定稿」才算；定稿后本站锁定，改字要开哥退回")],
 reject=["key 用 L1/L2 这种无意义名", "没打节拍", "超字数靠「语速快一点」解释"],
 handoff="附字数、估算时长；改稿时逐条写改了哪句、为什么。",
 example={"version":"v1","lines":[{"key":"hook","text":"兄弟们，|俯卧撑稍微改一下，|就是 B-Boy 专用俯卧撑。"},{"key":"how","text":"撑到顶端，|手臂伸直以后，|^再把地往下推一点，|肩胛往前送。"},{"key":"tag","text":"","silent":2.6}],"chars":38,"estSec":14.5,"changes":[]})

st(id="S03-storyboard", name="分镜", kind="model", confirm=False, deps=["S02-script"],
 purpose="给每段口播定画面：用什么动作素材、在哪个节拍发生什么。只写意图和素材需求，不写坐标。",
 inputs=[("script.json", "S02 定稿版"), ("PoseHub 动作目录", "工作台提供的 catalog 摘要：id、名称、机位、帧数、sections、有无 keypoints"), ("brief.json", "")],
 outputs=[("storyboard.json", "每个 key：画面意图、用到的素材（现成 id 或「需新做」描述）、节拍事件")],
 how="""1. 每个 key 一条（tag 除外，固定片尾）。`picture` 一句话写画面，例「A 全景 → 近景按口播下压，到底时方向箭头」。
2. 素材**先查目录复用**：catalog 里名称/动作对得上的直接写 id。对不上的写 `{"new": true, "desc": "…"}`，desc 写清动作、机位（side / q34，全景 A / 近景 B）、要的状态（例「卡住压不下去」）。
3. 逐个节拍写 `events`：`{"beat":"b2","what":"开始下压"}`。节拍编号按 script 里 `|` `^` 顺序（句首 b0）。
4. 画面必须和口播字面一致：说「撑地」就撑地，说「往左」画面就往左。
5. 错对对比要写成同一机位的两个素材，并写清「只差哪一处」。
6. 不许出现：手绘示意、静图切换、文字卡顶替动作。""",
 checks=[("覆盖", "script 每个 key（除 tag）都有一条"),
         ("素材存在", "写了 id 的都在 catalog 里"),
         ("节拍越界", "events.beat 不超过该段节拍数"),
         ("禁用画法", "picture 里不含 示意图/手绘/静图/图标 字样"),
         ("新素材描述", "new 素材都有机位与状态")],
 reject=["素材 id 编造", "画面与口播方向矛盾"],
 handoff="列出需新做素材的数量；有错对对比的写明差异点。",
 example={"keys":[{"key":"how","picture":"q34 全景俯卧撑到顶 → 侧面近景，说到「再推」时肩胛前送，前锯肌高亮","assets":[{"role":"A","id":"pushup-plus-q34-A"},{"role":"B","new":True,"desc":"俯卧撑+ 侧面近景 B，顶端肩胛前伸 3 cm，首静0.5/推1/停0.5/回1/尾静0.5"}],"events":[{"beat":"b0","what":"全景到顶"},{"beat":"b2","what":"切近景开始前送"},{"beat":"b3","what":"前锯肌高亮"}]}]})

st(id="S04-assets", name="素材选取与新做单", kind="model", confirm="only-if-new", deps=["S03-storyboard"],
 purpose="把分镜里的素材需求落成确定的素材清单：现成的定版本，新做的写成派给 PoseHub 机器人的单子。",
 inputs=[("storyboard.json", ""), ("PoseHub catalog（带版本）", "工作台提供")],
 outputs=[("assets.json", "每个素材：id、来源（posehub@版本 / new）、用途 key、需要的 keypoints"), ("asset-spec.md", "仅有新做素材时：按 PROMPTS 模板 C 写全的派单原文")],
 how="""1. 现成素材写 `posehub:<动作id>@<catalog版本>`，并选裁切：start / count / step（照 catalog sections，取覆盖口播所需的那一段）。
2. 叠加层要用到的关节（ring、arc-arrow 用的手腕等）写进 `keypoints`，catalog 里没有 keypoints 的素材不能挂这些叠加。
3. 新做素材按 PROMPTS 模板 C 写 asset-spec.md：分支与交付位置、720×1440 rgb-alpha、机位、状态、几何、每段秒数、只动哪里、keypoints、先发样帧。字段一个都不能空。
4. 同一组错对对比：写「同机位同取景逐帧对齐」。""",
 checks=[("清单覆盖", "storyboard 所有素材都在 assets.json"),
         ("版本固定", "posehub 来源都带 @版本"),
         ("新做单字段全", "asset-spec.md 含模板 C 全部字段"),
         ("🛑 样帧", "只有新做素材时：PoseHub 机器人回样帧后开哥确认，才能进 S05")],
 reject=["来源不带版本", "新做单缺机位或秒数"],
 handoff="新做素材几条、预计谁做；现成素材几条。",
 example={"assets":[{"id":"pushup-plus-q34-A","source":"posehub:s-pushup-plus@r2-v44","crop":{"start":0,"count":120,"step":1},"keys":["how"],"keypoints":["rightShoulder","rightWrist"]},{"id":"pushup-plus-side-B","source":"new","keys":["how"],"spec":"asset-spec.md#1"}]})

st(id="S05-import", name="素材导入", kind="auto", confirm=False, deps=["S04-assets"],
 purpose="按 assets.json 把素材取进项目：校验 sha、抽帧、生成 pose/keypoints，供引擎直接用。",
 inputs=[("assets.json", ""), ("PoseHub 通道 / 新做素材交付分支", "")],
 outputs=[("media/index.json", "每个素材：文件、帧数、fps、box、sha256、keypoints 文件"), ("src/assets/pose/", "抽好的帧")],
 how="""工作台现有「PoseHub 来源导入」与「素材导入」工具。一键执行，不需要模型。
建项目时自动完成原 HANDBOOK「工程搭建」：复制 TEMPLATE 固定层、写 episode.json（期号/标题/App 来自 brief）、lines/zh.json 由 script.json 生成（逐字一致）。""",
 checks=[("sha256", "与 catalog / index.json 一致"), ("规格", "720×1440、30 fps、帧数对"), ("keypoints", "assets.json 要求的关节都在"), ("抽查拼图", "0/中/末帧拼图已生成（给 S09 用）")],
 reject=["sha 不符", "缺 keypoints"], handoff="自动生成导入报告。", example=None)

st(id="S06-voice", name="配音", kind="auto", confirm=False, deps=["S02-script"],
 purpose="把定稿口播配成每段一个音频 + 逐字时间。",
 inputs=[("script.json（已定稿）", "")], outputs=[("voice/zh/NN-key.wav + .words.json", "")],
 how="现有配音工具：edge-tts zh-CN-YunjianNeural +6% −2Hz → tighten 0.26。只重配改动的段，未改段 md5 不变。不换声线。",
 checks=[("齐全", "每个非 tag key 一个 wav + words.json"), ("未改段不变", "与上版 md5 对比"), ("失败重试", "edge-tts 自动重试 4 次")],
 reject=["换了声线或语速"], handoff="自动。", example=None)

st(id="S07-timeline", name="时间线", kind="auto+model", confirm=False, deps=["S06-voice", "S03-storyboard"],
 purpose="算出每段起止、每个节拍的时间；给演示动作留够做完的时间。",
 inputs=[("voice/zh", ""), ("storyboard.json", "看哪些段有演示动作"), ("timing.json（可选）", "模型可调的节奏参数")],
 outputs=[("timing.json", "模型写：LEAD / TAIL / MINAFTER"), ("assets/tl-zh.json", "工具算：duration、scenes、beats、subs")],
 how="""模型只做一件事：看 storyboard，凡是「动作要做完一轮」的段，写 MINAFTER：`{"key":["b3",2.25]}`（这个节拍之后至少留多少秒）。钩子 LEAD 0.4，其余默认。然后点「算时间线」。
总长 > 90 s 不许压参数硬挤，退回 S02 删句（要开哥同意）。""",
 checks=[("总长", "duration ≤ 90 s"), ("tag", "≤ 3 s"), ("演示时间", "MINAFTER 都满足"), ("回填", "时间写回 storyboard.json 的 time 字段")],
 reject=["为凑时长把 TAIL 压到 0"], handoff="报总时长、帧数。", example={"LEAD":{"hook":0.4},"TAIL":{},"MINAFTER":{"how":["b3",2.25]}})

st(id="S08-shots", name="画面编排", kind="model", confirm=False, deps=["S07-timeline", "S05-import", "S03-storyboard"],
 purpose="把分镜变成引擎能画的镜头表 shots.json。只选镜头类型、填参数，不写代码。",
 inputs=[("storyboard.json", ""), ("assets/tl-zh.json", "每段起止与节拍数"), ("media/index.json", "素材帧数、sections、keypoints 关节名"), ("SHOTS.md", "镜头库，随任务包全文附上")],
 outputs=[("shots.json", "每个 key 的主镜头 + 叠加层，格式见 SHOTS.md §4")],
 how="""1. 逐个 key 照 storyboard.picture 选主镜头：讲解动作用 `ab-cut` 或 `clip`+drive；错对用 `compare`；多个动作并列用 `tiles`；段落开头可加 ≤1.2 s 的 `section`。
2. 讲解型素材用 `drive`，源帧号从 media/index.json 的 sections 取（例 down 段 15→75），不要估。`hold` ≤ 2 s。
3. storyboard.events 每一条都要落成一个叠加层或一次切换，`at` 用同一个节拍。
4. 叠加用的关节名只能从该素材 keypoints 里选。
5. 文字叠加短：title ≤ 10 字，chip ≤ 8 字，arc-arrow.label ≤ 6 字；同时最多 2 个文字层。
6. tag 段不用写（固定）。""",
 checks=[("schema", "符合 SHOTS.md 全部类型与必填参数"), ("覆盖", "每个非 tag key 至少 1 个主镜头，主镜头时间首尾相接覆盖整段"), ("时间可解", "所有 at/from/to 能解析且不越界"), ("素材与关节", "asset 在 media/index.json，joint 在其 keypoints"), ("hold 时长", "≤ 2 s"), ("events 落地", "storyboard.events 每条都有对应时间点的叠加或切换"), ("禁词", "所有文字")],
 reject=["写了 JS / HTML", "编造关节名", "用文字卡顶替动作"], handoff="写一句每段的画面要点，供 S09 对照。",
 example={"keys":[{"key":"how","shots":[{"type":"ab-cut","assetA":"pushup-plus-q34-A","assetB":"pushup-plus-side-B","from":"start","cut":"b2","playB":{"mode":"drive","keys":[["b2+0.2",15],["b3",60],["end-0.1",90]]},"overlays":[{"type":"muscle","region":"serratus","label":"前锯肌","at":"b3"},{"type":"chip","text":"再推一点","at":"b2","color":"teal"}]}]}]})

st(id="S09-review", name="关键帧自查", kind="model", confirm="if-big-change", deps=["S08-shots"],
 purpose="看关键帧拼图，逐帧判断画面对不对，不对就写清楚退回 S08 改哪。",
 inputs=[("contact sheet", "工作台按 shots.json 自动选帧（每个主镜头中点 + 每个叠加层出现后 0.3 s + tag）渲染拼图"), ("script.json + shots.json", "对照每帧该说什么、该画什么")],
 outputs=[("review.json", "每帧 ok/问题；整体 pass/fail")],
 how="""逐帧按清单看（PROMPTS 模板 E）：
☐ 有 3D 人物/道具（只有字幕和背景 = 不合格）☐ 人物在 y≈600–1270 ☐ 箭头/圈对准关节 ☐ 字幕不被遮挡、不出框 ☐ 没有方块字/空白字 ☐ 画面与该时刻口播一致（方向、动作阶段）☐ 没有「待渲染」占位。
有问题写：帧时间、哪条、改法（落到 shots.json 的哪个 key 哪个字段）。""",
 checks=[("每帧有判定", "review 条数 = 拼图帧数"), ("3D 检出", "自动：每帧主体区非背景像素占比 ≥ 0.02（沿用现有 QC 检出）"), ("fail 必带改法", "每条问题有 key + 字段 + 改法")],
 reject=["整片无 3D 却判 pass"], handoff="fail → 自动退回 S08，附 review.json。新结构/新素材首次接入时，拼图给开哥看一眼。",
 example={"frames":[{"t":12.4,"ok":False,"issue":"箭头在肘部，不在手腕","fix":{"key":"how","path":"shots[0].overlays[1].joint","to":"rightWrist"}}],"pass":False})

st(id="S10-render", name="渲染编码", kind="auto", confirm=False, deps=["S09-review"],
 purpose="逐帧渲染并编码成视频流。",
 inputs=[("shots.json + 时间线 + 素材", "S09 已通过")], outputs=[("out/video-zh.h264", "")],
 how="现有渲染队列：每段 ≤300 帧，裸 h264 逐字节拼接，x264 crf18 母版，一次一个重任务，可续跑。前置闸门：S02 定稿、S09 通过、无过期站。",
 checks=[("帧数", "= 时间线 duration × 30"), ("闸门", "上游无过期")], reject=["上游过期仍渲染"], handoff="自动。", example=None)

st(id="S11-mix", name="混音合成", kind="auto", confirm=False, deps=["S10-render", "S07-timeline"],
 purpose="配音 + 背景音乐混成 −14 LUFS，与视频合成 mp4。",
 inputs=[("voice + 时间线", "必须与 S10 用的是同一时间线版本")], outputs=[("out/<name>.mp4", "")],
 how="现有混音与 mux。混音的时间线版本与视频不一致 → 自动重建混音（已实现）。",
 checks=[("同源", "mix.timelineVersion = video.timelineVersion"), ("等长", "音视频差 ≤ 0.1 s，末尾无声 ≤ 设计静音 + 0.9 s")], reject=[], handoff="自动。", example=None)

st(id="S12-qc", name="成片质检", kind="auto+model", confirm=True, deps=["S11-mix"],
 purpose="机器检查规格，模型看 6 帧，开哥看成片。",
 inputs=[("out/<name>.mp4", "")], outputs=[("qc.json + 6 帧拼图", "自动"), ("qc-review.json", "模型：6 帧逐帧判定，同 S09 清单")],
 how="自动跑 qc（分辨率、帧数、时长、响度、真峰、tag、禁词、3D 检出）。模型看 6 帧写判定。全过 → 交开哥：本机绝对路径、时长、帧数、大小、LUFS、SHA-256、6 帧拼图。",
 checks=[("qc 全过", "无 fail"), ("模型判定", "6 帧全 ok"), ("🛑 开哥看成片", "")], reject=["qc 有 fail 仍交开哥"], handoff="成片信息一行 + 拼图。", example=None)

st(id="S13-english", name="英文版", kind="model", confirm=False, deps=["S12-qc"],
 purpose="中文成片过了以后出英文版：翻译口播，节拍数与中文一致，其余自动重跑。",
 inputs=[("script.json（中文定稿）", ""), ("shots.json", "看哪些叠加文字要译")],
 outputs=[("script-en.json", "key 与中文一致，每段节拍数一致"), ("text-en.json", "画面文字逐条中→英")],
 how="口语短句；每段 `|` `^` 个数与中文相同；每句 rate +8%；禁词英文表同样适用；画面字短写（方向提示 ≤ 2 词）。然后自动重跑 S06–S12（en）。开哥已授权英文自审即可。",
 checks=[("节拍数一致", "逐段相等"), ("词数预算", "2.7 词/秒 × 中文口播时长"), ("禁词", "英文表"), ("无中文残留", "")], reject=[], handoff="附中英对照。", example={"lines":[{"key":"hook","text":"Bros, | tweak your push-up a little, | and it becomes a B-boy push-up."}]})

st(id="S14-archive", name="交付归档", kind="auto", confirm=False, deps=["S12-qc"],
 purpose="把工程与定稿音频推到 3D-Pose-Hub video/breaking-sci 分支留档。",
 inputs=[("整个项目", "")], outputs=[("分支提交", "40 位 SHA")],
 how="现有归档流程：只追加提交，不合 main，不切指针，mp4 不进分支。",
 checks=[("推送成功", "")], reject=[], handoff="回报分支与 SHA。", example=None)

KIND = {"model":"🤖 模型工位","auto":"⚙️ 自动工位","auto+model":"⚙️ 自动 + 🤖 模型判定"}
DOWN = {s["id"]:[t["id"] for t in ST if s["id"] in t["deps"]] for s in ST}
for s in ST:
    d = os.path.join(D, s["id"]); os.makedirs(d, exist_ok=True)
    conf = {True:"🛑 是（开哥确认）", False:"否", "only-if-new":"🛑 仅有新做素材时（样帧）", "if-big-change":"🛑 仅新结构/新素材首次接入时"}[s["confirm"]]
    md = [f"# {s['id']} · {s['name']}", "", f"类型：{KIND[s['kind']]}　确认点：{conf}", "",
          "## 1. 目的", s["purpose"], "",
          "## 2. 上下游", f"- 上游：{', '.join(s['deps']) or '无（项目起点）'}", f"- 下游：{', '.join(DOWN[s['id']]) or '无'}", "",
          "## 3. 输入"] + [f"- `{a}`：{b}" if b else f"- `{a}`" for a,b in s["inputs"]] + ["",
          "## 4. 输出"] + [f"- `{a}`：{b}" for a,b in s["outputs"]] + ([ "- 完整示例：`output.example.json`"] if s["example"] else []) + ["",
          "## 5. 做法", s["how"], "",
          "## 6. 合格标准（检查器逐条跑）"] + [f"- [ ] **{a}**：{b}" if b else f"- [ ] **{a}**" for a,b in s["checks"]] + ["",
          "## 7. 退回条件"] + ([f"- {r}" for r in s["reject"]] or ["- 合格标准任一条不过"]) + ["",
          "## 8. 交接", s["handoff"], "", "交件时附 `handoff.json`：`{notes, questions[≤3], upstreamIssue: null | {station, what}}`。", ""]
    open(os.path.join(d, "STATION.md"), "w").write("\n".join(md))
    js = {"id":s["id"],"name":s["name"],"kind":s["kind"],"confirm":s["confirm"],"deps":s["deps"],"downstream":DOWN[s["id"]],
          "inputs":[a for a,_ in s["inputs"]],"outputs":[a for a,_ in s["outputs"]],
          "checks":[{"name":a,"rule":b} for a,b in s["checks"]],"checker":f"packages/core/src/stations/checks/{s['id']}.js",
          "needsStyleBlock": s["id"] in ("S01-brief","S02-script","S03-storyboard","S08-shots","S13-english"),
          "attach": ["stations/SHOTS.md"] if s["id"]=="S08-shots" else []}
    open(os.path.join(d, "station.json"), "w").write(json.dumps(js, ensure_ascii=False, indent=1))
    if s["example"] is not None:
        open(os.path.join(d, "output.example.json"), "w").write(json.dumps(s["example"], ensure_ascii=False, indent=1))
print(len(ST), "stations")
