"""Apply the EN template changes to a copied index.html (src-en/index.html), then per-episode string swaps from a JSON list
[[old, new, count?], ...]. Every pattern must match (count defaults to 1) or the script stops. Usage: en_template.py <index.html> <swaps.json>"""
import json, re, sys
p, sw = sys.argv[1], sys.argv[2]
s = open(p, encoding='utf-8').read()

def rep(old, new, n=1, regex=False):
    global s
    k = len(re.findall(old, s)) if regex else s.count(old)
    if k != n: raise SystemExit(f'pattern x{k} (want {n}): {old[:90]!r}')
    s = re.sub(old, new, s) if regex else s.replace(old, new)

# fonts: Latin Montserrat (OFL) under the same family name, so every font(...) call picks it up
rep('@font-face{font-family:"WP";src:url("assets/font.woff2") format("woff2");font-weight:100 900;}',
    '@font-face{font-family:"WP";src:url("assets/font-en-reg.woff2") format("woff2");font-weight:100 550;}\n'
    '@font-face{font-family:"WP";src:url("assets/font-en-bold.woff2") format("woff2");font-weight:551 900;}')
# timeline per language (render.mjs passes ?lang=)
rep("fetch('assets/tl-zh.json')", "fetch('assets/tl-' + (qs.get('lang') || 'en') + '.json')")
# header: episode title fits inside the viewfinder
rep("ctx.font = '700 34px WP'; ctx.letterSpacing = '2px';\n  const tw = ctx.measureText(EP.title).width;",
    "ctx.font = '700 34px WP'; ctx.letterSpacing = '1px';\n  { let fs = 34; while (ctx.measureText(EP.title).width > 770 && fs > 22) { fs -= 1; ctx.font = '700 ' + fs + 'px WP'; } }   // EN: fit\n  const tw = ctx.measureText(EP.title).width;")
# chips: EN words are wider -> shrink to <= 900 px and slide inside x 24..940 (right 140 px = platform UI)
rep(r"(function chip\(str, x, y, color, t0, t, \{ size = (\d+), alpha = 1, fill = [.\d]+ \} = \{\}\) \{[^\n]*\n)",
    r"\1  ctx.save(); ctx.font = font(size, 900); ctx.letterSpacing = '2px'; while (ctx.measureText(str).width + size * 1.2 > 900 && size > 24) { size -= 2; ctx.font = font(size, 900); }\n"
    r"  { const hw = (ctx.measureText(str).width + size * 1.2) / 2; x = Math.min(940 - hw, Math.max(24 + hw, x)); } ctx.restore();   // EN: fit + keep clear of the right UI column\n", regex=True)
rep("ctx.translate(x, y); ctx.scale(k, k);\n  ctx.font = font(size, 900); ctx.letterSpacing = '4px';", "ctx.translate(x, y); ctx.scale(k, k);\n  ctx.font = font(size, 900); ctx.letterSpacing = '2px';")
# captions: EN = one line up to 80 px, else two balanced lines (<= 68 px) kept above y 1520 (bottom 400 px = platform UI)
CAPLAYOUT = """
function capLayout(str) {   // EN: one line (80 -> 64 px), else two balanced lines (68 -> 44 px)
  ctx.save(); ctx.letterSpacing = '1px'; let s = 80; ctx.font = font(s);
  while (ctx.measureText(str).width > MAXW && s > 64) { s -= 2; ctx.font = font(s); }
  if (ctx.measureText(str).width <= MAXW || !str.includes(' ')) { ctx.restore(); return { lines: [str], s }; }
  const ws = str.split(' '); let best = null; ctx.font = font(68);
  for (let i = 1; i < ws.length; i++) { const a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), w = Math.max(ctx.measureText(a).width, ctx.measureText(b).width), m = w * (/[,.?!:;]$/.test(a) ? .7 : 1); if (!best || m < best.m) best = { a, b, m, w }; }
  s = 68; while (best.w * s / 68 > MAXW && s > 44) s -= 2;
  ctx.restore(); return { lines: [best.a, best.b], s };
}
"""
if 'function captions(t) {\n' in s and "ls: 4, glow: hot ? 20 : 0 });" in s:
    old = s[s.index('function captions(t) {\n'):]; old = old[:old.index('\n}\n') + 3]
    new = CAPLAYOUT + """function captions(t) {
  for (const [raw, a, b] of TL.subs) {
    if (t < a || t > b + .12) continue;
    const out = 1 - prog(t, b, b + .12);
    const str = raw.replace(/[，。,.：:；;、…]+$/u, '');
    const hot = HOT.test(str), { lines, s } = capLayout(str);
    const ys = lines.length === 1 ? [CAP_Y] : [CAP_Y - 6, CAP_Y - 6 + Math.round(s * 1.14)];
    const top = ys[0] - s * 1.35, bot = ys[ys.length - 1] + s * .45;
    ctx.save(); ctx.globalAlpha = .6 * out * clamp((t - a) / .08);
    const bg = ctx.createLinearGradient(0, top, 0, bot);
    bg.addColorStop(0, 'rgba(6,7,8,0)'); bg.addColorStop(.3, 'rgba(6,7,8,0.9)'); bg.addColorStop(1, 'rgba(6,7,8,0.9)');
    ctx.fillStyle = bg; ctx.fillRect(0, top, W, bot - top); ctx.restore();
    lines.forEach((ln, k) => slam(ln, CX, ys[k], a + k * .04, t, { size: s, maxW: MAXW, color: hot ? C.coral : C.white, alpha: out, ls: 1, glow: hot ? 20 : 0 }));
  }
}
"""
    s = s.replace(old, new)
else:
    print('NOTE: captions() not the dark template -> patch per episode')
# app tag credit line out of the bottom 400 px
rep("label(EP.credit, CX, 1530,", "label(EP.credit, CX, 1262,")
open(p, 'w', encoding='utf-8').write(s)
for item in json.load(open(sw, encoding='utf-8')):
    rep(item[0], item[1], item[2] if len(item) > 2 else 1)
open(p, 'w', encoding='utf-8').write(s)
left = sorted(set(re.findall(r"'[^'\n]*[\u4e00-\u9fff][^'\n]*'", s)))
print('ok; quoted CJK strings left:', left)
