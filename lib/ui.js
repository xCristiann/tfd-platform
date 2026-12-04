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
<a class="brand" href="/"><span class="mark">T</span>The Funded Diaries</a>
<div class="links">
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
</nav>`;
  }
  return `<nav class="nav">
<a class="brand" href="/"><span class="mark">T</span>The Funded Diaries</a>
<div class="links">
<a${on('/cursuri')} href="/cursuri">Cursuri</a>
<a${on('/semnale')} href="/semnale">Semnale</a>
<a${on('/live')} href="/live">Live</a>
<a${on('/termeni')} href="/termeni">Termeni</a>
</div>
<div class="cta"><a class="btn ghost sm" href="/login">Intră în cont</a><a class="btn primary sm" href="/register">Cont nou</a></div>
</nav>`;
}

function footer() {
  return `<footer class="footer"><div class="wrap">
<div class="f-grid">
<div>
<div class="f-brand"><span class="mark" style="width:24px;height:24px;border-radius:8px;font-size:14px">T</span>The Funded Diaries</div>
<p>Cursuri și semnale pe Dow Jones. Educație aplicată, cu execuție pe care o vezi pe ecran.</p>
</div>
<div class="f-col"><h4>Platformă</h4><a href="/cursuri">Cursuri</a><a href="/semnale">Semnale</a><a href="/live">Live</a><a href="/chat">Chat</a></div>
<div class="f-col"><h4>Cont</h4><a href="/login">Autentificare</a><a href="/register">Cont nou</a><a href="/cont">Contul meu</a><a href="/tickete">Tickete</a></div>
<div class="f-col"><h4>Legal</h4><a href="/termeni">Termeni și condiții</a><a href="/termeni#disclaimer">Disclaimer de risc</a><a href="/termeni#confidentialitate">Confidențialitate</a><a href="/termeni#refund">Rambursare</a></div>
</div>
<div class="f-disc">Tranzacționarea Forex și a instrumentelor cu efect de levier implică un risc ridicat de pierdere a capitalului. Conținutul platformei este exclusiv educațional și nu constituie sfat financiar, recomandare de investiții sau garanție de profit.</div>
<div class="f-bottom"><span>© ${new Date().getUTCFullYear()} The Funded Diaries. Toate drepturile rezervate.</span><a href="mailto:contact@thefundeddiaries.com">contact@thefundeddiaries.com</a></div>
</div></footer>`;
}

function page(o) {
  const title = clean(o.title) || 'The Funded Diaries';
  return `<!doctype html><html lang="ro"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · The Funded Diaries</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@300;400;500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/app.css">
</head><body>
${nav(o.user, o.isAdmin, o.path)}
<main>${o.body || ''}</main>
${footer()}
<script>(function(){var t=document.getElementById('ticker');if(t)t.innerHTML+=t.innerHTML;if(!window.matchMedia||matchMedia('(prefers-reduced-motion:reduce)').matches)return;document.querySelectorAll('.gcard,.course,.plan,.card,.msgcard').forEach(function(el){el.addEventListener('pointermove',function(e){var r=el.getBoundingClientRect();el.style.setProperty('--mx',(e.clientX-r.left)+'px');el.style.setProperty('--my',(e.clientY-r.top)+'px')})})})();</script>
</body></html>`;
}

/* ── courses ───────────────────────────────────── */
function courseCard(o) {
  const c = o.course || {}, own = !!o.own;
  return `<article class="course"><div class="course-in">
<span class="tag">${esc(planLabel(c))}</span>
<h3>Curs <em>${esc(c.title || 'Dow Jones')}</em></h3>
<p class="desc">${esc(c.subtitle || c.description || '')}</p>
<div class="meta"><span class="pill">${esc(planTime(c))}</span><span class="pill">Buy / Sell Stop</span><span class="pill">Acces pe viață</span></div>
<div class="foot">
<div class="price">${esc(c.price > 0 ? money(c.price, c.currency) : ' În curând')}<small>${c.price > 0 ? 'plată unică' : 'disponibil în curând'}</small></div>
<a class="btn ${own ? 'ghost' : 'primary'} sm" href="${own ? '/curs/' + esc(c.slug || c.id) : '/cursuri/' + esc(c.slug || c.id)}">${own ? 'Deschide cursul' : 'Vezi cursul'}</a>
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
<p>Cumpără accesul la semnale și le primești în fiecare zi de tranzacționare, direct pe platformă și pe telefon.</p></div>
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

