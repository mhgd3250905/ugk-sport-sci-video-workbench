"""生成参考答案：cases/*.json（输入）+ golden.json（每个 case 每条检查的 PASS/WARN/FAIL/SKIP）。
JS 检查器验收：对每个 case 跑 S01/S02 检查器，逐条 id→level 必须与 golden.json 相同（msg 不比）。
python make_golden.py              # 改了卡或参考检查器后重跑（S12 要本机有成片）
python make_golden.py --keep-mp4   # 不量 mp4，S12 沿用现有 expect（没有成片的机器）
python make_golden.py --keep-wav   # 不量 wav/mp3，S06 沿用现有 expect（没有真实工程的机器）
"""
import json, os, sys, copy
sys.path.insert(0, os.path.dirname(__file__))
import ref_check_brief as B
import ref_check_script as S
import ref_check_storyboard as SB
import ref_check_timeline as TL
import ref_check_output as OUT
import ref_check_voice as VO
import shutil, tempfile, re
import hashlib
from ref_check_script import est

H = os.path.dirname(os.path.abspath(__file__))
ST = os.path.dirname(H)
os.makedirs(f"{H}/cases", exist_ok=True)
cases = []


def put(name, station, inputs, why, extra=None):
    for role, doc in inputs.items():
        with open(f"{H}/cases/{name}.{role}.json", "w", encoding="utf-8") as f:
            json.dump(doc, f, ensure_ascii=False, indent=1)
    cases.append({"name": name, "station": station, "files": {r: f"cases/{name}.{r}.json" for r in inputs}, "why": why, **(extra or {})})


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


# ---------- S07：时间线（真实定稿 + 单点反例） ----------
BS = "/workspace/work/breaking-sci"  # 只用于 S12 的 mp4（不进仓库）；JSON 输入一律读仓库内 cases/
tl05 = json.load(open(f"{ST}/S07-timeline/examples/ep05-tl-zh-v2.2.json", encoding="utf-8"))
tl05v21 = json.load(open(f"{ST}/S07-timeline/examples/ep05-tl-zh-v2.1.json", encoding="utf-8"))
lines05 = json.load(open(f"{ST}/S02-script/examples/lines/ep05-zh.json", encoding="utf-8"))
lines05v11 = json.load(open(f"{ST}/S02-script/examples/lines/ep05-zh-v11.json", encoding="utf-8"))
timing05 = json.load(open(f"{ST}/S07-timeline/output.example.json", encoding="utf-8"))
# EP.03 交付时间线/口播的仓库内副本（原件 breaking-sci/ep03-sit-fig4/src/assets/tl-zh.json、src/lines/zh.json）
tl03 = json.load(open(f"{H}/cases/src-ep03-sit-fig4.tl-zh.json", encoding="utf-8"))
lines03 = json.load(open(f"{H}/cases/src-ep03-sit-fig4.lines-zh.json", encoding="utf-8"))
newf = json.load(open(f"{ST}/S07-timeline/examples/tl-zh-new-fields.example.json", encoding="utf-8"))

put("S07-ep05-v2.2", "S07-timeline", {"tl": tl05, "lines": lines05, "timing": timing05}, "EP.05 zh v2.2 交付时间线（旧工具输出，无新字段；正例）")
put("S07-ep05-v2.1", "S07-timeline", {"tl": tl05v21, "lines": lines05v11}, "EP.05 zh v2.1 时间线 + v11 口播（正例）")
put("S07-ep03", "S07-timeline", {"tl": tl03, "lines": lines03}, "EP.03 zh v1 交付时间线（tag 有口播 2 拍；正例）")

full = copy.deepcopy(tl05)
full.update(frames=newf["frames"], cuts=newf["cuts"], voiceVersion=newf["voiceVersion"])
full["timelineVersion"] = TL.tl_version(full)
assert full["timelineVersion"] == newf["timelineVersion"]
put("S07-ep05-v2.2-full", "S07-timeline", {"tl": full, "lines": lines05, "timing": timing05}, "EP.05 v2.2 + 新字段 frames/cuts/timelineVersion（真实算值；正例）")


