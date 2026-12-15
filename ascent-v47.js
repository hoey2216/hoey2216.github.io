/* v47 마지막 장면 — Ex Astris 느낌으로: 짙은 남색→청록 그라데이션, 빛나는 행성, 청록 안개, 가는 궤도선
   구름·행성·오로라는 clouds-v47.js(WebGL), 하늘·별은 아래 2D 캔버스, 궤도선·먼지는 맨 위 2D 캔버스.
   v45 마지막 장면 — 하늘에서 우주로
   아트북 다음, 스크롤하는 동안(#nightfall, 화면에 붙어 있는 무대):
   0.00  노을 하늘. 아래 구름 띠가 깔려 있음
   0.02  구름 사이를 뚫고 올라감 — 구름이 가까워지며 아래로 빠르게 스쳐 지나감 → 「구름 위로,」
   0.20  하늘이 짙어지고 별이 하나둘. 화면 아래로 지구의 둥근 가장자리가 떠오름
   0.38  가는 선 하나가 화면을 위에서 아래로 지나감: 100 km, 카르만 선 → 「하늘이 끝나는 곳을 지나,」
   0.55  하늘은 검게, 은하수가 드러나고, 지구 가장자리에 푸른 대기와 해 뜨는 빛
   0.66  「별이 있는 곳까지.」
   그 뒤 연락처는 이 우주 위에 놓이고, 지구는 조금 더 아래로 물러남.
   모두 스크롤 위치로 계산하므로 위로 올리면 되감김. 오른쪽에는 페이지 전체의 '고도계'.
   그림은 캔버스 한 장(하늘·별·지구)과 구름 이미지(assets/air)로만 그림. */
