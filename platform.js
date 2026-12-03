const express=require('express'),session=require('cookie-session'),bcrypt=require('bcryptjs'),path=require('path'),fs=require('fs'),db=require('./db');
const ROOT=[__dirname,path.join(__dirname,'..')].find(d=>fs.existsSync(path.join(d,'views','landing.html')))||__dirname;
const app=express();app.set('trust proxy',true);
app.post('/stripe/webhook',express.raw({type:'application/json'}),async(q,r)=>{
  const crypto=require('crypto');
  const key=String(process.env.STRIPE_WEBHOOK_SECRET||'');
  const raw=Buffer.isBuffer(q.body)?q.body:Buffer.from('');
  const sig=String(q.headers['stripe-signature']||'');
  let ok=false;
  try{
    const parts=Object.fromEntries(sig.split(',').map(x=>x.split('=')));
    if(key&&parts.t&&parts.v1){
      const h=crypto.createHmac('sha256',key).update(parts.t+'.'+raw.toString('utf8')).digest('hex');
      ok=h.length===parts.v1.length&&crypto.timingSafeEqual(Buffer.from(h),Buffer.from(parts.v1));
    }
  }catch(e){}
  if(!ok)return r.status(400).send('Semnătură invalidă');
  let ev={};try{ev=JSON.parse(raw.toString('utf8'))}catch(e){return r.status(400).send('JSON invalid')}
  if(ev.type==='checkout.session.completed'){
    const s=(ev.data&&ev.data.object)||{},m=s.metadata||{};
    if(s.payment_status==='paid'&&m.user_id){
      try{
        const amount=Math.round(((+s.amount_total||0)/100)*100)/100;
        await settlePaid(m.user_id,m,'stripe:'+s.id,amount);
      }catch(e){console.error('Stripe webhook:',e)}
    }
  }
  r.json({received:true});
});
app.use(express.urlencoded({extended:false}));
app.use(express.static(path.join(ROOT,'public'),{index:false}));
app.use((q,r,n)=>{r.set('Cache-Control','no-store');n()});
const SECRETS=String(process.env.SESSION_SECRET||'').split(',').map(x=>x.trim()).filter(Boolean);if(!SECRETS.length){if(process.env.NODE_ENV==='production')throw new Error('Lipsește SESSION_SECRET');SECRETS.push('dev-secret')}
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const A=a=>a.map(x=>x===undefined?null:x);
const qa=async(s,...a)=>(await db.query(s,A(a))).rows;
const q1=async(s,...a)=>(await qa(s,...a))[0];
const run=async(s,...a)=>(await db.query(s,A(a))).rows;
const ins=async(s,...a)=>((await run(/returning\s/i.test(s)?s:s+' RETURNING id',...a))[0]||{}).id;
const pad=n=>String(n).padStart(2,'0');
const ts=(d=new Date())=>d.getUTCFullYear()+'-'+pad(d.getUTCMonth()+1)+'-'+pad(d.getUTCDate())+' '+pad(d.getUTCHours())+':'+pad(d.getUTCMinutes())+':'+pad(d.getUTCSeconds());
const UPT=t=>{if(!t)return 0;const d=new Date(String(t).replace(' ','T')+'Z');return isNaN(d.getTime())?0:d.getTime()};
const until=(t,n)=>ts(new Date((UPT(t)>Date.now()?UPT(t):Date.now())+n*864e5));
const getS=async k=>((await q1(`SELECT value v FROM settings WHERE key=?`,k))||{}).v||'';
const setS=(k,v)=>run(`INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value`,k,v);
const SETS=async()=>Object.fromEntries((await qa(`SELECT key,value FROM settings`)).map(r=>[r.key,r.value]));
const slugify=s=>String(s||'').toLowerCase().replace(/[ăâ]/g,'a').replace(/î/g,'i').replace(/[șş]/g,'s').replace(/[țţ]/g,'t').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'curs';
const DDL=[
`ALTER TABLE users ADD COLUMN IF NOT EXISTS muted_until TEXT`,
`ALTER TABLE users ADD COLUMN IF NOT EXISTS sig_gold_until TEXT`,
`ALTER TABLE users ADD COLUMN IF NOT EXISTS sig_platinum_until TEXT`,
`ALTER TABLE users ADD COLUMN IF NOT EXISTS surname TEXT`,
`ALTER TABLE users ADD COLUMN IF NOT EXISTS street TEXT`,
`ALTER TABLE users ADD COLUMN IF NOT EXISTS city TEXT`,
`ALTER TABLE users ADD COLUMN IF NOT EXISTS country TEXT`,
`ALTER TABLE users ADD COLUMN IF NOT EXISTS terms_at TEXT`,
`ALTER TABLE courses ADD COLUMN IF NOT EXISTS slug TEXT`,
`ALTER TABLE courses ADD COLUMN IF NOT EXISTS video_url TEXT DEFAULT ''`,
`ALTER TABLE courses ADD COLUMN IF NOT EXISTS sort_order INTEGER DEFAULT 0`,
`ALTER TABLE payments ADD COLUMN IF NOT EXISTS kind TEXT`,
`ALTER TABLE payments ADD COLUMN IF NOT EXISTS note TEXT`,
`ALTER TABLE payments ADD COLUMN IF NOT EXISTS coupon TEXT`,
`CREATE TABLE IF NOT EXISTS coupons(id SERIAL PRIMARY KEY,code TEXT UNIQUE,kind TEXT DEFAULT 'procent',value NUMERIC DEFAULT 0,currency TEXT DEFAULT 'EUR',target TEXT DEFAULT 'toate',active INTEGER DEFAULT 1,max_uses INTEGER DEFAULT 0,uses INTEGER DEFAULT 0,expires_at TEXT,created_at TEXT)`,
`CREATE TABLE IF NOT EXISTS signals(id SERIAL PRIMARY KEY,plan TEXT DEFAULT 'gold',pair TEXT,direction TEXT,entry TEXT,sl TEXT,tp1 TEXT,tp2 TEXT,tp3 TEXT,status TEXT DEFAULT 'activ',result TEXT,note TEXT,published INTEGER DEFAULT 1,created_at TEXT)`,
`CREATE TABLE IF NOT EXISTS messages(id SERIAL PRIMARY KEY,user_id INTEGER,body TEXT NOT NULL,created_at TEXT,deleted INTEGER DEFAULT 0,deleted_by INTEGER)`,
`CREATE TABLE IF NOT EXISTS signotes(id SERIAL PRIMARY KEY,body TEXT NOT NULL,created_at TEXT)`,
`ALTER TABLE signotes ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'gold'`,
`UPDATE signotes SET plan='gold' WHERE plan IS NULL OR plan=''`,
`CREATE TABLE IF NOT EXISTS tickets(id SERIAL PRIMARY KEY,user_id INTEGER,subject TEXT NOT NULL,status TEXT DEFAULT 'deschis',created_at TEXT,updated_at TEXT)`,
`CREATE TABLE IF NOT EXISTS ticket_msgs(id SERIAL PRIMARY KEY,ticket_id INTEGER,user_id INTEGER,body TEXT NOT NULL,is_admin INTEGER DEFAULT 0,created_at TEXT)`,
`ALTER TABLE signals ENABLE ROW LEVEL SECURITY`,
`ALTER TABLE messages ENABLE ROW LEVEL SECURITY`,
`ALTER TABLE tickets ENABLE ROW LEVEL SECURITY`,
`ALTER TABLE ticket_msgs ENABLE ROW LEVEL SECURITY`];
const SEEDS=[['sig_enabled','1'],['sig_intro','Semnale pe Dow Jones Gold și Dow Jones Platinum, la ora 16:00, respectiv 13:10, ora României. Fiecare semnal are perechea, direcția, intrarea, stop loss-ul și țintele. Le vezi în cont imediat ce le publicăm.'],['sig_gold_title','Dow Jones Gold'],['sig_gold_price','49'],['sig_gold_days','30'],['sig_gold_desc','Semnale Dow Jones Gold, de la ora 16:00, ora României: Buy Stop și Sell Stop, iar când unul se activează, celălalt se șterge. După activare primești încă un ordin stop, pe care îl plasezi din nou.'],['sig_platinum_title','Dow Jones Platinum'],['sig_platinum_price','99'],['sig_platinum_days','30'],['sig_platinum_desc','Semnale Dow Jones Platinum, de la ora 13:10, ora României: Buy Stop și Sell Stop, iar când unul se activează, celălalt se șterge. Ordinul neactivat se plasează din nou, cu un lot de 7 ori mai mare decât lotul ordinului activat.']];
async function migrate(){
  for(const s of DDL)await run(s);
  for(const [a,b] of [['Curs DowJones Gold','Curs Dow Jones Gold'],['Curs DowJones Platinum','Curs Dow Jones Platinum']])await run(`UPDATE courses SET title=? WHERE title=?`,b,a);
  for(const c of await qa(`SELECT id,title FROM courses WHERE slug IS NULL OR slug=''`))await run(`UPDATE courses SET slug=? WHERE id=?`,slugify(c.title),c.id);
  for(const [k,v] of SEEDS)await run(`INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT DO NOTHING`,k,v);
  await run(`UPDATE settings SET value=? WHERE key='sig_intro' AND value=?`,'Semnale pe Dow Jones Gold și Dow Jones Platinum, la ora 16:00, respectiv 13:10, ora României. Fiecare semnal are perechea, direcția, intrarea, stop loss-ul și țintele. Le vezi în cont imediat ce le publicăm.','Semnalele se trimit în timp real pe indicele american Dow Jones, acestea includ entry price, TP și SL.');
  await run(`UPDATE settings SET value=? WHERE key='sig_intro' AND value=?`,'Semnale pe Dow Jones Gold și Dow Jones Platinum, la ora 16:00, respectiv 13:10, ora României. Fiecare semnal are perechea, direcția, intrarea, stop loss-ul și țintele. Le vezi în cont imediat ce le publicăm.','Semnalele se trimit în timp real, pe Dow Jones Gold și Dow Jones Platinum. Fiecare semnal are perechea, direcția, intrarea, stop loss-ul și țintele. Le vezi în cont imediat ce le publicăm.');
  await run(`UPDATE settings SET value=? WHERE key='sig_gold_desc' AND value=?`,'Semnale Dow Jones Gold, de la ora 16:00, ora României: Buy Stop și Sell Stop, iar când unul se activează, celălalt se șterge. După activare primești încă un ordin stop, pe care îl plasezi din nou.','Semnale pe Dow Jones Gold: intrare, stop loss și ținte, la fiecare tranzacție.');
  await run(`UPDATE settings SET value=? WHERE key='sig_platinum_desc' AND value=?`,'Semnale Dow Jones Platinum, de la ora 13:10, ora României: Buy Stop și Sell Stop, iar când unul se activează, celălalt se șterge. Ordinul neactivat se plasează din nou, cu un lot de 7 ori mai mare decât lotul ordinului activat.','Semnale pe Dow Jones Platinum: intrare, stop loss și ținte, la fiecare tranzacție.');
}
let PR=null;
const prep=()=>PR||(PR=(async()=>{await db.ensure();await migrate();})().catch(e=>{PR=null;console.error('Migrare:',e);throw e}));
app.use(async(q,r,n)=>{try{await prep();n()}catch(e){n(e)}});
const tfdSes=d=>session({name:'tfd_sess',keys:SECRETS,httpOnly:true,sameSite:'lax',secure:false,path:'/',maxAge:7*864e5,domain:d});
const SES_LOCAL=tfdSes(undefined),SES_MAIN=tfdSes('.thefundeddiaries.com');
app.use((q,r,n)=>{const h=String(q.headers['x-forwarded-host']||q.headers.host||'').toLowerCase();return /(^|\.)thefundeddiaries\.com$/.test(h)?SES_MAIN(q,r,n):SES_LOCAL(q,r,n)});
app.use(async(q,r,n)=>{q.user=q.session.uid?await q1(`SELECT * FROM users WHERE id=?`,q.session.uid):null;if(q.user&&q.user.blocked){q.session=null;q.user=null}n()});
const isAdm=u=>!!(u&&u.role==='admin');
const need=(q,r,n)=>q.user?n():r.redirect('/login');
const adm=(q,r,n)=>isAdm(q.user)?n():r.status(403).send('Interzis');
const sigGold=u=>!!(u&&UPT(u.sig_gold_until)>Date.now());
const sigPlat=u=>!!(u&&UPT(u.sig_platinum_until)>Date.now());
const sigOn=u=>!!(u&&(isAdm(u)||sigGold(u)||sigPlat(u)));
const muted=u=>!!(u&&UPT(u.muted_until)>Date.now());
const hasCourse=async(u,c)=>!!(u&&(isAdm(u)||await q1(`SELECT 1 x FROM access WHERE user_id=? AND course_id=?`,u.id,c)));
const courseUrl=c=>'/cursuri/'+String(c.slug||c.id);
const couponFor=async(code,type)=>{
  const k=String(code&&code.code!==undefined?code.code:code||'').trim().toUpperCase().slice(0,40);
  if(!k)return{cp:null,err:''};
  const cp=await q1(`SELECT * FROM coupons WHERE code=?`,k);
  if(!cp||!cp.active)return{cp:null,err:'Cuponul '+k+' nu există sau nu mai este activ.'};
  if(cp.expires_at&&UPT(cp.expires_at)<Date.now())return{cp:null,err:'Cuponul '+k+' a expirat.'};
  if(+cp.max_uses>0&&+cp.uses>=+cp.max_uses)return{cp:null,err:'Cuponul '+k+' a fost folosit deja de '+cp.max_uses+' ori.'};
  if(cp.target&&cp.target!=='toate'&&cp.target!==type)return{cp:null,err:'Cuponul '+k+' nu se aplică la acest produs.'};
  return{cp,err:''};
};
const couponAmount=(price,cp)=>{
  const p=Math.max(0,+price||0);
  if(!cp)return p;
  let v=Math.max(0,+cp.value||0);
  if(cp.kind!=='fix')v=p*Math.min(95,v)/100;
  if(p<=0)return 0;
  return Math.max(0.5,Math.round((p-v)*100)/100);
};
const cupTxt=cp=>{const v=Math.max(0,+cp.value||0);return cp.kind==='procent'?'-'+v+'%':'-'+v+' '+(cp.currency||'EUR')};
const cupLabel=t=>t==='curs'?'doar cursuri':t==='semnal'?'doar semnale':'toate produsele';
const cupfields=q=>{
  const b=q.body||{};
  const kind=['procent','fix'].includes(String(b.kind))?String(b.kind):'procent';
  let value=Math.max(0,+b.value||0);
  if(kind==='procent')value=Math.min(95,value);
  return [String(b.code||'').trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'').slice(0,40),kind,value,String(b.currency||'EUR').toUpperCase().replace(/[^A-Z]/g,'').slice(0,8)||'EUR',['toate','curs','semnal'].includes(String(b.target))?String(b.target):'toate',Math.max(0,Math.floor(+b.max_uses||0)),String(b.expires_at||'').trim().slice(0,32),b.active?1:0];
};
const cupForm=(c,action)=>`<form method=post class='f' style='max-width:760px' action='${action}'><label>Cod cupon<input name='code' value='${esc(c.code||'')}' placeholder='ex: GOLD20' required></label><label>Tip reducere<select name='kind'>${[['procent','Procent (%)'],['fix','Sumă fixă']].map(([k,t])=>`<option value='${k}' ${(c.kind||'procent')===k?'selected':''}>${t}</option>`).join('')}</select></label><label>Valoare<input name='value' type='number' step='0.01' min='0' value='${esc(c.value||0)}' required></label><label>Monedă (pentru sumă fixă)<input name='currency' value='${esc(c.currency||'EUR')}'></label><label>Se aplică la<select name='target'>${[['toate','Toate produsele'],['curs','Doar cursurile'],['semnal','Doar abonamentele la semnale']].map(([k,t])=>`<option value='${k}' ${(c.target||'toate')===k?'selected':''}>${t}</option>`).join('')}</select></label><label>Utilizări maxime (0 = nelimitat)<input name='max_uses' type='number' min='0' value='${esc(c.max_uses||0)}'></label><label>Expiră la (opțional, ex: 2026-12-31 23:59)<input name='expires_at' value='${esc(c.expires_at||'')}'></label><label><input type='checkbox' name='active' ${c.active===undefined||c.active?'checked':''}> Activ</label><button>Salvează cuponul</button></form>`;
const buyBox=o=>{
  const cur=esc(o.currency||'EUR'),base=Math.max(0,+o.price||0),fin=couponAmount(base,o.cp),cp=o.cp;
  const priceHtml=cp&&fin<base?`<p class='pr'><s style='opacity:.5'>${esc(base+' '+cur)}</s> ${esc(fin+' '+cur)} <span class='mut' style='font-size:15px'>cupon ${esc(cp.code)} (${cupTxt(cp)})</span></p>`:`<p class='pr'>${esc(base+' '+cur)}</p>`;
  const buyTxt=esc(o.label)+' — '+esc(fin+' '+cur);
  const apply=`<form method=get action='${o.preview}' class='f row' style='gap:8px;margin:0'><input name='cupon' placeholder='Cod cupon de reducere' value='' style='flex:1;min-width:170px'><button class='btn' type='submit'>Aplică cuponul</button></form>`;
  const buy=o.anon?`<p style='margin:0'><a class='btn' href='/login'>${esc(o.label)}</a></p>`:cp?`<form method=post action='${o.action}'><input type='hidden' name='coupon' value='${esc(cp.code)}'><button class='btn'>${buyTxt}</button></form><p class='mut' style='margin:0'><a href='${o.preview}'>Renunță la cupon</a></p>`:`<form method=post action='${o.action}'><input type='hidden' name='coupon' value=''><button class='btn'>${buyTxt}</button></form>`;
  return `<div class='card' style='max-width:560px;margin:20px 0'>${priceHtml}${o.note?`<p>${o.note}</p>`:''}${o.err?`<p class='err' style='margin:0'>${esc(o.err)}</p>`:''}${apply}${buy}</div>`;
};
const PLANS=[{k:'gold',f:'sig_gold_until',t:'sig_gold_title',p:'sig_gold_price',d:'sig_gold_days',x:'sig_gold_desc'},{k:'platinum',f:'sig_platinum_until',t:'sig_platinum_title',p:'sig_platinum_price',d:'sig_platinum_days',x:'sig_platinum_desc'}];
const grantAccess=async(uid,cid)=>{
  if(!uid||!cid)return false;
  const dup=await q1(`SELECT 1 x FROM access WHERE user_id=? AND course_id=?`,+uid,+cid);
  if(!dup)await run(`INSERT INTO access(user_id,course_id,source) VALUES(?,?,?) ON CONFLICT DO NOTHING`,+uid,+cid,'stripe');
  return true;
};
const stripeSession=async id=>{
  const k=stripeKey();if(!k||!id)return null;
  try{
    const res=await fetch('https://api.stripe.com/v1/checkout/sessions/'+encodeURIComponent(String(id)),{headers:{Authorization:'Bearer '+k}});
    if(!res.ok)return null;
    return await res.json();
  }catch(e){console.error('Stripe verificare:',e);return null}
};
const settlePaid=async(uid,m,ref,amount)=>{
  m=m||{};
  const code=String(m.coupon||'').trim().toUpperCase().slice(0,40);
  const dup=await q1(`SELECT 1 x FROM payments WHERE note=?`,ref);
  if(m.kind==='curs'&&m.course_id){
    if(!dup){
      await ins(`INSERT INTO payments(user_id,course_id,amount,status,kind,note,coupon) VALUES(?,?,?,?,?,?,?)`,+uid,+m.course_id,amount,'platit','curs',ref,code||null);
      if(code)await run(`UPDATE coupons SET uses=uses+1 WHERE code=?`,code);
    }
    await grantAccess(uid,m.course_id);
    return true;
  }
  const P=PLANS.find(x=>x.k===m.plan);
  if(!P)return false;
  const u=await q1(`SELECT * FROM users WHERE id=?`,+uid);
  if(!u)return false;
  if(!dup){
    await run(`UPDATE users SET ${P.f}=? WHERE id=?`,until(u[P.f],Math.max(1,+m.days||30)),u.id);
    await ins(`INSERT INTO payments(user_id,amount,status,kind,note,coupon) VALUES(?,?,?,?,?,?)`,u.id,amount,'platit','semnal',ref,code||null);
    if(code)await run(`UPDATE coupons SET uses=uses+1 WHERE code=?`,code);
  }
  return true;
};
const verifySess=async(q)=>{
  const id=String((q.query&&q.query.sess)||'').slice(0,200);
  if(!id||!q.user)return false;
  const s=await stripeSession(id);
  if(!s)return false;
  const m=s.metadata||{};
  if(s.payment_status!=='paid'||String(m.user_id)!==String(q.user.id))return false;
  try{return await settlePaid(q.user.id,m,'stripe:'+s.id,Math.round((+s.amount_total||0))/100)}catch(e){console.error('Verificare plată:',e);return false}
};
const embed=u=>{if(!u)return'';const m=String(u).match(/youtube\.com\/watch\?v=([\w-]+)|youtu\.be\/([\w-]+)/);if(m)u='https://www.youtube.com/embed/'+(m[1]||m[2]);if(!/^https?:\/\//.test(u))return'';return /\.(mp4|webm)(\?|$)/.test(u)?`<video controls controlsList='nodownload' src='${esc(u)}'></video>`:`<iframe src='${esc(u)}' allowfullscreen allow='autoplay;fullscreen;picture-in-picture'></iframe>`};
const vids=u=>String(u||'').split(/\s+/).filter(Boolean).map(x=>`<div class='vid'>${embed(x)}</div>`).join('');
const priceTxt=c=>c.price>0?esc(c.price+' '+c.currency):'Preț în curând';
const stripeKey=()=>String(process.env.STRIPE_SECRET_KEY||'');
const baseUrl=q=>String(process.env.SITE_URL||(q.protocol+'://'+q.get('host'))).replace(/\/+$/,'');
const stripePay=async(q,r,o)=>{
  const k=stripeKey();
  if(!k)return false;
  const body=new URLSearchParams({
    mode:'payment',
    success_url:baseUrl(q)+o.okUrl+(String(o.okUrl||'').includes('?')?'&':'?')+'sess={CHECKOUT_SESSION_ID}',
    cancel_url:baseUrl(q)+o.cancelUrl,
    client_reference_id:String(q.user.id)+':'+o.kind+':'+o.id,
    'line_items[0][quantity]':'1',
    'line_items[0][price_data][currency]':String(o.currency||'EUR').toLowerCase(),
    'line_items[0][price_data][unit_amount]':String(Math.max(0,Math.round((+o.amount||0)*100))),
    'line_items[0][price_data][product_data][name]':o.name,
    'metadata[user_id]':String(q.user.id),
    'metadata[kind]':o.kind,
    'metadata[plan]':String(o.plan||''),
    'metadata[days]':String(o.days||30),
    'metadata[course_id]':String(o.courseId||''),
    'metadata[coupon]':String(o.coupon||'')
  }).toString();
  try{
    const res=await fetch('https://api.stripe.com/v1/checkout/sessions',{method:'POST',headers:{Authorization:'Bearer '+k,'Content-Type':'application/x-www-form-urlencoded'},body});
    const j=await res.json().catch(()=>null);
    if(!res.ok||!j||!j.url)throw new Error((j&&j.error&&j.error.message)||('Stripe '+res.status));
    r.redirect(303,j.url);
  }catch(e){
    console.error('Stripe:',e);
    r.status(500).send(page(q,'Plată',`<h1>Plata online nu a putut porni</h1><p class='mut'>${esc(e.message||'Eroare Stripe')}</p><p><a class='btn' href='/tickete'>Scrie-ne</a></p>`));
  }
  return true;
};
const page=(q,t,b)=>`<!doctype html><html lang='ro'><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>${esc(t)} · The Funded Diaries</title><link rel='stylesheet' href='https://fonts.googleapis.com/css2?family=Inter:wght@400;600&family=Bebas+Neue&display=swap'><link rel='stylesheet' href='/app.css'><style>
#tfdglow{position:fixed;inset:0;z-index:1;pointer-events:none;mix-blend-mode:screen;background:radial-gradient(520px circle at var(--mx,50%) var(--my,30%),rgba(255,90,95,.16),transparent 70%)}
.ft{margin-top:64px;padding:34px 6vw 44px;border-top:1px solid var(--line,#3E1920);color:var(--muted,#D2ABB0);font-size:13px;line-height:1.7;display:flex;flex-direction:column;gap:10px}
.ft nav{display:flex;gap:20px;flex-wrap:wrap}
.ft nav a{color:var(--a1,#FF5A5F)}
.ft .cp{opacity:.65}
</style></head><body><div id='tfdglow' aria-hidden='true'></div><header class='top'><a class='brand' href='/'>The Funded Diaries</a><nav><a href='/cursuri'>Cursuri</a><a href='/semnale'>Semnale</a>${q.user?`<a href='/cont'>Cont</a><a href='/live'>Live</a><a href='/chat'>Chat</a><a href='/tickete'>Tickete</a>${isAdm(q.user)?`<a href='/admin'>Admin</a>`:''}<a href='/logout'>Ieșire</a>`:`<a href='/login'>Autentificare</a><a href='/register'>Cont nou</a>`}</nav></header><main>${b}</main><footer class='ft'><div>Tranzacționarea Forex și a instrumentelor cu efect de levier implică un risc ridicat de pierdere a capitalului. Conținutul platformei este exclusiv educațional și nu constituie sfat financiar, recomandare de investiții sau garanție de profit.</div><nav><a href='/termeni'>Termeni și condiții</a><a href='/termeni#disclaimer'>Disclaimer de risc</a><a href='/termeni#confidentialitate'>Confidențialitate</a><a href='/termeni#refund'>Rambursare</a><a href='/termeni#contact'>Contact</a></nav><div class='cp'>© ${new Date().getUTCFullYear()} The Funded Diaries. Toate drepturile rezervate.</div></footer><script>(function(){var r=document.documentElement;if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)return;addEventListener('mousemove',function(e){r.style.setProperty('--mx',e.clientX+'px');r.style.setProperty('--my',e.clientY+'px')},{passive:true})})();</script></body></html>`;
const tbl=(h,r)=>`<div class='tw'><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')||`<tr><td colspan=${h.length}>Nimic încă</td></tr>`}</tbody></table></div>`;
const authCss=`<style>
.authbox{max-width:470px;margin:40px auto 56px;padding:32px 30px;border:1px solid var(--line,#3E1920);border-radius:18px;background:var(--card,#170B0E);box-shadow:0 24px 60px rgba(0,0,0,.35);text-align:center}
.authbox h1{margin:0 0 8px}
.authbox .sub{color:var(--muted,#D2ABB0);font-size:15px;margin:0 0 22px}
.authbox form{display:flex;flex-direction:column;gap:12px;margin:0;text-align:left}
.authbox form input{width:100%!important;box-sizing:border-box;margin:0!important;text-align:center}
.authbox form label{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.5;text-align:left}
.authbox form label input{width:auto!important;min-width:17px;margin:3px 0 0!important}
.authbox form button{width:100%!important;margin-top:6px}
.authbox .foot{margin:20px 0 0;font-size:14px;color:var(--muted,#D2ABB0)}
@media(max-width:560px){.authbox{margin:18px 10px 32px;padding:22px 16px;border-radius:14px}}
</style>`;
const anav=`<div class='sub'><a href='/admin'>Panou</a><a href='/admin/cursuri'>Cursuri</a><a href='/admin/semnale'>Semnale</a><a href='/admin/cupoane'>Cupoane</a><a href='/admin/clienti'>Clienți</a><a href='/admin/chat'>Chat</a><a href='/admin/tickete'>Tickete</a><a href='/admin/live'>Live</a></div>`;
const cardHtml=(c,own)=>`<div class='card'>${c.cover_url?`<img class='cover' src='${esc(c.cover_url)}' alt=''>`:''}<h3>${esc(c.title)}</h3><p>${esc(c.subtitle||c.description)}</p><b class='pr'>${priceTxt(c)}</b><a class='btn' href='${courseUrl(c)}' style='text-align:center'>Vezi cursul</a>${own?`<a class='btn' href='/curs/${esc(c.slug||c.id)}' style='text-align:center'>Deschide cursul</a>`:''}${!own&&c.price>0?`<form method=post action='/cumpara/${c.id}'><input type='hidden' name='coupon' value=''><button class='btn'>Cumpără acum</button></form>`:''}</div>`;
const getCourse=async p=>/^\d+$/.test(String(p))?await q1(`SELECT * FROM courses WHERE id=?`,p):await q1(`SELECT * FROM courses WHERE slug=?`,String(p));
const att=new Map();
app.get('/register',async(q,r)=>r.send(page(q,'Cont nou',`${authCss}<div class='authbox'><h1>Cont nou</h1><p class='sub'>Creează-ți contul în câteva secunde.</p>${q.query.e?`<p class='err'>${esc(q.query.e)}</p>`:''}<form method=post class='f'><input name='name' placeholder='Nume' autocomplete='family-name' required><input name='surname' placeholder='Prenume' autocomplete='given-name' required><input name='email' type='email' placeholder='Adresă de email' autocomplete='email' required><input name='street' placeholder='Strada și numărul' autocomplete='street-address' required><input name='city' placeholder='Orașul' autocomplete='address-level2' required><input name='country' placeholder='Țara' autocomplete='country-name' required><input name='pass' type='password' minlength='8' placeholder='Parolă (min. 8)' autocomplete='new-password' required><input name='pass2' type='password' minlength='8' placeholder='Repetă parola' autocomplete='new-password' required><label><input type='checkbox' name='terms' value='1' required><span>Am citit și accept <a href='/termeni' target='_blank' rel='noopener'>Termenii și condițiile</a> platformei.</span></label><button>Creează cont</button></form><p class='foot'>Ai deja cont? <a href='/login'>Autentifică-te</a></p></div>`)));
app.post('/register',async(q,r)=>{
  const n=String(q.body.name||'').trim().slice(0,40),sn=String(q.body.surname||'').trim().slice(0,40),st=String(q.body.street||'').trim().slice(0,120),cy=String(q.body.city||'').trim().slice(0,60),co=String(q.body.country||'').trim().slice(0,60);
  const miss=[...(!n?['numele']:[]),...(!sn?['prenumele']:[]),...(!st?['strada']:[]),...(!cy?['orașul']:[]),...(!co?['țara']:[])];
  if(miss.length)return r.redirect('/register?e='+encodeURIComponent('Completează '+miss.join(', ')+'.'));
  if(!q.body.terms)return r.redirect('/register?e='+encodeURIComponent('Bifează că accepți termenii și condițiile.'));
  const e=String(q.body.email||'').trim().toLowerCase(),p=String(q.body.pass||'');
  if(!/^\S+@\S+\.\S+$/.test(e)||p.length<8)return r.redirect('/register?e='+encodeURIComponent('Email sau parolă invalide'));
  if(p!==String(q.body.pass2||''))return r.redirect('/register?e='+encodeURIComponent('Parolele nu coincid. Scrie aceeași parolă de două ori.'));
  if(await q1(`SELECT 1 x FROM users WHERE email=?`,e))return r.redirect('/register?e='+encodeURIComponent('Email deja folosit'));
  const id=await ins(`INSERT INTO users(email,name,surname,street,city,country,terms_at,pass) VALUES(?,?,?,?,?,?,?,?)`,e,(n+' '+sn).slice(0,80),sn,st,cy,co,ts(),bcrypt.hashSync(p,10));
  q.session.uid=id;r.redirect('/cont');
});
app.get('/login',async(q,r)=>r.send(page(q,'Autentificare',`${authCss}<div class='authbox'><h1>Autentificare</h1><p class='sub'>Intră în contul tău The Funded Diaries.</p>${q.query.e?`<p class='err'>Date greșite sau cont blocat</p>`:''}<form method=post class='f'><input name='email' type='email' placeholder='Email' autocomplete='email' required><input name='pass' type='password' placeholder='Parolă' autocomplete='current-password' required><button>Intră</button></form><p class='foot'>Nu ai cont? <a href='/register'>Creează unul</a></p></div>`)));
app.post('/login',async(q,r)=>{
  const k=q.ip,a=att.get(k)||{n:0,t:Date.now()};if(Date.now()-a.t>9e5){a.n=0;a.t=Date.now()}
  if(a.n>=8)return r.status(429).send('Prea multe încercări. Reîncearcă peste 15 minute.');
  const u=await q1(`SELECT * FROM users WHERE email=?`,String(q.body.email||'').trim().toLowerCase());
  if(!u||u.blocked||!bcrypt.compareSync(String(q.body.pass||''),u.pass)){a.n++;att.set(k,a);return r.redirect('/login?e=1')}
  q.session.uid=u.id;
  await run(`UPDATE users SET last_login=?,last_ip=?,login_count=login_count+1 WHERE id=?`,ts(),q.ip,u.id);
  await run(`INSERT INTO login_log(user_id,ip,ua) VALUES(?,?,?)`,u.id,q.ip,(q.get('user-agent')||'').slice(0,200));
  r.redirect(isAdm(u)?'/admin':'/cont');
});
app.get('/logout',async(q,r)=>{q.session=null;r.redirect('/')});
app.get('/',async(q,r)=>{
  const cs=await qa(`SELECT * FROM courses WHERE published=1 ORDER BY sort_order,id`),S=await SETS();
  const owns=q.user?new Set((await qa(`SELECT course_id FROM access WHERE user_id=?`,q.user.id)).map(x=>x.course_id)):new Set();
  const h=`<div class='grid' style='width:100%'>${cs.map(c=>cardHtml(c,owns.has(c.id))).join('')}<div class='card' style='border-color:var(--a1)'><h3>${esc(S.sig_platinum_title||'Semnale')}</h3><p>${esc(String(S.sig_intro||'').slice(0,140))}…</p><a class='btn' href='/semnale' style='text-align:center'>Vezi semnalele</a></div></div>`;
  let html=fs.readFileSync(path.join(ROOT,'views','landing.html'),'utf8').replace('<!--COURSES-->',h);
  if(q.user){
    const nav=`<nav>
<a class="brand" href="/cont">The Funded Diaries</a>
<div class="links"><a href="/cursuri">Cursuri</a><a href="/live">Live</a><a href="/semnale">Semnale</a><a href="/chat">Chat</a><a href="/tickete">Tickete</a><a href="/cont">Cont</a>${isAdm(q.user)?'<a href="/admin">Admin</a>':''}<a class="ghost" href="/logout">Ieșire</a></div>
</nav>`;
    html=html.replace(/<nav>[\s\S]*?<\/nav>/,nav);
  }
  r.send(html);
});
const coursePlanKey=c=>{
  const t=String((c&&((c.slug||'')+' '+(c.title||'')))||'').toLowerCase();
  if(/platinum/.test(t))return 'platinum';
  if(/gold/.test(t))return 'gold';
  return '';
};
const STRATEGIES={
  gold:`<h2>Cum iei intrarea · Dow Jones Gold</h2><p class='mut'>Strategie pe două ordine stop, de la ora 16:00, ora României.</p><ol class='lst'><li><b>Program.</b> Semnalele Dow Jones Gold încep la ora 16:00, ora României.</li><li><b>Două ordine stop.</b> Plasezi un Buy Stop deasupra prețului și un Sell Stop sub preț.</li><li><b>Același lot.</b> Ambele ordine se plasează cu lotul pe care îl folosești la acest instrument.</li><li><b>Un ordin se activează.</b> Imediat ce unul dintre ele se activează, îl ștergi pe celălalt.</li><li><b>Reluare.</b> După activare primești încă un ordin stop, pe care îl plasezi din nou, după aceleași reguli.</li></ol>`,
  platinum:`<h2>Cum iei intrarea · Dow Jones Platinum</h2><p class='mut'>Strategie pe două ordine stop, de la ora 13:10, ora României, cu reluare de 7 ori lotul după activare.</p><ol class='lst'><li><b>Program.</b> Semnalele Dow Jones Platinum se dau la ora 13:10, ora României.</li><li><b>Două ordine stop.</b> Plasezi un Buy Stop deasupra prețului și un Sell Stop sub preț.</li><li><b>Același lot.</b> Ambele ordine se plasează cu lotul pe care îl folosești la acest instrument.</li><li><b>Un ordin se activează.</b> Imediat ce unul dintre ele se activează, îl ștergi pe celălalt.</li><li><b>Reluare cu 7× lotul.</b> Ștergi ordinul neactivat și îl plasezi din nou, cu un lot de 7 ori mai mare decât lotul ordinului activat.</li></ol>`
};
const stratHtml=c=>STRATEGIES[coursePlanKey(c)]||'';
app.get('/cursuri',async(q,r)=>{const cs=await qa(`SELECT * FROM courses WHERE published=1 ORDER BY sort_order,id`);
  const owns=q.user?new Set((await qa(`SELECT course_id FROM access WHERE user_id=?`,q.user.id)).map(x=>x.course_id)):new Set();
  r.send(page(q,'Cursuri',`<h1>Cursuri</h1><p class='mut'>Alege un curs și cumpără accesul direct de pe card. Ai un cod de reducere? Îl poți introduce pe pagina cursului, înainte de plată.</p><div class='grid'>${cs.map(c=>cardHtml(c,owns.has(c.id))).join('')||`<p>Niciun curs încă.</p>`}</div>`))});
app.get('/cursuri/:slug',async(q,r)=>{
  const c=await getCourse(q.params.slug);if(!c||(!c.published&&!isAdm(q.user)))return r.sendStatus(404);
  if(q.query.sess&&await verifySess(q))return r.redirect(courseUrl(c));
  const ls=await qa(`SELECT title FROM lessons WHERE course_id=? ORDER BY position,id`,c.id),own=await hasCourse(q.user,c.id);
  const cv=await couponFor(q.query.cupon,'curs'),admin=isAdm(q.user);
  let buy='';
  if(own){
    buy=`<p><a class='btn' href='/curs/${esc(c.slug||c.id)}'>Deschide cursul</a></p>`;
    if(admin&&c.price>0)buy+=`<p class='mut'>Previzualizare admin — așa vede un client pagina de cumpărare:</p>`+buyBox({action:'/cumpara/'+c.id,preview:courseUrl(c),price:c.price,currency:c.currency,cp:cv.cp,err:cv.err,label:'Cumpără cursul'});
  }else if(c.price>0){
    buy=buyBox({action:'/cumpara/'+c.id,preview:courseUrl(c),price:c.price,currency:c.currency,cp:cv.cp,err:cv.err,label:'Cumpără cursul'});
  }else{
    buy=`<p class='mut'>Cursul va fi disponibil în curând.</p>`;
  }
  r.send(page(q,c.title,`${c.cover_url?`<img class='cover' src='${esc(c.cover_url)}' alt=''>`:''}<h1>${esc(c.title)}</h1><p class='mut'>${esc(c.subtitle)}</p><div class='txt'>${esc(c.long_description||c.description)}</div><h2>Ce conține</h2><ol class='lst'>${ls.map(l=>`<li>${esc(l.title)}</li>`).join('')}</ol>${stratHtml(c)}${buy}`))});
app.post('/cumpara/:id',need,async(q,r)=>{
  const c=await q1(`SELECT * FROM courses WHERE id=?`,q.params.id);if(!c)return r.sendStatus(404);
  if(!(c.price>0))return r.redirect(courseUrl(c));
  const cq=String((q.body||{}).coupon||'');
  const cv=await couponFor(cq,'curs');
  if(cv.err)return r.redirect(courseUrl(c)+'?cupon='+encodeURIComponent(cq));
  const cp=cv.cp,amount=couponAmount(c.price,cp),code=cp?cp.code:'';
  if(stripeKey())return stripePay(q,r,{kind:'curs',id:c.id,courseId:c.id,amount,currency:c.currency,name:'Curs '+c.title,coupon:code,okUrl:'/cont?platit=1',cancelUrl:courseUrl(c),days:0});
  if(process.env.NODE_ENV==='production')return r.send(page(q,'Plată',`<h1>Plata online nu este activă încă</h1><p>Deschide un ticket și îți dăm accesul manual.</p><p><a class='btn' href='/tickete'>Scrie-ne</a></p>`));
  await ins(`INSERT INTO payments(user_id,course_id,amount,status,kind,coupon) VALUES(?,?,?,?,?,?)`,q.user.id,c.id,amount,'test','curs',code);
  if(code)await run(`UPDATE coupons SET uses=uses+1 WHERE code=?`,code);
  await run(`INSERT INTO access(user_id,course_id,source) VALUES(?,?,?) ON CONFLICT DO NOTHING`,q.user.id,c.id,'test');
  r.redirect('/curs/'+(c.slug||c.id));
});
app.get('/cont',need,async(q,r)=>{
  if(q.query.sess&&await verifySess(q))return r.redirect('/cont?platit=1');
  const cs=await qa(`SELECT c.* FROM courses c JOIN access a ON a.course_id=c.id WHERE a.user_id=? ORDER BY c.sort_order,c.id`,q.user.id);
  const S=await SETS();
  const sg=PLANS.map(P=>`<p>${esc(S[P.t]||P.k)}: ${isAdm(q.user)||UPT(q.user[P.f])>Date.now()?'<b style="color:var(--a3)">activ până la '+esc(q.user[P.f])+' UTC</b>':'inactiv'}</p>`).join('');
  r.send(page(q,'Contul meu',`<h1>Salut, ${esc(q.user.name||q.user.email)}</h1>${q.query.platit==='1'?`<p class='mut'>Mulțumim! Plata a fost înregistrată. Accesul apare în câteva secunde.</p>`:''}<div class='grid'>${cs.map(c=>`<div class='card'><h3>${esc(c.title)}</h3><a class='btn' href='/curs/${esc(c.slug||c.id)}'>Continuă</a></div>`).join('')||`<p>Nu ai cursuri încă.</p>`}</div><h2>Semnale</h2>${sg}<p><a class='btn' href='/semnale'>Vezi semnalele</a></p><h2>Suport</h2><p><a class='btn' href='/tickete'>Ticketele mele</a> <a class='btn' href='/chat'>Chat clienți</a></p>`))});
app.get('/curs/:slug',need,async(q,r)=>{
  const c=await getCourse(q.params.slug);if(!c)return r.sendStatus(404);
  if(!await hasCourse(q.user,c.id))return r.redirect('/cursuri/'+(c.slug||c.id));
  const ls=await qa(`SELECT * FROM lessons WHERE course_id=? ORDER BY position,id`,c.id),l=ls.find(x=>x.id==q.query.l)||ls[0];
  r.send(page(q,c.title,`<h1>${esc(c.title)}</h1>${stratHtml(c)}<div class='course'><aside>${ls.map(x=>`<a class='${l&&x.id==l.id?'on':''}' href='/curs/${esc(c.slug||c.id)}?l=${x.id}'>${esc(x.title)}</a>`).join('')}</aside><article>${l?`<h2>${esc(l.title)}</h2>${vids(l.video_url)}<div class='txt'>${esc(l.content)}</div>`:`<p>Fără lecții încă.</p>`}</article></div>`))});
app.get('/live',need,async(q,r)=>{
  const hasAny=await q1(`SELECT 1 x FROM access WHERE user_id=?`,q.user.id);
  if(!isAdm(q.user)&&!sigOn(q.user)&&!hasAny)return r.redirect('/cursuri');
  const on=await getS('is_live')==='1',e=await getS('live_embed');
  r.send(page(q,'Live',`<h1>Live zilnic ${on?`<span class='rec'>● LIVE ACUM</span>`:''}</h1><p class='mut'>Program: ${esc(await getS('live_schedule'))}</p><div class='vid'>${on&&e?embed(e):`<div class='off'>Nu suntem live acum. Revino la ora programată.</div>`}</div>`))});
const badge=s=>s==='activ'?`<b style='color:var(--a3)'>ACTIV</b>`:s==='inchis'?`<b class='mut'>ÎNCHIS</b>`:`<b style='color:var(--a1)'>${esc(String(s||'').toUpperCase())}</b>`;
const sigRow=s=>[`<b>${esc(s.pair||'-')}</b>`,esc(s.direction||'-'),esc(s.entry||'-'),esc(s.sl||'-'),esc([s.tp1,s.tp2,s.tp3].filter(Boolean).join(' / ')||'-'),badge(s.status),esc(String(s.created_at||'').slice(0,16)),esc([s.result,s.note].filter(Boolean).join(' · '))];
const planName=(S,P)=>esc(S[P.t]||(P.k==='gold'?'Dow Jones Gold':'Dow Jones Platinum'));
const planCard=(S,P)=>`<div class='card'><h3>${planName(S,P)}</h3><p class='mut'>${esc(S[P.x]||'')}</p><b class='pr'>${esc(S[P.p]||'0')} ${esc(S.sig_currency||'EUR')} / ${esc(S[P.d]||'30')} zile</b><a class='btn' href='/semnale/${P.k}' style='text-align:center'>Vezi semnalele</a></div>`;
app.get('/semnale',async(q,r)=>{
  const S=await SETS();
  let b=`<h1>Semnale</h1><div class='txt'>${esc(S.sig_intro)}</div>`;
  if(S.sig_enabled!=='1')return r.send(page(q,'Semnale',b+`<p class='mut'>Semnalele sunt oprite momentan.</p>`));
  b+=`<div class='grid' style='width:100%'>${PLANS.map(P=>planCard(S,P)).join('')}</div><p class='mut'>Ai deja abonament? Intră în cont și deschide planul tău.</p>`;
  b+=`<p class='mut'>Chatul de semnale este separat pe fiecare plan: <a href='/semnale/gold'>Semnale Gold</a> · <a href='/semnale/platinum'>Semnale Platinum</a>.</p>`;

  r.send(page(q,'Semnale',b));
});
app.get('/semnale/:plan',async(q,r)=>{
  const P=PLANS.find(x=>x.k===String(q.params.plan));if(!P)return r.sendStatus(404);
  if(q.query.sess&&await verifySess(q))return r.redirect('/semnale/'+P.k+'?platit=1');
  const S=await SETS(),u=q.user;
  const act=!!(u&&(isAdm(u)||UPT(u[P.f])>Date.now()));
  const cv=await couponFor(q.query.cupon,'semnal');
  let b=`<h1>${planName(S,P)}</h1><p class='mut'>${esc(S[P.x]||'')}</p><p class='mut'>Aici primești semnalele. Cum iei intrarea, pas cu pas, înveți în <a href='/cursuri'>cursuri</a>.</p>`;
  if(q.query.platit==='1')b+=`<p class='mut'>Mulțumim! Plata a fost înregistrată — abonamentul se activează în câteva secunde.</p>`;
  if(S.sig_enabled!=='1')return r.send(page(q,'Semnale',b+`<p class='mut'>Semnalele sunt oprite momentan.</p>`));
  if(act){
    b+=`<p class='mut'>Abonament activ până la ${esc(u[P.f])} UTC.</p>`;
    const ss=await qa(`SELECT * FROM signals WHERE plan=? AND published=1 ORDER BY id DESC LIMIT 100`,P.k);
    b+=ss.length?tbl(['Pereche','Direcție','Intrare','SL','Ținte','Stare','Publicat','Rezultat'],ss.map(sigRow)):`<p class='mut'>Niciun semnal publicat încă.</p>`;
  }else{
    b+=buyBox({action:'/semnale/'+P.k+'/cumpara',preview:'/semnale/'+P.k,price:+S[P.p]||0,currency:S.sig_currency||'EUR',cp:cv.cp,err:cv.err,label:'Abonează-te',anon:!u,note:`${esc(S[P.d]||'30')} zile de acces. Te abonezi ca să vezi semnalele pe ${planName(S,P)} imediat ce apar.`});
    if(!u)b+=`<p class='mut'><a href='/login'>Intră în cont</a> sau <a href='/register'>creează cont</a> ca să te abonezi.</p>`;
    b+=`<p class='mut'>Chatul cu semnalele ${esc(S[P.t]||P.k)} se deblochează imediat după abonare.</p>`;
  }
  if(act){
  const ns=await qa(`SELECT * FROM signotes WHERE plan=? ORDER BY id DESC LIMIT 100`,P.k);
  b+=`<h2>${esc(S[P.t]||P.k)} · chat semnale</h2><p class='mut'>Aici rămân permanent semnalele și mesajele pentru ${planName(S,P)}. Doar adminul le publică sau le editează.</p>`;
  if(isAdm(q.user))b+=`<form method=post action='/admin/signotes/${P.k}/adauga' class='f'><textarea name='body' maxlength='4000' placeholder='Scrie un semnal pentru ${planName(S,P)}…' required></textarea><button>Publică semnalul</button></form>`;
  b+=`<div class='grid' style='grid-template-columns:1fr;gap:12px'>${ns.map(n=>`<article class='card'><div class='txt' style='white-space:pre-wrap'>${esc(n.body)}</div><div class='mut' style='margin-top:8px'>${esc(String(n.created_at||'').slice(0,16))}${isAdm(q.user)?` · <a href='/admin/signotes/${n.id}'>editează</a>`:''}</div>${isAdm(q.user)?`<form method=post action='/admin/signotes/${n.id}/sterge' onsubmit='return confirm("Ștergi semnalul?")'><button class='btn'>Șterge</button></form>`:''}</article>`).join('')||`<p class='mut'>Niciun semnal publicat încă.</p>`}</div>`;
  }
  b+=`<p><a class='btn' href='/semnale'>Vezi toate planurile</a></p>`;
  r.send(page(q,'Semnale - '+(S[P.t]||P.k),b));
});
app.post('/semnale/:plan/cumpara',need,async(q,r)=>{
  const P=PLANS.find(x=>x.k===q.params.plan);if(!P)return r.sendStatus(404);
  const S=await SETS();
  const days=Math.max(1,+S[P.d]||30),price=+S[P.p]||0;
  const sq=String((q.body||{}).coupon||'');
  const cv=await couponFor(sq,'semnal');
  if(cv.err)return r.redirect('/semnale/'+P.k+'?cupon='+encodeURIComponent(sq));
  const cp=cv.cp,amount=couponAmount(price,cp),code=cp?cp.code:'';
  if(stripeKey())return stripePay(q,r,{kind:'semnal',id:P.k,plan:P.k,amount,currency:S.sig_currency||'EUR',name:String(S[P.t]||P.k)+' – '+days+' zile',coupon:code,days,okUrl:'/semnale/'+P.k+'?platit=1',cancelUrl:'/semnale/'+P.k});
  if(process.env.NODE_ENV==='production')return r.send(page(q,'Abonament semnale',`<h1>Plata online nu este activă încă</h1><p>Deschide un ticket și îți activăm abonamentul manual în aceeași zi.</p><p><a class='btn' href='/tickete'>Scrie-ne</a></p>`));
  await ins(`INSERT INTO payments(user_id,amount,status,kind,note,coupon) VALUES(?,?,?,?,?,?)`,q.user.id,amount,'test','semnal',P.k,code);
  if(code)await run(`UPDATE coupons SET uses=uses+1 WHERE code=?`,code);
  await run(`UPDATE users SET ${P.f}=? WHERE id=?`,until(q.user[P.f],days),q.user.id);
  r.redirect('/semnale');
});
app.get('/abonament',async(q,r)=>r.redirect('/semnale'));
const chatEmojis='😀 😁 😂 🤣 😊 😍 😘 😎 🤔 😅 👍 👎 👏 🙏 💪 🔥 💯 ✅ 🎯 📈 📉 💰 🚀 ⏰ ⭐ ❤️ ⚡ 🥂 🍀 😉 😮 😢 😡 🤝';
const chatRanks=u=>{
  const b=[];
  if(u.role==='admin')b.push({t:'Admin',c:'#FF5A5F'});
  if(u.sig_platinum_until&&UPT(u.sig_platinum_until)>Date.now())b.push({t:'Semnale Platinum',c:'#CFE3FF'});
  if(u.sig_gold_until&&UPT(u.sig_gold_until)>Date.now())b.push({t:'Semnale Gold',c:'#FFC857'});
  const tt=String(u.titles||'');
  if(/platinum/i.test(tt))b.push({t:'Platinum',c:'#CFE3FF'});
  if(/gold/i.test(tt))b.push({t:'Gold',c:'#FFC857'});
  if(!b.length)b.push({t:'Membru',c:'#D2ABB0'});
  return b;
};
const chatScore=u=>{const r=chatRanks(u).map(b=>b.t);return (r.includes('Admin')?8:0)+(r.includes('Semnale Platinum')?4:0)+(r.includes('Platinum')?2:0)+(r.includes('Semnale Gold')?2:0)+(r.includes('Gold')?1:0)};
app.get('/chat',need,async(q,r)=>{
  const us=await qa(`SELECT u.id,u.name,u.email,u.role,u.sig_gold_until,u.sig_platinum_until,u.muted_until,(SELECT string_agg(c.title,'|') FROM access a JOIN courses c ON c.id=a.course_id WHERE a.user_id=u.id) titles FROM users u ORDER BY u.id`);
  const byId={};us.forEach(u=>byId[u.id]=u);
  const rows=(await qa(`SELECT m.id,m.body,m.created_at,m.user_id FROM messages m WHERE m.deleted=0 ORDER BY m.id DESC LIMIT 200`)).reverse();
  const bubbles=rows.map(m=>{
    const me=m.user_id===q.user.id,u=byId[m.user_id]||{};
    const rk=chatRanks(u)[0];
    return `<div class='cm${me?' me':''}'><div class='cm-name'><b style='color:${rk.c}'>${me?'Tu':esc(u.name||u.email||'Client')}</b><span class='bd' style='color:${rk.c};border-color:${rk.c}'>${rk.t}</span><span class='cm-t'>${esc(String(m.created_at||'').slice(11,16))}</span>${isAdm(q.user)?`<form method='post' action='/admin/chat/${m.id}/sterge' onsubmit='return confirm("Ștergi mesajul?")'><button class='cm-del'>șterge</button></form>`:''}</div><div class='cm-b'>${esc(m.body)}</div></div>`;
  }).join('');
  const list=bubbles||`<p class='cm-empty'>Niciun mesaj încă. Scrie primul!</p>`;
  const sorted=us.slice().sort((a,b)=>chatScore(b)-chatScore(a)||String(a.name||a.email).localeCompare(String(b.name||b.email)));
  const side=sorted.map(u=>{
    const rl=chatRanks(u);
    return `<div class='usr'><span class='udot' style='background:${rl[0].c}'></span><div class='un'><b style='color:${rl[0].c}'>${esc(u.name||u.email||'Client')}</b><div class='ub'>${rl.map(b=>`<span class='bd' style='color:${b.c};border-color:${b.c}'>${b.t}</span>`).join('')}</div></div></div>`;
  }).join('');
  const emo=chatEmojis.split(' ').map(e=>`<button type='button'>${e}</button>`).join('');
  const css=`<style>
.tc{display:grid;grid-template-columns:1fr 270px;max-width:1080px;margin:18px auto;border:1px solid var(--line,#3E1920);border-radius:18px;background:var(--card,#170B0E);overflow:hidden}
.tc-main{display:flex;flex-direction:column;min-width:0}
.tc-head{display:flex;align-items:center;gap:10px;padding:13px 16px;border-bottom:1px solid var(--line,#3E1920);font-weight:600}
.tc-dot{width:9px;height:9px;border-radius:50%;background:#45d483;display:inline-block;box-shadow:0 0 10px #45d483}
.tc-n{margin-left:auto;font-weight:400;font-size:13px;color:var(--muted,#D2ABB0)}
.tc-body{height:56vh;min-height:320px;overflow-y:auto;padding:18px 16px;display:flex;flex-direction:column;gap:12px;background:radial-gradient(1200px 300px at 50% -100px,rgba(255,90,95,.07),transparent)}
.cm{max-width:80%;display:flex;flex-direction:column;align-self:flex-start}
.cm.me{align-self:flex-end;align-items:flex-end}
.cm-name{font-size:12px;color:var(--muted,#D2ABB0);margin:0 6px 5px;display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.cm-t{opacity:.65}
.cm-del{background:none;border:none;color:#FF5A5F;font-size:11px;cursor:pointer;padding:0;opacity:.8}
.cm-b{padding:11px 15px;border-radius:16px 16px 16px 5px;background:var(--bg2,#220B10);border:1px solid var(--line,#3E1920);white-space:pre-wrap;word-break:break-word;line-height:1.45}
.cm.me .cm-b{background:linear-gradient(135deg,#FF5A5F,#FF8A5B);color:#fff;border:none;border-radius:16px 16px 5px 16px}
.cm-empty{text-align:center;color:var(--muted,#D2ABB0);padding:50px 10px}
.bd{font-size:10px;letter-spacing:.4px;text-transform:uppercase;border:1px solid;border-radius:999px;padding:1px 7px;line-height:1.5;white-space:nowrap}
.tc-form{display:flex;gap:8px;align-items:flex-end;padding:12px;border-top:1px solid var(--line,#3E1920);position:relative}
.tc-form textarea{flex:1;margin:0;min-height:46px;max-height:140px;resize:none;border-radius:14px}
.tc-form .send{width:auto;padding:0 22px;height:46px;border-radius:14px}
.tc-emoji{position:relative}
.tc-emoji>button{width:46px;height:46px;font-size:21px;line-height:1;background:transparent;border:1px solid var(--line,#3E1920);border-radius:14px;cursor:pointer;padding:0}
.tc-pop{display:none;position:absolute;bottom:58px;left:0;background:var(--card,#170B0E);border:1px solid var(--line,#3E1920);border-radius:14px;padding:8px;width:272px;flex-wrap:wrap;gap:2px;z-index:20;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.tc-pop.on{display:flex}
.tc-pop button{background:transparent;border:none;font-size:20px;line-height:1;cursor:pointer;width:38px;height:38px;border-radius:9px;padding:0}
.tc-pop button:hover{background:var(--bg2,#220B10)}
.tc-side{border-left:1px solid var(--line,#3E1920);display:flex;flex-direction:column;min-width:0}
.tc-side h4{margin:0;padding:13px 14px;border-bottom:1px solid var(--line,#3E1920);font-size:14px;display:flex}
.tc-side h4 span{margin-left:auto;color:var(--muted,#D2ABB0);font-weight:400}
.tc-users{overflow-y:auto;max-height:56vh;padding:8px}
.usr{display:flex;gap:9px;align-items:flex-start;padding:8px;border-radius:10px}
.usr:hover{background:var(--bg2,#220B10)}
.udot{width:8px;height:8px;border-radius:50%;margin-top:5px;flex:0 0 auto}
.un{min-width:0}
.un b{font-size:13px;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ub{display:flex;gap:4px;flex-wrap:wrap;margin-top:4px}
@media(max-width:820px){.tc{grid-template-columns:1fr}.tc-side{border-left:none;border-top:1px solid var(--line,#3E1920)}.tc-users{max-height:220px}}
</style>`;
  const body=`
${css}
<h1>Chat clienți</h1>
${muted(q.user)?`<p class='err'>Ai chat-ul oprit temporar de admin. Poți citi, dar nu scrie.</p>`:``}
<div class='tc'>
  <div class='tc-main'>
    <div class='tc-head'><span class='tc-dot'></span> Chat general<span class='tc-n'>${rows.length} mesaje</span></div>
    <div class='tc-body' id='tcbody'>${list}</div>
    ${muted(q.user)?``:`<form id='tcform' method='post' action='/chat' class='tc-form'>
      <div class='tc-emoji'><button type='button' id='tcebtn' title='Emoji'>😊</button><div class='tc-pop' id='tcpop'>${emo}</div></div>
      <textarea name='body' id='tcin' maxlength='1000' placeholder='Scrie un mesaj…' required></textarea>
      <button class='send' type='submit'>Trimite</button>
    </form>`}
  </div>
  <aside class='tc-side'>
    <h4>Membri <span>${us.length}</span></h4>
    <div class='tc-users'>${side}</div>
  </aside>
</div>
<script>
(function(){
  var b=document.getElementById('tcbody');if(!b)return;
  b.scrollTop=b.scrollHeight;
  var t=document.getElementById('tcin'),f=document.getElementById('tcform');
  var p=document.getElementById('tcpop'),e=document.getElementById('tcebtn');
  if(e&&p){
    e.addEventListener('click',function(ev){ev.preventDefault();p.classList.toggle('on')});
    Array.prototype.forEach.call(p.querySelectorAll('button'),function(x){
      x.addEventListener('click',function(ev){ev.preventDefault();if(t){t.value+=x.textContent;t.focus()}p.classList.remove('on')});
    });
  }
  if(t&&f){
    t.addEventListener('keydown',function(ev){if(ev.key==='Enter'&&!ev.shiftKey){ev.preventDefault();if(t.value.trim())f.submit()}});
  }
  setInterval(function(){
    if(t&&document.activeElement===t&&t.value)return;
    var near=b.scrollHeight-b.scrollTop-b.clientHeight<120;
    if(near)location.reload();
  },20000);
})();
</script>`;
  r.send(page(q,'Chat',body));
});
app.post('/chat',need,async(q,r)=>{
  if(muted(q.user))return r.redirect('/chat');
  const b=String(q.body.body||'').trim().slice(0,1000);if(b)await ins(`INSERT INTO messages(user_id,body,created_at) VALUES(?,?,?)`,q.user.id,b,ts());
  r.redirect('/chat');
});
app.post('/admin/chat/:id/sterge',adm,async(q,r)=>{await run(`UPDATE messages SET deleted=1,deleted_by=? WHERE id=?`,q.user.id,q.params.id);r.redirect('/admin/chat')});
app.get('/tickete',need,async(q,r)=>{
  const ts1=await qa(`SELECT * FROM tickets WHERE user_id=? ORDER BY id DESC`,q.user.id);
  r.send(page(q,'Tickete',`<h1>Tickete</h1><p class='mut'>Ai o întrebare despre cursuri sau semnale? Scrie-ne aici și îți răspundem în platformă.</p><form method=post action='/tickete' class='f'><input name='subject' maxlength='120' placeholder='Subiect' required><textarea name='body' placeholder='Scrie întrebarea ta…' required></textarea><button>Trimite ticketul</button></form><h2>Ticketele mele</h2>${tbl(['Subiect','Stare','Deschis','Actualizat',''],ts1.map(t=>[`<a href='/tickete/${t.id}'>${esc(t.subject)}</a>`,esc(t.status),esc(String(t.created_at||'').slice(0,16)),esc(String(t.updated_at||'').slice(0,16)),`<a class='btn' href='/tickete/${t.id}'>Deschide</a>`]))}`))});
app.post('/tickete',need,async(q,r)=>{
  const s=String(q.body.subject||'').trim().slice(0,120),b=String(q.body.body||'').trim().slice(0,4000);
  if(!s||!b)return r.redirect('/tickete');
  const now=ts(),id=await ins(`INSERT INTO tickets(user_id,subject,status,created_at,updated_at) VALUES(?,?,?,?,?)`,q.user.id,s,'deschis',now,now);
  await ins(`INSERT INTO ticket_msgs(ticket_id,user_id,body,is_admin,created_at) VALUES(?,?,?,?,?)`,id,q.user.id,b,0,now);
  r.redirect('/tickete/'+id);
});
app.get('/tickete/:id',need,async(q,r)=>{
  const t=await q1(`SELECT * FROM tickets WHERE id=?`,q.params.id);if(!t)return r.sendStatus(404);
  if(t.user_id!==q.user.id&&!isAdm(q.user))return r.sendStatus(403);
  const ms=await qa(`SELECT m.*,u.name,u.email FROM ticket_msgs m LEFT JOIN users u ON u.id=m.user_id WHERE m.ticket_id=? ORDER BY m.id`,t.id);
  r.send(page(q,t.subject,`<h1>${esc(t.subject)}</h1><p class='mut'>Stare: ${esc(t.status)} · deschis ${esc(t.created_at)} UTC</p><div class='grid' style='grid-template-columns:1fr;gap:12px'>${ms.map(m=>`<div class='card' style='padding:16px;${m.is_admin?'border-color:var(--a3)':''}'><p class='mut' style='font-size:14px'>${m.is_admin?'Echipa The Funded Diaries':esc(m.name||m.email||'Client')} · ${esc(String(m.created_at||'').slice(0,16))} UTC</p><div style='white-space:pre-wrap'>${esc(m.body)}</div></div>`).join('')}</div>${t.status==='inchis'?`<p class='mut'>Ticketul este închis și nu se mai poate scrie în el.${isAdm(q.user)?' Redeschide-l din meniul de stare de mai jos.':' Deschide un ticket nou dacă mai ai nevoie.'}</p><p><a class='btn' href='/tickete'>Ticketele mele</a></p>`:`<form method=post action='/tickete/${t.id}' class='f'><textarea name='body' maxlength='4000' placeholder='Scrie un răspuns…' required></textarea><button>Trimite</button></form><form method=post action='/tickete/${t.id}/inchide' onsubmit='return confirm("Închizi ticketul? După închidere nu mai poți scrie în el.")'><button class='btn'>Închide ticketul</button></form>`}${isAdm(q.user)?`<form method=post action='/admin/tickete/${t.id}/stare' class='f row'><select name='status'>${['deschis','in lucru','inchis'].map(s=>`<option ${s===t.status?'selected':''}>${s}</option>`).join('')}</select><button>Schimbă starea</button></form><p><a class='btn' href='/admin/tickete'>Toate ticketele</a></p>`:''}<p><a class='btn' href='${isAdm(q.user)?'/admin/tickete':'/tickete'}'>Înapoi</a></p>`));
});
app.post('/tickete/:id',need,async(q,r)=>{
  const t=await q1(`SELECT * FROM tickets WHERE id=?`,q.params.id);if(!t)return r.sendStatus(404);
  if(t.user_id!==q.user.id&&!isAdm(q.user))return r.sendStatus(403);
  if(t.status==='inchis')return r.redirect((isAdm(q.user)?'/admin/tickete/':'/tickete/')+t.id);
  const b=String(q.body.body||'').trim().slice(0,4000);
  if(b){
    await ins(`INSERT INTO ticket_msgs(ticket_id,user_id,body,is_admin,created_at) VALUES(?,?,?,?,?)`,t.id,q.user.id,b,isAdm(q.user)?1:0,ts());
    await run(`UPDATE tickets SET updated_at=?,status=? WHERE id=?`,ts(),isAdm(q.user)&&t.status==='deschis'?'in lucru':t.status,t.id);
  }
  r.redirect((isAdm(q.user)?'/admin/tickete/':'/tickete/')+t.id);
});
app.post('/tickete/:id/inchide',need,async(q,r)=>{
  const t=await q1(`SELECT * FROM tickets WHERE id=?`,q.params.id);if(!t)return r.sendStatus(404);
  if(t.user_id!==q.user.id&&!isAdm(q.user))return r.sendStatus(403);
  await run(`UPDATE tickets SET status='inchis',updated_at=? WHERE id=?`,ts(),t.id);
  r.redirect((isAdm(q.user)?'/admin/tickete/':'/tickete/')+t.id);
});
const cfields=q=>[String(q.body.title||'').trim(),String(q.body.subtitle||''),slugify(q.body.slug||q.body.title||''),+q.body.price||0,String(q.body.currency||'EUR'),String(q.body.cover_url||''),String(q.body.video_url||''),String(q.body.long_description||''),+q.body.sort_order||0,q.body.published?1:0];
const courseForm=(c,action)=>`<form method=post class='f' style='max-width:760px' action='${action}'><label>Titlu<input name='title' value='${esc(c.title||'')}' required></label><label>Subtitlu<input name='subtitle' value='${esc(c.subtitle||'')}'></label><label>Slug (link)<input name='slug' value='${esc(c.slug||'')}' placeholder='ex: curs-sistem-bitcoin'></label><label>Preț<input name='price' type='number' step='0.01' min='0' value='${esc(c.price||0)}'></label><label>Monedă<input name='currency' value='${esc(c.currency||'EUR')}'></label><label>Copertă (link imagine)<input name='cover_url' value='${esc(c.cover_url||'')}'></label><label>Video prezentare (YouTube sau mp4)<input name='video_url' value='${esc(c.video_url||'')}'></label><label>Descriere lungă<textarea name='long_description' class='big'>${esc(c.long_description||c.description||'')}</textarea></label><label>Ordine<input name='sort_order' type='number' value='${esc(c.sort_order||0)}'></label><label><input type='checkbox' name='published' ${c.published?'checked':''}> Publicat pe site</label><button>Salvează</button></form>`;
const sfields=q=>[String(q.body.plan||'gold'),String(q.body.pair||''),String(q.body.direction||''),String(q.body.entry||''),String(q.body.sl||''),String(q.body.tp1||''),String(q.body.tp2||''),String(q.body.tp3||''),String(q.body.status||'activ'),String(q.body.result||''),String(q.body.note||''),q.body.published?1:0];
const signalForm=(s,action)=>`<form method=post class='f' style='max-width:760px' action='${action}'><label>Plan<select name='plan'><option value='gold' ${s.plan==='gold'?'selected':''}>Dow Jones Gold</option><option value='platinum' ${s.plan==='platinum'?'selected':''}>Dow Jones Platinum</option></select></label><label>Pereche<input name='pair' value='${esc(s.pair||'')}' placeholder='ex: US30'></label><label>Direcție<select name='direction'>${['BUY','SELL'].map(x=>`<option ${x===s.direction?'selected':''}>${x}</option>`).join('')}</select></label><label>Intrare<input name='entry' value='${esc(s.entry||'')}'></label><label>Stop loss<input name='sl' value='${esc(s.sl||'')}'></label><label>Ținta 1<input name='tp1' value='${esc(s.tp1||'')}'></label><label>Ținta 2<input name='tp2' value='${esc(s.tp2||'')}'></label><label>Ținta 3<input name='tp3' value='${esc(s.tp3||'')}'></label><label>Stare<select name='status'>${['activ','inchis','anulat'].map(x=>`<option ${x===s.status?'selected':''}>${x}</option>`).join('')}</select></label><label>Rezultat (ex: +120 pct)<input name='result' value='${esc(s.result||'')}'></label><label>Notă<input name='note' value='${esc(s.note||'')}'></label><label><input type='checkbox' name='published' ${s.published?'checked':''}> Publicat</label><button>Salvează</button></form>`;
app.get('/admin',need,adm,async(q,r)=>{
  const c1=await q1(`SELECT count(*) n FROM users WHERE role<>'admin'`),c2=await q1(`SELECT count(*) n FROM courses`),c3=await q1(`SELECT count(*) n FROM tickets WHERE status<>'inchis'`),c4=await q1(`SELECT count(*) n FROM signals WHERE published=1`),c5=await q1(`SELECT count(*) n FROM messages WHERE deleted=0`),c6=await q1(`SELECT count(*) n FROM users WHERE sub_until IS NOT NULL`);
  r.send(page(q,'Admin',`${anav}<h1>Panou</h1><div class='grid'><div class='card'><p class='mut'>Clienți</p><b class='pr'>${c1.n}</b><a class='btn' href='/admin/clienti'>Vezi clienții</a></div><div class='card'><p class='mut'>Cursuri</p><b class='pr'>${c2.n}</b><a class='btn' href='/admin/cursuri'>Vezi cursurile</a></div><div class='card'><p class='mut'>Tickete deschise</p><b class='pr'>${c3.n}</b><a class='btn' href='/admin/tickete'>Vezi ticketele</a></div><div class='card'><p class='mut'>Semnale publicate</p><b class='pr'>${c4.n}</b><a class='btn' href='/admin/semnale'>Vezi semnalele</a></div><div class='card'><p class='mut'>Mesaje în chat</p><b class='pr'>${c5.n}</b><a class='btn' href='/admin/chat'>Vezi chat-ul</a></div><div class='card'><p class='mut'>Live</p><a class='btn' href='/admin/live'>Setări live</a></div></div>`))});
app.get('/admin/cursuri',need,adm,async(q,r)=>{const cs=await qa(`SELECT * FROM courses ORDER BY sort_order,id`);
  r.send(page(q,'Admin cursuri',`${anav}<h1>Cursuri</h1><p><a class='btn' href='/admin/curs/nou'>Adaugă curs</a></p>${tbl(['Titlu','Slug','Preț','Publicat','Ordine','Acțiuni'],cs.map(c=>[`<a href='/admin/curs/${c.id}'>${esc(c.title)}</a>`,esc(c.slug||'-'),esc(c.price+' '+c.currency),c.published?'da':'nu',c.sort_order||0,`<div style='display:flex;gap:8px;flex-wrap:nowrap'><a class='btn' href='/admin/curs/${c.id}'>Editează</a><form method=post action='/admin/curs/${c.id}/sterge' onsubmit="return confirm('Ștergi acest curs? Se șterg și lecțiile și accesele. Plățile rămân în istoric.')"><button class='btn danger'>Șterge</button></form></div>`]))}`))});
app.get('/admin/curs/nou',need,adm,async(q,r)=>r.send(page(q,'Curs nou',`${anav}<h1>Curs nou</h1>${courseForm({published:1},'/admin/curs/nou')}<p><a class='btn' href='/admin/cursuri'>Înapoi</a></p>`)));
app.post('/admin/curs/nou',need,adm,async(q,r)=>{const f=cfields(q);if(!f[0])return r.redirect('/admin/curs/nou');
  const id=await ins(`INSERT INTO courses(title,subtitle,slug,price,currency,cover_url,video_url,long_description,sort_order,published,description) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,f[0],...f.slice(1),'Curs video și text The Funded Diaries');
  r.redirect('/admin/curs/'+id)});
app.get('/admin/curs/:id',need,adm,async(q,r)=>{
  const c=await q1(`SELECT * FROM courses WHERE id=?`,q.params.id);if(!c)return r.sendStatus(404);
  const ls=await qa(`SELECT id,title,position FROM lessons WHERE course_id=? ORDER BY position,id`,c.id);
  r.send(page(q,'Editează curs',`${anav}<h1>${esc(c.title)}</h1><p><a class='btn' href='/cursuri/${esc(c.slug||c.id)}' target='_blank'>Vezi pagina publică</a></p>${courseForm(c,'/admin/curs/'+c.id)}<form method=post action='/admin/curs/${c.id}/sterge' onsubmit="return confirm('Ștergi acest curs? Se șterg și lecțiile și accesele. Plățile rămân în istoric.')"><button class='btn danger'>Șterge cursul</button></form><h2>Lecții</h2>${tbl(['Titlu','Ordine',''],ls.map(l=>[esc(l.title),l.position,`<a class='btn' href='/admin/lectie/${l.id}'>Editează</a>`]))}<form method=post action='/admin/curs/${c.id}/lectie' class='f row'><input name='title' placeholder='Titlu lecție nouă' required><input name='position' type='number' value='${ls.length+1}' placeholder='Ordine'><button>Adaugă lecția</button></form><h2>Acces</h2><p><a class='btn' href='/admin/clienti'>Oferă acces din Clienți</a></p>`))});
app.post('/admin/curs/:id',need,adm,async(q,r)=>{const f=cfields(q);if(!f[0])return r.redirect('/admin/curs/'+q.params.id);
  await run(`UPDATE courses SET title=?,subtitle=?,slug=?,price=?,currency=?,cover_url=?,video_url=?,long_description=?,sort_order=?,published=? WHERE id=?`,...f,q.params.id);
  r.redirect('/admin/curs/'+q.params.id)});
app.post('/admin/curs/:id/sterge',need,adm,async(q,r)=>{
  const c=await q1(`SELECT id FROM courses WHERE id=?`,q.params.id);
  if(c){
    await run(`DELETE FROM access WHERE course_id=?`,c.id);
    await run(`DELETE FROM lessons WHERE course_id=?`,c.id);
    await run(`DELETE FROM courses WHERE id=?`,c.id);
  }
  r.redirect('/admin/cursuri');
});
app.post('/admin/curs/:id/lectie',need,adm,async(q,r)=>{const t=String(q.body.title||'').trim();if(t)await ins(`INSERT INTO lessons(course_id,position,title,video_url,content) VALUES(?,?,?,?,?)`,q.params.id,+q.body.position||0,t,'','');r.redirect('/admin/curs/'+q.params.id)});
app.get('/admin/lectie/:id',need,adm,async(q,r)=>{
  const l=await q1(`SELECT * FROM lessons WHERE id=?`,q.params.id);if(!l)return r.sendStatus(404);
  const c=await q1(`SELECT * FROM courses WHERE id=?`,l.course_id);
  r.send(page(q,'Editează lecția',`${anav}<h1>${esc(l.title)}</h1><p class='mut'>Curs: ${esc(c&&c.title||'-')}</p><form method=post class='f' style='max-width:900px'><label>Titlu<input name='title' value='${esc(l.title)}' required></label><label>Ordine<input name='position' type='number' value='${l.position||0}'></label><label>Video (YouTube sau mp4)<input name='video_url' value='${esc(l.video_url||'')}'></label><label>Textul lecției<textarea name='content' class='big'>${esc(l.content||'')}</textarea></label><button>Salvează</button></form><form method=post action='/admin/lectie/${l.id}/sterge' onsubmit='return confirm(\\\"Ștergi lecția?\\\")'><button class='btn danger'>Șterge lecția</button></form><p><a class='btn' href='/admin/curs/${l.course_id}'>Înapoi la curs</a></p>`))});
app.post('/admin/lectie/:id',need,adm,async(q,r)=>{const l=await q1(`SELECT * FROM lessons WHERE id=?`,q.params.id);if(!l)return r.sendStatus(404);
  await run(`UPDATE lessons SET title=?,position=?,video_url=?,content=? WHERE id=?`,String(q.body.title||l.title),+q.body.position||0,String(q.body.video_url||''),String(q.body.content||''),l.id);
  r.redirect('/admin/lectie/'+l.id)});
app.post('/admin/lectie/:id/sterge',need,adm,async(q,r)=>{const l=await q1(`SELECT * FROM lessons WHERE id=?`,q.params.id);if(l)await run(`DELETE FROM lessons WHERE id=?`,l.id);r.redirect('/admin/curs/'+(l?l.course_id:''))});
app.get('/admin/semnale',need,adm,async(q,r)=>{
  const S=await SETS(),ss=await qa(`SELECT * FROM signals ORDER BY id DESC LIMIT 200`);
  r.send(page(q,'Admin semnale',`${anav}<h1>Semnale</h1><h2>Setări abonamente</h2><form method=post class='f' style='max-width:760px'><label><input type='checkbox' name='sig_enabled' ${S.sig_enabled==='1'?'checked':''}> Semnalele sunt active pe site</label><label>Text detalii semnale<textarea name='sig_intro' class='big'>${esc(S.sig_intro||'')}</textarea></label><label>Monedă<input name='sig_currency' value='${esc(S.sig_currency||'EUR')}'></label>${PLANS.map(P=>`<label>${esc(S[P.t]||P.k)} — titlu<input name='${P.t}' value='${esc(S[P.t]||'')}'></label><label>${esc(S[P.t]||P.k)} — preț<input name='${P.p}' type='number' step='0.01' min='0' value='${esc(S[P.p]||'0')}'></label><label>${esc(S[P.t]||P.k)} — zile per plată<input name='${P.d}' type='number' min='1' value='${esc(S[P.d]||'30')}'></label><label>${esc(S[P.t]||P.k)} — descriere<input name='${P.x}' value='${esc(S[P.x]||'')}'></label>`).join('')}<button>Salvează setările</button></form><h2>Adaugă semnal</h2>${signalForm({plan:'gold',status:'activ',published:1},'/admin/semnale/nou')}<h2>Toate semnalele (${ss.length})</h2>${tbl(['#','Plan','Pereche','Direcție','Intrare','SL','Ținte','Stare','Publicat',''],ss.map(s=>[s.id,esc(s.plan),esc(s.pair),esc(s.direction),esc(s.entry),esc(s.sl),esc([s.tp1,s.tp2,s.tp3].filter(Boolean).join(' / ')),esc(s.status),s.published?'da':'nu',`<a class='btn' href='/admin/semnale/${s.id}'>Editează</a>`]))}`))});
app.post('/admin/semnale',need,adm,async(q,r)=>{for(const k of ['sig_intro','sig_currency','sig_gold_title','sig_gold_price','sig_gold_days','sig_gold_desc','sig_platinum_title','sig_platinum_price','sig_platinum_days','sig_platinum_desc'])await setS(k,String(q.body[k]||''));await setS('sig_enabled',q.body.sig_enabled?'1':'0');r.redirect('/admin/semnale')});
app.post('/admin/semnale/nou',need,adm,async(q,r)=>{const f=sfields(q);await ins(`INSERT INTO signals(plan,pair,direction,entry,sl,tp1,tp2,tp3,status,result,note,published,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,...f,ts());r.redirect('/admin/semnale')});
app.get('/admin/semnale/:id',need,adm,async(q,r)=>{const s=await q1(`SELECT * FROM signals WHERE id=?`,q.params.id);if(!s)return r.sendStatus(404);
  r.send(page(q,'Editează semnal',`${anav}<h1>Semnal #${s.id}</h1>${signalForm(s,'/admin/semnale/'+s.id)}<form method=post action='/admin/semnale/${s.id}/sterge' onsubmit='return confirm(\\\"Ștergi semnalul?\\\")'><button class='btn danger'>Șterge semnalul</button></form><p><a class='btn' href='/admin/semnale'>Înapoi</a></p>`))});
app.post('/admin/semnale/:id',need,adm,async(q,r)=>{const f=sfields(q);await run(`UPDATE signals SET plan=?,pair=?,direction=?,entry=?,sl=?,tp1=?,tp2=?,tp3=?,status=?,result=?,note=?,published=? WHERE id=?`,...f,q.params.id);r.redirect('/admin/semnale/'+q.params.id)});
app.post('/admin/semnale/:id/sterge',need,adm,async(q,r)=>{await run(`DELETE FROM signals WHERE id=?`,q.params.id);r.redirect('/admin/semnale')});
app.get('/admin/clienti',need,adm,async(q,r)=>{
  const s='%'+String(q.query.q||'').trim()+'%';
  const us=await qa(`SELECT u.*,(SELECT count(*) FROM access a WHERE a.user_id=u.id) cs FROM users u WHERE email ILIKE ? OR name ILIKE ? ORDER BY created_at DESC`,s,s);
  r.send(page(q,'Clienți',`${anav}<h1>Clienți</h1><form class='f row'><input name='q' placeholder='Caută email / nume' value='${esc(q.query.q||'')}'><button>Caută</button></form>${tbl(['Nume','Email','Rol','Înregistrat','Ultimul login (UTC)','IP','Login-uri','Cursuri','Semnale','Stare'],us.map(u=>[`<a href='/admin/client/${u.id}'>${esc(u.name||'-')}</a>`,esc(u.email),u.role,esc(u.created_at),esc(u.last_login||'-'),esc(u.last_ip||'-'),u.login_count,esc(u.cs||'-'),`${sigGold(u)?'G':''}${sigPlat(u)?'P':''}${sigGold(u)||sigPlat(u)?'':'—'}`,u.blocked?'blocat':(muted(u)?'chat oprit':'activ')]))}`))});
app.get('/admin/client/:id',need,adm,async(q,r)=>{
  const u=await q1(`SELECT * FROM users WHERE id=?`,q.params.id);if(!u)return r.sendStatus(404);
  const ac=await qa(`SELECT c.id,c.title,a.granted_at,a.source FROM access a JOIN courses c ON c.id=a.course_id WHERE a.user_id=?`,u.id);
  const all=await qa(`SELECT id,title FROM courses ORDER BY sort_order,id`);
  const lg=await qa(`SELECT * FROM login_log WHERE user_id=? ORDER BY id DESC LIMIT 25`,u.id);
  const tk=await qa(`SELECT id,subject,status,updated_at FROM tickets WHERE user_id=? ORDER BY id DESC`,u.id);
  const b=`/admin/client/${u.id}`;
  const gd=await getS('sig_gold_days'),pd=await getS('sig_platinum_days');
  const sigs=PLANS.map(P=>`<p>${esc(P.k==='gold'?'Dow Jones Gold':'Dow Jones Platinum')}: ${UPT(u[P.f])>Date.now()?'<b style="color:var(--a3)">activ până la '+esc(u[P.f])+' UTC</b>':'inactiv'}</p><div class='row'><form method=post action='${b}/semnal' class='f row'><input type='hidden' name='plan' value='${P.k}'><input name='days' type='number' min='1' value='${esc((P.k==='gold'?gd:pd)||'30')}'><button>Acordă / prelungește</button></form><form method=post action='${b}/semnal' class='f row'><input type='hidden' name='plan' value='${P.k}'><input type='hidden' name='days' value='0'><button class='btn danger'>Revocă</button></form></div>`).join('');
  r.send(page(q,u.email,`${anav}<h1>${esc(u.name||u.email)}</h1><p>${esc(u.email)} · ${u.role} · ${u.blocked?'<b class=err>blocat</b>':'activ'}<br>Ultimul login: ${esc(u.last_login||'-')} UTC · IP: ${esc(u.last_ip||'-')} · Login-uri: ${u.login_count}</p><h2>Semnale</h2>${sigs}<h2>Chat</h2><p>${muted(u)?'Chat oprit până la '+esc(u.muted_until)+' UTC':'Poate scrie în chat'}</p><div class='row'><form method=post action='${b}/muta' class='f row'><input name='days' type='number' min='1' value='1'><button>Aplică oprirea în chat</button></form><form method=post action='${b}/muta'><input type='hidden' name='days' value='0'><button class='btn'>Repornește chat-ul</button></form></div><h2>Acces la cursuri</h2>${tbl(['Curs','De la','Sursă',''],ac.map(a=>[esc(a.title),esc(a.granted_at),esc(a.source),`<form method=post action='${b}/revoca/${a.id}'><button class='btn danger'>Revocă</button></form>`]))}<form method=post action='${b}/acorda' class='f row'><select name='course_id'>${all.map(c=>`<option value='${c.id}'>${esc(c.title)}</option>`).join('')}</select><button>Acordă acces</button></form><h2>Tickete</h2>${tbl(['Subiect','Stare','Actualizat',''],tk.map(t=>[`<a href='/tickete/${t.id}'>${esc(t.subject)}</a>`,esc(t.status),esc(String(t.updated_at||'').slice(0,16)),`<a class='btn' href='/tickete/${t.id}'>Deschide</a>`]))}<h2>Acțiuni</h2><div class='row'><form method=post action='${b}/blocheaza'><button class='btn'>${u.blocked?'Deblochează':'Blochează'}</button></form><form method=post action='${b}/parola' class='f row'><input name='pass' type='password' minlength='8' placeholder='Parolă nouă' required><button>Resetează parola</button></form><form method=post action='${b}/sterge' onsubmit='return confirm(\"Ștergi clientul?\")'><button class='btn danger'>Șterge clientul</button></form></div><h2>Istoric autentificări</h2>${tbl(['Data (UTC)','IP','Browser'],lg.map(l=>[esc(l.at),esc(l.ip),esc(l.ua)]))}`));
});
app.post('/admin/client/:id/acorda',need,adm,async(q,r)=>{await run(`INSERT INTO access(user_id,course_id,source) VALUES(?,?,?) ON CONFLICT DO NOTHING`,q.params.id,q.body.course_id,'manual');r.redirect('/admin/client/'+q.params.id)});
app.post('/admin/client/:id/revoca/:c',need,adm,async(q,r)=>{await run(`DELETE FROM access WHERE user_id=? AND course_id=?`,q.params.id,q.params.c);r.redirect('/admin/client/'+q.params.id)});
app.post('/admin/client/:id/semnal',need,adm,async(q,r)=>{
  const P=PLANS.find(x=>x.k===String(q.body.plan));if(!P)return r.redirect('/admin/client/'+q.params.id);
  const d=+q.body.days||0;
  if(d>0)await run(`UPDATE users SET ${P.f}=? WHERE id=?`,until((await q1(`SELECT ${P.f} v FROM users WHERE id=?`,q.params.id)||{}).v,d),q.params.id);
  else await run(`UPDATE users SET ${P.f}=NULL WHERE id=?`,q.params.id);
  r.redirect('/admin/client/'+q.params.id);
});
app.post('/admin/client/:id/muta',need,adm,async(q,r)=>{
  const d=+q.body.days||0;
  if(d>0)await run(`UPDATE users SET muted_until=? WHERE id=?`,until(q.user.muted_until,d),q.params.id);
  else await run(`UPDATE users SET muted_until=NULL WHERE id=?`,q.params.id);
  r.redirect('/admin/client/'+q.params.id);
});
app.post('/admin/client/:id/blocheaza',need,adm,async(q,r)=>{if(q.params.id!=q.user.id)await run(`UPDATE users SET blocked=1-blocked WHERE id=?`,q.params.id);r.redirect('/admin/client/'+q.params.id)});
app.post('/admin/client/:id/parola',need,adm,async(q,r)=>{if(String(q.body.pass||'').length>=8)await run(`UPDATE users SET pass=? WHERE id=?`,bcrypt.hashSync(q.body.pass,10),q.params.id);r.redirect('/admin/client/'+q.params.id)});
app.post('/admin/client/:id/sterge',need,adm,async(q,r)=>{if(q.params.id!=q.user.id){
  for(const t of ['access','login_log','messages','tickets'])try{await run(`DELETE FROM ${t} WHERE user_id=?`,q.params.id)}catch(e){}
  await run(`DELETE FROM users WHERE id=?`,q.params.id)}r.redirect('/admin/clienti')});
app.get('/admin/chat',need,adm,async(q,r)=>{
  const ms=await qa(`SELECT m.*,u.name,u.email FROM messages m LEFT JOIN users u ON u.id=m.user_id WHERE m.deleted=0 ORDER BY m.id DESC LIMIT 300`);
  r.send(page(q,'Admin chat',`${anav}<h1>Chat clienți</h1><p class='mut'>Poți șterge mesaje și opri chat-ul unui client din pagina lui.</p><form class='f row'><input name='q' placeholder='Caută în chat' value='${esc(q.query.q||'')}'><button>Caută</button></form><div class='grid' style='grid-template-columns:1fr;gap:12px'>${ms.filter(m=>!q.query.q||String(m.body||'').toLowerCase().includes(String(q.query.q).toLowerCase())).map(m=>`<div class='card' style='padding:16px'><p class='mut' style='font-size:14px'><a href='/admin/client/${m.user_id}'>${esc(m.name||m.email||'Client')}</a> · ${esc(String(m.created_at||'').slice(0,16))} UTC</p><div style='white-space:pre-wrap'>${esc(m.body)}</div><form method=post action='/admin/chat/${m.id}/sterge' onsubmit='return confirm(\"Ștergi mesajul?\")'><button class='btn danger'>Șterge</button></form></div>`).join('')||`<p class='mut'>Niciun mesaj.</p>`}</div>`))});
app.get('/admin/tickete',need,adm,async(q,r)=>{
  const st=String(q.query.s||''),ts1=await qa(`SELECT t.*,u.email,u.name FROM tickets t LEFT JOIN users u ON u.id=t.user_id ${st?`WHERE t.status=?`:`WHERE t.status<>'inchis'`} ORDER BY t.updated_at DESC, t.id DESC LIMIT 300`,...(st?[st]:[]));
  r.send(page(q,'Admin tickete',`${anav}<h1>Tickete</h1><div class='row'><a class='btn' href='/admin/tickete'>Deschise</a><a class='btn' href='/admin/tickete?s=toate'>Toate</a><a class='btn' href='/admin/tickete?s=inchis'>Închise</a></div>${tbl(['Subiect','Client','Stare','Deschis','Actualizat',''],ts1.map(t=>[`<a href='/tickete/${t.id}'>${esc(t.subject)}</a>`,`<a href='/admin/client/${t.user_id}'>${esc(t.name||t.email||'-')}</a>`,esc(t.status),esc(String(t.created_at||'').slice(0,16)),esc(String(t.updated_at||'').slice(0,16)),`<a class='btn' href='/tickete/${t.id}'>Deschide</a>`]))}`))});
app.get('/admin/tickete/:id',need,adm,async(q,r)=>r.redirect('/tickete/'+q.params.id));
app.post('/admin/tickete/:id/stare',need,adm,async(q,r)=>{const s=String(q.body.status||'deschis');if(['deschis','in lucru','inchis'].includes(s))await run(`UPDATE tickets SET status=?,updated_at=? WHERE id=?`,s,ts(),q.params.id);r.redirect('/admin/tickete/'+q.params.id)});
app.get('/admin/abonament',need,adm,async(q,r)=>r.redirect('/admin/semnale'));
app.get('/admin/live',need,adm,async(q,r)=>r.send(page(q,'Live admin',`${anav}<h1>Setări Live</h1><form method=post class='f'><label><input type='checkbox' name='is_live' ${await getS('is_live')==='1'?'checked':''}> Suntem LIVE acum</label><input name='live_embed' placeholder='Link embed (YouTube live / Vimeo / alt player)' value='${esc(await getS('live_embed'))}'><input name='live_schedule' placeholder='Program, ex. Luni–Vineri 10:00' value='${esc(await getS('live_schedule'))}'><button>Salvează</button></form>`)));
app.post('/admin/live',need,adm,async(q,r)=>{await setS('is_live',q.body.is_live?'1':'0');await setS('live_embed',q.body.live_embed||'');await setS('live_schedule',q.body.live_schedule||'');r.redirect('/admin/live')});
const mask=s=>String(s||'').replace(/:\/\/([^:\/]+):([^@\/]+)@/,'://$1:***@');
const hint=(m,c)=>{const g=cfg(),a=[];if(g.placeholder)a.push('Șterge parantezele pătrate [ ] din jurul parolei.');if(g.atCount>1)a.push('Parola conține @ — în șir scrie %40 în locul lui.');m=String(m||'')+' '+String(c||'');if(/password authentication failed/i.test(m))a.push('Parola din șir nu e corectă pentru user-ul '+g.user+'.');else if(/tenant\/user.*not found|Tenant or user not found/i.test(m))a.push('Ref-ul sau regiunea din șir nu corespunde proiectului. Ia șirul din Supabase → Connect → Transaction pooler.');else if(/ENOTFOUND|EAI_AGAIN/i.test(m))a.push('Host-ul din șir nu există — verifică regiunea și ref-ul.');else if(/ECONNREFUSED|ETIMEDOUT|timeout/i.test(m))a.push('Folosește pooler-ul (port 6543), nu conexiunea directă (5432).');else if(/certificate|self.signed/i.test(m))a.push('Problemă de certificat SSL.');return a.join(' ')};
const cfg=()=>{const u=process.env.DATABASE_URL||'',o={set:!!u};if(!u)return o;try{const h=u.replace(/^postgres(ql)?:\/\//,''),at=h.lastIndexOf('@'),cred=at>0?h.slice(0,at):'',rest=at>0?h.slice(at+1):h;o.user=(cred.split(':')[0]||'').replace(/[?#].*$/,'');o.host=(rest.split('/')[0]||'');o.placeholder=/\[|\]|YOUR-DATABASE-PASSWORD/i.test(u);o.direct=/^db\.[a-z0-9]+\.supabase\.co/i.test(o.host||'');o.pooler=/pooler\.supabase\.com/i.test(o.host||'');o.atCount=(u.match(/@/g)||[]).length}catch(e){}return o};
app.get('/termeni',(q,r)=>r.send(page(q,'Termeni și condiții',`<h1>Termeni și condiții</h1>
<p class='mut'>Ultima actualizare: ${new Date().getUTCFullYear()}. Prin crearea unui cont și utilizarea platformei The Funded Diaries accepți termenii de mai jos.</p>

<h2>1. Cine suntem</h2>
<p>The Funded Diaries administrează această platformă de educație pentru trading. Ne poți contacta oricând la <a href='mailto:contact@thefundeddiaries.com'>contact@thefundeddiaries.com</a>.</p>

<h2>2. Cont și acces</h2>
<p>Accesul la cursuri, semnale, chat și sesiunile live se face pe baza contului personal. Datele de autentificare sunt confidențiale și nu pot fi transmise altor persoane. Ne rezervăm dreptul de a suspenda conturile care împart accesul, care încalcă regulile comunității sau care încearcă să copieze și să redistribuie materialele.</p>

<h2>3. Cursuri și conținut</h2>
<p>Cursurile (video și text), materialele auxiliare și sesiunile live sunt destinate exclusiv uzului personal al cumpărătorului. Copierea, înregistrarea, redistribuirea sau revânzarea conținutului, integral sau parțial, este interzisă. Accesul la un curs se acordă pe durată nedeterminată, atât timp cât platforma funcționează și contul este activ.</p>

<h2>4. Semnale</h2>
<p>Abonamentele la semnale (Gold și Platinum) oferă acces la ideile de tranzacționare publicate de echipă pe durata abonamentului. Semnalele sunt opinii educaționale, publicate în timp real, și nu reprezintă o recomandare personalizată de investiții. Fiecare utilizator decide singur dacă și cum execută o tranzacție și își asumă integral rezultatul.</p>
<p>Abonamentul se activează după confirmarea plății și expiră la data afișată în cont. Nu se fac restituiri pentru perioadele neutilizate.</p>

<h2 id='refund'>5. Plăți și rambursare</h2>
<p>Prețurile afișate sunt în moneda indicată la fiecare produs și pot fi modificate pentru achizițiile viitoare. Odată ce accesul la un curs digital a fost acordat, produsul este considerat livrat, iar rambursarea nu mai este posibilă, conform legislației privind conținutul digital livrat imediat. Pentru abonamentele la semnale, poți anula reînnoirea oricând, scriind la adresa de contact.</p>

<h2 id='disclaimer'>6. Disclaimer de risc</h2>
<p><b>Tranzacționarea pe piața valutară (Forex), pe indici, criptomonede sau alte instrumente cu efect de levier implică un risc ridicat de pierdere rapidă a capitalului.</b> O parte semnificativă a conturilor retail pierde bani. Conținutul acestei platforme — cursuri, materiale, semnale, sesiuni live, discuții în chat — are caracter strict educațional și informativ.</p>
<p>Nu oferim sfaturi de investiții personalizate, nu gestionăm fonduri și nu garantăm niciun rezultat, profit sau randament. Rezultatele din trecut nu indică rezultate viitoare. Nu tranzacționa cu bani pe care nu îți permiți să îi pierzi și consultă un specialist autorizat înainte de a lua decizii financiare.</p>
<p>The Funded Diaries nu răspunde pentru pierderile rezultate din aplicarea informațiilor prezentate pe platformă.</p>

<h2 id='confidentialitate'>7. Confidențialitate și date personale</h2>
<p>Colectăm datele necesare funcționării contului: nume, adresă de email, parolă criptată, istoricul achizițiilor, mesajele din chat și tickete. Folosim aceste date pentru a-ți oferi accesul la produse, pentru a emite documentele de plată și pentru a te contacta legat de cont.</p>
<p>Nu vindem și nu închiriem datele tale către terți. Datele de plată sunt procesate de procesatorul de plăți și nu sunt stocate pe serverele noastre. Poți solicita ștergerea contului și a datelor asociate scriind la adresa de contact; vom păstra doar informațiile pe care legea ne obligă să le arhivăm.</p>

<h2>8. Reguli de conduită</h2>
<p>Chat-ul și ticketele sunt spații pentru discuții civilizate. Sunt interzise limbajul abuziv, amenințările, spam-ul, reclama la servicii terțe, distribuirea de materiale protejate prin drepturi de autor și tentativele de fraudă. Încălcarea regulilor poate duce la mutarea sau blocarea contului, fără rambursare.</p>

<h2>9. Modificări</h2>
<p>Putem actualiza acești termeni pentru a reflecta schimbări legislative sau de produs. Versiunea valabilă este cea publicată pe această pagină. Continuarea utilizării platformei după o actualizare înseamnă acceptarea noilor termeni.</p>

<h2 id='contact'>10. Contact</h2>
<p>Pentru orice întrebare legată de termeni, facturare, acces sau date personale: <a href='mailto:contact@thefundeddiaries.com'>contact@thefundeddiaries.com</a>. Răspundem în maximum 48 de ore lucrătoare.</p>`)));
app.post('/admin/signotes/:plan/adauga',adm,async(q,r)=>{
  const P=PLANS.find(x=>x.k===String(q.params.plan));if(!P)return r.sendStatus(404);
  const b=String(q.body.body||'').trim().slice(0,4000);
  if(b)await run(`INSERT INTO signotes(body,created_at,plan) VALUES(?,?,?)`,b,ts(),P.k);
  r.redirect('/semnale/'+P.k);
});
app.get('/admin/signotes/:id',adm,async(q,r)=>{
  const n=await q1(`SELECT * FROM signotes WHERE id=?`,q.params.id);
  if(!n)return r.sendStatus(404);
  r.send(page(q,'Editează mesajul',`<h1>Editează mesajul</h1><form method=post class='f'><textarea name='body' maxlength='4000' required>${esc(n.body)}</textarea><button>Salvează</button></form><p class='mut'><a href='/semnale'>Înapoi la semnale</a></p>`));
});
app.post('/admin/signotes/:id',adm,async(q,r)=>{
  const b=String(q.body.body||'').trim().slice(0,4000);
  if(b)await run(`UPDATE signotes SET body=? WHERE id=?`,b,q.params.id);
  const n=await q1(`SELECT plan FROM signotes WHERE id=?`,q.params.id);
  r.redirect('/semnale/'+((n&&n.plan)||'gold'));
});
app.post('/admin/signotes/:id/sterge',adm,async(q,r)=>{
  const n=await q1(`SELECT plan FROM signotes WHERE id=?`,q.params.id);
  await run(`DELETE FROM signotes WHERE id=?`,q.params.id);
  r.redirect('/semnale/'+((n&&n.plan)||'gold'));
});
app.get('/admin/cupoane',need,adm,async(q,r)=>{
  const cs=await qa(`SELECT * FROM coupons ORDER BY id DESC`);
  r.send(page(q,'Cupoane',`${anav}<h1>Cupoane de reducere</h1>${q.query.e?`<p class='err'>${esc(q.query.e)}</p>`:''}<p class='mut'>Codurile se introduc de client la cumpărare, pe pagina cursului sau a abonamentului, iar reducerea se aplică automat la plata Stripe.</p><h2>Cupon nou</h2>${cupForm({active:1},'/admin/cupoane/nou')}<h2>Cupoane existente (${cs.length})</h2>${tbl(['Cod','Tip','Reducere','Se aplică la','Folosit','Expiră','Activ',''],cs.map(c=>[`<b>${esc(c.code)}</b>`,c.kind==='procent'?'procent':'sumă fixă',esc(cupTxt(c)),esc(cupLabel(c.target)),esc((c.uses||0)+' / '+(+c.max_uses>0?c.max_uses:'nelimitat')),esc(c.expires_at||'-'),c.active?'<b style="color:var(--a3)">activ</b>':'nu',`<a class='btn' href='/admin/cupoane/${c.id}'>Editează</a> <form method=post action='/admin/cupoane/${c.id}/sterge' onsubmit='return confirm("Ștergi cuponul?")' style='display:inline'><button class='btn danger'>Șterge</button></form>`]))}`));
});
app.post('/admin/cupoane/nou',need,adm,async(q,r)=>{
  const f=cupfields(q);
  if(!f[0])return r.redirect('/admin/cupoane?e='+encodeURIComponent('Scrie un cod pentru cupon.'));
  if(f[1]==='procent'&&f[2]<1)return r.redirect('/admin/cupoane?e='+encodeURIComponent('Reducerea procentuală trebuie să fie între 1 și 95%.'));
  if(f[1]==='fix'&&f[2]<=0)return r.redirect('/admin/cupoane?e='+encodeURIComponent('Suma fixă trebuie să fie peste 0.'));
  if(await q1(`SELECT 1 x FROM coupons WHERE code=?`,f[0]))return r.redirect('/admin/cupoane?e='+encodeURIComponent('Există deja un cupon cu codul '+f[0]+'.'));
  await ins(`INSERT INTO coupons(code,kind,value,currency,target,max_uses,uses,expires_at,active,created_at) VALUES(?,?,?,?,?,?,0,?,?,?)`,f[0],f[1],f[2],f[3],f[4],f[5],f[6],f[7],ts());
  r.redirect('/admin/cupoane');
});
app.get('/admin/cupoane/:id',need,adm,async(q,r)=>{
  const c=await q1(`SELECT * FROM coupons WHERE id=?`,q.params.id);if(!c)return r.sendStatus(404);
  r.send(page(q,'Editează cupon',`${anav}<h1>Cupon ${esc(c.code)}</h1><p class='mut'>Folosit de ${c.uses||0} ori${+c.max_uses>0?' din '+c.max_uses:''}.</p>${cupForm(c,'/admin/cupoane/'+c.id)}<p><a class='btn' href='/admin/cupoane'>Înapoi</a></p>`));
});
app.post('/admin/cupoane/:id',need,adm,async(q,r)=>{
  const f=cupfields(q);
  if(!f[0])return r.redirect('/admin/cupoane/'+q.params.id);
  if(f[1]==='procent'&&f[2]<1)return r.redirect('/admin/cupoane?e='+encodeURIComponent('Reducerea procentuală trebuie să fie între 1 și 95%.'));
  if(f[1]==='fix'&&f[2]<=0)return r.redirect('/admin/cupoane?e='+encodeURIComponent('Suma fixă trebuie să fie peste 0.'));
  if(await q1(`SELECT 1 x FROM coupons WHERE code=? AND id<>?`,f[0],q.params.id))return r.redirect('/admin/cupoane?e='+encodeURIComponent('Există deja un cupon cu codul '+f[0]+'.'));
  await run(`UPDATE coupons SET code=?,kind=?,value=?,currency=?,target=?,max_uses=?,expires_at=?,active=? WHERE id=?`,...f,q.params.id);
  r.redirect('/admin/cupoane');
});
app.post('/admin/cupoane/:id/sterge',need,adm,async(q,r)=>{await run(`DELETE FROM coupons WHERE id=?`,q.params.id);r.redirect('/admin/cupoane')});
app.get('/health',async(q,r)=>{const o={cfg:cfg(),views:fs.existsSync(path.join(ROOT,'views','landing.html')),css:fs.existsSync(path.join(ROOT,'public','app.css')),db:'ok'};try{await db.ensure();await q1('SELECT 1 x')}catch(e){const hm=String(e&&e.message||e).split('\n')[0];o.db='eroare: '+(e&&e.code?e.code+': ':'')+hm;o.hint=hint(hm,cfg().placeholder?'YOUR-DATABASE-PASSWORD':'')}r.json(o)});
app.use((e,q,r,n)=>{console.error('SERVER ERROR:',e);if(r.headersSent)return n(e);const m=String(e&&e.message||e),info=JSON.stringify({cfg:cfg(),code:(e&&e.code)||'',message:m},null,1);const hh=hint(m,cfg().placeholder?'YOUR-DATABASE-PASSWORD':'');r.status(500).send(page(q,'Eroare',q.query.debug==='0'?'<h1>A aparut o eroare</h1><p>Reincearca in cateva minute.</p>':`<h1>Eroare server</h1>${hh?`<p class=hint style="font-size:19px;color:#ffc857;border-left:4px solid #ffc857;padding:10px 14px;background:#241012;border-radius:8px">${esc(hh)}</p>`:''}<p class=err>${esc(mask(m))}</p><pre class=cfg style="white-space:pre-wrap;font-size:13px;background:#1b0d10;padding:14px;border-radius:10px">${esc(mask(info))}</pre><pre style="white-space:pre-wrap;font-size:11px;opacity:.6">${esc(mask(String(e&&e.stack||e).slice(0,2500)))}</pre>`))});
if(!process.env.VERCEL)app.listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)));
module.exports=app;