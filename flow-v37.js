/* v37 — 낮 하늘의 구름이 아래 구간까지 멀리 흘러가고, 해가 질수록 노을빛으로 물들다가 밤이 되면 사라짐 */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const layer = document.createElement('div'); layer.className = 'flow'; layer.setAttribute('aria-hidden', 'true');
  document.body.prepend(layer);
  const A = 'assets/air/';
  // [구간, 구간 안 위치(0~1), 가로 위치 %, 너비 vw, 구름 이미지]
  const defs = [['about', .05, -7, 19, 0], ['about', .85, 86, 14, 1], ['works', .45, 90, 12, 2], ['works', .95, -5, 15, 3], ['artbooks', .3, 88, 15, 1], ['artbooks', .9, -6, 14, 0]];
  const items = defs.map(([sec, f, x, w, i]) => { const d = document.createElement('div'); d.className = 'p'; d.style.left = x + '%'; d.style.width = w + 'vw'; const im = new Image(); im.src = `${A}puff${i}.webp`; im.alt = ''; d.append(im); layer.append(d); return { d, sec, f }; });
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), seg = (p, a, b) => clamp((p - a) / (b - a));
  let last = '';
  const tick = () => {
    const sy = scrollY, H = innerHeight, g = window.__dayG || 0, n = window.__nightP || 0;
    const key = sy + ',' + H + ',' + g.toFixed(3) + ',' + n.toFixed(3);
    if (key !== last) {
      last = key;
      const fade = (1 - seg(n, .04, .22)) * seg(g, .03, .12);
      const warm = seg(g, .55, 1);
      const filter = `sepia(${(warm * .5).toFixed(2)}) saturate(${(1 + warm * .9).toFixed(2)}) hue-rotate(${(-warm * 20).toFixed(1)}deg) brightness(${(1 - warm * .04).toFixed(2)})`;
      items.forEach((it, k) => {
        const s = document.getElementById(it.sec); if (!s) return;
        const anchor = s.offsetTop + s.offsetHeight * it.f;
        const rate = reduced ? 1 : .42 + (k % 3) * .06;               // 멀리 있는 구름일수록 천천히
        const y = H * .5 + (anchor - (sy + H * .5)) * rate;
        it.d.style.transform = `translate3d(0,${y.toFixed(1)}px,0)`;
        it.d.style.opacity = (fade * (.42 - (k % 2) * .1)).toFixed(3);
        it.d.style.filter = filter;
      });
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
