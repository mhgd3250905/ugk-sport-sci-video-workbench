"""整片渲染编排（阶段 10–11），跨平台（Windows / Linux），替代沙盒里手工逐段跑 make.sh + /workspace/bin/heavy。

一次只跑一个重任务：本脚本自己就是串行的（帧 → 编码 → 删帧，一段一段来），用文件锁防止同时开两个。
可断点续跑：已编码的段（partNN.h264 帧数正确）跳过；某帧卡死（render.mjs 退出码 2）自动重试同一段，最多 3 次。

用法（在一期的 src/ 或 src-en/ 目录下运行）：
  python ../../TEMPLATE/tools/render_full.py --lang zh --name breaking-sci-ep06-serratus-zh-1080x1920-v1 --title "BREAKING 科普 EP.06 · 俯卧撑+"
  选项：--chunk 300（每段帧数）  --enc x264|nvenc（默认 x264 = 系列规格 libx264 medium crf18）
        --audio ../audio/zh.m4a（已有定稿混音就直接 copy；不给则用 ../out/mix-<lang>.wav 编 AAC 192k）
        --frames-dir ../out/frames  --out-dir ../out  --gpu（Chromium 开 GPU）
前提：assets/tl-<lang>.json 已由 timeline.py 生成；assets/pose 等素材已 prep；node + playwright 可用（环境变量 PW_DIR / CHROME 见 render.mjs）。
"""
import argparse, json, os, shutil, subprocess, sys, time

def run(cmd, env=None):
    print('>', ' '.join(cmd), flush=True)
    return subprocess.run(cmd, env=env).returncode

def count_frames(p):
    out = subprocess.check_output(['ffprobe', '-v', 'error', '-count_packets', '-select_streams', 'v', '-show_entries',
                                   'stream=nb_read_packets', '-of', 'csv=p=0', p]).decode().strip().strip(',')
    return int(out or 0)

def enc_args(enc):
    if enc == 'nvenc':   # RTX 4080：快，但码率/画质与系列规格不完全一致，默认不用于母版
        return ['-c:v', 'h264_nvenc', '-preset', 'p7', '-tune', 'hq', '-rc', 'vbr', '-cq', '18', '-b:v', '0', '-bf', '0']
    return ['-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-bf', '0', '-threads', str(os.cpu_count() or 2)]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--lang', required=True); ap.add_argument('--name', required=True); ap.add_argument('--title', required=True)
    ap.add_argument('--chunk', type=int, default=300); ap.add_argument('--enc', choices=['x264', 'nvenc'], default='x264')
    ap.add_argument('--audio'); ap.add_argument('--frames-dir', default='../out/frames'); ap.add_argument('--out-dir', default='../out')
    ap.add_argument('--gpu', action='store_true')
    a = ap.parse_args()
    tl = json.load(open(f'assets/tl-{a.lang}.json', encoding='utf-8')); total = round(tl['duration'] * 30)
    fr = os.path.join(a.frames_dir, a.lang); os.makedirs(fr, exist_ok=True); os.makedirs(a.out_dir, exist_ok=True)
    lock = os.path.join(a.frames_dir, 'RENDER.lock')
    if os.path.exists(lock) and time.time() - os.path.getmtime(lock) < 6 * 3600:
        sys.exit(f'另一个渲染正在跑（{lock}），一次只跑一个重任务；确认没有在跑再删掉锁文件')
    open(lock, 'w').write(str(os.getpid()))
    env = dict(os.environ); env['GPU'] = '1' if a.gpu else env.get('GPU', '0')
    try:
        parts = []
        for k, f0 in enumerate(range(0, total, a.chunk)):
            f1 = min(total, f0 + a.chunk); part = os.path.join(fr, f'part{k:02d}.h264'); parts.append(part)
            if os.path.exists(part) and count_frames(part) == f1 - f0:
                print(f'part{k:02d} {f0}-{f1} 已有，跳过'); continue
            for attempt in range(3):
                rc = run(['node', 'render.mjs', a.lang, fr, f'range:{f0}:{f1}'], env)
                if rc == 0: break
                if rc != 2: sys.exit(f'render.mjs 失败 rc={rc}（不是卡帧），先查原因再续跑')
                print('有帧卡住，重试同一段（已写的帧会跳过）')
            else:
                sys.exit(f'part{k:02d} 连续 3 次卡帧，停下查原因（不要盲目重试）')
            rc = run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-start_number', str(f0), '-i', os.path.join(fr, 'f%04d.jpg'),
                      '-frames:v', str(f1 - f0), '-vf', 'scale=in_range=pc:out_range=tv,format=yuv420p', '-color_range', 'tv',
                      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', *enc_args(a.enc),
                      '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.1', '-f', 'h264', part])
            got = count_frames(part) if rc == 0 else -1
            if got != f1 - f0: sys.exit(f'part{k:02d}: {got} 帧，应为 {f1 - f0}')
            for i in range(f0, f1):
                p = os.path.join(fr, f'f{i:04d}.jpg')
                if os.path.exists(p): os.remove(p)
            print(f'part{k:02d} {f0}-{f1} ok', flush=True)
        allh = os.path.join(fr, 'all.h264')
        with open(allh, 'wb') as w:   # 裸 Annex-B 逐字节拼接：mp4 concat 会在段边界丢帧（EP.0x 踩过）
            for p in parts: w.write(open(p, 'rb').read())
        tmp = os.path.join(fr, a.name + '.mp4')
        if a.audio:
            acodec = ['-c:a', 'copy']; ain = a.audio
        else:
            acodec = ['-c:a', 'aac', '-b:a', '192k', '-ar', '48000']; ain = os.path.join(a.out_dir, f'mix-{a.lang}.wav')
        rc = run(['ffmpeg', '-v', 'error', '-y', '-framerate', '30', '-i', allh, '-i', ain, '-map', '0:v', '-map', '1:a', '-c:v', 'copy',
                  *acodec, '-movflags', '+faststart', '-metadata', f'title={a.title}', tmp])
        if rc: sys.exit('mux 失败')
        dst = os.path.join(a.out_dir, a.name + '.mp4')
        if os.path.exists(dst): sys.exit(f'{dst} 已存在：版本留档不覆盖，请换 --name（升版本号）')
        shutil.copy(tmp, dst); shutil.rmtree(fr)
        print('完成', dst, os.path.getsize(dst), 'bytes；下一步：python ../../TEMPLATE/tools/qc.py', dst)
    finally:
        if os.path.exists(lock): os.remove(lock)

if __name__ == '__main__':
    main()
