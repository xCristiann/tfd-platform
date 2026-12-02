-- The Funded Diaries - schema Postgres (Supabase)
-- Aplicatia creeaza aceste tabele automat la prima accesare.
-- Optional: ruleaza acest fisier in Supabase > SQL Editor ca sa le creezi manual.
CREATE TABLE IF NOT EXISTS users(id SERIAL PRIMARY KEY,email TEXT UNIQUE NOT NULL,name TEXT,pass TEXT NOT NULL,role TEXT DEFAULT 'client',created_at TEXT DEFAULT to_char(now() at time zone $$utc$$,$$YYYY-MM-DD HH24:MI:SS$$),last_login TEXT,last_ip TEXT,login_count INTEGER DEFAULT 0,blocked INTEGER DEFAULT 0,sub_until TEXT);
CREATE TABLE IF NOT EXISTS courses(id SERIAL PRIMARY KEY,title TEXT NOT NULL,description TEXT,price DOUBLE PRECISION DEFAULT 0,currency TEXT DEFAULT 'EUR',published INTEGER DEFAULT 1,created_at TEXT DEFAULT to_char(now() at time zone $$utc$$,$$YYYY-MM-DD HH24:MI:SS$$),subtitle TEXT DEFAULT '',long_description TEXT DEFAULT '',cover_url TEXT DEFAULT '');
CREATE TABLE IF NOT EXISTS lessons(id SERIAL PRIMARY KEY,course_id INTEGER NOT NULL,position INTEGER DEFAULT 0,title TEXT NOT NULL,video_url TEXT,content TEXT);
CREATE TABLE IF NOT EXISTS access(user_id INTEGER NOT NULL,course_id INTEGER NOT NULL,granted_at TEXT DEFAULT to_char(now() at time zone $$utc$$,$$YYYY-MM-DD HH24:MI:SS$$),source TEXT,PRIMARY KEY(user_id,course_id));
CREATE TABLE IF NOT EXISTS payments(id SERIAL PRIMARY KEY,user_id INTEGER,course_id INTEGER,amount DOUBLE PRECISION,status TEXT,created_at TEXT DEFAULT to_char(now() at time zone $$utc$$,$$YYYY-MM-DD HH24:MI:SS$$));
CREATE TABLE IF NOT EXISTS login_log(id SERIAL PRIMARY KEY,user_id INTEGER,ip TEXT,ua TEXT,at TEXT DEFAULT to_char(now() at time zone $$utc$$,$$YYYY-MM-DD HH24:MI:SS$$));
CREATE TABLE IF NOT EXISTS settings(key TEXT PRIMARY KEY,value TEXT);
-- RLS activat fara politici: API-ul public Supabase nu poate citi tabelele; serverul nostru se conecteaza direct.
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE lessons ENABLE ROW LEVEL SECURITY;
ALTER TABLE access ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE login_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;