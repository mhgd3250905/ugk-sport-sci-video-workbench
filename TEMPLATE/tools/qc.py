"""成片质检（阶段 12），跨平台。输出一份 Markdown 质检报告 + 6 帧拼图，任何一项不过 = FAIL（退出码 1）。

用法（在 src/ 或 src-en/ 下）：python ../../TEMPLATE/tools/qc.py ../out/<name>.mp4 --lang zh
检查项：
  1 分辨率 1080×1920、30 fps；2 视频帧数 = 时间线 duration×30；3 文件时长与时间线差 ≤ 0.1 s，音频与视频等长（差 ≤ 0.1 s）；
  4 响度 -14 LUFS ±1（ebur128），真峰 ≤ -1.0 dBTP；5 片尾 tag 场景 ≤ 3 s；6 总长 ≤ 90 s；
  7 禁词：lines/<lang>.json + episode.json + index.html 去掉注释后的文字；8 抽 6 帧拼图（6%/22%/42%/62%/82%/98.5%）供人眼看。
报告写到 ../out/check/<name>-qc.md，拼图 ../out/check/<name>-6frames.jpg。
"""
import argparse, json, os, re, subprocess, sys, tempfile
from PIL import Image, ImageDraw

BAN_ZH = ['医疗', '医学', '治疗', '疗效', '治愈', '根治', '康复', '复健', '理疗', '缓解', '止痛', '镇痛', '消炎', '防伤', '预防受伤', '防止受伤', '避免受伤', '诊断', '处方', '药物']
BAN_EN = r'\b(medical|medicine|treat(?:ment|s|ing)?|cure[sd]?|therap\w*|injur\w*|rehab\w*|reliev\w*|relief|pain\w*|heal\w*|prevent\w*|diagnos\w*)\b'

def probe(m):
    return json.loads(subprocess.check_output(['ffprobe', '-v', 'error', '-count_packets', '-show_entries',
        'stream=codec_type,width,height,r_frame_rate,nb_read_packets,duration:format=duration,size', '-of', 'json', m]))

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('mp4'); ap.add_argument('--lang', default='zh'); a = ap.parse_args()
    name = os.path.splitext(os.path.basename(a.mp4))[0]; chk = os.path.join(os.path.dirname(a.mp4), 'check'); os.makedirs(chk, exist_ok=True)
    tl = json.load(open(f'assets/tl-{a.lang}.json', encoding='utf-8')); want = round(tl['duration'] * 30)
    pr = probe(a.mp4); v = [s for s in pr['streams'] if s['codec_type'] == 'video'][0]; au = [s for s in pr['streams'] if s['codec_type'] == 'audio']
    fdur = float(pr['format']['duration']); rows = []
    def row(item, val, ok): rows.append((item, val, 'OK' if ok else '**FAIL**'))
    row('分辨率/帧率', f"{v['width']}×{v['height']} {v['r_frame_rate']}", v['width'] == 1080 and v['height'] == 1920 and v['r_frame_rate'] == '30/1')
    row('帧数', f"{v['nb_read_packets']}（时间线 {want}）", int(v['nb_read_packets']) == want)
    row('时长', f'{fdur:.3f} s（时间线 {tl["duration"]} s）', abs(fdur - tl['duration']) <= 0.1)
    adur = float(au[0].get('duration', 0)) if au else 0
    row('音频', f'{adur:.3f} s', bool(au) and abs(adur - tl['duration']) <= 0.1)
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', a.mp4, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr
    summ = err[err.rfind('Summary:'):]
    I = float(re.search(r'I:\s+(-?[\d.]+) LUFS', summ).group(1)); P = float(re.search(r'Peak:\s+(-?[\d.]+) dBFS', summ).group(1))
    row('响度', f'{I} LUFS', abs(I + 14) <= 1.0); row('真峰', f'{P} dBTP', P <= -1.0)
    tag = tl['scenes'].get('tag'); tlen = tag[1] - tag[0] if tag else 0
    row('片尾 Tag', f'{tlen:.2f} s', 0 < tlen <= 3.0); row('总长 ≤ 90 s', f'{fdur:.2f} s', fdur <= 90)
    txt = ''
    for f in [f'lines/{a.lang}.json', 'episode.json', 'index.html']:
        if os.path.exists(f): txt += re.sub(r'//[^\n]*', '', open(f, encoding='utf-8').read())
    hits = sorted(set([w for w in BAN_ZH if w in txt] + re.findall(BAN_EN, txt, re.I)))
    row('禁词', ', '.join(hits) or '无', not hits)
    if a.lang != 'zh':
        cjk = sorted(set(re.findall(r'[\u4e00-\u9fff]+', txt)))[:10]; row('英文版残留中文', ', '.join(cjk) or '无', not cjk)
    td = tempfile.mkdtemp(); fs = [.06, .22, .42, .62, .82, .985]; sh = Image.new('RGB', (360 * 6, 640), (30, 30, 30)); dr = ImageDraw.Draw(sh)
    for k, f in enumerate(fs):
        p = os.path.join(td, f'{k}.jpg'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{fdur * f:.2f}', '-i', a.mp4, '-frames:v', '1', '-vf', 'scale=360:640', p])
        sh.paste(Image.open(p), (k * 360, 0)); dr.text((k * 360 + 6, 622), f'{fdur * f:.1f}s', fill=(255, 255, 0))
    sheet = os.path.join(chk, f'{name}-6frames.jpg'); sh.save(sheet, quality=88)
    size = int(pr['format']['size']) / 1e6; fail = any(r[2] != 'OK' for r in rows)
    md = [f'# 质检报告 {name}', '', f'文件：{a.mp4}（{size:.1f} MB）', '', '| 项目 | 结果 | 判定 |', '|---|---|---|'] + [f'| {r[0]} | {r[1]} | {r[2]} |' for r in rows]
    md += ['', f'抽帧拼图：{sheet}（人工看：字幕不出框、人物在 y≈600–1270、片尾 Tag 在）', '', '结论：' + ('FAIL' if fail else 'PASS')]
    out = os.path.join(chk, f'{name}-qc.md'); open(out, 'w', encoding='utf-8').write('\n'.join(md)); print('\n'.join(md)); print('报告', out)
    sys.exit(1 if fail else 0)

if __name__ == '__main__':
    main()
