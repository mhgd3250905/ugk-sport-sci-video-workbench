"""Narration (edge-tts zh-CN-YunjianNeural, same voice/settings as the wrist bboy v3 zh cut) with edge-tts: one audio file per line of lines/<lang>.json.
Usage: python voice.py   (sandbox: PYTHONPATH=/workspace/work/pylib env -u HTTPS_PROXY python3 voice.py) <lang> [voice] [rate] [pitch]
Writes voice/<lang>/NN-<key>.mp3 plus NN-<key>.words.json (edge-tts word timings, used for caption timing).
To use real recordings instead, see README: drop NN-<key>.<wav|mp3|m4a> files in voice/<lang>/ and delete the
.mp3/.words.json placeholders; timeline.py measures whatever is there.
"""
import asyncio, json, os, sys
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
DEF = {'zh': ('zh-CN-YunjianNeural', '+6%', '-2Hz'), 'en': ('en-US-AndrewNeural', '+4%', '+0Hz')}   # v3 tried +12% (75.7 s), kept +6% (78.7 s)


async def synth(text, voice, rate, pitch, path):
    for _ in range(4):
        try:
            com = edge_tts.Communicate(text, voice, rate=rate, pitch=pitch, boundary='WordBoundary')
            words = []
            with open(path, 'wb') as f:
                async for ch in com.stream():
                    if ch['type'] == 'audio':
                        f.write(ch['data'])
                    elif ch['type'] == 'WordBoundary':
                        words.append({'text': ch['text'], 't0': ch['offset'] / 1e7, 't1': (ch['offset'] + ch['duration']) / 1e7})
            return words
        except Exception as e:
            print('retry', e); await asyncio.sleep(2)
    raise SystemExit('edge-tts failed')


async def main(lang, voice, rate, pitch):
    d = os.path.join(HERE, 'voice', lang); os.makedirs(d, exist_ok=True)
    for i, ln in enumerate(json.load(open(os.path.join(HERE, 'lines', f'{lang}.json')))):
        if ln.get('silent'):   # EP.05: silent end tag (no narration, music only)
            continue
        spoken = ln['text'].replace('|', '').replace('^', '')
        base = os.path.join(d, f'{i:02d}-{ln["key"]}')
        words = await synth(spoken, voice, ln.get('rate', rate), pitch, base + '.mp3')   # per-line rate override (tag line must fit 3 s)
        json.dump(words, open(base + '.words.json', 'w'), ensure_ascii=False)
        print(lang, ln['key'], len(words), 'words')


if __name__ == '__main__':
    lang = sys.argv[1]
    v, r, p = DEF[lang]
    a = sys.argv[2:] + [None] * 3
    asyncio.run(main(lang, a[0] or v, a[1] or r, a[2] or p))
