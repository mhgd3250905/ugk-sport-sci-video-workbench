"""S07 参考检查器：逐条实现 S07-timeline/STATION.md §7.1 里能从文件判定的项。
用法：python ref_check_timeline.py tl-zh.json --lines lines/zh.json [--timing timing.json] [--voice-report voice-report.json]

timelineVersion 算法（与 tl-zh-new-fields.example.json 的 f07eb8ba9bf51716 对得上）：
  sub = {duration, scenes, voice, subs, beats}
  sha256( json.dumps(sub, sort_keys=True, separators=(",", ":"), ensure_ascii=False) ).hexdigest()[:16]
注意 JS 复现：Python 把整数值的浮点写成 "0.0"（JSON.stringify 写 "0"）。这五个字段里的数全是秒数，
JS 序列化时 Number.isInteger(v) 的数要写成 `${v}.0`，其余 JSON.stringify；键按字典序；中文不转义。
"""
import json, hashlib, argparse
from common import R, load, verdict, apply_levels

FPS = 30
EPS = 0.001


def tl_version(tl):
    sub = {k: tl.get(k) for k in ("duration", "scenes", "voice", "subs", "beats")}
    s = json.dumps(sub, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(s.encode("utf-8")).hexdigest()[:16]


def n_blocks(text):
    t = str(text or "")
    return len([b for b in t.replace("^", "|").split("|") if b.strip()])


def bidx(ref):
    """'b3' → 3；(3, x) 旧写法也收。"""
    if isinstance(ref, int):
        return ref
    s = str(ref)
    return int(s[1:]) if s[:1] == "b" and s[1:].isdigit() else None


def check(tl, lines=None, timing=None, voice_report=None):
    out = []
    scenes = tl.get("scenes") or {}
    beats = tl.get("beats") or {}
    dur = float(tl.get("duration", 0) or 0)

    # voice-version
    if voice_report is not None and "voiceVersion" in tl:
        ok = tl["voiceVersion"] == voice_report.get("version")
        out.append(R("voice-version", "PASS" if ok else "FAIL", f"tl {tl['voiceVersion']} / voice-report {voice_report.get('version')}"))
    else:
        out.append(R("voice-version", "SKIP", "缺 voiceVersion 或 voice-report.json"))

    out.append(R("duration", "PASS" if 0 < dur <= 90.0 else "FAIL", f"{dur} s"))

    nf = round(dur * FPS)
    on_grid = abs(dur - nf / FPS) < EPS
    fr_ok = on_grid and ("frames" not in tl or tl["frames"] == nf)
    out.append(R("frames", "PASS" if fr_ok else "FAIL",
                 f"duration {dur} → {nf} 帧" + ("" if on_grid else f"，不是 1/30 整数倍（差 {abs(dur - nf / FPS):.4f} s）")
                 + (f"；frames 字段 {tl['frames']}" if "frames" in tl and tl["frames"] != nf else "")))

    tag = scenes.get("tag")
    if tag:
        ln, over = tag[1] - tag[0], tag[1] - dur
        ok = ln <= 3.0 + 1e-9 and over <= 0.034 + 1e-9 and ln > 0
        out.append(R("tag", "PASS" if ok else "FAIL", f"tag {ln:.3f} s，结束−duration {over:.3f} s"))
    else:
        out.append(R("tag", "FAIL", "scenes 里没有 tag"))

    # lead-tail-floor（timing.json）
    if timing and (timing.get("LEAD") or timing.get("TAIL")):
        bad = [(n, k, v) for n, floor in (("LEAD", 0.08), ("TAIL", 0.15)) for k, v in (timing.get(n) or {}).items()
               if k != "tag" and (v < floor - 1e-9 or v == 0)]
        bad += [(n, "tag", v) for n in ("LEAD", "TAIL") for k, v in (timing.get(n) or {}).items() if k == "tag" and v == 0]
        out.append(R("lead-tail-floor", "FAIL" if bad else "PASS", str(bad) if bad else ""))
    else:
        out.append(R("lead-tail-floor", "SKIP", "无 timing.json"))

    # beats-count
    if lines is not None:
        L = {l.get("key"): l for l in lines}
        bad = []
        for k, l in L.items():
            exp = n_blocks(l.get("text")) or 1  # 静音句（tag silent）只有句首 b0
            got = len(beats.get(k) or [])
            if got != exp:
                bad.append((k, got, exp))
        extra = [k for k in beats if k not in L]
        out.append(R("beats-count", "FAIL" if bad or extra else "PASS",
                     "；".join(x for x in [f"(key, 实际, 应为) {bad}" if bad else "", f"lines 里没有 {extra}" if extra else ""] if x)))
    else:
        out.append(R("beats-count", "SKIP", "无 lines"))

    bad = []
    for k, bs in beats.items():
        sc = scenes.get(k)
        inc = all(a < b for a, b in zip(bs, bs[1:]))
        inside = bool(sc) and all(sc[0] - EPS <= b <= sc[1] + EPS for b in bs)
        if not inc or not inside:
            bad.append((k, "非递增" if not inc else "越出场景", sc))
    out.append(R("beats-order", "FAIL" if bad else "PASS", str(bad) if bad else ""))

    # minafter-ref / minafter-met
    MA = (timing or {}).get("MINAFTER")
    if MA:
        rbad, mbad, notes = [], [], []
        for k, (ref, sec) in MA.items():
            i, bs = bidx(ref), beats.get(k) or []
            if i is None or i >= len(bs) or k not in scenes:
                rbad.append((k, ref, len(bs)))
                continue
            need = bs[i] + float(sec)
            notes.append(f"{k} {scenes[k][1]:.3f}≥{need:.3f}")
            if scenes[k][1] < need - EPS:
                mbad.append((k, round(scenes[k][1], 3), round(need, 3)))
        out.append(R("minafter-ref", "FAIL" if rbad else "PASS", f"越界 (key, 拍, 拍数) {rbad}" if rbad else ""))
        out.append(R("minafter-met", "FAIL" if mbad else "PASS", str(mbad) if mbad else "；".join(notes)))
    else:
        out += [R("minafter-ref", "SKIP", "无 timing.MINAFTER"), R("minafter-met", "SKIP", "无 timing.MINAFTER")]
    out += [R("minafter-needed", "SKIP", "要 storyboard"), R("minafter-sec", "SKIP", "要 media/index.json")]

    # abcut
    def calc(k, nb, db):
        bs, sc = beats.get(k) or [], scenes.get(k)
        i, j = bidx(nb), bidx(db)
        if not sc or i is None or j is None or max(i, j) >= len(bs):
            return None
        tc = min(bs[j] - 0.15, max(sc[0] + 1.5, bs[i] + 0.8))
        return round(tc, 3), round(tc - sc[0], 3)

    cuts = tl.get("cuts")
    if cuts:
        bad = []
        for k, c in cuts.items():
            r = calc(k, c.get("nameBeat"), c.get("downBeat"))
            if r is None:
                bad.append((k, "算不了（缺场景或拍号越界）"))
                continue
            tc, ah = r
            if abs(tc - float(c.get("tc", -1))) > 0.002 or abs(ah - float(c.get("aHold", -1))) > 0.002:
                bad.append((k, f"写 {c.get('tc')}/{c.get('aHold')}，算 {tc}/{ah}"))
            elif not (1.0 - 1e-9 <= ah <= 2.0 + 1e-9):
                bad.append((k, f"aHold {ah} 不在 1.0–2.0"))
        out.append(R("abcut", "FAIL" if bad else "PASS", str(bad) if bad else
                     "；".join(f"{k} tc {c['tc']} aHold {c['aHold']}" for k, c in cuts.items())))
    else:
        ab = (timing or {}).get("ABCUT") or {}
        msg = "；".join(f"{k} 算得 tc/aHold {calc(k, v.get('nameBeat'), v.get('downBeat'))}" for k, v in ab.items())
        out.append(R("abcut", "SKIP", "tl 无 cuts 字段" + (f"（{msg}）" if msg else "")))

    calc_v = tl_version(tl)
    if "timelineVersion" in tl:
        out.append(R("version", "PASS" if tl["timelineVersion"] == calc_v else "FAIL", f"写 {tl['timelineVersion']}，算 {calc_v}"))
    else:
        out.append(R("version", "SKIP", f"tl 无 timelineVersion 字段；算得 {calc_v}"))

    out += [R("backfill", "SKIP", "要 storyboard"), R("backup", "SKIP", "要项目目录")]
    return apply_levels("S07-timeline", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("tl")
    ap.add_argument("--lines")
    ap.add_argument("--timing")
    ap.add_argument("--voice-report")
    a = ap.parse_args()
    res = check(load(a.tl), load(a.lines) if a.lines else None, load(a.timing) if a.timing else None,
                load(a.voice_report) if a.voice_report else None)
    for r in res:
        print(f"{r['level']:5} {r['id']:16} {r['msg']}")
    print("VERDICT", verdict(res))
