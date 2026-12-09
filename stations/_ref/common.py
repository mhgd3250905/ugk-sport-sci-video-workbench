"""参考检查器公共部分（Hark 维护）。JS 检查器必须与这里逐条结果一致。"""
import re, json

BANNED = ("医疗 医学 治疗 疗效 治愈 根治 康复 复健 理疗 缓解 止痛 镇痛 消炎 防伤 预防受伤 防止受伤 避免受伤 "
          "预防损伤 修复损伤 诊断 处方 药物 保证有效 包治").split()
BBOY = ["横叉", "一字马"]
PUNCT = re.compile(r"[\s\u3000-\u303f\uff00-\uffef,.!?;:'\"()\[\]{}<>/\\@#$%&*+=~`_\-—…·、|^]")


def count(text):
    """计数同 check_copy：汉字 1、英文词或数字串 1、标点和 | ^ 不计。"""
    t = str(text or "")
    return len(re.findall(r"[\u4e00-\u9fff]", t)) + len(re.findall(r"[A-Za-z0-9]+", t))


def strip(text):
    """去标点、去 | ^、去空白。"""
    return PUNCT.sub("", str(text or ""))


def R(cid, level, msg=""):
    return {"id": cid, "level": level, "msg": msg}


def load(path):
    with open(path, encoding="utf-8") as f:
        return json.load(f)


def verdict(results):
    lv = [r["level"] for r in results]
    return "FAIL" if "FAIL" in lv else ("WARN" if "WARN" in lv else "PASS")


import os
_LV = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "LEVELS.json"), encoding="utf-8"))


def apply_levels(station, results):
    """soft 里的检查：FAIL 降为 WARN（开哥 2026-12-08：主观的不挡流程）。"""
    soft = set(_LV.get(station, {}).get("soft", []))
    return [dict(r, level="WARN") if r["id"] in soft and r["level"] == "FAIL" else r for r in results]
