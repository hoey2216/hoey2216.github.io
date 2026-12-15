(() => {
  'use strict';
  const P=window.PORTFOLIO, $=id=>document.getElementById(id);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const state={book:null,spread:0,opened:false,busy:false,returning:false,bookReturn:null,detail:null,detailOrigin:'reader',returnScroll:0,focusReturn:null,pendingRoute:false};
  const bookCards=new Map();
  let returnAnimations=[];
  if('scrollRestoration' in history)history.scrollRestoration='manual';
  const esc=value=>String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pushRoute=(...a)=>{try{history.pushState(...a);}catch(e){}};
  const pad=n=>String(n).padStart(2,'0');
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,reduced.matches?0:ms));
  function setUnit(){document.documentElement.style.setProperty('--u',`${innerWidth/1920}px`);}
  setUnit();document.documentElement.classList.add('js');
  $('intro-text').innerHTML=P.intro.map(esc).join('<br>');$('about-heading').textContent=P.aboutTitle;$('about-text').textContent=P.about;$('practice-text').textContent=P.practice;
  for(const [label,value] of [['이메일',P.email],['인스타그램',P.instagram]])if(value){const a=document.createElement('a');a.textContent=`${label==='이메일'?value:label} ↗`;if(label==='이메일')a.dataset.t='contact.email';a.href=label==='이메일'?`mailto:${value}`:value;if(label!=='이메일'){a.target='_blank';a.rel='noopener noreferrer';}$('contact-lines').append(a);}
  if(!P.email&&!P.instagram)$('contact-lines').innerHTML='<p>이메일 · 소셜 채널</p><p class="contact-pending">연락처를 준비하고 있습니다.</p>';
  /* v57 펼침면 구성: 보통은 두 작품씩 한 장, "wide" 작품은 한 장 전체(두 쪽에 걸쳐). 쪽수는 여기서 계산 */
  P.books.forEach(book=>{const sp=[];let pend=null;for(const a of book.artworks){if(a.wide){if(pend){sp.push({l:pend,r:null});pend=null;}sp.push({wide:a});}else if(pend){sp.push({l:pend,r:a});pend=null;}else pend=a;}if(pend)sp.push({l:pend,r:null});book._spreads=sp;book.pages=sp.length*2;});
  const spreadArts=(book,i)=>{const s=book._spreads[i];return s?(s.wide?[s.wide]:[s.l,s.r].filter(Boolean)):[];};
  function coverMarkup(book){return `<span class="cover-design ${esc(book.id)}"><img src="${esc(book.cover)}" alt="${esc(book.title)} 표지" loading="lazy" draggable="false"><span class="volume">${esc(book.volume)}</span><span class="cover-title">${book.display.map(esc).join('\n')}</span><span class="cover-subtitle">${esc(book.subtitle)}</span><span class="cover-author">HOEYOON CHUNG</span></span>`;}
  P.books.forEach((book,i)=>{
    const card=document.createElement('article');card.className=`book-card${book.pageHeight>book.pageWidth?' portrait':''}`;card.style.setProperty('--cover-ratio',`${book.pageWidth}/${book.pageHeight}`);
    card.innerHTML=`<button class="cover-slot" aria-label="${esc(book.title)} 표지 보기"><span class="cover-preview">${coverMarkup(book)}</span></button><h3>${esc(book.title)}</h3><p class="book-info"><span>${esc(book.description)} · ${book.id==='jalgagae'?'장면':'작품'} ${book.artworks.length}${book.id==='jalgagae'?'개':'점'}</span><span>${pad(i+1)}</span></p><span class="book-rule"><span class="rule-asset"><img src="assets/imgRule2.svg" alt=""></span></span><button class="line-button" aria-label="${esc(book.title)} 아트북 펼치기">아트북 펼치기 →</button>`;
    card.querySelectorAll('button').forEach(button=>button.addEventListener('click',()=>openBook(book,button)));$('bookshelf').append(card);bookCards.set(book.id,card);
  });
  const upcoming=document.createElement('article');upcoming.className='book-card upcoming';upcoming.innerHTML='<div class="cover-slot"><div class="future-cover">다음 이야기를<br>준비하고 있어요.</div></div><p class="book-info">그림과 기록은 계속됩니다.</p>';$('bookshelf').append(upcoming);
  /* v33 대표 작업: 큰 무대 + 목록 */
  {const BI=id=>P.books.findIndex(b=>b.id===id);const picks=[[BI('original'),0,'여행속 풍경'],[BI('original'),4,'노을이 번지는 능선'],[BI('studies'),0,'드로잉 · 모작'],[BI('original'),8,'상상 속 풍경'],[BI('jalgagae'),0,'잘가계 정산소']].map((p,i)=>(p[2]=(window.TXT||((k,d)=>d))('works.'+(i+1),p[2]),p));window.__picks=picks;
   const g=$('featured-grid');g.className='fs';
   g.innerHTML=`<div class="fs-stage"><div class="fs-bg"></div><button class="fs-img" aria-label="작품 크게 보기"></button></div><div class="fs-side"><p class="fs-count"><b>01</b> / ${pad(picks.length)}</p><h3 class="fs-title"></h3><p class="fs-book"></p><button class="fs-open" data-t="works.open">${esc((window.TXT||((k,d)=>d))("works.open","이 그림이 담긴 아트북 펼치기\u00a0 →"))}</button><ol class="fs-list"></ol></div>`;
   const list=g.querySelector('.fs-list');let cur=-1,timer=null;
   picks.forEach(([bi,ai,label],i)=>{const b=P.books[bi],a=b.artworks[ai];const li=document.createElement('li');li.innerHTML=`<button><span class="t"><img src="${esc(a.image)}" alt="" loading="lazy"></span><span class="n">${pad(i+1)}</span><span class="l">${esc(label)}<i>「${esc(b.title)}」</i></span><span class="bar"></span></button>`;li.querySelector('button').addEventListener('click',()=>{show(i);restart();});list.append(li);});
   const show=i=>{if(i===cur)return;cur=i;const [bi,ai,label]=picks[i],b=P.books[bi],a=b.artworks[ai];
     g.querySelector('.fs-bg').style.backgroundImage=`url("${a.image}")`;
     const box=g.querySelector('.fs-img');const im=new Image();im.src=a.image;im.alt=a.description||a.title;im.className='in';box.querySelectorAll('img').forEach(o=>{o.className='out';setTimeout(()=>o.remove(),700)});box.append(im);
     g.querySelector('.fs-count b').textContent=pad(i+1);{const ft=g.querySelector('.fs-title');ft.dataset.t='works.'+(i+1);ft.textContent=label;}g.querySelector('.fs-book').textContent=`「${b.title}」 · ${b.description}`;
     list.querySelectorAll('li').forEach((l,k)=>l.classList.toggle('on',k===i));
     g.querySelector('.fs-img').onclick=e=>showDetail(b,a,'main',e.currentTarget);g.querySelector('.fs-open').onclick=e=>openBook(b,e.currentTarget);};
   const restart=()=>{clearInterval(timer);list.classList.remove('run');void list.offsetWidth;list.classList.add('run');timer=setInterval(()=>{show((cur+1)%picks.length);list.classList.remove('run');void list.offsetWidth;list.classList.add('run');},7000);};
   /* v52: 처음 화면에 들어왔을 때 1번부터 시작. 화면 밖에선 멈추고, 다시 들어오면 이어서 */
   let seen=false,visible=false,hover=false;
   const stop=()=>{clearInterval(timer);list.classList.remove('run');};
   g.addEventListener('pointerenter',()=>{hover=true;clearInterval(timer);list.classList.add('paused')});g.addEventListener('pointerleave',()=>{hover=false;list.classList.remove('paused');if(visible)restart();});
   show(0);
   if('IntersectionObserver' in window){new IntersectionObserver(es=>es.forEach(e=>{visible=e.isIntersecting;if(visible){if(!seen){seen=true;cur=-1;show(0);}if(!hover)restart();}else stop();}),{threshold:.45}).observe(g);}else restart();}
  /* v40 아트북: 반측면으로 선 책이 마우스를 올리면 정면으로 돌아섬. 아트북 위에서 휠을 굴리면 페이지(배경)는 그대로 둔 채 책만 넘어감. 처음·마지막 책에서 더 굴리면 페이지가 이어서 스크롤됨. */
  {const sec=$('artbooks');const st=document.createElement('div');st.className='ab wrap';const N=P.books.length;
   st.innerHTML=`<div class="ab-side"><div class="ab-head"><p class="ab-count"><b>01</b> / ${pad(N)}</p><h3 class="ab-title"></h3><p class="ab-sub"></p><p class="ab-info"></p></div><button class="ab-open" data-t="artbooks.open">${esc((window.TXT||((k,d)=>d))("artbooks.open","아트북 펼치기\u00a0 →"))}</button><ol class="ab-list"></ol><p class="ab-next" data-t="artbooks.next">${esc((window.TXT||((k,d)=>d))("artbooks.next","다음 이야기를 준비하고 있어요."))}</p></div>
     <div class="ab-stage"><div class="ab-floor"></div>
       <div class="ab-move"><button class="ab-book" aria-label="아트북 펼치기"><span class="ab-spine"></span><span class="ab-pages"></span><span class="ab-front"></span></button></div>
       <div class="ab-nav"><div class="ab-dots">${P.books.map(()=>'<i></i>').join('')}</div><p class="ab-hint"><span class="hint-mouse" data-t="artbooks.hint">${esc((window.TXT||((k,d)=>d))("artbooks.hint","드래그해서 아트북 넘기기"))}</span><span class="hint-touch">옆으로 밀어 넘기기</span></p></div>
       <div class="ab-arrows"><button class="ab-prev" aria-label="이전 아트북">←</button><button class="ab-nx" aria-label="다음 아트북">→</button></div></div>`;
   {const shelf=$('bookshelf');shelf.parentNode.insertBefore(st,shelf);}
   const list=st.querySelector('.ab-list'),stage=st.querySelector('.ab-stage'),book=st.querySelector('.ab-book'),mover=st.querySelector('.ab-move'),front=st.querySelector('.ab-front'),head=st.querySelector('.ab-head'),dots=[...st.querySelectorAll('.ab-dots i')];
   let cur=-1,switching=false,queued=null;const drag={x:0};
   P.books.forEach((b,i)=>{const li=document.createElement('li');li.innerHTML=`<button><span class="c" style="aspect-ratio:${b.pageWidth}/${b.pageHeight}"><img src="${esc(b.cover)}" alt="" loading="lazy"></span><span class="l"><i>${pad(i+1)}</i>${esc(b.title)}</span></button>`;li.querySelector('button').addEventListener('click',()=>goTo(i));list.append(li);});
   const fill=i=>{const b=P.books[i];
     st.querySelector('.ab-count b').textContent=pad(i+1);{const t=st.querySelector('.ab-title');t.dataset.t=`book.${b.id}.title`;t.textContent=b.title;}
     {const t=st.querySelector('.ab-sub');t.dataset.t=`book.${b.id}.subtitle`;t.textContent=(b.subtitle||'').replace(/\n/g,' · ');}st.querySelector('.ab-info').textContent=`${b.description} · ${b.id==='jalgagae'?'장면':'작품'} ${b.artworks.length}${b.id==='jalgagae'?'개':'점'}`;
     book.style.setProperty('--r',`${b.pageWidth}/${b.pageHeight}`);book.style.setProperty('--img',`url("${b.cover}")`);book.classList.toggle('wide',b.pageWidth>b.pageHeight);
     front.innerHTML=`<span class="cover-preview">${coverMarkup(b)}</span>`;
     list.querySelectorAll('li').forEach((l,k)=>l.classList.toggle('on',k===i));dots.forEach((d,k)=>d.classList.toggle('on',k===i));
     st.querySelector('.ab-prev').disabled=i===0;st.querySelector('.ab-nx').disabled=i===N-1;
     const open=e=>flyOpen(b,e.currentTarget);book.onclick=open;st.querySelector('.ab-open').onclick=open;};
   const show=async(i,instant)=>{i=Math.max(0,Math.min(N-1,i));if(i===cur)return;if(switching){queued=i;return;}const dir=cur<0?1:(i>cur?1:-1);
     if(instant||cur<0||reduced.matches){cur=i;fill(i);return;}
     switching=true;cur=i;
     const far=Math.min(stage.clientWidth*.55,520),fromX=drag.x,fromR=drag.r||0;drag.x=0;drag.r=0;mover.style.translate='';mover.style.rotate='';mover.style.opacity='';
     const o={duration:fromX?240:280,easing:fromX?'cubic-bezier(.2,.6,.35,1)':'cubic-bezier(.5,0,.75,0)',fill:'forwards'};
     const a1=mover.animate([{translate:`${fromX}px 0`,rotate:`y ${fromR}deg`,opacity:1},{translate:`${-dir*far}px 0`,rotate:`y ${dir*14}deg`,opacity:0}],o);
     const h1=head.animate([{opacity:1,translate:'0 0'},{opacity:0,translate:`${-dir*24}px 0`}],o);
     await a1.finished.catch(()=>{});fill(i);
     const o2={duration:720,easing:'cubic-bezier(.16,1,.3,1)'};
     mover.animate([{translate:`${dir*far*.7}px 0`,rotate:`y ${-dir*12}deg`,opacity:0},{translate:'0 0',rotate:'y 0deg',opacity:1}],o2);head.animate([{opacity:0,translate:`${dir*24}px 0`},{opacity:1,translate:'0 0'}],o2);
     a1.cancel();h1.cancel();
     await wait(300);switching=false;if(queued!==null){const q=queued;queued=null;show(q);}};
   state.abShow=show;
   /* v52: 휠로는 넘기지 않음(페이지는 그대로 스크롤). 마우스·손가락으로 옆으로 끌어 넘김:
      왼쪽으로 끌면 다음 책(오른쪽에서 들어옴), 오른쪽으로 끌면 이전 책 — 화살표 ← → 와 같은 방향 */
   {let id=null,x0=0,y0=0,moved=false,horiz=null,hist=[];
    stage.addEventListener('pointerdown',e=>{if(state.book||switching||(e.pointerType==='mouse'&&e.button!==0)||e.target.closest('.ab-arrows'))return;id=e.pointerId;x0=e.clientX;y0=e.clientY;moved=false;horiz=null;hist=[[e.clientX,performance.now()]];});
    stage.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const dx=e.clientX-x0,dy=e.clientY-y0;
      if(horiz===null&&(Math.abs(dx)>6||Math.abs(dy)>6)){horiz=Math.abs(dx)>Math.abs(dy);if(horiz){try{stage.setPointerCapture(id)}catch(_){}stage.classList.add('dragging');}else{id=null;return;}}
      if(!horiz)return;moved=true;hist.push([e.clientX,performance.now()]);if(hist.length>6)hist.shift();
      const edge=(dx>0&&cur===0)||(dx<0&&cur===N-1),x=edge?dx*.22:dx*.9;   // 손을 거의 그대로 따라오고, 끝 책에선 고무줄처럼 덜 움직임
      drag.x=x;drag.r=Math.max(-16,Math.min(16,x*.035));
      mover.style.translate=`${x}px 0`;mover.style.rotate=`y ${drag.r}deg`;mover.style.opacity=String(1-Math.min(.35,Math.abs(x)/900));});
    const end=e=>{if(e.pointerId!==id)return;id=null;stage.classList.remove('dragging');const dx=e.clientX-x0;
      const h0=hist[0],h1=hist[hist.length-1],v=h1&&h0&&h1[1]>h0[1]?(h1[0]-h0[0])/(h1[1]-h0[1]):0;   // px/ms
      const want=Math.abs(dx)>60||Math.abs(v)>.45?(dx<0||v<-.45?1:-1):0;
      if(horiz&&want&&!((want<0&&cur===0)||(want>0&&cur===N-1))){stage.classList.add('used');show(cur+want);}
      else if(horiz){const fx=drag.x,fr=drag.r||0;drag.x=0;drag.r=0;mover.style.translate='';mover.style.rotate='';mover.style.opacity='';mover.animate([{translate:`${fx}px 0`,rotate:`y ${fr}deg`},{translate:'0 0',rotate:'y 0deg'}],{duration:520,easing:'cubic-bezier(.16,1,.3,1)'});}};
    stage.addEventListener('pointerup',end);stage.addEventListener('pointercancel',end);
    // 끌고 난 뒤 손을 떼면 책이 열리지 않게
    stage.addEventListener('click',e=>{if(moved){e.stopPropagation();e.preventDefault();moved=false;}},true);
    stage.addEventListener('dragstart',e=>e.preventDefault());
    stage.tabIndex=-1;st.addEventListener('keydown',e=>{if(state.book)return;if(e.key==='ArrowRight'){e.preventDefault();goTo(cur+1);}if(e.key==='ArrowLeft'){e.preventDefault();goTo(cur-1);}});}
   const goTo=i=>{stage.classList.add('used');show(i);};
   st.querySelector('.ab-prev').onclick=()=>goTo(cur-1);st.querySelector('.ab-nx').onclick=()=>goTo(cur+1);
   show(0,true);}
  const revealElements=document.querySelectorAll('.reveal');
  // 한 번에 화면에 들어온 요소들은 70ms 간격으로 순서대로 나타납니다(최대 5단계).
  if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{let order=0;for(const e of entries)if(e.isIntersecting){if(!reduced.matches)e.target.style.setProperty('--delay',`${Math.min(order++,5)*70}ms`);e.target.classList.add('is-visible');observer.unobserve(e.target);}},{threshold:.08,rootMargin:'0px 0px -3% 0px'});revealElements.forEach(el=>observer.observe(el));}else revealElements.forEach(el=>el.classList.add('is-visible'));
  // 구분선·물결: 화면에 들어오면 왼쪽부터 그려집니다. 한 번만 실행합니다.
  const lineElements=document.querySelectorAll('.hero-foot .rule-asset,.process .rule-asset,.about-wave,.book-rule .rule-asset,.contact footer .rule-asset,.contact-wave');
  lineElements.forEach(el=>el.classList.add('draw-line'));
  document.querySelectorAll('.book-rule .rule-asset').forEach((el,i)=>el.style.setProperty('--draw-delay',`${i*120}ms`));
  if('IntersectionObserver' in window&&!reduced.matches){const lineObserver=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){e.target.classList.add('is-drawn');lineObserver.unobserve(e.target);}},{threshold:0,rootMargin:'0px 0px -8% 0px'});lineElements.forEach(el=>lineObserver.observe(el));}else lineElements.forEach(el=>el.classList.add('is-drawn'));
  function fitDecorations(){document.querySelectorAll('.rule-asset img,.decorative-wave img').forEach(img=>{if(!img.naturalWidth)return;const factor=img.parentElement.clientWidth/img.naturalWidth;img.style.transform=img.parentElement.classList.contains('rule-asset')?`scaleX(${factor})`:`scale(${factor})`;});}
  document.querySelectorAll('.rule-asset img,.decorative-wave img').forEach(img=>img.addEventListener('load',fitDecorations));fitDecorations();
  const sections=['index','about','works','artbooks','contact'];
  // 현재 위치 밑줄은 하나의 표시가 메뉴 사이를 미끄러지듯 이동합니다.
  const navBar=document.querySelector('.site-header nav'),navIndicator=document.createElement('span');navIndicator.className='nav-indicator';navIndicator.setAttribute('aria-hidden','true');navBar.append(navIndicator);navBar.classList.add('has-indicator');
  function moveIndicator(){const link=navBar.querySelector('a.active');if(!link){navIndicator.style.opacity='0';return;}navIndicator.style.opacity='1';navIndicator.style.width=`${link.offsetWidth}px`;navIndicator.style.transform=`translate(${link.offsetLeft}px,${link.offsetTop+link.offsetHeight-2}px)`;}
  function setActive(id){document.querySelectorAll('nav [data-nav]').forEach(link=>{const active=link.dataset.nav===id;link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');});moveIndicator();}
  moveIndicator();document.fonts?.ready.then(moveIndicator);requestAnimationFrame(()=>requestAnimationFrame(()=>navIndicator.classList.add('ready')));
  let scrollTick=false;
  function updateActive(){if($('main').hidden||state.detail||state.book)return;let active='index';for(const id of sections)if($(id).getBoundingClientRect().top<=innerHeight*.34)active=id;if(scrollY+innerHeight>=document.documentElement.scrollHeight-8)active='contact';setActive(active);}
  addEventListener('scroll',()=>{if(!scrollTick){scrollTick=true;requestAnimationFrame(()=>{scrollTick=false;updateActive();});}},{passive:true});
  function clearDialogs(){if($('media-view').open)$('media-view').close();if($('page-index').open)$('page-index').close();}
  function goHome(id='artbooks',push=true,behavior='smooth'){
    if(state.busy)return;
    if(state.book&&id==='artbooks')return returnToShelf(push);
    const fromReader=!!state.book;
    clearDialogs();$('reader').hidden=true;$('artwork-detail').hidden=true;$('main').hidden=false;$('main').inert=false;$('reader').inert=false;document.body.classList.remove('locked');state.detail=null;state.book=null;state.bookReturn=null;
    if(push)pushRoute(null,'',`#${id}`);
    const position=()=>{const header=document.querySelector('.site-header').offsetHeight;const y=id==='index'?0:id==='contact'?document.documentElement.scrollHeight:$(id).getBoundingClientRect().top+scrollY-header;scrollTo({top:y,behavior:fromReader||reduced.matches?'instant':behavior});setActive(id);};
    if(fromReader)position();else requestAnimationFrame(position);
  }
  async function returnToShelf(push=true){
    if(!state.book||state.busy)return;
    const book=state.book,reader=$('reader'),stage=$('book-stage');
    const card=bookCards.get(book.id),abBook=document.querySelector('.ab-book');if(abBook&&state.abShow){state.abShow(P.books.indexOf(book),true);abBook.classList.remove('swap');abBook.classList.add('landing');}const cover=abBook||card.querySelector('.cover-preview');
    const returnPoint=state.bookReturn,wasOpened=state.opened;
    const start=stage.getBoundingClientRect();
    const flight=document.createElement('div');
    flight.className='book-return-flight';flight.setAttribute('aria-hidden','true');flight.inert=true;
    Object.assign(flight.style,{left:`${start.left}px`,top:`${start.top}px`,width:`${start.width}px`,height:`${start.height}px`});
    const visual=stage.cloneNode(true);
    visual.removeAttribute('id');visual.querySelectorAll('[id]').forEach(node=>node.removeAttribute('id'));
    visual.querySelector('.cover-back').replaceChildren(makePage(book,state.spread,'left',false));
    flight.append(visual);
    state.busy=true;state.returning=true;updateReaderControls();clearDialogs();
    if(push)pushRoute(null,'','#artbooks');
    reader.classList.add('is-returning');reader.inert=true;
    $('artwork-detail').hidden=true;state.detail=null;
    // Restore both scroll positions behind the still-opaque reader, before the next paint.
    $('main').hidden=false;$('main').inert=true;
    stopShelfDrag();
    shelf.scrollTo({left:returnPoint?.left??shelf.scrollLeft,behavior:'instant'});
    const header=document.querySelector('.site-header').offsetHeight;
    const collectionTop=$('artbooks').getBoundingClientRect().top+scrollY-header;
    scrollTo({top:returnPoint?.top??collectionTop,behavior:'instant'});
    card.classList.add('is-return-target');abBook&&abBook.classList.add('is-return-target');
    let target=cover.getBoundingClientRect();
    // A directly opened book may not yet have a visible slot in the shelf.
    const edge=Math.min(24,innerWidth*.04);
    if(target.left<edge||target.right>innerWidth-edge){
      shelf.scrollTo({left:shelf.scrollLeft+target.left+target.width/2-innerWidth/2,behavior:'instant'});
      target=cover.getBoundingClientRect();
    }
    if(target.top<header+12||target.bottom>innerHeight-12){
      const top=header+Math.max(12,(innerHeight-header-target.height)/2);
      scrollTo({top:scrollY+target.top-top,behavior:'instant'});
      target=cover.getBoundingClientRect();
    }
    stopShelfDrag();updateShelf();fitDecorations();setActive('artbooks');
    document.body.append(flight);
    try{
      if(!reduced.matches){
        const scale=target.width/(start.width/2);
        const dx=target.left-target.width-start.left,dy=target.top-start.top;
        // The right half becomes the closed cover; its final bounds match the shelf exactly.
        returnAnimations=[
          flight.animate([{transform:'translate(0,0) scale(1)'},{transform:`translate(${dx}px,${dy}px) scale(${scale})`}],{duration:820,easing:'cubic-bezier(.22,.68,.18,1)',fill:'forwards'}),
          visual.querySelector('.cover-sheet').animate([{transform:`rotateY(${wasOpened?-180:0}deg)`},{transform:'rotateY(0deg)'}],{duration:640,easing:'cubic-bezier(.35,0,.2,1)',fill:'forwards'}),
          reader.animate([{opacity:1},{opacity:0}],{duration:420,easing:'ease-out',fill:'forwards'})
        ];
        await Promise.allSettled(returnAnimations.map(animation=>animation.finished));
      }
    }finally{
      reader.hidden=true;
      returnAnimations.forEach(animation=>animation.cancel());returnAnimations=[];
      flight.remove();card.classList.remove('is-return-target');if(abBook){abBook.classList.remove('is-return-target');requestAnimationFrame(()=>requestAnimationFrame(()=>abBook.classList.remove('landing')));}reader.classList.remove('is-returning');
      reader.inert=false;$('main').inert=false;document.body.classList.remove('locked');
      state.book=null;state.bookReturn=null;state.opened=false;state.returning=false;
      (returnPoint?.focus?.isConnected?returnPoint.focus:card.querySelector('.cover-slot')).focus({preventScroll:true});
      $('announcer').textContent=`${book.title} 아트북 모음으로 돌아왔습니다.`;
      finishMotion();updateActive();
    }
  }
  document.querySelectorAll('[data-nav]').forEach(link=>link.addEventListener('click',event=>{event.preventDefault();goHome(link.dataset.nav);}));
  const shelf=$('bookshelf');
  let shelfDrag=null,suppressShelfClick=false;
  function stopShelfDrag(){
    const drag=shelfDrag;shelfDrag=null;
    shelf.classList.remove('is-dragging');
    if(drag&&shelf.hasPointerCapture(drag.id))shelf.releasePointerCapture(drag.id);
  }
  shelf.addEventListener('pointerdown',event=>{
    // Touch keeps native horizontal swipes and vertical page scrolling.
    if(event.pointerType==='touch'||!event.isPrimary||event.button!==0)return;
    stopShelfDrag();suppressShelfClick=false;
    const bounds=shelf.getBoundingClientRect();
    // Leave the native scrollbar thumb available for direct manipulation.
    if(event.clientY>=bounds.top+shelf.clientHeight)return;
    shelf.scrollTo({left:shelf.scrollLeft,behavior:'instant'});
    shelfDrag={id:event.pointerId,x:event.clientX,y:event.clientY,left:shelf.scrollLeft,active:false};
  });
  addEventListener('pointermove',event=>{
    const drag=shelfDrag;if(!drag||event.pointerId!==drag.id)return;
    if(!(event.buttons&1)){stopShelfDrag();return;}
    const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
    if(!drag.active){
      if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(dy))return;
      if(shelf.scrollWidth<=shelf.clientWidth)return;
      drag.active=true;suppressShelfClick=true;
      shelf.classList.add('is-dragging');shelf.setPointerCapture(drag.id);
    }
    event.preventDefault();
    shelf.scrollLeft=drag.left-dx;
  },{passive:false});
  for(const type of ['pointerup','pointercancel'])addEventListener(type,event=>{if(shelfDrag?.id===event.pointerId)stopShelfDrag();});
  shelf.addEventListener('lostpointercapture',event=>{if(shelfDrag?.id===event.pointerId)stopShelfDrag();});
  addEventListener('blur',stopShelfDrag);
  shelf.addEventListener('dragstart',event=>event.preventDefault());
  shelf.addEventListener('click',event=>{
    // A release after dragging must not open the book under the pointer.
    if(!suppressShelfClick||event.detail===0)return;
    suppressShelfClick=false;event.preventDefault();event.stopImmediatePropagation();
  },true);
  function shiftShelf(direction){stopShelfDrag();shelf.scrollBy({left:direction*shelf.clientWidth*.7,behavior:reduced.matches?'instant':'smooth'});}
  $('shelf-prev').addEventListener('click',()=>shiftShelf(-1));$('shelf-next').addEventListener('click',()=>shiftShelf(1));
  function updateShelf(){const shelf=$('bookshelf');const atStart=shelf.scrollLeft<5,atEnd=shelf.scrollLeft+shelf.clientWidth>=shelf.scrollWidth-5;$('shelf-prev').disabled=atStart;$('shelf-next').disabled=atEnd;shelf.classList.toggle('not-start',!atStart);shelf.classList.toggle('at-end',atEnd);}
  $('bookshelf').addEventListener('scroll',updateShelf,{passive:true});updateShelf();
  function makeArt(art,interactive=true){const el=document.createElement(interactive?'button':'div');el.className='art-slot';const img=document.createElement('img');img.src=art.image;img.alt=art.description||art.title;img.draggable=false;img.decoding='async';el.append(img);if(interactive){el.setAttribute('aria-label',`${art.title} 설명 보기`);el.addEventListener('click',()=>{if(!state.busy)showDetail(state.book,art,'reader',el);});}return el;}
  function makePage(book,index,side,interactive=true){const page=document.createElement('div');page.className=`page ${side}${book.pageWidth>book.pageHeight?' landscape':''}`;const sp=book._spreads[index]||{};if(sp.wide){page.classList.add('wide-half');page.append(makeArt(sp.wide,interactive));if(side==='left'){const c=document.createElement('span');c.className='art-caption';c.textContent=pad(sp.wide.number);page.append(c);}return page;}const art=side==='right'?sp.r:sp.l;if(!art){page.classList.add('blank');return page;}page.append(makeArt(art,interactive));const caption=document.createElement('span');caption.className='art-caption';caption.textContent=pad(art.number);page.append(caption);return page;}
  function warmSpread(book,index){for(const art of [...spreadArts(book,index),...spreadArts(book,index+1)]){const image=new Image();image.src=art.image;image.decode?.().catch(()=>{});}}
  function renderSpread(){$('spread').replaceChildren(makePage(state.book,state.spread,'left'),makePage(state.book,state.spread,'right'));updateReaderControls();warmSpread(state.book,state.spread);}
  function updateReaderControls(){const b=state.book;if(!b)return;$('previous-page').disabled=!state.opened||state.spread===0||state.busy;$('next-page').disabled=!state.opened||state.spread>=b.pages/2-1||state.busy;$('next-page').textContent=state.spread===b.pages/2-1?'마지막 페이지':'다음 페이지 →';$('close-book').disabled=!state.opened||state.busy;$('all-pages').disabled=!state.opened||state.busy;$('cover-sheet').disabled=state.busy;$('page-counter').textContent=`${pad(state.spread*2+1)} — ${pad(state.spread*2+2)} / ${pad(b.pages)}`;$('progress-fill').style.width=`${(state.spread+1)/(b.pages/2)*100}%`;}
  function fitBook(){if(!state.book||$('reader').hidden)return;const space=$('book-space'),b=state.book,aspect=b.pageWidth*2/b.pageHeight;const availableWidth=space.clientWidth-(innerWidth<=900?24:innerWidth*104/960);const availableHeight=Math.max(80,space.clientHeight-(innerWidth<=900?40:innerWidth*30/1920));const width=Math.min(availableWidth,availableHeight*aspect,b.pageWidth*2);$('book-stage').style.setProperty('--book-w',`${width}px`);$('book-stage').style.setProperty('--book-h',`${width/aspect}px`);}
  function openBook(book,trigger=null,push=true){if(state.busy)return;stopShelfDrag();state.returnScroll=scrollY;state.bookReturn=trigger?{top:scrollY,left:shelf.scrollLeft,focus:trigger}:null;state.focusReturn=trigger;{const cs=getComputedStyle(document.documentElement),rd=$('reader');rd.style.setProperty('--rd-top',cs.getPropertyValue('--sky-top').trim()||'#9692c4');rd.style.setProperty('--rd-bot',cs.getPropertyValue('--sky-bot').trim()||'#eec4b4');}state.book=book;state.spread=0;state.opened=false;state.detail=null;$('main').hidden=true;$('artwork-detail').hidden=true;$('reader').hidden=false;$('reader').inert=false;$('reader').classList.add('is-closed');$('spread').inert=true;document.body.classList.add('locked');$('book-stage').className='book-stage closed';$('cover-front').innerHTML=coverMarkup(book);$('cover-front').querySelector('img').loading='eager';$('reader-title').textContent=book.title;$('reader-breadcrumb').textContent=`${pad(P.books.indexOf(book)+1)} / ${book.title}`;renderSpread();setActive('artbooks');requestAnimationFrame(fitBook);if(push)pushRoute({book:book.id},'',`#book/${book.id}`);$('cover-sheet').focus({preventScroll:true});}
  async function flyOpen(book,trigger){if(state.busy||state.book)return;const from=document.querySelector('.ab-book');if(!from||reduced.matches){openBook(book,trigger);await wait(60);await unfoldBook();return;}
    const r0=from.getBoundingClientRect();
    const fl=document.createElement('div');fl.className='ab-flight';fl.setAttribute('aria-hidden','true');
    fl.innerHTML=`<span class="cover-preview">${coverMarkup(book)}</span>`;
    Object.assign(fl.style,{left:`${r0.left}px`,top:`${r0.top}px`,width:`${r0.width}px`,height:`${r0.height}px`});
    document.body.append(fl);from.classList.add('is-return-target');
    openBook(book,trigger);const reader=$('reader'),stg=$('book-stage'),ins=$('cover-instruction');
    stg.style.visibility='hidden';ins.style.visibility='hidden';state.busy=true;updateReaderControls();
    reader.animate([{backgroundColor:'#e8e1e2'},{backgroundColor:getComputedStyle(reader).backgroundColor}],{duration:900,easing:'ease-out'});
    reader.querySelectorAll('.reader-top,.reader-bottom').forEach(el=>el.animate([{opacity:0},{opacity:1}],{duration:500,delay:600,easing:'ease-out',fill:'backwards'}));
    const pre=[...$('spread').querySelectorAll('img'),...makePage(book,0,'left',false).querySelectorAll('img')];const ready=Promise.all(pre.map(i=>i.decode?i.decode().catch(()=>{}):0));
    await new Promise(requestAnimationFrame);await new Promise(requestAnimationFrame);
    const r1=$('cover-sheet').getBoundingClientRect();
    Object.assign(fl.style,{left:`${r1.left}px`,top:`${r1.top}px`,width:`${r1.width}px`,height:`${r1.height}px`});
    const sc=r0.height/r1.height,dx=(r0.left+r0.width/2)-(r1.left+r1.width/2),dy=(r0.top+r0.height/2)-(r1.top+r1.height/2);
    const a=fl.animate([{transform:`translate(${dx}px,${dy}px) scale(${sc}) perspective(2200px) rotateY(22deg)`},{transform:'translate(0,0) scale(1) perspective(2200px) rotateY(0deg)'}],{duration:820,easing:'cubic-bezier(.25,.75,.25,1)',fill:'forwards'});
    await a.finished.catch(()=>{});await Promise.race([ready,wait(150)]);
    stg.style.visibility='';await new Promise(requestAnimationFrame);fl.remove();from.classList.remove('is-return-target');state.busy=false;updateReaderControls();
    await unfoldBook();ins.style.visibility='';}
  function finishMotion(){state.busy=false;updateReaderControls();if(state.pendingRoute){state.pendingRoute=false;route();}}
  async function unfoldBook(){if(!state.book||state.opened||state.busy)return;state.busy=true;updateReaderControls();$('cover-back').replaceChildren(makePage(state.book,state.spread,'left',false));{const stg=$('book-stage'),cs=$('cover-sheet');const im=[...$('cover-back').querySelectorAll('img'),...$('spread').querySelectorAll('img')];await Promise.race([Promise.all(im.map(i=>i.decode?i.decode().catch(()=>{}):0)),wait(150)]);
      stg.className='book-stage opening js-anim';
      if(!reduced.matches){const D=1150,E='cubic-bezier(.5,.05,.2,1)',o={duration:D,easing:E,fill:'forwards'};const a1=stg.animate([{transform:'translateX(-25%)'},{transform:'translateX(0)'}],o);const a2=cs.animate([{transform:'translateZ(1px) rotateY(0deg)'},{transform:'translateZ(44px) rotateY(-90deg)',offset:.5},{transform:'translateZ(1px) rotateY(-180deg)'}],o);await Promise.allSettled([a1.finished,a2.finished]);stg.className='book-stage opened js-anim';a1.cancel();a2.cancel();await new Promise(requestAnimationFrame);}
      stg.className='book-stage opened';}$('reader').classList.remove('is-closed');$('spread').inert=false;state.opened=true;finishMotion();if(!state.book)return;$('next-page').focus({preventScroll:true});$('announcer').textContent=`${state.book.title} 아트북을 열었습니다.`;}
  async function foldBook(){if(!state.book||!state.opened||state.busy)return;state.busy=true;updateReaderControls();const stage=$('book-stage');$('cover-back').replaceChildren(makePage(state.book,state.spread,'left',false));{const cs=$('cover-sheet');stage.className='book-stage closing js-anim';
      if(!reduced.matches){const D=1100,E='cubic-bezier(.5,.05,.2,1)',o={duration:D,easing:E,fill:'forwards'};const a1=stage.animate([{transform:'translateX(0)'},{transform:'translateX(-25%)'}],o);const a2=cs.animate([{transform:'translateZ(1px) rotateY(-180deg)'},{transform:'translateZ(44px) rotateY(-90deg)',offset:.5},{transform:'translateZ(1px) rotateY(0deg)'}],o);await Promise.allSettled([a1.finished,a2.finished]);stage.className='book-stage closed js-anim';a1.cancel();a2.cancel();await new Promise(requestAnimationFrame);}
      stage.className='book-stage closed';}$('reader').classList.add('is-closed');$('spread').inert=true;state.opened=false;finishMotion();if(state.book)$('cover-sheet').focus({preventScroll:true});}
  async function turnPage(direction){if(!state.book||!state.opened||state.busy||state.detail||$('page-index').open||$('media-view').open)return;const target=state.spread+direction;if(target<0||target>=state.book.pages/2)return;state.busy=true;updateReaderControls();
    const book=state.book,spread=$('spread'),stage=$('book-stage'),fwd=direction>0;
    const sheet=document.createElement('div');sheet.className=`turning-sheet ${fwd?'forward':'backward'}`;
    const front=document.createElement('div'),back=document.createElement('div');front.className='turn-face front';back.className='turn-face back';
    front.append(makePage(book,state.spread,fwd?'right':'left',false));back.append(makePage(book,target,fwd?'left':'right',false));
    const fs=document.createElement('span'),bs=document.createElement('span');fs.className='turn-shade';bs.className='turn-shade';front.append(fs);back.append(bs);
    sheet.append(front,back);
    const cast=document.createElement('div');cast.className=`turn-cast ${fwd?'forward':'backward'}`;
    if(fwd)spread.replaceChildren(makePage(book,state.spread,'left'),makePage(book,target,'right'));else spread.replaceChildren(makePage(book,target,'left'),makePage(book,state.spread,'right'));
    const imgs=[...sheet.querySelectorAll('img'),...spread.querySelectorAll('img')];await Promise.race([Promise.all(imgs.map(i=>i.decode?i.decode().catch(()=>{}):0)),wait(350)]);
    stage.append(cast,sheet);
    const D=reduced.matches?1:880,E='cubic-bezier(.42,.08,.22,1)',sg=fwd?-1:1,opt={duration:D,easing:E,fill:'forwards'};
    const anims=[
      sheet.animate([{transform:'translateZ(2px) rotateY(0deg)'},{transform:`translateZ(26px) rotateY(${sg*90}deg)`,offset:.5},{transform:`translateZ(2px) rotateY(${sg*180}deg)`}],opt),
      fs.animate([{opacity:0},{opacity:.42,offset:.5},{opacity:.42}],opt),
      bs.animate([{opacity:.42},{opacity:.42,offset:.5},{opacity:0}],opt),
      cast.animate([{opacity:0},{opacity:1,offset:.4},{opacity:0}],opt)];
    try{await Promise.allSettled(anims.map(x=>x.finished));}
    finally{state.spread=target;renderSpread();await new Promise(requestAnimationFrame);sheet.remove();cast.remove();finishMotion();$('announcer').textContent=`${pad(target*2+1)}쪽부터 ${pad(target*2+2)}쪽`;}}
  $('cover-sheet').addEventListener('click',unfoldBook);$('close-book').addEventListener('click',foldBook);$('previous-page').addEventListener('click',()=>turnPage(-1));$('next-page').addEventListener('click',()=>turnPage(1));$('portfolio-button').addEventListener('click',()=>goHome('artbooks'));
  function showDetail(book,art,origin,trigger){if(state.busy)return;{const d=$('artwork-detail'),src=origin==='reader'?getComputedStyle($('reader')):getComputedStyle(document.documentElement);d.style.setProperty('--rd-top',(origin==='reader'?src.getPropertyValue('--rd-top'):src.getPropertyValue('--sky-top')).trim());d.style.setProperty('--rd-bot',(origin==='reader'?src.getPropertyValue('--rd-bot'):src.getPropertyValue('--sky-bot')).trim());}state.detail={book,art};state.detailOrigin=origin;state.focusReturn=trigger;if(origin==='main'){state.returnScroll=scrollY;document.body.classList.add('locked');}const img=document.createElement('img');img.src=art.image;img.alt=art.description||art.title;$('detail-art').replaceChildren(img);$('detail-breadcrumb').textContent=book.title;$('detail-title').textContent=art.title;$('detail-description').textContent=art.description;$('detail-counter').textContent=pad(art.number);$('back-to-book').textContent=origin==='reader'?'← 아트북으로 돌아가기':'← 대표 작업으로 돌아가기';$('artwork-detail').hidden=false;$('main').inert=true;$('reader').inert=true;$('artwork-detail').scrollTop=0;$('back-to-book').focus({preventScroll:true});}
  function closeDetail(){$('artwork-detail').hidden=true;$('main').inert=false;$('reader').inert=false;if(state.detailOrigin==='main'){document.body.classList.remove('locked');scrollTo({top:state.returnScroll,behavior:'instant'});}state.detail=null;state.focusReturn?.focus({preventScroll:true});}
  $('back-to-book').addEventListener('click',closeDetail);
  /* v57: 그림을 누르면 원본 비율 그대로 화면 가득 보여 주는 확대 보기 */
  function openMedia(art){const img=document.createElement('img');img.src=art.image;img.alt=art.description||art.title;img.addEventListener('click',toggleZoom);$('media-art').replaceChildren(img);$('media-art').classList.remove('zoomed');$('zoom-media').textContent='원본 확대 ＋';$('media-label').textContent=art.title;{const dl=$('download-media'),ext=(art.image.split('.').pop()||'webp').split('?')[0];dl.href=art.image;dl.setAttribute('download',(art.title||'artwork').replace(/[\\/:*?"<>|]/g,'').trim()+'.'+ext);}$('media-view').showModal();}
  $('full-size').addEventListener('click',()=>openMedia(state.detail.art));
  function toggleZoom(){const zoomed=$('media-art').classList.toggle('zoomed');$('zoom-media').textContent=zoomed?'화면에 맞추기 −':'원본 확대 ＋';}
  $('zoom-media').addEventListener('click',toggleZoom);$('close-media').addEventListener('click',()=>$('media-view').close());
  $('all-pages').addEventListener('click',()=>{if(!state.opened||state.busy)return;const book=state.book;$('index-title').textContent=book.title;const grid=$('page-grid');grid.replaceChildren();for(let i=0;i<book.pages/2;i++){const button=document.createElement('button');button.className=`page-thumb${i===state.spread?' selected':''}`;button.style.setProperty('--ratio',`${book.pageWidth*2}/${book.pageHeight}`);button.innerHTML=`<span class="mini-spread">${spreadArts(book,i).map(a=>`<img src="${esc(a.image)}" alt="" loading="lazy"${book._spreads[i].wide?' class="wide"':''}>`).join('')}</span><small>${pad(i*2+1)} — ${pad(i*2+2)} / ${pad(book.pages)}</small>`;button.setAttribute('aria-label',`${i*2+1}페이지부터 보기`);button.addEventListener('click',()=>{state.spread=i;renderSpread();$('page-index').close();});grid.append(button);}$('page-index').showModal();});
  $('close-index').addEventListener('click',()=>$('page-index').close());$('page-index').addEventListener('click',event=>{if(event.target===$('page-index')){const r=$('page-index').getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)$('page-index').close();}});
  addEventListener('keydown',event=>{if($('media-view').open||$('page-index').open)return;if(event.key==='Escape'){if(!state.detail&&!state.book)return;event.preventDefault();if(state.detail)closeDetail();else if(state.opened)foldBook();else goHome('artbooks');}if(state.book&&!state.detail&&['ArrowRight','ArrowLeft'].includes(event.key)){event.preventDefault();turnPage(event.key==='ArrowRight'?1:-1);}});
  let touchStart=null;$('book-space').addEventListener('touchstart',e=>{touchStart=e.touches[0]?.clientX;},{passive:true});$('book-space').addEventListener('touchend',e=>{if(touchStart===null)return;const dx=e.changedTouches[0].clientX-touchStart;if(Math.abs(dx)>60)turnPage(dx<0?1:-1);touchStart=null;},{passive:true});
  addEventListener('resize',()=>{setUnit();fitBook();fitDecorations();updateShelf();updateActive();moveIndicator();if(state.returning)returnAnimations.forEach(animation=>animation.finish());});
  function route(){const hash=decodeURIComponent(location.hash.slice(1));if(hash.startsWith('book/')){const book=P.books.find(b=>b.id===hash.slice(5));if(book)openBook(book,null,false);else goHome('artbooks',false,'instant');}else goHome(sections.includes(hash)?hash:'index',false,'instant');}
  addEventListener('popstate',()=>{if(state.busy)state.pendingRoute=true;else route();});route();
})();

/* v59: 다운로드 — 아티팩트 뷰어에서는 downloads 기능, 일반 웹(GitHub Pages)에서는 기본 링크 */
(function(){const a=document.getElementById('download-media');if(!a)return;let dl=null;
try{if(window.claude&&typeof window.claude.use==='function'){window.claude.use('downloads').then(n=>{dl=n;}).catch(()=>{});}}catch(e){}
a.addEventListener('click',async e=>{if(!dl)return;e.preventDefault();const t=a.textContent;try{const r=await fetch(a.href);const b=await r.blob();await dl.save({filename:a.getAttribute('download')||'artwork.webp',data:b});}catch(err){if(err&&err.code&&!['declined','rate_limited'].includes(err.code)){a.textContent='여기서는 저장할 수 없어요';setTimeout(()=>a.textContent=t,2200);}}});})();
