"""生成参考答案：cases/*.json（输入）+ golden.json（每个 case 每条检查的 PASS/WARN/FAIL/SKIP）。
JS 检查器验收：对每个 case 跑 S01/S02 检查器，逐条 id→level 必须与 golden.json 相同（msg 不比）。
python make_golden.py   # 改了卡或参考检查器后重跑
"""
import json, os, sys, copy
sys.path.insert(0, os.path.dirname(__file__))
import ref_check_brief as B
import ref_check_script as S
import ref_check_storyboard as SB
from ref_check_script import est

H = os.path.dirname(os.path.abspath(__file__))
ST = os.path.dirname(H)
os.makedirs(f"{H}/cases", exist_ok=True)
cases = []


def put(name, station, inputs, why):
    for role, doc in inputs.items():
        with open(f"{H}/cases/{name}.{role}.json", "w", encoding="utf-8") as f:
            json.dump(doc, f, ensure_ascii=False, indent=1)
    cases.append({"name": name, "station": station, "files": {r: f"cases/{name}.{r}.json" for r in inputs}, "why": why})


# ---------- S01：真实 brief ----------
for fn, why in [
    ("output.example.json", "EP.05 定稿 brief（正例）"),
    ("examples/ep01-flare-hip.good.json", "EP.01 开哥改后受众（正例）"),
    ("examples/ep01-flare-hip.bad.json", "EP.01 原受众无阶段词，被开哥改（反例）"),
    ("examples/ep02-active-hip.good.json", "EP.02 定稿（正例）"),
    ("examples/ep02-active-hip.bad.json", "EP.02 原稿用横叉/一字马（反例）"),
    ("examples/ep03-sit-fig4.good.json", "EP.03 甩卖腔（正例）"),
    ("examples/ep03-wrist.void.json", "EP.03 手腕题论点绝对，整题作废（反例）"),
    ("examples/ep05-wrist.good.json", "EP.05 手腕（正例）"),
]:
    doc = json.load(open(f"{ST}/S01-brief/{fn}", encoding="utf-8"))
    put("S01-" + os.path.basename(fn).replace(".json", ""), "S01-brief", {"brief": doc}, why)

# ---------- S02：真实定稿 lines 包成 script.json ----------
brief05 = json.load(open(f"{ST}/S01-brief/output.example.json", encoding="utf-8"))
real = {
    "ep05-zh": (["ex1", "ex2", "ex3", "dose"], "常规", "EP.05 v12 定稿（正例，est 77.6）"),
    "ep02-zh": (["ex1", "ex2", "ex3"], "常规", "EP.02 v6.2 定稿（est 88.9 → WARN）"),
    "ep01-zh": (["ex1", "ex2", "ex3", "ex4", "ex5"], "常规", "EP.01 v3.1 定稿：ex3 只 2 拍、用了「叫醒」，按现行规则 FAIL/WARN（老规矩写的，新稿不许）"),
    "ep04-zh": (["demo", "dose"], "甩卖腔", "EP.04 甩卖腔定稿：逐句 rate、多感叹号允许"),
    "ep05-zh-v10": (["ex1", "ex2", "ex3", "dose"], "常规", "EP.05 v10：方向词当动作名，被开哥打回（反例）"),
    "ep05-zh-v11": (["ex1", "ex2", "ex3", "dose"], "常规", "EP.05 v11"),
}


def wrap(name, demo, style):
    L = json.load(open(f"{ST}/S02-script/examples/lines/{name}.json", encoding="utf-8"))
    L = [dict(l) for l in L if l.get("key") != "tag" and l.get("text")]
    for l in L:
        if l["key"] in demo:
            l["demo"] = True
    L.append({"key": "tag", "text": "", "silent": 2.6})
    c, e = est(L)
    return {"title": "定稿", "style": style, "lines": L, "chars": c, "estSec": e}


for name, (demo, style, why) in real.items():
    put("S02-" + name, "S02-script", {"script": wrap(name, demo, style)}, why)

# 带 brief 与上一版的完整正例：EP.05 v12（output.example）对 v11
ex = json.load(open(f"{ST}/S02-script/output.example.json", encoding="utf-8"))
put("S02-ep05-v12-full", "S02-script", {"script": ex, "brief": brief05}, "EP.05 v12 完整交件（brief + changes 正例）")

# ---------- S02：在真实定稿上各改一处的反例（每个只应挂一条） ----------
def mut(name, why, fn, keep_meta=False):
    s = copy.deepcopy(ex)
    fn(s)
    if not keep_meta:  # 只让目标检查挂：自动补 changes、重算字数
        old = {l["key"]: l["text"] for l in ex["lines"]}
        for l in s["lines"]:
            if l["key"] in old and l["text"] != old[l["key"]] and l["key"] != "ex3":
                s["changes"].append({"key": l["key"], "before": old[l["key"]], "after": l["text"], "why": "反例"})
        c, e = est(s["lines"])
        s["chars"], s["estSec"] = c, e
    put("S02-neg-" + name, "S02-script", {"script": s, "brief": brief05}, why)

