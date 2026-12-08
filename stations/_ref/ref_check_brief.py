"""S01 参考检查器：逐条实现 S01-brief/STATION.md §6.1。
用法：python ref_check_brief.py brief.json [--kai-structure '["…"]'] [--kai-hook '…']
"""
import re, sys, json, argparse
from common import BANNED, BBOY, count, strip, R, load, verdict, apply_levels

GENERIC = ["breaking爱好者", "bboy", "bgirl", "舞者", "练托马斯的人", "练breaking的人", "初学者"]
ABSOLUTE = ["一定", "绝对", "100%", "完全没事", "根本不", "没事，"]
STAGE = ["还", "没", "不", "总", "卡", "难", "疼", "酸", "僵", "紧", "费劲", "塌"]
APPS = ["Flare", "手腕训练助手", "HipLab", "无"]


def check(b, kai_structure=None, kai_hook=None):
    out = []
    need = "topic slug audience claim hook structure style app facts questions".split()
    miss = [k for k in need if k not in b]
    miss += [k for k in "topic audience claim hook".split() if k in b and not (isinstance(b[k], str) and b[k].strip())]
    if "structure" in b and not (isinstance(b["structure"], list) and b["structure"]):
        miss.append("structure(空)")
    for k in ("facts", "questions"):
        if k in b and not isinstance(b[k], list):
            miss.append(f"{k}(非数组)")
    out.append(R("fields", "FAIL" if miss else "PASS", "、".join(miss)))
    out.append(R("slug", "PASS" if re.fullmatch(r"[a-z][a-z0-9]*(-[a-z0-9]+){0,2}", str(b.get("slug", ""))) else "FAIL", b.get("slug", "")))
    n = count(b.get("audience", ""))
    out.append(R("audience-len", "PASS" if 12 <= n <= 45 else "FAIL", f"{n} 字"))
    aud = strip(b.get("audience", "")).lower()
    stage = [w for w in STAGE if w in aud]
    out.append(R("audience-generic", "FAIL" if aud in [g.lower() for g in GENERIC] or not stage else "PASS", "缺阶段词" if not stage else ""))
    out.append(R("claim-len", "PASS" if count(b.get("claim", "")) <= 30 else "FAIL", f"{count(b.get('claim',''))} 字"))
    out.append(R("hook-len", "PASS" if count(b.get("hook", "")) <= 20 else "FAIL", f"{count(b.get('hook',''))} 字"))
    ab = [w for w in ABSOLUTE if w in str(b.get("claim", "")) + "\n" + str(b.get("hook", ""))]
    out.append(R("absolute", "FAIL" if ab else "PASS", "、".join(ab)))
    out.append(R("style", "PASS" if b.get("style") in ("常规", "甩卖腔") else "FAIL", str(b.get("style"))))
    app = b.get("app") or {}
    ok = isinstance(app, dict) and app.get("name") in APPS and (app.get("name") == "无" or str(app.get("feature", "")).strip())
    out.append(R("app", "PASS" if ok else "FAIL", json.dumps(app, ensure_ascii=False)))
    facts = b.get("facts") if isinstance(b.get("facts"), list) else []
    bad = [i for i, f in enumerate(facts) if not (isinstance(f, dict) and str(f.get("text", "")).strip() and str(f.get("source", "")).strip())]
    out.append(R("facts-source", "FAIL" if bad else "PASS", f"缺出处下标 {bad}" if bad else ""))
    blob = json.dumps(b, ensure_ascii=False)
    hit = [w for w in BANNED if w in blob]
    out.append(R("banned", "FAIL" if hit else "PASS", "、".join(hit)))
    hit = [w for w in BBOY if w in blob]
    out.append(R("bboy-words", "FAIL" if hit else "PASS", "、".join(hit)))
    qs = b.get("questions") if isinstance(b.get("questions"), list) else []
    okq = len(qs) <= 3 and all(("建议" in str(q) or "推荐" in str(q)) for q in qs)
    out.append(R("questions-max", "PASS" if okq else "FAIL", f"{len(qs)} 条"))
    if kai_structure:
        out.append(R("kai-structure", "PASS" if b.get("structure") == kai_structure else "FAIL"))
    if kai_hook:
        out.append(R("kai-hook", "PASS" if strip(kai_hook) in strip(b.get("hook", "")) else "FAIL"))
    return apply_levels("S01-brief", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("brief")
    ap.add_argument("--kai-structure")
    ap.add_argument("--kai-hook")
    a = ap.parse_args()
    res = check(load(a.brief), json.loads(a.kai_structure) if a.kai_structure else None, a.kai_hook)
    for r in res:
        print(f"{r['level']:4} {r['id']:18} {r['msg']}")
    print("VERDICT", verdict(res))
