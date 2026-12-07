"""Contact sheet of rendered keyframes. Usage: python sheet.py <dir> <out.jpg> <t1,t2,...> [cols=4]"""
import sys
from PIL import Image, ImageDraw
d, out, ts = sys.argv[1], sys.argv[2], sys.argv[3].split(',')
cols = int(sys.argv[4]) if len(sys.argv) > 4 else 4
W, H = 480, 853; rows = (len(ts) + cols - 1) // cols
sh = Image.new('RGB', (W * cols, H * rows), (40, 40, 40)); dr = ImageDraw.Draw(sh)
for k, t in enumerate(ts):
    im = Image.open(f'{d}/t{float(t):.2f}.jpg').resize((W, H), Image.LANCZOS); x, y = (k % cols) * W, (k // cols) * H
    sh.paste(im, (x, y)); dr.rectangle([x, y, x + W - 1, y + H - 1], outline=(70, 70, 70)); dr.text((x + 8, y + H - 18), f'{float(t):.1f}s', fill=(255, 255, 0))
sh.save(out, quality=88); print(out, sh.size)