(() => {
  'use strict';
  const nf = document.getElementById('nightfall'); if (!nf) return;
  const stage = nf.querySelector('.nf-stage'), main = document.getElementById('main'), root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const A = 'assets/air/';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const sm = t => t * t * (3 - 2 * t);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (c0, c1, t) => c0.map((c, i) => lerp(c, c1[i], t));
  const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(v)).join(',')},${a})`;
  let seed = 7; const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  const gauss = () => (rand() + rand() + rand() + rand() - 2) / 2;

  /* ---------- 배경 층 (화면에 고정) ---------- */
  const bg = document.createElement('div'); bg.className = 'asc-bg'; bg.setAttribute('aria-hidden', 'true');
  bg.innerHTML = '<canvas class="asc-cv"></canvas><canvas class="asc-gl"></canvas><canvas class="asc-ln"></canvas>';
  document.body.insertBefore(bg, main);
  const cv = bg.querySelector('canvas'), ctx = cv.getContext('2d');
  const glc = bg.querySelector('.asc-gl'), sky = window.SkyGL ? SkyGL(glc, { scale: 1, max: 1.5 }) : { ok: false };
  const ln = bg.querySelector('.asc-ln'), lx = ln.getContext('2d');
  let scratches = [], dust = [];

  /* ---------- 무대 위 글과 카르만 선 ---------- */
  const caps = [...stage.querySelectorAll('.asc-cap')].map(el => ({ el, a: +el.dataset.in, b: +el.dataset.out }));
  const karman = stage.querySelector('.asc-karman');

  /* ---------- 고도계 ---------- */
  const alt = document.createElement('div'); alt.className = 'alt'; alt.setAttribute('aria-hidden', 'true');
  alt.innerHTML = '<i class="alt-track"></i><div class="alt-marks"></div><div class="alt-now"><b>0</b><span>m</span></div>';
  document.body.append(alt);
  const altMarks = alt.querySelector('.alt-marks'), altNow = alt.querySelector('.alt-now'), altNum = altNow.querySelector('b'), altUnit = altNow.querySelector('span');
  const TX = window.TXT || ((k, d) => d);
  let anchors = [];

  /* ---------- 캔버스 준비: 별 · 은하수 · 도시 불빛 ---------- */
  let planet = [0, 0, 0, 0];
  let W = 0, H = 0, DPR = 1, M = false, starCv = null, twinkles = [], lights = [], cssTop = [150, 146, 196], cssBot = [238, 196, 180];
  function build() {
    W = innerWidth; H = innerHeight; M = W <= 900;
    DPR = Math.min(M ? 1.5 : 2, devicePixelRatio || 1);
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ln.width = cv.width; ln.height = cv.height; if (sky.ok) sky.resize();
    // 별밭은 화면보다 조금 크게 그려 두고 위아래로 살짝 움직임
    const SW = W, SH = Math.round(H * 1.25);
    starCv = document.createElement('canvas'); starCv.width = Math.round(SW * DPR); starCv.height = Math.round(SH * DPR);
    const s = starCv.getContext('2d'); s.scale(DPR, DPR);
    seed = 7;
    // 은하수: 왼쪽 아래에서 오른쪽 위로 비스듬한 빛의 띠
    const bx = SW * .55, by = SH * .38, ang = M ? -1.05 : -.38, BL = Math.hypot(SW, SH) * .62, BT = Math.min(SW, SH) * (M ? .2 : .16);
    const blob = (x, y, rx, ry, col, a) => {
      s.save(); s.translate(bx, by); s.rotate(ang); s.translate(x * BL, y * BT); s.scale(1, ry / rx);
      const g = s.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, rgb(col, a)); g.addColorStop(.55, rgb(col, a * .4)); g.addColorStop(1, rgb(col, 0));
      s.fillStyle = g; s.beginPath(); s.arc(0, 0, rx, 0, Math.PI * 2); s.fill(); s.restore();
    };
    blob(0, 0, BL * 1.1, BT * 2.4, [92, 110, 180], .16);
    blob(-.05, .05, BL * .8, BT * 1.2, [150, 168, 228], .17);
    blob(.14, -.08, BL * .36, BT * .9, [236, 214, 206], .14);
    blob(-.4, .15, BL * .22, BT * .6, [200, 212, 246], .12);
    blob(.5, -.2, BL * .2, BT * .5, [214, 220, 246], .1);
    // 가운데 어두운 먼지 띠
    s.globalCompositeOperation = 'destination-out';
    blob(.02, .08, BL * .55, BT * .26, [0, 0, 0], .55);
    blob(.32, -.06, BL * .2, BT * .2, [0, 0, 0], .4);
    s.globalCompositeOperation = 'source-over';
    // 띠를 따라 흩뿌린 아주 작은 별
    const nDust = M ? 900 : 2200;
    for (let i = 0; i < nDust; i++) {
      const u = (rand() * 2 - 1) * 1.1, v = gauss() * 1.1;
      const lx = u * BL, ly = v * BT * (1 - Math.abs(u) * .25);
      const x = bx + lx * Math.cos(ang) - ly * Math.sin(ang), y = by + lx * Math.sin(ang) + ly * Math.cos(ang);
      s.fillStyle = `rgba(255,255,255,${(.15 + rand() * .45).toFixed(2)})`;
      s.fillRect(x, y, .5 + rand() * .7, .5 + rand() * .7);
    }
    // 하늘 전체의 별
    const nField = M ? 360 : 800;
    for (let i = 0; i < nField; i++) {
      const x = rand() * SW, y = rand() * SH, r = rand() < .08 ? .9 + rand() * .7 : .35 + rand() * .6, t = rand();
      s.fillStyle = t < .1 ? `rgba(200,220,255,${(.4 + rand() * .5).toFixed(2)})` : t < .16 ? `rgba(255,226,200,${(.4 + rand() * .5).toFixed(2)})` : `rgba(255,255,255,${(.3 + rand() * .6).toFixed(2)})`;
      s.beginPath(); s.arc(x, y, r, 0, Math.PI * 2); s.fill();
    }
    // 반짝이는 밝은 별(따로 그림)
    twinkles = Array.from({ length: M ? 30 : 64 }, () => { const t = rand(); return { x: rand(), y: rand() * .8, r: .8 + rand() * 1.1, ph: rand() * 6.28, sp: .6 + rand() * 1.4, big: rand() < .12, c: t < .18 ? '#bcd4ff' : t < .28 ? '#ffe1c4' : t < .34 ? '#d9c4ff' : '#fff' }; });
    // 지구 밤쪽의 도시 불빛: 덩어리지게
    lights = [];
    for (let c = 0; c < (M ? 26 : 48); c++) {
      const cu = rand() * 2 - 1, cv2 = .08 + Math.pow(rand(), 1.4) * .9, n = 4 + Math.floor(rand() * 14);
      for (let i = 0; i < n; i++) lights.push({ u: cu + gauss() * .03, v: clamp(cv2 + gauss() * .03, .02, 1), r: .5 + rand() * .9, a: .35 + rand() * .65 });
    }
    // 궤도선 아래 깔리는 아주 옅은 긁힌 선과 떠다니는 먼지
    scratches = Array.from({ length: 7 }, () => { const y0 = rand() * H, a = (rand() - .5) * 1.4; return { x0: -W * .1, y0, x1: W * 1.1, y1: y0 + Math.tan(a) * W * 1.2, al: .035 + rand() * .05 }; });
    dust = Array.from({ length: M ? 50 : 110 }, () => ({ x: rand(), y: rand(), r: .5 + rand() * 1.2, a: .12 + rand() * .35, sp: .004 + rand() * .012, ph: rand() * 6.28 }));
    buildAnchors();
    dirty = true;
  }

  /* ---------- 진행도 ---------- */
  const prog = () => {
    const r = nf.getBoundingClientRect(), total = Math.max(1, nf.offsetHeight - innerHeight);
    const rest = Math.max(1, Math.min(innerHeight, root.scrollHeight - innerHeight - (nf.offsetTop + total)));
    return { pre: clamp((innerHeight - r.top) / innerHeight), p: clamp(-r.top / total), post: clamp((-r.top - total) / rest) };
  };

  /* 하늘색: 노을(처음은 지금 페이지 배경색 그대로) → 짙은 남색 → 우주 */
  const SKY = [
    [.16, [74, 66, 140], [150, 112, 168], [236, 160, 150]],
    [.3, [24, 26, 72], [54, 56, 122], [132, 106, 152]],
    [.42, [8, 9, 28], [20, 26, 62], [28, 50, 84]],
    [.56, [4, 5, 14], [11, 15, 42], [16, 40, 60]],
    [1, [3, 4, 11], [10, 13, 36], [14, 36, 54]]];
  const skyAt = p => {
    let prev = [0, cssTop, mix(cssTop, cssBot, .5), cssBot];
    for (const k of SKY) { if (p <= k[0]) { const t = sm((p - prev[0]) / (k[0] - prev[0])); return [mix(prev[1], k[1], t), mix(prev[2], k[2], t), mix(prev[3], k[3], t)]; } prev = k; }
    return [prev[1], prev[2], prev[3]];
  };
  const readCss = () => {
    const cs = getComputedStyle(root), f = v => (v.match(/\d+(\.\d+)?/g) || []).slice(0, 3).map(Number);
    const t = f(cs.getPropertyValue('--sky-top')), b = f(cs.getPropertyValue('--sky-bot'));
    if (t.length === 3) cssTop = t; if (b.length === 3) cssBot = b;
  };

  /* ---------- 그리기 ---------- */
  function draw(P, now) {
    const { p, post } = P;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    // 1) 하늘
    const [top, mid, bot] = skyAt(p);
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, rgb(top)); g.addColorStop(.48, rgb(mid)); g.addColorStop(1, rgb(bot));
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // 2-0) 성운(v55): 남색 한 톤이 심심하지 않도록 보랏빛 · 푸른빛 · 청록빛을 은은하게 겹침
    const neb = sm(seg(p, .3, .7));
    if (neb > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'screen';
      const blob = (x, y, r, c, a2, sy = .6) => { ctx.save(); ctx.translate(x, y); ctx.scale(1, sy); const gg = ctx.createRadialGradient(0, 0, 0, 0, 0, r); gg.addColorStop(0, rgb(c, a2 * neb)); gg.addColorStop(.5, rgb(c, a2 * .45 * neb)); gg.addColorStop(1, rgb(c, 0)); ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill(); ctx.restore(); };
      blob(W * .78, H * .18, W * .42, [92, 58, 150], .38, .55);     // 오른쪽 위 보랏빛
      blob(W * .62, H * .3, W * .3, [150, 80, 140], .16, .45);      // 가운데 옅은 자줏빛
      blob(W * .18, H * .26, W * .38, [40, 78, 170], .32, .6);      // 왼쪽 위 푸른빛
      blob(W * .45, H * .62, W * .55, [26, 110, 128], .22, .32);    // 행성 위 청록빛
      blob(W * .9, H * .55, W * .25, [60, 90, 190], .14, .7);
      ctx.restore();
    }
    // 2) 별과 은하수
    const sa = sm(seg(p, .14, .5)), mw = sm(seg(p, .36, .8));
    if (sa > 0) {
      const oy = -H * .25 * (1 - seg(p, .2, 1)) * .6 - post * H * .04; // 오를수록 별밭이 아주 조금 내려옴
      ctx.globalAlpha = sa * (.55 + .45 * mw);
      ctx.drawImage(starCv, 0, oy, W, H * 1.25);
      const t = now / 1000;
      for (const s of twinkles) {
        const a = sa * (.55 + .45 * Math.sin(t * s.sp + s.ph));
        const x = s.x * W, y = s.y * H + oy * .5;
        ctx.globalAlpha = a; ctx.fillStyle = s.c || '#fff'; ctx.beginPath(); ctx.arc(x, y, s.r, 0, Math.PI * 2); ctx.fill();
        if (s.big) { ctx.globalAlpha = a * .45; ctx.fillRect(x - s.r * 6, y - .4, s.r * 12, .8); ctx.fillRect(x - .4, y - s.r * 6, .8, s.r * 12); }
      }
      ctx.globalAlpha = 1;
    }

    // 3) 행성의 자리(그리기는 WebGL 쪽)
    const a = ease(seg(p, .12, .82)), b = ease(post);
    const limb = lerp(H * 1.03, H * (M ? .8 : .79), a) + b * H * (M ? .1 : .14);
    const R = lerp(Math.max(W, H) * 7, M ? Math.max(W * 1.1, H * .8) : Math.max(W * .92, H * 1.25), a);
    const cx = W * .5, cy = limb + R;
    planet = [cx, cy, R, limb < H + 60 ? 1 : 0];

    // 4) 선 그래픽(v49): 행성을 감싼 궤도 · 표면의 위도·경도선 · 먼지
    lx.setTransform(DPR, 0, 0, DPR, 0, 0); lx.clearRect(0, 0, W, H);
    const L = sm(seg(p, .46, .82));
    if (L > 0) {
      const tt = now / 1000, TAU = Math.PI * 2;
      lx.strokeStyle = '#fff'; lx.fillStyle = '#fff'; lx.lineCap = 'round';
      lx.font = `500 ${M ? 9 : 10}px 'Pretendard Variable', Pretendard, sans-serif`;
      const label = (x, y, t, a = .6, align = 'left') => { lx.globalAlpha = a * L; lx.textAlign = align; lx.fillText(t, x, y); };
      // 긁힌 선(아주 옅게)
      lx.lineWidth = .6;
      for (const s of scratches) { lx.globalAlpha = s.al * L * .8; lx.beginPath(); lx.moveTo(s.x0, s.y0); lx.lineTo(s.x1, s.y1); lx.stroke(); }

      // 행성 표면의 위도·경도선(지구본처럼, 가장자리 위쪽 한 점으로 모임)
      lx.save(); lx.beginPath(); lx.arc(cx, cy, R - 1, 0, TAU); lx.clip();
      const depth = Math.min(H * .5, R * .6);
      for (let i = 1; i <= 8; i++) { const d = Math.pow(i / 8, 1.8) * depth; lx.globalAlpha = .13 * L * (1 - i / 11); lx.lineWidth = .7; lx.beginPath(); lx.arc(cx, cy, R - d, Math.PI * 1.02, Math.PI * 1.98); lx.stroke(); }
      lx.setLineDash([2, 5]);
      for (const k of [-.82, -.56, -.3, 0, .3, .56, .82]) { lx.globalAlpha = .1 * L; lx.beginPath(); lx.ellipse(cx, cy, Math.max(1, Math.abs(k) * R), R, 0, Math.PI, TAU); lx.stroke(); }
      lx.setLineDash([]);
      // (v55: 표면의 좌표 글씨는 뺌)
      lx.restore();

      // 행성을 감싸는 기울어진 궤도 셋: 뒤쪽 절반은 옅게, 앞쪽 절반은 또렷하게, 위성이 천천히 돎
      const ox = cx, oy = limb + H * .06;
      [[1, -.09, .6, 'ORBIT 01 · 400 km', []], [1.32, .06, .42, 'ORBIT 02 · 2,000 km', [3, 5]], [1.7, -.15, .28, 'ORBIT 03 · 35,786 km', [1, 4]]].forEach(([f, rot, al, lab, dash], i) => {
        const rx = W * (M ? .62 : .54) * f, ry = H * .07 * f * (1 + i * .25);
        lx.save(); lx.translate(ox, oy); lx.rotate(rot); lx.lineWidth = .8; lx.setLineDash(dash);
        lx.globalAlpha = al * .45 * L; lx.beginPath(); lx.ellipse(0, 0, rx, ry, 0, Math.PI, TAU); lx.stroke();
        lx.globalAlpha = al * L; lx.beginPath(); lx.ellipse(0, 0, rx, ry, 0, 0, Math.PI); lx.stroke();
        lx.setLineDash([]);
        // 궤도 눈금(작은 마디)
        for (let j = 0; j < 24; j++) { const a = j / 24 * TAU, x = Math.cos(a) * rx, y = Math.sin(a) * ry; lx.globalAlpha = al * (Math.sin(a) > 0 ? .9 : .4) * L; lx.beginPath(); lx.arc(x, y, j % 6 ? .9 : 1.8, 0, TAU); lx.fill(); }
        // 위성
        const a = tt * (.06 / f) + i * 2.1 + p * 1.5, sx = Math.cos(a) * rx, sy = Math.sin(a) * ry, front = Math.sin(a) > 0;
        lx.globalAlpha = L * (front ? .95 : .45); lx.beginPath(); lx.arc(sx, sy, 2.4, 0, TAU); lx.fill();
        lx.globalAlpha = L * (front ? .5 : .2); lx.beginPath(); lx.arc(sx, sy, 7, 0, TAU); lx.stroke();
        // (v55: 궤도 이름 글씨는 뺌)
        lx.restore();
      });

      // (v49: 천체 다이얼·달의 위상·별자리는 뺌)

      // 먼지
      for (const d of dust) {
        const y = ((d.y - tt * d.sp) % 1 + 1) % 1, x = d.x + Math.sin(tt * .3 + d.ph) * .004;
        const yy = lerp(H * .15, limb + 10, y);
        lx.globalAlpha = d.a * L * (.6 + .4 * Math.sin(tt + d.ph)); lx.fillStyle = y > .75 ? '#bff6ee' : '#e6eeff';
        lx.beginPath(); lx.arc(x * W, yy, d.r, 0, TAU); lx.fill();
      }
      lx.globalAlpha = 1; lx.fillStyle = '#fff'; lx.textAlign = 'left';
    }
  }

  /* ---------- 구름 · 글 · 카르만 선 ---------- */
  function overlay(P) {
    const { pre, p } = P;
    for (const c of caps) {
      const i = sm(seg(p, c.a, c.a + .07)), o = c.b < 1 ? sm(seg(p, c.b - .06, c.b)) : 0;
      c.el.style.opacity = (i * (1 - o)).toFixed(3);
      c.el.style.transform = `translate3d(0,${((1 - i) * 22 - o * 22).toFixed(1)}px,0)`;
      c.el.style.filter = i < 1 || o > 0 ? `blur(${((1 - i) * 6 + o * 6).toFixed(1)}px)` : 'none';
    }
    if (karman) {
      const k = seg(p, .36, .6);
      karman.style.transform = `translate3d(0,${lerp(-10, 112, k).toFixed(2)}vh,0)`;
      karman.style.opacity = (sm(seg(k, 0, .08)) * (1 - sm(seg(k, .9, 1)))).toFixed(3);
      const w = sm(seg(p, .34, .44));
      karman.style.setProperty('--w', w.toFixed(3));
    }
  }

  /* ---------- 고도계 ---------- */
  const maxY = () => Math.max(1, root.scrollHeight - innerHeight);
  function buildAnchors() {
    const total = Math.max(1, nf.offsetHeight - innerHeight), nTop = nf.offsetTop, hero = document.getElementById('index');
    const mY = maxY();
    anchors = [
      [0, 1.2, TX('alt.sky', '하늘')],
      [nTop, 12, TX('alt.clouds', '구름 위')],
      [nTop + total * .48, 100, TX('alt.karman', '카르만 선')],
      [nTop + total, 160, ''],
      [mY, 400, TX('alt.orbit', '궤도')]
    ].map(a => [Math.min(a[0], mY), a[1], a[2]]).sort((x, y) => x[0] - y[0]);
    altMarks.innerHTML = anchors.filter(a => a[2]).map(a => `<span style="--y:${(a[0] / mY).toFixed(4)}"><em>${a[2]}</em><small>${a[1] >= 1 ? a[1] + ' km' : '0 m'}</small></span>`).join('');
  }
  const kmAt = y => {
    for (let i = 1; i < anchors.length; i++) {
      const [y0, k0] = anchors[i - 1], [y1, k1] = anchors[i];
      if (y <= y1) { const t = y1 > y0 ? clamp((y - y0) / (y1 - y0)) : 1; return k0 > 0 ? k0 * Math.pow(k1 / k0, t) : lerp(k0, k1, t); }
    }
    return anchors.length ? anchors[anchors.length - 1][1] : 0;
  };
  let altKey = '';
  function altimeter() {
    const y = scrollY, mY = maxY(), f = clamp(y / mY), km = kmAt(y);
    const light = document.body.classList.contains('ha-top') || root.classList.contains('is-night');
    const key = `${y}|${mY}|${light}|${main.hidden}`; if (key === altKey) return; altKey = key;
    alt.style.setProperty('--f', f.toFixed(4));
    altMarks.querySelectorAll('span').forEach(m => m.classList.toggle('near', Math.abs(+m.style.getPropertyValue('--y') - f) < .035));
    alt.classList.toggle('light', light);
    alt.classList.toggle('hide', !!main.hidden);
    if (km < 1) { altNum.textContent = Math.round(km * 1000 / 10) * 10; altUnit.textContent = 'm'; }
    else { altNum.textContent = km < 10 ? km.toFixed(1) : Math.round(km); altUnit.textContent = 'km'; }
  }

  /* ---------- 루프 ---------- */
  let dirty = true, lastP = '', visible = false;
  function frame(now) {
    const P = prog();
    if (P.p <= 0) readCss();                       // 무대에 들어서기 전엔 페이지 하늘색을 그대로 이어받음
    window.__nfP = P.p;                            // 위 메뉴의 밤 색, 다른 구름이 사라지는 시점 등이 이 값을 따름
    const op = sm(seg(P.pre, .05, .55));
    const show = op > 0 && !main.hidden;
    if (show !== visible) { visible = show; bg.style.visibility = show ? 'visible' : 'hidden'; }
    if (show) {
      bg.style.opacity = op.toFixed(3);
      const key = `${P.pre.toFixed(4)}|${P.p.toFixed(5)}|${P.post.toFixed(4)}`;
      const twinkling = P.p > .14 && !reduced; // 먼지·별도 움직이므로 우주에서는 매 프레임 그림
      if (dirty || key !== lastP || twinkling) { draw(P, now); dirty = false; }
      if (sky.ok) {
        const { pre, p } = P, dusk = seg(p, 0, .3), dk = 1 - dusk * .5;
        sky.set({
          sea: sm(pre) * (1 - seg(p, .2, .3)),
          seaTop: .86 + (1 - sm(pre)) * .3 + ease(seg(p, 0, .26)) * 1.05,
          wisp: .9 * Math.sin(Math.PI * seg(p, 0, .24)), rise: p * 9,
          cirrus: .5 * (1 - seg(p, .1, .25)),
          tint: [dk, dk * .9, dk * .92], shadow: [.6, .56, .74],
          planet, glow: seg(p, .12, .34), aur: sm(seg(p, .4, .8))
        });
        sky.draw();
      }
      if (key !== lastP) overlay(P);
      lastP = key;
    }
    altimeter();
    requestAnimationFrame(frame);
  }

  build(); overlay(prog());
  // 오프닝이 끝난 뒤 고도계가 나타남
  (window.__ivGate || Promise.resolve()).then(() => setTimeout(() => alt.classList.add('on'), root.classList.contains('iv-on') ? 3000 : 600));
  requestAnimationFrame(frame);
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(build, 150); });
  addEventListener('load', () => { buildAnchors(); altKey = ''; });
  if ('ResizeObserver' in window) new ResizeObserver(() => { buildAnchors(); altKey = ''; }).observe(main);
})();
