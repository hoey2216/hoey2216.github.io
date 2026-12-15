/* v44 부드러운 스크롤: 마우스 휠로 내릴 때 페이지가 툭툭 끊기지 않고 미끄러지듯 따라옴.
   - 휠 한 번이 바로 그만큼 뛰지 않고, 목표 위치를 정한 뒤 약 0.6초에 걸쳐 천천히 다가감.
   - 아트북 무대처럼 휠을 직접 쓰는 곳(이벤트를 이미 처리한 곳), 가로로 스크롤되는 목록, 책 보기 화면, 오프닝 중에는 손대지 않음.
   - 키보드·스크롤바·메뉴 이동은 원래대로. 터치 기기와 '동작 줄이기' 설정에서는 쓰지 않음. */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (matchMedia('(hover: none) and (pointer: coarse)').matches) return;
  const root = document.documentElement;
  let target = scrollY, cur = scrollY, running = false, last = 0, selfScroll = false, lastSet = scrollY;
  const maxY = () => root.scrollHeight - innerHeight;
  const clamp = v => Math.max(0, Math.min(maxY(), v));
  const scrollable = el => {
    for (let n = el; n && n !== document.body && n !== root; n = n.parentElement) {
      if (!(n instanceof Element)) continue;
      const cs = getComputedStyle(n);
      if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 2) return true;
      if (n.tagName === 'DIALOG') return true;
    }
    return false;
  };
  const blocked = e => e.defaultPrevented || e.ctrlKey || root.classList.contains('iv-on') || document.body.classList.contains('locked') ||
    !document.getElementById('reader')?.hidden || !document.getElementById('artwork-detail')?.hidden || scrollable(e.target);
  const step = now => {
    if (Math.abs(scrollY - lastSet) > 2) { running = false; cur = target = scrollY; return; }   // 메뉴·키보드 등 다른 이동이 끼어들면 양보
    const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
    const k = 1 - Math.exp(-dt * 7.5);
    cur += (target - cur) * k;
    if (Math.abs(target - cur) < .4) cur = target;
    selfScroll = true; window.scrollTo({ top: cur, behavior: 'instant' }); lastSet = scrollY;
    if (cur !== target) requestAnimationFrame(step); else running = false;
  };
  addEventListener('wheel', e => {
    if (blocked(e)) return;
    const dx = Math.abs(e.deltaX), dy = Math.abs(e.deltaY); if (dx > dy) return;
    let d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
    d = Math.max(-260, Math.min(260, d));     // 한 번에 너무 멀리 가지 않도록
    e.preventDefault();
    if (!running) { cur = scrollY; target = scrollY; }
    target = clamp(target + d);
    if (!running) { running = true; last = performance.now(); lastSet = scrollY; requestAnimationFrame(step); }
  }, { passive: false });
  // 키보드·스크롤바·메뉴로 움직였을 때는 목표를 따라 맞춤
  addEventListener('scroll', () => { if (selfScroll) { selfScroll = false; return; } if (!running) { cur = target = scrollY; } }, { passive: true });
  addEventListener('resize', () => { target = clamp(target); });
})();