<section class="blk" style="padding-top:0"><div class="wrap">
<div class="cta-band"><div class="cta-in">
<div><h2>Nu știi pe care să îl iei <span class="serif grad">primul?</span></h2><p>Scrie-ne un ticket sau intră în chatul clienților. Îți spunem sincer care se potrivește programului tău.</p></div>
<div style="display:flex;gap:10px;flex-wrap:wrap"><a class="btn primary" href="${user ? '/tickete' : '/login'}">Scrie-ne</a><a class="btn ghost" href="${user ? '/chat' : '/login'}">Intră în chat</a></div>
</div></div>
</div></section>`;
}

function courseDetail(o) {
  const c = o.course || {}, ls = o.lessons || [], own = !!o.own, buy = o.buy || '', strat = o.strat || '';
  const cover = c.cover_url ? `<div class="hero-cover" style="background-image:url('${esc(c.cover_url)}')"></div>` : '';
  return `<div class="wrap"><div class="crumbs"><a href="/cursuri">Cursuri</a><span>/</span>${esc(c.title || '')}</div></div>
<header class="course-hero">${cover}<div class="wrap">
<h1>Curs <em class="grad">${esc(c.title || 'Dow Jones')}</em></h1>
<p class="sub">${esc(c.subtitle || '')}</p>
<div class="chips">
<span class="chip"><b>${esc(planTime(c))}</b> ora României</span>
<span class="chip"><b>Buy Stop</b> + Sell Stop</span>
${planOf(c) === 'platinum' ? '<span class="chip"><b>7× lot</b> la reluare</span>' : '<span class="chip"><b>Reluare</b> după activare</span>'}
<span class="chip">Acces pe viață</span>
</div></div></header>

<div class="wrap"><div class="layout">
<div>
<div class="prose"><p>${esc(c.long_description || c.description || '').replace(/\n+/g, '</p><p>')}</p></div>

<div class="sec-label"><span class="n">01</span><h2>Ce conține</h2></div>
<ol class="lessons">${ls.map((l, i) => `<li><span class="i">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(l.title)}</span><span class="lock">Inclus</span></li>`).join('') || '<li><span class="t">Lecțiile apar aici imediat ce sunt publicate.</span></li>'}</ol>

<div class="sec-label"><span class="n">02</span><h2>Cum iei intrarea</h2></div>
<div class="strat">${strat || '<p class="mut">Strategia detaliată se deblochează după achiziție.</p>'}</div>

<div class="sec-label"><span class="n">03</span><h2>Întrebări frecvente</h2></div>
<div class="card" style="padding:22px 24px;margin-bottom:10px">
<h3 style="font-size:15.5px">Primesc semnalele imediat după plată?</h3>
<p style="margin-top:6px">Accesul la curs se activează imediat după confirmarea plății. Semnalele planului le primești la următoarea oră de program.</p></div>
<div class="card" style="padding:22px 24px">
<h3 style="font-size:15.5px">Pot folosi lotul meu?</h3>
<p style="margin-top:6px">Da, ambele ordine se plasează cu lotul pe care îl folosești la acest instrument. La Platinum, reluarea după activare se face cu un lot de 7 ori mai mare.</p></div>
</div>

<aside>${buy}</aside>
</div></div>`;
}

function coursePlayer(o) {
  const c = o.course || {}, ls = o.lessons || [], l = o.lesson || null, strat = o.strat || '';
  const idx = l ? ls.findIndex(x => String(x.id) === String(l.id)) : 0;
  const pct = ls.length ? Math.round(((idx + 1) / ls.length) * 100) : 0;
  return `<div class="wrap"><div class="crumbs"><a href="/cursuri">Cursuri</a><span>/</span>Cursul meu · ${esc(c.title || '')}</div></div>
