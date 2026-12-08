"""EN cut fonts: Montserrat Bold/Regular (OFL-1.1, /opt/deckbuild/fonts) -> <src>/assets/font-en-bold.woff2, font-en-reg.woff2 (Latin subset).
Usage: python3 make_font_en.py <episode src-en dir>"""
import os, sys
from fontTools import subset
d = sys.argv[1]
cs = set(chr(c) for c in range(0x20, 0x7f)) | set('·“”‘’—–…×→←↑↓↘✓✗▶%°€$')
for src, out in [('/opt/deckbuild/fonts/Montserrat-Bold.ttf', 'font-en-bold.woff2'), ('/opt/deckbuild/fonts/Montserrat-Regular.ttf', 'font-en-reg.woff2')]:
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']
    f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(text=''.join(sorted(cs))); s.subset(f)
    subset.save_font(f, os.path.join(d, 'assets', out), o); print(out, os.path.getsize(os.path.join(d, 'assets', out)))
