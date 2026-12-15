/* 하늘 레이어: 스크롤에 따라 하늘색이 바뀌고, 선으로 그린 모션그래픽이 차례로 등장합니다.
   해(처음) → 궤도(작가 소개) → 여행 경로(대표 작업) → 지평선과 해넘이(아트북)
   → 선이 흩어져 별이 됨(해질녘 장면) → 별이 뜬 밤(연락처)
   모든 움직임은 스크롤 위치로만 계산하므로, 위로 올리면 되감깁니다. */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const NS = 'http://www.w3.org/2000/svg';
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const out = t => 1 - Math.pow(1 - t, 3);
  const lerp = (a, b, t) => a + (b - a) * t;
  const mix = (c0, c1, t) => c0.map((c, i) => Math.round(lerp(c, c1[i], t)));
  const rgb = c => `rgb(${c.join(',')})`;
  let seed = 11; const rand = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };

  const svg = $('sky'), nf = $('nightfall'), nfStage = $('nf-stage'), main = $('main'), header = document.querySelector('.site-header');
  if (!svg || !nf) return;
  const sec = id => $(id);
  const dummy = { style: {} }, text1 = nfStage.querySelector('.nf-text1') || dummy, text2 = nfStage.querySelector('.nf-text2') || dummy;

  const el = (tag, attrs = {}, parent = svg) => { const n = document.createElementNS(NS, tag); for (const k in attrs) n.setAttribute(k, attrs[k]); parent.append(n); return n; };
  const drawable = n => { const len = n.getTotalLength(); n.style.strokeDasharray = `${len} ${len}`; n.style.strokeDashoffset = len; return len; };

  /* 색 */
  const C = { day: [245, 246, 244], noon: [242, 242, 238], gold: [240, 230, 216], dusk: [230, 221, 226], twilight: [207, 211, 227], blue: [109, 120, 152], deep: [38, 52, 79], night: [15, 31, 51] };
  const LINE_DAY = [44, 98, 184], LINE_DUSK = [205, 128, 78], LINE_NIGHT = [156, 194, 240];

  let W, H, M, parts = {}, stars = [];
  function build() {
    W = innerWidth; H = innerHeight; M = W <= 900;
    svg.innerHTML = '';
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    const defs = el('defs');
    const clip = el('clipPath', { id: 'sky-above' }, defs); parts.clipRect = el('rect', { x: -10, y: -10, width: W + 20, height: H }, clip);
    const glow = el('radialGradient', { id: 'sky-glow' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#f3b37a', 'stop-opacity': '.55' }, glow); el('stop', { offset: '100%', 'stop-color': '#f3b37a', 'stop-opacity': '0' }, glow);
    const routeMask = el('mask', { id: 'sky-route-mask', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: H }, defs);

    const R = M ? W * .1 : Math.min(W, H) * .1;
    parts.R = R;
    /* 해: 동심원 세 겹, 해 질 무렵엔 노을빛 번짐 */
    const sunG = el('g', { 'clip-path': 'url(#sky-above)' });
    parts.sunGlow = el('circle', { r: R * 3, fill: 'url(#sky-glow)', opacity: 0 }, sunG);
    parts.sunGroup = el('g', { class: 'sun' }, sunG);
    parts.sun = [el('circle', { r: R, class: 'ln' }, parts.sunGroup), el('circle', { r: R * 1.35, class: 'ln thin' }, parts.sunGroup), el('circle', { r: R * 1.75, class: 'ln thin dash' }, parts.sunGroup)];
    parts.sunLen = parts.sun.slice(0, 2).map(drawable);
    /* 해를 가로지르는 기준선 몇 개 */
    parts.ticks = el('path', { class: 'ln thin', d: `M${-R * 2.4} 0H${-R * 1.95}M${R * 1.95} 0H${R * 2.4}M0 ${-R * 2.4}V${-R * 1.95}M0 ${R * 1.95}V${R * 2.4}` }, parts.sunGroup);

    /* 궤도: 해를 중심으로 기울어진 타원, 위를 도는 작은 점 */
    parts.orbitG = el('g', {});
    parts.orbits = [2.3, 3.1, 4].map((k, i) => el('ellipse', { rx: R * k, ry: R * k * .36, class: i === 1 ? 'ln' : 'ln thin', transform: 'rotate(-16)' }, parts.orbitG));
    parts.orbitLen = parts.orbits.map(drawable);
    parts.sat = el('circle', { r: 3.5, fill: 'var(--sky-line)' }, parts.orbitG);

    /* 여행 경로: 화면을 가로지르는 점선 길과 들르는 지점들 */
    const d = M
      ? `M${-.05 * W} ${.9 * H} C${.3 * W} ${.78 * H} ${.1 * W} ${.6 * H} ${.5 * W} ${.58 * H} S${.95 * W} ${.42 * H} ${1.05 * W} ${.3 * H}`
      : `M${-.04 * W} ${.86 * H} C${.22 * W} ${.6 * H} ${.42 * W} ${.98 * H} ${.6 * W} ${.64 * H} S${.88 * W} ${.3 * H} ${1.04 * W} ${.4 * H}`;
    parts.routeMaskPath = el('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 6 }, routeMask);
    parts.routeLen = drawable(parts.routeMaskPath);
    parts.route = el('path', { d, class: 'ln dash', mask: 'url(#sky-route-mask)' });
    parts.stops = [.14, .33, .52, .71, .9].map(f => {
      const pt = parts.routeMaskPath.getPointAtLength(parts.routeLen * f);
      const g = el('g', { transform: `translate(${pt.x} ${pt.y})` });
      const ring = el('circle', { r: 7, class: 'ln' }, g); el('circle', { r: 2.2, fill: 'var(--sky-line)' }, g);
      return { g, f, ring };
    });

    /* 지평선: 눈금이 달린 가로선, 해가 그 아래로 집니다 */
    parts.horizonY = H * (M ? .78 : .74);
    parts.clipRect.setAttribute('height', parts.horizonY + 10);
    parts.horizon = el('line', { x1: 0, x2: W, y1: parts.horizonY, y2: parts.horizonY, class: 'ln' });
    parts.horizonLen = drawable(parts.horizon);

    /* 달: 은은한 빛무리 + 지구조(어두운 면의 희미한 빛) + 부드러운 경계의 초승달 + 옅은 바다 무늬.
       떠오르는 동안 그림자가 물러나며 초승달이 차오릅니다. */
    const mr = M ? 20 : 28;
    const mg = el('g', {});
    const halo = el('radialGradient', { id: 'sky-moon-halo' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#fff6e6', 'stop-opacity': '.45' }, halo);
    el('stop', { offset: '35%', 'stop-color': '#dfe7f5', 'stop-opacity': '.16' }, halo);
    el('stop', { offset: '100%', 'stop-color': '#9cc2f0', 'stop-opacity': '0' }, halo);
    const face = el('radialGradient', { id: 'sky-moon-face', cx: '35%', cy: '35%', r: '75%' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#fffdf6' }, face);
    el('stop', { offset: '70%', 'stop-color': '#ece6d6' }, face);
    el('stop', { offset: '100%', 'stop-color': '#d6d0c0' }, face);
    const moonSoft = el('filter', { id: 'sky-moon-soft', x: '-50%', y: '-50%', width: '200%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: mr * .09 }, moonSoft);
    const moonMask = el('mask', { id: 'sky-moon-mask', maskUnits: 'userSpaceOnUse', x: -mr * 2, y: -mr * 2, width: mr * 4, height: mr * 4 }, defs);
    el('circle', { r: mr, fill: '#fff' }, moonMask);
    parts.moonShadow = el('circle', { r: mr * 1.02, cx: 0, cy: 0, fill: '#000', filter: 'url(#sky-moon-soft)' }, moonMask);
    parts.moonHalo = el('circle', { r: mr * 3.4, fill: 'url(#sky-moon-halo)' }, mg);
    el('circle', { r: mr, fill: '#b9c6dc', opacity: .08 }, mg);                   // 지구조
    el('circle', { r: mr, fill: 'none', stroke: '#dfe7f5', 'stroke-width': .6, opacity: .18 }, mg);
    const lit = el('g', { mask: 'url(#sky-moon-mask)' }, mg);
    el('circle', { r: mr, fill: 'url(#sky-moon-face)' }, lit);
    [[-.38, -.2, .26], [-.5, .28, .17], [-.12, .45, .12], [-.62, -.05, .1], [-.25, .12, .08]].forEach(([x, y, r]) =>
      el('circle', { cx: x * mr, cy: y * mr, r: r * mr, fill: '#b8b2a2', opacity: .22 }, lit));
    parts.moon = mg; parts.moonR = mr;
    parts.moonPos = M ? [W * .78, H * .2] : [W * .64, H * .2];

    /* 밤의 분위기 요소 */
    const haze = el('radialGradient', { id: 'sky-haze', cx: '50%', cy: '100%', r: '70%' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#e8b9a6', 'stop-opacity': '.42' }, haze);
    el('stop', { offset: '38%', 'stop-color': '#8e86b8', 'stop-opacity': '.22' }, haze);
    el('stop', { offset: '100%', 'stop-color': '#0f1f33', 'stop-opacity': '0' }, haze);
    const blur = el('filter', { id: 'sky-blur', x: '-20%', y: '-50%', width: '140%', height: '200%' }, defs);
    el('feGaussianBlur', { stdDeviation: M ? 18 : 34 }, blur);
    const soft = el('filter', { id: 'sky-soft', x: '-100%', y: '-100%', width: '300%', height: '300%' }, defs);
    el('feGaussianBlur', { in: 'SourceGraphic', stdDeviation: 1.6, result: 'b' }, soft);
    const merge = el('feMerge', {}, soft); el('feMergeNode', { in: 'b' }, merge); el('feMergeNode', { in: 'SourceGraphic' }, merge);
    /* 은하수: 하나의 흐린 띠 대신, 여러 겹의 번진 빛(가운데는 따뜻하게, 가장자리는 푸르게)과
       가운데를 가르는 어두운 먼지 띠, 얼룩진 질감을 겹쳐 자연스럽게 보이도록 합니다. */
    const bx = W * .55, by = H * (M ? .22 : .32), bang = M ? -28 : -14, BL = W * .62, BT = H * (M ? .06 : .085);
    parts.milky = el('g', { class: 'v43-off', transform: `rotate(${bang} ${bx} ${by})`, opacity: 0 });
    const blurL = el('filter', { id: 'mw-bl', x: '-50%', y: '-200%', width: '200%', height: '500%' }, defs); el('feGaussianBlur', { stdDeviation: M ? 26 : 48 }, blurL);
    const blurM = el('filter', { id: 'mw-bm', x: '-50%', y: '-200%', width: '200%', height: '500%' }, defs); el('feGaussianBlur', { stdDeviation: M ? 10 : 18 }, blurM);
    const blurS = el('filter', { id: 'mw-bs', x: '-50%', y: '-200%', width: '200%', height: '500%' }, defs); el('feGaussianBlur', { stdDeviation: M ? 4 : 7 }, blurS);
    // 얼룩 질감: 노이즈를 띠 모양 안에서만 보이게
    const tex = el('filter', { id: 'mw-tex', x: 0, y: 0, width: '100%', height: '100%' }, defs);
    el('feTurbulence', { type: 'fractalNoise', baseFrequency: M ? '.012 .03' : '.006 .018', numOctaves: 4, seed: 7, result: 'n' }, tex);
    el('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 .86  0 0 0 0 .9  0 0 0 0 1  0 0 0 1.6 -.62' }, tex);
    const tmask = el('mask', { id: 'mw-mask', maskUnits: 'userSpaceOnUse', x: bx - BL * 1.3, y: by - BT * 6, width: BL * 2.6, height: BT * 12 }, defs);
    el('ellipse', { cx: bx, cy: by, rx: BL * .95, ry: BT * 1.5, fill: '#fff', filter: 'url(#mw-bl)' }, tmask);
    const E = (cx, cy, rx, ry, fill, op, f) => el('ellipse', { cx: bx + cx * BL, cy: by + cy * BT, rx: rx * BL, ry: ry * BT, fill, opacity: op, filter: `url(#${f})` }, parts.milky);
    E(0, 0, 1.15, 2.6, '#6f80b8', .28, 'mw-bl');      // 넓은 푸른 기운
    E(-.05, .1, .8, 1.5, '#9fb2e6', .32, 'mw-bl');    // 띠 본체
    E(.12, -.1, .42, 1.0, '#e9d6cf', .24, 'mw-bl');    // 따뜻한 중심부
    E(-.38, .2, .26, .7, '#c9d4f4', .25, 'mw-bm');    // 곁가지 빛 덩어리
    E(.48, -.25, .2, .55, '#d7dcf2', .2, 'mw-bm');
    el('rect', { x: bx - BL * 1.3, y: by - BT * 6, width: BL * 2.6, height: BT * 12, filter: 'url(#mw-tex)', mask: 'url(#mw-mask)', opacity: .35 }, parts.milky);
    E(.02, .05, .5, .3, '#0f1f33', .3, 'mw-bm');   // 가운데 어두운 먼지 띠
    E(.32, -.15, .2, .22, '#0f1f33', .22, 'mw-bm');
    E(-.28, .22, .16, .2, '#0f1f33', .18, 'mw-bm');
    parts.haze = el('rect', { class: 'v43-off', x: 0, y: H * .35, width: W, height: H * .65, fill: 'url(#sky-haze)', opacity: 0 });
    // 은하수를 따라 흩뿌린 아주 작은 별
    parts.dust = el('g', { class: 'v43-off' }); parts.dust.style.opacity = 0;
    seed = 41;
    for (let i = 0; i < (M ? 110 : 240); i++) {
      const u = rand() * 2 - 1, v = (rand() + rand() + rand() - 1.5) * .9;
      const ang = bang * Math.PI / 180, lx = u * BL * (1 - Math.abs(v) * .3), ly = v * BT * 1.3;
      const rx = bx + lx * Math.cos(ang) - ly * Math.sin(ang), ry = by + lx * Math.sin(ang) + ly * Math.cos(ang);
      el('circle', { cx: rx.toFixed(1), cy: ry.toFixed(1), r: (.35 + rand() * .55).toFixed(2), fill: '#fff', opacity: (.25 + rand() * .5).toFixed(2) }, parts.dust);
    }
    parts.shoot = el('line', { x1: 0, y1: 0, x2: M ? 70 : 120, y2: M ? -26 : -44, stroke: 'url(#sky-trail)', 'stroke-width': 1.4, 'stroke-linecap': 'round', opacity: 0 });
    const trail = el('linearGradient', { id: 'sky-trail', x1: '0', y1: '0', x2: '1', y2: '0' }, defs);
    el('stop', { offset: '0%', 'stop-color': '#fff', 'stop-opacity': '.95' }, trail); el('stop', { offset: '100%', 'stop-color': '#fff', 'stop-opacity': '0' }, trail);

    /* 별: 여행 경로와 궤도 위의 점에서 출발해 하늘로 흩어집니다 */
    seed = 11;
    const n = M ? 42 : 78;
    stars = [];
    const starG = el('g', { filter: 'url(#sky-soft)' });
    for (let i = 0; i < n; i++) {
      const pt = parts.routeMaskPath.getPointAtLength(parts.routeLen * (.04 + rand() * .92));
      const s = el('circle', { r: 0, class: 'star' }, starG);
      s.style.animationDelay = `-${(rand() * 3.4).toFixed(2)}s`;
      const sx1 = rand() * W; stars.push({ s, x0: null, y0: null, x1: sx1, y1: H * (.08 + rand() * (M ? .6 : .58)), r: .7 + rand() * (rand() < .15 ? 1.6 : .9), d: rand() });
    }
    parts.const = []; // 별자리 대신 마지막엔 그림들의 우주(universe.js)가 자리합니다.
    parts.horizon.style.display = 'none';
    parts.clipRect.setAttribute('height', H * 3); // 지평선이 없으니 해를 자르지 않고 서서히 흐려지게
    parts.orbitG.style.display = 'none'; parts.route.style.display = 'none'; parts.stops.forEach(o => { o.g.style.display = 'none'; });
    lastKey = '';
  }

  /* 섹션 진행도: 섹션 윗부분이 화면 아래에 닿을 때 0, 아랫부분이 화면 위를 지날 때 1 */
  const through = node => { const r = node.getBoundingClientRect(); return clamp((innerHeight - r.top) / (r.height + innerHeight)); };
  const nfProgress = () => { if (typeof window.__nfP === 'number') return window.__nfP; const r = nf.getBoundingClientRect(), H = innerHeight; return clamp((H * .6 - r.top) / (r.height + H * .9)); }; // v37: 밤하늘 구간을 지나는 동안 천천히 어두워짐

  let lastKey = '';
  function render() {
    const y = scrollY;
    const pHero = through(sec('index')), pAbout = through(sec('about')), pWorks = through(sec('works')), pBooks = through(sec('artbooks'));
    const pN = reduced ? (nf.getBoundingClientRect().top <= innerHeight * .5 ? 1 : 0) : nfProgress();
    const key = [y, W, H, pN.toFixed(4)].join(); if (key === lastKey) return; lastKey = key;

    /* 하루의 흐름 g: 0(처음) → 1(아트북 끝) */
    const g = clamp(.08 * pHero + .27 * pAbout + .33 * pWorks + .32 * pBooks);
    // 하늘색 (v37): 화면 위와 아래 두 색으로 된 하늘. 낮의 맑은 파랑 → 한낮 → 오후 햇살 → 노을 → 땅거미 → 밤
    const STOPS = [
      [0,   [76, 116, 190], [226, 239, 249]],  // 처음: 메인의 하늘과 이어지는 맑은 파랑
      [.22, [138, 178, 222], [233, 241, 248]], // 작가 소개: 높고 옅은 낮 하늘
      [.5,  [178, 201, 228], [245, 238, 226]], // 대표 작업: 오후, 아래에서 햇살이 따뜻하게
      [.78, [184, 176, 211], [245, 214, 192]], // 아트북: 노을, 위는 연보라 아래는 살구빛
      [1,   [150, 146, 196], [238, 196, 180]]  // 아트북 끝: 해가 막 진 하늘
    ];
    const NIGHT = [
      [0,   [150, 146, 196], [238, 196, 180]],
      [.12, [92, 98, 150],   [206, 166, 172]], // 땅거미
      [.26, [44, 56, 104],   [118, 116, 156]], // 푸른 시간
      [.38, [20, 30, 62],    [46, 58, 98]],
      [.5,  [9, 16, 36],     [20, 33, 60]]     // 밤
    ];
    const pick = (list, t) => { for (let i = 1; i < list.length; i++) { if (t <= list[i][0]) { const k = (t - list[i - 1][0]) / (list[i][0] - list[i - 1][0]); const e = k * k * (3 - 2 * k); return [mix(list[i - 1][1], list[i][1], e), mix(list[i - 1][2], list[i][2], e)]; } } const l = list[list.length - 1]; return [l[1], l[2]]; };
    let [top, bot] = pick(STOPS, g);
    if (pN > 0 || nf.getBoundingClientRect().top < innerHeight) [top, bot] = pick(NIGHT, clamp(pN, 0, .5));
    const c = mix(top, bot, .62);
    root.style.setProperty('--sky-top', rgb(top)); root.style.setProperty('--sky-bot', rgb(bot));
    root.style.setProperty('--sky', rgb(c));
    window.__dayG = g; window.__nightP = pN;
    // 선 색: 낮엔 파랑, 노을엔 주황빛, 밤엔 별빛
    const lc = pN > .3 ? mix(LINE_DUSK, LINE_NIGHT, seg(pN, .3, .5)) : mix(LINE_DAY, LINE_DUSK, seg(g, .6, .95));
    svg.style.setProperty('--sky-line', rgb(lc));

    if (reduced) { staticNight(pN); return; }

    /* 해: 처음 열 때 그려지고, 하루를 따라 오른쪽 아래로 내려가 지평선 아래로 집니다 */
    const R = parts.R;
    const sx = lerp(M ? .76 * W : .78 * W, M ? .84 * W : .88 * W, g);
    const sy = lerp(M ? .7 * H : .3 * H, parts.horizonY + R * 1.9, Math.pow(seg(g, .15, 1), 1.6));
    parts.sunGroup.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
    parts.sunGlow.setAttribute('cx', sx); parts.sunGlow.setAttribute('cy', sy);
    parts.sunGlow.setAttribute('opacity', (seg(g, .55, .8) * (1 - seg(g, .86, 1) * .5) * (1 - seg(pN, .05, .2))).toFixed(3));
    const intro = sunIntro;
    parts.sun.slice(0, 2).forEach((n, i) => { n.style.strokeDashoffset = (parts.sunLen[i] * (1 - out(seg(intro, i * .2, .8 + i * .2)))).toFixed(1); });
    parts.sun[2].style.opacity = seg(intro, .6, 1) * .55;
    parts.ticks.style.opacity = seg(intro, .7, 1) * .55;
    // 작가 소개·대표 작업처럼 글이 많은 구간에선 해를 옅게, 해 질 무렵 다시 또렷하게
    const quiet = seg(g, .05, .14) * (1 - seg(g, .64, .78));
    parts.sunGroup.style.opacity = ((1 - .62 * quiet) * (1 - seg(g, .8, .97)) * (1 - seg(pN, .1, .25))).toFixed(3);

    /* 궤도: 작가 소개 동안 한 줄씩 그려지고, 점 하나가 궤도를 돕니다 */
    parts.orbitG.setAttribute('transform', `translate(${sx.toFixed(1)} ${sy.toFixed(1)})`);
    parts.orbits.forEach((o, i) => { o.style.strokeDashoffset = (parts.orbitLen[i] * (1 - ease(seg(pAbout, .12 + i * .1, .5 + i * .1)))).toFixed(1); });
    const ang = (pAbout + pWorks) * Math.PI * 2.2, orx = R * 3.1, ory = orx * .36, rot = -16 * Math.PI / 180;
    const ox = Math.cos(ang) * orx, oy = Math.sin(ang) * ory;
    parts.sat.setAttribute('cx', (ox * Math.cos(rot) - oy * Math.sin(rot)).toFixed(1));
    parts.sat.setAttribute('cy', (ox * Math.sin(rot) + oy * Math.cos(rot)).toFixed(1));
    parts.sat.style.opacity = seg(pAbout, .5, .6);
    parts.orbitG.style.opacity = (.4 * (1 - seg(g, .8, .98)) * (1 - seg(pN, 0, .15))).toFixed(3);

    /* 여행 경로: 대표 작업을 지나며 길이 이어지고, 지점마다 작은 고리가 켜집니다 */
    const rd = ease(seg(pWorks, .14, .62));
    parts.routeMaskPath.style.strokeDashoffset = (parts.routeLen * (1 - rd)).toFixed(1);
    parts.stops.forEach(s => { const v = seg(rd, s.f, s.f + .06); s.g.style.opacity = v; s.ring.setAttribute('r', (7 + (1 - v) * 10).toFixed(1)); });
    const routeFade = 1 - seg(pN, .14, .32); // 해가 진 뒤 길은 별로 흩어집니다
    parts.route.style.opacity = (routeFade * .75).toFixed(3); parts.stops.forEach(s => { s.g.style.opacity = s.g.style.opacity * routeFade; });

    /* 지평선: 아트북에서 그어지고, 밤에는 희미하게 남습니다 */
    const hd = ease(seg(pBooks, .1, .45));
    parts.horizon.style.strokeDashoffset = (parts.horizonLen * (1 - hd)).toFixed(1);
    parts.horizon.style.opacity = (1 - seg(pN, .22, .45)).toFixed(3);
    // 밤의 분위기: 지평선 너머 노을빛 안개, 은하수, 부드러운 별빛
    const dream = seg(pN, .35, .75);
    parts.haze.setAttribute('opacity', (dream * .9).toFixed(3));
    parts.milky.setAttribute('opacity', (dream * (M ? .6 : .95)).toFixed(3));
    parts.dust.style.opacity = dream.toFixed(3);
    nightLevel = pN;

    /* 밤: 길 위의 점들이 떠올라 별이 되고, 달이 그려지고, 별자리가 이어집니다 */
    for (const st of stars) {
      const t = out(seg(pN, .16 + st.d * .22, .42 + st.d * .22));
      const x = st.x1, yy = st.y1;
      st.s.setAttribute('cx', x.toFixed(1)); st.s.setAttribute('cy', yy.toFixed(1));
      st.s.setAttribute('r', st.r.toFixed(2));
      st.s.style.opacity = (t * .85).toFixed(3);
      st.s.classList.toggle('tw', t >= 1);
    }
    const md = ease(seg(pN, .46, .64));
    parts.moon.setAttribute('transform', `translate(${parts.moonPos[0]} ${(parts.moonPos[1] + (1 - md) * 40).toFixed(1)})`);
    parts.moon.style.opacity = seg(pN, .44, .56).toFixed(3);
    // 그림자가 오른쪽으로 물러나며 초승달이 차오름(그믐 → 초승달)
    parts.moonShadow.setAttribute('cx', (parts.moonR * (.12 + .5 * ease(seg(pN, .46, .78)))).toFixed(2));
    parts.moonShadow.setAttribute('cy', (-parts.moonR * .08).toFixed(2));
    parts.moonHalo.setAttribute('opacity', (seg(pN, .55, .8) * (.85 + .15 * Math.sin(performance.now() / 2400))).toFixed(3));
    parts.const.forEach((o, i) => { o.p.style.strokeDashoffset = (o.len * (1 - ease(seg(pN, .62 + i * .05, .78 + i * .05)))).toFixed(1); });

    /* 해질녘 장면의 문장 */
    text1.style.opacity = (1 - seg(pN, .3, .38)).toFixed(3);
    text1.style.color = pN > .2 ? 'var(--night-ink)' : '';
    text1.style.translate = `0 ${(-seg(pN, .3, .38) * 18).toFixed(1)}px`;
    text2.style.opacity = seg(pN, .76, .86).toFixed(3);
    text2.style.translate = `0 ${((1 - seg(pN, .76, .88)) * 18).toFixed(1)}px`;

    nightHeader(pN);
  }

  /* 동작 줄이기: 움직임 없이 낮엔 해, 밤엔 별과 달만 */
  function staticNight(pN) {
    const night = pN >= 1;
    const R = parts.R;
    parts.sunGroup.setAttribute('transform', `translate(${M ? .76 * W : .78 * W} ${M ? .7 * H : .3 * H})`);
    parts.sun.forEach(n => { n.style.strokeDashoffset = 0; });
    parts.sunGroup.style.opacity = night ? 0 : 1; parts.sunGlow.setAttribute('opacity', 0);
    parts.orbitG.style.opacity = 0; parts.route.style.opacity = 0; parts.stops.forEach(s => { s.g.style.opacity = 0; });
    parts.horizon.style.strokeDashoffset = 0; parts.horizon.style.opacity = 0;
    parts.haze.setAttribute('opacity', night ? .9 : 0); parts.milky.setAttribute('opacity', night ? (M ? .6 : .95) : 0); parts.dust.style.opacity = night ? 1 : 0;
    stars.forEach(st => { st.s.setAttribute('cx', st.x1); st.s.setAttribute('cy', st.y1); st.s.setAttribute('r', st.r); st.s.style.opacity = night ? 1 : 0; });
    parts.moon.setAttribute('transform', `translate(${parts.moonPos[0]} ${parts.moonPos[1]})`); parts.moonShadow.setAttribute('cx', parts.moonR * .62); parts.moon.style.opacity = night ? 1 : 0;
    parts.const.forEach(o => { o.p.style.strokeDashoffset = night ? 0 : o.len; });
    text1.style.opacity = 0;
    nightHeader(night ? 1 : 0);
  }

  let nightLevel = 0;
  function shootingStar() {
    if (!reduced && nightLevel > .7 && document.visibilityState === 'visible' && parts.shoot) {
      const x = W * (.35 + Math.random() * .55), y = H * (.06 + Math.random() * .3), dx = -(M ? 160 : 300), dy = M ? 60 : 110;
      parts.shoot.animate([{ transform: `translate(${x}px, ${y}px)`, opacity: 0 }, { opacity: .9, offset: .25 }, { transform: `translate(${x + dx}px, ${y + dy}px)`, opacity: 0 }], { duration: 1300, easing: 'cubic-bezier(.3,0,.6,1)' });
    }
    setTimeout(shootingStar, 6000 + Math.random() * 6000);
  }
  setTimeout(shootingStar, 4000);

  function nightHeader(pN) {
    const contact = $('contact');
    const under = contact && contact.getBoundingClientRect().top <= header.offsetHeight;
    root.classList.toggle('is-night', !main.hidden && (pN > .32 || under));
  }

  /* 처음 열 때 해가 그려지는 짧은 등장(1.6초). 그 뒤로는 스크롤만 따라갑니다. */
  let sunIntro = reduced ? 1 : 0;
  function introLoop(t0) {
    const step = now => { sunIntro = clamp((now - t0) / 1600); lastKey = ''; render(); if (sunIntro < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  /* 메인·대표 작업 시차 */
  const hero = $('index'), heroCopy = hero && hero.querySelector('.hero-copy'), heroImg = hero && hero.querySelector('.hero-art');
  const works = [...document.querySelectorAll('.featured-work')], rates = [0, -.07, .05];
  function parallax() {
    if (reduced) return;
    const y = scrollY, h = hero ? hero.offsetHeight : 0;
    if (hero && y < h * 1.2) {
      heroCopy.style.translate = `0 ${(y * .28).toFixed(1)}px`;
      heroCopy.style.opacity = (1 - clamp(y / (h * .75))).toFixed(3);
      if (heroImg) heroImg.style.translate = `0 ${(y * .12).toFixed(1)}px`;
    }
    if (innerWidth > 900 && !root.classList.contains('fp')) works.forEach((w, i) => { const r = w.getBoundingClientRect(); if (r.bottom < -200 || r.top > innerHeight + 200) return; w.style.translate = `0 ${((r.top + r.height / 2 - innerHeight / 2) * (rates[i] || 0)).toFixed(1)}px`; });
    else works.forEach(w => { w.style.translate = ''; });
  }

  let tick = false;
  const frame = () => { tick = false; render(); parallax(); };
  const request = () => { if (!tick) { tick = true; requestAnimationFrame(frame); } };
  build(); frame();
  if (!reduced) {
    // 메인 그림 등장과 함께 해가 그려지도록, 화면이 보일 때 시작
    const start = () => introLoop(performance.now() + 350);
    if (document.visibilityState === 'visible') start(); else document.addEventListener('visibilitychange', start, { once: true });
  }
  addEventListener('scroll', request, { passive: true });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (Math.abs(innerWidth - W) > 2 || Math.abs(innerHeight - H) > 120) build(); lastKey = ''; request(); }, 120); });
  new MutationObserver(() => { lastKey = ''; request(); }).observe(main, { attributes: true, attributeFilter: ['hidden'] });
})();
