/* 편집용 준비: 고친 글(texts.js + 편집 중 임시 저장)을 그림책 데이터에 먼저 반영해, 화면이 처음부터 고친 글로 그려지게 */
(() => {
  const KEY = 'hc-site-text-draft';
  const editing = /(^|[?&#])edit\b/.test(location.search + location.hash);
  let draft = {};
  if (editing) { try { draft = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) { draft = {}; } }
  const T = Object.assign({}, window.SITE_TEXT || {}, draft);
  window.__TXT = { T, draft, editing, KEY };
  window.TXT = (k, d) => (k in T ? T[k] : d);
  const P = window.PORTFOLIO; if (!P) return;
  if ('about.title' in T) P.aboutTitle = T['about.title'];
  if ('about.practice' in T) P.practice = T['about.practice'];
  if ('contact.email' in T) P.email = T['contact.email'];
  (P.books || []).forEach(b => ['title', 'subtitle', 'description'].forEach(f => { const k = `book.${b.id}.${f}`; if (k in T) b[f] = T[k]; }));
})();
