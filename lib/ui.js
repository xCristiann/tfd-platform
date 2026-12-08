'use strict';

const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = n => String(n == null ? 0 : n);
const clean = s => String(s || '').trim();

function money(p, cur) {
  const n = Number(p) || 0, c = String(cur || 'EUR').toUpperCase();
  if (c === 'EUR') return '€' + num(n);
  if (c === 'USD') return '$' + num(n);
  if (c === 'RON') return num(n) + ' lei';
  return num(n) + ' ' + c;
}
function planOf(course) {
  const t = ((course && (course.slug || '') + ' ' + (course.title || '')) || '').toLowerCase();
  if (/platinum/.test(t)) return 'platinum';
  if (/gold/.test(t)) return 'gold';
  return '';
}
function planLabel(course) {
  const p = planOf(course);
  if (p === 'platinum') return 'Dow Jones · Platinum';
  if (p === 'gold') return 'Dow Jones · Gold';
  return 'Dow Jones';
}
function planTime(course) {
  const p = planOf(course);
  if (p === 'platinum') return '13:10';
  if (p === 'gold') return '16:00';
  return 'Ora RO';
}
function statusClass(s) {
  const v = String(s || '').toLowerCase();
  if (v === 'activ') return 'st activ';
  if (v === 'inchis' || v === 'închis') return 'st inchis';
  if (v === 'anulat') return 'st anulat';
  if (v === 'in lucru') return 'st lucru';
  if (v === 'deschis') return 'st deschis';
  return 'st';
}
function statusLabel(s) {
  const v = String(s || '').toLowerCase();
  if (v === 'in lucru') return 'in lucru';
  return v;
}

/* ── chrome ─────────────────────────────────────── */
function nav(user, isAdmin, path) {
  const on = p => (String(path || '').indexOf(p) === 0 ? ' class="on"' : '');
  if (user) {
    return `<nav class="nav">
<a class="brand" href="/"><img class="mark" src="/tfd-logo.png" alt="The Funded Diaries" width="30" height="30">The Funded Diaries</a>
<div class="links" id="tfdNavLinks">
<a${on('/cursuri')} href="/cursuri">Cursuri</a>
<a${on('/semnale')} href="/semnale">Semnale</a>
<a${on('/live')} href="/live">Live</a>
<a${on('/chat')} href="/chat">Chat</a>
<a${on('/tickete')} href="/tickete">Tickete</a>
<a${on('/cont')} href="/cont">Cont</a>
${isAdmin ? '<a href="/admin">Admin</a>' : ''}
<a class="out" href="/logout">Ieșire</a>
</div>
<div class="cta"><a class="btn ghost sm" href="/cont">Contul meu</a></div>
<button class="nav-burger" type="button" aria-label="Deschide meniul" aria-expanded="false" aria-controls="tfdNavLinks"><span></span><span></span><span></span></button>
</nav>`;
  }
  return `<nav class="nav">
<a class="brand" href="/"><img class="mark" src="/tfd-logo.png" alt="The Funded Diaries" width="30" height="30">The Funded Diaries</a>
<div class="links" id="tfdNavLinks">
<a${on('/cursuri')} href="/cursuri">Cursuri</a>
<a${on('/semnale')} href="/semnale">Semnale</a>
<a${on('/live')} href="/live">Live</a>
<a${on('/chat')} href="/login">Chat</a>
<a${on('/termeni')} href="/termeni">Termeni</a>
</div>
<div class="cta"><a class="btn ghost sm" href="/login">Intră în cont</a><a class="btn primary sm" href="/register">Cont nou</a></div>
<button class="nav-burger" type="button" aria-label="Deschide meniul" aria-expanded="false" aria-controls="tfdNavLinks"><span></span><span></span><span></span></button>
</nav>`;
}

function footer(user) {
  return `<footer class="footer"><div class="wrap">
<div class="f-grid">
<div>
<div class="f-brand"><img class="mark" src="/tfd-logo.png" alt="" width="26" height="26" style="width:26px;height:26px;object-fit:contain">The Funded Diaries</div>
<p>Cursuri și semnale pe Dow Jones. Educație aplicată, cu execuție pe care o vezi pe ecran.</p>
</div>
<div class="f-col"><h4>Platformă</h4><a href="/cursuri">Cursuri</a><a href="/semnale">Semnale</a><a href="/live">Live</a><a href="/chat">Chat</a></div>
<div class="f-col"><h4>Cont</h4>${user ? '<a href="/cont">Contul meu</a><a href="/chat">Chat</a><a href="/logout">Ieșire</a>' : '<a href="/login">Autentificare</a><a href="/register">Cont nou</a>'}<a href="/tickete">Tickete</a></div>
<div class="f-col"><h4>Legal</h4><a href="/termeni">Termeni și condiții</a><a href="/termeni#disclaimer">Disclaimer de risc</a><a href="/termeni#confidentialitate">Confidențialitate</a><a href="/termeni#refund">Rambursare</a></div>
</div>
<div class="f-disc">Tranzacționarea Forex și a instrumentelor cu efect de levier implică un risc ridicat de pierdere a capitalului. Conținutul platformei este exclusiv educațional și nu constituie sfat financiar, recomandare de investiții sau garanție de profit.</div>
<div class="f-proof">Transparență totală: chat real cu clienții, execuție live pe ecran și semnale publicate la vedere. <a href="/chat">Intră în chat</a> · <a href="/live">Vezi live</a></div>
<div class="f-bottom"><span>© ${new Date().getUTCFullYear()} The Funded Diaries. Toate drepturile rezervate.</span><a href="mailto:contact@thefundeddiaries.com">contact@thefundeddiaries.com</a></div>
</div></footer>`;
}

/* ── transparență: elemente de marketing recurente ── */
function proofBand(o) {
  const compact = !!(o && o.compact);
  if (compact) {
    return `<div class="proof-strip"><b>Transparență totală</b><span>Chat real cu clienții · execuție live pe ecran · semnale la vedere.</span><a href="/live">Vezi live</a><a href="/semnale">Semnale</a></div>`;
  }
  return `<section class="blk proof-blk"><div class="wrap">
<div class="s-head"><div><span class="eyebrow"><i class="dot"></i>Transparență totală</span><h2 style="margin-top:14px">Nimic nu se întâmplă <span class="serif">în spatele cortinei.</span></h2></div>
<p>Nu îți cerem să ne crezi pe cuvânt: intri în chat, vorbești cu clienții și ne vezi lucrând în direct.</p></div>
<div class="proof-grid">
<article class="proof"><span class="k">01 · Chat</span><h3>Vorbești direct cu clienții</h3><p>Chatul comunității este real: întrebi, primești răspuns și vezi ce spun oamenii care sunt deja pe platformă. Fără comentarii filtrate înainte.</p><a class="proof-l" href="/chat">Intră în chat →</a></article>
<article class="proof"><span class="k">02 · Live</span><h3>Ne vezi pe ecran</h3><p>Când suntem în piață, sesiunea este live: intrările, cele două ordine stop și ștergerea ordinului neactivat se întâmplă în fața ta.</p><a class="proof-l" href="/live">Vezi pagina Live →</a></article>
<article class="proof"><span class="k">03 · Semnale</span><h3>Rezultatele rămân la vedere</h3><p>Semnalele publicate și discuțiile din chat rămân pe platformă. Poți citi ce s-a întâmplat, nu doar ce promitem.</p><a class="proof-l" href="/semnale">Vezi semnalele →</a></article>
<article class="proof"><span class="k">04 · Onestitate</span><h3>Fără promisiuni de profit</h3><p>Nu garantăm câștiguri. Îți arătăm procesul, riscul și cum se ia fiecare decizie — apoi decizi tu.</p><a class="proof-l" href="/termeni#disclaimer">Disclaimer de risc →</a></article>
</div>
</div></section>`;
}

/* colț promo (stânga jos) — panglică diagonală, conținutul vine din Admin → Promo */
function promoCorner() {
  return `<div class="promo-corner" id="tfdPromo" hidden>
<a class="promo-rib" data-p="link" href="/cursuri">
<span class="promo-txt"><b data-p="ribbon"></b><small data-p="code"></small></span>
</a>
<button class="promo-x" type="button" aria-label="Închide reclama" title="Închide">×</button>
</div>
<script>(function(){try{if(sessionStorage.getItem('tfd_promo_off')==='1')return}catch(e){}
var p=location.pathname;if(p.indexOf('/admin')===0||p.indexOf('/chat')===0)return;
fetch('/promo',{cache:'no-store'}).then(function(r){return r.ok?r.json():null}).then(function(o){
  if(!o||!o.on)return;
  var w=document.getElementById('tfdPromo');if(!w)return;
  var t=w.querySelector('[data-p="ribbon"]'),c=w.querySelector('[data-p="code"]'),a=w.querySelector('[data-p="link"]');
  if(!o.ribbon&&!o.code)return;
  if(t)t.textContent=o.ribbon||'50% reducere';
  if(c){if(o.code){c.textContent='COD '+o.code}else{c.hidden=true}}
  if(a&&o.link)a.href=o.link;
  w.hidden=false;w.classList.add('in');
  var x=w.querySelector('.promo-x');if(x)x.addEventListener('click',function(){w.hidden=true;try{sessionStorage.setItem('tfd_promo_off','1')}catch(e){}});
})})();</script>`;
}

function page(o) {
  const title = clean(o.title) || 'The Funded Diaries';
  return `<!doctype html><html lang="ro"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#0A090D"><meta name="color-scheme" content="dark">
<title>${esc(title)} · The Funded Diaries</title>
<link rel="icon" type="image/png" href="/tfd-logo.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/app.css">
</head><body>
${nav(o.user, o.isAdmin, o.path)}
<main>${o.body || ''}</main>
${footer(o.user)}
${String(o.path || '').indexOf('/admin') === 0 ? '' : promoCorner()}
${o.user ? `<script>(function(){try{if(sessionStorage.getItem('tfd_tab')==='1')return;if(document.cookie.indexOf('tfd_tab=1')>=0){sessionStorage.setItem('tfd_tab','1');return}location.replace('/logout?exp=1')}catch(e){}})()</script>` : `<script>try{sessionStorage.removeItem('tfd_tab')}catch(e){}</script>`}
<script>(function(){var n=document.querySelector('.nav');if(!n)return;var b=n.querySelector('.nav-burger');if(!b)return;
var set=function(o){n.classList.toggle('open',o);b.setAttribute('aria-expanded',o?'true':'false');b.setAttribute('aria-label',o?'Închide meniul':'Deschide meniul')};
b.addEventListener('click',function(){set(!n.classList.contains('open'))});
n.querySelectorAll('.links a').forEach(function(a){a.addEventListener('click',function(){set(false)})});
document.addEventListener('keydown',function(e){if(e.key==='Escape')set(false)});
window.addEventListener('resize',function(){if(window.innerWidth>760)set(false)});})();</script>
<script>(function(){var t=document.getElementById('ticker');if(t)t.innerHTML+=t.innerHTML;if(!window.matchMedia||matchMedia('(prefers-reduced-motion:reduce)').matches)return;document.querySelectorAll('.gcard,.course,.plan,.card,.msgcard').forEach(function(el){el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect();el.style.setProperty('--mx',(e.clientX-r.left)+'px');el.style.setProperty('--my',(e.clientY-r.top)+'px')})})})();</script>
</body></html>`;
}

/* ── courses ───────────────────────────────────── */
function courseCard(o) {
  const c = o.course || {}, own = !!o.own, soon = !own && !!c.coming_soon;
  return `<article class="course${soon ? ' soon' : ''}"><div class="course-in">
${soon ? '<span class="course-soon"><i></i>În curând</span>' : ''}
${planOf(c) ? `<span class="tag">${esc(planLabel(c))}</span>` : ''}
<h3>Curs <em>${esc(c.title || 'Dow Jones')}</em></h3>
<p class="desc">${esc(c.subtitle || c.description || '')}</p>
<div class="meta"><span class="pill">${esc(planTime(c))}</span><span class="pill">Buy / Sell Stop</span><span class="pill">Acces pe viață</span>${planOf(c) ? '<span class="pill">1 lună semnale incluse</span>' : ''}</div>
<div class="foot">
<div class="price${soon ? ' soon-p' : ''}">${soon ? 'În curând' : c.price > 0 ? esc(money(c.price, c.currency)) : 'Gratuit'}<small>${soon ? 'se deschide în curând' : c.price > 0 ? 'plată unică' : 'acces imediat'}</small></div>
<a class="btn ${own || soon ? 'ghost' : 'primary'} sm" href="${own ? '/curs/' + esc(c.slug || c.id) : '/cursuri/' + esc(c.slug || c.id)}">${own ? 'Deschide cursul' : soon ? 'Vezi detalii' : 'Vezi cursul'}</a>
</div>
</div></article>`;
}

function home(o) {
  const courses = o.courses || [], owns = o.owns || new Set();
  const cards = courses.map(c => courseCard({ course: c, own: owns.has(c.id) })).join('');
  return `<header class="hero"><div class="wrap hero-grid">
<div>
<span class="eyebrow"><i class="dot"></i>Tranzacționăm live · Dow Jones</span>
<h1>Nu îți predăm teorie. Ne vezi <span class="serif grad">tranzacționând.</span></h1>
<p class="lede">Cursuri pe Dow Jones Gold și Platinum, semnale la ore fixe și o comunitate care tranzacționează în fiecare zi. Fără promisiuni — cu execuție pe care o vezi pe ecran.</p>
<div class="actions"><a class="btn primary" href="/cursuri">Vezi cursurile</a><a class="btn ghost" href="/semnale">Semnalele de azi</a></div>
<div class="trust"><div class="avatars"><span>AM</span><span>RD</span><span>IS</span><span>+</span></div>
<div class="t"><b>Peste 1.200 de traderi</b><br>au trecut prin cursurile noastre</div></div>
</div>
<div class="terminal"><div class="terminal-in">
<div class="t-head"><div class="sym"><span class="ic">YM</span><div><b>Dow Jones · Gold</b><span>US30 · CFD</span></div></div><span class="chip-live"><i></i>LIVE</span></div>
<div class="price-row"><span class="p">42.684<span style="font-size:.5em;color:var(--dim)">.50</span></span><span class="chg">+0,84%</span></div>
<div class="spark"><svg viewBox="0 0 600 180" preserveAspectRatio="none" aria-hidden="true">
<defs><linearGradient id="fillg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FF6B6B" stop-opacity=".28"/><stop offset="1" stop-color="#FF6B6B" stop-opacity="0"/></linearGradient>
<linearGradient id="strokeg" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFB07A"/><stop offset="1" stop-color="#FF5A5F"/></linearGradient></defs>
<path d="M0,140 C40,132 60,120 95,124 C130,128 150,104 190,100 C230,96 250,112 290,100 C330,88 350,74 395,78 C440,82 460,58 505,50 C540,44 560,36 600,24 L600,180 L0,180 Z" fill="url(#fillg)"/>
<path d="M0,140 C40,132 60,120 95,124 C130,128 150,104 190,100 C230,96 250,112 290,100 C330,88 350,74 395,78 C440,82 460,58 505,50 C540,44 560,36 600,24" fill="none" stroke="url(#strokeg)" stroke-width="2.2" stroke-linecap="round"/>
<circle cx="600" cy="24" r="4" fill="#FF6B6B"/></svg></div>
<div class="trade"><div class="badge">Ordin activ</div>
<div class="row"><span>Buy Stop</span><b class="buy">42.732,0</b></div>
<div class="row"><span>TP</span><b>42.860,0</b></div>
<div class="row"><span>SL</span><b class="sell">42.640,0</b></div>
<div class="row"><span>Lot</span><b>2,0</b></div></div>
</div></div>
</div></header>

<div class="ticker"><div class="ticker-track" id="ticker">
<div class="tick"><b>US30</b> 42.684,50 <span class="up">▲ 0,84%</span></div>
<div class="tick"><b>XAU/USD</b> 2.648,20 <span class="up">▲ 0,31%</span></div>
<div class="tick"><b>NAS100</b> 21.402,75 <span class="down">▼ 0,12%</span></div>
<div class="tick"><b>EUR/USD</b> 1,0842 <span class="up">▲ 0,08%</span></div>
<div class="tick"><b>US30 GOLD</b> 16:00 <span>ora României</span></div>
<div class="tick"><b>US30 PLATINUM</b> 13:10 <span>ora României</span></div>
<div class="tick"><b>BTC/USD</b> 96.240 <span class="down">▼ 0,44%</span></div>
<div class="tick"><b>SPX500</b> 6.032,10 <span class="up">▲ 0,22%</span></div>
</div></div>

<section class="blk"><div class="wrap">
<div class="s-head"><h2>Ce primești <span class="serif">după achiziție</span></h2><p>Nu îți arătăm teorie. Ne vezi tranzacționând. Fiecare zi. Fiecare tranzacție. În direct.</p></div>
<div class="bento">
<div class="gcard b-tall"><div><span class="k">Semnale Dow Jones</span>
<h3>Semnale pe Dow Jones Gold și Platinum, la ora 16:00, respectiv 13:10, ora României.</h3>
<p>Cumpără accesul la semnale și le primești în fiecare zi de tranzacționare, direct pe platformă și pe telefon. La fiecare curs primești inclus o lună de semnale pe planul cursului.</p></div>
<div class="pill-row"><span class="pill">Buy Stop</span><span class="pill">Sell Stop</span><span class="pill">TP / SL</span><span class="pill">Dow Jones</span></div></div>
<div class="gcard b-b"><span class="k">Gold · 16:00</span>
<div class="clock">luni – vineri <small>ora României</small></div>
<p style="margin-top:16px">Cursul Gold începe la 16:00, iar semnalele folosesc același program. Două ordine stop, un lot, reluare după activare.</p>
<a class="btn ghost sm" href="/cursuri" style="margin-top:22px">Vezi cursurile</a></div>
<div class="gcard b-a"><span class="k">Cum iei intrarea</span>
<h3>Două ordine stop. Unul se activează, celălalt se șterge.</h3>
<p>Plasezi un Buy Stop deasupra prețului și un Sell Stop sub preț, apoi ștergi ordinul neactivat. La Platinum, reluarea se face cu un lot de 7 ori mai mare.</p>
<div class="pill-row"><span class="pill">Platinum · 7× lot</span><span class="pill">Reluare după activare</span></div></div>
<div class="gcard b-e"><span class="k">Chat</span>
<h3>Comunitate, nu comentarii.</h3>
<p>Reply-uri, reacții și profilul tău — o conversație reală între clienți, nu un chat general.</p>
<div class="pill-row"><span class="pill">Reply</span><span class="pill">Reacții</span><span class="pill">Profil</span></div></div>
</div></div></section>
${proofBand()}

<section class="blk" style="padding-top:0"><div class="wrap">
<div class="s-head"><h2>Alege <span class="serif">cursul</span></h2><p>Accesul se cumpără direct de pe card. Codul de reducere se introduce pe pagina cursului, înainte de plată.</p></div>
<div class="courses">${cards || '<p class="mut">Niciun curs publicat încă.</p>'}</div>
</div></section>

<section class="blk" style="padding-top:0"><div class="wrap">
<div class="band"><div class="band-in"><div class="band-grid">
<div><span class="eyebrow"><i class="dot"></i>Semnale în timp real</span>
<h2 style="margin-top:16px">Aici primești semnalele.<br><span class="serif grad">Cum iei intrarea înveți în cursuri.</span></h2>
<p class="mut" style="margin-top:14px;font-size:14.5px;max-width:36ch">Entry price, TP și SL, trimise la ora stabilită pentru fiecare plan.</p></div>
<div class="sig-mini"><div class="top"><b>Dow Jones Gold</b><span>GOLD</span></div><div class="time">16:00<small>ORA RO</small></div><div class="bar"><i style="width:72%"></i></div><p class="mut" style="font-size:12px;margin-top:10px;font-family:var(--mono)">luni – vineri</p></div>
<div class="sig-mini"><div class="top"><b>Dow Jones Platinum</b><span>PLATINUM</span></div><div class="time">13:10<small>ORA RO</small></div><div class="bar"><i style="width:48%"></i></div><p class="mut" style="font-size:12px;margin-top:10px;font-family:var(--mono)">luni – vineri</p></div>
</div></div></div>
</div></section>

<section class="blk" style="padding-top:0"><div class="wrap">
<div class="quote"><blockquote>„Am stat opt luni pe demo. În două săptămâni aici am înțeles de ce intru pe buy stop și de ce celălalt ordin dispare.”</blockquote>
<div class="who"><span class="av">RD</span><span><b style="color:var(--text)">Radu D.</b> · curs Dow Jones Gold</span></div></div>
<div class="cta-band" style="margin-top:64px"><div class="cta-in">
<div><h2>Următoarea sesiune începe <span class="serif grad">mâine.</span></h2><p>Gold la 16:00, Platinum la 13:10. Alege planul și primești accesul imediat.</p></div>
<a class="btn primary lg" href="/semnale">Începe acum</a>
</div></div>
</div></section>`;
}

