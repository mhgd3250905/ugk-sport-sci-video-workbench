"""S11+S12 参考检查器：成片 mp4 客观可测的项（S11-mix §9.1、S12-qc §9.1）。
用法：python ref_check_output.py out.mp4 --tl tl-zh.json [--lines lines/zh.json]
只读、轻量：一次 ffprobe（-count_packets）+ 一次 ffmpeg ebur128（-vn 只解音频）+ 读 mp4 顶层 box。
ffprobe/ffmpeg 一次只跑一个。
"""
import json, re, struct, subprocess, argparse
from common import BANNED, BBOY, R, load, verdict, apply_levels

FPS = 30
BANNED_ZH = BANNED + BBOY  # S12 卡 banned-zh 表含 横叉/一字马


def probe(mp4):
    cmd = ["ffprobe", "-v", "error", "-count_packets", "-show_entries",
           "stream=codec_type,codec_name,profile,width,height,r_frame_rate,nb_read_packets,duration,sample_rate,channels,bit_rate"
           ":format=duration,size", "-of", "json", mp4]
    return json.loads(subprocess.run(cmd, capture_output=True, text=True, check=True).stdout)


def ebur(mp4):
    p = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-vn", "-i", mp4, "-af", "ebur128=peak=true", "-f", "null", "-"],
                       capture_output=True, text=True)
    tail = p.stderr[p.stderr.rfind("Summary:"):]
    i = re.search(r"I:\s*(-?[\d.]+|-inf)\s*LUFS", tail)
    pk = re.search(r"Peak:\s*(-?[\d.]+|-inf)\s*dBFS", tail)
    f = lambda m: float(m.group(1)) if m and m.group(1) != "-inf" else None
    return f(i), f(pk)


def top_boxes(mp4):
    """mp4 顶层 box 顺序（读头，不解码）。"""
    names = []
    with open(mp4, "rb") as fh:
        fh.seek(0, 2)
        end = fh.tell()
        pos = 0
        while pos + 8 <= end and len(names) < 64:
            fh.seek(pos)
            size, typ = struct.unpack(">I4s", fh.read(8))
            if size == 1:
                size = struct.unpack(">Q", fh.read(8))[0]
            elif size == 0:
                size = end - pos
            names.append(typ.decode("latin-1"))
            if size < 8:
                break
            pos += size
    return names


def check(mp4, tl, lines=None, measured=None):
    """measured 可传入事先量好的 {probe, I, TP, boxes}（测试用）；否则现量。"""
    m = measured or {}
    pr = m.get("probe") or probe(mp4)
    I, TP = (m["I"], m["TP"]) if "I" in m else ebur(mp4)
    boxes = m.get("boxes") or top_boxes(mp4)
    v = next((s for s in pr["streams"] if s["codec_type"] == "video"), {})
    a = next((s for s in pr["streams"] if s["codec_type"] == "audio"), {})
    fdur = float(pr["format"].get("duration", 0))
    tdur = float(tl.get("duration", 0))
    out = []

    ok = v.get("width") == 1080 and v.get("height") == 1920 and v.get("r_frame_rate") == "30/1"
    out.append(R("resolution", "PASS" if ok else "FAIL", f"{v.get('width')}×{v.get('height')} {v.get('r_frame_rate')}"))

    pk, exp = int(v.get("nb_read_packets", -1)), round(tdur * FPS)
    out.append(R("frames", "PASS" if pk == exp else "FAIL", f"视频包 {pk}，应 {exp}"))
    out.append(R("duration", "PASS" if abs(fdur - tdur) <= 0.1 else "FAIL", f"mp4 {fdur:.3f} / tl {tdur:.3f}"))

    vd, ad = float(v.get("duration", 0) or 0), float(a.get("duration", 0) or 0)
    out.append(R("av-length", "PASS" if a and abs(vd - ad) <= 0.1 else "FAIL", f"视频 {vd:.3f} / 音频 {ad:.3f}"))

    out.append(R("loudness", "PASS" if I is not None and abs(I - (-14.0)) <= 0.5 + 1e-9 else "FAIL", f"I {I} LUFS"))
    out.append(R("true-peak", "PASS" if TP is not None and TP <= -1.0 else "FAIL", f"Peak {TP} dBTP"))

    br = int(a.get("bit_rate", 0) or 0)
    ok = (a.get("codec_name") == "aac" and a.get("profile") == "LC" and str(a.get("sample_rate")) == "48000"
          and a.get("channels") == 2 and 180000 <= br <= 200000)
    out.append(R("audio-format", "PASS" if ok else "FAIL",
                 f"{a.get('codec_name')} {a.get('profile')} {a.get('sample_rate')} Hz {a.get('channels')}ch {br // 1000} kb/s"))

    fs = "moov" in boxes and "mdat" in boxes and boxes.index("moov") < boxes.index("mdat")
    out.append(R("faststart", "PASS" if fs else "FAIL", " ".join(boxes[:6])))

    tag = (tl.get("scenes") or {}).get("tag")
    ln = (tag[1] - tag[0]) if tag else 0
    out.append(R("tag", "PASS" if 0 < ln <= 3.0 + 1e-9 else "FAIL", f"tag {ln:.3f} s"))
    out.append(R("total", "PASS" if 0 < fdur <= 90.0 else "FAIL", f"{fdur:.3f} s"))

    if lines is not None:
        txt = "\n".join(str(l.get("text", "")) for l in lines)
        hit = [w for w in BANNED_ZH if w in txt]
        out.append(R("banned-zh", "FAIL" if hit else "PASS", str(hit) if hit else ""))
    else:
        out.append(R("banned-zh", "SKIP", "无 lines"))
    return apply_levels("S12-qc", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("mp4")
    ap.add_argument("--tl", required=True)
    ap.add_argument("--lines")
    x = ap.parse_args()
    res = check(x.mp4, load(x.tl), load(x.lines) if x.lines else None)
    for r in res:
        print(f"{r['level']:5} {r['id']:13} {r['msg']}")
    print("VERDICT", verdict(res))
