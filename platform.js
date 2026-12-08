const express=require('express'),session=require('cookie-session'),bcrypt=require('bcryptjs'),path=require('path'),fs=require('fs'),db=require('./db'),ncrypt=require('crypto');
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
app.use(express.urlencoded({extended:false,limit:'8mb'}));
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
`ALTER TABLE courses ADD COLUMN IF NOT EXISTS coming_soon INTEGER`,
`ALTER TABLE payments ADD COLUMN IF NOT EXISTS kind TEXT`,
`ALTER TABLE payments ADD COLUMN IF NOT EXISTS note TEXT`,
`ALTER TABLE payments ADD COLUMN IF NOT EXISTS coupon TEXT`,
`CREATE TABLE IF NOT EXISTS coupons(id SERIAL PRIMARY KEY,code TEXT UNIQUE,kind TEXT DEFAULT 'procent',value NUMERIC DEFAULT 0,currency TEXT DEFAULT 'EUR',target TEXT DEFAULT 'toate',active INTEGER DEFAULT 1,max_uses INTEGER DEFAULT 0,uses INTEGER DEFAULT 0,expires_at TEXT,created_at TEXT)`,
`CREATE TABLE IF NOT EXISTS signals(id SERIAL PRIMARY KEY,plan TEXT DEFAULT 'gold',pair TEXT,direction TEXT,entry TEXT,sl TEXT,tp1 TEXT,tp2 TEXT,tp3 TEXT,status TEXT DEFAULT 'activ',result TEXT,note TEXT,published INTEGER DEFAULT 1,created_at TEXT)`,
`CREATE TABLE IF NOT EXISTS messages(id SERIAL PRIMARY KEY,user_id INTEGER,body TEXT NOT NULL,created_at TEXT,deleted INTEGER DEFAULT 0,deleted_by INTEGER,parent_id INTEGER)`,
`ALTER TABLE messages ADD COLUMN IF NOT EXISTS parent_id INTEGER`,
`ALTER TABLE messages ADD COLUMN IF NOT EXISTS channel TEXT DEFAULT 'general'`,
`ALTER TABLE messages ADD COLUMN IF NOT EXISTS image TEXT DEFAULT ''`,
`ALTER TABLE messages ADD COLUMN IF NOT EXISTS pinned INTEGER DEFAULT 0`,
`ALTER TABLE messages ADD COLUMN IF NOT EXISTS pinned_at TEXT`,
`UPDATE messages SET channel='general' WHERE channel IS NULL OR channel=''`,
`ALTER TABLE users ADD COLUMN IF NOT EXISTS muted_reason TEXT`,
`CREATE TABLE IF NOT EXISTS media(id SERIAL PRIMARY KEY,name TEXT,mime TEXT,size INTEGER DEFAULT 0,data BYTEA,created_at TEXT)`,
`CREATE TABLE IF NOT EXISTS media_chunks(id SERIAL PRIMARY KEY,media_id INTEGER NOT NULL,pos INTEGER NOT NULL,len INTEGER NOT NULL,data BYTEA)`,
`CREATE UNIQUE INDEX IF NOT EXISTS media_chunks_u ON media_chunks(media_id,pos)`,
`CREATE TABLE IF NOT EXISTS mod_log(id SERIAL PRIMARY KEY,user_id INTEGER,by_id INTEGER,action TEXT,minutes INTEGER,reason TEXT,created_at TEXT)`,
`CREATE TABLE IF NOT EXISTS message_reactions(id SERIAL PRIMARY KEY,message_id INTEGER NOT NULL,user_id INTEGER NOT NULL,emoji TEXT NOT NULL,created_at TEXT,UNIQUE(message_id,user_id,emoji))`,
`ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_url TEXT`,
`CREATE TABLE IF NOT EXISTS signotes(id SERIAL PRIMARY KEY,body TEXT NOT NULL,created_at TEXT)`,
`ALTER TABLE signotes ADD COLUMN IF NOT EXISTS plan TEXT DEFAULT 'gold'`,
`UPDATE signotes SET plan='gold' WHERE plan IS NULL OR plan=''`,
`CREATE TABLE IF NOT EXISTS tickets(id SERIAL PRIMARY KEY,user_id INTEGER,subject TEXT NOT NULL,status TEXT DEFAULT 'deschis',created_at TEXT,updated_at TEXT)`,
`CREATE TABLE IF NOT EXISTS ticket_msgs(id SERIAL PRIMARY KEY,ticket_id INTEGER,user_id INTEGER,body TEXT NOT NULL,is_admin INTEGER DEFAULT 0,created_at TEXT)`,
`CREATE TABLE IF NOT EXISTS password_resets(id SERIAL PRIMARY KEY,user_id INTEGER NOT NULL,token_hash TEXT NOT NULL,expires_at TEXT NOT NULL,used_at TEXT,created_at TEXT)`,
`CREATE INDEX IF NOT EXISTS password_resets_hash ON password_resets(token_hash)`,
`CREATE TABLE IF NOT EXISTS email_log(id SERIAL PRIMARY KEY,user_id INTEGER,from_addr TEXT,to_addr TEXT,subject TEXT,status TEXT,error TEXT,created_at TEXT)`,
`ALTER TABLE signals ENABLE ROW LEVEL SECURITY`,
`ALTER TABLE messages ENABLE ROW LEVEL SECURITY`,
`ALTER TABLE tickets ENABLE ROW LEVEL SECURITY`,
`ALTER TABLE ticket_msgs ENABLE ROW LEVEL SECURITY`];
const SEEDS=[['sig_enabled','1'],['sig_intro','Semnale pe Dow Jones Gold și Dow Jones Platinum, la ora 16:00, respectiv 13:10, ora României. Fiecare semnal are perechea, direcția, intrarea, stop loss-ul și țintele. Le vezi în cont imediat ce le publicăm.'],['sig_gold_title','Dow Jones Gold'],['sig_gold_price','49'],['sig_gold_days','30'],['sig_gold_desc','Semnale Dow Jones Gold, de la ora 16:00, ora României: Buy Stop și Sell Stop, iar când unul se activează, celălalt se șterge. După activare primești încă un ordin stop, pe care îl plasezi din nou.'],['sig_platinum_title','Dow Jones Platinum'],['sig_platinum_price','99'],['sig_platinum_days','30'],['sig_platinum_desc','Semnale Dow Jones Platinum, de la ora 13:10, ora României: Buy Stop și Sell Stop, iar când unul se activează, celălalt se șterge. Ordinul neactivat se plasează din nou, cu un lot de 7 ori mai mare decât lotul ordinului activat.'],['chat_off','0'],['chat_slow','0'],['promo_on','1'],['promo_ribbon','50% REDUCERE'],['promo_kicker','Lansare'],['promo_text','50% reducere la lansare. Folosește codul:'],['promo_code','TFD50'],['promo_link','/cursuri'],['promo_link_label','Vezi cursurile']];
async function migrate(){
  for(const s of DDL)await run(s);
  // mesajele vechi din chatul semnalelor trec în chatul fiecărui plan (o singură dată)
  if(await getS('migr_sig_chat')!=='1'){
    const ad=await q1(`SELECT id FROM users WHERE role='admin' ORDER BY id LIMIT 1`);
    if(ad){
      await run(`INSERT INTO messages(user_id,body,created_at,channel) SELECT ?,body,created_at,'sig-'||plan FROM signotes WHERE plan IN ('gold','platinum') AND body IS NOT NULL AND body<>''`,ad.id);
      await setS('migr_sig_chat','1');
    }
  }
  // cursurile vechi aveau video-ul pe lecții; acum există un singur video pe curs
  await run(`UPDATE courses SET video_url=(SELECT l.video_url FROM lessons l WHERE l.course_id=courses.id AND l.video_url IS NOT NULL AND l.video_url<>'' ORDER BY l.position,l.id LIMIT 1) WHERE (video_url IS NULL OR video_url='') AND EXISTS(SELECT 1 FROM lessons l2 WHERE l2.course_id=courses.id AND l2.video_url IS NOT NULL AND l2.video_url<>'')`);
  for(const [a,b] of [['Curs DowJones Gold','Curs Dow Jones Gold'],['Curs DowJones Platinum','Curs Dow Jones Platinum']])await run(`UPDATE courses SET title=? WHERE title=?`,b,a);
  for(const c of await qa(`SELECT id,title FROM courses WHERE slug IS NULL OR slug=''`))await run(`UPDATE courses SET slug=? WHERE id=?`,slugify(c.title),c.id);
  // canalul "dovezi" devine "profituri"
  await run(`UPDATE messages SET channel='profituri' WHERE channel='dovezi'`);
  // moderarea se mută pe chei separate pentru fiecare chat (generalul vechi era comun cu dovezi)
  for(const f of ['off','slow']){
    const og=await getS('chat_'+f),ng=await getS('chat_'+f+'_general');
    if(og!==''&&ng==='')await setS('chat_'+f+'_general',og);
    const od=await getS('chat_'+f+'_dovezi'),np=await getS('chat_'+f+'_profituri');
    if(od!==''&&np==='')await setS('chat_'+f+'_profituri',od);
  }
  // cursul de Bitcoin e marcat automat "În curând" o singură dată; apoi rămâne cum îl setezi din admin
  await run(`UPDATE courses SET coming_soon=1 WHERE coming_soon IS NULL AND (lower(COALESCE(title,'')||' '||COALESCE(slug,'')) LIKE '%bitcoin%')`);
  for(const [k,v] of SEEDS)await run(`INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT DO NOTHING`,k,v);
  // o singură dată: acordă luna de semnale și celor care au primit manual un curs Gold/Platinum
  if(await getS('sig_manual_grant_v1')!=='1'){
    const rows=await qa(`SELECT a.user_id,c.id cid,c.slug,c.title FROM access a JOIN courses c ON c.id=a.course_id WHERE a.source='manual'`);
    const done=new Set();
    for(const row of rows){const p=coursePlanKey(row);if(!p)continue;const k=row.user_id+':'+p;if(done.has(k))continue;done.add(k);await grantSigOnce(row.user_id,row);}
    await setS('sig_manual_grant_v1','1');
  }
  await run(`UPDATE settings SET value=? WHERE key='sig_intro' AND value=?`,'Semnale pe Dow Jones Gold și Dow Jones Platinum, la ora 16:00, respectiv 13:10, ora României. Fiecare semnal are perechea, direcția, intrarea, stop loss-ul și țintele. Le vezi în cont imediat ce le publicăm.','Semnalele se trimit în timp real pe indicele american Dow Jones, acestea includ entry price, TP și SL.');
  await run(`UPDATE settings SET value=? WHERE key='sig_intro' AND value=?`,'Semnale pe Dow Jones Gold și Dow Jones Platinum, la ora 16:00, respectiv 13:10, ora României. Fiecare semnal are perechea, direcția, intrarea, stop loss-ul și țintele. Le vezi în cont imediat ce le publicăm.','Semnalele se trimit în timp real, pe Dow Jones Gold și Dow Jones Platinum. Fiecare semnal are perechea, direcția, intrarea, stop loss-ul și țintele. Le vezi în cont imediat ce le publicăm.');
  await run(`UPDATE settings SET value=? WHERE key='sig_gold_desc' AND value=?`,'Semnale Dow Jones Gold, de la ora 16:00, ora României: Buy Stop și Sell Stop, iar când unul se activează, celălalt se șterge. După activare primești încă un ordin stop, pe care îl plasezi din nou.','Semnale pe Dow Jones Gold: intrare, stop loss și ținte, la fiecare tranzacție.');
  await run(`UPDATE settings SET value=? WHERE key='sig_platinum_desc' AND value=?`,'Semnale Dow Jones Platinum, de la ora 13:10, ora României: Buy Stop și Sell Stop, iar când unul se activează, celălalt se șterge. Ordinul neactivat se plasează din nou, cu un lot de 7 ori mai mare decât lotul ordinului activat.','Semnale pe Dow Jones Platinum: intrare, stop loss și ținte, la fiecare tranzacție.');
}
let PR=null;
const prep=()=>PR||(PR=(async()=>{await db.ensure();await migrate();})().catch(e=>{PR=null;console.error('Migrare:',e);throw e}));
app.use(async(q,r,n)=>{try{await prep();n()}catch(e){n(e)}});
// cookie de sesiune: fără maxAge, deci browserul îl șterge la închiderea tabului/browserului
const tfdSes=d=>session({name:'tfd_sess2',keys:SECRETS,httpOnly:true,sameSite:'lax',secure:!!d,path:'/',domain:d});
const SES_LOCAL=tfdSes(undefined),SES_MAIN=tfdSes('.thefundeddiaries.com');
// marcaj de tab: fără maxAge, dispare când închizi pagina; dacă lipsește, sesiunea veche e închisă
const tabCookie=(q,r)=>{
  const h=String(q.headers['x-forwarded-host']||q.headers.host||'').toLowerCase();
  const d=/(^|\.)thefundeddiaries\.com$/.test(h)?'.thefundeddiaries.com':undefined;
  r.cookie('tfd_tab','1',{httpOnly:false,sameSite:'lax',secure:!!(q.secure||String(q.headers['x-forwarded-proto']||'').toLowerCase()==='https'),path:'/',domain:d});
};
app.use((q,r,n)=>{const h=String(q.headers['x-forwarded-host']||q.headers.host||'').toLowerCase();return /(^|\.)thefundeddiaries\.com$/.test(h)?SES_MAIN(q,r,n):SES_LOCAL(q,r,n)});
app.use(async(q,r,n)=>{q.user=q.session.uid?await q1(`SELECT * FROM users WHERE id=?`,q.session.uid):null;if(q.user&&q.user.blocked){q.session=null;q.user=null}n()});
const isAdm=u=>!!(u&&u.role==='admin');
const need=(q,r,n)=>q.user?n():r.redirect('/login');
const adm=(q,r,n)=>isAdm(q.user)?n():r.status(403).send('Interzis');
const sigGold=u=>!!(u&&UPT(u.sig_gold_until)>Date.now());
const sigPlat=u=>!!(u&&UPT(u.sig_platinum_until)>Date.now());
const sigOn=u=>!!(u&&(isAdm(u)||sigGold(u)||sigPlat(u)));
/* acces pe planul exact: chatul Gold doar pentru Gold, Platinum doar pentru Platinum */
const sigAccess=(u,k)=>!!u&&(isAdm(u)||(String(k)==='sig-platinum'?sigPlat(u):sigGold(u)));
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
const buyBox=o=>ui.buyBox(o);
const PLANS=[{k:'gold',f:'sig_gold_until',t:'sig_gold_title',p:'sig_gold_price',d:'sig_gold_days',x:'sig_gold_desc'},{k:'platinum',f:'sig_platinum_until',t:'sig_platinum_title',p:'sig_platinum_price',d:'sig_platinum_days',x:'sig_platinum_desc'}];
const grantAccess=async(uid,cid)=>{
  if(!uid||!cid)return false;
  const dup=await q1(`SELECT 1 x FROM access WHERE user_id=? AND course_id=?`,+uid,+cid);
  if(!dup)await run(`INSERT INTO access(user_id,course_id,source) VALUES(?,?,?) ON CONFLICT DO NOTHING`,+uid,+cid,'stripe');
  return true;
};
// cursul Gold/Platinum include o lună de semnale pe planul lui
const grantSigForCourse=async(uid,c)=>{
  const p=coursePlanKey(c);
  if(!p||!uid)return false;
  const u=await q1(`SELECT sig_gold_until,sig_platinum_until FROM users WHERE id=?`,+uid);
  if(!u)return false;
  const f='sig_'+p+'_until';
  await run(`UPDATE users SET ${f}=? WHERE id=?`,until(u[f],30),+uid);
  return true;
};
// acordarea manuală a unui curs dă o lună de semnale doar dacă planul nu e deja activ
const grantSigOnce=async(uid,c)=>{
  const p=coursePlanKey(c);
  if(!p||!uid)return false;
  const u=await q1(`SELECT sig_${p}_until v FROM users WHERE id=?`,+uid);
  if(u&&UPT(u.v)>Date.now())return false;
  return grantSigForCourse(uid,c);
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
      const cc=await q1(`SELECT * FROM courses WHERE id=?`,+m.course_id);
      if(cc)await grantSigForCourse(uid,cc);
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
const embed=u=>{if(!u)return'';u=String(u).trim();if(/^\/media\/\d+$/.test(u))return `<video controls playsinline preload='metadata' src='${esc(u)}'></video>`;const m=String(u).match(/youtube\.com\/watch\?v=([\w-]+)|youtu\.be\/([\w-]+)/);if(m)u='https://www.youtube.com/embed/'+(m[1]||m[2]);if(!/^https?:\/\//.test(u))return'';return /\.(mp4|webm|mov)(\?|$)/i.test(u)?`<video controls controlsList='nodownload' playsinline preload='metadata' src='${esc(u)}'></video>`:`<iframe src='${esc(u)}' allowfullscreen allow='autoplay;fullscreen;picture-in-picture'></iframe>`};
const vids=u=>String(u||'').split(/\s+/).filter(Boolean).map(x=>`<div class='vid'>${embed(x)}</div>`).join('');
const ui=require(path.join(ROOT,'lib','ui'));
const priceTxt=c=>c.price>0?esc(c.price+' '+c.currency):'Gratuit';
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
const page=(q,t,b)=>ui.page({user:q.user||null,isAdmin:isAdm(q.user),path:q.path,title:t,body:b});
const tbl=(h,r)=>`<div class='tw'><table><thead><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')||`<tr><td colspan=${h.length}>Nimic încă</td></tr>`}</tbody></table></div>`;

/* ── email (Resend): expeditoare pe domeniul propriu ───────── */
const mailKey=()=>String(process.env.RESEND_API_KEY||'').trim();
const mailDomain=()=>String(process.env.EMAIL_FROM_DOMAIN||'thefundeddiaries.com').replace(/^@+/,'').toLowerCase();
const mailSenders=()=>{
  const raw=String(process.env.EMAIL_SENDERS||'').split(',').map(x=>x.trim().toLowerCase()).filter(x=>/^[a-z0-9._-]{2,40}$/.test(x));
  return [...new Set(raw.length?raw:['contact','support','risk','cristian'])];
};
const mailName=l=>({contact:'The Funded Diaries',support:'Suport The Funded Diaries',risk:'Risk · The Funded Diaries',cristian:'Cristian · The Funded Diaries'}[l]||'The Funded Diaries');
const mailFrom=l=>mailName(l)+' <'+l+'@'+mailDomain()+'>';
/* sablonul de email: tabel pe 600px, antet inchis cu logo, card alb, buton coral */
const MAIL_SITE='https://www.thefundeddiaries.com';
const MAIL_FONT="-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";
const mailHtml=(text,o)=>{
  o=o||{};
  const f=MAIL_FONT,url=String(o.url||'');
  const pre=String(o.pre||String(text||'').replace(/\s+/g,' ').trim().slice(0,120));
  const paras=String(text||'').split(/\n{2,}/).filter(p=>p.trim()).map(p=>`<p style="margin:0 0 16px;font-family:${f};font-size:15px;line-height:1.75;color:#2B2733">${esc(p).replace(/\n/g,'<br>')}</p>`).join('');
  const kicker=o.kicker?`<p style="margin:0 0 12px;font-family:'Courier New',monospace;font-size:10.5px;letter-spacing:.18em;text-transform:uppercase;color:#B4564F">${esc(o.kicker)}</p>`:'';
  const btn=url?`<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:8px 0 0"><tr><td align="center" bgcolor="#F0555A" style="border-radius:999px"><a href="${esc(url)}" style="display:inline-block;padding:15px 34px;font-family:${f};font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${esc(o.label||'Deschide platforma')}</a></td></tr></table>
<p style="margin:18px 0 0;font-family:${f};font-size:12px;line-height:1.7;color:#9A939E">Dacă butonul nu funcționează, copiază linkul în browser:<br><a href="${esc(url)}" style="color:#C24A4F;text-decoration:none;word-break:break-all">${esc(url)}</a></p>`:'';
  return `<!doctype html><html lang="ro"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(o.subject||'The Funded Diaries')}</title></head>
<body style="margin:0;padding:0;background:#F3F0EC;-webkit-text-size-adjust:100%">
<div style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;color:#F3F0EC">${esc(pre)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#F3F0EC"><tr><td align="center" style="padding:30px 14px 40px">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;border:1px solid #E8E1DA;border-radius:18px;overflow:hidden">
<tr><td bgcolor="#14101A" style="padding:26px 32px;border-bottom:3px solid #F0555A" align="left">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"><tr>
<td align="left"><a href="${MAIL_SITE}" style="text-decoration:none;display:block"><span style="font-family:Georgia,'Times New Roman',serif;font-size:22px;line-height:1.2;color:#ffffff;letter-spacing:.01em">The Funded Diaries</span><span style="display:block;padding-top:6px;font-family:'Courier New',monospace;font-size:9.5px;letter-spacing:.2em;text-transform:uppercase;color:#8F879B">Dow Jones · Educație și semnale</span></a></td>
<td align="right" style="white-space:nowrap"><span style="display:inline-block;padding:7px 13px;border:1px solid #3A3346;border-radius:999px;font-family:'Courier New',monospace;font-size:10px;letter-spacing:.18em;color:#FFC857">TFD</span></td>
</tr></table></td></tr>
<tr><td style="padding:34px 32px 30px">${kicker}${paras}${btn}</td></tr>
<tr><td bgcolor="#FBF8F5" style="padding:22px 32px 26px;border-top:1px solid #EFE9E2">
<p style="margin:0 0 10px;font-family:${f};font-size:12.5px;line-height:1.7;color:#8A8390">${esc(o.footer||'Ai primit acest email de la echipa The Funded Diaries.')}</p>
<p style="margin:0;font-family:${f};font-size:12.5px;line-height:1.7"><a href="${MAIL_SITE}" style="color:#B4564F;text-decoration:none">thefundeddiaries.com</a> <span style="color:#D9D2CA">·</span> <a href="${MAIL_SITE}/cursuri" style="color:#B4564F;text-decoration:none">Cursuri</a> <span style="color:#D9D2CA">·</span> <a href="mailto:contact@${mailDomain()}" style="color:#B4564F;text-decoration:none">contact@${mailDomain()}</a></p>
</td></tr>
</table>
<p style="margin:18px 0 0;font-family:${f};font-size:11px;line-height:1.6;color:#A29A92;text-align:center">© ${new Date().getUTCFullYear()} The Funded Diaries. Toate drepturile rezervate.</p>
</td></tr></table></body></html>`;
};
const mailError=j=>{const e=(j&&(j.error||j))||{};return String((e&&e.message)||(j&&j.message)||'Eroare Resend').replace(/\s+/g,' ').slice(0,240)};
const sendMailBatch=async list=>{
  const key=mailKey();
  if(!key)return list.map(()=>({ok:false,error:'RESEND_API_KEY nu este configurat pe server.'}));
  const out=[];
  for(let i=0;i<list.length;i+=100){
    const chunk=list.slice(i,i+100);
    try{
      const res=await fetch('https://api.resend.com/emails/batch',{method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},body:JSON.stringify(chunk)});
      const j=await res.json().catch(()=>null);
      const data=j&&Array.isArray(j.data)?j.data:null;
      if(!res.ok||!data){const er=mailError(j)||('Resend '+res.status);chunk.forEach(()=>out.push({ok:false,error:er}));continue}
      chunk.forEach((_,idx)=>{const x=data[idx];out.push(x&&x.id?{ok:true,id:x.id}:{ok:false,error:data.length!==chunk.length?'Răspuns incomplet de la Resend.':'Resend nu a returnat id.'})});
    }catch(e){const er=String((e&&e.message)||e).slice(0,200);chunk.forEach(()=>out.push({ok:false,error:er}))}
  }
  return out;
};
const logMail=(uid,from,to,subject,status,error)=>run(`INSERT INTO email_log(user_id,from_addr,to_addr,subject,status,error,created_at) VALUES(?,?,?,?,?,?,?)`,uid,from,to,subject,status,error||'',ts());
const resetHash=t=>ncrypt.createHash('sha256').update(String(t)).digest('hex');
const resetNew=()=>ncrypt.randomBytes(32).toString('hex');
const forgotHits=new Map();
const forgotAllowed=ip=>{
  const k='f:'+ip,a=forgotHits.get(k)||{n:0,t:Date.now()};
  if(Date.now()-a.t>36e5){a.n=0;a.t=Date.now()}
  a.n++;forgotHits.set(k,a);
  return a.n<=6;
};
const authCss='';
const anav=`<div class='sub'><a href='/admin'>Panou</a><a href='/admin/cursuri'>Cursuri</a><a href='/admin/semnale'>Semnale</a><a href='/admin/cupoane'>Cupoane</a><a href='/admin/promo'>Promo</a><a href='/admin/clienti'>Clienți</a><a href='/admin/chat'>Chat</a><a href='/admin/tickete'>Tickete</a><a href='/admin/live'>Live</a></div>`;
const cardHtml=(c,own)=>ui.courseCard({course:c,own});
const getCourse=async p=>/^\d+$/.test(String(p))?await q1(`SELECT * FROM courses WHERE id=?`,p):await q1(`SELECT * FROM courses WHERE slug=?`,String(p));
const att=new Map();
app.get('/forgot',(q,r)=>q.user?r.redirect('/cont'):r.send(page(q,'Am uitat parola',ui.forgotPage({error:q.query.e?String(q.query.e):'',info:q.query.trimis==='1'?'Dacă adresa există în platformă, ai primit un email cu linkul de resetare. Verifică și folderul Spam.':''}))));
app.post('/forgot',async(q,r)=>{
  const e=String(q.body.email||'').trim().toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(e))return r.redirect('/forgot?e='+encodeURIComponent('Scrie adresa de email cu care te-ai înregistrat.'));
  if(!forgotAllowed(q.ip))return r.redirect('/forgot?e='+encodeURIComponent('Prea multe cereri. Încearcă din nou peste o oră.'));
  const u=await q1(`SELECT id,email,name FROM users WHERE email=? AND COALESCE(blocked,0)=0`,e);
  if(u&&mailKey()){
    const tok=resetNew();
    await run(`INSERT INTO password_resets(user_id,token_hash,expires_at,created_at) VALUES(?,?,?,?)`,u.id,resetHash(tok),ts(new Date(Date.now()+36e5)),ts());
    const url=baseUrl(q)+'/reset?token='+tok;
    const text='Salut'+(u.name?', '+u.name:'')+'!\n\nAi cerut resetarea parolei pentru contul tău The Funded Diaries.\nApasă butonul de mai jos și alege o parolă nouă. Linkul este valabil o oră și poate fi folosit o singură dată.\n\nDacă nu ai cerut tu resetarea, ignoră acest email. Parola rămâne neschimbată.';
    const res=await sendMailBatch([{from:mailFrom('contact'),to:[u.email],subject:'Resetarea parolei · The Funded Diaries',text,html:mailHtml(text,{url,label:'Alege parola nouă',kicker:'Securitatea contului',subject:'Resetarea parolei · The Funded Diaries',footer:'Ai primit acest email pentru că ai cerut resetarea parolei contului tău. Dacă nu ai cerut tu, ignoră mesajul.'}),reply_to:'contact@'+mailDomain()}]);
    try{await logMail(u.id,'contact@'+mailDomain(),u.email,'Resetarea parolei',res[0]&&res[0].ok?'trimis':'eroare',res[0]&&res[0].ok?'':(res[0]&&res[0].error)||'')}catch(err){}
  }
  r.redirect('/forgot?trimis=1');
});
app.get('/reset',async(q,r)=>{
  const t=String(q.query.token||'').trim();
  if(!t)return r.redirect('/forgot');
  const row=await q1(`SELECT * FROM password_resets WHERE token_hash=? AND used_at IS NULL ORDER BY id DESC LIMIT 1`,resetHash(t));
  if(!row)return r.send(page(q,'Link invalid',ui.resetPage({expired:true})));
  if(UPT(row.expires_at)<Date.now()){
    await run(`UPDATE password_resets SET used_at=? WHERE id=?`,ts(),row.id);
    return r.send(page(q,'Link expirat',ui.resetPage({expired:true})));
  }
  r.send(page(q,'Parolă nouă',ui.resetPage({token:t})));
});
app.post('/reset',async(q,r)=>{
  const t=String(q.body.token||'').trim(),p1=String(q.body.pass||''),p2=String(q.body.pass2||'');
  const row=await q1(`SELECT * FROM password_resets WHERE token_hash=? AND used_at IS NULL ORDER BY id DESC LIMIT 1`,resetHash(t));
  if(!row||UPT(row.expires_at)<Date.now())return r.send(page(q,'Link expirat',ui.resetPage({expired:true})));
  if(p1.length<8)return r.send(page(q,'Parolă nouă',ui.resetPage({token:t,error:'Parola nouă trebuie să aibă minim 8 caractere.'})));
  if(p1!==p2)return r.send(page(q,'Parolă nouă',ui.resetPage({token:t,error:'Parolele nu coincid. Scrie aceeași parolă în ambele casete.'})));
  await run(`UPDATE users SET pass=? WHERE id=?`,bcrypt.hashSync(p1,10),row.user_id);
  await run(`UPDATE password_resets SET used_at=? WHERE user_id=? AND used_at IS NULL`,ts(),row.user_id);
  if(q.user&&q.user.id===row.user_id)q.session=null;
  r.redirect('/login?reset=1');
});
app.get('/register',async(q,r)=>{
  if(q.user)return r.redirect('/cont');
  r.send(page(q,'Cont nou',ui.registerPage({error:q.query.e?String(q.query.e):''})));
});
app.post('/register',async(q,r)=>{
  if(q.user)return r.redirect('/cont');
  const n=String(q.body.name||'').trim().slice(0,40),sn=String(q.body.surname||'').trim().slice(0,40),co=String(q.body.country||'').trim().slice(0,60);
  const miss=[...(!n?['numele']:[]),...(!sn?['prenumele']:[]),...(!co?['țara']:[])];
  if(miss.length)return r.redirect('/register?e='+encodeURIComponent('Completează '+miss.join(', ')+'.'));
  if(!q.body.terms)return r.redirect('/register?e='+encodeURIComponent('Bifează că accepți termenii și condițiile.'));
  const e=String(q.body.email||'').trim().toLowerCase(),p=String(q.body.pass||'');
  if(!/^\S+@\S+\.\S+$/.test(e)||p.length<8)return r.redirect('/register?e='+encodeURIComponent('Email sau parolă invalide'));
  if(p!==String(q.body.pass2||''))return r.redirect('/register?e='+encodeURIComponent('Parolele nu coincid. Scrie aceeași parolă de două ori.'));
  if(await q1(`SELECT 1 x FROM users WHERE email=?`,e))return r.redirect('/register?e='+encodeURIComponent('Email deja folosit'));
  const id=await ins(`INSERT INTO users(email,name,surname,country,terms_at,pass) VALUES(?,?,?,?,?,?)`,e,(n+' '+sn).slice(0,80),sn,co,ts(),bcrypt.hashSync(p,10));
  // cont nou = client simplu, fara acces la cursuri sau semnale pana la plata
  try{await run(`UPDATE users SET role='client' WHERE id=?`,id)}catch(err){}
  try{await run(`UPDATE users SET sig_gold_until=NULL,sig_platinum_until=NULL WHERE id=?`,id)}catch(err){}
  try{await run(`DELETE FROM access WHERE user_id=?`,id)}catch(err){}
  q.session.uid=id;tabCookie(q,r);r.redirect('/cont');
});
app.get('/login',async(q,r)=>r.send(page(q,'Autentificare',ui.loginPage({error:q.query.e?'Date greșite sau cont blocat':'',ok:q.query.reset==='1'?'Parola a fost schimbată. Intră cu parola nouă.':''}))));
app.post('/login',async(q,r)=>{
  const k=q.ip,a=att.get(k)||{n:0,t:Date.now()};if(Date.now()-a.t>9e5){a.n=0;a.t=Date.now()}
  if(a.n>=8)return r.status(429).send('Prea multe încercări. Reîncearcă peste 15 minute.');
  const u=await q1(`SELECT * FROM users WHERE email=?`,String(q.body.email||'').trim().toLowerCase());
  if(!u||u.blocked||!bcrypt.compareSync(String(q.body.pass||''),u.pass)){a.n++;att.set(k,a);return r.redirect('/login?e=1')}
  q.session.uid=u.id;
  tabCookie(q,r);
  await run(`UPDATE users SET last_login=?,last_ip=?,login_count=login_count+1 WHERE id=?`,ts(),q.ip,u.id);
  await run(`INSERT INTO login_log(user_id,ip,ua) VALUES(?,?,?)`,u.id,q.ip,(q.get('user-agent')||'').slice(0,200));
  r.redirect(isAdm(u)?'/admin':'/cont');
});
app.get('/logout',async(q,r)=>{
  const h=String(q.headers['x-forwarded-host']||q.headers.host||'').toLowerCase();
  const d=/(^|\.)thefundeddiaries\.com$/.test(h)?'.thefundeddiaries.com':undefined;
  q.session=null;
  r.clearCookie('tfd_sess2',{path:'/',domain:d});
  r.clearCookie('tfd_sess',{path:'/',domain:d});
  r.clearCookie('tfd_tab',{path:'/',domain:d});
  r.redirect('/');
});
app.get('/',async(q,r)=>{
  const cs=await qa(`SELECT * FROM courses WHERE published=1 ORDER BY sort_order,id`),S=await SETS();
  const owns=q.user?new Set((await qa(`SELECT course_id FROM access WHERE user_id=?`,q.user.id)).map(x=>x.course_id)):new Set();
  r.send(page(q,'Cursuri Dow Jones',ui.home({courses:cs,owns,S})));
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
app.get('/cursuri',async(q,r)=>{
  const cs=await qa(`SELECT * FROM courses WHERE published=1 ORDER BY sort_order,id`);
  const owns=q.user?new Set((await qa(`SELECT course_id FROM access WHERE user_id=?`,q.user.id)).map(x=>x.course_id)):new Set();
  r.send(page(q,'Cursuri',ui.coursesPage({courses:cs,owns,user:q.user||null})));
});
app.get('/cursuri/:slug',async(q,r)=>{
  const c=await getCourse(q.params.slug);if(!c||(!c.published&&!isAdm(q.user)))return r.sendStatus(404);
  if(q.query.sess&&await verifySess(q))return r.redirect(courseUrl(c));
  const own=await hasCourse(q.user,c.id);
  const cv=await couponFor(q.query.cupon,'curs'),admin=isAdm(q.user);
  let buy='';
  if(own){
    buy=`<a class='btn primary full' href='/curs/${esc(c.slug||c.id)}'>Deschide cursul</a>`;
    if(admin&&c.price>0)buy+=`<p class='mut' style='margin-top:16px;font-size:12.5px'>Previzualizare admin — așa vede un client pagina de cumpărare:</p>`+ui.buyBox({action:'/cumpara/'+c.id,preview:courseUrl(c),price:c.price,currency:c.currency,cp:cv.cp,err:cv.err,label2:'Previzualizare',label:'Cumpără cursul',plan:coursePlanKey(c)});
  }else if(c.coming_soon){
    buy=`<div class='card' style='padding:24px'><span class='soon-tag'><i></i>În curând</span><h3 style='font-size:19px;margin-top:12px'>Cursul se deschide în curând</h3><p class='mut' style='margin-top:8px;font-size:13.5px'>Lucrăm la material. Când îl deschidem, îl găsești aici, cu acces pe viață — iar la fiecare curs primești inclus o lună de semnale.</p><a class='btn ghost full' href='/chat' style='margin-top:16px'>Întreabă în chat</a><a class='btn ghost full' href='/cursuri' style='margin-top:8px'>Vezi celelalte cursuri</a></div>`;
  }else if(c.price>0){
    buy=ui.buyBox({action:'/cumpara/'+c.id,preview:courseUrl(c),price:c.price,currency:c.currency,cp:cv.cp,err:cv.err,label:'Cumpără cursul',plan:coursePlanKey(c)});
  }else{
    buy=`<div class='card' style='padding:22px'><p style='margin:0 0 14px;font-size:13.5px'>Acest curs este gratuit. Deschide-l acum din contul tău.</p><form method='post' action='/acces-gratuit/${c.id}'><button class='btn primary full'>Deschide cursul</button></form></div>`;
  }
  r.send(page(q,c.title,ui.courseDetail({course:c,own,buy,strat:own?stratHtml(c):''})));
});
app.post('/acces-gratuit/:id',need,async(q,r)=>{
  const c=await q1(`SELECT * FROM courses WHERE id=?`,q.params.id);if(!c)return r.sendStatus(404);
  if(c.price>0||c.coming_soon)return r.redirect(courseUrl(c));
  await run(`INSERT INTO access(user_id,course_id,source) VALUES(?,?,?) ON CONFLICT DO NOTHING`,q.user.id,c.id,'gratuit');
  r.redirect('/curs/'+(c.slug||c.id));
});
app.post('/cumpara/:id',need,async(q,r)=>{
  const c=await q1(`SELECT * FROM courses WHERE id=?`,q.params.id);if(!c)return r.sendStatus(404);
  if(c.coming_soon)return r.redirect(courseUrl(c));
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
  await grantSigForCourse(q.user.id,c);
  r.redirect('/curs/'+(c.slug||c.id));
});
app.get('/cont',need,async(q,r)=>{
  if(q.query.sess&&await verifySess(q))return r.redirect('/cont?platit=1');
  const cs=await qa(`SELECT c.* FROM courses c JOIN access a ON a.course_id=c.id WHERE a.user_id=? ORDER BY c.sort_order,c.id`,q.user.id);
  const S=await SETS(),active={};
  PLANS.forEach(P=>{if(isAdm(q.user)||UPT(q.user[P.f])>Date.now())active[P.k]=q.user[P.f]});
  r.send(page(q,'Contul meu',ui.accountPage({user:q.user,courses:cs,S,plans:PLANS,active,paid:q.query.platit==='1',passOk:q.query.parola==='1',passErr:q.query.m?String(q.query.m):''})));
});
app.post('/cont/profil',need,express.urlencoded({extended:false}),async(q,r)=>{
  const name=String(q.body.name||'').trim().slice(0,60);
  let avatar=q.user.avatar_url||null;
  if(q.body.remove_avatar){avatar=null}
  else {
    if(q.body.avatar_url&&String(q.body.avatar_url).trim()){const u=String(q.body.avatar_url).trim();if(/^https?:\/\//i.test(u))avatar=u}
    if(q.body.avatar_data&&String(q.body.avatar_data).startsWith('data:image/')){
      const d=String(q.body.avatar_data);
      if(d.length<=280000)avatar=d;
    }
  }
  await run(`UPDATE users SET name=COALESCE(NULLIF(?,''),name),avatar_url=? WHERE id=?`,name,avatar,q.user.id);
  r.redirect('/cont');
});
app.post('/cont/parola',need,async(q,r)=>{
  const cur=String(q.body.current||''),p1=String(q.body.pass||''),p2=String(q.body.pass2||'');
  if(!bcrypt.compareSync(cur,q.user.pass))return r.redirect('/cont?m='+encodeURIComponent('Parola actuală nu este corectă.'));
  if(p1.length<8)return r.redirect('/cont?m='+encodeURIComponent('Parola nouă trebuie să aibă minim 8 caractere.'));
  if(p1!==p2)return r.redirect('/cont?m='+encodeURIComponent('Parolele noi nu coincid. Scrie aceeași parolă în ambele casete.'));
  await run(`UPDATE users SET pass=? WHERE id=?`,bcrypt.hashSync(p1,10),q.user.id);
  r.redirect('/cont?parola=1');
});
app.get('/curs/:slug',need,async(q,r)=>{
  const c=await getCourse(q.params.slug);if(!c)return r.sendStatus(404);
  if(q.query.sess)await verifySess(q);
  const own=await hasCourse(q.user,c.id);
  if(!own)return r.redirect('/cursuri/'+(c.slug||c.id));
  // doar cine are acces primeste strategia si video-ul
  r.send(page(q,c.title,ui.coursePlayer({course:c,strat:stratHtml(c),video:ui.videoBox(c.video_url,c.title)})));
});
app.get('/live',need,async(q,r)=>{
  const hasAny=await q1(`SELECT 1 x FROM access WHERE user_id=?`,q.user.id);
  if(!isAdm(q.user)&&!sigOn(q.user)&&!hasAny)return r.redirect('/cursuri');
  const on=await getS('is_live')==='1',e=await getS('live_embed'),sch=await getS('live_schedule');
  r.send(page(q,'Live',ui.livePage({on,embed:on&&e?embed(e):'',schedule:sch})));
});
const badge=s=>s==='activ'?`<b style='color:var(--a3)'>ACTIV</b>`:s==='inchis'?`<b class='mut'>ÎNCHIS</b>`:`<b style='color:var(--a1)'>${esc(String(s||'').toUpperCase())}</b>`;
const sigRow=s=>[`<b>${esc(s.pair||'-')}</b>`,esc(s.direction||'-'),esc(s.entry||'-'),esc(s.sl||'-'),esc([s.tp1,s.tp2,s.tp3].filter(Boolean).join(' / ')||'-'),badge(s.status),esc(String(s.created_at||'').slice(0,16)),esc([s.result,s.note].filter(Boolean).join(' · '))];
const planName=(S,P)=>esc(S[P.t]||(P.k==='gold'?'Dow Jones Gold':'Dow Jones Platinum'));
const planCard=(S,P)=>ui.planCard({S,P});
app.get('/semnale',async(q,r)=>{
  const S=await SETS();
  if(S.sig_enabled!=='1')return r.send(page(q,'Semnale',`<header class="ph center" style="padding:80px 0 20px"><div class="wrap"><span class="eyebrow"><i class="dot"></i>Dow Jones · Gold &amp; Platinum</span><h1>Semnale pe Dow Jones. <span class="serif grad">Execuție, nu promisiuni.</span></h1><p class="lede" style="margin-left:auto;margin-right:auto">Semnalele sunt oprite momentan.</p></div></header>`));
  r.send(page(q,'Semnale',ui.signalsPage({S,plans:PLANS,user:q.user||null})));
});
app.get('/semnale/:plan',async(q,r)=>{
  const P=PLANS.find(x=>x.k===String(q.params.plan));if(!P)return r.sendStatus(404);
  if(q.query.sess&&await verifySess(q))return r.redirect('/semnale/'+P.k+'?platit=1');
  const S=await SETS(),u=q.user;
  const act=!!(u&&(isAdm(u)||UPT(u[P.f])>Date.now()));
  const cv=await couponFor(q.query.cupon,'semnal');
  const off=S.sig_enabled!=='1';
  const ch=chatChannel('sig-'+P.k);
  const co=act?await chatData(q,ch):null;
  const cfg=await chatCfg(ch.k);
  const chat=co?ui.chatPage({list:co.list,hash:co.hash,side:co.side,members:co.members,messages:co.count,canWrite:co.canWrite,emo:co.emo,channel:ch,channels:[ch],pinned:co.pinned,isAdmin:isAdm(u),meId:u.id,readOnly:!isAdm(u),notice:cfg.off?'Chatul semnalelor este oprit momentan de echipă. Poți citi mesajele publicate.':(cfg.slow>0?'Mod lent: o reacție la '+cfg.slow+' secunde.':''),readOnlyText:'Aici scrie doar echipa. Tu poți citi semnalele în timp real și poți reacționa la mesaje.',mod:isAdm(u)?{off:cfg.off,slow:cfg.slow,label:'#'+ch.t}:null}):'';
  const buy=(act||off)?'':ui.buyBox({action:'/semnale/'+P.k+'/cumpara',preview:'/semnale/'+P.k,price:+S[P.p]||0,currency:S.sig_currency||'EUR',cp:cv.cp,err:cv.err,label2:'Abonament semnale',label:'Abonează-te',anon:!u,note:((+S[P.d]||30)+' zile de acces. Te abonezi ca să vezi semnalele pe '+(S[P.t]||'Dow Jones Platinum')+' imediat ce apar.')});
  r.send(page(q,'Semnale - '+(S[P.t]||P.k),ui.planDetail({S,P,user:u||null,isAdmin:isAdm(u),active:act,until:u&&u[P.f]?String(u[P.f]):'',chat,buy,disabled:off,paid:q.query.platit==='1'})));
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
/* ── chat: taburi, dovezi, fixare, moderare directă ── */
const CHANNELS=[{k:'general',t:'chat-general',i:'#'},{k:'profituri',t:'profituri',i:'▣'}];
const SIG_CHANNELS=[{k:'sig-gold',t:'Dow Jones Gold',i:'◆'},{k:'sig-platinum',t:'Dow Jones Platinum',i:'◆'}];
const chatChannel=c=>{const k=String(c||'')==='dovezi'?'profituri':String(c||'');return [...CHANNELS,...SIG_CHANNELS].find(x=>x.k===k)||CHANNELS[0]};
const isSigChannel=k=>/^sig-(gold|platinum)$/.test(String(k||''));
/* fiecare chat are setările lui de moderare: general, profituri, Gold, Platinum */
const chatCfgKey=(k,f)=>'chat_'+f+'_'+(k||'general');
const chatCfg=async k=>({off:await getS(chatCfgKey(k,'off'))==='1',slow:Math.max(0,+await getS(chatCfgKey(k,'slow'))||0)});
const saveChatCfg=async(q,ch)=>{
  await setS(chatCfgKey(ch.k,'off'),q.body.chat_off?'1':'0');
  await setS(chatCfgKey(ch.k,'slow'),String(Math.max(0,Math.min(3600,Math.round(+q.body.chat_slow||0)))));
};
const chatBack=ch=>isSigChannel(ch.k)?'/semnale/'+ch.k.slice(4):'/chat?c='+ch.k;
const mediaUrl=u=>/^\/media\/\d+$/.test(String(u||''))?String(u):'';
const h32=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(((h<<5)+h)^s.charCodeAt(i))>>>0;return h.toString(36)};
const chatData=async(q,ch)=>{
  const isAdmin=isAdm(q.user),isSig=isSigChannel(ch.k);
  const us=await qa(`SELECT u.id,u.name,u.email,u.role,u.sig_gold_until,u.sig_platinum_until,u.muted_until,u.muted_reason,u.avatar_url,(SELECT string_agg(c.title,'|') FROM access a JOIN courses c ON c.id=a.course_id WHERE a.user_id=u.id) titles FROM users u ORDER BY u.id`);
  const byId={};us.forEach(u=>byId[u.id]=u);
  // în chatul de semnale apar doar membrii planului respectiv (+ echipa)
  const sideUs=isSig?us.filter(u=>sigAccess(u,ch.k)):us;
  const rows=(await qa(`SELECT m.id,m.body,m.created_at,m.user_id,m.parent_id,m.image,m.pinned FROM messages m WHERE m.deleted=0 AND COALESCE(m.channel,'general')=? ORDER BY m.id DESC LIMIT 200`,ch.k)).reverse();
  const rids=rows.map(m=>m.id);
  const reactions=rids.length?await qa(`SELECT message_id,emoji,user_id FROM message_reactions WHERE message_id IN (${rids.map((_,i)=>'$'+(i+1)).join(',')})`,...rids):[];
  const rxByMsg={};
  reactions.forEach(x=>{rxByMsg[x.message_id]=rxByMsg[x.message_id]||{};const o=rxByMsg[x.message_id][x.emoji]=rxByMsg[x.message_id][x.emoji]||{count:0,mine:false};o.count++;if(x.user_id===q.user.id)o.mine=true;});
  const parentIds=[...new Set(rows.map(m=>m.parent_id).filter(Boolean))];
  const parentRows=parentIds.length?await qa(`SELECT m.id,m.body,m.image,m.user_id,u.name,u.email FROM messages m LEFT JOIN users u ON u.id=m.user_id WHERE m.id IN (${parentIds.map((_,i)=>'$'+(i+1)).join(',')})`,...parentIds):[];
  const parentById={};parentRows.forEach(p=>parentById[p.id]=p);
  const pin=await q1(`SELECT m.id,m.body,m.image,m.user_id,u.name,u.email FROM messages m LEFT JOIN users u ON u.id=m.user_id WHERE m.deleted=0 AND COALESCE(m.channel,'general')=? AND m.pinned=1 ORDER BY m.pinned_at DESC,m.id DESC LIMIT 1`,ch.k);
  const initials=u=>String((u.name||u.email||'C')[0]||'C').toUpperCase();
  const avatarHtml=(u,size=40)=>{const url=u&&u.avatar_url;if(url)return `<img src="${esc(url)}" class="dc-av-img" alt="" width="${size}" height="${size}">`;const c=(u&&chatRanks(u)[0].c)||'#5865F2';return `<div class="dc-av" style="background:${c}">${esc(initials(u||{}))}</div>`;};
  const sorted=sideUs.slice().sort((a,b)=>chatScore(b)-chatScore(a)||String(a.name||a.email).localeCompare(String(b.name||b.email)));
  const side=sorted.map(u=>{
    const rl=chatRanks(u),off=muted(u);
    const av=u.avatar_url?`<img src="${esc(u.avatar_url)}" class="dc-side-av" alt="">`:`<div class="dc-side-av dc-av" style="background:${rl[0].c}">${esc(initials(u))}</div>`;
    const mod=isAdmin?`<button type="button" class="dc-modbtn" data-act="mod" data-uid="${u.id}" data-name="${esc(u.name||u.email||'Client')}" data-muted="${off?1:0}" title="Comenzi de moderare">⋯</button>`:'';
    return `<div class="dc-usr${off?' muted':''}">${av}<div class="dc-un"><b style="color:${rl[0].c}">${esc(u.name||u.email||'Client')}</b><div class="dc-ub">${rl.map(b=>`<span class="bd" style="color:${b.c};border-color:${b.c}">${b.t}</span>`).join('')}${off?'<span class="bd off">Mute</span>':''}</div></div>${mod}</div>`;
  }).join('');
  const emo=chatEmojis.split(' ').map(e=>`<button type='button'>${e}</button>`).join('');
  const pinnedHtml=pin?`<div class="dc-pin"><span class="dc-pin-i">📌</span><div class="dc-pin-t"><b>Mesaj fixat · ${esc(pin.name||pin.email||'Client')}</b><span>${esc(String(pin.body||'').slice(0,140))||(pin.image?'Dovadă foto':'')}</span></div><a class="dc-pin-g" href="#m${pin.id}" data-goto="${pin.id}">Vezi</a></div>`:'';
  let lastAuthor=null,lastTime=0;
  const bubbles=rows.map(m=>{
    const u=byId[m.user_id]||{};
    const me=m.user_id===q.user.id;
    const rk=chatRanks(u)[0];
    const t=UPT(m.created_at);
    const grouped=lastAuthor===m.user_id&&(t-lastTime)<7*60*1000;
    lastAuthor=m.user_id;lastTime=t;
    const parent=m.parent_id?parentById[m.parent_id]:null;
    const rx=rxByMsg[m.id]||{};
    const pills=Object.entries(rx).map(([emoji,d])=>`<button class="rx-pill ${d.mine?'mine':''}" data-msg="${m.id}" data-emoji="${esc(emoji)}">${emoji} <span>${d.count}</span></button>`).join('');
    const reactionsHtml=pills?`<div class="rx-row">${pills}</div>`:'';
    const replyHtml=parent?`<div class="msg-reply" data-goto="${parent.id}" title="Vezi mesajul"><span class="reply-icon">↩</span><span class="reply-name">${esc(parent.name||parent.email||'Client')}</span><span class="reply-body">${esc(String(parent.body||'').slice(0,90))||(parent.image?'Dovadă foto':'')}</span></div>`:'';
    const imgHtml=m.image?`<a class="msg-img" href="${esc(m.image)}" target="_blank" rel="noopener"><img src="${esc(m.image)}" alt="Dovadă foto" loading="lazy"></a>`:'';
    const timeStr=esc(ui.roClock(m.created_at));
    const acts=`<button type="button" class="msg-act" data-act="reply" data-id="${m.id}" title="Răspunde">↩</button><button type="button" class="msg-act" data-act="react" data-id="${m.id}" title="Reacție">😊</button>${isAdmin?`<button type="button" class="msg-act" data-act="pin" data-id="${m.id}" title="${m.pinned?'Anulează fixarea':'Fixează mesajul'}">${m.pinned?'📌':'📍'}</button><button type="button" class="msg-act" data-act="mod" data-uid="${m.user_id}" data-name="${esc(u.name||u.email||'Client')}" data-muted="${muted(u)?1:0}" title="Moderare">⚙</button><button type="button" class="msg-act" data-act="del" data-id="${m.id}" title="Șterge">🗑</button>`:''}`;
    if(grouped){
      return `<div class="msg compact${me?' me':''}${m.pinned?' pinned':''}" data-id="${m.id}" id="m${m.id}">
        <div class="msg-time-hover">${timeStr}</div>
        <div class="msg-content">
          <div class="msg-box">${replyHtml}${imgHtml}${m.body?`<div class="msg-body">${esc(m.body)}</div>`:''}</div>
          ${reactionsHtml}
        </div>
        <div class="msg-actions">${acts}</div>
      </div>`;
    }
    return `<div class="msg${me?' me':''}${m.pinned?' pinned':''}" data-id="${m.id}" id="m${m.id}">
      <div class="msg-av">${avatarHtml(u)}</div>
      <div class="msg-content">
        <div class="msg-head">
          <span class="msg-name" style="color:${rk.c}">${me?'Tu':esc(u.name||u.email||'Client')}</span>
          <span class="bd msg-rank" style="color:${rk.c};border-color:${rk.c}">${rk.t}</span>
          <span class="msg-time">${timeStr}</span>
        </div>
        <div class="msg-box">${replyHtml}${imgHtml}${m.body?`<div class="msg-body">${esc(m.body)}</div>`:''}</div>
        ${reactionsHtml}
      </div>
      <div class="msg-actions">${acts}</div>
    </div>`;
  }).join('');
  const empty=isSig?'Nicio actualizare încă.':ch.k==='profituri'?'Niciun rezultat încă. Încarcă primul screenshot.':'Niciun mesaj încă. Scrie primul!';
  const list=bubbles||`<div class="dc-empty">${empty}</div>`;
  return {list,hash:h32(list),side,pinned:pinnedHtml,emo,members:sideUs.length,count:rows.length,canWrite:!muted(q.user)&&(!isSig||isAdmin),channel:ch.k};
};
const isXhr=q=>q.get('x-partial')==='1'||String(q.query.p||'')==='1';
app.get('/chat',need,async(q,r)=>{
  const ch=chatChannel(q.query.c);
  if(isSigChannel(ch.k)){
    if(!sigAccess(q.user,ch.k))return r.redirect('/semnale');
    if(isXhr(q))return r.json(await chatData(q,ch));
    return r.redirect('/semnale/'+ch.k.slice(4));
  }
  const o=await chatData(q,ch),cfg=await chatCfg(ch.k);
  if(isXhr(q))return r.json(o);
  const notice=cfg.off?'Chatul este oprit momentan de echipă. Poți citi mesajele publicate.':(cfg.slow>0?('Mod lent: un mesaj la '+cfg.slow+' secunde.'):'');
  r.send(page(q,'Chat',ui.chatPage({list:o.list,hash:o.hash,side:o.side,members:o.members,messages:o.count,canWrite:o.canWrite&&!cfg.off,muteUntil:q.user.muted_until||'',emo:o.emo,channel:ch,channels:CHANNELS,pinned:o.pinned,isAdmin:isAdm(q.user),meId:q.user.id,notice,mod:isAdm(q.user)?{off:cfg.off,slow:cfg.slow,label:'#'+ch.t}:null})));
});
app.post('/chat',need,async(q,r)=>{
  const ch=chatChannel(q.body.c),back=isSigChannel(ch.k)?'/semnale/'+ch.k.slice(4):'/chat?c='+ch.k;
  if(isSigChannel(ch.k)&&!isAdm(q.user))return isXhr(q)?r.status(403).json({err:'Aici scrie doar echipa.'}):r.redirect(back);
  const cfg=await chatCfg(ch.k);
  if(cfg.off&&!isAdm(q.user))return isXhr(q)?r.status(403).json({err:'Chatul este oprit momentan de echipă.'}):r.redirect(back);
  if(cfg.slow>0&&!isAdm(q.user)){
    const last=await q1(`SELECT created_at FROM messages WHERE user_id=? AND COALESCE(channel,'general')=? AND deleted=0 ORDER BY id DESC LIMIT 1`,q.user.id,ch.k);
    const wait=last?cfg.slow-Math.floor((Date.now()-UPT(last.created_at))/1000):0;
    if(wait>0)return isXhr(q)?r.status(429).json({err:'Mod lent: poți scrie din nou în '+wait+' '+(wait===1?'secundă':'secunde')+'.'}):r.redirect(back);
  }
  if(muted(q.user))return isXhr(q)?r.status(403).json({err:'Ai chat-ul oprit până la '+(ui.roDT(q.user.muted_until)||'')+' (ora României).'}):r.redirect(back);
  const b=String(q.body.body||'').trim().slice(0,1000);
  const img=mediaUrl(q.body.image);
  const replyTo=+q.body.reply_to||null;
  if(b||img)await ins(`INSERT INTO messages(user_id,body,created_at,parent_id,channel,image) VALUES(?,?,?,?,?,?)`,q.user.id,b,ts(),replyTo,ch.k,img);
  if(isXhr(q))return r.json(await chatData(q,ch));
  r.redirect(back);
});
app.post('/chat/:id/sterge',need,async(q,r)=>{
  const back='/chat?c='+chatChannel(q.body&&q.body.c).k;
  const m=await q1(`SELECT user_id FROM messages WHERE id=?`,q.params.id);
  if(!m)return isXhr(q)?r.status(404).json({err:'Mesajul nu există.'}):r.redirect(back);
  if(m.user_id!==q.user.id&&!isAdm(q.user))return isXhr(q)?r.status(403).json({err:'Nu poți șterge acest mesaj.'}):r.redirect(back);
  await run(`UPDATE messages SET deleted=1,deleted_by=? WHERE id=?`,q.user.id,q.params.id);
  if(isXhr(q))return r.json(await chatData(q,chatChannel(q.body&&q.body.c)));
  r.redirect(back);
});
app.post('/chat/reset',need,adm,async(q,r)=>{
  const ch=chatChannel(q.body&&q.body.c);
  await run(`DELETE FROM message_reactions WHERE message_id IN (SELECT id FROM messages WHERE COALESCE(channel,'general')=?)`,ch.k);
  await run(`UPDATE messages SET deleted=1,deleted_by=?,pinned=0,pinned_at=NULL WHERE COALESCE(channel,'general')=?`,q.user.id,ch.k);
  if(isXhr(q))return r.json(await chatData(q,ch));
  r.redirect(q.body.back==='/admin/chat'?'/admin/chat':chatBack(ch));
});
app.post('/chat/:id/react',need,async(q,r)=>{
  const mid=+q.params.id;
  const emoji=String(q.body.emoji||'').trim().slice(0,8);
  if(!emoji||!mid)return r.sendStatus(400);
  const mrow=await q1(`SELECT channel FROM messages WHERE id=?`,mid);
  if(!mrow)return r.sendStatus(404);
  const ck=chatChannel(mrow.channel).k,rcfg=await chatCfg(ck);
  if(!isAdm(q.user)&&rcfg.off)return r.status(403).json({err:'Chatul este oprit momentan de echipă.'});
  if(!isAdm(q.user)&&rcfg.slow>0){
    const lastR=await q1(`SELECT r.created_at FROM message_reactions r JOIN messages m ON m.id=r.message_id WHERE r.user_id=? AND COALESCE(m.channel,'general')=? ORDER BY r.id DESC LIMIT 1`,q.user.id,ck);
    const waitR=lastR?rcfg.slow-Math.floor((Date.now()-UPT(lastR.created_at))/1000):0;
    if(waitR>0)return r.status(429).json({err:'Mod lent: poți reacționa din nou în '+waitR+' '+(waitR===1?'secundă':'secunde')+'.'});
  }
  const existing=await q1(`SELECT id FROM message_reactions WHERE message_id=? AND user_id=? AND emoji=?`,mid,q.user.id,emoji);
  if(existing)await run(`DELETE FROM message_reactions WHERE id=?`,existing.id);
  else await ins(`INSERT INTO message_reactions(message_id,user_id,emoji,created_at) VALUES(?,?,?,?)`,mid,q.user.id,emoji,ts());
  r.json({ok:true});
});
app.post('/chat/:id/pin',need,adm,async(q,r)=>{
  const back='/chat?c='+chatChannel(q.body.c).k;
  const m=await q1(`SELECT id,channel,pinned FROM messages WHERE id=?`,q.params.id);
  if(m){
    if(m.pinned)await run(`UPDATE messages SET pinned=0,pinned_at=NULL WHERE id=?`,m.id);
    else{
      await run(`UPDATE messages SET pinned=0,pinned_at=NULL WHERE COALESCE(channel,'general')=?`,m.channel||'general');
      await run(`UPDATE messages SET pinned=1,pinned_at=? WHERE id=?`,ts(),m.id);
    }
  }
  if(isXhr(q))return r.json(await chatData(q,chatChannel(q.body.c)));
  r.redirect(back);
});
app.post('/chat/mute/:uid',need,adm,async(q,r)=>{
  const ch0=chatChannel(q.body.c),back='/chat?c='+ch0.k;
  const uid=+q.params.uid,rawMin=String(q.body.minutes==null?'':q.body.minutes).trim().toLowerCase();
  const min=(rawMin===''||rawMin==='0'||rawMin==='unmute')?0:Math.max(1,Math.round(+rawMin||0));
  const fin=async err=>{
    if(isXhr(q)){const o=await chatData(q,ch0);if(err)o.err=err;return r.json(o)}
    return r.redirect(back);
  };
  if(!uid||uid===q.user.id)return fin('Nu poți modera propriul cont.');
  const u=await q1(`SELECT id FROM users WHERE id=?`,uid);
  if(!u)return fin('Clientul nu există.');
  if(min>0){
    await run(`UPDATE users SET muted_until=?,muted_reason=? WHERE id=?`,until(null,min/1440),String(q.body.reason||'').slice(0,160),uid);
    try{await ins(`INSERT INTO mod_log(user_id,by_id,action,minutes,reason,created_at) VALUES(?,?,?,?,?,?)`,uid,q.user.id,'mute',min,String(q.body.reason||'').slice(0,160),ts())}catch(e){}
  }else{
    await run(`UPDATE users SET muted_until=NULL,muted_reason=NULL WHERE id=?`,uid);
    try{await ins(`INSERT INTO mod_log(user_id,by_id,action,minutes,reason,created_at) VALUES(?,?,?,?,?,?)`,uid,q.user.id,'unmute',0,'',ts())}catch(e){}
  }
  return fin();
});
/* un fisier media se vede doar daca ai dreptul pe el: curs cumparat, poza din chat sau avatar */
const mediaIn=async(u,id,tables)=>{
  const want='/media/'+String(id);
  for(const t of tables){
    const rows=await qa(t[0],...t[1]);
    if(rows.some(c=>String(c.video_url||'').split(/\s+/).some(x=>x===want)))return true;
  }
  return false;
};
const canSeeMedia=async(u,id)=>{
  if(!u)return false;
  if(isAdm(u))return true;
  const mid=String(id);
  if(String(u.avatar_url||'').indexOf('/media/'+mid)>=0)return true;
  const msg=await q1(`SELECT channel FROM messages WHERE image=? AND deleted=0 LIMIT 1`,'/media/'+mid);
  if(msg){const k=chatChannel(msg.channel).k;if(!isSigChannel(k)||sigAccess(u,k))return true}
  if(await mediaIn(u,mid,[[`SELECT c.video_url FROM courses c JOIN access a ON a.course_id=c.id WHERE a.user_id=?`,[u.id]]]))return true;
  if(await mediaIn(u,mid,[[`SELECT video_url FROM courses WHERE COALESCE(price,0)=0 AND published=1`,[]]]))return true;
  // copertile de curs nu sunt continut de plata
  if(await mediaIn(u,mid,[[`SELECT cover_url AS video_url FROM courses WHERE published=1`,[]]]))return true;
  return false;
};
const mtOk=m=>/^(image|video)\/[a-z0-9.+-]+$/i.test(String(m||''));
const mimeOfName=f=>{const s=String(f||'');return /\.(mp4|m4v)$/i.test(s)?'video/mp4':/\.webm$/i.test(s)?'video/webm':/\.mov$/i.test(s)?'video/quicktime':/\.jpe?g$/i.test(s)?'image/jpeg':/\.png$/i.test(s)?'image/png':/\.gif$/i.test(s)?'image/gif':/\.webp$/i.test(s)?'image/webp':''};
const sniffMime=b=>{if(!b||b.length<12)return '';const s=b.slice(0,12).toString('latin1');if(s.slice(4,8)==='ftyp')return 'video/mp4';if(b[0]===0x1a&&b[1]===0x45&&b[2]===0xdf&&b[3]===0xa3)return 'video/webm';if(b[0]===0xff&&b[1]===0xd8)return 'image/jpeg';if(b[0]===0x89&&s.slice(1,4)==='PNG')return 'image/png';if(s.slice(0,3)==='GIF')return 'image/gif';if(s.slice(0,4)==='RIFF'&&s.slice(8,12)==='WEBP')return 'image/webp';return ''};
app.get('/media/:id',need,async(q,r)=>{
  const m=await q1(`SELECT id,name,mime,size FROM media WHERE id=?`,q.params.id);
  const size=m?+m.size||0:0;
  if(!m||!size)return r.sendStatus(404);
  if(!(await canSeeMedia(q.user,q.params.id)))return r.sendStatus(403);
  const MAX=6*1024*1024;
  let start=0,end=size-1,code=200;
  const mm=/bytes=(\d*)-(\d*)/.exec(String(q.headers.range||''));
  if(mm){
    start=mm[1]?+mm[1]:0;end=mm[2]?Math.min(+mm[2],size-1):size-1;
    if(start>=size||start>end)return r.status(416).set('Content-Range','bytes */'+size).end();
    code=206;
  }
  if(end-start+1>MAX){end=start+MAX-1;if(code===200)code=206;}
  const count=end-start+1;
  let buf=Buffer.alloc(0);
  const parts=await qa(`SELECT pos,data FROM media_chunks WHERE media_id=? AND pos<=? AND pos+len>? ORDER BY pos`,m.id,end,start);
  if(parts.length){
    const acc=[];
    for(const p of parts){
      const d=Buffer.isBuffer(p.data)?p.data:Buffer.from(p.data||[]);
      const a=Math.max(start,+p.pos),b=Math.min(end,+p.pos+d.length-1);
      if(b>=a)acc.push(d.slice(a-+p.pos,b-+p.pos+1));
    }
    buf=Buffer.concat(acc);
  }else{
    const row=await q1(`SELECT substring(data from ${Math.round(start)+1} for ${count}) d FROM media WHERE id=?`,m.id);
    buf=(row&&row.d)||Buffer.alloc(0);
  }
  if(!buf.length)return r.sendStatus(404);
  const h={'Content-Type':mtOk(m.mime)?m.mime:(mimeOfName(m.name)||'application/octet-stream'),'Content-Length':String(buf.length),'Accept-Ranges':'bytes','Cache-Control':'private,max-age=86400'};
  if(code===206)h['Content-Range']='bytes '+start+'-'+(start+buf.length-1)+'/'+size;
  r.status(code).set(h).send(buf);
});
app.post('/upload',need,express.raw({type:'*/*',limit:'6mb'}),async(q,r)=>{
  const body=Buffer.isBuffer(q.body)?q.body:Buffer.alloc(0);
  if(!body.length)return r.status(400).json({err:'Fișier gol'});
  const want=String(q.query.mime||'').toLowerCase().slice(0,80);
  const rawName=String(q.query.name||'file').slice(0,120);
  const byExt=mimeOfName(rawName);
  let id=+q.query.id||0,rec=null;
  if(id){
    rec=await q1(`SELECT mime,size FROM media WHERE id=?`,id);
    if(!rec)return r.status(404).json({err:'Fișierul nu există'});
    if((+rec.size||0)>400*1024*1024)return r.status(413).json({err:'Fișierul e prea mare (max 400 MB)'});
  }
  let mime=String((rec&&rec.mime)||'').toLowerCase();
  if(!mtOk(mime))mime=want;
  if(!mtOk(mime))mime=byExt||sniffMime(body);
  if(!mtOk(mime))return r.status(400).json({err:'Sunt permise doar poze și video (tip primit: '+(mime||'necunoscut')+')'});
  if(/^video\//.test(mime)&&!isAdm(q.user))return r.status(403).json({err:'Doar adminul încarcă video'});
  if(!id){
    id=await ins(`INSERT INTO media(name,mime,size,created_at) VALUES(?,?,?,?)`,rawName,mime,0,ts());
  }else if(rec&&String(rec.mime||'')!==mime){
    await run(`UPDATE media SET mime=? WHERE id=?`,mime,id);
  }
  let pos=(q.query.off==null||q.query.off==='')?(+((rec&&rec.size)||0)):Math.round(+q.query.off||0);
  if(!(pos>=0))pos=0;
  if(pos>400*1024*1024)return r.status(413).json({err:'Fișierul e prea mare (max 400 MB)'});
  await run(`INSERT INTO media_chunks(media_id,pos,len,data) VALUES(?,?,?,?) ON CONFLICT(media_id,pos) DO UPDATE SET data=excluded.data,len=excluded.len`,id,pos,body.length,body);
  await run(`UPDATE media SET size=(SELECT COALESCE(MAX(pos+len),0) FROM media_chunks WHERE media_id=?) WHERE id=?`,id,id);
  r.json({id,size:body.length,off:pos});
});
app.post('/admin/chat/:id/sterge',adm,async(q,r)=>{await run(`UPDATE messages SET deleted=1,deleted_by=? WHERE id=?`,q.user.id,q.params.id);r.redirect('/admin/chat')});
app.get('/tickete',need,async(q,r)=>{
  const ts1=await qa(`SELECT * FROM tickets WHERE user_id=? ORDER BY id DESC`,q.user.id);
  r.send(page(q,'Tickete',ui.ticketsPage({tickets:ts1})));
});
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
  r.send(page(q,t.subject,ui.ticketPage({ticket:t,msgs:ms,isAdmin:isAdm(q.user)})));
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
const cfields=q=>[String(q.body.title||'').trim(),String(q.body.subtitle||''),slugify(q.body.slug||q.body.title||''),+q.body.price||0,String(q.body.currency||'EUR'),String(q.body.cover_url||''),String(q.body.video_url||''),String(q.body.long_description||''),+q.body.sort_order||0,q.body.published?1:0,q.body.coming_soon?1:0];
const courseForm=(c,action)=>`<form method=post class='f' style='max-width:760px' action='${action}'><label>Titlu<input name='title' value='${esc(c.title||'')}' required></label><label>Subtitlu<input name='subtitle' value='${esc(c.subtitle||'')}'></label><label>Slug (link)<input name='slug' value='${esc(c.slug||'')}' placeholder='ex: curs-sistem-bitcoin'></label><label>Preț<input name='price' type='number' step='0.01' min='0' value='${esc(c.price||0)}'></label><label>Monedă<input name='currency' value='${esc(c.currency||'EUR')}'></label><label>Copertă (link imagine)<input name='cover_url' value='${esc(c.cover_url||'')}'></label><label>Video prezentare (YouTube sau mp4)<input name='video_url' value='${esc(c.video_url||'')}'></label><label>Descriere lungă<textarea name='long_description' class='big'>${esc(c.long_description||c.description||'')}</textarea></label><label>Ordine<input name='sort_order' type='number' value='${esc(c.sort_order||0)}'></label><label><input type='checkbox' name='published' ${c.published?'checked':''}> Publicat pe site</label><button>Salvează</button></form>`;
app.get('/admin',need,adm,async(q,r)=>{
  const [c1,c2,c3,c4,c5]=await Promise.all([
    q1(`SELECT count(*) n FROM users WHERE role<>'admin'`),
    q1(`SELECT count(*) n FROM courses`),
    q1(`SELECT count(*) n FROM tickets WHERE status<>'inchis'`),
    q1(`SELECT count(*) n FROM messages WHERE deleted=0 AND COALESCE(channel,'general') IN ('sig-gold','sig-platinum')`),
    q1(`SELECT count(*) n FROM messages WHERE deleted=0`)
  ]);
  const tk=await qa(`SELECT t.id,t.subject,t.status,t.updated_at,u.email,u.name FROM tickets t LEFT JOIN users u ON u.id=t.user_id WHERE t.status<>'inchis' ORDER BY t.updated_at DESC,t.id DESC LIMIT 5`);
  r.send(page(q,'Admin',ui.adminDash({
    kpi:[
      {label:'Clienți',value:c1.n,href:'/admin/clienti'},
      {label:'Cursuri',value:c2.n,href:'/admin/cursuri'},
      {label:'Tickete deschise',value:c3.n,href:'/admin/tickete'},
      {label:'Mesaje semnale',value:c4.n,href:'/admin/semnale'},
      {label:'Mesaje în chat',value:c5.n,href:'/admin/chat'}
    ],
    quick:[
      {t:'Adaugă curs',href:'/admin/curs/nou',i:'▤'},
      {t:'Trimite email',href:'/admin/email',i:'✉'},
      {t:'Chat semnale',href:'/admin/semnale',i:'⟠'},
      {t:'Cupon nou',href:'/admin/cupoane',i:'%'},
      {t:'Clienți și acces',href:'/admin/clienti',i:'◎'},
      {t:'Moderează chat',href:'/admin/chat',i:'#'},
      {t:'Setări live',href:'/admin/live',i:'●'}
    ],
    tickets:tk
  })));
});
app.get('/admin/cursuri',need,adm,async(q,r)=>{
  const cs=await qa(`SELECT * FROM courses ORDER BY sort_order,id`);
  r.send(page(q,'Admin cursuri',ui.adminCourses({courses:cs})));
});
app.get('/admin/curs/nou',need,adm,async(q,r)=>{
  r.send(page(q,'Curs nou',ui.adminCourseEdit({course:{published:1},action:'/admin/curs/nou'})));
});
app.post('/admin/curs/nou',need,adm,async(q,r)=>{const f=cfields(q);if(!f[0])return r.redirect('/admin/curs/nou');
  const id=await ins(`INSERT INTO courses(title,subtitle,slug,price,currency,cover_url,video_url,long_description,sort_order,published,coming_soon,description) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`,f[0],...f.slice(1),'Curs video și text The Funded Diaries');
  r.redirect('/admin/curs/'+id)});
app.get('/admin/curs/:id',need,adm,async(q,r)=>{
  const c=await q1(`SELECT * FROM courses WHERE id=?`,q.params.id);if(!c)return r.sendStatus(404);
  r.send(page(q,'Editează curs',ui.adminCourseEdit({course:c})));
});
app.post('/admin/curs/:id',need,adm,async(q,r)=>{const f=cfields(q);if(!f[0])return r.redirect('/admin/curs/'+q.params.id);
  await run(`UPDATE courses SET title=?,subtitle=?,slug=?,price=?,currency=?,cover_url=?,video_url=?,long_description=?,sort_order=?,published=?,coming_soon=? WHERE id=?`,...f,q.params.id);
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
app.get('/admin/semnale',need,adm,async(q,r)=>{
  const S=await SETS();
  r.send(page(q,'Admin semnale',ui.adminSignals({S,plans:PLANS})));
});
app.post('/admin/semnale',need,adm,async(q,r)=>{for(const k of ['sig_intro','sig_currency','sig_gold_title','sig_gold_price','sig_gold_days','sig_gold_desc','sig_platinum_title','sig_platinum_price','sig_platinum_days','sig_platinum_desc'])await setS(k,String(q.body[k]||''));await setS('sig_enabled',q.body.sig_enabled?'1':'0');r.redirect('/admin/semnale')});

app.get('/admin/clienti',need,adm,async(q,r)=>{
  const s='%'+String(q.query.q||'').trim()+'%';
  const us=await qa(`SELECT u.*,(SELECT count(*) FROM access a WHERE a.user_id=u.id) cs FROM users u WHERE email ILIKE ? OR name ILIKE ? ORDER BY created_at DESC`,s,s);
  const now=Date.now();
  us.forEach(u=>{u.courses=u.cs;u.gold=UPT(u.sig_gold_until)>now;u.plat=UPT(u.sig_platinum_until)>now;u.chatOff=muted(u)});
  r.send(page(q,'Clienți',ui.adminClients({q:q.query.q||'',users:us})));
});
app.get('/admin/client/:id',need,adm,async(q,r)=>{
  const u=await q1(`SELECT * FROM users WHERE id=?`,q.params.id);if(!u)return r.sendStatus(404);
  const ac=await qa(`SELECT c.id,c.title,a.granted_at,a.source FROM access a JOIN courses c ON c.id=a.course_id WHERE a.user_id=?`,u.id);
  const all=await qa(`SELECT id,title FROM courses ORDER BY sort_order,id`);
  const lg=await qa(`SELECT * FROM login_log WHERE user_id=? ORDER BY id DESC LIMIT 25`,u.id);
  const tk=await qa(`SELECT id,subject,status,updated_at FROM tickets WHERE user_id=? ORDER BY id DESC`,u.id);
  r.send(page(q,u.email,ui.adminClient({u,accesses:ac,courses:all,logins:lg,tickets:tk,plans:PLANS,goldDays:await getS('sig_gold_days'),platDays:await getS('sig_platinum_days')})));
});
app.post('/admin/client/:id/acorda',need,adm,async(q,r)=>{
  const c=await q1(`SELECT * FROM courses WHERE id=?`,q.body.course_id);
  await run(`INSERT INTO access(user_id,course_id,source) VALUES(?,?,?) ON CONFLICT DO NOTHING`,q.params.id,q.body.course_id,'manual');
  // cursul Gold/Platinum include o lună de semnale și la acordarea manuală
  if(c)await grantSigOnce(q.params.id,c);
  r.redirect('/admin/client/'+q.params.id)
});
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
app.post('/admin/client/:id/nume',need,adm,async(q,r)=>{
  const n=String(q.body.name||'').trim().replace(/\s+/g,' ').slice(0,80);
  if(n)await run(`UPDATE users SET name=? WHERE id=?`,n,q.params.id);
  r.redirect('/admin/client/'+q.params.id);
});
app.post('/admin/client/:id/parola',need,adm,async(q,r)=>{if(String(q.body.pass||'').length>=8)await run(`UPDATE users SET pass=? WHERE id=?`,bcrypt.hashSync(q.body.pass,10),q.params.id);r.redirect('/admin/client/'+q.params.id)});
app.post('/admin/client/:id/sterge',need,adm,async(q,r)=>{if(q.params.id!=q.user.id){
  for(const t of ['access','login_log','messages','tickets'])try{await run(`DELETE FROM ${t} WHERE user_id=?`,q.params.id)}catch(e){}
  await run(`DELETE FROM users WHERE id=?`,q.params.id)}r.redirect('/admin/clienti')});
app.get('/admin/chat',need,adm,async(q,r)=>{
  const ms=await qa(`SELECT m.*,u.name,u.email FROM messages m LEFT JOIN users u ON u.id=m.user_id WHERE m.deleted=0 AND COALESCE(m.channel,'general') IN ('general','profituri') ORDER BY m.id DESC LIMIT 300`);
  const chats=[];
  for(const ch of [...CHANNELS,...SIG_CHANNELS]){const cfg=await chatCfg(ch.k);chats.push({k:ch.k,t:ch.t,off:cfg.off,slow:cfg.slow});}
  r.send(page(q,'Admin chat',ui.adminChat({rows:ms,q:q.query.q||'',chats})));
});
app.post('/chat/setari',need,adm,async(q,r)=>{
  const ch=chatChannel(q.body.c);
  await saveChatCfg(q,ch);
  r.redirect(chatBack(ch));
});
app.post('/admin/chat/setari',need,adm,async(q,r)=>{
  const ch=chatChannel(q.body.c||'general');
  await saveChatCfg(q,ch);
  r.redirect(isSigChannel(ch.k)?chatBack(ch):'/admin/chat');
});
app.get('/admin/tickete',need,adm,async(q,r)=>{
  const st=String(q.query.s||''),ts1=await qa(`SELECT t.*,u.email,u.name FROM tickets t LEFT JOIN users u ON u.id=t.user_id ${st?`WHERE t.status=?`:`WHERE t.status<>'inchis'`} ORDER BY t.updated_at DESC, t.id DESC LIMIT 300`,...(st?[st]:[]));
  r.send(page(q,'Admin tickete',ui.adminTickets({filter:st,rows:ts1})));
});
app.get('/admin/tickete/:id',need,adm,async(q,r)=>r.redirect('/tickete/'+q.params.id));
app.post('/admin/tickete/:id/stare',need,adm,async(q,r)=>{const s=String(q.body.status||'deschis');if(['deschis','in lucru','inchis'].includes(s))await run(`UPDATE tickets SET status=?,updated_at=? WHERE id=?`,s,ts(),q.params.id);r.redirect('/admin/tickete/'+q.params.id)});
app.get('/admin/abonament',need,adm,async(q,r)=>r.redirect('/admin/semnale'));
app.get('/admin/live',need,adm,async(q,r)=>{
  r.send(page(q,'Live admin',ui.adminLive({on:await getS('is_live')==='1',embed:await getS('live_embed'),schedule:await getS('live_schedule')})));
});
app.post('/admin/live',need,adm,async(q,r)=>{await setS('is_live',q.body.is_live?'1':'0');await setS('live_embed',q.body.live_embed||'');await setS('live_schedule',q.body.live_schedule||'');r.redirect('/admin/live')});
app.get('/admin/promo',need,adm,async(q,r)=>{const S=await SETS();r.send(page(q,'Admin promo',ui.adminPromo({on:S.promo_on==='1',ribbon:S.promo_ribbon,kicker:S.promo_kicker,text:S.promo_text,code:S.promo_code,link:S.promo_link,label:S.promo_link_label})))});
app.post('/admin/promo',need,adm,async(q,r)=>{
  await setS('promo_on',q.body.promo_on?'1':'0');
  await setS('promo_ribbon',String(q.body.promo_ribbon||'').trim().slice(0,26));
  await setS('promo_kicker',String(q.body.promo_kicker||'').trim().slice(0,40));
  await setS('promo_text',String(q.body.promo_text||'').trim().slice(0,160));
  await setS('promo_code',String(q.body.promo_code||'').trim().slice(0,40));
  await setS('promo_link',String(q.body.promo_link||'').trim().slice(0,200));
  await setS('promo_link_label',String(q.body.promo_link_label||'').trim().slice(0,40));
  r.redirect('/admin/promo');
});
app.get('/admin/email',need,adm,async(q,r)=>{
  const us=await qa(`SELECT id,name,email,role,sig_gold_until,sig_platinum_until FROM users ORDER BY COALESCE(name,email)`);
  const logs=await qa(`SELECT * FROM email_log ORDER BY id DESC LIMIT 25`);
  const errs=await qa(`SELECT to_addr,error,created_at FROM email_log WHERE status='eroare' ORDER BY id DESC LIMIT 6`);
  r.send(page(q,'Email clienți',ui.adminEmail({users:us,senders:mailSenders(),domain:mailDomain(),hasKey:!!mailKey(),selected:q.query.u||'',logs,errs,sent:+q.query.trimis||0,failed:+q.query.erori||0,error:q.query.e?String(q.query.e):''})));
});
app.post('/admin/email',need,adm,async(q,r)=>{
  const from=String(q.body.from||'').toLowerCase();
  const subject=String(q.body.subject||'').trim().slice(0,150);
  const body=String(q.body.body||'').trim().slice(0,20000);
  const one=String(q.body.to||'all')==='one';
  if(!mailSenders().includes(from))return r.redirect('/admin/email?e='+encodeURIComponent('Alege una dintre adresele de expeditor.')+(one&&q.body.user_id?'&u='+encodeURIComponent(q.body.user_id):''));
  if(!subject)return r.redirect('/admin/email?e='+encodeURIComponent('Scrie un subiect pentru email.'));
  if(!body)return r.redirect('/admin/email?e='+encodeURIComponent('Scrie mesajul emailului.'));
  if(!mailKey())return r.redirect('/admin/email?e='+encodeURIComponent('Lipsește RESEND_API_KEY din variabilele de mediu (Vercel → Settings → Environment Variables).'));
  let recips=[];
  if(one){
    const uid=+q.body.user_id||0;
    const u=uid?await q1(`SELECT id,email,name FROM users WHERE id=?`,uid):null;
    if(!u||!/^\S+@\S+\.\S+$/.test(String(u.email||'')))return r.redirect('/admin/email?e='+encodeURIComponent('Alege clientul căruia vrei să îi trimiți emailul.'));
    recips=[u];
  }else{
    recips=(await qa(`SELECT id,email,name FROM users WHERE COALESCE(blocked,0)=0 AND COALESCE(role,'client')<>'admin' AND email IS NOT NULL AND email<>'' ORDER BY id LIMIT 400`)).filter(u=>/^\S+@\S+\.\S+$/.test(String(u.email||'')));
    if(!recips.length)return r.redirect('/admin/email?e='+encodeURIComponent('Nu există clienți cu adresă de email validă.'));
  }
  const myMail=String(q.user.email||'').toLowerCase();
  if(q.body.cc==='1'&&myMail&&!recips.some(u=>String(u.email||'').toLowerCase()===myMail)){
    recips=recips.concat([{id:q.user.id,email:q.user.email,name:q.user.name}]);
  }
  const html=mailHtml(body,{subject,kicker:'Mesaj de la echipa The Funded Diaries',footer:'Ai primit acest email de la echipa The Funded Diaries pentru că ai cont pe thefundeddiaries.com.'});
  const list=recips.map(u=>({from:mailFrom(from),to:[u.email],subject,text:body,html,reply_to:from+'@'+mailDomain()}));
  const results=await sendMailBatch(list);
  let ok=0,bad=0;
  for(let i=0;i<recips.length;i++){
    const res=results[i]||{ok:false,error:'Fără răspuns de la Resend.'};
    if(res.ok)ok++;else bad++;
    try{await logMail(recips[i].id,from+'@'+mailDomain(),recips[i].email,subject,res.ok?'trimis':'eroare',res.ok?'':res.error)}catch(e){console.error('email_log:',e.message)}
  }
  r.redirect('/admin/email?trimis='+ok+'&erori='+bad);
});
app.get('/promo',async(q,r)=>{
  const S=await SETS();
  r.set('Cache-Control','no-store');
  r.json({on:S.promo_on==='1',ribbon:S.promo_ribbon||'',kicker:S.promo_kicker||'',text:S.promo_text||'',code:S.promo_code||'',link:S.promo_link||'/cursuri',label:S.promo_link_label||''});
});
const mask=s=>String(s||'').replace(/:\/\/([^:\/]+):([^@\/]+)@/,'://$1:***@');
const hint=(m,c)=>{const g=cfg(),a=[];if(g.placeholder)a.push('Șterge parantezele pătrate [ ] din jurul parolei.');if(g.atCount>1)a.push('Parola conține @ — în șir scrie %40 în locul lui.');m=String(m||'')+' '+String(c||'');if(/password authentication failed/i.test(m))a.push('Parola din șir nu e corectă pentru user-ul '+g.user+'.');else if(/tenant\/user.*not found|Tenant or user not found/i.test(m))a.push('Ref-ul sau regiunea din șir nu corespunde proiectului. Ia șirul din Supabase → Connect → Transaction pooler.');else if(/ENOTFOUND|EAI_AGAIN/i.test(m))a.push('Host-ul din șir nu există — verifică regiunea și ref-ul.');else if(/ECONNREFUSED|ETIMEDOUT|timeout/i.test(m))a.push('Folosește pooler-ul (port 6543), nu conexiunea directă (5432).');else if(/certificate|self.signed/i.test(m))a.push('Problemă de certificat SSL.');return a.join(' ')};
const cfg=()=>{const u=process.env.DATABASE_URL||'',o={set:!!u};if(!u)return o;try{const h=u.replace(/^postgres(ql)?:\/\//,''),at=h.lastIndexOf('@'),cred=at>0?h.slice(0,at):'',rest=at>0?h.slice(at+1):h;o.user=(cred.split(':')[0]||'').replace(/[?#].*$/,'');o.host=(rest.split('/')[0]||'');o.placeholder=/\[|\]|YOUR-DATABASE-PASSWORD/i.test(u);o.direct=/^db\.[a-z0-9]+\.supabase\.co/i.test(o.host||'');o.pooler=/pooler\.supabase\.com/i.test(o.host||'');o.atCount=(u.match(/@/g)||[]).length}catch(e){}return o};
app.get('/termeni',(q,r)=>r.send(page(q,'Termeni și condiții',ui.legalPage())));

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
app.use((e,q,r,n)=>{console.error('SERVER ERROR:',e);if(r.headersSent)return n(e);if(/^\/upload/.test(String(q.path||'')))return r.status(500).json({err:'Eroare server: '+String((e&&e.message)||e).slice(0,180)});const m=String(e&&e.message||e),info=JSON.stringify({cfg:cfg(),code:(e&&e.code)||'',message:m},null,1);const hh=hint(m,cfg().placeholder?'YOUR-DATABASE-PASSWORD':'');r.status(500).send(page(q,'Eroare',q.query.debug==='0'?'<h1>A aparut o eroare</h1><p>Reincearca in cateva minute.</p>':`<h1>Eroare server</h1>${hh?`<p class=hint style="font-size:19px;color:#ffc857;border-left:4px solid #ffc857;padding:10px 14px;background:#241012;border-radius:8px">${esc(hh)}</p>`:''}<p class=err>${esc(mask(m))}</p><pre class=cfg style="white-space:pre-wrap;font-size:13px;background:#1b0d10;padding:14px;border-radius:10px">${esc(mask(info))}</pre><pre style="white-space:pre-wrap;font-size:11px;opacity:.6">${esc(mask(String(e&&e.stack||e).slice(0,2500)))}</pre>`))});
if(!process.env.VERCEL)app.listen(process.env.PORT||3000,()=>console.log('http://localhost:'+(process.env.PORT||3000)));
module.exports=app;