function coursesPage(o) {
  const courses = o.courses || [], owns = o.owns || new Set(), user = o.user;
  const cards = courses.map(c => courseCard({ course: c, own: owns.has(c.id) })).join('');
  return `<header class="ph"><div class="wrap">
<span class="eyebrow"><i class="dot"></i>Programul de educație</span>
<h1>Cursuri pe <span class="serif grad">Dow Jones.</span></h1>
<p class="lede">Alege un curs și cumpără accesul direct de pe card. Ai un cod de reducere? Îl poți introduce pe pagina cursului, înainte de plată.</p>
</div></header>

<section class="blk" style="padding-top:8px"><div class="wrap">
<div class="courses">${cards || '<p class="mut">Niciun curs publicat încă.</p>'}</div>
</div></section>

<section class="blk" style="padding-top:0"><div class="wrap">
<div class="s-head"><h2>Gold sau <span class="serif">Platinum?</span></h2><p>Aceeași logică de intrare. Diferența e ora semnalului și ce faci după ce un ordin se activează.</p></div>
<div class="tw"><table><thead><tr><th>Ce compari</th><th>Dow Jones Gold</th><th>Dow Jones Platinum</th></tr></thead><tbody>
<tr><td>Ora semnalului</td><td><b>16:00</b> ora României</td><td><b>13:10</b> ora României</td></tr>
<tr><td>Intrarea</td><td>Buy Stop deasupra, Sell Stop sub preț</td><td>Buy Stop deasupra, Sell Stop sub preț</td></tr>
<tr><td>Lotul</td><td>Ambele ordine, cu lotul tău</td><td>Ambele ordine, cu lotul tău</td></tr>
<tr><td>După activare</td><td class="mut">Închizi celălalt ordin</td><td class="mut">Închizi celălalt ordin, apoi reiei cu <b>7× lotul</b></td></tr>
<tr><td>Acces</td><td>Pe viață, cât timp contul e activ</td><td>Pe viață, cât timp contul e activ</td></tr>
</tbody></table></div>
<p class="mut" style="font-size:13px;margin-top:14px">Accesul la un curs se acordă pe durată nedeterminată, cât timp platforma funcționează și contul este activ.</p>
</div></section>
${proofBand()}

<section class="blk" style="padding-top:0"><div class="wrap">
<div class="cta-band"><div class="cta-in">
<div><h2>Nu știi pe care să îl iei <span class="serif grad">primul?</span></h2><p>Scrie-ne un ticket sau intră în chatul clienților. Îți spunem sincer care se potrivește programului tău.</p></div>
<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn primary" href="${user ? '/tickete' : '/login'}">Scrie-ne</a><a class="btn ghost" href="${user ? '/chat' : '/login'}">Intră în chat</a></div>
</div></div>
</div></section>`;
}