<header class="ph" style="padding:26px 0 10px"><div class="wrap">
<h1 style="font-size:clamp(30px,4vw,48px);margin-top:14px">${esc(c.title || 'Curs')}</h1>
<div class="progress" style="margin-top:16px">
<span class="track"><i style="width:${pct}%"></i></span>
<span>${idx + 1} din ${ls.length || 0} lecții parcurse</span>
<span style="opacity:.5">·</span><a href="/semnale">Vezi semnalele planului</a>
</div></div></header>

<div class="wrap"><div class="player">
<aside class="pl-list" aria-label="Lecții"><div class="ttl">Lecțiile cursului</div>
${ls.map((x, i) => `<a class="${l && String(x.id) === String(l.id) ? 'on' : ''}" href="/curs/${esc(c.slug || c.id)}?l=${x.id}"><span class="n">${String(i + 1).padStart(2, '0')}</span>${esc(x.title)}</a>`).join('') || '<a class="on"><span class="n">01</span>Fără lecții încă</a>'}
</aside>
<article class="pl-article">
${l ? `<h2>${String(idx + 1).padStart(2, '0')} · ${esc(l.title)}</h2>
<div class="meta">Lecția ${idx + 1} din ${ls.length} · ${esc(c.title || '')}</div>
${o.video || ''}
<div class="prose"><p>${esc(l.content || '').replace(/\n+/g, '</p><p>') || 'Conținutul acestei lecții apare aici.'}</p></div>` : '<h2>Fără lecții încă</h2><p class="mut">Lecțiile apar aici imediat ce sunt publicate.</p>'}
${strat ? `<div class="sec-label"><span class="n">02</span><h2>Cum iei intrarea</h2></div><div class="strat">${strat}</div>` : ''}
<div class="pl-foot">
<span class="mut" style="font-size:13px">${idx + 1 < ls.length ? 'Următoarea: <b style="color:var(--text);font-weight:500">' + esc(ls[idx + 1].title) + '</b>' : 'Ai ajuns la ultima lecție.'}</span>
<div style="display:flex;gap:8px;flex-wrap:wrap">${idx > 0 ? `<a class="btn ghost sm" href="/curs/${esc(c.slug || c.id)}?l=${ls[idx - 1].id}">Înapoi</a>` : ''}${idx + 1 < ls.length ? `<a class="btn primary sm" href="/curs/${esc(c.slug || c.id)}?l=${ls[idx + 1].id}">Lecția următoare</a>` : ''}</div>
</div>
</article>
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
  const S = o.S || {};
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

<div class="cta-band" style="margin-top:40px"><div class="cta-in">
<div><h2>Semnalele de mâine, <span class="serif grad">la ora ta.</span></h2><p>Alege planul Gold sau Platinum și primești accesul imediat după plată.</p></div>
<a class="btn primary lg" href="/register">Creează cont</a>
</div></div>
</div>`;
}

function signalRows(rows) {
  return (rows || []).map(s => `<tr>
<td><b>${esc(s.pair || '-')}</b></td>
<td style="color:${String(s.direction || '').toUpperCase() === 'BUY' ? '#7BEBB8' : '#FF9B9B'}">${esc(String(s.direction || '-').toUpperCase())}</td>
<td>${esc(s.entry || '-')}</td>
<td>${esc(s.sl || '-')}</td>
<td>${esc([s.tp1, s.tp2, s.tp3].filter(Boolean).join(' / ') || '-')}</td>
<td><span class="${statusClass(s.status)}">${esc(statusLabel(s.status))}</span></td>
<td>${esc(String(s.created_at || '').slice(0, 16))}</td>
<td>${esc([s.result, s.note].filter(Boolean).join(' · ') || '—')}</td>
</tr>`).join('');
}

function planDetail(o) {
  const S = o.S || {}, P = o.P || {}, user = o.user, admin = !!o.isAdmin;
  const platinum = P.k === 'platinum';
  const title = S[P.t] || (platinum ? 'Dow Jones Platinum' : 'Dow Jones Gold');
  const notes = o.notes || [], signals = o.signals || [];
  return `<div class="wrap"><div class="crumbs"><a href="/semnale">Semnale</a><span>/</span>${esc(title)}</div></div>
