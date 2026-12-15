/* v51 메인 화면 — 처음의 파란 하늘과 구름 + 작은 소개 글
   하늘색은 오프닝 마지막 장면과 같고, 구름은 clouds-v47.js 로 그림(뒤: 새털구름·조각구름, 앞: 발아래 구름 바다).
   스크롤하면 구름 바다가 가라앉고 하늘 위쪽이 짙어져 위로 오르는 느낌. 작품은 아트북에서만 보여줌. */
(() => {
  const hero = document.getElementById('index'); if (!hero) return;
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const st = document.createElement('div'); st.className = 'hv';
  st.innerHTML = `
    <div class="hv-sky" aria-hidden="true"></div>
    <div class="hv-deep" aria-hidden="true"></div>
    <canvas class="hv-cl hv-cl-back" aria-hidden="true"></canvas>
    <canvas class="hv-cl hv-cl-front" aria-hidden="true"></canvas>`;
  hero.prepend(st);
  const back = window.SkyGL ? SkyGL(st.querySelector('.hv-cl-back'), { scale: .5 }) : { ok: false };
  const front = window.SkyGL ? SkyGL(st.querySelector('.hv-cl-front'), { scale: .5 }) : { ok: false };
  if (!back.ok || !front.ok) { const f = document.createElement('img'); f.className = 'hv-bank-img'; f.src = 'assets/air/bank.webp'; f.alt = ''; st.append(f); }
  const SEA = innerWidth <= 900 ? .86 : .84;
  let goAt = 0;
  addEventListener('resize', () => { back.ok && back.resize(); front.ok && front.resize(); });

  root.style.setProperty('--hd', root.classList.contains('iv-on') ? '2.15s' : '.25s');
  (window.__ivGate || Promise.resolve()).then(() => requestAnimationFrame(() => requestAnimationFrame(() => { hero.classList.add('hv-go'); goAt = performance.now(); })));

  const setTop = () => document.body.classList.toggle('ha-top', scrollY < hero.offsetHeight - 120);
  setTop(); addEventListener('scroll', setTop, { passive: true });

  const deep = st.querySelector('.hv-deep'), copy = hero.querySelector('.hv-copy');
  let tx = 0, ty = 0, mx = 0, my = 0, lastKey = '';
  if (!reduced) addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }, { passive: true });
  const loop = () => {
    const h = hero.offsetHeight, y = Math.max(0, scrollY);
    if (y < h * 1.3) {
      mx += (tx - mx) * .05; my += (ty - my) * .05;
      const k = Math.min(1, y / h);
      if (back.ok && front.ok) {
        const inK = reduced ? 1 : goAt ? 1 - Math.pow(1 - Math.min(1, (performance.now() - goAt) / 2600), 3) : 0;
        const rise = reduced ? 0 : k * 1.3;
        back.set({ cirrus: .85, wisp: .5 * (1 - k * .3) * (.4 + .6 * inK), rise, mx });
        front.set({ sea: 1, seaTop: SEA + (1 - inK) * .32 + (reduced ? 0 : k * .6), rise, mx });
        back.draw(); front.draw();
      }
      const key = `${y}|${mx.toFixed(4)}|${my.toFixed(4)}|${h}`;
      if (key !== lastKey) {
        lastKey = key;
        deep.style.opacity = (k * .85).toFixed(3);
        if (copy) { copy.style.transform = `translate3d(0,${(-y * .25).toFixed(1)}px,0)`; copy.style.opacity = Math.max(0, 1 - k * 2.2).toFixed(3); }
      }
    }
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
})();