def mut7(name, why, fn, fn_timing=None, rehash=True):
    t, tm = copy.deepcopy(full), copy.deepcopy(timing05)
    fn(t)
    if fn_timing:
        fn_timing(tm)
    if rehash:  # 只让目标检查挂：版本跟着重算
        t["timelineVersion"] = TL.tl_version(t)
    put("S07-neg-" + name, "S07-timeline", {"tl": t, "lines": lines05, "timing": tm}, why)


mut7("beats-missing", "load 少一拍（只挂 beats-count）", lambda t: t["beats"]["load"].pop())
mut7("duration-grid", "duration 78.61 不是 1/30 整数倍（只挂 frames）", lambda t: t.update(duration=78.61))
mut7("tag-long", "tag 3.5 s（只挂 tag）", lambda t: t["scenes"]["tag"].__setitem__(0, 75.111))
mut7("beat-outside", "ex2 b0 43.900 早于场景起点 43.922（只挂 beats-order）", lambda t: t["beats"]["ex2"].__setitem__(0, 43.9))
mut7("version-tampered", "timelineVersion 被改（只挂 version）", lambda t: t.update(timelineVersion="0000000000000000"), rehash=False)
mut7("cut-tc", "ex1 切点写成下压拍−0.15（v2.1 旧公式，只挂 abcut）", lambda t: t["cuts"]["ex1"].update(tc=40.019, aHold=2.267))
mut7("minafter-beat", "ex3 MINAFTER 沿用旧拍号 b4（只挂 minafter-ref）", lambda t: None, lambda tm: tm["MINAFTER"].update(ex3=["b4", 2.25]))
mut7("tail-floor", "load TAIL 压到 0.1（只挂 lead-tail-floor）", lambda t: None, lambda tm: tm["TAIL"].update(load=0.1))

# ---------- S06：配音（真实工程 + 单点反例）。wav/mp3 不进仓库：tree 里只记绝对路径 + sha256 ----------
# tree = {项目内相对路径: {"file": 仓库内副本} | {"abs": 绝对路径, "sha256": …} | {"dir": true}}；
# 物化到临时目录（abs 软链、file 复制）后，src/ 就是检查器的输入。JSON/文本（lines、words、voice.py）一律复制进 cases/S06-src/。
NEG = "/workspace/work/ref-neg"  # wav 反例由 make_neg_wav.sh 生成
S6 = f"{H}/cases/S06-src"


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def snap_tree(ep, subdirs, copy_ext=(".json", ".py"), only=None):
    """真实工程 ep/src 的若干子目录/文件 → tree。JSON/py 复制进 cases/S06-src/<ep>/，二进制记 abs+sha。"""
    root = f"{BS}/{ep}/src"
    tree = {}
    for rel in subdirs:
        p = f"{root}/{rel}"
        files = [rel] if os.path.isfile(p) else [f"{rel}/{n}" for n in sorted(os.listdir(p))]
        if os.path.isdir(p) and not os.listdir(p):
            tree[f"src/{rel}/"] = {"dir": True}
        for f in files:
            if only and not only(f):
                continue
            a = f"{root}/{f}"
            if f.endswith(copy_ext):
                dst = f"{S6}/{ep}/{f}"
                if os.path.exists(a):
                    os.makedirs(os.path.dirname(dst), exist_ok=True)
                    shutil.copyfile(a, dst)
                tree[f"src/{f}"] = {"file": os.path.relpath(dst, H)}
            else:
                tree[f"src/{f}"] = {"abs": a, "sha256": sha(a) if os.path.exists(a) else None}
    return tree


def timing_of(ep):
    """timeline.py 里的 LEAD/TAIL 字典 → timing.json（tag 的 LEAD/TAIL 只在这里）。"""
    t = open(f"{BS}/{ep}/src/timeline.py", encoding="utf-8").read()
    return {n: eval(re.search(rf"^{n} = (\{{[^}}]*\}})", t, re.M).group(1)) for n in ("LEAD", "TAIL")}


