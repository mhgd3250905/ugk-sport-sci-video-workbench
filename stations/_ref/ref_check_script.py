"""S02 参考检查器：逐条实现 S02-script/STATION.md §6.1。
用法：python ref_check_script.py script.json [--brief brief.json] [--prev 上一版script.json]
没给 brief 时跳过 part/hook/app-line/research-src 里依赖 brief 的部分（记 SKIP）。
"""
import re, json, argparse
from common import BANNED, BBOY, count, strip, R, load, verdict, apply_levels

VAGUE = "叫醒 吃饱 进化成 往天上送 值得注意的是 综上 众所周知 研究表明 据统计 秒懂 拉满".split()
RESEARCH = ["研究", "实验", "调查", "数据", "%", "倍"]
SELF = ["我们设计", "我们独创", "我们研发"]
DIRECTION = re.compile(r"第[一二三四五六七八九十]个[，,]\s*[|^]?\s*往[左右前后里外上下]")


def beats(text):
    return [b for b in str(text).replace("^", "|").split("|") if b.strip()]


def sentences(text):
    t = str(text).replace("|", "").replace("^", "")
    return [s for s in re.split(r"(?<=[。？！；])", t) if s.strip()]


def est(lines):
    body = [l for l in lines if l.get("key") != "tag"]
    chars = sum(count(l.get("text", "")) for l in body)
    demo = sum(1 for l in body if l.get("demo") is True)
    return chars, round(chars / 5 + 0.35 * len(body) + 2.6 + 2.25 * demo, 1)


