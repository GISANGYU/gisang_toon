// 어둠이 번지는 칸. <div class="dark-spread" data-dark="어두운 그림" data-from="0.08,0.8"><img src="밝은 그림"></div>
// 스크롤한 만큼 어두운 그림이 data-from 자리에서 연기처럼 번진다. 위로 올리면 되돌아간다.
(() => {
  const W = 120, H = 176, soft = .1;
  const smooth = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const G = 64, grid = Float32Array.from({ length: G * G }, rnd);
  const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = smooth(0, 1, x - i), v = smooth(0, 1, y - j), g = (a, b) => grid[(b & 63) * G + (a & 63)];
    return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  const fbm = (x, y) => noise(x, y) * .5 + noise(x * 2.1, y * 2.1) * .27 + noise(x * 4.3, y * 4.3) * .15 + noise(x * 8.7, y * 8.7) * .08;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document.querySelectorAll('.dark-spread').forEach(box => {
    const [ox, oy] = box.dataset.from.split(',').map(Number), map = new Float32Array(W * H);
    let lo = 9, hi = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const u = x / W, v = y / H, w = fbm(u * 3 + 9, v * 4 + 3);
      const d = Math.hypot((u - ox) * .9, (v - oy) * 1.1) * .8 + fbm(u * 5 + w * 2.4, v * 7 + w * 2.4) * .62;
      map[y * W + x] = d; lo = Math.min(lo, d); hi = Math.max(hi, d);
    }
    for (let i = 0; i < map.length; i++) map[i] = (map[i] - lo) / (hi - lo);
    const mk = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
    const cv = mk(750, Math.round(750 * box.clientHeight / box.clientWidth) || 1100), c = cv.getContext('2d');
    const a = mk(W, H), ac = a.getContext('2d'), ai = ac.createImageData(W, H), s = mk(W, H), sc = s.getContext('2d'), si = sc.createImageData(W, H);
    cv.className = 'dark-spread-canvas'; cv.setAttribute('aria-hidden', 'true'); box.append(cv);
    const dark = new Image(), word = box.parentElement.querySelector('.spread-word');
    let t = 0, running = false;
    const paint = () => {
      const e = t * (1 + soft * 2.2);
      for (let i = 0; i < map.length; i++) {
        const k = e - map[i];
        ai.data[i * 4 + 3] = 255 * smooth(0, soft, k);                       // 어두운 그림이 보이는 정도
        si.data[i * 4] = 16; si.data[i * 4 + 1] = 9; si.data[i * 4 + 2] = 28;    // 번지는 끝의 검은 기운
        si.data[i * 4 + 3] = 225 * Math.exp(-(((k - .02) / .085) ** 2)) * smooth(0, .06, e);
      }
      ac.putImageData(ai, 0, 0); sc.putImageData(si, 0, 0);
      c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, cv.width, cv.height);
      c.imageSmoothingQuality = 'high'; c.drawImage(a, 0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'source-in'; c.drawImage(dark, 0, 0, cv.width, cv.height);
      c.globalCompositeOperation = 'source-over'; c.drawImage(s, 0, 0, cv.width, cv.height);
      if (word) { word.style.opacity = smooth(.12, .4, t); word.style.setProperty('--shift', `${(1 - smooth(.1, .8, t)) * -26}px`); }
      box.dataset.t = t.toFixed(3);
    };
    const goal = () => { if (still) return .6; const r = box.getBoundingClientRect(), v = innerHeight; return Math.min(1, Math.max(0, (v * .5 - r.top) / (r.height * .72))); };
    const step = () => { const g = goal(), d = g - t; if (Math.abs(d) < .002) { t = g; paint(); running = false; return; } t += Math.sign(d) * Math.min(Math.abs(d) * .16 + .002, .035, Math.abs(d)); paint(); requestAnimationFrame(step); };
    const kick = () => { if (!running) { running = true; requestAnimationFrame(step); } };
    dark.onload = () => { kick(); addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); };
    dark.src = box.dataset.dark;
  });
})();
