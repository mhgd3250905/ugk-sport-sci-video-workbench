"""口播自检（阶段 2 文案 / 阶段 5 配音前必跑）。纯文本检查，不联网、不渲染，Windows/Linux 都能跑。

用法：
  python tools/check_copy.py src/lines/zh.json            # 检查定稿 JSON（每句 key/text，| 字幕切点，^ 画面节拍）
  python tools/check_copy.py script-v3-lines.md           # 检查 Markdown 稿（每行「1. 口播句」）
  python tools/check_copy.py src/lines/zh.json --max-sec 90 --cps 5 --tag 3

输出：每句字数 / 估算秒数 / 禁词 / 风格警告，最后一行 PASS 或 FAIL（FAIL 时退出码 1）。
- 计数规则：汉字 1 个 = 1 字；英文单词或一串数字 = 1 字（如 Air Flare = 2，0.69 = 1）；标点不计。
- 时长估算：口播秒 = 字数 / CPS（默认 5 字/秒，EP.02 v3 397 字 ≈ 87 s 实测）；总长 = 口播 + 每句停顿 0.35 s + 片尾 Tag。
- 预算：总长 ≤ --max-sec（默认 90）；全稿字数 ≤ 410（≈90 s 的经验上限）。
"""
import argparse, json, re, sys

BANNED = [  # 硬禁词：出现即 FAIL（医疗/疗效类，平台审核 + 开哥规定；「康复」改「恢复/恢复期」）
    '医疗', '医学', '治疗', '疗效', '治愈', '根治', '康复', '复健', '理疗', '缓解', '止痛', '镇痛', '消炎',
    '防伤', '预防受伤', '防止受伤', '避免受伤', '预防损伤', '修复损伤', '诊断', '处方', '药物', '保证有效', '包治',
]
WARN = {  # 软警告：不一定错，但要人工确认
    '横叉': 'bboy 语境说「开胯」，不说横叉/一字马',
    '一字马': 'bboy 语境说「开胯」，不说横叉/一字马',
    '研究表明': '研究/引用段最先删；保留时必须有出处且数字核实',
    '据统计': '同上：数字必须有出处',
    '众所周知': '套话，删',
    '值得注意的是': '书面腔，删或改口语',
    '总而言之': '书面腔，删',
    '综上': '书面腔，删',
    '进化': '夸张修辞（AG 稿踩过「进化成」），确认开哥是否接受',
    '秒懂': '营销腔',
    '拉满': '营销腔',
    '吃饱': '比喻含糊（AG 稿「它一直没吃饱」被嫌莫名其妙）',
    '叫醒': '比喻含糊，能直说就直说',
    '往左': '动作名必须用标准名；往左/往右/往前只当方向提示',
    '往右': '同上',
    '——': '破折号读出来不自然，改逗号或拆句',
    '！': '感叹号多了显得喊，确认',
}

def count(s):
    s = s.replace('|', '').replace('^', '')
    han = len(re.findall(r'[\u4e00-\u9fff]', s))
    latin = len(re.findall(r'[A-Za-z]+(?:[\'’-][A-Za-z]+)*|\d+(?:\.\d+)?', s))
    return han + latin

def load(path):
    if path.endswith('.json'):
        return [(l['key'], l.get('text', ''), l.get('silent')) for l in json.load(open(path, encoding='utf-8'))]
    out = []
    for ln in open(path, encoding='utf-8'):
        m = re.match(r'\s*(\d+)[.、)]\s*(.+)', ln)
        if m: out.append((f'L{m.group(1)}', m.group(2).strip(), None))
    return out

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('path'); ap.add_argument('--cps', type=float, default=5.0)
    ap.add_argument('--max-sec', type=float, default=90); ap.add_argument('--tag', type=float, default=3.0)
    ap.add_argument('--max-chars', type=int, default=410); ap.add_argument('--pause', type=float, default=0.35)
    a = ap.parse_args(); lines = load(a.path); fail = False; total = 0; spoken = 0; nlines = 0
    print(f'{"key":<8}{"字数":>5}{"秒":>7}  问题')
    for key, text, silent in lines:
        if silent: print(f'{key:<8}{"-":>5}{silent:>7.1f}  （静音场景）'); continue
        n = count(text); total += n; nlines += 1; sec = n / a.cps; spoken += sec; probs = []
        for w in BANNED:
            if w in text: probs.append(f'禁词「{w}」'); fail = True
        for w, why in WARN.items():
            if w in text: probs.append(f'注意「{w}」：{why}')
        if re.search(r'\d', text): probs.append('含数字：确认有出处且核实过')
        if n > 45: probs.append(f'单句 {n} 字偏长（>45），听感容易绕，考虑拆句')
        print(f'{key:<8}{n:>5}{sec:>7.1f}  ' + ('；'.join(probs) or 'ok'))
    est = spoken + nlines * a.pause + a.tag
    print(f'\n合计 {total} 字，口播 ≈ {spoken:.1f} s，加停顿与 Tag 估算总长 ≈ {est:.1f} s（上限 {a.max_sec:.0f} s，字数上限 {a.max_chars}）')
    if total > a.max_chars: print(f'超字数 {total - a.max_chars} 字：先删研究/引用段'); fail = True
    if est > a.max_sec: print(f'估算超时 {est - a.max_sec:.1f} s'); fail = True
    print('FAIL' if fail else 'PASS'); sys.exit(1 if fail else 0)

if __name__ == '__main__':
    main()