def check(s, brief=None, prev=None):
    out = []
    lines = s.get("lines") if isinstance(s.get("lines"), list) else []
    body = [l for l in lines if l.get("key") != "tag"]
    keys = [str(l.get("key", "")) for l in lines]
    style = (brief or {}).get("style") or s.get("style") or "常规"
    texts = "\n".join(str(l.get("text", "")) for l in lines)

    bad = [k for k in keys if not re.fullmatch(r"[a-z][a-z0-9-]{1,23}", k)]
    dup = sorted({k for k in keys if keys.count(k) > 1})
    tag_ok = bool(lines) and lines[-1] == {"key": "tag", "text": "", "silent": 2.6}
    out.append(R("key-format", "PASS" if not bad and not dup and tag_ok else "FAIL",
                 "；".join(x for x in [f"不合法 {bad}" if bad else "", f"重复 {dup}" if dup else "", "" if tag_ok else "末段不是标准 tag"] if x)))

    if prev:
        pk = [l.get("key") for l in prev.get("lines", [])]
        kept = [k for k in keys if k in pk]
        order = [k for k in pk if k in keys]
        out.append(R("key-stable", "PASS" if kept == order else "FAIL", f"{order} → {kept}" if kept != order else ""))

    if brief:
        st = brief.get("structure") or []
        nopart = [l.get("key") for l in body if l.get("part") not in st]
        unused = [p for p in st if p not in [l.get("part") for l in body]]
        idx = [st.index(l["part"]) for l in body if l.get("part") in st]
        mono = all(a <= b for a, b in zip(idx, idx[1:]))
        out.append(R("part", "PASS" if not nopart and not unused and mono else "FAIL",
                     "；".join(x for x in [f"part 不在结构里 {nopart}" if nopart else "", f"结构没用到 {unused}" if unused else "", "" if mono else "part 顺序倒退"] if x)))
        hook = next((l for l in lines if l.get("key") == "hook"), None)
        out.append(R("hook", "PASS" if hook and strip(brief.get("hook", "")) in strip(hook.get("text", "")) else "FAIL"))
    else:
        out += [R("part", "SKIP", "无 brief"), R("hook", "SKIP", "无 brief")]

    chars, e = est(lines)
    out.append(R("chars", "PASS" if chars <= 410 else "FAIL", f"{chars} 字"))
    out.append(R("est", "FAIL" if e > 90 else ("WARN" if e >= 86 else "PASS"), f"{e} s"))
    if "chars" in s or "estSec" in s:
        okf = s.get("chars") == chars and abs(float(s.get("estSec", -99)) - e) <= 0.5
        out.append(R("est-field", "PASS" if okf else "FAIL", f"写 {s.get('chars')}/{s.get('estSec')}，算 {chars}/{e}"))
    else:
        out.append(R("est-field", "FAIL", f"缺 chars/estSec（算 {chars}/{e}）"))

    longs = [(l["key"], count(x)) for l in body for x in sentences(l.get("text", "")) if count(x) > 45]
    out.append(R("sentence-len", "FAIL" if longs else "PASS", str(longs) if longs else ""))
    caps = [(l["key"], count(c)) for l in body for c in str(l.get("text", "")).replace("^", "").split("|") if count(c) >= 14]
    lv = "FAIL" if any(n >= 16 for _, n in caps) else ("WARN" if caps else "PASS")
    out.append(R("caption-len", lv, str(caps) if caps else ""))
    ll = [(l["key"], count(l.get("text", ""))) for l in body if count(l.get("text", "")) > 100]
    out.append(R("line-len", "FAIL" if ll else "PASS", str(ll) if ll else ""))
    nb = [l["key"] for l in body if "|" not in str(l.get("text", ""))]
    nd = [l["key"] for l in body if l.get("demo") is True and len(beats(l.get("text", ""))) < 3]
    out.append(R("beats-min", "FAIL" if nb else "PASS", f"无| {nb}" if nb else ""))
    out.append(R("beats-demo", "FAIL" if nd else "PASS", f"演示段拍<3 {nd}" if nd else ""))
    adj = [l["key"] for l in body if re.search(r"\|\^|\^\||\|\||\^\^", str(l.get("text", ""))) or re.match(r"^\s*[|^]|[|^]\s*$", str(l.get("text", "")))]
    out.append(R("marker-adjacent", "FAIL" if adj else "PASS", str(adj) if adj else ""))
    for cid, words in (("banned", BANNED), ("bboy-words", BBOY)):
        hit = [w for w in words if w in texts]
        out.append(R(cid, "FAIL" if hit else "PASS", "、".join(hit)))
    out.append(R("dash", "FAIL" if "—" in texts else "PASS"))
    ex = "！！" in texts or (style == "常规" and texts.count("！") > 2)
    out.append(R("exclaim", "FAIL" if ex else "PASS", f"！×{texts.count('！')}（{style}）"))
    dn = [l["key"] for l in body if DIRECTION.search(str(l.get("text", "")))]
    out.append(R("direction-name", "FAIL" if dn else "PASS", str(dn) if dn else ""))
    dg = [l["key"] for l in body if re.search(r"[0-9]", str(l.get("text", "")))]
    out.append(R("arabic-digit", "FAIL" if dg else "PASS", str(dg) if dg else ""))
    vg = [w for w in VAGUE if w in texts]
    out.append(R("vague", "WARN" if vg else "PASS", "、".join(vg)))
    rs = [l["key"] for l in body if any(w in str(l.get("text", "")) for w in RESEARCH) and not (isinstance(l.get("facts"), list) and l["facts"])]
    out.append(R("research-src", "FAIL" if rs else "PASS", str(rs) if rs else ""))
    sp = [w for w in SELF if w in texts]
    out.append(R("self-praise", "FAIL" if sp else "PASS", "、".join(sp)))
    if brief:
        app = brief.get("app") or {}
        if app.get("name") == "无":
            ok = "App" not in texts
        else:
            al = next((l for l in lines if l.get("key") == "app"), None)
            feat = re.findall(r"[\u4e00-\u9fff]", str(app.get("feature", "")))
            pairs = {a + b for a, b in zip(feat, feat[1:])}
            ok = al is None or any(p in str(al.get("text", "")) for p in pairs)
        out.append(R("app-line", "PASS" if ok else "FAIL"))
    else:
        out.append(R("app-line", "SKIP", "无 brief"))
    rated = [l for l in body if "rate" in l]
    if style == "常规":
        out.append(R("rate", "FAIL" if rated else "PASS", str([l["key"] for l in rated]) if rated else ""))
    else:
        badr = [l["key"] for l in rated if l["rate"] not in ("+12%", "+22%")]
        out.append(R("rate", "FAIL" if badr else "PASS", str(badr) if badr else ""))
    t = str(s.get("title", ""))
    out.append(R("title", "PASS" if t.strip() and count(t) <= 16 else "FAIL", t))
    if prev:
        pv = {l.get("key"): l.get("text") for l in prev.get("lines", [])}
        ch = s.get("changes") if isinstance(s.get("changes"), list) else []
        ck = {c.get("key") for c in ch}
        errs = []
        if not ch:
            errs.append("changes 为空")
        for c in ch:
            if c.get("key") not in keys:
                errs.append(f"{c.get('key')} 不存在")
            elif c.get("key") in pv and c.get("before") != pv[c.get("key")]:
                errs.append(f"{c.get('key')} before≠上一版")
        for l in lines:
            k = l.get("key")
            if k in pv and k not in ck and l.get("text") != pv[k]:
                errs.append(f"{k} 改了但没列")
        out.append(R("changes", "FAIL" if errs else "PASS", "；".join(errs)))
    return apply_levels("S02-script", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--brief")
    ap.add_argument("--prev")
    a = ap.parse_args()
    res = check(load(a.script), load(a.brief) if a.brief else None, load(a.prev) if a.prev else None)
    for r in res:
        print(f"{r['level']:4} {r['id']:16} {r['msg']}")
    print("VERDICT", verdict([r for r in res if r["level"] != "SKIP"]))
