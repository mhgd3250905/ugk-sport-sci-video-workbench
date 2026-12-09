#!/usr/bin/env python3
"""S08 shots.json 参考检查器（Hark 2026-12-08 写，给 DS 实现 checks/S08-shots.js 时对照用）。

只读文件、不渲染。用法：
  python ref_check_shots.py <shots.json> <tl-zh.json> <pose-boxes.json> <joints.json> [lines-zh.json]
例：
  python ref_check_shots.py ep05-wrist/shots.json ep05-wrist/tl-zh.json ep05-wrist/pose-boxes.json ep05-wrist/joints.json ep05-wrist/lines-zh.json

每条检查打印 [OK]/[FAIL]/[WARN] id 说明。退出码 1 = 有 FAIL。
pose-boxes.json：{素材id: {frames, step, box:[x0,y0,x1,y1](0..1)}}（工作台 media/index.json + pose.json 合起来就有）。
joints.json：{素材id: [关节名…]}（keypoints 文件里的 joints；promo 素材只有 pose.json hands → supportHand）。
"""
import json, re, sys

FPS = 30
TOL = 1.0 / FPS + 1e-6
PLACES = {  # SHOTS.md §1 预设：中心 x、y、方框边长
    'full': (540, 905, 980), 'close': (540, 905, 1250),
    'left': (300, 905, 560), 'right': (780, 905, 560),
    'top': (540, 760, 700), 'bottom': (540, 1100, 700)}
FIG_HARD = (560, 1290)   # 人物外框超出 = FAIL
FIG_SOFT = (600, 1270)   # 超出 = WARN（字幕区从 1272 起）
EDGE_FADE = 0.2          # 素材 box 贴边（<0.02 或 >0.98）时引擎渐隐 20 %
DERIVED = {'chest': ('leftShoulder', 'rightShoulder', 'leftHip', 'rightHip'),
           'pelvis': ('leftHip', 'rightHip'), 'neck': ('leftShoulder', 'rightShoulder')}
LIMITS = {'title': 10, 'chip': 8, 'section': 16, 'stamp': 5, 'arc-arrow': 6, 'line-arrow': 8, 'muscle': 8}
TEXT_TYPES = ('title', 'chip', 'stamp')   # 计入「同时 ≤2 个文字层」；带 label 的箭头/肌肉也算
FORBIDDEN = '医疗 医学 治疗 疗效 治愈 根治 康复 复健 理疗 缓解 止痛 镇痛 消炎 防伤 预防受伤 防止受伤 避免受伤 诊断 处方 药物 保证有效'.split()
MAIN = ('clip', 'ab-cut', 'compare', 'tiles', 'section', 'app')
OVER = ('title', 'chip', 'stamp', 'ring', 'arc-arrow', 'line-arrow', 'muscle', 'checklist', 'tempo', 'question',
        'view', 'joint-line', 'mark', 'timer')   # 后 4 个是 ⊕ 扩展

res = []
def out(level, cid, msg): res.append((level, cid, msg))