<header class="course-hero"><div class="wrap">
<span class="eyebrow"><i class="dot"></i>${platinum ? '13:10' : '16:00'} · ora României</span>
<h1 style="margin-top:16px">${esc(title).replace(/ (Gold|Platinum)/, ' <em class="grad">$1</em>')}</h1>
<p class="sub">Aici primești semnalele. Cum iei intrarea, pas cu pas, înveți în <a href="/cursuri" style="color:#FFC6A8;text-decoration:underline;text-underline-offset:3px">cursuri</a>.</p>
<div class="chips">
<span class="chip"><b>${platinum ? '13:10' : '16:00'}</b> ora României</span>
<span class="chip"><b>Luni – vineri</b></span>
<span class="chip">Entry · TP · SL</span>
<span class="chip">Chat separat pe plan</span>
</div></div></header>

<div class="wrap">
${o.paid ? '<div class="card" style="padding:18px 22px;margin-bottom:16px"><p style="margin:0;font-size:14px">Mulțumim! Plata a fost înregistrată — abonamentul se activează în câteva secunde.</p></div>' : ''}
<div class="layout">
<div>
${o.disabled ? '<div class="card" style="padding:24px"><h3>Semnalele sunt oprite momentan</h3><p style="margin-top:6px">Revin imediat ce echipa repornește publicarea semnalelor.</p></div>' : o.active ? `
<div class="sec-label" style="margin-top:8px"><span class="n">01</span><h2>Semnalele planului</h2></div>
<p class="mut" style="font-size:13.5px;margin-bottom:8px">${o.until ? 'Abonament activ până la ' + esc(o.until) + ' UTC.' : 'Abonament activ.'}</p>
<div class="tw"><table><thead><tr><th>Pereche</th><th>Direcție</th><th>Intrare</th><th>SL</th><th>Ținte</th><th>Stare</th><th>Publicat</th><th>Rezultat</th></tr></thead>
<tbody>${signalRows(signals) || '<tr><td colspan="8">Niciun semnal publicat încă.</td></tr>'}</tbody></table></div>

<div class="sec-label"><span class="n">02</span><h2>${esc(title)} · chat semnale</h2></div>
<p class="mut" style="font-size:13.5px;margin-bottom:12px">Aici rămân permanent semnalele și mesajele pentru ${esc(title)}. Doar adminul le publică sau le editează.</p>
${admin ? `<form method="post" action="/admin/signotes/${esc(P.k)}/adauga" class="f" style="margin-bottom:18px"><label>Semnal nou<textarea name="body" maxlength="4000" placeholder="Scrie un semnal pentru ${esc(title)}…" required></textarea></label><button class="btn primary">Publică semnalul</button></form>` : ''}
<div class="thread">
${notes.map(n => `<article class="msgcard"><div class="who"><b>Echipa The Funded Diaries</b><span>${esc(String(n.created_at || '').slice(0, 16))}${admin ? ' · <a href="/admin/signotes/' + n.id + '">editează</a>' : ''}</span></div><div class="txt2">${esc(n.body)}</div>${admin ? `<form method="post" action="/admin/signotes/${n.id}/sterge" onsubmit="return confirm('Ștergi semnalul?')" style="margin-top:12px"><button class="btn ghost sm">Șterge</button></form>` : ''}</article>`).join('') || '<p class="mut">Niciun semnal publicat încă.</p>'}
</div>
` : `
<div class="card" style="padding:24px 26px">
<h3 style="font-size:19px">Primești semnalele pe ${esc(title)}</h3>
<p style="margin-top:8px;font-size:13.5px">Te abonezi ca să vezi semnalele imediat ce apar. Chatul cu semnalele se deblochează imediat după abonare.</p>
${user ? '' : '<p class="mut" style="margin-top:10px;font-size:13.5px"><a href="/login">Intră în cont</a> sau <a href="/register">creează cont</a> ca să te abonezi.</p>'}
</div>`}

