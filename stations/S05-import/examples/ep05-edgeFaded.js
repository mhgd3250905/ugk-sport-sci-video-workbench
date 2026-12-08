}
// v2.2 (real clips): a subject cut by the clip's frame edge (B close-ups, setup push-in, broom B) would show a hard line mid-screen,
// so those edges fade to transparent over FADE of the frame (only edges the clip's box actually touches).
const FADE = .2, FCV = document.createElement('canvas'), FCX = FCV.getContext('2d');
function edgeFaded(id, img) {
  const b = PM[id].box, E = [b[0] < .02, b[1] < .02, b[2] > .98, b[3] > .98]; if (!E.some(Boolean)) return img;
  const n = img.width; if (FCV.width !== n) { FCV.width = n; FCV.height = n; }
  FCX.globalCompositeOperation = 'source-over'; FCX.clearRect(0, 0, n, n); FCX.drawImage(img, 0, 0); FCX.globalCompositeOperation = 'destination-out';
  const L = n * FADE, g = (x0, y0, x1, y1) => { const gr = FCX.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); return gr; };
  if (E[0]) { FCX.fillStyle = g(0, 0, L, 0); FCX.fillRect(0, 0, L, n); }
  if (E[1]) { FCX.fillStyle = g(0, 0, 0, L); FCX.fillRect(0, 0, n, L); }
  if (E[2]) { FCX.fillStyle = g(n, 0, n - L, 0); FCX.fillRect(n - L, 0, L, n); }
  if (E[3]) { FCX.fillStyle = g(0, n, 0, n - L); FCX.fillRect(0, n - L, n, L); }
  FCX.globalCompositeOperation = 'source-over'; return FCV;
}
function slot(id, f, pl, o = {}) { if (has(id)) { drawImg(edgeFaded(id, slotImg(id, f)), pl.x, pl.y, pl.s, { glow: .3, ...o }); return true; } pending(id, pl, o.alpha ?? 1, o.box); return false; }
const loopF = (id, lt, speed = 1) => { const L = slotLen(id); return ((Math.max(0, lt) * 30 * speed) % L + L) % L; };
