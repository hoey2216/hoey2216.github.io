/* v47 — 오프닝: 구름은 clouds-v47.js 셰이더로(메인 화면과 같은 구름이라 끝 장면이 그대로 이어짐)
   v45 — 첫 화면 오프닝 (약 4.6초, 캔버스 한 장)
   v44의 흰색↔파랑 뒤집기, 구슬·궤도·둥근 창, 시계를 모두 빼고, 한 번의 '상승'으로 정리.
   0.00  옅은 바탕. 지평선이 가운데서 양쪽으로 그어지고, 그 위에 「땅에서,」
   0.85  지평선 위로 새벽 하늘이 아래에서 위로 열림
   1.00  땅이 아래로 물러남(떠오르기 시작) — 지평선과 글자가 함께 아래로 빠짐
   1.60  하늘이 메인 화면의 파랑으로 바뀌고, 작은 구름들이 위에서 아래로 스쳐 지나감
   2.50  구름층이 위에서 내려와 화면을 지나가며 잠깐 하얗게 → 3.70 메인 화면처럼 발 아래에 깔림
   3.80  캔버스가 옅어지며 같은 모습의 메인 화면으로 넘어감 → 4.60 끝
   왼쪽 아래 숫자는 고도(0 m → 1.2 km). 오른쪽 고도계가 이 값에서 이어짐. */
