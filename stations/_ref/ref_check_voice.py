"""S06 参考检查器：逐条实现 S06-voice/STATION.md §7.1 里能从文件判定的项。
用法：python ref_check_voice.py <src 目录> [--upstream upstream.json] [--brief brief.json] [--timing timing.json]

<src> = 项目的 src/（真实工程即 breaking-sci/<ep>/src），读：
  lines/zh.json、voice.py（DEF['zh']）、voice/zh/、voice/zh-raw/、voice-report.json（可无）、
  留档 voice/zh-vN/、voice/zh-raw-vN/、lines/zh-vN.json（N = voice-report.prevVersion）；backup 的「不在 voice/zh、voice/zh-raw 里面」= 这两个目录里不许有子目录（放错的单个文件归 complete/raw-complete）。
upstream.json = {"S02-script": {"status": "passed"}}（= 工作台 state.stations；passed = 开哥已定稿）。
brief.json 取 style（含「甩卖」= 甩卖腔）。timing.json 取 LEAD/TAIL（tag 用，tag 按 words 首字到末字的语音段算；缺省同 timeline.py DLEAD 0.08 / DTAIL 0.15）。

口径（卡没写死、这里定下的）：
- complete/raw-complete 按「NN-key」逐一对：NN = lines 里序号（两位、从 00），silent 句占号无文件。
  voice/zh 只许有期望的 .wav + .words.json；voice/zh-raw 顶层只数 .mp3（卡「没有别的 mp3」）与子目录，
  其他扩展名（EP.03 raw 里 tighten 旧版留下的 .wav）照卡不算多余、只在 msg 里提一句。
- rate-rule：lines 里出现 rate 字段就判（+6% 也算逐句 rate）；silent 句不判。
- words-match：words.json 的 text 依次拼接 vs spoken（去 | ^、去标点空白，小写）。
- words-monotonic：t0 严格递增、每个 t0 < t1、末字 t1 ≤ wav 时长 + 0.05（wav 缺时不比时长）。
- tightened：wav 时长 = WAV 头 data 帧数 / 采样率；raw 时长 = ffprobe format=duration；采样率 24000、单声道。
- cap：ffmpeg silencedetect=noise=-38dB:d=0.1 跑在成品 wav 上；首尾静音（起点 ≤ 0.02 s、或终点 ≥ 时长 − 0.05、或无 silence_end）不算。
- unchanged-md5/changed-md5：「有上一版」= voice-report.json 有 prevVersion；按 key 在 voice/zh-<prev>/ 找 *-<key>.wav 比实算 md5。
  没有 voice-report.json → 三条 SKIP（不知道有没有上一版、哪些句改了）；有 report 无 prevVersion → 第一次配音，PASS。
- voice-fixed：voice.py 的 DEF['zh'] 三元组；voice-report.voice 若有也须一致（两处都对才 PASS）。
ffprobe/ffmpeg 一次只跑一个（串行）。
"""
import argparse, glob, hashlib, json, os, re, subprocess, wave
from common import R, load, verdict, apply_levels, strip

VOICE = ("zh-CN-YunjianNeural", "+6%", "-2Hz")
NN_KEY = re.compile(r"^(\d{2})-(.+)$")


def spoken(text):
    return str(text or "").replace("|", "").replace("^", "")


def md5(p):
    h = hashlib.md5()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()


def wav_info(p):
    with wave.open(p, "rb") as w:
        return {"sr": w.getframerate(), "ch": w.getnchannels(), "bits": w.getsampwidth() * 8, "dur": w.getnframes() / w.getframerate()}


def probe_dur(p):
    out = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", p],
                         capture_output=True, text=True).stdout.strip()
    return float(out) if out else None


def internal_silences(p, dur):
    err = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", p, "-af", "silencedetect=noise=-38dB:d=0.1", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    st = [float(v) for v in re.findall(r"silence_start: (-?[\d.]+)", err)]
    en = [float(v) for v in re.findall(r"silence_end: ([\d.]+)", err)]
    out = []
    for i, a in enumerate(st):
        b = en[i] if i < len(en) else None
        if b is None or a <= 0.02 or b >= dur - 0.05:
            continue
        out.append((round(a, 3), round(b, 3)))
    return out


def parse_def(py_text):
    """voice.py 里 DEF = {'zh': ('name', 'rate', 'pitch'), ...} → zh 三元组。"""
    m = re.search(r"DEF\s*=\s*\{[^}]*?['\"]zh['\"]\s*:\s*\(\s*['\"]([^'\"]+)['\"]\s*,\s*['\"]([^'\"]+)['\"]\s*,\s*['\"]([^'\"]+)['\"]", py_text or "")
    return tuple(m.groups()) if m else None