<div class="sec-label"><span class="n">03</span><h2>Cum execuți semnalul</h2></div>
<ol class="timeline">
<li><b>Primești semnalul la ${platinum ? '13:10' : '16:00'}</b><span>Pereche, direcție, entry price, SL și ținte — direct pe platformă și pe telefon.</span></li>
<li><b>Plasezi două ordine stop</b><span>Buy Stop deasupra prețului și Sell Stop sub preț, ambele cu lotul tău.</span></li>
<li><b>Unul se activează, celălalt se șterge</b><span>Imediat ce un ordin intră în piață, îl închizi pe celălalt.</span></li>
<li><b>Reluare${platinum ? ' cu 7× lotul' : ''}</b><span>${platinum ? 'Plasezi din nou ordinul stop, cu un lot de 7 ori mai mare decât ordinul activat.' : 'Plasezi din nou ordinul stop, după aceleași reguli.'}</span></li>
</ol>
<p><a class="btn ghost sm" href="/semnale">← Vezi toate planurile</a></p>
</div>
<aside>${o.buy || ''}</aside>
</div></div>`;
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
<p class="mut" style="font-size:12.5px;margin-top:12px">Când sesiunea este live, aici apare playerul. În afara orelor, vezi programul și semnalele planului.</p>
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
</ul></div>`;
}

function loginPage(o) {
  return `<div class="wrap"><div class="auth">
${authSide(false)}
<div class="auth-card"><div class="in">
<h3>Autentificare</h3><p class="sub">Intră în contul tău The Funded Diaries.</p>
${o.error ? `<p class="err" style="margin-bottom:16px">${esc(o.error)}</p>` : ''}
<form method="post" class="f">
<label>Email<input name="email" type="email" placeholder="Email" autocomplete="email" required></label>
<label>Parolă<input name="pass" type="password" placeholder="Parolă" autocomplete="current-password" required></label>
<button class="btn primary full" style="margin-top:6px">Intră</button>
</form>
<p class="foot">Nu ai cont? <a href="/register">Creează unul</a></p>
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
<div class="two"><label>Stradă<input name="street" placeholder="Strada și numărul" autocomplete="street-address" required></label><label>Oraș<input name="city" placeholder="Orașul" autocomplete="address-level2" required></label></div>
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
<li>Video-urile cursului, doar pentru clienți</li>
<li>Semnalele planului, la ora stabilită</li>
<li>Chatul comunității, cu reply și reacții</li>
</ul>
</div></div>`;
}