(() => {
  const root = document.documentElement;
  const q = new URLSearchParams(location.search);
  const capture = q.has('capture');
  let resolveGate; window.__ivGate = new Promise(r => (resolveGate = r));
  if (!root.classList.contains('iv-on')) { resolveGate(); return; }

  const TX = window.TXT || ((k, d) => d);
  const word = TX('intro.ground', TX('hero.t1', '땅에서,'));

  const ov = document.createElement('div'); ov.className = 'iv'; ov.setAttribute('aria-hidden', 'true');
  ov.innerHTML = `<canvas class="iv-cv"></canvas><canvas class="iv-gl"></canvas>
    <div class="iv-ui"><span class="iv-name">HOEYOON CHUNG</span><span class="iv-clock">0 m</span><button class="iv-skip" type="button" tabindex="-1">건너뛰기 →</button></div>`;
  document.body.append(ov); root.classList.add('iv-ready');
  const cv = ov.querySelector('canvas'), ctx = cv.getContext('2d');
  const sky = window.SkyGL ? SkyGL(ov.querySelector('.iv-gl'), { scale: .5 }) : { ok: false };
  const ui = ov.querySelector('.iv-ui'), clock = ov.querySelector('.iv-clock');
  let W = 0, H = 0, DPR = 1;
  const size = () => { DPR = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); };
  size(); addEventListener('resize', () => { size(); sky.ok && sky.resize(); });

  /* ---- 도구 ---- */
  const cl = v => Math.max(0, Math.min(1, v));
  const seg = (t, a, b) => cl((t - a) / (b - a));
  const oCub = x => 1 - Math.pow(1 - x, 3), ioCub = x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  const oQuart = x => 1 - Math.pow(1 - x, 4);
  const lerp = (a, b, k) => a + (b - a) * k;
  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mixC = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(',')})`;
  const PAPER = '#f2f6f9', INK = '#2f50a6';
  // 메인 화면과 같은 자리의 하늘색(위→아래). 새벽 하늘은 같은 자리의 옅고 따뜻한 색
  const POS = [0, .22, .44, .62, .78, .92, 1];
  const DAY = ['#2f50a6', '#3d68b9', '#5288cc', '#79aedd', '#a9d3ec', '#d7edf7', '#eef7fb'].map(hex);
  const DAWN = ['#90a8d4', '#a6bbdf', '#bccde6', '#d3ddeb', '#e6e6ea', '#f4e9e1', '#f8eee6'].map(hex);
  const skyGrad = (k, y0 = 0, y1 = H) => { const g = ctx.createLinearGradient(0, y0, 0, y1); POS.forEach((p, i) => g.addColorStop(p, mixC(DAWN[i], DAY[i], k))); return g; };
  const FONT = w => `${w} ${W < 700 ? 14 : 15}px 'Pretendard Variable', Pretendard, 'Apple SD Gothic Neo', 'Malgun Gothic', sans-serif`; // v46: 작은 글씨

  /* ---- 구름 이미지 ---- */
  const A = 'assets/air/';
  const load = src => new Promise(r => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = src; });
  let bank = null, puffs = [];

  /* ---- 시간표 ---- */
  const T_SKY = .85, T_LIFT = 1.0, T_DAY = 1.6, T_BANK = 2.5, T_LAND = 3.7, T_FADE = 3.8, END = 4.6, GO = 1.85;

  // 스쳐 가는 작은 구름: [이미지, 가로 위치(W 비율), 너비(W 비율), 시작 s]
  const PASS = [[2, .62, .26, 1.55], [3, .08, .2, 1.75], [1, .7, .4, 2.0], [0, -.1, .48, 2.2], [2, .38, .34, 2.4]];

  const frame = t => {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    const cam = lerp(1.025, 1, ioCub(seg(t, 0, END)));
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam, cam); ctx.translate(-W / 2, -H / 2);

    // 1) 바탕
    ctx.fillStyle = PAPER; ctx.fillRect(-W, -H, W * 3, H * 3);

    // 2) 지평선의 높이: 처음엔 화면 가운데 조금 아래, 떠오르면 아래로 빠짐
    const lift = ioCub(seg(t, T_LIFT, T_DAY + .9));
    const hy = lerp(H * .6, H * 1.25, lift);

    // 3) 하늘: 지평선에서 위로 열림
    const open = oQuart(seg(t, T_SKY - .15, T_SKY + .9));
    if (open > 0) {
      const top = lerp(hy, -H * .2, open), soft = H * .18;
      const dayK = ioCub(seg(t, T_DAY - .3, T_BANK + .3));
      ctx.save(); ctx.beginPath(); ctx.rect(-W, top - soft, W * 3, hy - top + soft); ctx.clip();
      ctx.fillStyle = skyGrad(dayK); ctx.fillRect(-W, -H, W * 3, H * 3);
      // 열리는 윗가장자리를 부드럽게
      const fg = ctx.createLinearGradient(0, top - soft, 0, top + soft);
      fg.addColorStop(0, PAPER); fg.addColorStop(1, 'rgba(242,246,249,0)');
      ctx.fillStyle = fg; ctx.fillRect(-W, top - soft, W * 3, soft * 2);
      ctx.restore();
      // 지평선 근처의 새벽빛
      const glowA = (1 - dayK) * open * .55;
      if (glowA > 0) { const gg = ctx.createRadialGradient(W * .5, hy, 0, W * .5, hy, W * .55); gg.addColorStop(0, `rgba(255,236,214,${glowA})`); gg.addColorStop(1, 'rgba(255,236,214,0)'); ctx.fillStyle = gg; ctx.fillRect(-W, hy - W * .6, W * 3, W * .6); }
    }

    // 4) 땅: 지평선 아래의 옅은 면과 원근으로 벌어지는 가는 선
    if (hy < H * 1.2) {
      ctx.fillStyle = '#e6ebf0'; ctx.fillRect(-W, hy, W * 3, H * 2);
      const lineA = seg(t, .35, .9);
      ctx.strokeStyle = `rgba(47,80,166,${.16 * lineA})`; ctx.lineWidth = 1;
      for (let i = 1; i <= 6; i++) { const y = hy + Math.pow(i / 6, 1.8) * H * .42; ctx.beginPath(); ctx.moveTo(-W, y); ctx.lineTo(W * 2, y); ctx.stroke(); }
      // 지평선
      const half = W * .75 * ioCub(seg(t, .05, .75));
      ctx.strokeStyle = INK; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(W / 2 - half, hy); ctx.lineTo(W / 2 + half, hy); ctx.stroke();
      const d = oCub(seg(t, .15, .55)); ctx.fillStyle = INK; ctx.globalAlpha = d; ctx.beginPath(); ctx.arc(W / 2, hy, 3.5, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
      // 「땅에서,」 — 지평선 위에 앉아 있다가 함께 내려감
      const wa = oCub(seg(t, .4, 1.0)) * (1 - seg(t, T_LIFT + .25, T_LIFT + .75));
      if (wa > 0) {
        ctx.font = FONT(650); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
        ctx.globalAlpha = wa; ctx.fillStyle = open > .5 ? '#1f3570' : INK;
        ctx.fillText(word.replace(/[,.]$/, ''), W / 2, hy - 16 + (1 - oCub(seg(t, .4, 1.0))) * 12);
        ctx.globalAlpha = 1; ctx.textAlign = 'start';
      }
    }

    // 5·6) 구름은 위쪽 WebGL 캔버스(sky)가 그림 — render() 에서 값만 넘김
    ctx.restore();
  };

  let heroGo = false;
  const render = t => {
    if (!heroGo && t >= GO) { heroGo = true; resolveGate(); }
    frame(t);
    if (sky.ok) {
      // 떠오르는 동안 조각구름이 위에서 아래로 스쳐 가고(rise 가 0 으로 줄어들며 끝은 메인과 같은 자리),
      // T_BANK 부터 구름층 속으로 들어갔다가 윗면이 아래로 내려가 메인 화면의 구름 바다 높이에 멈춤
      const SEA = W <= 900 ? .88 : .9;
      const rise = -3.2 * (1 - ioCub(seg(t, T_LIFT, T_LAND + .1)));
      const dayK = seg(t, T_DAY - .3, T_BANK);
      const k = oCub(seg(t, T_BANK + .35, T_LAND));
      sky.set({
        cirrus: .85 * seg(t, T_DAY - .2, T_DAY + .6),
        wisp: .4 * seg(t, T_LIFT + .3, T_DAY + .3) + .55 * Math.sin(Math.PI * seg(t, T_LIFT + .4, T_BANK + .2)),
        rise,
        sea: seg(t, T_BANK - .1, T_BANK + .3),
        seaTop: lerp(-.9, SEA, k),
        white: .25 * Math.sin(Math.PI * seg(t, T_BANK, T_BANK + .9)),
        tint: [1, lerp(.95, 1, dayK), lerp(.92, 1, dayK)]
      });
      sky.draw();
    }
    ov.style.opacity = (1 - ioCub(seg(t, T_FADE, END))).toFixed(3);
    ui.classList.toggle('w', t >= T_DAY - .1);
    ui.style.opacity = (1 - seg(t, T_FADE - .35, T_FADE + .05)).toFixed(3);
    // 고도: 땅을 떠날 때부터 1.2 km까지
    const m = Math.round(1200 * Math.pow(ioCub(seg(t, T_LIFT, T_LAND)), 1.4));
    clock.textContent = m < 1000 ? `${Math.round(m / 10) * 10} m` : `${(m / 1000).toFixed(1)} km`;
  };

  let done = false, start = 0, offset = 0, rate = 1;
  function skip(e) { if (e.type === 'keydown' && ['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return; if (e.cancelable && e.type !== 'keydown') e.preventDefault(); const now = (performance.now() - start) / 1000 * rate + offset; if (now < T_FADE - .4) { offset = T_FADE - .4; start = performance.now(); rate = 1.4; resolveGate(); } }
  const finish = () => {
    if (done) return; done = true; resolveGate();
    ov.remove(); root.classList.remove('iv-on', 'iv-ready');
    try { sessionStorage.setItem('hc-intro', '1'); } catch (e) {}
    ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => removeEventListener(e, skip, true));
  };
  window.__ivRender = render; window.__ivFinish = finish; window.__ivEnd = END; window.__ivGo = GO;
  const ready = Promise.all([
    document.fonts ? document.fonts.load(FONT(650)).catch(() => {}) : null,
    null
  ]);
  if (capture) { ready.then(() => render(0)); return; }
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  scrollTo(0, 0);
  ['pointerdown', 'keydown', 'wheel', 'touchstart'].forEach(e => addEventListener(e, skip, { capture: true, passive: false }));
  const loop = () => { if (done) return; const t = (performance.now() - start) / 1000 * rate + offset; render(Math.min(t, END)); if (t >= END) finish(); else requestAnimationFrame(loop); };
  // 그림이 늦게 오더라도 1.2초 이상 기다리지 않음
  Promise.race([ready, new Promise(r => setTimeout(r, 1200))]).then(() => requestAnimationFrame(() => { start = performance.now(); loop(); }));
})();
