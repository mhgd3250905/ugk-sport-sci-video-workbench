"""v3.1: re-voice only the given line keys (same voice/rate/pitch as voice.py) straight into voice/<lang>-raw/, then run tighten.py.
Usage: python voice_some.py zh hook effect   (only these keys; then: python tighten.py zh 0.26)"""
import asyncio, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from voice import synth, DEF, HERE
lang, keys = sys.argv[1], sys.argv[2:]
v, r, p = DEF[lang]
async def main():
    d = os.path.join(HERE, 'voice', lang + '-raw')
    for i, ln in enumerate(json.load(open(os.path.join(HERE, 'lines', f'{lang}.json')))):
        if ln['key'] not in keys: continue
        base = os.path.join(d, f'{i:02d}-{ln["key"]}')
        words = await synth(ln['text'].replace('|', '').replace('^', ''), v, ln.get('rate', r), p, base + '.mp3')
        json.dump(words, open(base + '.words.json', 'w'), ensure_ascii=False); print(ln['key'], len(words), 'words')
asyncio.run(main())