/* ── chat palette override ────────────────────── */
function chatCss() {
  return `<style>
.dc-wrap{display:grid;grid-template-columns:1fr 262px;width:min(1240px,calc(100% - 48px));margin:18px auto 0;border:1px solid var(--line);border-radius:24px;overflow:hidden;height:calc(100vh - 210px);min-height:520px;position:relative;z-index:2;background:radial-gradient(700px 400px at 80% 0%,rgba(255,90,95,.06),transparent 70%)}
.dc-main{display:flex;flex-direction:column;min-width:0}
.dc-head{height:60px;display:flex;align-items:center;gap:9px;padding:0 20px;border-bottom:1px solid var(--line);flex:0 0 auto}
.dc-head .hash{color:var(--a1);font-size:20px;font-weight:400}
.dc-head .title{color:var(--text);font-size:15px;font-weight:600;letter-spacing:-.02em}
.dc-head .count{margin-left:auto;color:var(--dim);font-size:11px;font-family:var(--mono);letter-spacing:.1em}
.dc-body{flex:1;overflow-y:auto;padding:16px 0;scroll-behavior:smooth}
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
.dc-side{border-left:1px solid var(--line);padding:16px 14px;overflow-y:auto;background:rgba(0,0,0,.18)}
.dc-users{display:flex;flex-direction:column;gap:2px}
.dc-usr{display:flex;align-items:center;gap:10px;padding:7px 8px;border-radius:10px;transition:.2s var(--ease)}
.dc-usr:hover{background:rgba(255,255,255,.04)}
.dc-side-av{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-size:11px;font-weight:700;color:#0C0710;flex-shrink:0;overflow:hidden}
.dc-side-av img{width:100%;height:100%;object-fit:cover}
.dc-un{min-width:0}
.dc-un b{display:block;font-size:13px;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:140px}
.dc-ub{display:flex;gap:4px;margin-top:3px;flex-wrap:wrap}
.bd{font-family:var(--mono);font-size:8.5px;letter-spacing:.1em;padding:1px 5px;border-radius:4px;border:1px solid;text-transform:uppercase}
.dc-composer-wrap{padding:12px 16px 16px;border-top:1px solid var(--line);flex:0 0 auto}
.dc-reply-bar{display:none;align-items:center;gap:8px;margin-bottom:8px;padding:7px 11px;border-radius:9px;background:rgba(255,255,255,.04);border:1px solid var(--line);font-size:12px;color:var(--muted)}
.dc-composer{display:flex;gap:8px;align-items:flex-end}
.dc-composer textarea{flex:1;font:inherit;font-size:14px;padding:11px 14px;border-radius:12px;min-height:44px;max-height:120px;resize:none;background:rgba(255,255,255,.04);border:1px solid var(--line2);color:var(--text);outline:none;transition:.2s}
.dc-composer textarea:focus{border-color:rgba(255,120,110,.5);box-shadow:0 0 0 3px rgba(255,90,95,.1)}
.dc-emoji-btn{width:44px;height:44px;border-radius:12px;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--muted);font-size:16px;cursor:pointer;flex-shrink:0;transition:.2s}
.dc-emoji-btn:hover{color:var(--text);border-color:var(--line2);background:rgba(255,255,255,.08)}
.dc-send{width:44px;height:44px;border-radius:12px;border:0;cursor:pointer;flex-shrink:0;background:linear-gradient(180deg,#FFD9C6,#FF6B6B);color:#210C0E;font-size:16px;box-shadow:0 8px 24px rgba(255,90,95,.3);transition:.2s var(--ease)}
.dc-send:hover{transform:translateY(-1px)}
.dc-pop{display:none;position:absolute;right:16px;bottom:78px;z-index:20;padding:10px;border-radius:14px;background:rgba(18,15,22,.96);border:1px solid var(--line2);box-shadow:0 24px 50px rgba(0,0,0,.6);grid-template-columns:repeat(6,1fr);gap:2px;max-width:290px}
.dc-pop.open{display:grid}
.dc-pop button{background:none;border:0;font-size:18px;padding:3px;cursor:pointer;border-radius:8px;transition:.15s}
.dc-pop button:hover{background:rgba(255,255,255,.08);transform:translateY(-1px)}
.dc-empty{padding:44px;text-align:center;color:var(--muted);font-size:14px}
.err{color:#FF9B9B;background:rgba(255,90,95,.08);border:1px solid rgba(255,90,95,.22);border-radius:10px;padding:10px 14px;font-size:13.5px}
.cancel{color:var(--muted)}
@media(max-width:900px){.dc-wrap{grid-template-columns:1fr;width:calc(100% - 32px);height:min(680px,calc(100vh - 190px))}.dc-side{display:none}}
</style>`;
}

module.exports = {
  esc, money, planOf, planLabel, planTime,
  page, home, coursesPage, courseCard, courseDetail, coursePlayer,
  signalsPage, planCard, planDetail,
  livePage, accountPage, loginPage, registerPage,
  ticketsPage, ticketPage, legalPage, buyBox, chatCss,
};