mut("adjacent", "|^ 相邻", lambda s: s["lines"][3].update(text=s["lines"][3]["text"].replace("凳子、^", "凳子、|^")))
mut("digit", "阿拉伯数字", lambda s: s["lines"][8].update(text="都是慢下2秒，|停半秒，|慢回两秒。"))
mut("dash", "破折号", lambda s: s["lines"][11].update(text="手腕是你的本钱——|平时就练起来。"))
mut("banned", "禁词「缓解」", lambda s: s["lines"][11].update(text="手腕是你的本钱，|缓解酸胀就练起来。"))
mut("key-rename", "改了 key 名（L5）", lambda s: s["lines"][4].update(key="L5"))
mut("no-tag", "缺 tag", lambda s: s["lines"].pop())
mut("demo-beats", "演示段只有 2 拍", lambda s: s["lines"][5].update(text="第一个，单头哑铃内旋。|慢慢往左倒下去，再回来。"))
mut("exclaim", "常规风格 3 个感叹号", lambda s: [s["lines"][i].update(text=s["lines"][i]["text"].replace("。", "！")) for i in (0, 1, 11)])
mut("rate", "常规风格却写了 rate", lambda s: s["lines"][0].update(rate="+12%"))
mut("est-field", "estSec 写错", lambda s: s.update(estSec=70), keep_meta=True)
mut("caption16", "字幕块 16 字", lambda s: s["lines"][2].update(text=s["lines"][2]["text"].replace("其实手腕的训练动作|非常简单，", "其实手腕的训练动作非常简单而且很好学，")))
mut("research", "研究段没 facts", lambda s: s["lines"][2].update(text="研究发现，|手腕的专项训练，|总是最容易被忽略。"))
mut("part-order", "part 顺序倒退", lambda s: s["lines"].insert(1, s["lines"].pop(6)))
mut("changes-unlisted", "改了没列进 changes 的句", lambda s: (s["lines"][10].update(text="手腕往下勾、|往上翘，|打开我们的手腕 App |跟着练。"), s.update(chars=est(s["lines"])[0], estSec=est(s["lines"])[1])), keep_meta=True)

# 上一版：从 v12 的 changes 还原 v11（只差 ex3）
prev = copy.deepcopy(ex)
for c in ex["changes"]:
    for l in prev["lines"]:
        if l["key"] == c["key"]:
            l["text"] = c["before"]
prev.pop("changes", None)
for c in cases:
    if c["station"] == "S02-script" and "brief" in c["files"]:
        with open(f"{H}/cases/{c['name']}.prev.json", "w", encoding="utf-8") as f:
            json.dump(prev, f, ensure_ascii=False, indent=1)
        c["files"]["prev"] = f"cases/{c['name']}.prev.json"

# ---------- S03：EP.05 v2.1 分镜 + 单点反例 ----------
sb = json.load(open(f"{ST}/S03-storyboard/output.example.json", encoding="utf-8"))
catalog = sorted({a["id"] for k in sb["keys"] for a in k["assets"] if a.get("new") is not True and a.get("id")})
put("S03-ep05-v2.1", "S03-storyboard", {"storyboard": sb, "script": ex, "catalog": catalog}, "EP.05 v2.1 分镜（开哥过，正例）")


def mut3(name, why, fn):
    s3 = copy.deepcopy(sb)
    fn(s3)
    put("S03-neg-" + name, "S03-storyboard", {"storyboard": s3, "script": ex, "catalog": catalog}, why)


def asset(s3, aid):
    return next(a for k in s3["keys"] for a in k["assets"] if a.get("id") == aid and not a.get("see"))

mut3("coverage", "漏了 broom 段（硬）", lambda s3: s3["keys"].pop(9))
mut3("beat-range", "事件指向不存在的拍 b9（硬）", lambda s3: s3["keys"][5]["events"].append({"beat": "b9", "what": "x"}))
mut3("fake-id", "编了个 catalog 里没有的 id（硬）", lambda s3: s3["keys"][2]["assets"][0].update(id="t-frog-stand-v9"))
mut3("new-spec", "新素材缺 timing（硬）", lambda s3: asset(s3, "setup-A").pop("timing"))
mut3("ab-pair", "A/B timing 不一致（硬）", lambda s3: asset(s3, "t-supported-db-pronation-B").update(timing="首静 0.5 / 下 1.5 / 回 1.5，共 3.5 s 105 帧"))
mut3("new-count", "newAssets 数错（硬）", lambda s3: s3.update(newAssets=12))
mut3("hand-drawn", "picture 写「手绘示意图」（软：只提示）", lambda s3: s3["keys"][1].update(picture=s3["keys"][1]["picture"] + "；配手绘示意图"))
mut3("no-literal", "删掉 ex1 的 literal（软）", lambda s3: s3["keys"][5].update(literal=[]))

# ---------- 跑参考检查器 ----------
gold = []
for c in cases:
    ld = lambda r: json.load(open(f"{H}/{c['files'][r]}", encoding="utf-8")) if r in c["files"] else None
    if c["station"] == "S01-brief":
        res = B.check(ld("brief"))
    elif c["station"] == "S03-storyboard":
        res = SB.check(ld("storyboard"), ld("script"), ld("catalog"))
    else:
        res = S.check(ld("script"), ld("brief"), ld("prev"))
    lv = {r["id"]: r["level"] for r in res}
    # 同 id 出现多次时取最严
    for r in res:
        order = ["SKIP", "PASS", "WARN", "FAIL"]
        if order.index(r["level"]) > order.index(lv[r["id"]]):
            lv[r["id"]] = r["level"]
    gold.append({**c, "expect": lv, "fails": sorted(k for k, v in lv.items() if v == "FAIL"), "warns": sorted(k for k, v in lv.items() if v == "WARN")})

json.dump({"schema": "vwb.golden@1", "note": "JS 检查器逐条 id→level 必须相同；SKIP = 该输入缺 brief/prev，JS 可不出该条", "cases": gold},
          open(f"{H}/golden.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for g in gold:
    print(f"{g['name']:28} FAIL={g['fails']} WARN={g['warns']}")