def check(src, upstream=None, brief=None, timing=None):
    out = []
    J = lambda *p: os.path.join(src, *p)
    lines = load(J("lines", "zh.json"))
    report = load(J("voice-report.json")) if os.path.exists(J("voice-report.json")) else None
    vz, vr = J("voice", "zh"), J("voice", "zh-raw")

    # upstream-final
    if upstream is None:
        out.append(R("upstream-final", "SKIP", "无 upstream（工作台 state）"))
    else:
        s = (upstream.get("S02-script") or {}).get("status")
        out.append(R("upstream-final", "PASS" if s == "passed" else "FAIL", f"S02 状态 {s}"))

    exp = [(f"{i:02d}-{l['key']}", l) for i, l in enumerate(lines)]
    spk = [(b, l) for b, l in exp if not l.get("silent")]
    names = set(os.listdir(vz)) if os.path.isdir(vz) else set()

    # complete
    want = {f"{b}{e}" for b, _ in spk for e in (".wav", ".words.json")}
    miss = sorted(want - names)
    extra = sorted(names - want)
    out.append(R("complete", "FAIL" if miss or extra else "PASS",
                 "；".join(x for x in [f"缺 {miss}" if miss else "", f"多 {extra}" if extra else ""] if x) or f"{len(spk)} 句一一对应"))

    # raw-complete
    rn = os.listdir(vr) if os.path.isdir(vr) else []
    mp3s = {n for n in rn if n.endswith(".mp3") and os.path.isfile(os.path.join(vr, n))}
    rwords = {n for n in rn if n.endswith(".words.json")}
    subd = sorted(n for n in rn if os.path.isdir(os.path.join(vr, n)))
    rmiss = sorted({f"{b}.mp3" for b, _ in spk} - mp3s) + sorted({f"{b}.words.json" for b, _ in spk} - rwords)
    rextra = sorted(mp3s - {f"{b}.mp3" for b, _ in spk}) + sorted(rwords - {f"{b}.words.json" for b, _ in spk}) + [d + "/" for d in subd]
    others = sorted(n for n in rn if not n.endswith((".mp3", ".words.json")) and n not in subd)
    if not os.path.isdir(vr):
        out.append(R("raw-complete", "FAIL", "没有 voice/zh-raw"))
    else:
        out.append(R("raw-complete", "FAIL" if rmiss or rextra else "PASS",
                     "；".join(x for x in [f"缺 {rmiss}" if rmiss else "", f"多 {rextra}" if rextra else "",
                                           f"（另有非 mp3 文件 {len(others)} 个，卡只禁多余 mp3：{others[:3]}…）" if others else ""] if x)))

    # voice-fixed
    py = J("voice.py")
    d = parse_def(open(py, encoding="utf-8").read()) if os.path.exists(py) else None
    msgs, ok = [], True
    if d is None:
        ok = False
        msgs.append("voice.py 里读不到 DEF['zh']")
    elif d != VOICE:
        ok = False
        msgs.append(f"DEF['zh'] = {d}")
    if report and report.get("voice"):
        rv = report["voice"]
        rt = (rv.get("name"), rv.get("rate"), rv.get("pitch"))
        if rt != VOICE:
            ok = False
            msgs.append(f"voice-report.voice = {rt}")
    out.append(R("voice-fixed", "PASS" if ok else "FAIL", "；".join(msgs) or f"{VOICE}"))

    # rate-rule
    style = str((brief or {}).get("style", ""))
    sale = "甩卖" in style
    bad = [(l["key"], l["rate"]) for _, l in exp if "rate" in l and not l.get("silent")
           and not (l["key"] == "tag" and l["rate"] == "+22%") and not (sale and l["rate"] in ("+12%", "+22%"))]
    out.append(R("rate-rule", "FAIL" if bad else "PASS", (f"style={style or '?'}；违规 {bad}" if bad else f"style={style or '?'}")))

    # words-match / words-monotonic
    mm, mono = [], []
    durs = {}
    for b, l in spk:
        wp = os.path.join(vz, b + ".words.json")
        wv = os.path.join(vz, b + ".wav")
        if os.path.exists(wv):
            durs[b] = wav_info(wv)
        if not os.path.exists(wp):
            continue
        ws = load(wp)
        if strip("".join(w.get("text", "") for w in ws)).lower() != strip(spoken(l.get("text"))).lower():
            mm.append(l["key"])
        t0s = [w["t0"] for w in ws]
        okm = all(a < c for a, c in zip(t0s, t0s[1:])) and all(w["t0"] < w["t1"] for w in ws)
        if okm and ws and b in durs and ws[-1]["t1"] > durs[b]["dur"] + 0.05:
            okm = False
        if not okm:
            mono.append(l["key"])
    out.append(R("words-match", "FAIL" if mm else "PASS", f"对不上 {mm}" if mm else ""))
    out.append(R("words-monotonic", "FAIL" if mono else "PASS", f"{mono}" if mono else ""))

    # tightened / cap
    tb, cb, notes = [], [], []
    for b, l in spk:
        if b not in durs:
            continue
        wi = durs[b]
        rp = os.path.join(vr, b + ".mp3")
        rd = probe_dur(rp) if os.path.exists(rp) else None
        if rd is None:
            tb.append((l["key"], "无 raw mp3"))
        elif wi["dur"] > rd + 0.02 + 1e-9:
            tb.append((l["key"], f"wav {wi['dur']:.3f} > raw {rd:.3f}+0.02"))
        if wi["sr"] != 24000 or wi["ch"] != 1:
            tb.append((l["key"], f"{wi['sr']} Hz {wi['ch']} ch"))
        sil = internal_silences(os.path.join(vz, b + ".wav"), wi["dur"])
        mx = max((c - a for a, c in sil), default=0.0)
        notes.append(f"{l['key']} {mx:.3f}")
        if mx > 0.30 + 1e-9:
            cb.append((l["key"], round(mx, 3)))
    out.append(R("tightened", "FAIL" if tb else "PASS", str(tb) if tb else f"{len(durs)} 句"))
    out.append(R("cap", "FAIL" if cb else "PASS", str(cb) if cb else "最长句内静音 " + "、".join(notes)))

    # unchanged-md5 / changed-md5 / backup
    prev = (report or {}).get("prevVersion")
    if report is None:
        out += [R(c, "SKIP", "无 voice-report.json") for c in ("unchanged-md5", "changed-md5", "backup")]
    elif not prev:
        out += [R(c, "PASS", "第一次配音（无 prevVersion）") for c in ("unchanged-md5", "changed-md5", "backup")]
    else:
        pz = J("voice", f"zh-{prev}")
        ub, chb = [], []
        for rl in report.get("lines") or []:
            if rl.get("silent"):
                continue
            k = rl["key"]
            cur = [p for p in glob.glob(os.path.join(vz, f"*-{k}.wav")) if NN_KEY.match(os.path.basename(p)[:-4]) and NN_KEY.match(os.path.basename(p)[:-4]).group(2) == k]
            old = [p for p in glob.glob(os.path.join(pz, f"*-{k}.wav")) if NN_KEY.match(os.path.basename(p)[:-4]) and NN_KEY.match(os.path.basename(p)[:-4]).group(2) == k]
            if not cur:
                continue  # complete 已报缺
            same = bool(old) and md5(cur[0]) == md5(old[0])
            if rl.get("changed"):
                if same:
                    chb.append(k)
            elif not same:
                ub.append(k if old else f"{k}(上一版没有)")
        out.append(R("unchanged-md5", "FAIL" if ub else "PASS", f"误重配 {ub}" if ub else ""))
        out.append(R("changed-md5", "FAIL" if chb else "PASS", f"没重配 {chb}" if chb else f"改动 {report.get('changedKeys')}"))
        need = [J("voice", f"zh-{prev}"), J("voice", f"zh-raw-{prev}"), J("lines", f"zh-{prev}.json")]
        miss = [os.path.relpath(p, src) for p in need if not os.path.exists(p)]
        nested = [f"voice/{d}/{n}" for d in ("zh", "zh-raw") for n in (os.listdir(J("voice", d)) if os.path.isdir(J("voice", d)) else [])
                  if os.path.isdir(J("voice", d, n))]
        out.append(R("backup", "FAIL" if miss or nested else "PASS",
                     "；".join(x for x in [f"缺 {miss}" if miss else "", f"放错位置 {nested}" if nested else ""] if x) or f"zh-{prev}/ zh-raw-{prev}/ lines/zh-{prev}.json"))

    # tag
    tag = next(((b, l) for b, l in exp if l.get("key") == "tag"), None)
    if not tag:
        out.append(R("tag", "FAIL", "lines 里没有 tag"))
    elif tag[1].get("silent"):
        out.append(R("tag", "PASS", f"无口播 silent {tag[1]['silent']}"))
    elif tag[0] not in durs:
        out.append(R("tag", "SKIP", "tag 有口播但缺 wav（complete 已报）"))
    else:
        lead = float(((timing or {}).get("LEAD") or {}).get("tag", 0.08))
        tail = float(((timing or {}).get("TAIL") or {}).get("tag", 0.15))
        wp = os.path.join(vz, tag[0] + ".words.json")
        ws = load(wp) if os.path.exists(wp) else []
        span = (ws[-1]["t1"] - ws[0]["t0"]) if ws else durs[tag[0]]["dur"]  # 与 timeline.py 同口径：首字到末字
        tot = span + lead + tail
        out.append(R("tag", "PASS" if tot <= 3.0 + 1e-9 else "FAIL", f"语音段 {span:.3f}+{lead}+{tail}={tot:.3f} s"))
    return apply_levels("S06-voice", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("--upstream")
    ap.add_argument("--brief")
    ap.add_argument("--timing")
    a = ap.parse_args()
    res = check(a.src, load(a.upstream) if a.upstream else None, load(a.brief) if a.brief else None, load(a.timing) if a.timing else None)
    for r in res:
        print(f"{r['level']:5} {r['id']:16} {r['msg']}")
    print("VERDICT", verdict(res))
