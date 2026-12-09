"""S03 参考检查器：逐条实现 S03-storyboard/STATION.md §6.1。
用法：python ref_check_storyboard.py storyboard.json --script script.json [--catalog ids.json]
catalog = 可复用 id 数组（catalog + deliver + 上期 media 的并集）；没给时 asset-exists 只查 from 非空。
"""
import re, json, argparse
from common import BANNED, strip, R, load, verdict, apply_levels

PIC_BAN = ["示意图", "示意", "手绘", "图标", "火柴人", "静图", "静帧切换", "定帧", "文字卡", "幻灯"]
LITERAL = "撑 趴 坐 站 跪 躺 抬 压 倒 转 推 拉 往左 往右 往前 往后 朝上 朝前 被动 主动 凳子 桌子 哑铃 扫帚".split()
CAMS = {"q34", "side", "front", "back", "top", "turntable"}


def beat_text(text):
    return [b for b in str(text).replace("^", "|").split("|") if b.strip()]


def spoken(text):
    return strip(str(text).replace("|", "").replace("^", ""))


def full_new(a):
    return a.get("new") is True and not a.get("see")


def check(sb, script, catalog=None):
    out = []
    keys = sb.get("keys") if isinstance(sb.get("keys"), list) else []
    sl = [l for l in script.get("lines", []) if l.get("key") != "tag"]
    skeys = [l["key"] for l in sl]
    by = {l["key"]: l for l in sl}
    bk = [k.get("key") for k in keys]
    out.append(R("coverage", "PASS" if bk == skeys else "FAIL", "" if bk == skeys else f"{bk} ≠ {skeys}"))

    bt = [k["key"] for k in keys if k.get("key") in by and k.get("beatText") != beat_text(by[k["key"]].get("text", ""))]
    out.append(R("beat-text", "FAIL" if bt else "PASS", str(bt) if bt else ""))
    br = []
    for k in keys:
        n = len(k.get("beatText") or [])
        for e in k.get("events") or []:
            m = re.fullmatch(r"b(\d+)", str(e.get("beat", "")))
            if not m or int(m.group(1)) >= n:
                br.append((k.get("key"), e.get("beat")))
    out.append(R("beat-range", "FAIL" if br else "PASS", str(br) if br else ""))
    em = [k["key"] for k in keys if len(k.get("events") or []) < (3 if by.get(k.get("key"), {}).get("demo") else 1)]
    out.append(R("events-min", "FAIL" if em else "PASS", str(em) if em else ""))

    cat = set(catalog or [])
    ae = []
    for k in keys:
        for a in k.get("assets") or []:
            if a.get("new") is True:
                continue
            if a.get("role") == "app" and a.get("id") is None:
                if not str(a.get("from", "")).strip():
                    ae.append((k["key"], "app 无 from"))
                continue
            if not str(a.get("from", "")).strip() or (catalog is not None and a.get("id") not in cat):
                ae.append((k["key"], a.get("id")))
    out.append(R("asset-exists", "FAIL" if ae else "PASS", str(ae) if ae else ("" if catalog is not None else "未给 catalog，只查 from")))

    kmap = {k.get("key"): k for k in keys}
    see = []
    for k in keys:
        for a in k.get("assets") or []:
            if a.get("see"):
                tgt = kmap.get(a["see"])
                if not tgt or not any(full_new(b) and b.get("id") == a.get("id") for b in tgt.get("assets") or []):
                    see.append((k["key"], a.get("id"), a["see"]))
    out.append(R("asset-see", "FAIL" if see else "PASS", str(see) if see else ""))

    ns = []
    news = [a for k in keys for a in (k.get("assets") or []) if full_new(a)]
    for a in news:
        e = []
        if a.get("kind") not in ("body", "prop"): e.append("kind")
        if a.get("camera") not in CAMS: e.append("camera")
        for f in ("state", "timing", "onlyMoves"):
            v = str(a.get(f, "")).strip()
            ref = bool(re.fullmatch(r"(同|与)\s*\S{1,8}", v)) and len(v) <= 8
            if not v or (ref and not (str(a.get("id", "")).endswith("-B") and "A" in v)): e.append(f)
        if not (re.search(r"\d", str(a.get("timing", ""))) and re.search(r"s|帧", str(a.get("timing", "")))): e.append("timing 无数字/单位")
        if a.get("kind") == "body":
            g = a.get("geometry") or {}
            if "side" not in g or "front" not in g or (g.get("side") == "-" and g.get("front") == "-"): e.append("geometry")
            if a.get("mode") not in ("主动", "被动", "-"): e.append("mode")
        if not isinstance(a.get("keypoints"), list): e.append("keypoints")
        if e: ns.append((a.get("id"), e))
    out.append(R("new-spec", "FAIL" if ns else "PASS", str(ns) if ns else ""))

    ab = []
    ids = {a.get("id"): a for a in news}
    for i, a in ids.items():
        if str(i).endswith("-B"):
            A = ids.get(str(i)[:-2] + "-A")
            if A and (A.get("timing") != a.get("timing") or not re.search(r"同帧对齐|同一帧对齐|与 ?A ?同", str(a.get("state", "")))):
                ab.append(i)
    out.append(R("ab-pair", "FAIL" if ab else "PASS", str(ab) if ab else ""))

    def pic_blobs(k):
        yield str(k.get("picture", ""))
        for e in k.get("events") or []:
            yield str(e.get("what", ""))
        for a in k.get("assets") or []:
            if full_new(a):
                yield str(a.get("state", ""))
    bp = [(k["key"], w) for k in keys for t in pic_blobs(k) for w in PIC_BAN if w in t.replace("App 图标", "")]
    out.append(R("banned-pictures", "FAIL" if bp else "PASS", str(bp) if bp else ""))

    hl = []
    for k in keys:
        for t in [str(k.get("picture", ""))] + [str(e.get("what", "")) for e in k.get("events") or []]:
            for sen in re.split(r"[；;。→]", t):
                if ("静止" in sen.replace("同一静止帧", "") or "停在" in sen):
                    ok = any(float(x) <= 2 for x in re.findall(r"≤?\s*(\d+(?:\.\d+)?)\s*s", sen))
                    if not ok: hl.append((k["key"], sen.strip()[:30]))
    out.append(R("hold-limit", "FAIL" if hl else "PASS", str(hl) if hl else ""))

    lt, ls = [], []
    for k in keys:
        say = by.get(k.get("key"), {}).get("text", "")
        sp = spoken(say)
        lits = k.get("literal") or []
        if any(w in sp for w in LITERAL) and not lits:
            lt.append(k["key"])
        for x in lits:
            if strip(x.get("say", "")) not in sp or not strip(x.get("say", "")):
                ls.append((k["key"], x.get("say")))
    out.append(R("literal", "FAIL" if lt else "PASS", str(lt) if lt else ""))
    out.append(R("literal-say", "FAIL" if ls else "PASS", str(ls) if ls else ""))

    cp = []
    for k in keys:
        sp = spoken(by.get(k.get("key"), {}).get("text", ""))
        need = k.get("key") == "wrong" or any(w in sp for w in ("不是", "那可不算", "错"))
        c = k.get("compare")
        if need or c:
            if not c:
                cp.append((k["key"], "缺 compare")); continue
            am = {a.get("id"): a for a in k.get("assets") or []}
            w, r = am.get(c.get("wrong")), am.get(c.get("right"))
            if not w or not r: cp.append((k["key"], "wrong/right 不在本段 assets"))
            elif w.get("camera") != r.get("camera") or w.get("shot") != r.get("shot"): cp.append((k["key"], "机位不同"))
            if "只差" not in str(c.get("diff", "")) or not re.search(r"\d", str(c.get("diff", ""))): cp.append((k["key"], "diff 无「只差」或数字"))
    out.append(R("compare", "FAIL" if cp else "PASS", str(cp) if cp else ""))

    nn = len({a.get("id") for a in news})
    nr = len({a.get("id") for k in keys for a in (k.get("assets") or []) if a.get("new") is not True and a.get("id") is not None})
    okc = sb.get("newAssets") == nn and sb.get("reuseAssets") == nr
    out.append(R("new-count", "PASS" if okc else "FAIL", f"写 {sb.get('newAssets')}/{sb.get('reuseAssets')} 算 {nn}/{nr}"))
    blob = json.dumps(sb, ensure_ascii=False)
    hit = [w for w in BANNED if w in blob]
    out.append(R("banned-words", "FAIL" if hit else "PASS", "、".join(hit)))
    return apply_levels("S03-storyboard", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("storyboard")
    ap.add_argument("--script", required=True)
    ap.add_argument("--catalog")
    a = ap.parse_args()
    res = check(load(a.storyboard), load(a.script), load(a.catalog) if a.catalog else None)
    for r in res:
        print(f"{r['level']:4} {r['id']:16} {r['msg']}")
    print("VERDICT", verdict(res))
