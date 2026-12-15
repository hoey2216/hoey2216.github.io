/* 글 편집 모드 — 주소 끝에 ?edit 를 붙이면 켜져요.
   [data-t] 가 붙은 글자를 눌러 바로 고치고, 고친 내용은 이 브라우저에 임시 저장돼요. '파일로 저장'을 누르면 texts.js 가 내려받아져요. */
(() => {
  const S = window.__TXT; if (!S) return;
  const { T, draft, editing, KEY } = S;
  const P = window.PORTFOLIO;
  const multi = k => /^(about\.title|book\.[^.]+\.subtitle)$/.test(k);
  const view = (k, v) => k.endsWith('.subtitle') && k.startsWith('book.') ? v.replace(/\n/g, ' · ') : k === 'contact.email' ? `${v} ↗` : v;
  const store = (k, t) => { t = t.replace(/ /g, ' ').replace(/\s+$/,'');
    if (k.endsWith('.subtitle') && k.startsWith('book.')) return t.split(/\s*·\s*/).join('\n');
    if (k === 'contact.email') return t.replace(/\s*↗\s*$/, '').trim();
    return t; };
  const setEl = (el, k) => { if (!(k in T)) return; const v = view(k, T[k]); if (el.textContent !== v) el.textContent = v; };
  // 처음 열 때: 고친 글을 고정된 자리의 글자에 반영
  const applyAll = root => (root.querySelectorAll ? root : document).querySelectorAll('[data-t]').forEach(el => { if (document.activeElement !== el) setEl(el, el.dataset.t); });
  applyAll(document);
  const arc = document.querySelector('.ha-orbit textPath'); if (arc && 'hero.arc' in T) arc.textContent = T['hero.arc'];
  if (!editing) return;

  /* ---------- 편집 모드 ---------- */
  document.documentElement.classList.add('editing');
  const bar = document.createElement('div'); bar.className = 'ed-bar'; bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', '글 편집 도구');
  bar.innerHTML = `<b>✎ 글 편집 모드</b><span class="ed-help">점선이 보이는 글자를 눌러 고치세요. 고친 내용은 이 브라우저에 바로 임시 저장돼요.</span><span class="ed-count"></span>
    <button class="ed-save">파일로 저장 (texts.js)</button><button class="ed-reset">처음 글로 되돌리기</button><button class="ed-exit">편집 끝내기</button>`;
  document.body.append(bar);
  const count = () => { const n = Object.keys(draft).length; bar.querySelector('.ed-count').textContent = n ? `고친 곳 ${n}` : '아직 고친 곳 없음'; };
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(draft)); } catch (_) {} count(); };
  count();

  const arm = el => { if (el.dataset.edArmed) return; el.dataset.edArmed = '1'; try { el.contentEditable = 'plaintext-only'; } catch (_) {} if (el.contentEditable !== 'plaintext-only') el.contentEditable = 'true'; el.spellcheck = false; };
  const scan = root => { (root.querySelectorAll ? root : document).querySelectorAll('[data-t]').forEach(arm); if (root.matches && root.matches('[data-t]')) arm(root); };
  scan(document);
  new MutationObserver(ms => ms.forEach(m => { m.addedNodes.forEach(n => n.nodeType === 1 && scan(n)); if (m.type === 'attributes' && m.target.dataset.t) { m.target.removeAttribute('data-ed-armed'); arm(m.target); } })).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-t'] });

  // 글을 고치는 동안 링크·버튼이 눌려 다른 곳으로 가지 않게
  document.addEventListener('click', e => { if (e.target.closest('.ed-bar')) return; const el = e.target.closest('[data-t]'); if (el) { e.preventDefault(); e.stopPropagation(); el.focus(); } }, true);
  document.addEventListener('keydown', e => { const el = e.target.closest && e.target.closest('[data-t]'); if (!el) return; if (e.key === 'Enter' && !(multi(el.dataset.t) && e.shiftKey)) { e.preventDefault(); el.blur(); } if (e.key === 'Escape') el.blur(); e.stopPropagation(); }, true);
  document.addEventListener('input', e => { const el = e.target.closest && e.target.closest('[data-t]'); if (!el) return; const k = el.dataset.t, v = store(k, el.innerText);
    T[k] = v; draft[k] = v; save(); sync(k, v, el); });
  // 같은 글이 다른 곳에도 있으면 함께 바꾸고, 데이터에도 반영
  const sync = (k, v, src) => {
    document.querySelectorAll(`[data-t="${CSS.escape(k)}"]`).forEach(o => { if (o !== src) o.textContent = view(k, v); });
    if (!P) return;
    if (k === 'about.title') P.aboutTitle = v; if (k === 'about.practice') P.practice = v;
    if (k === 'contact.email') { P.email = v; document.querySelectorAll('[data-t="contact.email"]').forEach(a => { if (a.href) a.href = `mailto:${v}`; }); }
    const m = k.match(/^book\.([^.]+)\.(title|subtitle|description)$/); if (m) { const b = P.books.find(x => x.id === m[1]); if (b) b[m[2]] = v; }
    const w = k.match(/^works\.(\d+)$/); if (w && window.__picks) { const p = window.__picks[+w[1] - 1]; if (p) p[2] = v; const l = document.querySelectorAll('.fs-list li')[+w[1] - 1]; if (l) { const t = l.querySelector('.l'); if (t && t.firstChild) t.firstChild.nodeValue = v; } }
  };
  // 하늘의 둥근 글(SVG)은 눌러서 고치기
  if (arc) { arc.parentNode.style.pointerEvents = 'auto'; arc.parentNode.style.cursor = 'text'; document.querySelector('.ha').style.pointerEvents = 'none';
    const svgTxt = arc.parentNode; svgTxt.classList.add('ed-svg');
    const hit = document.createElement('button'); hit.className = 'ed-arc'; hit.textContent = '✎ 하늘 위 문장 고치기'; document.querySelector('#index').append(hit);
    hit.addEventListener('click', () => { const v = prompt('하늘 위 문장', arc.textContent); if (v == null) return; arc.textContent = v; T['hero.arc'] = v; draft['hero.arc'] = v; save(); }); }

  bar.querySelector('.ed-save').addEventListener('click', () => {
    const out = Object.assign({}, window.SITE_TEXT || {}, draft);
    const src = `/* 사이트에 보이는 글 중 직접 고친 내용이 여기에 모여요.\n   고치는 법: 주소 끝에 ?edit 를 붙여 열기(예: index.html?edit) → 글자를 눌러 고치기 → 아래 막대의 '파일로 저장'.\n   내려받은 texts.js 를 이 파일 자리에 바꿔 넣으면 모두에게 그대로 보여요. 비어 있으면 원래 글이 나와요. */\nwindow.SITE_TEXT = ${JSON.stringify(out, null, 2)};\n`;
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); a.download = 'texts.js'; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  });
  bar.querySelector('.ed-reset').addEventListener('click', () => { if (!confirm('이 브라우저에 임시 저장된 고친 글을 모두 지우고 처음 글로 되돌릴까요?')) return; try { localStorage.removeItem(KEY); } catch (_) {} location.reload(); });
  bar.querySelector('.ed-exit').addEventListener('click', () => { location.href = location.pathname; });
})();
