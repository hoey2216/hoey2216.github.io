/* 스크롤 장면 연출 — 레퍼런스(엔드필드·론 트레일·중생의 여정 PV, 엔드필드·엑스 아스트리스 공식 사이트)를 참고했습니다.
   1) 원형 마스크 (론 트레일 PV): 등고선 위 작은 원이 커지며 노을 그림이 열리고, 동심원이 퍼집니다.
   2) 좌우 분할 (탈로스 II 보고서 PV): 낮 그림과 밤 그림이 양쪽에서 밀려와 한 줄로 맞붙습니다.
   3) 새 떼 → 별 (중생의 여정 PV): 해 질 녘, 선으로 그린 새들이 소용돌이치며 날아올라 작은 별빛으로 흩어집니다.
   모두 스크롤 위치에 따라 움직이며, 위로 올리면 되감깁니다. */
(() => {
  'use strict';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const out = t => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  const NS = 'http://www.w3.org/2000/svg';
  const progress = sec => { const st = sec.firstElementChild, r = sec.getBoundingClientRect(), total = sec.offsetHeight - st.offsetHeight; return total > 0 ? clamp(-r.top / total) : (r.top <= 0 ? 1 : 0); };
  let seed = 5; const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  /* ---------- 1) 원형 마스크 ---------- */
  const c1 = document.getElementById('sc-circle');
  let topo, rings, disc, cap1, tags;
  if (c1) {
    topo = c1.querySelector('.sc-topo'); rings = c1.querySelector('.sc-rings'); disc = c1.querySelector('.sc-disc');
    cap1 = c1.querySelector('.sc-cap'); tags = c1.querySelectorAll('.sc-tag');
  }
  function buildTopo() {
    if (!topo) return;
    const W = topo.clientWidth, H = topo.clientHeight;
    topo.setAttribute('viewBox', `0 0 ${W} ${H}`);
    // 등고선: 서로 다른 중심을 가진 울퉁불퉁한 닫힌 곡선 여러 겹
    seed = 5; let d = '';
    const centers = [[W * .18, H * .72], [W * .82, H * .26], [W * .62, H * .86]];
    for (const [cx, cy] of centers) {
      const ph = rand() * 6;
      for (let k = 1; k <= 9; k++) {
        const R = k * Math.min(W, H) * .045;
        let path = '';
        for (let a = 0; a <= 64; a++) {
          const t = a / 64 * Math.PI * 2;
          const r = R * (1 + .16 * Math.sin(3 * t + ph + k * .3) + .08 * Math.sin(5 * t - ph));
          path += `${a ? 'L' : 'M'}${(cx + Math.cos(t) * r * 1.5).toFixed(1)} ${(cy + Math.sin(t) * r).toFixed(1)}`;
        }
        d += path + 'Z';
      }
    }
    topo.innerHTML = `<path d="${d}"/>`;
    rings.setAttribute('viewBox', `0 0 ${W} ${H}`);
    rings.innerHTML = [0, 1, 2, 3].map(i => `<circle cx="${W / 2}" cy="${H / 2}" r="10"${i === 3 ? ' class="dash"' : ''}/>`).join('') +
      `<line x1="0" y1="${H / 2}" x2="${W}" y2="${H / 2}" class="axis"/><line x1="${W / 2}" y1="0" x2="${W / 2}" y2="${H}" class="axis"/>`;
  }
  function renderCircle() {
    if (!c1) return;
    const p = reduced ? .6 : progress(c1), st = c1.firstElementChild;
    const W = st.clientWidth, H = st.clientHeight, full = Math.hypot(W, H) / 2;
    // 0~.15 작은 원 등장, .15~.62 커지며 그림을 엶, .62~ 화면 가득 → 캡션
    const r0 = Math.min(W, H) * .11;
    const grow = ease(seg(p, .14, .64));
    const r = lerp(r0 * out(seg(p, 0, .14)), full, grow);
    disc.style.clipPath = `circle(${r.toFixed(1)}px at 50% 50%)`;
    disc.firstElementChild.style.transform = `scale(${lerp(1.25, 1, grow).toFixed(3)})`;
    topo.style.opacity = (1 - seg(p, .45, .7)) * .9;
    [...rings.querySelectorAll('circle')].forEach((c, i) => {
      const k = seg(p, .05 + i * .07, .55 + i * .07);
      c.setAttribute('r', (r0 * .4 + k * full * (1.1 + i * .25)).toFixed(1));
      c.style.opacity = (k > 0 ? (1 - k) * .9 : 0).toFixed(3);
    });
    rings.querySelectorAll('.axis').forEach(a => { a.style.opacity = (seg(p, 0, .1) * (1 - seg(p, .3, .5)) * .6).toFixed(3); });
    const cv = seg(p, .62, .74) * (1 - seg(p, .92, 1));
    cap1.style.opacity = cv.toFixed(3);
    cap1.style.clipPath = `inset(0 ${((1 - seg(p, .62, .76)) * 100).toFixed(1)}% 0 0)`;
    tags.forEach(t => { t.style.opacity = (seg(p, .04, .12) * (1 - seg(p, .5, .62)) + seg(p, .7, .8) * (1 - seg(p, .94, 1))).toFixed(3); });
    st.classList.toggle('on-image', p > .5);
  }

  /* ---------- 2) 좌우 분할 ---------- */
  const c2 = document.getElementById('sc-split');
  function renderSplit() {
    if (!c2) return;
    const p = reduced ? .6 : progress(c2);
    const a = c2.querySelector('.sc-a'), b = c2.querySelector('.sc-b'), seam = c2.querySelector('.sc-seam'), cap = c2.querySelector('.sc-cap');
    const inA = out(seg(p, .02, .34)), inB = out(seg(p, .12, .44));
    const ax = innerWidth <= 900 ? 'translateY' : 'translateX';
    a.style.transform = `${ax}(${((1 - inA) * -100).toFixed(2)}%)`;
    b.style.transform = `${ax}(${((1 - inB) * 100).toFixed(2)}%)`;
    // 이음선: 둘이 맞붙는 순간 번쩍
    const meet = seg(p, .4, .46) * (1 - seg(p, .5, .62));
    seam.style.opacity = meet.toFixed(3);
    seam.style.transform = `${innerWidth <= 900 ? 'scaleX' : 'scaleY'}(${(.2 + seg(p, .38, .48) * .8).toFixed(3)})`;
    // 끝으로 갈수록 그림이 천천히 다가옵니다
    const z = lerp(1.12, 1, seg(p, .1, .9));
    a.firstElementChild.style.transform = b.firstElementChild.style.transform = `scale(${z.toFixed(3)})`;
    c2.querySelectorAll('.sc-label').forEach((l, i) => { l.style.opacity = seg(p, .3 + i * .08, .42 + i * .08).toFixed(3); });
    cap.style.opacity = (seg(p, .55, .66) * (1 - seg(p, .92, 1))).toFixed(3);
    cap.style.clipPath = `inset(0 ${((1 - seg(p, .55, .7)) * 100).toFixed(1)}% 0 0)`;
  }

  /* ---------- 3) 새 떼 → 별 ----------
     해 질 녘, 새 열여덟 마리가 느슨한 무리를 지어 왼쪽 아래에서 오른쪽 위로 천천히 날아갑니다.
     하늘이 어두워지면 하나씩 날갯짓을 멈추고 작아지며, 그 자리에 별이 켜집니다. */
  const nf = document.getElementById('nightfall'), flock = document.getElementById('nf-flock');
  const birds = [];
  const BIRD = 'M-2 0C-10 -14 -22 -18 -32 -12C-22 -10 -12 -6 -2 2M2 -1C10 -18 22 -26 34 -26C24 -18 14 -8 4 1M-14 4C-4 0 8 0 18 4C12 8 0 9 -14 4Z';
  const bez = (t, p0, p1, p2, p3) => { const u = 1 - t; return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3; };
  let F = null;
  function buildFlock() {
    if (!flock) return;
    const W = flock.clientWidth, H = flock.clientHeight, M = W < 700;
    flock.setAttribute('viewBox', `0 0 ${W} ${H}`);
    flock.innerHTML = '<defs><radialGradient id="nf-glow"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#dce8ff" stop-opacity=".55"/><stop offset="1" stop-color="#9cc2f0" stop-opacity="0"/></radialGradient></defs>';
    birds.length = 0; seed = 21;
    // 무리가 따라가는 길(화면 왼쪽 아래 → 오른쪽 위로 완만한 호)
    F = { x: [-.12 * W, .25 * W, .55 * W, .78 * W], y: [.86 * H, .58 * H, .3 * H, .26 * H] };
    const n = M ? 12 : 18;
    for (let i = 0; i < n; i++) {
      const g = document.createElementNS(NS, 'g');
      const glow = document.createElementNS(NS, 'circle'); glow.setAttribute('r', 9); glow.setAttribute('fill', 'url(#nf-glow)'); glow.setAttribute('class', 'glow');
      const dot = document.createElementNS(NS, 'circle'); dot.setAttribute('r', 1.7); dot.setAttribute('class', 'spark');
      const body = document.createElementNS(NS, 'path'); body.setAttribute('d', BIRD);
      g.append(glow, dot, body); flock.append(g);
      // 무리 안의 자리: 앞쪽은 좁고 뒤쪽은 넓게
      const row = Math.floor(Math.sqrt(i * 2)), lag = row * .035 + rand() * .02;
      birds.push({ g, body, dot, glow, lag,
        ox: (rand() - .5) * (M ? 70 : 140) * (1 + row * .4), oy: (rand() - .5) * (M ? 50 : 90) * (1 + row * .3),
        stop: .42 + rand() * .42,                 // 별이 되는 시점(무리 위치)
        ph: rand() * Math.PI * 2, s: (M ? .42 : .55) + rand() * .25, tw: (rand() * 3).toFixed(2) });
    }
  }
  function renderFlock(now = performance.now()) {
    if (!flock || !birds.length || !F) return;
    const st = nf.firstElementChild, total = nf.offsetHeight - st.offsetHeight;
    const p = reduced ? 1 : (typeof window.__nfP === 'number' ? window.__nfP : (total > 0 ? clamp(-nf.getBoundingClientRect().top / total) : 1));
    const lead = seg(p, .04, .62); // 무리 선두의 진행
    for (const b of birds) {
      const u = clamp(lead - b.lag);
      const t = Math.min(u, b.stop);           // 별이 된 뒤에는 그 자리에 멈춤
      const kk = reduced ? 1 : ease(seg(u, b.stop - .12, b.stop + .02)), spread = 1 + kk * 2.6;
      const x = bez(t, ...F.x) + b.ox * spread, y = bez(t, ...F.y) + b.oy * spread;
      const dx = bez(Math.min(1, t + .01), ...F.x) - bez(t, ...F.x), dy = bez(Math.min(1, t + .01), ...F.y) - bez(t, ...F.y);
      const heading = Math.atan2(dy, dx) * 180 / Math.PI;
      // 별로 바뀌는 정도: 자기 자리에 닿기 직전부터
      const k = reduced ? 1 : ease(seg(u, b.stop - .12, b.stop + .02));
      const flap = .5 + .5 * Math.sin(now / 210 + b.ph);   // 천천히 날갯짓
      const sc = b.s * (1 - k);
      b.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
      b.body.setAttribute('transform', `rotate(${(heading * .25).toFixed(1)}) scale(${sc.toFixed(3)} ${(sc * (.45 + .55 * flap * (1 - k))).toFixed(3)})`);
      b.body.style.opacity = (seg(u, 0, .05) * (1 - k)).toFixed(3);
      const tw = k >= 1 ? .7 + .3 * Math.sin(now / 900 + b.ph) : 1;
      b.dot.style.opacity = (k * tw).toFixed(3);
      b.glow.style.opacity = (k * tw * .9).toFixed(3);
      b.glow.setAttribute('r', (4 + k * 8 + (1 - k) * 0).toFixed(1));
    }
  }
  function flapLoop(now) {
    const r = nf && nf.getBoundingClientRect();
    if (r && r.top < innerHeight && r.bottom > 0 && !reduced) renderFlock(now);
    requestAnimationFrame(flapLoop);
  }
  let flapping = false;

  /* ---------- 빗금 큰 글자(엔드필드): 섹션에 들어오면 왼쪽부터 드러남 ---------- */
  const ghosted = document.querySelectorAll('.ghosted');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('ghost-in'); io.unobserve(e.target); } }), { threshold: .2 });
    ghosted.forEach(s => io.observe(s));
  } else ghosted.forEach(s => s.classList.add('ghost-in'));

  let tick = false;
  const frame = () => { tick = false; renderCircle(); renderSplit(); renderFlock(); };
  const request = () => { if (!tick) { tick = true; requestAnimationFrame(frame); } };
  buildTopo(); buildFlock(); frame();
  if (!flapping && !reduced) { flapping = true; requestAnimationFrame(flapLoop); }
  addEventListener('scroll', request, { passive: true });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { buildTopo(); buildFlock(); request(); }, 150); });
})();
