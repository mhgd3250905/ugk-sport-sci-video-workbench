"""Subset fonts to what the page uses -> assets/font.woff2 (Noto Sans SC variable, OFL-1.1) and assets/anton.woff2 (Anton, OFL-1.1).
Usage: python3 make_font.py <NotoSansSC.ttf> <Anton-Regular.ttf>   (re-run after changing lines/*.json or copy in index.html)"""
import glob, os, sys
from fontTools import subset
here = os.path.dirname(os.path.abspath(__file__))
chars = set()
for f in [os.path.join(here, 'index.html'), os.path.join(here, 'episode.json')] + glob.glob(os.path.join(here, 'lines', '*.json')):
    chars |= set(open(f, encoding='utf-8').read())
chars |= set(chr(c) for c in range(0x20, 0x7f)) | set('·“”‘’—…、，。：；！？（）')
for src, out, cs in [(sys.argv[1], 'font.woff2', chars), (sys.argv[2], 'anton.woff2', set(chr(c) for c in range(0x20, 0x7f)) | set('·’—…¥'))]:
    opts = subset.Options(); opts.flavor = 'woff2'; opts.layout_features = ['*']
    fnt = subset.load_font(src, opts)
    s = subset.Subsetter(opts); s.populate(text=''.join(sorted(cs))); s.subset(fnt)
    subset.save_font(fnt, os.path.join(here, 'assets', out), opts)
    print(out, os.path.getsize(os.path.join(here, 'assets', out)))