have05 = os.path.isdir(f"{BS}/ep05-wrist/src/voice/zh")
if have05:
    tree05 = snap_tree("ep05-wrist", ["lines/zh.json", "lines/zh-v11.json", "voice.py", "voice/zh", "voice/zh-raw"])
    tree05.update(snap_tree("ep05-wrist", ["voice/zh-v11"], only=lambda f: f.endswith(".wav")))
    tree05["src/voice/zh-raw-v11/"] = {"dir": True}
    json.dump(tree05, open(f"{S6}/ep05-wrist.tree.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    tree03 = snap_tree("ep03-sit-fig4", ["lines/zh.json", "voice.py", "voice/zh", "voice/zh-raw"])
    json.dump(tree03, open(f"{S6}/ep03-sit-fig4.tree.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    t05, t03 = timing_of("ep05-wrist"), timing_of("ep03-sit-fig4")
    json.dump({"ep05-wrist": t05, "ep03-sit-fig4": t03}, open(f"{S6}/timing.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
else:  # 没有真实工程：用仓库里的 tree 副本（case 仍写出，expect 沿用旧 golden）
    tree05 = json.load(open(f"{S6}/ep05-wrist.tree.json", encoding="utf-8"))
    tree03 = json.load(open(f"{S6}/ep03-sit-fig4.tree.json", encoding="utf-8"))
    tt = json.load(open(f"{S6}/timing.json", encoding="utf-8"))
    t05, t03 = tt["ep05-wrist"], tt["ep03-sit-fig4"]
report05 = json.load(open(f"{ST}/S06-voice/output.example.json", encoding="utf-8"))  # EP.05 v2.2 真实 voice-report（Hark 实测）
UP_OK = {"S02-script": {"status": "passed"}}
brief03 = json.load(open(f"{H}/cases/S01-ep03-sit-fig4.good.brief.json", encoding="utf-8"))

put("S06-ep05-v2.2", "S06-voice", {"tree": tree05, "voice-report": report05, "upstream": UP_OK, "brief": brief05, "timing": t05},
    "EP.05 zh v2.2 真实配音（只重配 ex3，留档 v11；正例）")
put("S06-ep03", "S06-voice", {"tree": tree03, "upstream": UP_OK, "brief": brief03, "timing": t03},
    "EP.03 zh v1 真实配音（甩卖腔逐句 rate、tag 有口播 +22%）。真实成品违卡：tag wav 3.552 s + LEAD 0.05 + TAIL 0.12 = 3.722 > 3.0（timeline.py 只量首字到末字 2.714 s，故 S07 tag 2.884 s 通过）；卡不改，golden 照卡 FAIL")


def mut6(name, why, tree_fn=None, report_fn=None, up=None, extra=None):
    t, rp = copy.deepcopy(tree05), copy.deepcopy(report05)
    ins = {}
    if tree_fn:
        tree_fn(t, ins)
    if report_fn:
        report_fn(rp)
    for role, (rel, content) in ins.items():  # 本 case 专用的 JSON/文本输入
        fn = f"cases/S06-neg-{name}.{role}"
        with open(f"{H}/{fn}", "w", encoding="utf-8") as f:
            f.write(content if isinstance(content, str) else json.dumps(content, ensure_ascii=False))
        t[rel] = {"file": fn}
    put("S06-neg-" + name, "S06-voice", {"tree": t, "voice-report": rp, "upstream": up or UP_OK, "brief": brief05, "timing": t05}, why)


def rd(t, rel):
    return open(f"{H}/{t[rel]['file']}", encoding="utf-8").read()


def wavneg(t, fn):
    p = f"{NEG}/{fn}"
    t["src/voice/zh/07-ex3.wav"] = {"abs": p, "sha256": sha(p) if os.path.exists(p) else None}


def lines_rate(t, ins):
    L = json.loads(rd(t, "src/lines/zh.json"))
    L[5]["rate"] = "+12%"
    ins["lines-zh.json"] = ("src/lines/zh.json", L)


def words_edit(t, ins, fn):
    W = json.loads(rd(t, "src/voice/zh/05-ex1.words.json"))
    fn(W)
    ins["05-ex1.words.json"] = ("src/voice/zh/05-ex1.words.json", W)


mut6("missing-wav", "缺 05-ex1.wav（只挂 complete）", lambda t, i: t.pop("src/voice/zh/05-ex1.wav"))
mut6("extra-zh", "voice/zh 里多一个 07-ex3-v11.wav（旧版放错位置；只挂 complete）",
     lambda t, i: t.update({"src/voice/zh/07-ex3-v11.wav": dict(t["src/voice/zh-v11/07-ex3.wav"])}))
mut6("extra-raw", "voice/zh-raw 顶层多一个 07-ex3-v11.mp3（卡 §5 差例；只挂 raw-complete）",
     lambda t, i: t.update({"src/voice/zh-raw/07-ex3-v11.mp3": dict(t["src/voice/zh-raw/07-ex3.mp3"])}))
mut6("voice-rate", "voice.py DEF['zh'] 语速改成 +8%（只挂 voice-fixed）",
     lambda t, i: i.update({"voice.py": ("src/voice.py", rd(t, "src/voice.py").replace("('zh-CN-YunjianNeural', '+6%', '-2Hz')", "('zh-CN-YunjianNeural', '+8%', '-2Hz')"))}))
mut6("line-rate", "常规风格 ex1 写了 rate +12%（只挂 rate-rule）", lines_rate)
mut6("words-text", "05-ex1.words.json 一个词错（单头→双头；words-match 只 WARN）",
     lambda t, i: words_edit(t, i, lambda W: W[1].update(text="双头")))
mut6("words-order", "05-ex1.words.json 第 4 个词 t0 早于第 3 个（只挂 words-monotonic）",
     lambda t, i: words_edit(t, i, lambda W: W[3].update(t0=round(W[2]["t0"] - 0.01, 4))))
mut6("untightened", "07-ex3.wav 尾部多 0.6 s：6.752 > raw 6.648+0.02（只挂 tightened）", lambda t, i: wavneg(t, "ep05-neg-ex3-long.wav"))
mut6("gap", "07-ex3.wav 句内插 0.5 s 静音（≈0.66 s；只挂 cap）", lambda t, i: wavneg(t, "ep05-neg-ex3-gap.wav"))
mut6("unchanged-flag", "voice-report 把 ex3 写成 changed:false（实际 md5 变了；只挂 unchanged-md5）",
     report_fn=lambda r: (next(l for l in r["lines"] if l["key"] == "ex3").update(changed=False), r.update(changedKeys=[])))
mut6("no-backup-lines", "缺留档 lines/zh-v11.json（只挂 backup）", lambda t, i: t.pop("src/lines/zh-v11.json"))
mut6("upstream-draft", "S02 还没定稿（状态 submitted；只挂 upstream-final）", up={"S02-script": {"status": "submitted"}})


def tree_ok(tree):
    bad = [v["abs"] for v in tree.values() if "abs" in v and (not os.path.exists(v["abs"]) or sha(v["abs"]) != v["sha256"])]
    return not bad, bad


def materialize(tree, report=None):
    d = tempfile.mkdtemp(prefix="vwb-s06-")
    for rel, v in tree.items():
        p = os.path.join(d, rel)
        if v.get("dir"):
            os.makedirs(p, exist_ok=True)
            continue
        os.makedirs(os.path.dirname(p), exist_ok=True)
        if "abs" in v:
            os.symlink(v["abs"], p)
        else:
            shutil.copyfile(f"{H}/{v['file']}", p)
    if report is not None:
        json.dump(report, open(os.path.join(d, "src", "voice-report.json"), "w", encoding="utf-8"), ensure_ascii=False)
    return d

# ---------- S12：成片 mp4（不进仓库，只记路径 + sha256） ----------
MP4_03 = f"{BS}/ep03-sit-fig4/out/breaking-sci-ep03-sit-fig4-zh-1080x1920-v1.mp4"
NEG = "/workspace/work/ref-neg"  # 由 make_neg_mp4.sh 生成


def sha(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


for name, mp4, why in [
    ("S12-ep03-zh-v1", MP4_03, "EP.03 zh v1 已交付成片（开哥通过；正例）"),
    ("S12-neg-quiet", f"{NEG}/ep03-neg-quiet.mp4", "音频 −6 dB 重编码，视频 copy（只挂 loudness）"),
    ("S12-neg-trim2s", f"{NEG}/ep03-neg-trim2s.mp4", "截掉最后 2 s（挂 frames、duration；av 仍同长）"),
    ("S12-neg-nofaststart", f"{NEG}/ep03-neg-nofaststart.mp4", "remux 不加 faststart（只挂 faststart）"),
    ("S12-neg-audio-short", f"{NEG}/ep03-neg-audio-short.mp4", "音轨截到 84.0 s、视频不动（只挂 av-length）"),
]:
    put(name, "S12-qc", {"tl": tl03, "lines": lines03}, why, {"mp4": mp4, "mp4Sha256": sha(mp4) if os.path.exists(mp4) else None})

# ---------- 跑参考检查器 ----------
try:
    OLD = {g["name"]: g for g in json.load(open(f"{H}/golden.json", encoding="utf-8"))["cases"]}
except (OSError, ValueError):
    OLD = {}
gold = []
for c in cases:
    ld = lambda r: json.load(open(f"{H}/{c['files'][r]}", encoding="utf-8")) if r in c["files"] else None
    if c["station"] == "S01-brief":
        res = B.check(ld("brief"))
    elif c["station"] == "S03-storyboard":
        res = SB.check(ld("storyboard"), ld("script"), ld("catalog"))
    elif c["station"] == "S07-timeline":
        res = TL.check(ld("tl"), ld("lines"), ld("timing"), ld("voice-report"))
    elif c["station"] == "S06-voice":
        tree = ld("tree")
        ok, bad = tree_ok(tree) if "--keep-wav" not in sys.argv else (False, ["--keep-wav"])
        if not ok:
            keep = OLD.get(c["name"])
            if not keep:
                sys.exit(f"缺 wav/mp3 或 sha 不符：{bad[:3]}（反例先跑 make_neg_wav.sh），且旧 golden.json 里没有该 case")
            gold.append({**c, "expect": keep["expect"], "fails": keep["fails"], "warns": keep["warns"]})
            continue
        d = materialize(tree, ld("voice-report"))
        try:
            res = VO.check(f"{d}/src", ld("upstream"), ld("brief"), ld("timing"))
        finally:
            shutil.rmtree(d)
    elif c["station"] == "S12-qc":
        if not os.path.exists(c["mp4"]) or "--keep-mp4" in sys.argv:
            # 本机没有成片（Windows/CI）或显式 --keep-mp4：沿用现有 golden.json 里该 case 的 expect
            keep = OLD.get(c["name"])
            if not keep:
                sys.exit(f"缺 mp4：{c['mp4']}（反例先跑 make_neg_mp4.sh），且旧 golden.json 里没有该 case")
            c["mp4Sha256"] = keep.get("mp4Sha256") or c.get("mp4Sha256")
            gold.append({**c, "expect": keep["expect"], "fails": keep["fails"], "warns": keep["warns"]})
            continue
        res = OUT.check(c["mp4"], ld("tl"), ld("lines"))
    else:
        res = S.check(ld("script"), ld("brief"), ld("prev"))
    lv = {r["id"]: r["level"] for r in res}
    # 同 id 出现多次时取最严
    for r in res:
        order = ["SKIP", "PASS", "WARN", "FAIL"]
        if order.index(r["level"]) > order.index(lv[r["id"]]):
            lv[r["id"]] = r["level"]
    gold.append({**c, "expect": lv, "fails": sorted(k for k, v in lv.items() if v == "FAIL"), "warns": sorted(k for k, v in lv.items() if v == "WARN")})

json.dump({"schema": "vwb.golden@1", "note": "JS 检查器逐条 id→level 必须相同；SKIP = 该输入缺 brief/prev/timing 等，JS 可不出该条。S12 case 的 mp4 不在仓库：按 mp4 绝对路径读，文件不存在或 sha256 不符时 JS 测试跳过该 case", "cases": gold},
          open(f"{H}/golden.json", "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for g in gold:
    print(f"{g['name']:28} FAIL={g['fails']} WARN={g['warns']}")
