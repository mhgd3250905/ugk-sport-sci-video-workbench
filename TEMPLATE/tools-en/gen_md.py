"""script-en-v1-lines.md: narration zh -> en table, on-screen text table (from en-swaps.json + extra rows), review notes.
Usage: gen_md.py <episode dir> <header line> <extra.json: {"rows": [[zh, en], ...], "notes": [..]}>"""
import json, re, sys
d, head, extra = sys.argv[1], sys.argv[2], json.load(open(sys.argv[3]))
zh = json.load(open(f'{d}/src/lines/zh.json')); en = json.load(open(f'{d}/src-en/lines/en.json')); sw = json.load(open(f'{d}/src-en/en-swaps.json'))
esc = lambda s: s.replace('|', '\\|')
o = [head, "Voice: edge-tts en-US-AndrewNeural +4% +0Hz (tag +22%), tighten.py 0.26. Markers: `|` caption cut, `^` picture beat (each line keeps the zh beat count, so overlays land on the same idea; caption cuts may differ).",
     "", "## Narration (zh → en)", "", "| key | 中文 | English |", "|---|---|---|"]
o += [f"| {z['key']} | {esc(z['text'])} | {esc(e['text'])} |" for z, e in zip(zh, en)]
o += ["", "## On-screen text", "", "| 中文 | English |", "|---|---|"]
skip = {'center', 'middle', 'left', 'right', 'alphabetic'}
for a, b, *_ in sw:
    za = re.findall(r"'([^'\n]*[\u4e00-\u9fff][^'\n]*)'", a)
    if not za: continue
    eb = [x or y for x, y in re.findall(r"'([^'\n]*)'|\"([^\"\n]*)\"", b)]
    eb = [x for x in eb if re.search('[A-Za-z?!✓→=]', x) and not re.search(r'\d+px|rgba|^#', x) and x not in skip]
    o.append(f"| {esc(' / '.join(za))} | {esc(' / '.join(eb))} |")
o += [f"| {esc(a)} | {esc(b)} |" for a, b in extra.get('rows', [])]
o += ["", "## Review notes (strict native-editor pass)"] + [f"- {n}" for n in extra.get('notes', [])]
open(f'{d}/script-en-v1-lines.md', 'w').write('\n'.join(o) + '\n'); print('wrote', f'{d}/script-en-v1-lines.md')
