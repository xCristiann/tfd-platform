const bcrypt=require('bcryptjs');
const NOW="to_char(now() at time zone $$utc$$,$$YYYY-MM-DD HH24:MI:SS$$)";
let raw;
if(process.env.DATABASE_URL){
  const {Pool}=require('pg');
  const pool=new Pool({connectionString:process.env.DATABASE_URL.replace(/[?&]sslmode=[^&]*/,''),ssl:{rejectUnauthorized:false},max:1});
  raw={q:(s,a)=>pool.query(s,a),x:s=>pool.query(s)};
}else{
  const {PGlite}=require(['@electric-sql','pglite'].join('/'));
  const l=new PGlite((process.env.DATA_DIR||'.')+'/pgdata');
  raw={q:(s,a)=>l.query(s,a),x:s=>l.exec(s)};
}
const P=s=>{let i=0;return s.replace(/\?/g,()=>'$'+(++i))};
const db={query:(s,a=[])=>raw.q(P(s),a)};
const T=['users','courses','lessons','access','payments','login_log','settings'];
const SCHEMA=`
CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT,pass TEXT NOT NULL,role TEXT DEFAULT 'client',created_at TEXT DEFAULT ${NOW},last_login TEXT,last_ip TEXT,login_count INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0,sub_until TEXT);
CREATE TABLE IF NOT EXISTS courses(id SERIAL PRIMARY KEY,title TEXT NOT NULL,description TEXT,price DOUBLE PRECISION DEFAULT 0,currency TEXT DEFAULT 'EUR',published INTEGER DEFAULT 1,created_at TEXT DEFAULT ${NOW},subtitle TEXT DEFAULT '',long_description TEXT DEFAULT '',cover_url TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS lessons(id SERIAL PRIMARY KEY,course_id INTEGER NOT NULL,position INTEGER DEFAULT 0,title TEXT NOT NULL,video_url TEXT,content TEXT);
CREATE TABLE IF NOT EXISTS access(user_id INTEGER NOT NULL,course_id INTEGER NOT NULL,granted_at TEXT DEFAULT ${NOW},source TEXT,PRIMARY KEY(user_id,course_id));
CREATE TABLE IF NOT EXISTS payments(id SERIAL PRIMARY KEY,user_id INTEGER,course_id INTEGER,amount DOUBLE PRECISION,status TEXT,created_at TEXT DEFAULT ${NOW});
CREATE TABLE IF NOT EXISTS login_log(id SERIAL PRIMARY KEY,user_id INTEGER,ip TEXT,ua TEXT,at TEXT DEFAULT ${NOW});
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
${T.map(t=>`ALTER TABLE ${t} ENABLE ROW LEVEL SECURITY;`).join('\n')}`;
const has=async(s,a)=>(await db.query(s,a)).rows.length>0;
async function init(){
  try{if(await has("SELECT 1 FROM settings WHERE key='ready_v4'"))return}catch(e){}
  await raw.x(SCHEMA);
  const ins=(k,v)=>db.query('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT DO NOTHING',[k,v]);
  for(const [k,v] of [['live_embed',''],['is_live','0'],['live_schedule','În fiecare zi, de la ora 13:05 (ora României)'],['sub_enabled','1'],['sub_title','Abonament Live'],['sub_price','0'],['sub_currency','EUR'],['sub_days','30'],['sub_desc','Intri la Live-urile zilnice și vezi strategia noastră aplicată în timp real, ca să te convingi înainte să cumperi un curs.']])await ins(k,v);
  if(!(await has('SELECT 1 FROM users WHERE role=?',['admin']))){
    const e=(process.env.ADMIN_EMAIL||'admin@local.test').toLowerCase(),p=process.env.ADMIN_PASSWORD||'admin1234';
    await db.query('INSERT INTO users(email,name,pass,role) VALUES(?,?,?,?) ON CONFLICT DO NOTHING',[e,'Admin',bcrypt.hashSync(p,10),'admin']);console.log('Admin creat:',e);
  }
  if(!(await has("SELECT 1 FROM settings WHERE key='seed_courses'"))){
    for(const t of ['Curs Sistem Bitcoin','Curs DowJones Gold','Curs DowJones Platinum']){
      if(await has('SELECT 1 FROM courses WHERE title=?',[t]))continue;
      const id=(await db.query('INSERT INTO courses(title,description,subtitle,price,published) VALUES(?,?,?,?,1) RETURNING id',[t,'Curs video și text The Funded Diaries.','Curs video și text',0])).rows[0].id;
      await db.query('INSERT INTO lessons(course_id,position,title,video_url,content) VALUES(?,?,?,?,?)',[id,1,'Introducere','','Textul lecției. Editează din Admin → Cursuri.']);
    }
    await ins('seed_courses','1');
  }
  await ins('ready_v4','1');
}
let pr=null;
db.ensure=()=>pr||(pr=init().catch(e=>{pr=null;console.error('DB init:',e);throw e}));
module.exports=db;