def main():
    shots, tl, boxes, joints = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:5])
    joints = {k: v for k, v in joints.items() if not k.startswith('_')}
    lines = json.load(open(sys.argv[5], encoding='utf-8')) if len(sys.argv) > 5 else []
    text_of = {l['key']: l.get('text', '') for l in lines}
    S, B = tl['scenes'], tl['beats']
    names = shots.get('names', {})

    def T(key, s):
        """时间写法 → 秒。start/end/bN 加减偏移。"""
        m = re.fullmatch(r'(start|end|b(\d+))([+-]\d+(?:\.\d+)?)?', str(s).strip())
        if not m: raise ValueError(f'看不懂的时间 {s!r}')
        if m.group(1) == 'start': t = S[key][0]
        elif m.group(1) == 'end': t = S[key][1]
        else:
            n = int(m.group(2))
            if n >= len(B[key]): raise ValueError(f'{s}: {key} 只有 b0..b{len(B[key]) - 1}')
            t = B[key][n]
        return t + (float(m.group(3)) if m.group(3) else 0.0)

    def srcframes(a): b = boxes[a]; return b['frames'] * (b.get('step') or 1)

    def has_joint(a, j):
        js = joints.get(a, [])
        if isinstance(j, list): return all(has_joint(a, x) for x in j)
        if isinstance(j, dict): j = j.get('joint')
        if not isinstance(j, str): return True   # 0..1 坐标
        return j in js or (j in DERIVED and all(x in js for x in DERIVED[j]))

    def fig_range(asset, pl):
        if asset not in boxes or 'box' not in boxes[asset]: return None
        x, y, s = PLACES[pl.get('place', 'full')]
        s *= pl.get('scale', 1.0); y += pl.get('dy', 0)
        b = boxes[asset]['box']
        top, bot = y + (b[1] - .5) * s, y + (b[3] - .5) * s
        if b[1] < .02: top += EDGE_FADE * s
        if b[3] > .98: bot -= EDGE_FADE * s
        return top, bot

    def nchar(t): return len(re.sub(r'\s', '', t))

    def expand(key, txt):
        def rep(m):
            k = m.group(2) or key
            nm = names.get(k, {})
            v = nm.get(m.group(1)) or nm.get('name')
            if not v: out('FAIL', 'names', f'{key}: {m.group(0)} 在 names 里找不到 {k}')
            return v or m.group(0)
        return re.sub(r'@(name|short)(?::([\w-]+))?', rep, txt)

    for k, nm in names.items():
        if k in text_of and nm.get('name') and nm['name'] not in text_of[k]:
            out('FAIL', 'names', f'names.{k}.name「{nm["name"]}」不在 {k} 的口播里（标准名必须和口播一字不差）')

    keys_seen = set()
    for K in shots['keys']:
        key = K['key']; keys_seen.add(key)
        if key not in S: out('FAIL', 'schema', f'key {key} 不在时间线'); continue
        s0, s1 = S[key]
        mains = K.get('shots', [])
        if not mains: out('FAIL', '覆盖', f'{key}: 没有主镜头'); continue
        # 覆盖：首尾相接
        try:
            spans = [(T(key, sh.get('from', 'start')), T(key, sh.get('to', 'end')), sh) for sh in mains]
        except Exception as e:
            out('FAIL', '时间可解', f'{key}: {e}'); continue
        if abs(spans[0][0] - s0) > TOL: out('FAIL', '覆盖', f'{key}: 第一个主镜头从 {spans[0][0]:.2f} 开始，场景从 {s0:.2f}')
        if abs(spans[-1][1] - s1) > TOL: out('FAIL', '覆盖', f'{key}: 最后一个主镜头到 {spans[-1][1]:.2f}，场景到 {s1:.2f}')
        for (a0, a1, _), (b0, b1, _) in zip(spans, spans[1:]):
            if abs(a1 - b0) > TOL: out('FAIL', '覆盖', f'{key}: 主镜头 {a1:.2f} 和 {b0:.2f} 没接上')
        text_spans = []
        for (f0, f1, sh) in spans:
            ty = sh.get('type')
            if ty not in MAIN: out('FAIL', 'schema', f'{key}: 主镜头类型 {ty} 不在 SHOTS.md'); continue
            if f1 - f0 <= 0: out('FAIL', '时间可解', f'{key}/{ty}: to 不晚于 from')
            assets = [sh.get(x) for x in ('asset', 'assetA', 'assetB', 'wrong', 'right') if sh.get(x)] + [i['asset'] for i in sh.get('items', [])]
            for a in assets:
                if a not in boxes: out('FAIL', '素材与关节', f'{key}: 素材 {a} 不在 media/index.json')
            if ty == 'section' and f1 - f0 > 1.2 + TOL: out('FAIL', 'hold 时长', f'{key}: section {f1 - f0:.2f}s > 1.2s')
            # 播放方式与静止时长
            def check_play(asset, play, a0, a1, tag):
                if not play or asset not in boxes: return
                L = srcframes(asset)
                if play.get('mode') == 'hold':
                    if a1 - a0 > 2.0 + TOL: out('FAIL', 'hold 时长', f'{key}/{tag}: 停帧 {a1 - a0:.2f}s > 2s')
                    if not 0 <= play.get('frame', 0) < L: out('FAIL', '时间可解', f'{key}/{tag}: 帧 {play.get("frame")} 超出 0..{L - 1}')
                if play.get('mode') == 'drive':
                    ks = [(T(key, t), f) for t, f in play['keys']]
                    for (ta, fa), (tb, fb) in zip(ks, ks[1:]):
                        if tb < ta - 1e-6: out('FAIL', '时间可解', f'{key}/{tag}: drive 时间倒退 {ta:.2f}→{tb:.2f}')
                    for t, f in ks:
                        if not 0 <= f < L: out('FAIL', '时间可解', f'{key}/{tag}: drive 帧 {f} 超出 0..{L - 1}')
                        if not s0 - TOL <= t <= s1 + TOL: out('FAIL', '时间可解', f'{key}/{tag}: drive 时间 {t:.2f} 越出场景')
                    # 静止段：首键之前、末键之后、相邻同帧
                    stills = [(a0, max(a0, ks[0][0])), (min(a1, ks[-1][0]), a1)] + [(ta, tb) for (ta, fa), (tb, fb) in zip(ks, ks[1:]) if fa == fb]
                    for x0, x1 in stills:
                        x0, x1 = max(x0, a0), min(x1, a1); d = x1 - x0
                        if d <= 2.0 + TOL: continue
                        if ty != 'compare':
                            out('FAIL', 'hold 时长', f'{key}/{tag}: 画面静止 {d:.2f}s（{x0:.2f}–{x1:.2f}）> 2s'); continue
                        # compare 讲解定格可以停得久，但每 2 s 内要有新叠加出现（EP.03/EP.04 做法）
                        ev = sorted([x0, x1] + [T(key, o['at']) for o in sh.get('overlays', []) if x0 < T(key, o.get('at', 'start')) < x1])
                        gap = max(b - a for a, b in zip(ev, ev[1:]))
                        if gap > 2.0 + TOL: out('FAIL', 'hold 时长', f'{key}/{tag}: 定格 {x0:.2f}–{x1:.2f} 里有 {gap:.2f}s 没有新叠加（compare 定格每 ≤2 s 要来一个新叠加）')
                return play
            if ty == 'clip':
                check_play(sh['asset'], sh.get('play'), f0, f1, 'clip')
            if ty == 'ab-cut':
                cut = T(key, sh['cut'])
                if not f0 + 1.2 - TOL <= cut <= f0 + 2.0 + TOL: out('FAIL', 'hold 时长', f'{key}: A 全景停 {cut - f0:.2f}s，要 1.2–2.0 s')
                pb = sh.get('playB')
                if pb and pb.get('mode') == 'drive':
                    t1, fr1 = T(key, pb['keys'][0][0]), pb['keys'][0][1]
                    if t1 < cut - TOL:
                        out('FAIL', 'ab-cut', f'{key}: B 在切点前 {cut - t1:.2f}s 就开始动，切过去时相位跳（要 A 停起始帧、B 从同一起始帧切入）')
                    elif not 0.1 - TOL <= t1 - cut <= 0.3 + TOL:
                        out('WARN', 'ab-cut', f'{key}: B 切入后 {t1 - cut:.2f}s 才开始动（EP.05 v2.2 是 0.2s）')
                    check_play(sh['assetB'], pb, cut, f1, 'B')
            if ty == 'compare':
                for side in ('wrong', 'right'):
                    a = sh.get(side)
                    if a in boxes and sh.get('wrong') in boxes and boxes[a]['frames'] != boxes[sh['wrong']]['frames']:
                        out('FAIL', 'compare', f'{key}: 错/对帧数不同（{boxes[sh["wrong"]]["frames"]} vs {boxes[a]["frames"]}），不是逐帧对齐的一对')
                    check_play(a, sh.get('play' + side.capitalize()), f0, f1, side)
            # 位置
            pls = []
            if ty == 'clip': pls = [(sh['asset'], sh)]
            if ty == 'ab-cut': pls = [(sh['assetA'], sh.get('placeA', {})), (sh['assetB'], sh.get('placeB', {}))]
            if ty == 'compare': pls = [(sh['wrong'], {'place': 'left', **sh.get('placeWrong', {})}), (sh['right'], {'place': 'right', **sh.get('placeRight', {})})]
            for a, pl in pls:
                r = fig_range(a, pl)
                if r:
                    top, bot = r
                    if top < FIG_HARD[0] or bot > FIG_HARD[1]: out('FAIL', '位置', f'{key}/{a}: 人物 y {top:.0f}–{bot:.0f} 超出 {FIG_HARD}')
                    elif top < FIG_SOFT[0] - 1 or bot > FIG_SOFT[1] + 1: out('WARN', '位置', f'{key}/{a}: 人物 y {top:.0f}–{bot:.0f} 超出 600–1270，contact sheet 重点看')
            # 叠加层
            for o in sh.get('overlays', []):
                oty = o.get('type')
                if oty not in OVER: out('FAIL', 'schema', f'{key}: 叠加类型 {oty} 不在 SHOTS.md'); continue
                try:
                    at = T(key, o.get('at', 'start')); un = T(key, o['until']) if 'until' in o else f1
                except Exception as e:
                    out('FAIL', '时间可解', f'{key}/{oty}: {e}'); continue
                if at < f0 - TOL: out('FAIL', '时间可解', f'{key}/{oty}「{o.get("text", o.get("label", ""))}」at {at:.2f} 早于所在主镜头 {f0:.2f}')
                if un > f1 + TOL: out('FAIL', '时间可解', f'{key}/{oty} until {un:.2f} 晚于所在主镜头 {f1:.2f}')
                if un <= at: out('FAIL', '时间可解', f'{key}/{oty} until 不晚于 at')
                # 关节
                target = {'A': sh.get('assetA'), 'B': sh.get('assetB'), 'wrong': sh.get('wrong'), 'right': sh.get('right')}.get(o.get('on'), sh.get('asset') or sh.get('assetB'))
                for jf in ('joint', 'from', 'to'):
                    if jf in o and target and (isinstance(o[jf], (str, dict)) or (isinstance(o[jf], list) and o[jf] and isinstance(o[jf][0], str))):
                        if not has_joint(target, o[jf]): out('FAIL', '素材与关节', f'{key}/{oty}: {target} 的 keypoints 里没有 {o[jf]}')
                if oty == 'arc-arrow' and 'path' in o and target and not has_joint(target, o['path']['joint']):
                    out('FAIL', '素材与关节', f'{key}/arc-arrow: {target} 没有 path 关节 {o["path"]["joint"]}')
                # 文字
                txt = o.get('text') or o.get('label') or ''
                if txt:
                    txt = expand(key, txt)
                    lim = LIMITS['section'] if o.get('pos') == 'section' else LIMITS.get(oty)
                    if lim and nchar(txt) > lim: out('FAIL', '文字长度', f'{key}/{oty}「{txt}」{nchar(txt)} 字 > {lim}')
                    for w in FORBIDDEN:
                        if w in txt: out('FAIL', '禁词', f'{key}: 「{txt}」含禁词 {w}')
                    counted = oty in TEXT_TYPES or oty in ('arc-arrow', 'line-arrow', 'muscle')
                    if counted and o.get('pos') != 'section':
                        text_spans.append((at, un, o.get('on', '') if ty == 'compare' else '', txt))
            for it in sh.get('items', []):
                if it.get('label'): expand(key, it['label'])
        # 同时文字层 ≤2（compare 每半边各算）
        for side in sorted({x[2] for x in text_spans}):
            ev = sorted({x[0] for x in text_spans if x[2] == side})
            for t in ev:
                live = [x[3] for x in text_spans if x[2] == side and x[0] <= t + 1e-6 < x[1]]
                if len(live) > 2: out('FAIL', '文字层', f'{key}{"/" + side if side else ""} @ {t:.2f}s 同时 {len(live)} 个文字层：{live}')
    for k in ([] if shots.get('_partial') else S):
        if k != 'tag' and k not in keys_seen: out('FAIL', '覆盖', f'时间线里的 {k} 没有写镜头')

if __name__ == '__main__':
    main()
    for lv, cid, msg in res: print(f'[{lv}] {cid}: {msg}')
    nf = sum(1 for r in res if r[0] == 'FAIL')
    print(f'--- {nf} FAIL, {sum(1 for r in res if r[0] == "WARN")} WARN')
    sys.exit(1 if nf else 0)