function videoBox(url, label) {
  const u = String(url || '').trim();
  const head = `<div class="cv-head"><span>Tutorial · ${esc(label || 'curs')}</span>${/^\/media\//.test(u) ? '<span class="cv-tag">încărcat pe platformă</span>' : ''}</div>`;
  if (!u) return '';
  let inner = '';
  const yt = u.match(/youtube\.com\/watch\?v=([\w-]+)|youtu\.be\/([\w-]+)/);
  if (yt) inner = `<iframe src="https://www.youtube.com/embed/${esc(yt[1] || yt[2])}" allowfullscreen allow="autoplay;fullscreen;picture-in-picture"></iframe>`;
  else if (/^\/media\/\d+$/.test(u) || /\.(mp4|webm|mov|m4v)(\?|$)/i.test(u)) inner = `<video controls playsinline preload="metadata" src="${esc(u)}"></video>`;
  else if (/^https?:\/\//.test(u)) inner = `<iframe src="${esc(u)}" allowfullscreen allow="autoplay;fullscreen;picture-in-picture"></iframe>`;
  else inner = `<div class="cv-empty"><b>Link video invalid.</b><span>Încarcă din nou fișierul din admin.</span></div>`;
  return `<div class="course-video">${head}${inner}</div>`;
}

function uploadJs() {
  return `<script>
(function(){
  var chunks=3*1024*1024;
  function fmt(n){return n>=1048576?(Math.round(n/1048576*10)/10)+' MB':Math.round(n/1024)+' KB'}
  Array.prototype.forEach.call(document.querySelectorAll('[data-up]'),function(box){
    var file=box.querySelector('[data-up-file]'),hidden=box.querySelector('[data-up-value]');
    var bar=box.querySelector('[data-up-bar]'),note=box.querySelector('[data-up-note]'),clr=box.querySelector('[data-up-clear]');
    function setNote(t){if(note)note.textContent=t}
    if(file)file.addEventListener('change',function(){
      var f=file.files&&file.files[0];if(!f||!hidden)return;
      if(f.type.indexOf('video/')!==0&&['mp4','webm','mov','m4v'].indexOf(String(f.name||'').split('.').pop().toLowerCase())<0){alert('Alege un fișier video (MP4 sau WebM).');file.value='';return}
      var size=f.size,sent=0,id=0;
      if(size>400*1024*1024){alert('Fișierul e prea mare. Maxim 400 MB.');file.value='';return}
      setNote('Se încarcă… 0%');
      function sendPart(part,url,tries){
        fetch(url,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:part,cache:'no-store'})
          .then(function(r){return r.text().then(function(tx){var j=null;try{j=JSON.parse(tx)}catch(e){}return{ok:r.ok,status:r.status,j:j,tx:tx}})})
          .then(function(x){
            if(x.ok&&x.j&&x.j.id){
              id=x.j.id;sent+=part.size;
              var pct=Math.round(sent/size*100);
              if(bar)bar.style.width=pct+'%';
              setNote('Se încarcă… '+pct+'%');
              next();
              return;
            }
            if(tries<3&&(x.status>=500||x.status===429||x.status===0)){
              setNote('Se reîncearcă bucata… ('+(tries+1)+'/3)');
              setTimeout(function(){sendPart(part,url,tries+1)},1200*tries);
              return;
            }
            var msg=(x.j&&x.j.err)?x.j.err:('HTTP '+x.status+(x.tx?(' – '+String(x.tx).replace(/<[^>]*>/g,' ').replace(/\s+/g,' ').trim().slice(0,100)):''));
            setNote('Eroare la încărcare: '+msg);
          })
          .catch(function(e){
            if(tries<3){setNote('Se reîncearcă bucata… ('+(tries+1)+'/3)');setTimeout(function(){sendPart(part,url,tries+1)},1200*tries);}
            else setNote('Eroare la încărcare: '+e.message);
          });
      }
      function next(){
        if(sent>=size){
          hidden.value='/media/'+id;
          if(bar)bar.style.width='100%';
          setNote('Video încărcat ('+fmt(size)+'). Apasă Salvează ca să rămână.');
          return;
        }
        var part=f.slice(sent,Math.min(sent+chunks,size));
        var mt=(f.type&&f.type.indexOf('video/')===0)?f.type:'video/mp4';
        var qs='?name='+encodeURIComponent(f.name)+'&mime='+encodeURIComponent(mt)+'&off='+sent+(id?('&id='+id):'');
        sendPart(part,'/upload'+qs,0);
      }
      next();
    });
    if(clr)clr.addEventListener('click',function(){
      if(hidden)hidden.value='';
      if(file)file.value='';
      if(bar)bar.style.width='0%';
      setNote('Niciun video încărcat.');
    });
  });
})();
</script>`;
}

function courseDetail(o) {
  const c = o.course || {}, own = !!o.own, buy = o.buy || '', strat = o.strat || '';
  const soon = !own && !!c.coming_soon;
  const cover = c.cover_url ? `<div class="hero-cover" style="background-image:url('${esc(c.cover_url)}')"></div>` : '';
  return `<div class="wrap"><div class="crumbs"><a href="/cursuri">Cursuri</a><span>/</span>${esc(c.title || '')}</div></div>
<header class="course-hero">${cover}<div class="wrap">
${soon ? '<span class="course-soon"><i></i>În curând</span>' : ''}
<h1>Curs <em class="grad">${esc(c.title || 'Dow Jones')}</em></h1>
<p class="sub">${esc(c.subtitle || '')}</p>
${soon ? '<p class="soon-note"><b>În curând.</b> Cursul este în pregătire. Când îl deschidem, îl găsești exact aici, cu acces pe viață — iar la fiecare curs primești inclus o lună de semnale.</p>' : ''}
<div class="chips">
<span class="chip"><b>${esc(planTime(c))}</b> ora României</span>
<span class="chip"><b>Buy Stop</b> + Sell Stop</span>
${planOf(c) === 'platinum' ? '<span class="chip"><b>7× lot</b> la reluare</span>' : '<span class="chip"><b>Reluare</b> după activare</span>'}
<span class="chip">Acces pe viață</span>
${planOf(c) ? '<span class="chip"><b>1 lună semnale</b> incluse</span>' : ''}
</div></div></header>

<div class="wrap"><div class="layout">
<div>
<div class="prose"><p>${esc(c.long_description || c.description || '').replace(/\n+/g, '</p><p>')}</p></div>

${own ? videoBox(c.video_url, c.title) : (c.video_url ? '<div class="course-video locked"><div class="cv-empty"><b>Video-ul tutorial este pentru clienți.</b><span>Cumpără cursul ca să vezi toate lecțiile video și strategia completă.</span></div></div>' : '')}

<div class="sec-label"><span class="n">01</span><h2>Cum iei intrarea</h2></div>
<div class="strat">${strat || '<p class="mut">Strategia detaliată se deblochează după achiziție.</p>'}</div>

<div class="sec-label"><span class="n">02</span><h2>Întrebări frecvente</h2></div>
<div class="card" style="padding:22px 24px;margin-bottom:10px">
<h3 style="font-size:15.5px">Primesc semnalele imediat după plată?</h3>
<p style="margin-top:6px">Accesul la curs se activează imediat după confirmarea plății. La fiecare curs primești inclus o lună de semnale pe planul respectiv (Gold sau Platinum). După prima lună, abonamentul la semnale se cumpără separat din pagina Semnale.</p></div>
<div class="card" style="padding:22px 24px">
<h3 style="font-size:15.5px">Pot folosi lotul meu?</h3>
<p style="margin-top:6px">Da, ambele ordine se plasează cu lotul pe care îl folosești la acest instrument. La Platinum, reluarea după activare se face cu un lot de 7 ori mai mare.</p></div>
</div>

<aside>${buy}</aside>
</div></div>
${proofBand()}`;
}

function coursePlayer(o) {
  const c = o.course || {}, strat = o.strat || '';
  const v = o.video || videoBox(c.video_url, c.title);
  const desc = String(c.long_description || c.description || '');
  return `<div class="wrap"><div class="crumbs"><a href="/cursuri">Cursuri</a><span>/</span>Cursul meu · ${esc(c.title || '')}</div></div>
<header class="ph" style="padding:26px 0 10px"><div class="wrap">
<span class="eyebrow"><i class="dot"></i>Cursul tău · acces activ</span>
<h1 style="font-size:clamp(30px,4vw,48px);margin-top:14px">${esc(c.title || 'Curs')}</h1>
${c.subtitle ? `<p class="lede" style="margin-top:10px">${esc(c.subtitle)}</p>` : ''}
</div></header>

<div class="wrap"><div class="layout">
<div>
${v}
${desc ? `<div class="prose" style="margin-top:26px"><p>${esc(desc).replace(/\n+/g, '</p><p>')}</p></div>` : ''}
${strat ? `<div class="sec-label"><span class="n">01</span><h2>Cum iei intrarea</h2></div><div class="strat">${strat}</div>` : ''}
</div>
<aside><div class="card" style="padding:22px">
<h3 style="font-size:15.5px">Accesul tău</h3>
<p class="mut" style="margin-top:8px;font-size:13.5px">Cursul rămâne disponibil pe viață. Tutorialul video se încarcă direct în platformă.</p>
<a class="btn primary full" href="/semnale" style="margin-top:14px">Vezi semnalele planului</a>
<a class="btn ghost full" href="/cursuri" style="margin-top:8px">Toate cursurile</a>
</div></aside>
</div></div>`;
}

/* ── signals ───────────────────────────────────── */
function planCard(o) {
  const S = o.S || {}, P = o.P || {};
  const title = S[P.t] || (P.k === 'gold' ? 'Dow Jones Gold' : 'Dow Jones Platinum');
  const platinum = P.k === 'platinum';
  return `<div class="plan${platinum ? ' feature' : ''}">${platinum ? '<span class="flag">Cel mai ales</span>' : ''}<div class="plan-in">
<div class="top-row"><h3>${esc(title).replace(/ (Gold|Platinum)/, ' <em>$1</em>')}</h3>
<span class="chip-live" style="background:rgba(255,255,255,.04);border-color:var(--line);color:var(--muted)"><i style="background:${platinum ? 'var(--a1)' : 'var(--a2)'};animation:none"></i>${platinum ? '13:10' : '16:00'}</span></div>
<div class="time-big">${S[P.p] ? money(S[P.p], S.sig_currency) : '—'}<small>/ ${esc(S[P.d] || '30')} zile</small></div>
<p class="note">${esc(S[P.x] || '')}</p>
<ul class="rules">
<li><span class="k">1</span><span><b>Program —</b> semnalele încep la ${platinum ? '13:10' : '16:00'}.</span></li>
<li><span class="k">2</span><span><b>Două ordine stop —</b> Buy Stop deasupra, Sell Stop sub preț.</span></li>
<li><span class="k">3</span><span><b>Același lot —</b> ambele ordine, cu lotul tău.</span></li>
<li><span class="k">4</span><span><b>Un ordin se activează —</b> îl ștergi pe celălalt.</span></li>
<li><span class="k">5</span><span><b>Reluare${platinum ? ' cu 7× lotul' : ''} —</b> ${platinum ? 'ștergi ordinul neactivat și îl plasezi din nou, cu un lot de 7 ori mai mare.' : 'încă un ordin stop, după aceleași reguli.'}</span></li>
</ul>
<div class="cta"><a class="btn ${platinum ? 'primary' : 'ghost'} full" href="/semnale/${esc(P.k)}">Vezi planul ${platinum ? 'Platinum' : 'Gold'}</a></div>
</div></div>`;
}

function signalsPage(o) {
  const S = o.S || {}, user = o.user || null;
  return `<header class="ph center" style="padding:80px 0 8px"><div class="wrap">
<span class="eyebrow"><i class="dot"></i>Dow Jones · Gold &amp; Platinum</span>
<h1>Semnale pe Dow Jones. <span class="serif grad">Execuție, nu promisiuni.</span></h1>
<p class="lede" style="margin-left:auto;margin-right:auto">${esc(S.sig_intro || 'Semnalele se trimit pe Dow Jones Gold și Platinum, la ora 16:00, respectiv 13:10, ora României. Includ entry price, TP și SL. Aici primești semnalele — cum iei intrarea, pas cu pas, înveți în cursuri.')}</p>
</div></header>

<div class="wrap">
<div class="plans">${(o.plans || []).map(P => planCard({ S, P })).join('')}</div>
<p class="mut" style="text-align:center;font-size:13.5px;margin-top:20px">Ai deja abonament? Intră în cont și deschide planul tău. Chatul de semnale este separat pe fiecare plan.</p>

<div class="howto">
<div class="gcard"><span class="k">Ordinele, pe scurt</span><h3 style="margin-bottom:6px">Buy Stop &amp; Sell Stop</h3>
<p>Două ordine în jurul prețului. Când unul se activează, celălalt se șterge imediat.</p>
<div class="buy-stop">
<div class="bs-row"><b>Buy Stop</b><span class="line sell"></span><span>deasupra prețului</span></div>
<div class="bs-row"><b>Preț</b><span class="line"></span><span>nivelul curent</span></div>
<div class="bs-row"><b>Sell Stop</b><span class="line sell"></span><span>sub preț</span></div>
</div></div>
<div class="gcard"><span class="k">Program zilnic</span><h3 style="margin-bottom:8px">Ore fixe, aceleași în fiecare zi</h3>
<div class="schedule">
<div class="sched-row"><span class="hh">13:10</span><span class="nm">Dow Jones Platinum</span><span class="badge">Semnale</span></div>
<div class="sched-row"><span class="hh">16:00</span><span class="nm">Dow Jones Gold</span><span class="badge">Semnale</span></div>
<div class="sched-row"><span class="hh">L–V</span><span class="nm">Zile de tranzacționare</span><span class="badge" style="border-color:var(--line);color:var(--dim);background:rgba(255,255,255,.03)">Ora RO</span></div>
</div></div>
</div>

<div class="band" style="margin-top:56px"><div class="band-in"><div class="band-grid">
<div><span class="eyebrow"><i class="dot"></i>Ce primești</span>
<h2 style="margin-top:16px">Entry price, TP și SL.<br><span class="serif grad">Trimise la ora planului.</span></h2>
<p class="mut" style="margin-top:14px;font-size:14.5px;max-width:38ch">Fiecare semnal apare pe platformă și pe telefon, cu pereche, direcție, intrare, stop loss și ținte.</p></div>
<div class="sig-mini"><div class="top"><b>Abonament</b><span>STATUS</span></div><div class="time" style="font-size:20px">Pe durata planului</div><div class="bar"><i style="width:66%"></i></div><p class="mut" style="font-size:12px;margin-top:10px;font-family:var(--mono)">se activează după plată</p></div>
<div class="sig-mini"><div class="top"><b>Chat semnale</b><span>SEPARAT</span></div><div class="time" style="font-size:20px">Gold · Platinum</div><div class="bar"><i style="width:44%"></i></div><p class="mut" style="font-size:12px;margin-top:10px;font-family:var(--mono)">se deblochează după abonare</p></div>
</div></div></div>
${proofBand()}

<div class="cta-band" style="margin-top:40px"><div class="cta-in">
<div><h2>Semnalele de mâine, <span class="serif grad">la ora ta.</span></h2><p>Alege planul Gold sau Platinum și primești accesul imediat după plată.</p></div>
${o.user ? '<a class="btn primary lg" href="/cont">Contul meu</a>' : '<a class="btn primary lg" href="/register">Creează cont</a>'}
</div></div>
</div>`;
}

function planDetail(o) {
  const S = o.S || {}, P = o.P || {}, user = o.user;
  const platinum = P.k === 'platinum';
  const title = S[P.t] || (platinum ? 'Dow Jones Platinum' : 'Dow Jones Gold');
  const active = !!o.active && !o.disabled;
  const steps = `<ol class="timeline">
<li><b>Primești semnalul la ${platinum ? '13:10' : '16:00'}</b><span>Pereche, direcție, entry price, SL și ținte — direct pe platformă și pe telefon.</span></li>
<li><b>Plasezi două ordine stop</b><span>Buy Stop deasupra prețului și Sell Stop sub preț, ambele cu lotul tău.</span></li>
<li><b>Unul se activează, celălalt se șterge</b><span>Imediat ce un ordin intră în piață, îl închizi pe celălalt.</span></li>
<li><b>Reluare${platinum ? ' cu 7× lotul' : ''}</b><span>${platinum ? 'Plasezi din nou ordinul stop, cu un lot de 7 ori mai mare decât ordinul activat.' : 'Plasezi din nou ordinul stop, după aceleași reguli.'}</span></li>
</ol>`;
  return `<div class="wrap"><div class="crumbs"><a href="/semnale">Semnale</a><span>/</span>${esc(title)}</div></div>
<header class="course-hero"><div class="wrap">
<span class="eyebrow"><i class="dot"></i>${platinum ? '13:10' : '16:00'} · ora României</span>
<h1 style="margin-top:16px">${esc(title).replace(/ (Gold|Platinum)/, ' <em class="grad">$1</em>')}</h1>
<p class="sub">Semnalele planului, publicate de echipă. Cum iei intrarea, pas cu pas, înveți în <a href="/cursuri" style="color:#FFC6A8;text-decoration:underline;text-underline-offset:3px">cursuri</a>.</p>
<div class="chips">
<span class="chip"><b>${platinum ? '13:10' : '16:00'}</b> ora României</span>
<span class="chip"><b>Luni – vineri</b></span>
<span class="chip">Entry · TP · SL</span>
<span class="chip">Chat separat pe plan</span>
</div></div></header>

<div class="wrap">
${o.paid ? '<div class="card" style="padding:18px 22px;margin-bottom:16px"><p style="margin:0;font-size:14px">Mulțumim! Plata a fost înregistrată — abonamentul se activează în câteva secunde.</p></div>' : ''}
${o.disabled ? '<div class="card" style="padding:24px"><h3>Semnalele sunt oprite momentan</h3><p style="margin-top:6px">Revin imediat ce echipa repornește publicarea semnalelor.</p></div>' : active ? `
<div class="sec-label" style="margin-top:8px"><span class="n">01</span><h2>${esc(title)} · chat</h2></div>
<p class="mut" style="font-size:13.5px;margin-bottom:8px">${o.until ? 'Abonament activ până la ' + esc(o.until) + ' UTC.' : 'Abonament activ.'} Semnalele se publică aici, în ordine.</p>
${o.chat || ''}
<div class="sec-label"><span class="n">02</span><h2>Cum execuți semnalul</h2></div>
${steps}
<p><a class="btn ghost sm" href="/semnale">← Vezi toate planurile</a></p>
` : `<div class="layout"><div>
<div class="card" style="padding:24px 26px">
<h3 style="font-size:19px">Primești semnalele pe ${esc(title)}</h3>
<p style="margin-top:8px;font-size:13.5px">Chatul planului se deblochează imediat după abonare.</p>
${user ? '' : '<p class="mut" style="margin-top:10px;font-size:13.5px"><a href="/login">Intră în cont</a> sau <a href="/register">creează cont</a> ca să te abonezi.</p>'}
</div>
<div class="sec-label"><span class="n">01</span><h2>Cum execuți semnalul</h2></div>
${steps}
<p><a class="btn ghost sm" href="/semnale">← Vezi toate planurile</a></p>
</div><aside>${o.buy || ''}</aside></div>`}
</div>
${proofBand()}`;
}

/* ── live ─────────────────────────────────────── */
function livePage(o) {
  const on = !!o.on, embed = o.embed || '', schedule = o.schedule || '';
  return `<header class="live-hero"><div class="wrap">
${on ? '<span class="chip-live"><i></i>LIVE ACUM</span>' : '<span class="eyebrow"><i class="dot"></i>Sesiune zilnică</span>'}
<h1>Live zilnic. <span class="serif grad">Ne vezi tranzacționând.</span></h1>
<div class="live-meta"><span class="chip"><b>Program</b> ${esc(schedule || 'Luni – Vineri')}</span><span class="chip"><b>Acces</b> clienți cursuri și abonamente</span><span class="chip">Întrebări în chat, în timpul sesiunii</span></div>
</div></header>

<div class="wrap"><div class="live-grid">
<div>
<div class="vidwrap"><div class="inner"><div class="vidframe big">
${on && embed ? embed : '<div class="note-off"><b>Nu suntem live acum.</b>Revino la ora programată — ' + esc(schedule || 'luni până vineri, de la 10:00') + '.</div>'}
</div></div></div>
</div>
<aside class="live-side">
<div class="card"><span class="k" style="margin-bottom:14px">Ce se întâmplă în direct</span>
<ul style="list-style:none;margin:0;padding:0">
<li style="display:flex;gap:9px;font-size:13.5px;color:var(--muted);padding:6px 0">Intrări pe Dow Jones, explicate pe ecran</li>
<li style="display:flex;gap:9px;font-size:13.5px;color:var(--muted);padding:6px 0">Cele două ordine stop, plasate în fața ta</li>
<li style="display:flex;gap:9px;font-size:13.5px;color:var(--muted);padding:6px 0">Ștergerea ordinului neactivat</li>
<li style="display:flex;gap:9px;font-size:13.5px;color:var(--muted);padding:6px 0">Întrebări din chatul clienților</li>
</ul></div>
<div class="card"><span class="k" style="margin-bottom:14px">Program</span>
<div class="schedule">
<div class="sched-row"><span class="hh">13:10</span><span class="nm">Semnale Platinum</span><span class="badge" style="border-color:var(--line);color:var(--dim);background:rgba(255,255,255,.03)">Ora RO</span></div>
<div class="sched-row"><span class="hh">16:00</span><span class="nm">Semnale Gold</span><span class="badge" style="border-color:var(--line);color:var(--dim);background:rgba(255,255,255,.03)">Ora RO</span></div>
<div class="sched-row"><span class="hh">L–V</span><span class="nm">Zile de tranzacționare</span><span class="badge">Live</span></div>
</div></div>
<div class="card"><span class="k" style="margin-bottom:12px">Nu ai acces încă?</span>
<p style="font-size:13.5px">Sesiunile live sunt pentru clienții cursurilor și ai abonamentelor de semnale.</p>
<a class="btn primary sm full" href="/cursuri" style="margin-top:16px">Vezi cursurile</a></div>
</aside>
</div></div>`;
}

/* ── account ──────────────────────────────────── */
function accountPage(o) {
  const u = o.user || {}, cs = o.courses || [], S = o.S || {}, plans = o.plans || [];
  const initial = esc(String((u.name || u.email || 'C')[0] || 'C').toUpperCase());
  const av = u.avatar_url ? `<img src="${esc(u.avatar_url)}" alt="" style="width:82px;height:82px;border-radius:50%;object-fit:cover;border:1px solid rgba(255,255,255,.2)">` : `<div class="acct-av">${initial}</div>`;
  const sigRows = plans.map(P => {
    const live = o.active && o.active[P.k];
    return `<li><span>${esc(S[P.t] || P.k)}</span><b style="color:${live ? '#7BEBB8' : 'var(--dim)'}">${live ? 'activ până la ' + esc(live) + ' UTC' : 'inactiv'}</b></li>`;
  }).join('');
  return `<div class="wrap" style="padding-top:52px"><div class="acct-head">${av}
<div><h1>Salut, ${esc(u.name || u.email || 'trader')}</h1><div class="mail">${esc(u.email || '')}</div></div>
<div style="margin-left:auto;display:flex;gap:8px;flex-wrap:wrap"><a class="btn ghost sm" href="/tickete">Ticketele mele</a><a class="btn ghost sm" href="/chat">Chat clienți</a></div>
</div></div>

<div class="wrap">${o.paid ? '<div class="card" style="padding:18px 22px;margin-top:18px"><p style="margin:0;font-size:14px">Mulțumim! Plata a fost înregistrată. Accesul apare în câteva secunde.</p></div>' : ''}
<div class="acct-grid">
<div>
<div class="card"><span class="k" style="margin-bottom:18px">Profilul meu</span>
<form method="post" action="/cont/profil" class="f">
<label>Nume afișat<input name="name" value="${esc(u.name || '')}" maxlength="60" placeholder="Numele tău"></label>
<div class="row" style="align-items:center;gap:14px">
${u.avatar_url ? `<div class="dc-av" style="width:52px;height:52px;background:rgba(255,255,255,.08);overflow:hidden">${`<img src="${esc(u.avatar_url)}" alt="" style="width:100%;height:100%;object-fit:cover">`}</div>` : `<div class="dc-av" style="width:52px;height:52px;font-size:18px">${initial}</div>`}
<div style="flex:1;min-width:0"><label>Poză de profil (imagine, max 200KB)<input id="avatar_file" type="file" accept="image/*"></label></div>
</div>
<input type="hidden" name="avatar_data" id="avatar_data">
<label>Sau link imagine<input name="avatar_url" value="${esc(u.avatar_url && String(u.avatar_url).startsWith('http') ? u.avatar_url : '')}" placeholder="https://..."></label>
<label class="check"><input type="checkbox" name="remove_avatar"><span>Șterge poza de profil</span></label>
<button class="btn primary">Salvează profilul</button>
</form>
<script>(function(){var f=document.getElementById('avatar_file'),h=document.getElementById('avatar_data');if(!f||!h)return;f.addEventListener('change',function(){var file=f.files&&f.files[0];if(!file)return;if(file.size>200000){alert('Imaginea este prea mare (max 200KB).');f.value='';return;}var r=new FileReader();r.onload=function(){h.value=r.result};r.readAsDataURL(file)})})();</script>
</div>

<div class="sec-label"><span class="n">01</span><h2>Cursurile mele</h2></div>
<div class="grid">${cs.map(c => `<div class="card">
<div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px">
<span class="tag" style="font-family:var(--mono);font-size:10px;letter-spacing:.16em;text-transform:uppercase;color:#FFC6A8;padding:5px 10px;border-radius:999px;background:rgba(255,120,100,.08);border:1px solid rgba(255,120,100,.22)">${esc(planLabel(c))}</span>
<span class="mut" style="font-family:var(--mono);font-size:10.5px;letter-spacing:.08em">ACCES</span></div>
<h3>${esc(c.title)}</h3><p style="margin-top:6px">${esc(c.subtitle || c.description || '')}</p>
<a class="btn ghost sm full" href="/curs/${esc(c.slug || c.id)}" style="margin-top:16px">Continuă</a></div>`).join('') || '<p class="mut">Nu ai cursuri încă. Alege unul din <a href="/cursuri">cursuri</a>.</p>'}</div>
</div>

<div>
<div class="card"><span class="k" style="margin-bottom:16px">Semnale</span>
<ul class="status-list">${sigRows}</ul>
<a class="btn ghost sm full" href="/semnale" style="margin-top:18px">Vezi semnalele</a></div>
<div class="card" style="margin-top:14px"><span class="k" style="margin-bottom:16px">Comunitate</span>
<p style="font-size:13.5px">Chatul clienților, cu profil și reacții. Ticketele rămân deschise pentru orice problemă de acces sau plată.</p>
<div style="display:flex;flex-direction:column;gap:8px;margin-top:18px"><a class="btn ghost sm full" href="/chat">Chat clienți</a><a class="btn ghost sm full" href="/tickete">Ticketele mele</a></div></div>
<div class="card" style="margin-top:14px;padding:20px 22px"><span class="k" style="margin-bottom:10px">Securitate</span>
<p style="font-size:13px">Datele de acces sunt confidențiale. Nu transmite contul altor persoane — accesul se suspendă.</p>
<a class="btn ghost sm full" href="/termeni#confidentialitate" style="margin-top:14px">Confidențialitate</a></div>
<div class="card" style="margin-top:14px" id="parola"><span class="k" style="margin-bottom:10px">Schimbă parola</span>
${o.passOk ? '<p style="font-size:13px;color:#7BEBB8;margin-bottom:12px">Parola a fost schimbată. Folosește-o de acum încolo la autentificare.</p>' : ''}
${o.passErr ? `<p class="err" style="margin-bottom:12px">${esc(o.passErr)}</p>` : ''}
<form method="post" action="/cont/parola" class="f">
<label>Parola actuală<input name="current" type="password" autocomplete="current-password" placeholder="Parola actuală" required></label>
<div class="two"><label>Parolă nouă<input name="pass" type="password" minlength="8" autocomplete="new-password" placeholder="Minim 8 caractere" required></label><label>Repetă parola nouă<input name="pass2" type="password" minlength="8" autocomplete="new-password" placeholder="Repetă parola" required></label></div>
<button class="btn ghost sm full">Salvează parola nouă</button>
</form>
<p class="hint">Dacă ai uitat parola actuală, ieși din cont și folosește „Am uitat parola” de pe pagina de autentificare.</p></div>
</div>
</div></div>`;
}

/* ── auth ─────────────────────────────────────── */
function authSide(register) {
  return `<div class="auth-side">
<span class="eyebrow"><i class="dot"></i>${register ? 'Cont nou' : 'The Funded Diaries'}</span>
<h2 style="margin-top:18px">${register ? 'Creează-ți <span class="serif grad">contul.</span>' : 'Contul tău, <span class="serif grad">pe scurt.</span>'}</h2>
<p class="lede">${register ? 'Durează câteva secunde. Accesul la cursuri și la semnale se leagă de acest cont, nu de un email separat.' : 'Cursurile pe care le-ai cumpărat, semnalele active și chatul clienților. Totul într-un singur loc.'}</p>
<ul class="points">
<li><i>01</i><span>${register ? 'Plata se face direct de pe cardul cursului.' : 'Acces la video-urile cursurilor, doar pentru clienți.'}</span></li>
<li><i>02</i><span>Semnale Gold la 16:00 și Platinum la 13:10, ora României.</span></li>
<li><i>03</i><span>Chatul comunității, cu reply-uri, reacții și profil.</span></li>
<li><i>04</i><span>Transparență totală: chat real cu clienții și execuție live pe ecran.</span></li>
</ul></div>`;
}

function loginPage(o) {
  return `<div class="wrap"><div class="auth">
${authSide(false)}
<div class="auth-card"><div class="in">
<h3>Autentificare</h3><p class="sub">Intră în contul tău The Funded Diaries.</p>
${o.ok ? `<p style="margin-bottom:16px;font-size:13.5px;color:#7BEBB8;background:rgba(66,224,160,.08);border:1px solid rgba(66,224,160,.24);border-radius:10px;padding:10px 14px">${esc(o.ok)}</p>` : ''}
${o.error ? `<p class="err" style="margin-bottom:16px">${esc(o.error)}</p>` : ''}
<form method="post" class="f">
<label>Email<input name="email" type="email" placeholder="Email" autocomplete="email" required></label>
<label>Parolă<input name="pass" type="password" placeholder="Parolă" autocomplete="current-password" required></label>
<button class="btn primary full" style="margin-top:6px">Intră</button>
</form>
<p class="foot"><a href="/forgot">Am uitat parola</a></p>
<p class="foot" style="margin-top:10px">Nu ai cont? <a href="/register">Creează unul</a></p>
</div></div>
</div></div>`;
}

function forgotPage(o) {
  return `<div class="wrap"><div class="auth">
${authSide(false)}
<div class="auth-card"><div class="in">
<h3>Am uitat parola</h3><p class="sub">Scrie adresa de email a contului și îți trimitem un link pentru o parolă nouă.</p>
${o.error ? `<p class="err" style="margin-bottom:16px">${esc(o.error)}</p>` : ''}
${o.info ? `<p style="margin-bottom:16px;font-size:13.5px;color:#7BEBB8;background:rgba(66,224,160,.08);border:1px solid rgba(66,224,160,.24);border-radius:10px;padding:10px 14px">${esc(o.info)}</p>` : ''}
<form method="post" action="/forgot" class="f">
<label>Adresă de email<input name="email" type="email" placeholder="email@exemplu.com" autocomplete="email" required></label>
<button class="btn primary full" style="margin-top:6px">Trimite linkul de resetare</button>
</form>
<p class="foot">Linkul este valabil o oră și poate fi folosit o singură dată.</p>
<p class="foot" style="margin-top:10px">Ti-ai amintit parola? <a href="/login">Autentifică-te</a></p>
</div></div>
</div></div>`;
}

function resetPage(o) {
  if (o.expired) return `<div class="wrap"><div class="auth">
${authSide(false)}
<div class="auth-card"><div class="in">
<h3>Link expirat</h3><p class="sub">Linkul de resetare a expirat sau a fost deja folosit. Cere unul nou — durează câteva secunde.</p>
<a class="btn primary full" href="/forgot" style="margin-top:8px">Cere un link nou</a>
<p class="foot" style="margin-top:16px"><a href="/login">Înapoi la autentificare</a></p>
</div></div>
</div></div>`;
  return `<div class="wrap"><div class="auth">
${authSide(false)}
<div class="auth-card"><div class="in">
<h3>Parolă nouă</h3><p class="sub">Alege o parolă nouă pentru contul tău. Minim 8 caractere.</p>
${o.error ? `<p class="err" style="margin-bottom:16px">${esc(o.error)}</p>` : ''}
<form method="post" action="/reset" class="f">
<input type="hidden" name="token" value="${esc(o.token || '')}">
<div class="two"><label>Parolă nouă<input name="pass" type="password" minlength="8" placeholder="Parolă nouă" autocomplete="new-password" required></label><label>Repetă parola<input name="pass2" type="password" minlength="8" placeholder="Repetă parola" autocomplete="new-password" required></label></div>
<button class="btn primary full" style="margin-top:6px">Salvează parola nouă</button>
</form>
<p class="foot"><a href="/login">Înapoi la autentificare</a></p>
</div></div>
</div></div>`;
}

function registerPage(o) {
  return `<div class="wrap"><div class="auth">
${authSide(true)}
<div class="auth-card"><div class="in">
<h3>Cont nou</h3><p class="sub">Creează-ți contul în câteva secunde.</p>
${o.error ? `<p class="err" style="margin-bottom:16px">${esc(o.error)}</p>` : ''}
<form method="post" class="f">
<div class="two"><label>Nume<input name="name" placeholder="Nume" autocomplete="family-name" required></label><label>Prenume<input name="surname" placeholder="Prenume" autocomplete="given-name" required></label></div>
<label>Adresă de email<input name="email" type="email" placeholder="Adresă de email" autocomplete="email" required></label>
<label>Țara<input name="country" placeholder="Țara" autocomplete="country-name" required></label>
<div class="two"><label>Parolă<input name="pass" type="password" placeholder="Parolă (min. 8)" minlength="8" autocomplete="new-password" required></label><label>Repetă parola<input name="pass2" type="password" placeholder="Repetă parola" minlength="8" autocomplete="new-password" required></label></div>
<label class="check"><input type="checkbox" name="terms" value="1" required><span>Am citit și accept <a href="/termeni" target="_blank" rel="noopener">Termenii și condițiile</a> platformei.</span></label>
<button class="btn primary full" style="margin-top:6px">Creează cont</button>
</form>
<p class="foot">Ai deja cont? <a href="/login">Autentifică-te</a></p>
</div></div>
</div></div>`;
}

/* ── support ──────────────────────────────────── */
function ticketRow(t) {
  return `<a class="ticket-row" href="/tickete/${t.id}">
<div class="tt"><b>${esc(t.subject)}</b><span>deschis ${esc(String(t.created_at || '').slice(0, 16))}${t.updated_at ? ' · actualizat ' + esc(String(t.updated_at).slice(0, 16)) : ''}</span></div>
<span class="${statusClass(t.status)}">${esc(statusLabel(t.status))}</span></a>`;
}

function ticketsPage(o) {
  const ts = o.tickets || [];
  const open = ts.filter(t => String(t.status) !== 'inchis').length;
  return `<header class="ph" style="padding:66px 0 20px"><div class="wrap">
<span class="eyebrow"><i class="dot"></i>Suport · răspuns în platformă</span>
<h1>Tickete. <span class="serif grad">Vorbim direct.</span></h1>
<p class="lede">Ai o întrebare despre cursuri sau semnale? Scrie-ne aici și îți răspundem în platformă, în maximum 48 de ore lucrătoare.</p>
</div></header>

<div class="wrap"><div class="tickets">
<div class="ticket-form"><span class="k" style="margin-bottom:16px">Ticket nou</span>
<form method="post" action="/tickete" class="f">
<label>Subiect<input name="subject" maxlength="120" placeholder="Ex: Nu pot deschide cursul după plată" required></label>
<label>Întrebarea ta<textarea name="body" placeholder="Scrie întrebarea ta…" required></textarea></label>
<button class="btn primary full">Trimite ticketul</button>
<p class="hint">Primești răspunsul aici, în platformă. Nu trimitem emailuri cu date de acces.</p>
</form></div>

<div>
<div style="display:flex;align-items:flex-end;justify-content:space-between;gap:14px;margin-bottom:14px">
<div><span class="k" style="margin-bottom:6px">Ticketele mele</span><p class="mut" style="font-size:13.5px">${ts.length} tickete · ${open} deschise</p></div>
${ts.length ? `<a class="btn ghost sm" href="/tickete/${ts[0].id}">Deschide ultimul</a>` : ''}
</div>
<div class="ticket-list">${ts.map(ticketRow).join('') || '<div class="ticket-row"><div class="tt"><b>Niciun ticket încă</b><span>scrie-ne primul mesaj</span></div></div>'}</div>
<div class="card" style="margin-top:16px;padding:22px 24px">
<h3 style="font-size:15.5px">Poate găsești răspunsul mai repede</h3>
<p style="margin-top:6px;font-size:13.5px">Termenii acoperă plățile, rambursarea, accesul și datele personale. Iar chatul clienților e plin de traderi care au trecut prin același lucru.</p>
<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px"><a class="btn ghost sm" href="/termeni">Termeni și condiții</a><a class="btn ghost sm" href="/chat">Chatul clienților</a></div>
</div>
</div>
</div></div>`;
}

function ticketPage(o) {
  const t = o.ticket || {}, ms = o.msgs || [], admin = !!o.isAdmin, closed = String(t.status) === 'inchis';
  return `<div class="wrap"><div class="crumbs"><a href="/tickete">Tickete</a><span>/</span>${esc(t.subject || '')}</div></div>
<header class="ph" style="padding:26px 0 10px"><div class="wrap">
<h1 style="font-size:clamp(28px,3.6vw,42px);margin-top:12px">${esc(t.subject || '')}</h1>
<div class="live-meta"><span class="${statusClass(t.status)}">${esc(statusLabel(t.status))}</span>
<span class="chip">Deschis ${esc(String(t.created_at || '').slice(0, 16))} UTC</span>
<span class="chip">Actualizat ${esc(String(t.updated_at || '').slice(0, 16))}</span></div>
</div></header>

<div class="wrap" style="padding-bottom:40px"><div style="max-width:820px">
<div class="thread">
${ms.map(m => `<div class="msgcard${m.is_admin ? ' admin' : ''}">
<div class="who"><b>${m.is_admin ? 'Echipa The Funded Diaries' : esc(m.name || m.email || 'Client')}</b><span>${esc(String(m.created_at || '').slice(0, 16))} UTC</span></div>
<div class="txt2">${esc(m.body)}</div></div>`).join('')}
</div>
${closed ? `<p class="mut" style="margin-top:18px;font-size:13.5px">Ticketul este închis și nu se mai poate scrie în el.${admin ? ' Redeschide-l din meniul de stare.' : ' Deschide un ticket nou dacă mai ai nevoie.'}</p>
<p style="margin-top:14px"><a class="btn ghost sm" href="/tickete">Ticketele mele</a></p>` : `
<form method="post" action="/tickete/${t.id}" class="f" style="margin-top:18px">
<label>Răspuns<textarea name="body" maxlength="4000" placeholder="Scrie un răspuns…" required></textarea></label>
<div class="thread-foot"><button class="btn primary">Trimite</button></div>
</form>
<form method="post" action="/tickete/${t.id}/inchide" onsubmit="return confirm('Închizi ticketul? După închidere nu mai poți scrie în el.')" style="margin-top:10px"><button class="btn ghost">Închide ticketul</button></form>`}
${admin ? `<form method="post" action="/admin/tickete/${t.id}/stare" class="f row" style="margin-top:18px;max-width:420px"><label style="flex:1">Stare<select name="status">${['deschis', 'in lucru', 'inchis'].map(s => `<option ${s === t.status ? 'selected' : ''}>${s}</option>`).join('')}</select></label><button class="btn ghost sm" style="align-self:flex-end">Schimbă starea</button></form>` : ''}
<p style="margin-top:22px"><a class="btn ghost sm" href="/tickete">← Ticketele mele</a></p>
</div></div>`;
}

/* ── legal ────────────────────────────────────── */
function legalPage() {
  return `<div class="wrap" style="padding-top:56px">
<div class="ph" style="padding:0 0 34px">
<span class="eyebrow"><i class="dot"></i>Legal</span>
<h1 style="font-size:clamp(34px,4.4vw,54px)">Termeni și <span class="serif grad">condiții.</span></h1>
<p class="lede" style="font-size:16px">Prin crearea unui cont și utilizarea platformei The Funded Diaries accepți termenii de mai jos.</p>
</div>
<div class="legal-wrap">
<nav class="toc" aria-label="Cuprins"><div class="ttl">Cuprins</div>
<a href="#cine">1. Cine suntem</a><a href="#cont">2. Cont și acces</a><a href="#cursuri">3. Cursuri și conținut</a><a href="#semnale">4. Semnale</a><a href="#refund">5. Plăți și rambursare</a><a href="#disclaimer">6. Disclaimer de risc</a><a href="#confidentialitate">7. Confidențialitate</a><a href="#reguli">8. Reguli de conduită</a><a href="#modificari">9. Modificări</a><a href="#contact">10. Contact</a>
</nav>
<div class="legal">
<div class="upd">Ultima actualizare: ${new Date().getUTCFullYear()} · The Funded Diaries</div>
<h2 id="cine">1. Cine suntem</h2>
<p>The Funded Diaries administrează această platformă de educație pentru trading. Ne poți contacta oricând la <a href="mailto:contact@thefundeddiaries.com">contact@thefundeddiaries.com</a>.</p>
<h2 id="cont">2. Cont și acces</h2>
<p>Accesul la cursuri, semnale, chat și sesiunile live se face pe baza contului personal. Datele de autentificare sunt confidențiale și nu pot fi transmise altor persoane. Ne rezervăm dreptul de a suspenda conturile care împart accesul, care încalcă regulile comunității sau care încearcă să copieze și să redistribuie materialele.</p>
<h2 id="cursuri">3. Cursuri și conținut</h2>
<p>Cursurile (video și text), materialele auxiliare și sesiunile live sunt destinate exclusiv uzului personal al cumpărătorului. Copierea, înregistrarea, redistribuirea sau revânzarea conținutului, integral sau parțial, este interzisă. Accesul la un curs se acordă pe durată nedeterminată, atât timp cât platforma funcționează și contul este activ.</p>
<h2 id="semnale">4. Semnale</h2>
<p>Abonamentele la semnale (Gold și Platinum) oferă acces la ideile de tranzacționare publicate de echipă pe durata abonamentului. Semnalele sunt opinii educaționale, publicate în timp real, și nu reprezintă o recomandare personalizată de investiții. Fiecare utilizator decide singur dacă și cum execută o tranzacție și își asumă integral rezultatul.</p>
<p>Abonamentul se activează după confirmarea plății și expiră la data afișată în cont. Nu se fac restituiri pentru perioadele neutilizate.</p>
<h2 id="refund">5. Plăți și rambursare</h2>
<p>Prețurile afișate sunt în moneda indicată la fiecare produs și pot fi modificate pentru achizițiile viitoare. Odată ce accesul la un curs digital a fost acordat, produsul este considerat livrat, iar rambursarea nu mai este posibilă, conform legislației privind conținutul digital livrat imediat. Pentru abonamentele la semnale, poți anula reînnoirea oricând, scriind la adresa de contact.</p>
<h2 id="disclaimer">6. Disclaimer de risc</h2>
<div class="warn"><p><b>Tranzacționarea pe piața valutară (Forex), pe indici, criptomonede sau alte instrumente cu efect de levier implică un risc ridicat de pierdere rapidă a capitalului.</b> O parte semnificativă a conturilor retail pierde bani. Conținutul acestei platforme — cursuri, materiale, semnale, sesiuni live, discuții în chat — are caracter strict educațional și informativ.</p></div>
<p>Nu oferim sfaturi de investiții personalizate, nu gestionăm fonduri și nu garantăm niciun rezultat, profit sau randament. Rezultatele din trecut nu indică rezultate viitoare. Nu tranzacționa cu bani pe care nu îți permiți să îi pierzi și consultă un specialist autorizat înainte de a lua decizii financiare.</p>
<p>The Funded Diaries nu răspunde pentru pierderile rezultate din aplicarea informațiilor prezentate pe platformă.</p>
<h2 id="confidentialitate">7. Confidențialitate și date personale</h2>
<p>Colectăm datele necesare funcționării contului: nume, adresă de email, parolă criptată, istoricul achizițiilor, mesajele din chat și tickete. Folosim aceste date pentru a-ți oferi accesul la produse, pentru a emite documentele de plată și pentru a te contacta legat de cont.</p>
<p>Nu vindem și nu închiriem datele tale către terți. Datele de plată sunt procesate de procesatorul de plăți și nu sunt stocate pe serverele noastre. Poți solicita ștergerea contului și a datelor asociate scriind la adresa de contact; vom păstra doar informațiile pe care legea ne obligă să le arhivăm.</p>
<h2 id="reguli">8. Reguli de conduită</h2>
<p>Chat-ul și ticketele sunt spații pentru discuții civilizate. Sunt interzise limbajul abuziv, amenințările, spam-ul, reclama la servicii terțe, distribuirea de materiale protejate prin drepturi de autor și tentativele de fraudă. Încălcarea regulilor poate duce la mutarea sau blocarea contului, fără rambursare.</p>
<h2 id="modificari">9. Modificări</h2>
<p>Putem actualiza acești termeni pentru a reflecta schimbări legislative sau de produs. Versiunea valabilă este cea publicată pe această pagină. Continuarea utilizării platformei după o actualizare înseamnă acceptarea noilor termeni.</p>
<h2 id="contact">10. Contact</h2>
<p>Pentru orice întrebare legată de termeni, facturare, acces sau date personale: <a href="mailto:contact@thefundeddiaries.com">contact@thefundeddiaries.com</a>. Răspundem în maximum 48 de ore lucrătoare.</p>
</div></div></div>`;
}

/* ── buy box ──────────────────────────────────── */
function buyBox(o) {
  const base = Math.max(0, Number(o.price) || 0), cur = o.currency || 'EUR';
  const cp = o.cp || null;
  const v = cp ? Math.max(0, Number(cp.value) || 0) : 0;
  const disc = !cp ? base : (cp.kind !== 'fix' ? base * Math.min(95, v) / 100 : v);
  const fin = cp ? Math.max(0.5, Math.round((base - disc) * 100) / 100) : base;
  const cuponTxt = cp ? (cp.kind === 'procent' ? '-' + v + '%' : '-' + v + ' ' + (cp.currency || 'EUR')) : '';
  const incPlan = o.plan === 'platinum' ? 'Dow Jones Platinum' : o.plan === 'gold' ? 'Dow Jones Gold' : '';
  const label = o.label || 'Cumpără';
  const action = o.action || '#';
  const preview = o.preview || '#';
  const priceHtml = cp && fin < base
    ? `<div class="amount">${esc(money(fin, cur))}</div><div class="once"><s style="opacity:.5">${esc(money(base, cur))}</s> · cupon ${esc(cp.code)} (${esc(cuponTxt)})</div>`
    : `<div class="amount">${esc(money(fin, cur))}</div><div class="once">plată unică · acces pe viață</div>`;
  return `<div class="buy"><div class="buy-in">
<span class="lbl">${esc(o.label2 || 'Acces')}</span>
${priceHtml}
<form method="get" action="${esc(preview)}" class="f">
<div class="row"><input name="cupon" placeholder="Cod de reducere" aria-label="Cod de reducere"><button class="btn ghost sm" type="submit">Aplică</button></div>
</form>
${o.anon
    ? `<a class="btn primary full" href="/login" style="margin-top:4px">${esc(label)}</a>`
    : cp
      ? `<form method="post" action="${esc(action)}"><input type="hidden" name="coupon" value="${esc(cp.code)}"><button class="btn primary full" style="margin-top:4px">${esc(label)} — ${esc(money(fin, cur))}</button></form><p class="fine"><a href="${esc(preview)}">Renunță la cupon</a></p>`
      : `<form method="post" action="${esc(action)}"><input type="hidden" name="coupon" value=""><button class="btn primary full" style="margin-top:4px">${esc(label)}</button></form>`}
${o.note ? `<p class="fine">${esc(o.note)}</p>` : ''}
${o.err ? `<p class="err" style="margin-top:12px">${esc(o.err)}</p>` : ''}
<p class="fine">Plată securizată. Codul de reducere se aplică înainte de plată.</p>
<ul class="inc">
<li>Video-ul cursului, doar pentru clienți</li>
${incPlan ? `<li><b>1 lună de semnale ${esc(incPlan)}</b> incluse la achiziție</li>` : ''}
<li>Semnalele planului, la ora stabilită</li>
<li>Chatul comunității, cu reply și reacții</li>
</ul>
</div></div>`;
}

/* ── chat palette override ────────────────────── */
function chatCss() {
  return `<style>
.dc-wrap{display:grid;grid-template-columns:248px minmax(0,1fr);grid-template-rows:minmax(0,1fr);width:min(1240px,calc(100% - 48px));margin:18px auto 0;border:1px solid var(--line);border-radius:24px;overflow:hidden;height:min(820px,calc(100dvh - 196px));min-height:470px;position:relative;z-index:2;background:radial-gradient(700px 400px at 80% 0%,rgba(255,90,95,.06),transparent 70%)}
.dc-main{display:grid;grid-template-rows:auto minmax(0,1fr) auto;min-width:0;min-height:0;overflow:hidden}
.dc-side-head{display:flex;align-items:center;gap:8px;font-family:var(--mono);font-size:9.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--dim);padding:0 4px 12px}
.dc-side-head::before{content:'';width:5px;height:5px;border-radius:50%;background:var(--ok);box-shadow:0 0 0 3px rgba(66,224,160,.14)}
.dc-side-head span{color:var(--muted);letter-spacing:.1em}
.dc-head{height:60px;display:flex;align-items:center;gap:9px;padding:0 20px;border-bottom:1px solid var(--line);flex:0 0 auto}
.dc-head .hash{color:var(--a1);font-size:20px;font-weight:400}
.dc-head .title{color:var(--text);font-size:15px;font-weight:600;letter-spacing:-.02em}
.dc-head .count{margin-left:auto;color:var(--dim);font-size:11px;font-family:var(--mono);letter-spacing:.1em}
.dc-body{min-height:0;overflow-y:auto;padding:16px 0;scroll-behavior:auto}
.dc-body::-webkit-scrollbar{width:9px}
.dc-body::-webkit-scrollbar-thumb{background:rgba(255,255,255,.08);border-radius:9px}
.msg{display:grid;grid-template-columns:38px 1fr;gap:12px;padding:8px 20px;position:relative;transition:.18s var(--ease)}
.msg:hover{background:rgba(255,255,255,.025)}
.msg.compact{padding-top:2px;padding-bottom:2px}
.msg-av{width:38px;height:38px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:rgba(255,255,255,.06);font-size:13px;font-weight:700;color:#0C0710;flex-shrink:0}
.msg-av img{width:100%;height:100%;object-fit:cover}
.msg-content{min-width:0}
.msg-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:3px}
.msg-name{font-size:13.5px;font-weight:600;letter-spacing:-.01em}
.msg-rank{font-family:var(--mono);font-size:8.5px;letter-spacing:.1em;padding:1px 6px;border-radius:4px;border:1px solid;text-transform:uppercase}
.msg-time{font-family:var(--mono);font-size:10px;color:var(--dim);letter-spacing:.06em}
.msg-time-hover{position:absolute;right:18px;top:12px;font-family:var(--mono);font-size:9.5px;color:var(--dim);opacity:0;transition:.2s}
.msg:hover .msg-time-hover{opacity:1}
.msg-body{font-size:14px;line-height:1.6;color:#E4DEDA;white-space:pre-wrap;word-break:break-word}
.msg-body a{color:#FFC6A8;text-decoration:underline;text-underline-offset:2px}
.msg-actions{display:flex;gap:2px;margin-top:5px;opacity:0;transition:.2s var(--ease)}
.msg:hover .msg-actions{opacity:1}
.msg-act{background:none;border:1px solid transparent;border-radius:8px;color:var(--dim);font-size:13px;padding:2px 7px;cursor:pointer;line-height:1.3;transition:.18s}
.msg-act:hover{background:rgba(255,255,255,.06);border-color:var(--line);color:var(--text)}
.msg-reply{display:flex;gap:8px;align-items:baseline;margin-bottom:6px;padding:7px 11px;border-radius:9px;background:rgba(0,0,0,.22);border-left:2px solid rgba(255,120,100,.5);font-size:11.5px;color:var(--dim);overflow:hidden}
.msg-reply .reply-icon{color:#FFC6A8}
.reply-name{color:var(--muted);font-weight:600;white-space:nowrap}
.reply-body{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.rx-row{display:flex;gap:5px;flex-wrap:wrap;margin-top:6px}
.rx-pill{font:inherit;font-size:11px;padding:2px 9px;border-radius:999px;cursor:pointer;background:rgba(255,255,255,.04);border:1px solid var(--line);color:var(--muted);transition:.2s var(--ease)}
.rx-pill:hover{border-color:var(--line2);color:var(--text)}
.rx-pill.mine{background:rgba(255,90,95,.12);border-color:rgba(255,90,95,.3);color:#FFC6A8}
.dc-side{border-right:1px solid var(--line);padding:16px 14px 18px;overflow-y:auto;background:rgba(0,0,0,.2);min-height:0}
.dc-users{display:flex;flex-direction:column;gap:2px}
.dc-usr{display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:10px;transition:.2s var(--ease)}
.dc-usr:hover{background:rgba(255,255,255,.04)}
.dc-side-av{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;color:#0C0710;flex-shrink:0;overflow:hidden}
.dc-side-av img{width:100%;height:100%;object-fit:cover}
.dc-un{min-width:0}
.dc-un b{display:block;font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px}
.dc-ub{display:flex;gap:4px;margin-top:3px;flex-wrap:wrap}
.bd{font-family:var(--mono);font-size:8.5px;letter-spacing:.1em;padding:1px 5px;border-radius:4px;border:1px solid;text-transform:uppercase}
.dc-composer-wrap{padding:12px 16px 15px;border-top:1px solid var(--line);background:rgba(0,0,0,.24);flex:0 0 auto;position:relative}
.dc-reply-bar{display:none;align-items:center;gap:8px;margin-bottom:8px;padding:7px 11px;border-radius:9px;background:rgba(255,255,255,.04);border:1px solid var(--line);font-size:12px;color:var(--muted)}
.dc-reply-bar.on{display:flex}
.dc-composer{display:flex;gap:8px;align-items:flex-end}
.dc-composer textarea{flex:1;font:inherit;font-size:14px;padding:12px 14px;border-radius:12px;min-height:46px;max-height:150px;resize:none;background:rgba(255,255,255,.05);border:1px solid var(--line2);color:var(--text);outline:none;transition:.2s;line-height:1.5}
.dc-composer textarea:focus{border-color:rgba(255,120,110,.5);box-shadow:0 0 0 3px rgba(255,90,95,.1)}
.dc-emoji-btn{width:44px;height:44px;border-radius:12px;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--muted);font-size:16px;cursor:pointer;flex-shrink:0;transition:.2s}
.dc-emoji-btn:hover{color:var(--text);border-color:var(--line2);background:rgba(255,255,255,.08)}
.dc-send{width:44px;height:44px;border-radius:12px;border:0;cursor:pointer;flex-shrink:0;background:linear-gradient(180deg,#FFD9C6,#FF6B6B);color:#210C0E;font-size:16px;box-shadow:0 8px 24px rgba(255,90,95,.3);transition:.2s var(--ease)}
.dc-send:hover{transform:translateY(-1px)}
.dc-pop{display:none;position:fixed;right:16px;bottom:92px;z-index:80;padding:10px;border-radius:14px;background:rgba(18,15,22,.98);border:1px solid var(--line2);box-shadow:0 24px 50px rgba(0,0,0,.6);grid-template-columns:repeat(6,1fr);gap:2px;width:266px}
.dc-pop.open{display:grid}
.dc-pop button{background:none;border:0;font-size:18px;padding:3px;cursor:pointer;border-radius:8px;transition:.15s}
.dc-pop button:hover{background:rgba(255,255,255,.08);transform:translateY(-1px)}
.dc-empty{padding:44px;text-align:center;color:var(--muted);font-size:14px}
.err{color:#FF9B9B;background:rgba(255,90,95,.08);border:1px solid rgba(255,90,95,.22);border-radius:10px;padding:10px 14px;font-size:13.5px}
.cancel{color:var(--muted)}
@media(max-width:900px){.dc-wrap{grid-template-columns:1fr;width:calc(100% - 24px);height:min(680px,calc(100dvh - 190px));border-radius:20px}.dc-side{display:none}.dc-head{height:54px;padding:0 16px}.msg{padding:8px 14px;grid-template-columns:34px 1fr;gap:10px}.msg-av{width:34px;height:34px}.dc-composer-wrap{padding:10px 12px 12px}}
@media(max-width:600px){
  .dc-wrap{width:calc(100% - 16px);height:calc(100dvh - 88px);min-height:360px;border-radius:16px;margin:10px auto 0}
  .dc-main{display:flex;flex-direction:column}
  .dc-tabs{flex:0 0 auto;height:48px;gap:4px;padding:0 8px}
  .dc-tab{padding:7px 9px;font-size:12px}
  .dc-tabs .count{display:none}
  .dc-body{flex:1 1 auto;min-height:0;padding:10px 0}
  .msg{padding:7px 10px;grid-template-columns:30px 1fr;gap:8px}
  .msg-av{width:30px;height:30px;font-size:11px}
  .msg-head{gap:6px}
  .msg-name{font-size:12.5px}
  .msg-box{padding:8px 11px 9px;border-radius:14px}
  .msg-body{font-size:13.5px}
  .msg-actions{opacity:1}
  .msg-time-hover{display:none}
  .dc-pin{padding:8px 12px;font-size:11.5px;flex-wrap:wrap;row-gap:4px}
  .dc-pin-t{flex:1 1 100%;padding-right:0}
  .dc-pin-g{margin-left:0}
  .dc-composer{gap:6px}
  .dc-composer textarea{font-size:16px;padding:10px 12px;min-height:42px;max-height:110px}
  .dc-photo-btn,.dc-emoji-btn,.dc-send{width:38px;height:38px;border-radius:11px;font-size:14px}
  .dc-composer-wrap{padding:8px 10px calc(10px + env(safe-area-inset-bottom))}
  .dc-reply-bar{font-size:11.5px}
  .dc-adm,.dc-adm-reset{width:calc(100% - 16px)}
  .dc-adm summary{padding:9px 12px;font-size:9.5px}
  .dc-adm-form{padding:10px 12px 12px;gap:8px 12px}
  .dc-adm-form label{font-size:12px}
  .dc-adm-form .btn{width:100%;margin-left:0}
  .dc-adm-reset{padding:0 12px 12px}
  .dc-pop{left:8px;right:8px;bottom:calc(76px + env(safe-area-inset-bottom));width:auto}
  .dc-mod{width:min(248px,calc(100vw - 20px))}
}
</style>`;
}

/* ── admin crm ───────────────────────────────────── */
const ADMIN_NAV = [
  { h: '/admin', t: 'Panou', i: '▣' },
  { h: '/admin/clienti', t: 'Clienți', i: '◎' },
  { h: '/admin/cursuri', t: 'Cursuri', i: '▤' },
  { h: '/admin/semnale', t: 'Semnale', i: '⟠' },
  { h: '/admin/cupoane', t: 'Cupoane', i: '%' },
  { h: '/admin/promo', t: 'Promo', i: '★' },
  { h: '/admin/email', t: 'Email', i: '✉' },
  { h: '/admin/chat', t: 'Chat', i: '#' },
  { h: '/admin/tickete', t: 'Tickete', i: '✉' },
  { h: '/admin/live', t: 'Live', i: '●' },
];

const adTime = t => {
  if (!t) return 0;
  const d = new Date(String(t).replace(' ', 'T') + 'Z');
  return isNaN(d.getTime()) ? 0 : d.getTime();
};
const adAv = u =>
  u && u.avatar_url
    ? `<div class="ad-av"><img src="${esc(u.avatar_url)}" alt=""></div>`
    : `<div class="ad-av">${esc(String((u && (u.name || u.email)) || '?').charAt(0).toUpperCase())}</div>`;

function adminCss() {
  return `<style>
.ad{display:grid;grid-template-columns:246px minmax(0,1fr);width:min(1420px,calc(100% - 32px));margin:16px auto 46px;border:1px solid var(--line);border-radius:26px;overflow:hidden;background:linear-gradient(180deg,rgba(255,255,255,.024),rgba(255,255,255,.006));position:relative;z-index:3;min-height:calc(100vh - 220px)}
.ad-nav{border-right:1px solid var(--line);padding:18px 12px;display:flex;flex-direction:column;gap:3px;background:rgba(0,0,0,.3)}
.ad-brand{display:flex;align-items:center;gap:10px;padding:5px 8px 15px;margin-bottom:8px;border-bottom:1px solid var(--line)}
.ad-brand .mark{width:29px;height:29px;border-radius:9px;display:grid;place-items:center;font-family:var(--serif);font-style:italic;font-size:18px;background:linear-gradient(160deg,#FFB59A,#FF5A5F);color:#1A0A0C;flex-shrink:0}
.ad-brand img.mark{background:none;box-shadow:none;object-fit:contain;padding:0;display:block}
.ad-brand b{display:block;font-size:13.5px;font-weight:600;letter-spacing:-.02em;line-height:1.2}
.ad-brand span{display:block;font-family:var(--mono);font-size:8.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--dim);margin-top:3px}
.ad-lbl{font-family:var(--mono);font-size:8.5px;letter-spacing:.18em;text-transform:uppercase;color:var(--dim);padding:12px 10px 7px}
.ad-a{display:flex;align-items:center;gap:10px;padding:9px 11px;border-radius:11px;font-size:13.5px;font-weight:500;color:var(--muted);transition:.18s var(--ease);border:1px solid transparent}
.ad-a i{font-style:normal;width:18px;text-align:center;font-size:12.5px;color:var(--dim)}
.ad-a:hover{color:var(--text);background:rgba(255,255,255,.045)}
.ad-a.on{color:var(--text);background:linear-gradient(90deg,rgba(255,90,95,.16),rgba(255,90,95,.03));border-color:rgba(255,90,95,.22)}
.ad-a.on i{color:#FFB199}
.ad-nav-foot{margin-top:auto;padding-top:14px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:2px}
.ad-body{display:flex;flex-direction:column;min-width:0}
.ad-top{display:flex;align-items:flex-end;justify-content:space-between;gap:18px;padding:22px 26px 20px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.ad-crumb{font-family:var(--mono);font-size:9.5px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim)}
.ad-top h1{font-size:27px;font-weight:500;letter-spacing:-.04em;margin-top:8px;line-height:1.1}
.ad-sub{color:var(--muted);font-size:13.5px;margin-top:7px;line-height:1.5}
.ad-actions{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.ad-content{padding:22px 26px 34px;display:flex;flex-direction:column;gap:18px}
.ad-kpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(164px,1fr));gap:12px}
.ad-kpi{border:1px solid var(--line);border-radius:16px;padding:15px 17px;background:linear-gradient(160deg,rgba(255,255,255,.045),rgba(255,255,255,.012));transition:.2s var(--ease)}
.ad-kpi:hover{border-color:var(--line2);transform:translateY(-1px)}
.ad-kpi span{font-family:var(--mono);font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim)}
.ad-kpi b{display:block;font-size:31px;font-weight:500;letter-spacing:-.045em;margin-top:8px;line-height:1;font-variant-numeric:tabular-nums}
.ad-kpi a{display:inline-block;margin-top:11px;font-size:12px;color:var(--a2)}
.ad-panel{border:1px solid var(--line);border-radius:18px;background:rgba(255,255,255,.018);overflow:hidden}
.ad-ph{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:13px 18px;border-bottom:1px solid var(--line);flex-wrap:wrap}
.ad-ph h2{font-size:15px;font-weight:600;letter-spacing:-.02em}
.ad-note{font-size:12px;color:var(--dim)}
.ad-pb{padding:16px 18px}
.ad-pb.flush{padding:0}
.ad-scroll{overflow-x:auto;-webkit-overflow-scrolling:touch}
.ad-tbl{width:100%;border-collapse:collapse;font-size:13.5px;min-width:600px}
.ad-tbl th{font-family:var(--mono);font-size:9px;letter-spacing:.16em;text-transform:uppercase;color:var(--dim);text-align:left;padding:11px 16px;background:rgba(255,255,255,.02);font-weight:500;white-space:nowrap}
.ad-tbl td{padding:11px 16px;border-top:1px solid var(--line);color:var(--muted);white-space:nowrap}
.ad-tbl td b{color:var(--text);font-weight:500}
.ad-tbl tbody tr{transition:.18s}
.ad-tbl tbody tr:hover{background:rgba(255,255,255,.028)}
.ad-tbl .ad-empty{text-align:center;color:var(--dim);padding:26px;white-space:normal}
.ad-pill{display:inline-flex;align-items:center;gap:5px;font-family:var(--mono);font-size:9px;letter-spacing:.1em;text-transform:uppercase;padding:3px 8px;border-radius:999px;border:1px solid var(--line);color:var(--muted);white-space:nowrap}
.ad-pill.ok{color:#7BEBB8;border-color:rgba(66,224,160,.3);background:rgba(66,224,160,.08)}
.ad-pill.warn{color:#FFC6A8;border-color:rgba(255,148,69,.32);background:rgba(255,148,69,.08)}
.ad-pill.bad{color:#FF9B9B;border-color:rgba(255,90,95,.3);background:rgba(255,90,95,.08)}
.ad-pill.gold{color:#FFC857;border-color:rgba(255,200,87,.3);background:rgba(255,200,87,.08)}
.ad-pill.plat{color:#CFE3FF;border-color:rgba(207,227,255,.28);background:rgba(207,227,255,.07)}
.ad-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(228px,1fr));gap:14px 16px;align-items:start}
.ad-form .ad-wide{grid-column:1/-1}
.ad-form textarea.big{min-height:150px}
.ad-check{display:flex;align-items:center;gap:9px;font-family:var(--sans);font-size:13px;letter-spacing:0;text-transform:none;color:var(--muted);margin-top:9px}
.ad-check input{width:auto;margin:0;min-height:0}
.ad-inline{display:flex;gap:9px;align-items:center;flex-wrap:wrap}
.ad-inline input{font:inherit;font-size:13px;padding:8px 11px;border-radius:9px;background:rgba(255,255,255,.04);border:1px solid var(--line2);color:var(--text);outline:none;width:94px}
.ad-inline input:focus{border-color:rgba(255,120,110,.5);box-shadow:0 0 0 3px rgba(255,90,95,.1)}
.ad-inline select{font:inherit;font-size:13px;padding:8px 11px;border-radius:9px;background:rgba(255,255,255,.04);border:1px solid var(--line2);color:var(--text);outline:none}
.ad-search{display:flex;gap:8px;flex-wrap:wrap;align-items:center;flex:1}
.ad-search input{flex:1;min-width:190px;font:inherit;font-size:13.5px;padding:10px 13px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid var(--line2);color:var(--text);outline:none}
.ad-search input:focus{border-color:rgba(255,120,110,.5);box-shadow:0 0 0 3px rgba(255,90,95,.1)}
.ad-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
.ad-flag{display:flex;gap:6px;flex-wrap:wrap}
.ad-av{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;color:#0C0710;background:rgba(255,255,255,.1);overflow:hidden;flex-shrink:0}
.ad-av img{width:100%;height:100%;object-fit:cover}
.ad-who{display:flex;align-items:center;gap:10px;min-width:0}
.ad-who b{display:block;font-size:13.5px;font-weight:500;color:var(--text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:240px}
.ad-who span{display:block;font-size:11.5px;color:var(--dim);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:260px}
.ad-split{display:grid;grid-template-columns:1.35fr 1fr;gap:18px;align-items:start}
.ad-col{display:flex;flex-direction:column;gap:18px;min-width:0}
.ad-msg{padding:12px 16px;border-top:1px solid var(--line)}
.ad-msg:first-child{border-top:0}
.ad-mhead{display:flex;align-items:center;gap:9px;flex-wrap:wrap;margin-bottom:6px}
.ad-mhead b{font-size:13.5px;font-weight:600;color:var(--text)}
.ad-mbody{font-size:13.5px;color:#E4DEDA;white-space:pre-wrap;word-break:break-word;line-height:1.55}
.ad-empty{padding:34px 18px;text-align:center;color:var(--dim);font-size:13.5px}
.ad-hint{font-size:12px;color:var(--dim);line-height:1.6}
.ad-bad{border-color:rgba(255,90,95,.24)}
@media(max-width:1080px){.ad-split{grid-template-columns:1fr}}
@media(max-width:920px){.ad{grid-template-columns:1fr;width:calc(100% - 20px);border-radius:20px;min-height:0}.ad-nav{flex-direction:row;flex-wrap:wrap;border-right:0;border-bottom:1px solid var(--line);padding:10px}.ad-brand{width:100%;border:0;padding:4px 6px 8px}.ad-lbl{display:none}.ad-nav-foot{display:none}.ad-a{padding:7px 10px;font-size:12.5px}.ad-top{padding:16px}.ad-top h1{font-size:23px}.ad-content{padding:16px}}
body:has(.ad) .footer{display:none}
body:has(.ad) main{padding-bottom:0}
/* admin pe telefon: navigatia devine banda orizontala, formularele o coloana */
@media(max-width:560px){
  .ad{width:calc(100% - 12px);margin:10px auto 26px;border-radius:16px}
  .ad-nav{flex-wrap:wrap;overflow:visible;gap:4px;padding:8px 10px 10px}
  .ad-brand{width:100%;flex:1 0 100%;border-bottom:1px solid var(--line);padding:4px 4px 8px;margin-bottom:4px}
  .ad-a{padding:7px 10px;font-size:12px;white-space:nowrap;flex:0 0 auto}
  .ad-top{padding:14px 13px}
  .ad-top h1{font-size:20px}
  .ad-sub{font-size:12.5px}
  .ad-actions{width:100%}
  .ad-actions .btn{flex:1}
  .ad-content{padding:12px 12px 22px;gap:13px}
  .ad-kpis{grid-template-columns:1fr 1fr;gap:9px}
  .ad-kpi{padding:12px 13px;border-radius:13px}
  .ad-kpi b{font-size:24px}
  .ad-panel{border-radius:14px}
  .ad-ph{padding:11px 13px}
  .ad-pb{padding:12px 13px}
  .ad-form{grid-template-columns:1fr;gap:11px}
  .ad-form .ad-wide{grid-column:auto}
  .ad-search{width:100%}
  .ad-search input{min-width:0;width:100%}
  .ad-search .btn{width:100%}
  .ad-inline{width:100%;gap:8px}
  .ad-inline input,.ad-inline select{width:100%!important;flex:1 1 100%;min-width:0}
  .ad-inline .btn{width:100%}
  .ad-who b,.ad-who span{max-width:170px}
  .ad-mhead{row-gap:6px}
  .ad-form textarea.big{min-height:110px}
}
</style>`;
}

function adminNav(path) {
  const on = h => (h === '/admin' ? String(path || '') === '/admin' : String(path || '').indexOf(h) === 0);
  return `<aside class="ad-nav">
<div class="ad-brand"><img class="mark" src="/tfd-logo.png" alt="The Funded Diaries"><div><b>The Funded Diaries</b><span>Admin CRM</span></div></div>
<div class="ad-lbl">Gestionează</div>
${ADMIN_NAV.map(n => `<a class="ad-a${on(n.h) ? ' on' : ''}" href="${n.h}"><i>${n.i}</i>${n.t}</a>`).join('')}
<div class="ad-nav-foot"><a class="ad-a" href="/" target="_blank"><i>↗</i>Vezi site-ul</a><a class="ad-a" href="/logout"><i>⏻</i>Ieșire</a></div>
</aside>`;
}

function adminPage(o) {
  const actions = o.actions ? `<div class="ad-actions">${o.actions}</div>` : '';
  return `${adminCss()}<div class="ad">${adminNav(o.path)}<div class="ad-body">
<header class="ad-top"><div><span class="ad-crumb">Admin${o.crumb ? ' / ' + esc(o.crumb) : ''}</span><h1>${esc(o.title || 'Panou')}</h1>${o.sub ? `<p class="ad-sub">${esc(o.sub)}</p>` : ''}</div>${actions}</header>
<div class="ad-content">${o.body || ''}</div></div></div>`;
}

function adminDash(o) {
  const kpi = (o.kpi || []).map(k => `<div class="ad-kpi"><span>${esc(k.label)}</span><b>${esc(k.value)}</b>${k.href ? `<a href="${k.href}">Deschide →</a>` : ''}</div>`).join('');
  const quick = (o.quick || []).map(x => `<a class="ad-a" style="border:1px solid var(--line);background:rgba(255,255,255,.025);padding:11px 13px" href="${x.href}"><i style="color:var(--a2)">${x.i || '→'}</i>${esc(x.t)}</a>`).join('');
  const tickets = (o.tickets || []).map(t => `<div class="ad-msg"><div class="ad-mhead"><a href="/tickete/${esc(t.id)}"><b>${esc(t.subject || '-')}</b></a><span class="ad-pill warn">${esc(t.status || '')}</span><span class="ad-note" style="margin-left:auto">${esc(t.name || t.email || '')} · ${esc(String(t.updated_at || '').slice(0, 16))}</span></div></div>`).join('');
  return adminPage({
    path: '/admin', title: 'Panou', crumb: 'Panou', sub: 'Cum stă platforma acum, într-o singură privire.',
    actions: `<a class="btn primary sm" href="/admin/curs/nou">Curs nou</a><a class="btn ghost sm" href="/admin/semnale">Semnal</a>`,
    body: `<div class="ad-kpis">${kpi}</div>
<div class="ad-split">
<section class="ad-panel"><div class="ad-ph"><h2>Acțiuni rapide</h2><span class="ad-note">Cele mai folosite</span></div><div class="ad-pb"><div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:8px">${quick}</div></div></section>
<section class="ad-panel"><div class="ad-ph"><h2>Tickete deschise</h2><a class="ad-pill" href="/admin/tickete">Vezi toate</a></div><div class="ad-pb flush">${tickets || '<p class="ad-empty">Niciun ticket deschis.</p>'}</div></section>
</div>`,
  });
}

function adminClients(o) {
  const rows = (o.users || []).map(u => {
    const flags = [];
    if (u.role === 'admin') flags.push('<span class="ad-pill bad">Admin</span>');
    if (u.gold) flags.push('<span class="ad-pill gold">Gold</span>');
    if (u.plat) flags.push('<span class="ad-pill plat">Platinum</span>');
    if (u.chatOff) flags.push('<span class="ad-pill warn">Chat oprit</span>');
    if (u.blocked) flags.push('<span class="ad-pill bad">Blocat</span>');
    if (!flags.length) flags.push('<span class="ad-pill ok">Activ</span>');
    return `<tr><td><div class="ad-who">${adAv(u)}<div><b>${esc(u.name || u.email || '-')}</b><span>${esc(u.email || '')}</span></div></div></td><td>${esc(u.role || 'client')}</td><td>${esc(u.courses || 0)}</td><td>${esc(String(u.created_at || '').slice(0, 10))}</td><td>${esc(u.last_login ? String(u.last_login).slice(0, 16) : '-')}</td><td><div class="ad-flag">${flags.join('')}</div></td><td><a class="btn ghost sm" href="/admin/client/${esc(u.id)}">Deschide</a></td></tr>`;
  }).join('');
  return adminPage({
    path: '/admin/clienti', title: 'Clienți', crumb: 'Clienți',
    sub: (o.users || []).length + ' clienți afișați. Caută după nume sau email și deschide fișa clientului.',
    body: `<section class="ad-panel">
<div class="ad-ph"><form class="ad-search" method="get" action="/admin/clienti"><input name="q" placeholder="Caută după nume sau email" value="${esc(o.q || '')}"><button class="btn ghost sm">Caută</button></form><a class="ad-pill" href="/admin/clienti">Toți clienții</a></div>
<div class="ad-scroll"><table class="ad-tbl"><thead><tr><th>Client</th><th>Rol</th><th>Cursuri</th><th>Înregistrat</th><th>Ultimul login</th><th>Stare</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="7" class="ad-empty">Niciun client găsit.</td></tr>'}</tbody></table></div>
</section>`,
  });
}

function adminClient(o) {
  const u = o.u || {}, b = '/admin/client/' + esc(u.id), mutedNow = adTime(u.muted_until) > Date.now();
  const plans = (o.plans || []).map(P => {
    const until = u[P.f], on = adTime(until) > Date.now();
    const name = P.k === 'gold' ? 'Dow Jones Gold' : 'Dow Jones Platinum';
    return `<div class="ad-msg"><div class="ad-mhead"><b>${esc(name)}</b>${on ? `<span class="ad-pill ok">activ · ${esc(String(until).slice(0, 16))} UTC</span>` : '<span class="ad-pill">inactiv</span>'}</div><div class="ad-row"><form method="post" action="${b}/semnal" class="ad-inline"><input type="hidden" name="plan" value="${esc(P.k)}"><input name="days" type="number" min="1" value="${esc(String((P.k === 'gold' ? o.goldDays : o.platDays) || 30))}"><button class="btn ghost sm">Acordă / prelungește</button></form><form method="post" action="${b}/semnal"><input type="hidden" name="plan" value="${esc(P.k)}"><input type="hidden" name="days" value="0"><button class="btn danger sm">Revocă</button></form></div></div>`;
  }).join('');
  const ac = (o.accesses || []).map(a => `<tr><td><b>${esc(a.title)}</b></td><td>${esc(String(a.granted_at || '').slice(0, 16))}</td><td>${esc(a.source || '-')}</td><td><form method="post" action="${b}/revoca/${esc(a.id)}"><button class="btn danger sm">Revocă</button></form></td></tr>`).join('');
  const tks = (o.tickets || []).map(t => `<tr><td><a href="/tickete/${esc(t.id)}"><b>${esc(t.subject)}</b></a></td><td>${esc(t.status)}</td><td>${esc(String(t.updated_at || '').slice(0, 16))}</td><td><a class="btn ghost sm" href="/tickete/${esc(t.id)}">Deschide</a></td></tr>`).join('');
  const logs = (o.logins || []).map(l => `<div class="ad-msg"><div class="ad-mhead"><b style="font-weight:500">${esc(String(l.at || '').slice(0, 16))}</b><span class="ad-pill">${esc(l.ip || '-')}</span><span class="ad-note" style="margin-left:auto;overflow:hidden;text-overflow:ellipsis;max-width:320px">${esc(l.ua || '-')}</span></div></div>`).join('');
  return adminPage({
    path: '/admin/clienti', title: u.name || u.email || 'Client', crumb: 'Clienți / ' + (u.name || u.email || ''),
    sub: (u.email || '') + ' · ' + (u.role || 'client') + (u.blocked ? ' · cont blocat' : ''),
    actions: `<a class="btn ghost sm" href="/admin/email?u=${esc(u.id)}">Trimite email</a><a class="btn ghost sm" href="/admin/clienti">← Clienți</a><form method="post" action="${b}/blocheaza"><button class="btn ghost sm">${u.blocked ? 'Deblochează' : 'Blochează'}</button></form>`,
    body: `
<div class="ad-panel"><div class="ad-pb"><div class="ad-row" style="justify-content:space-between">
<div class="ad-who">${adAv(u)}<div><b>${esc(u.name || u.email || '-')}</b><span>${esc(u.email || '')} · ${esc(u.role || 'client')}</span></div></div>
<div class="ad-flag"><span class="ad-pill ${u.blocked ? 'bad' : 'ok'}">${u.blocked ? 'blocat' : 'activ'}</span><span class="ad-pill ${mutedNow ? 'warn' : ''}">${mutedNow ? 'chat oprit până la ' + esc(String(u.muted_until).slice(0, 16)) : 'chat activ'}</span><span class="ad-pill">${esc(String(u.created_at || '').slice(0, 10))}</span><span class="ad-pill">${esc(u.login_count || 0)} login-uri</span></div>
</div></div></div>
<div class="ad-split">
<div class="ad-col">
<section class="ad-panel"><div class="ad-ph"><h2>Semnale</h2><span class="ad-note">Abonamente Dow Jones</span></div><div class="ad-pb flush">${plans || '<p class="ad-empty">Fără planuri.</p>'}</div></section>
<section class="ad-panel"><div class="ad-ph"><h2>Acces la cursuri</h2><span class="ad-note">${(o.accesses || []).length} active</span></div><div class="ad-scroll"><table class="ad-tbl"><thead><tr><th>Curs</th><th>De la</th><th>Sursă</th><th></th></tr></thead><tbody>${ac || '<tr><td colspan="4" class="ad-empty">Fără acces la cursuri.</td></tr>'}</tbody></table></div><div class="ad-pb"><form method="post" action="${b}/acorda" class="ad-inline"><select name="course_id">${(o.courses || []).map(c => `<option value="${esc(c.id)}">${esc(c.title)}</option>`).join('')}</select><button class="btn ghost sm">Acordă acces</button></form><p class="ad-hint" style="padding:0 18px 16px;margin:0">La cursurile Gold sau Platinum, acordarea manuală adaugă automat o lună de semnale, dacă planul nu este deja activ.</p></div></section>
<section class="ad-panel"><div class="ad-ph"><h2>Tickete</h2><span class="ad-note">${(o.tickets || []).length} tickete</span></div><div class="ad-scroll"><table class="ad-tbl"><thead><tr><th>Subiect</th><th>Stare</th><th>Actualizat</th><th></th></tr></thead><tbody>${tks || '<tr><td colspan="4" class="ad-empty">Niciun ticket.</td></tr>'}</tbody></table></div></section>
</div>
<div class="ad-col">
<section class="ad-panel"><div class="ad-ph"><h2>Nume client</h2><span class="ad-note">Apare în chat, tickete și fișă</span></div><div class="ad-pb"><form method="post" action="${b}/nume" class="ad-inline"><input name="name" value="${esc(u.name || '')}" maxlength="80" placeholder="Nume client" required style="width:auto;flex:1;min-width:150px"><button class="btn primary sm">Salvează numele</button></form><p class="ad-hint" style="margin:11px 0 0">Schimbă numele afișat al clientului. Emailul și parola rămân neschimbate.</p></div></section>
<section class="ad-panel"><div class="ad-ph"><h2>Chat</h2><span class="ad-note">Moderare</span></div><div class="ad-pb"><form method="post" action="${b}/muta" class="ad-inline"><input name="days" type="number" min="1" value="1"><button class="btn ghost sm">Oprește chat-ul</button></form><form method="post" action="${b}/muta" style="margin-top:9px"><input type="hidden" name="days" value="0"><button class="btn ghost sm">Repornește chat-ul</button></form></div></section>
<section class="ad-panel"><div class="ad-ph"><h2>Securitate</h2><span class="ad-note">Cont și parolă</span></div><div class="ad-pb"><form method="post" action="${b}/parola" class="ad-inline"><input name="pass" type="password" minlength="8" placeholder="Parolă nouă" required style="width:auto;flex:1;min-width:150px"><button class="btn ghost sm">Resetează</button></form><form method="post" action="${b}/sterge" onsubmit="return confirm('Ștergi clientul?')" style="margin-top:10px"><button class="btn danger sm">Șterge clientul</button></form></div></section>
<section class="ad-panel"><div class="ad-ph"><h2>Istoric login</h2><span class="ad-note">Ultimele 25</span></div><div class="ad-pb flush">${logs || '<p class="ad-empty">Fără autentificări.</p>'}</div></section>
</div>
</div>`,
  });
}

function adminCourses(o) {
  const rows = (o.courses || []).map(c => `<tr><td><a href="/admin/curs/${esc(c.id)}"><b>${esc(c.title)}</b></a></td><td>${esc(c.slug || '-')}</td><td>${esc(c.price + ' ' + (c.currency || 'EUR'))}</td><td>${c.coming_soon ? '<span class="ad-pill">în curând</span>' : c.published ? '<span class="ad-pill ok">publicat</span>' : '<span class="ad-pill">ciornă</span>'}</td><td>${esc(c.sort_order || 0)}</td><td><div class="ad-row"><a class="btn ghost sm" href="/admin/curs/${esc(c.id)}">Editează</a><form method="post" action="/admin/curs/${esc(c.id)}/sterge" onsubmit="return confirm('Ștergi acest curs? Se șterg și accesele. Plățile rămân în istoric.')"><button class="btn danger sm">Șterge</button></form></div></td></tr>`).join('');
  return adminPage({
    path: '/admin/cursuri', title: 'Cursuri', crumb: 'Cursuri', sub: (o.courses || []).length + ' cursuri în platformă.',
    actions: `<a class="btn primary sm" href="/admin/curs/nou">Curs nou</a>`,
    body: `<section class="ad-panel"><div class="ad-ph"><h2>Toate cursurile</h2><span class="ad-note">Titlu, preț, publicare și ordine</span></div><div class="ad-scroll"><table class="ad-tbl"><thead><tr><th>Curs</th><th>Slug</th><th>Preț</th><th>Stare</th><th>Ordine</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="6" class="ad-empty">Niciun curs încă.</td></tr>'}</tbody></table></div></section>`,
  });
}

function adCourseForm(c, action) {
  return `<form method="post" action="${esc(action)}" class="ad-form f">
<label>Titlu<input name="title" value="${esc(c.title || '')}" required></label>
<label>Subtitlu<input name="subtitle" value="${esc(c.subtitle || '')}"></label>
<label>Slug (link)<input name="slug" value="${esc(c.slug || '')}" placeholder="ex: curs-dow-jones"></label>
<label>Preț<input name="price" type="number" step="0.01" min="0" value="${esc(c.price || 0)}"></label>
<label>Monedă<input name="currency" value="${esc(c.currency || 'EUR')}"></label>
<label>Copertă (link imagine)<input name="cover_url" value="${esc(c.cover_url || '')}"></label>
<div class="up ad-wide" data-up>
<span class="up-lbl">Video tutorial (se încarcă direct în platformă)</span>
<input type="hidden" name="video_url" value="${esc(c.video_url || '')}" data-up-value>
<div class="up-row"><input type="file" accept="video/mp4,video/webm,video/quicktime" data-up-file><button type="button" class="btn ghost sm" data-up-clear>Șterge video</button></div>
<div class="up-bar"><i data-up-bar></i></div>
<div class="up-note" data-up-note>${c.video_url ? 'Video actual: ' + esc(c.video_url) : 'MP4 sau WebM, până la 400 MB. Se încarcă pe bucăți, direct pe platformă.'}</div>
</div>
<label class="ad-wide">Descriere lungă<textarea name="long_description" class="big">${esc(c.long_description || c.description || '')}</textarea></label>
<label>Ordine<input name="sort_order" type="number" value="${esc(c.sort_order || 0)}"></label>
<label><span>Publicare</span><span class="ad-check"><input type="checkbox" name="published" ${c.published ? 'checked' : ''}> Vizibil pe site</span></label>
<label><span>Vânzare</span><span class="ad-check"><input type="checkbox" name="coming_soon" ${c.coming_soon ? 'checked' : ''}> Marchează „În curând” (badge, fără buton de cumpărare)</span></label>
<div class="ad-wide ad-row"><button class="btn primary">Salvează cursul</button><a class="btn ghost" href="/admin/cursuri">Anulează</a></div>
</form>`;
}

function adminCourseEdit(o) {
  const c = o.course || {};
  const side = c.id
    ? `<section class="ad-panel"><div class="ad-ph"><h2>Acces</h2><span class="ad-note">Cine vede cursul</span></div><div class="ad-pb"><p class="ad-hint">Accesul se acordă automat după plată și manual din fișa clientului.</p><p style="margin-top:10px"><a class="btn ghost sm" href="/admin/clienti">Deschide Clienți</a></p></div></section>
<section class="ad-panel ad-bad"><div class="ad-ph"><h2>Zonă periculoasă</h2></div><div class="ad-pb"><form method="post" action="/admin/curs/${esc(c.id)}/sterge" onsubmit="return confirm('Ștergi acest curs? Se șterg și accesele. Plățile rămân în istoric.')"><button class="btn danger sm">Șterge cursul</button></form></div></section>`
    : `<section class="ad-panel"><div class="ad-ph"><h2>Publicare</h2></div><div class="ad-pb"><p class="ad-hint">Cursul apare pe site doar după ce bifezi „Vizibil pe site” și salvezi. Accesul se acordă după prima salvare, din fișa clientului.</p></div></section>`;
  return adminPage({
    path: '/admin/cursuri', title: c.title || 'Curs', crumb: 'Cursuri / ' + (c.title || ''),
    sub: c.id ? 'Editează pagina cursului, video-ul și accesul clienților.' : 'Completează datele cursului. După salvare poți încărca video-ul.',
    actions: `${c.id ? `<a class="btn ghost sm" href="/cursuri/${esc(c.slug || c.id)}" target="_blank">Vezi pagina publică</a>` : ''}<a class="btn ghost sm" href="/admin/cursuri">← Cursuri</a>`,
    body: `<div class="ad-split">
<div class="ad-col">
<section class="ad-panel"><div class="ad-ph"><h2>Detalii curs</h2><span class="ad-note">${esc(c.slug || '')}</span></div><div class="ad-pb">${adCourseForm(c, o.action || ('/admin/curs/' + c.id))}</div></section>
</div>
<div class="ad-col">
${side}
</div>
</div>${uploadJs()}`,
  });
}
function adSignalSettings(S, P) {
  return `<form method="post" action="/admin/semnale" class="ad-form f">
<label class="ad-wide"><span>Stare semnale</span><span class="ad-check"><input type="checkbox" name="sig_enabled" ${S.sig_enabled === '1' ? 'checked' : ''}> Semnalele sunt active pe site</span></label>
<label class="ad-wide">Text detalii semnale<textarea name="sig_intro" class="big">${esc(S.sig_intro || '')}</textarea></label>
<label>Monedă<input name="sig_currency" value="${esc(S.sig_currency || 'EUR')}"></label>
${P.map(x => `<label>${esc(S[x.t] || x.k)} — titlu<input name="${x.t}" value="${esc(S[x.t] || '')}"></label>
<label>${esc(S[x.t] || x.k)} — preț<input name="${x.p}" type="number" step="0.01" min="0" value="${esc(S[x.p] || '0')}"></label>
<label>${esc(S[x.t] || x.k)} — zile<input name="${x.d}" type="number" min="1" value="${esc(S[x.d] || '30')}"></label>
<label class="ad-wide">${esc(S[x.t] || x.k)} — descriere<input name="${x.x}" value="${esc(S[x.x] || '')}"></label>`).join('')}
<div class="ad-wide ad-row"><button class="btn primary">Salvează setările</button></div>
</form>`;
}

function adminSignals(o) {
  const S = o.S || {}, P = o.plans || [];
  return adminPage({
    path: '/admin/semnale', title: 'Semnale', crumb: 'Semnale', sub: 'Prețuri, abonamente și chatul fiecărui plan.',
    body: `<div class="ad-split">
<div class="ad-col">
<section class="ad-panel"><div class="ad-ph"><h2>Setări abonamente</h2><span class="ad-note">${S.sig_enabled === '1' ? 'semnale active' : 'semnale oprite'}</span></div><div class="ad-pb">${adSignalSettings(S, P)}</div></section>
</div>
<div class="ad-col">
<section class="ad-panel"><div class="ad-ph"><h2>Chatul semnalelor</h2><span class="ad-note">scrie doar echipa</span></div><div class="ad-pb">
<p class="ad-sub" style="margin:0 0 14px">Fiecare plan are chatul lui, ca la chatul clienților. Semnalele le publici direct din pagina planului; clienții doar citesc și reacționează.</p>
<div class="ad-row"><a class="btn primary sm" href="/semnale/gold">Deschide chatul Gold</a><a class="btn ghost sm" href="/semnale/platinum">Deschide chatul Platinum</a></div>
</div></section>
</div>
</div>`,
  });
}

function adCupForm(c, action) {
  return `<form method="post" action="${esc(action)}" class="ad-form f">
<label>Cod cupon<input name="code" value="${esc(c.code || '')}" placeholder="ex: GOLD20" required></label>
<label>Tip reducere<select name="kind">${[['procent', 'Procent (%)'], ['fix', 'Sumă fixă']].map(([k, t]) => `<option value="${k}" ${(c.kind || 'procent') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
<label>Valoare<input name="value" type="number" step="0.01" min="0" value="${esc(c.value || 0)}" required></label>
<label>Monedă (sumă fixă)<input name="currency" value="${esc(c.currency || 'EUR')}"></label>
<label>Se aplică la<select name="target">${[['toate', 'Toate produsele'], ['curs', 'Doar cursurile'], ['semnal', 'Doar abonamentele']].map(([k, t]) => `<option value="${k}" ${(c.target || 'toate') === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
<label>Utilizări maxime (0 = nelimitat)<input name="max_uses" type="number" min="0" value="${esc(c.max_uses || 0)}"></label>
<label>Expiră la<input name="expires_at" value="${esc(c.expires_at || '')}" placeholder="2026-12-31 23:59"></label>
<label><span>Stare</span><span class="ad-check"><input type="checkbox" name="active" ${c.active === undefined || c.active ? 'checked' : ''}> Cupon activ</span></label>
<div class="ad-wide ad-row"><button class="btn primary">Salvează cuponul</button><a class="btn ghost" href="/admin/cupoane">Anulează</a></div>
</form>`;
}

function adminCoupons(o) {
  const cs = o.coupons || [];
  const rows = cs.map(c => `<tr><td><b>${esc(c.code)}</b></td><td>${c.kind === 'procent' ? 'procent' : 'sumă fixă'}</td><td>${esc(c.kind === 'procent' ? '-' + Math.max(0, +c.value || 0) + '%' : '-' + Math.max(0, +c.value || 0) + ' ' + (c.currency || 'EUR'))}</td><td>${esc(c.target === 'curs' ? 'cursuri' : c.target === 'semnal' ? 'semnale' : 'toate')}</td><td>${esc((c.uses || 0) + ' / ' + (+c.max_uses > 0 ? c.max_uses : '∞'))}</td><td>${esc(c.expires_at || '-')}</td><td>${c.active ? '<span class="ad-pill ok">activ</span>' : '<span class="ad-pill">oprit</span>'}</td><td><div class="ad-row"><a class="btn ghost sm" href="/admin/cupoane/${esc(c.id)}">Editează</a><form method="post" action="/admin/cupoane/${esc(c.id)}/sterge" onsubmit="return confirm('Ștergi cuponul?')"><button class="btn danger sm">Șterge</button></form></div></td></tr>`).join('');
  return adminPage({
    path: '/admin/cupoane', title: 'Cupoane', crumb: 'Cupoane', sub: 'Coduri de reducere pentru cursuri și abonamentele la semnale.',
    actions: `<a class="btn primary sm" href="#cupon-nou">Cupon nou</a>`,
    body: `${o.err ? `<p class="err">${esc(o.err)}</p>` : ''}<div class="ad-split">
<div class="ad-col"><section class="ad-panel" id="cupon-nou"><div class="ad-ph"><h2>Cupon nou</h2><span class="ad-note">Se aplică la plată</span></div><div class="ad-pb">${adCupForm({ active: 1 }, '/admin/cupoane/nou')}</div></section></div>
<div class="ad-col"><section class="ad-panel"><div class="ad-ph"><h2>Cupoane existente</h2><span class="ad-note">${cs.length} cupoane</span></div><div class="ad-scroll"><table class="ad-tbl"><thead><tr><th>Cod</th><th>Tip</th><th>Reducere</th><th>Se aplică la</th><th>Folosit</th><th>Expiră</th><th>Stare</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="8" class="ad-empty">Niciun cupon încă.</td></tr>'}</tbody></table></div></section></div>
</div>`,
  });
}

function adminCouponEdit(o) {
  const c = o.coupon || {};
  return adminPage({
    path: '/admin/cupoane', title: 'Cupon ' + (c.code || ''), crumb: 'Cupoane / ' + (c.code || ''),
    sub: 'Folosit de ' + (c.uses || 0) + ' ori' + (+c.max_uses > 0 ? ' din ' + c.max_uses : '') + '.',
    actions: `<a class="btn ghost sm" href="/admin/cupoane">← Cupoane</a>`,
    body: `<div class="ad-split">
<div class="ad-col"><section class="ad-panel"><div class="ad-ph"><h2>Editează cuponul</h2></div><div class="ad-pb">${adCupForm(c, '/admin/cupoane/' + c.id)}</div></section></div>
<div class="ad-col"><section class="ad-panel ad-bad"><div class="ad-ph"><h2>Ștergere</h2></div><div class="ad-pb"><form method="post" action="/admin/cupoane/${esc(c.id)}/sterge" onsubmit="return confirm('Ștergi cuponul?')"><button class="btn danger sm">Șterge cuponul</button></form></div></section></div>
</div>`,
  });
}

function adminChat(o) {
  const ms = o.rows || [], qs = String(o.q || '').toLowerCase();
  const chats = o.chats || [{ k: 'general', t: 'chat-general', off: !!o.off, slow: Math.max(0, +o.slow || 0) }];
  const chName = c => c.k === 'general' ? 'chatul general' : c.k === 'profituri' ? 'chatul profituri' : 'chatul semnalelor ' + (c.k === 'sig-gold' ? 'Gold' : 'Platinum');
  const chTitle = c => c.k === 'general' ? 'Setări chat general' : c.k === 'profituri' ? 'Setări chat profituri' : 'Setări chat semnale ' + (c.k === 'sig-gold' ? 'Gold' : 'Platinum');
  const panels = chats.map(c => {
    const off = !!c.off, slow = Math.max(0, +c.slow || 0);
    return `<section class="ad-panel"><div class="ad-ph"><h2>${esc(chTitle(c))}</h2><span class="ad-note">${off ? 'chat oprit' : 'chat activ'}${slow > 0 ? ' · mod lent ' + slow + 's' : ''}</span></div><div class="ad-pb">
<form method="post" action="/admin/chat/setari" class="ad-form f">
<label class="ad-wide"><span>Stare chat</span><span class="ad-check"><input type="checkbox" name="chat_off" ${off ? 'checked' : ''}> Oprește ${esc(chName(c))} (clienții doar citesc)</span></label>
<label>Mod lent — secunde între mesaje (0 = oprit)<input name="chat_slow" type="number" min="0" max="3600" value="${esc(String(slow))}"></label>
<input type="hidden" name="c" value="${esc(c.k)}">
<div class="ad-wide ad-row"><button class="btn primary">Salvează setările</button></div>
</form>
<form method="post" action="/chat/reset" class="ad-inline" onsubmit="return confirm('Resetezi ${esc(chName(c))}? Toate mesajele vechi se șterg și chatul pornește de la zero.') " style="margin-top:12px">
<input type="hidden" name="c" value="${esc(c.k)}"><input type="hidden" name="back" value="/admin/chat">
<button class="btn danger sm">Resetează ${esc(chName(c))}</button>
</form></div></section>`;
  }).join('');
  const list = ms.filter(m => !qs || String(m.body || '').toLowerCase().includes(qs)).map(m => `<div class="ad-msg"><div class="ad-mhead"><a href="/admin/client/${esc(m.user_id)}"><b>${esc(m.name || m.email || 'Client')}</b></a><span class="ad-note">${esc(roDT(m.created_at))}</span><form method="post" action="/admin/chat/${esc(m.id)}/sterge" onsubmit="return confirm('Ștergi mesajul?')" style="margin-left:auto"><button class="btn danger sm">Șterge</button></form></div><div class="ad-mbody">${esc(m.body)}</div></div>`).join('');
  return adminPage({
    path: '/admin/chat', title: 'Chat clienți', crumb: 'Chat', sub: 'Setări de moderare separate pentru fiecare chat: general, profituri, Gold și Platinum.',
    body: `${panels}
<section class="ad-panel"><div class="ad-ph"><form class="ad-search" method="get" action="/admin/chat"><input name="q" placeholder="Caută în mesaje" value="${esc(o.q || '')}"><button class="btn ghost sm">Caută</button></form><span class="ad-pill">${ms.length} mesaje</span></div><div class="ad-pb flush">${list || '<p class="ad-empty">Niciun mesaj.</p>'}</div></section>`,
  });
}

function adminTickets(o) {
  const ts1 = o.rows || [], st = String(o.filter || '');
  const rows = ts1.map(t => `<tr><td><a href="/tickete/${esc(t.id)}"><b>${esc(t.subject)}</b></a></td><td><div class="ad-who">${adAv({ name: t.name, email: t.email })}<div><b>${esc(t.name || t.email || '-')}</b><span>${esc(t.email || '')}</span></div></div></td><td>${t.status === 'inchis' ? '<span class="ad-pill">închis</span>' : t.status === 'in lucru' ? '<span class="ad-pill warn">în lucru</span>' : '<span class="ad-pill ok">deschis</span>'}</td><td>${esc(String(t.created_at || '').slice(0, 16))}</td><td>${esc(String(t.updated_at || '').slice(0, 16))}</td><td><a class="btn ghost sm" href="/tickete/${esc(t.id)}">Deschide</a></td></tr>`).join('');
  return adminPage({
    path: '/admin/tickete', title: 'Tickete', crumb: 'Tickete', sub: 'Solicitările clienților, în ordinea ultimei actualizări.',
    actions: `<a class="btn ghost sm" href="/admin/tickete">Deschise</a><a class="btn ghost sm" href="/admin/tickete?s=toate">Toate</a><a class="btn ghost sm" href="/admin/tickete?s=inchis">Închise</a>`,
    body: `<section class="ad-panel"><div class="ad-ph"><h2>${st === 'toate' ? 'Toate ticketele' : st === 'inchis' ? 'Tickete închise' : 'Tickete deschise'}</h2><span class="ad-note">${ts1.length} tickete</span></div><div class="ad-scroll"><table class="ad-tbl"><thead><tr><th>Subiect</th><th>Client</th><th>Stare</th><th>Deschis</th><th>Actualizat</th><th></th></tr></thead><tbody>${rows || '<tr><td colspan="6" class="ad-empty">Niciun ticket.</td></tr>'}</tbody></table></div></section>`,
  });
}

function adminLive(o) {
  return adminPage({
    path: '/admin/live', title: 'Setări Live', crumb: 'Live', sub: 'Controlează emisiunea live și materialul embedded de pe pagina Live.',
    actions: o.on ? '<span class="ad-pill ok">live acum</span>' : '<span class="ad-pill">offline</span>',
    body: `<div class="ad-split">
<div class="ad-col"><section class="ad-panel"><div class="ad-ph"><h2>Emisiune live</h2><span class="ad-note">Vizibil clienților</span></div><div class="ad-pb">
<form method="post" action="/admin/live" class="ad-form f">
<label class="ad-wide"><span>Stare</span><span class="ad-check"><input type="checkbox" name="is_live" ${o.on ? 'checked' : ''}> Suntem LIVE acum</span></label>
<label class="ad-wide">Link embed (YouTube live / Vimeo / alt player)<input name="live_embed" value="${esc(o.embed || '')}"></label>
<label class="ad-wide">Program<input name="live_schedule" value="${esc(o.schedule || '')}" placeholder="ex: Luni–Vineri 10:00"></label>
<div class="ad-wide ad-row"><button class="btn primary">Salvează</button><a class="btn ghost" href="/live" target="_blank">Vezi pagina Live</a></div>
</form>
</div></section></div>
<div class="ad-col"><section class="ad-panel"><div class="ad-ph"><h2>Cum funcționează</h2></div><div class="ad-pb"><p class="ad-hint">Cât timp „Suntem LIVE” este bifat, pagina Live afișează playerul embed pentru clienții cu acces. Programul apare sub player. Fără embed, pagina arată doar programul.</p></div></section></div>
</div>`,
  });
}

function adminPromo(o) {
  const on = !!o.on;
  return adminPage({
    path: '/admin/promo', title: 'Colț promo', crumb: 'Promo', sub: 'Panglica diagonală cu codul de reducere, din colțul din stânga jos al site-ului.',
    actions: on ? '<span class="ad-pill ok">pornit pe site</span>' : '<span class="ad-pill">oprit</span>',
    body: `<div class="ad-split">
<div class="ad-col"><section class="ad-panel"><div class="ad-ph"><h2>Textul panglicii</h2><span class="ad-note">Apare pe toate paginile publice</span></div><div class="ad-pb">
<form method="post" action="/admin/promo" class="ad-form f">
<label class="ad-wide"><span>Stare</span><span class="ad-check"><input type="checkbox" name="promo_on" ${on ? 'checked' : ''}> Arată colțul promo pe site</span></label>
<label class="ad-wide">Text pe panglică<input name="promo_ribbon" value="${esc(o.ribbon || '')}" maxlength="26" placeholder="50% REDUCERE"></label>
<label>Cod de reducere<input name="promo_code" value="${esc(o.code || '')}" maxlength="40" placeholder="ex: LANSARE50"></label>
<label>Link (unde duce clickul)<input name="promo_link" value="${esc(o.link || '')}" maxlength="200" placeholder="/cursuri"></label>
<div class="ad-wide ad-row"><button class="btn primary">Salvează panglica</button><a class="btn ghost" href="/" target="_blank">Vezi pe site</a></div>
</form></div></section></div>
<div class="ad-col"><section class="ad-panel"><div class="ad-ph"><h2>Previzualizare</h2><span class="ad-note">Așa arată colțul</span></div><div class="ad-pb"><div class="promo-demo"><div class="promo-corner promo-static"><a class="promo-rib" href="#"><span class="promo-txt"><b>${esc(o.ribbon || '50% REDUCERE')}</b>${o.code ? `<small>COD ${esc(o.code)}</small>` : ''}</span></a><button class="promo-x" type="button">×</button></div></div></div></section>
<section class="ad-panel"><div class="ad-ph"><h2>Cum funcționează</h2></div><div class="ad-pb"><p class="ad-hint">Panglica stă fix în colțul din stânga jos, pe paginile publice (nu în admin și nu în chat, ca să nu acopere chatul). Textul scurt scris aici apare pe panglică, iar codul apare dedesubt. Clickul pe panglică duce la linkul setat, iar × o închide până la următoarea vizită. Codul trebuie să existe și în Admin → Cupoane ca să funcționeze la plată.</p></div></section>
</div></div>`,
  });
}

function adminEmail(o) {
  const users = (o.users || []).filter(u => u && u.email);
  const sel = String(o.selected || '');
  const senders = o.senders || ['contact'];
  const domain = o.domain || 'thefundeddiaries.com';
  const opts = users.map(u => `<option value="${esc(u.id)}"${String(u.id) === sel ? ' selected' : ''}>${esc(u.name || u.email)} · ${esc(u.email)}</option>`).join('');
  const logs = (o.logs || []).map(l => `<tr><td>${esc(String(l.created_at || '').slice(0, 16))}</td><td>${esc(l.from_addr || '-')}</td><td>${esc(l.to_addr || '-')}</td><td>${esc(String(l.subject || '').slice(0, 60))}</td><td>${l.status === 'trimis' ? '<span class="ad-pill ok">trimis</span>' : '<span class="ad-pill bad">eroare</span>'}</td></tr>`).join('');
  const errs = (o.errs || []).map(e => `<div class="ad-msg"><div class="ad-mhead"><b>${esc(e.to_addr || '-')}</b><span class="ad-note" style="margin-left:auto">${esc(String(e.created_at || '').slice(0, 16))}</span></div><div class="ad-mbody">${esc(e.error || 'Eroare necunoscută')}</div></div>`).join('');
  const result = (o.sent || o.failed) ? `<div class="ad-panel"><div class="ad-ph"><h2>Rezultatul trimiterii</h2><span class="ad-pill ${o.failed ? 'warn' : 'ok'}">${o.sent || 0} trimise${o.failed ? ' · ' + o.failed + ' eșuate' : ''}</span></div><div class="ad-pb"><p class="ad-hint">${o.failed ? 'Emailurile eșuate apar mai jos, cu motivul primit de la Resend.' : 'Resend a acceptat toate emailurile. Pot apărea în inbox în câteva secunde.'}</p></div></div>` : '';
  return adminPage({
    path: '/admin/email', title: 'Email clienți', crumb: 'Email',
    sub: 'Trimite un email către toți clienții sau doar către unul, de pe adresele tale de pe domeniu.',
    actions: `<a class="btn ghost sm" href="/admin/clienti">Clienți</a>`,
    body: `${o.error ? `<p class="err">${esc(o.error)}</p>` : ''}
${!o.hasKey ? `<div class="ad-panel ad-bad"><div class="ad-ph"><h2>Resend nu este configurat</h2><span class="ad-pill bad">lipsește cheia</span></div><div class="ad-pb"><p class="ad-hint">Adaugă în Vercel → Settings → Environment Variables cheia <b>RESEND_API_KEY</b> (Resend → API Keys), apoi fă un redeploy. Fără ea, emailurile nu pot pleca.</p></div></div>` : ''}
${result}
<div class="ad-split">
<div class="ad-col">
<section class="ad-panel"><div class="ad-ph"><h2>Email nou</h2><span class="ad-note">${o.hasKey ? 'trimite prin Resend' : 'Resend neconfigurat'}</span></div><div class="ad-pb">
<form method="post" action="/admin/email" class="ad-form f">
<label>De la<select name="from">${senders.map(s => `<option value="${esc(s)}"${s === 'contact' ? ' selected' : ''}>${esc(s)}@${esc(domain)}</option>`).join('')}</select></label>
<label>Subiect<input name="subject" maxlength="150" placeholder="Ex: Semnalele de săptămâna asta" required></label>
<div class="ad-wide">
<span class="ad-check"><input type="radio" name="to" value="all" checked> Toți clienții (fără conturile de admin)</span>
<span class="ad-check"><input type="radio" name="to" value="one"${sel ? ' checked' : ''}> Un singur client</span>
</div>
<label class="ad-wide">Client (pentru un singur destinatar)<select name="user_id"><option value="">— alege clientul —</option>${opts}</select></label>
<label class="ad-wide">Mesaj<textarea name="body" class="big" rows="10" maxlength="20000" placeholder="Scrie mesajul. Rândurile goale fac paragrafe în email." required></textarea></label>
<span class="ad-wide ad-check"><input type="checkbox" name="cc" value="1" checked> Trimite o copie și pe adresa mea de admin</span>
<div class="ad-wide ad-row"><button class="btn primary">Trimite emailul</button><a class="btn ghost" href="/admin/email">Golește</a></div>
</form>
<p class="ad-hint" style="margin-top:12px">Expeditoarele trebuie să existe și să fie verificate în Resend pe domeniul ${esc(domain)}. Răspunsurile clienților se întorc la adresa de expeditor.</p>
</div></section>
</div>
<div class="ad-col">
<section class="ad-panel"><div class="ad-ph"><h2>Ultimele trimiteri</h2><span class="ad-note">cele mai recente 25</span></div><div class="ad-scroll"><table class="ad-tbl"><thead><tr><th>Când</th><th>De la</th><th>Către</th><th>Subiect</th><th>Stare</th></tr></thead><tbody>${logs || '<tr><td colspan="5" class="ad-empty">Niciun email trimis încă.</td></tr>'}</tbody></table></div></section>
${errs ? `<section class="ad-panel ad-bad"><div class="ad-ph"><h2>Erori recente</h2><span class="ad-note">de la Resend</span></div><div class="ad-pb flush">${errs}</div></section>` : ''}
</div>
</div>`,
  });
}

/* ── chat: bule rotunde, taburi, dovezi, moderare ── */
function chatCss2() {
  return `<style>
.msg-box{display:inline-block;max-width:min(720px,100%);background:rgba(255,255,255,.045);border:1px solid rgba(255,255,255,.09);border-radius:16px;padding:9px 14px 10px;box-shadow:0 2px 12px rgba(0,0,0,.14)}
.msg.me .msg-box{background:linear-gradient(180deg,rgba(255,90,95,.13),rgba(255,90,95,.05));border-color:rgba(255,120,110,.26)}
.msg.pinned .msg-box{border-color:rgba(255,200,87,.5);box-shadow:0 0 0 1px rgba(255,200,87,.14),0 2px 14px rgba(0,0,0,.2)}
.msg.flash .msg-box{animation:msgFlash 1.6s var(--ease)}
@keyframes msgFlash{0%,100%{box-shadow:0 0 0 0 rgba(255,200,87,0)}30%{box-shadow:0 0 0 3px rgba(255,200,87,.35)}}
.msg-actions{grid-column:2;margin-left:-2px}
.msg.compact .msg-content{grid-column:2}
.msg-body{font-size:14px;line-height:1.6;color:#E4DEDA;white-space:pre-wrap;word-break:break-word;margin:0}
.msg-box .msg-reply{margin-bottom:8px;cursor:pointer}
.msg-box .msg-reply:hover{border-left-color:rgba(255,120,100,.9);background:rgba(0,0,0,.3)}
.msg-img{display:block;margin-bottom:8px;border-radius:12px;overflow:hidden;border:1px solid var(--line);max-width:440px;background:rgba(0,0,0,.3)}
.msg-img img{display:block;width:100%;height:auto;max-height:360px;object-fit:cover}
.dc-tabs{display:flex;align-items:center;gap:6px;height:58px;padding:0 14px;border-bottom:1px solid var(--line);flex:0 0 auto;overflow-x:auto;background:rgba(0,0,0,.14)}
.dc-tab{display:inline-flex;align-items:center;gap:7px;padding:8px 14px;border-radius:11px;font-size:13.5px;font-weight:500;color:var(--dim);text-decoration:none;border:1px solid transparent;white-space:nowrap;transition:.2s var(--ease)}
.dc-tab .ic{color:var(--a1);font-size:15px}
.dc-tab:hover{color:var(--text);background:rgba(255,255,255,.04)}
.dc-tab.on{color:var(--text);background:rgba(255,255,255,.075);border-color:var(--line2)}
.dc-tab.on .ic{color:#FFC857}
.dc-tabs .count{margin-left:auto;color:var(--dim);font-size:11px;font-family:var(--mono);letter-spacing:.1em;white-space:nowrap;padding-left:10px}
.dc-pin{display:flex;align-items:center;gap:10px;padding:9px 16px;background:rgba(255,200,87,.06);border-bottom:1px solid rgba(255,200,87,.18);font-size:12px;flex:0 0 auto}
.dc-pin-i{font-size:13px}
.dc-pin-t{min-width:0;flex:1;padding-right:10px}
.dc-composer textarea{line-height:1.45;overflow-y:auto}
.dc-pin-t b{display:block;font-size:10.5px;color:#FFC857;font-family:var(--mono);letter-spacing:.1em;text-transform:uppercase;margin-bottom:2px}
.dc-pin-t span{display:block;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dc-pin-g{margin-left:auto;color:#FFC857;text-decoration:none;font-size:12px;white-space:nowrap}
.dc-photo-btn{width:44px;height:44px;border-radius:12px;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--muted);font-size:16px;cursor:pointer;flex-shrink:0;transition:.2s}
.dc-photo-btn:hover{color:var(--text);background:rgba(255,255,255,.08)}
.dc-photo-btn:disabled{opacity:.5;cursor:default}
.dc-attach{display:none;align-items:center;gap:10px;margin-bottom:8px;padding:6px 8px;border:1px solid var(--line);border-radius:11px;background:rgba(255,255,255,.04)}
.dc-attach.on{display:flex}
.dc-attach img{width:46px;height:46px;object-fit:cover;border-radius:8px;border:1px solid var(--line)}
.dc-attach span{font-size:11.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dc-attach .cancel{margin-left:auto;background:none;border:1px solid var(--line);border-radius:8px;width:26px;height:26px;cursor:pointer;color:var(--muted)}
.dc-mod{display:none;position:fixed;z-index:90;width:248px;padding:12px;border-radius:14px;background:rgba(18,15,22,.99);border:1px solid var(--line2);box-shadow:0 24px 50px rgba(0,0,0,.65)}
.dc-mod.open,.dc-mod.on{display:block}
.dc-pop.on{display:grid}
.dc-pop.open{display:grid}
.dc-mod-h{font-size:9.5px;color:var(--dim);font-family:var(--mono);letter-spacing:.14em;text-transform:uppercase}
.dc-mod-h b{display:block;color:var(--text);font-family:'Inter Tight',sans-serif;letter-spacing:0;text-transform:none;font-size:13px;margin-top:4px;font-weight:600}
.dc-mod-lbl{font-size:10px;color:var(--dim);font-family:var(--mono);letter-spacing:.1em;text-transform:uppercase;margin:12px 0 6px}
.dc-mod-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:5px}
.dc-mod-grid button,.dc-mod-btn{font:inherit;font-size:11.5px;padding:7px 4px;border-radius:8px;border:1px solid var(--line);background:rgba(255,255,255,.04);color:var(--muted);cursor:pointer;transition:.15s}
.dc-mod-grid button:hover,.dc-mod-btn:hover{border-color:rgba(255,90,95,.45);color:#FFC6A8;background:rgba(255,90,95,.08)}
.dc-mod-btn{display:block;width:100%;margin-top:6px;text-align:center;text-decoration:none;box-sizing:border-box}
.dc-modbtn{width:24px;height:24px;margin-left:auto;border:1px solid transparent;border-radius:7px;background:none;color:var(--dim);cursor:pointer;font-size:15px;line-height:1;flex-shrink:0}
.dc-modbtn:hover{color:var(--text);background:rgba(255,255,255,.07);border-color:var(--line)}
.dc-usr.muted{opacity:.62}
.dc-usr .dc-un{flex:1}
.bd.off{color:#FF9B9B;border-color:rgba(255,90,95,.45)}
.dc-adm{width:min(1240px,calc(100% - 48px));margin:14px auto 0;border:1px solid var(--line);border-radius:14px;background:rgba(255,255,255,.03);position:relative;z-index:2}
.dc-adm summary{cursor:pointer;padding:10px 14px;list-style:none;display:flex;align-items:center;gap:9px;color:var(--muted);font-family:var(--mono);font-size:10.5px;letter-spacing:.1em;text-transform:uppercase}
.dc-adm summary::-webkit-details-marker{display:none}
.dc-adm summary b{color:#FFC857;letter-spacing:0;font-family:'Inter Tight',sans-serif;text-transform:none;font-size:13px;font-weight:600}
.dc-adm summary i{margin-left:auto;font-style:normal;color:var(--dim);letter-spacing:0;text-transform:none;font-family:'Inter Tight',sans-serif;font-size:12px}
.dc-adm-form{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;padding:12px 14px 14px;border-top:1px solid var(--line)}
.dc-adm-form label{display:flex;align-items:center;gap:8px;font-size:12.5px;color:var(--muted)}
.dc-adm-form label input[type=number]{width:82px;background:rgba(0,0,0,.3);border:1px solid var(--line2);border-radius:8px;color:var(--text);padding:6px 8px;font:inherit}
.dc-adm-form .btn{margin-left:auto}
@media(max-width:900px){.dc-adm{width:calc(100% - 20px)}.dc-adm-form .btn{margin-left:0;width:100%}}
@media(max-width:900px){.dc-tabs{height:52px;padding:0 10px}.dc-tab{padding:7px 10px;font-size:12.5px}.msg-box{max-width:100%}.msg-img{max-width:100%}}
</style>`;
}

/* ── ora României (EET iarna / EEST vara) pentru chat ── */
function roOff(ms) {
  const y = new Date(ms).getUTCFullYear();
  const lastSun = m => { const e = new Date(Date.UTC(y, m + 1, 0)); return Date.UTC(y, m, e.getUTCDate() - e.getUTCDay(), 1); };
  return (ms >= lastSun(2) && ms < lastSun(9)) ? 3 * 3600e3 : 2 * 3600e3;
}
function roDate(t) {
  if (!t) return null;
  const u = t instanceof Date ? t.getTime() : new Date(String(t).replace(' ', 'T') + 'Z').getTime();
  if (isNaN(u)) return null;
  return new Date(u + roOff(u));
}
const p2 = n => String(n).padStart(2, '0');
const roClock = t => { const d = roDate(t); return d ? p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) : ''; };
const roDT = t => { const d = roDate(t); return d ? p2(d.getUTCDate()) + '.' + p2(d.getUTCMonth() + 1) + ' ' + p2(d.getUTCHours()) + ':' + p2(d.getUTCMinutes()) : ''; };

function chatPage(o) {
  const members = o.members == null ? 0 : o.members;
  const msgs = o.messages == null ? members : o.messages;
  const side = o.side || '';
  const channels = o.channels || [{ k: 'general', t: 'chat-general', i: '#' }];
  const ch = o.channel || channels[0];
  const profituri = ch.k === 'profituri';
  const tabs = channels.map(c => `<a class="dc-tab ${c.k === ch.k ? 'on' : ''}" href="/chat?c=${esc(c.k)}" data-c="${esc(c.k)}"><span class="ic">${c.i || '#'}</span>${esc(c.t)}</a>`).join('');
  const list = o.list || '<div class="dc-empty">Niciun mesaj încă. Scrie primul!</div>';
  const emo = o.emo || '';
  const noticeBar = o.notice ? `<div class="dc-pin" style="background:rgba(255,90,95,.06);border-color:rgba(255,90,95,.18)"><span class="dc-pin-i">!</span><div class="dc-pin-t"><span style="color:var(--muted)">${esc(o.notice)}</span></div></div>` : '';
  const mod = o.mod || null;
  const admBar = !o.isAdmin || !mod ? '' : `<details class="dc-adm">
  <summary><span>⚙ Setări moderare</span><b>${esc(mod.label || '#' + ch.k)}</b><i>${mod.off ? 'chat oprit' : 'chat activ'}${mod.slow > 0 ? ' · mod lent ' + mod.slow + 's' : ''}</i></summary>
  <form method="post" action="${esc(mod.action || '/chat/setari')}" class="dc-adm-form">
  <input type="hidden" name="c" value="${esc(ch.k)}">
  <label><input type="checkbox" name="chat_off" ${mod.off ? 'checked' : ''}> Oprește chatul (clienții doar citesc)</label>
  <label>Mod lent, secunde între mesaje <input type="number" name="chat_slow" min="0" max="3600" value="${esc(String(mod.slow || 0))}"></label>
  <button class="btn primary sm" type="submit">Salvează</button>
  </form>
  <form method="post" action="/chat/reset" class="dc-adm-reset" onsubmit="return confirm('Resetezi chatul? Toate mesajele vechi se șterg și chatul pornește de la zero.') ">
    <input type="hidden" name="c" value="${esc(ch.k)}">
    <span>Șterge toate mesajele din acest chat și pornește conversația de la zero.</span>
    <button class="btn danger sm" type="submit">Resetează chatul</button>
  </form></details>`;
  const composer = o.canWrite
    ? `<div class="dc-composer-wrap">
      <div class="dc-reply-bar" id="replyBar"><span>↩ Răspunde la <b id="replyName"></b>: <span id="replyText"></span></span><button class="cancel" type="button" id="cancelReply">✕</button></div>
      <div class="dc-attach" id="attach"><img id="attachImg" alt=""><span id="attachTxt">Dovada e atașată</span><button type="button" class="cancel" id="attachClear" title="Scoate poza">✕</button></div>
      <form id="dcform" method="post" action="/chat" class="dc-composer">
        <input type="hidden" name="c" value="${esc(ch.k)}">
        <input type="hidden" name="reply_to" id="reply_to">
        <input type="hidden" name="image" id="dcimage" value="">
        <input type="file" id="dcfile" accept="image/*" hidden>
        <button type="button" class="dc-photo-btn" id="dcphoto" title="Încarcă o poză">📷</button>
        <button type="button" class="dc-emoji-btn" id="dcemojibtn" title="Emoji">😊</button>
        <textarea name="body" id="dcin" maxlength="1000" placeholder="${profituri ? 'Descrie rezultatul…' : 'Scrie în #chat-general…'}" rows="1"></textarea>
        <button type="submit" class="dc-send" aria-label="Trimite mesajul" title="Trimite">➤</button>
      </form>
    </div>`
    : `<p class="err" style="margin:10px 16px 14px">${o.readOnly ? esc(o.readOnlyText || 'Aici scrie doar echipa. Poți citi mesajele în timp real.') : o.notice ? esc(o.notice) : o.muteUntil ? 'Ai chat-ul oprit până la ' + esc(roDT(o.muteUntil)) + ' (ora României). Poți citi, dar nu scrie.' : 'Ai chat-ul oprit temporar de admin. Poți citi, dar nu scrie.'}</p>`;
  const modPop = !o.isAdmin ? '' : `<div class="dc-mod" id="modpop">
  <div class="dc-mod-h">Moderare<b id="modName"></b></div>
  <div class="dc-mod-lbl">Mute pentru</div>
  <div class="dc-mod-grid">
    <button type="button" data-min="5">5 min</button>
    <button type="button" data-min="15">15 min</button>
    <button type="button" data-min="30">30 min</button>
    <button type="button" data-min="60">1 oră</button>
    <button type="button" data-min="360">6 ore</button>
    <button type="button" data-min="1440">24 ore</button>
    <button type="button" data-min="4320">3 zile</button>
    <button type="button" data-min="10080">7 zile</button>
  </div>
  <div class="dc-mod-lbl">Alte comenzi</div>
  <button type="button" class="dc-mod-btn" data-mod="unmute">Scoate mute</button>
  <a class="dc-mod-btn" id="modProfile" href="#" target="_blank" rel="noopener">Deschide fișa clientului</a>
</div>`;
  return `${chatCss()}
${chatCss2()}
${proofBand({compact:1})}
${admBar}
<div class="dc-wrap" data-ch="${esc(ch.k)}">
  <aside class="dc-side">
    <div class="dc-side-head">Membri <span>${members}</span></div>
    <div class="dc-users" id="dcside">${side}</div>
  </aside>
  <div class="dc-main">
    <div class="dc-tabs">${tabs}<span class="count" id="dccount">${msgs} mesaje · ora României</span></div>
    ${noticeBar}
    <div id="dcpin">${o.pinned || ''}</div>
    <div class="dc-body" id="dcbody" data-hash="${esc(o.hash || '')}">${list}</div>
    ${composer}
  </div>
</div>
<div class="dc-pop" id="dcpop">${emo}</div>
<div class="dc-pop" id="rxpop">${emo}</div>
${modPop}
<script>
(function(){
  var b=document.getElementById('dcbody');if(!b)return;
  b.scrollTop=b.scrollHeight;
  window.addEventListener('load',function(){b.scrollTop=b.scrollHeight});
  function atBottom(){return b.scrollHeight-b.scrollTop-b.clientHeight<140}
  function apply(o){
    if(!o)return;
    if(typeof o.list==='string'){
      var cur=b.getAttribute('data-hash')||'';
      if(!(o.hash&&o.hash===cur)){
        var near=atBottom(),prevH=b.scrollHeight,prevT=b.scrollTop;
        b.innerHTML=o.list;
        b.setAttribute('data-hash',o.hash||'');
        if(near)b.scrollTop=b.scrollHeight;
        else b.scrollTop=Math.max(0,prevT+(b.scrollHeight-prevH));
      }
    }
    var sd=document.getElementById('dcside');
    if(sd&&typeof o.side==='string'&&sd.innerHTML!==o.side)sd.innerHTML=o.side;
    var pn=document.getElementById('dcpin');
    if(pn&&typeof o.pinned==='string'&&pn.innerHTML!==o.pinned)pn.innerHTML=o.pinned;
    var cn=document.getElementById('dccount');
    if(cn&&o.count!=null)cn.textContent=o.count+' mesaje';
  }
  var busy=false;
  function refresh(){
    if(busy||!ch)return;busy=true;
    fetch('/chat?c='+encodeURIComponent(ch)+'&p=1',{headers:{'X-Partial':'1'},cache:'no-store'})
      .then(function(r){return r.ok?r.json():null})
      .then(function(o){if(o)apply(o)})
      .catch(function(){})
      .then(function(){busy=false});
  }
  function act(url,body){
    fetch(url,{method:'POST',headers:{'X-Partial':'1','Content-Type':'application/x-www-form-urlencoded'},body:body||'',cache:'no-store'})
      .then(function(r){return r.text().then(function(tx){var j=null;try{j=JSON.parse(tx)}catch(e){}return{ok:r.ok,j:j}})})
      .then(function(x){
        if(x.ok&&x.j&&typeof x.j.list==='string')apply(x.j);
        else{if(x.j&&x.j.err)alert(x.j.err);refresh()}
      })
      .catch(function(){refresh()});
  }
  var t=document.getElementById('dcin'),f=document.getElementById('dcform');
  var pop=document.getElementById('dcpop'),rxpop=document.getElementById('rxpop');
  var emojibtn=document.getElementById('dcemojibtn');
  var modpop=document.getElementById('modpop');
  var chEl=document.querySelector('input[name="c"]');
  var ch=(document.querySelector('.dc-wrap')&&document.querySelector('.dc-wrap').getAttribute('data-ch'))||(chEl?chEl.value:'general')||'general';
  Array.prototype.forEach.call(document.querySelectorAll('.dc-tab'),function(tb){
    tb.addEventListener('click',function(ev){
      var k=tb.getAttribute('data-c')||'general';
      if(k===ch)return;
      ev.preventDefault();ch=k;
      Array.prototype.forEach.call(document.querySelectorAll('.dc-tab'),function(x){x.classList.toggle('on',x===tb)});
      try{history.pushState({},'', '/chat?c='+k)}catch(e){}
      b.innerHTML='<div class="dc-empty">Se încarcă…</div>';
      refresh();
    });
  });
  function place(p,el){
    if(!p||!el)return;
    var r=el.getBoundingClientRect();
    var w=p.offsetWidth||250,h=p.offsetHeight||240;
    var left=Math.max(10,Math.min(r.left,window.innerWidth-w-10));
    var top=r.bottom+8;
    if(top+h>window.innerHeight-10)top=Math.max(10,r.top-h-8);
    p.style.position='fixed';
    p.style.bottom='auto';
    p.style.left=left+'px';
    p.style.top=top+'px';
  }
  if(emojibtn&&pop){emojibtn.addEventListener('click',function(ev){ev.preventDefault();place(pop,emojibtn);pop.classList.toggle('on');if(rxpop)rxpop.classList.remove('on');if(modpop)modpop.classList.remove('on')});}
  function insertEmoji(e){if(t){t.value+=e;t.focus();autoSize();}if(pop)pop.classList.remove('on');}
  if(pop)Array.prototype.forEach.call(pop.querySelectorAll('button'),function(x){x.addEventListener('click',function(ev){ev.preventDefault();insertEmoji(x.textContent)})});
  if(t&&f){
    t.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();if(t.value.trim()||(document.getElementById('dcimage')||{}).value)f.submit()}});
    t.addEventListener('input',autoSize);
  }
  function autoSize(){if(!t)return;t.style.height='auto';t.style.height=Math.min(t.scrollHeight,150)+'px';}
  var replyTo=document.getElementById('reply_to');
  var replyBar=document.getElementById('replyBar');
  function setReply(id){
    if(!replyTo||!replyBar)return;
    replyTo.value=id;
    var msg=document.querySelector('.msg[data-id="'+id+'"]');
    var name=msg? (msg.querySelector('.msg-name')||{}).textContent : '';
    var body=msg? (msg.querySelector('.msg-body')||{}).textContent : '';
    var rn=document.getElementById('replyName'),rt=document.getElementById('replyText');
    if(rn)rn.textContent=name||'';
    if(rt)rt.textContent=(body||'').slice(0,80)||'Dovadă foto';
    replyBar.classList.add('on');
    if(t)t.focus();
  }
  function clearReply(){if(replyTo)replyTo.value='';if(replyBar)replyBar.classList.remove('on');}
  var cancelBtn=document.getElementById('cancelReply');if(cancelBtn)cancelBtn.addEventListener('click',clearReply);
  var reactTarget=null;
  function openReact(msgId,btn){
    reactTarget=msgId;
    if(rxpop)rxpop.classList.add('on');
    place(rxpop,btn);
    if(pop)pop.classList.remove('on');
    if(modpop)modpop.classList.remove('on');
  }
  if(rxpop)Array.prototype.forEach.call(rxpop.querySelectorAll('button'),function(x){
    x.addEventListener('click',function(ev){
      ev.preventDefault();
      if(reactTarget){
        var fd=new URLSearchParams();fd.append('emoji',x.textContent);
        act('/chat/'+reactTarget+'/react',fd.toString());
        reactTarget=null;rxpop.classList.remove('on');
      } else {
        insertEmoji(x.textContent);
      }
    });
  });
  /* poze / dovezi */
  var photo=document.getElementById('dcphoto'),fileIn=document.getElementById('dcfile');
  var imgIn=document.getElementById('dcimage'),attach=document.getElementById('attach');
  var attachImg=document.getElementById('attachImg'),attachTxt=document.getElementById('attachTxt'),attachClear=document.getElementById('attachClear');
  function compress(file,done){
    var fr=new FileReader();
    fr.onload=function(){
      var img=new Image();
      img.onload=function(){
        var max=1400,w=img.width,h=img.height;
        if(w>max||h>max){var k=max/Math.max(w,h);w=Math.round(w*k);h=Math.round(h*k)}
        var cv=document.createElement('canvas');cv.width=w;cv.height=h;
        cv.getContext('2d').drawImage(img,0,0,w,h);
        cv.toBlob(function(bl){
          if(!bl){alert('Poza nu a putut fi procesată.');return}
          if(bl.size>2400000){cv.toBlob(function(b2){done(b2||bl)},'image/jpeg',0.6);return}
          done(bl);
        },'image/jpeg',0.82);
      };
      img.onerror=function(){alert('Fișierul nu este o imagine validă.')};
      img.src=fr.result;
    };
    fr.readAsDataURL(file);
  }
  function post(url,blob,ok,fail){
    fetch(url,{method:'POST',headers:{'Content-Type':'application/octet-stream'},body:blob})
      .then(function(r){return r.json().then(function(j){if(!r.ok)throw new Error(j&&j.err?j.err:('HTTP '+r.status));return j})})
      .then(ok).catch(function(e){if(fail)fail(e)});
  }
  function resetPhoto(){if(imgIn)imgIn.value='';if(attach)attach.classList.remove('on');if(fileIn)fileIn.value='';}
  if(photo&&fileIn)photo.addEventListener('click',function(){fileIn.click()});
  if(fileIn)fileIn.addEventListener('change',function(){
    var file=fileIn.files&&fileIn.files[0];if(!file)return;
    if(file.type.indexOf('image/')!==0){alert('Poți încărca doar poze.');fileIn.value='';return}
    photo.disabled=true;photo.textContent='…';
    compress(file,function(bl){
      post('/upload?name='+encodeURIComponent(file.name||'dovada.jpg')+'&mime=image/jpeg',bl,function(j){
        if(imgIn)imgIn.value='/media/'+j.id;
        if(attachImg)attachImg.src='/media/'+j.id;
        if(attachTxt)attachTxt.textContent=(file.name||'dovada.jpg')+' · '+Math.round(bl.size/1024)+' KB';
        if(attach)attach.classList.add('on');
        photo.disabled=false;photo.textContent='📷';
      },function(e){alert('Încărcarea pozei a eșuat: '+e.message);photo.disabled=false;photo.textContent='📷'});
    });
  });
  if(attachClear)attachClear.addEventListener('click',resetPhoto);
  if(f)f.addEventListener('submit',function(ev){
    ev.preventDefault();
    var txt=t?String(t.value).trim():'',pic=imgIn?imgIn.value:'';
    if(!txt&&!pic){if(t)t.focus();return}
    var fd3=new URLSearchParams();fd3.append('c',ch);fd3.append('body',txt);fd3.append('image',pic);
    if(replyTo&&replyTo.value)fd3.append('reply_to',replyTo.value);
    var near=atBottom();
    var tmp=document.createElement('div');tmp.className='msg me sending';tmp.style.opacity='.6';
    tmp.innerHTML='<div class="msg-av"></div><div class="msg-content"><div class="msg-head"><span class="msg-name">Tu</span><span class="msg-time">acum</span></div><div class="msg-box">'+(pic?'<a class="msg-img" href="'+pic+'" target="_blank" rel="noopener"><img src="'+pic+'" alt="Dovadă foto"></a>':'')+'<div class="msg-body"></div></div></div>';
    tmp.querySelector('.msg-body').textContent=txt;
    b.appendChild(tmp);
    if(near)b.scrollTop=b.scrollHeight;
    if(t){t.value='';autoSize()}
    resetPhoto();clearReply();
    act('/chat',fd3.toString());
  });
  /* moderare direct din chat */
  var modUid=null;
  function openMod(btn){
    if(!modpop)return;
    modUid=btn.getAttribute('data-uid');
    var nm=document.getElementById('modName');if(nm)nm.textContent=btn.getAttribute('data-name')||'';
    var pr=document.getElementById('modProfile');if(pr)pr.href='/admin/client/'+modUid;
    modpop.classList.add('on');place(modpop,btn);
    if(pop)pop.classList.remove('on');if(rxpop)rxpop.classList.remove('on');
  }
  function muteUser(min){
    if(!modUid)return;
    var fd=new URLSearchParams();fd.append('minutes',String(min));fd.append('c',ch);
    if(modpop)modpop.classList.remove('on');
    act('/chat/mute/'+modUid,fd.toString());
  }
  if(modpop){
    Array.prototype.forEach.call(modpop.querySelectorAll('[data-min]'),function(x){
      x.addEventListener('click',function(ev){ev.preventDefault();muteUser(x.getAttribute('data-min'))});
    });
    var un=modpop.querySelector('[data-mod="unmute"]');
    if(un)un.addEventListener('click',function(ev){ev.preventDefault();muteUser(0)});
  }
  document.addEventListener('click',function(ev){
    var rg=ev.target.closest('[data-goto]');
    if(rg){ev.preventDefault();var el=document.getElementById('m'+rg.getAttribute('data-goto'));if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('flash');setTimeout(function(){el.classList.remove('flash')},1700)}return;}
    var rb=ev.target.closest('[data-act="reply"]');
    if(rb){ev.preventDefault();setReply(rb.getAttribute('data-id'));return;}
    var rc=ev.target.closest('[data-act="react"]');
    if(rc){ev.preventDefault();openReact(rc.getAttribute('data-id'),rc);return;}
    var rpin=ev.target.closest('[data-act="pin"]');
    if(rpin){ev.preventDefault();var fp=new URLSearchParams();fp.append('c',ch);act('/chat/'+rpin.getAttribute('data-id')+'/pin',fp.toString());return;}
    var rm=ev.target.closest('[data-act="mod"]');
    if(rm){ev.preventDefault();openMod(rm);return;}
    var rd=ev.target.closest('[data-act="del"]');
    if(rd){ev.preventDefault();if(confimDelete()){var fdd=new URLSearchParams();fdd.append('c',ch);act('/chat/'+rd.getAttribute('data-id')+'/sterge',fdd.toString())}return;}
    var rp=ev.target.closest('.rx-pill');
    if(rp){ev.preventDefault();var fd2=new URLSearchParams();fd2.append('emoji',rp.getAttribute('data-emoji'));act('/chat/'+rp.getAttribute('data-msg')+'/react',fd2.toString());return;}
    if(!ev.target.closest('#dcpop')&&!ev.target.closest('#rxpop')&&!ev.target.closest('#modpop')&&!ev.target.closest('.dc-emoji-btn')&&!ev.target.closest('.dc-photo-btn')&&!ev.target.closest('[data-act="react"]')&&!ev.target.closest('[data-act="mod"]')){
      if(pop)pop.classList.remove('on');
      if(rxpop)rxpop.classList.remove('on');
      if(modpop)modpop.classList.remove('on');
    }
  });
  function confimDelete(){return confirm('Ștergi mesajul?')}
  setInterval(function(){
    if(document.hidden)return;
    if(modpop&&modpop.classList.contains('on'))return;
    if(pop&&pop.classList.contains('on'))return;
    if(rxpop&&rxpop.classList.contains('on'))return;
    refresh();
  },900);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)refresh()});
  window.addEventListener('focus',function(){refresh()});
})();
</script>`;
}
module.exports = {
  esc, money, planOf, planLabel, planTime,
  page, home, coursesPage, courseCard, courseDetail, coursePlayer, videoBox, uploadJs,
  signalsPage, planCard, planDetail,
  livePage, accountPage, loginPage, forgotPage, resetPage, registerPage, chatPage,
  ticketsPage, ticketPage, legalPage, buyBox, chatCss, roClock, roDT,
  adminCss, adminDash, adminClients, adminClient, adminCourses,
  adminCourseEdit, adminSignals,
  adminCoupons, adminCouponEdit, adminChat, adminTickets, adminLive, adminPromo, adminEmail,
};
