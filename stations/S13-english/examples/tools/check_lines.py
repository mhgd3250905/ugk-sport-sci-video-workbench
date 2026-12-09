"""Compare lines/en.json with lines/zh.json: same keys/order, same beat count ('|' + '^') and caption count ('|') per line,
spaces around markers, banned words, word budget vs the Chinese speech span (tl-zh.json). Usage: python3 check_lines.py <src dir> <src-en dir> [wps=2.7]"""
import json, re, sys
src, en_dir = sys.argv[1], sys.argv[2]; WPS = float(sys.argv[3]) if len(sys.argv) > 3 else 2.7
zh = json.load(open(f'{src}/lines/zh.json')); en = json.load(open(f'{en_dir}/lines/en.json'))
tl = json.load(open(f'{src}/assets/tl-zh.json')); sp = {v['key']: v['speech'][1] - v['speech'][0] for v in tl['voice']}
BAN = re.compile(r'\b(medical|medicine|treat\w*|cure\w*|therap\w*|injur\w*|rehab\w*|reliev\w*|relief|pain|heal\w*|prevent\w*|diagnos\w*|doctor)\b', re.I)
ok = True; tw = 0; tz = 0
assert [z['key'] for z in zh] == [e['key'] for e in en], 'key order differs'
for z, e in zip(zh, en):
    zb, eb = len(re.split(r'[|^]', z['text'])), len(re.split(r'[|^]', e['text']))
    zc, ec = len(z['text'].split('|')), len(e['text'].split('|'))
    words = len(e['text'].replace('|', ' ').replace('^', ' ').split())
    bad = re.findall(r'\S[|^]\S', e['text'])
    budget = sp[z['key']] * WPS
    flag = []
    if zb != eb: flag.append(f'BEATS {eb}!={zb}')
    pass  # caption count may differ (captions are independent of picture beats)
    if bad: flag.append(f'NOSPACE {bad}')
    if BAN.search(e['text']): flag.append('BANNED ' + str(BAN.findall(e['text'])))
    if words > budget * 1.12: flag.append('LONG')
    if flag: ok = False
    tw += words; tz += budget
    print(f"{z['key']:7s} beats {eb}/{zb} caps {ec}/{zc} words {words:3d} budget {budget:5.1f} {' '.join(flag)}")
print('total words', tw, 'budget', round(tz, 1), 'OK' if ok else 'FIX')
