const { DatabaseSync } = require('node:sqlite');
const { randomBytes, scrypt, timingSafeEqual, createHash } = require('node:crypto');
const { promisify } = require('node:util');
const { mkdirSync } = require('node:fs');
const { join } = require('node:path');
const derive = promisify(scrypt);
const directory = process.env.MOTORCHECK_ACCOUNT_DIR || join(process.env.LOCALAPPDATA || require('node:os').homedir(), 'MotorcheckGallery');
mkdirSync(directory, { recursive: true });
const db = new DatabaseSync(join(directory, 'accounts.sqlite'));
db.exec('PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS users(email TEXT PRIMARY KEY,name TEXT NOT NULL,salt TEXT NOT NULL,hash TEXT NOT NULL); CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,email TEXT NOT NULL,expires INTEGER NOT NULL)');
const digest = token => createHash('sha256').update(token).digest('hex');
const stock=require('./inventory.js');
db.exec("CREATE TABLE IF NOT EXISTS profiles(email TEXT PRIMARY KEY,role TEXT NOT NULL,recovery TEXT); CREATE TABLE IF NOT EXISTS enquiries(id INTEGER PRIMARY KEY,email TEXT NOT NULL,car TEXT NOT NULL,kind TEXT NOT NULL,day TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'New',created TEXT DEFAULT CURRENT_TIMESTAMP)");
const dealerInvite = 'ADITHYAPORTAL';
db.exec(`CREATE TABLE IF NOT EXISTS identities(account TEXT PRIMARY KEY, address TEXT NOT NULL, handle TEXT UNIQUE, phone TEXT, role TEXT NOT NULL, subject TEXT, UNIQUE(role,phone), UNIQUE(role,subject));
INSERT OR IGNORE INTO identities(account,address,role) SELECT users.email,users.email,COALESCE(profiles.role,'customer') FROM users LEFT JOIN profiles USING(email);
CREATE TABLE IF NOT EXISTS password_links(token TEXT PRIMARY KEY,account TEXT NOT NULL,expires INTEGER NOT NULL);`);
module.exports = async function account(req, res, route) {
  const reply = (status, body) => res.writeHead(status, {'Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify(body));
  const token = sessionToken(req);
  const actor=module.exports.currentUser(req);
  const roleFrom = value => value==='dealer'?'dealer':'customer';
  function signIn(key){
    const session=randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessions WHERE token=? OR expires<=?').run(digest(token),Date.now());
    db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(session),key,Date.now()+86400000);
    res.setHeader('Set-Cookie','motorcheck='+session+'; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400');
  }
  if(route==='/api/google/callback')return require('./google.cjs').finish(req,res,db,signIn);
  if(route==='/api/auth-options' && req.method==='GET')return reply(200,{google:!!(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),reset:!!(process.env.RESEND_API_KEY && process.env.MOTORCHECK_MAIL_FROM)});
  if(route==='/api/requests' && req.method==='GET'){
    if(!actor)return reply(401,{error:'Sign in to see requests.'});
    const rows=actor.role==='dealer'?db.prepare('SELECT e.id,COALESCE(i.address,e.email) AS email,e.car,e.kind,e.day,e.status,e.created FROM enquiries e LEFT JOIN identities i ON i.account=e.email ORDER BY e.id DESC').all():db.prepare('SELECT * FROM enquiries WHERE email=? ORDER BY id DESC').all(actor.email);
    return reply(200,{rows});
  }
  if (route === '/api/session' && req.method === 'GET') {
    const user = db.prepare('SELECT name FROM users JOIN sessions USING(email) WHERE token=? AND expires>?').get(digest(token), Date.now());
    return reply(200, {name:user?.name || null,role:actor?.role || null});
  }
  if (req.method !== 'POST' || !['/api/signup','/api/login','/api/logout','/api/invitation','/api/reset','/api/forgot','/api/google/start','/api/requests','/api/status','/api/assistant'].includes(route)) return reply(404,{error:'Unknown account action.'});
  if (req.headers.origin !== 'http://' + req.headers.host || !req.headers['content-type']?.startsWith('application/json')) return reply(403,{error:'Open the account form from Motorcheck.'});
  const cookie = (value,age) => res.setHeader('Set-Cookie','motorcheck='+value+'; Path=/; HttpOnly; SameSite=Strict; Max-Age='+age);
  if (route === '/api/logout') {
    db.prepare('DELETE FROM sessions WHERE token=?').run(digest(token));
    cookie('',0);
    return reply(200,{});
  }
  let raw='';
  for await (const chunk of req) {
    raw+=chunk.toString();
    if (raw.length>8192) return reply(413,{error:'Form is too large.'});
  }
  let data;
  try { data=JSON.parse(raw); } catch {return reply(400,{error:'Invalid form.'});}
  if(route==='/api/assistant')return reply(200,await require('./advisor.cjs')(data.question));
  if(route==='/api/requests'){
    if(actor?.role!=='customer')return reply(403,{error:'Use a customer login to send a request.'});
    const {car,type,date=''}=data;
    if(!stock.some(item=>item.id===car)||!['Free test drive','Purchase request'].includes(type)||typeof date!=='string'||(type==='Free test drive'&&!/^\d{4}-\d{2}-\d{2}$/.test(date)))return reply(400,{error:'Check the car and preferred date.'});
    db.prepare('INSERT INTO enquiries(email,car,kind,day) VALUES(?,?,?,?)').run(actor.email,car,type,date);
    return reply(201,{sent:true});
  }
  if(route==='/api/status'){
    if(actor?.role!=='dealer')return reply(403,{error:'Dealer sign-in required.'});
    if(!['New','Contacted','Closed'].includes(data.status))return reply(400,{error:'Invalid status.'});
    const change=db.prepare('UPDATE enquiries SET status=? WHERE id=?').run(data.status,Number(data.id));
    return reply(change.changes?200:404,{updated:!!change.changes});
  }
  const role=roleFrom(data.role);
  const validInvitation=String(data.invite||'').trim().toUpperCase()===dealerInvite;
  if(route==='/api/invitation')return reply(200,{valid:validInvitation});
  if(route==='/api/google/start')return require('./google.cjs').start(req,res,data,role,validInvitation);
  const identifier=String(data.email||'').trim().toLowerCase();
  const password=data.password;
  const phoneOf=value=>{
    const digits=String(value||'').replace(/[ ()-]/g,'');
    return /^(?:\+91|91)?[6-9]\d{9}$/.test(digits)?'+91'+digits.slice(-10):null;
  };
  if(route==='/api/reset'){
    const key=digest(String(data.token||''));
    if(typeof password!=='string'||password.length<8||password.length>256)return reply(400,{error:'Use 8–256 characters.'});
    const salt=randomBytes(16).toString('hex'),hash=(await derive(password,salt,64)).toString('hex');
    const row=db.prepare('DELETE FROM password_links WHERE token=? AND expires>? RETURNING account').get(key,Date.now());
    if(!row)return reply(400,{error:'This reset link expired or has been used.'});
    db.prepare('UPDATE users SET salt=?,hash=? WHERE email=?').run(salt,hash,row.account);
    db.prepare('DELETE FROM sessions WHERE email=?').run(row.account);
    db.prepare('DELETE FROM password_links WHERE account=?').run(row.account);
    return reply(200,{updated:true});
  }
  const matches=db.prepare('SELECT * FROM identities WHERE role=? AND (address=? OR handle=? OR phone=?)').all(role,identifier,identifier,phoneOf(identifier));
  if(route==='/api/forgot'){
    if(!process.env.RESEND_API_KEY||!process.env.MOTORCHECK_MAIL_FROM)return reply(503,{error:'Email resets have not been configured on this server.'});
    for(const row of matches.filter(i=>!i.subject)){
      const recent=db.prepare('SELECT 1 FROM password_links WHERE account=? AND expires>?').get(row.account,Date.now()+14*60000);
      if(recent)continue;
      const token=randomBytes(32).toString('hex');
      const link='http://'+req.headers.host+'/access.html?role='+role+'#reset='+token;
      db.prepare('INSERT INTO password_links VALUES(?,?,?)').run(digest(token),row.account,Date.now()+15*60000);
      const sent=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:'Bearer '+process.env.RESEND_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({from:process.env.MOTORCHECK_MAIL_FROM,to:row.address,subject:'Motorcheck password reset',text:'Reset your '+role+' account '+(row.handle||row.address)+' within 15 minutes: '+link})}).catch(()=>null);
      if(!sent?.ok)db.prepare('DELETE FROM password_links WHERE token=?').run(digest(token));
    }
    return reply(200,{sent:true});
  }
  if(typeof password!=='string'||password.length>256)return reply(400,{error:'Enter a valid password.'});
  if(route==='/api/signup'){
    const handle=String(data.handle||'').trim().toLowerCase(), name=String(data.name||'').trim(), phone=phoneOf(data.phone);
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)||identifier.length>254||!name||name.length>80||password.length<8||!(/^[a-z][a-z0-9_]{2,29}$/.test(handle))||(data.phone&&!phone))return reply(400,{error:'Check your email, username, mobile number and password.'});
    if(role==='dealer'&&!validInvitation)return reply(403,{error:'Enter the showroom invitation.'});
    const account=randomBytes(20).toString('hex'),salt=randomBytes(16).toString('hex'),hash=(await derive(password,salt,64)).toString('hex');
    db.exec('BEGIN');
    try{
      db.prepare('INSERT INTO identities(account,address,handle,phone,role) VALUES(?,?,?,?,?)').run(account,identifier,handle,phone,role);
      db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(account,name,salt,hash);
      db.prepare('INSERT INTO profiles(email,role) VALUES(?,?)').run(account,role);
      db.exec('COMMIT');
    }catch(e){db.exec('ROLLBACK');if(!String(e.message).includes('UNIQUE'))throw e;return reply(409,{error:'That username or mobile number is already in use.'})}
    if(role==='dealer')signIn(account);
    return reply(201,{created:true,signedIn:role==='dealer'});
  }
  let candidates=matches.filter(row=>!row.subject);
  if(identifier.startsWith('legacy:'))candidates=db.prepare('SELECT * FROM identities WHERE account=address AND address=? AND role=?').all(identifier.slice(7),role);
  if(data.account)candidates=candidates.filter(row=>row.account===data.account);
  const verified=[];
  for(const row of candidates){
    const user=db.prepare('SELECT * FROM users WHERE email=?').get(row.account);
    const actual=await derive(password,user.salt,64);
    if(timingSafeEqual(actual,Buffer.from(user.hash,'hex')))verified.push({id:row.account,label:row.handle||user.name,name:user.name});
  }
  if(!verified.length){
    if(!candidates.length)await derive(password,'unregistered-account',64);
    return reply(401,{error:'Check your password and selected portal. If you registered with Google, use Continue with Google.'});
  }
  if(verified.length>1)return reply(200,{accounts:verified.map(({id,label})=>({id,label}))});
  signIn(verified[0].id);
  return reply(200,{name:verified[0].name,role});
};
function sessionToken(req) {
  return (req.headers.cookie || '').match(/(?:^|;\s*)motorcheck=([a-f0-9]{64})(?:;|$)/)?.[1] || '';
}
module.exports.currentUser = req => db.prepare("SELECT sessions.email,COALESCE(profiles.role, 'customer') AS role FROM sessions LEFT JOIN profiles USING(email) WHERE token=? AND expires>?").get(digest(sessionToken(req)), Date.now());

module.exports.invitation = dealerInvite;
