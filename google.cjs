const {randomBytes,createHash}=require('node:crypto');
const pending=new Map();
const callback=req=>'http://'+req.headers.host+'/api/google/callback';
const random=()=>randomBytes(32).toString('base64url');
exports.start=(req,res,data,role,invited)=>{
 if(!process.env.GOOGLE_CLIENT_ID||!process.env.GOOGLE_CLIENT_SECRET)return res.writeHead(503,{'Content-Type':'application/json'}).end(JSON.stringify({error:'Google sign-in needs server configuration.'}));
 const state=random(),verifier=random();
 for(const [key,value] of pending)if(value.until<Date.now())pending.delete(key);
 const next=String(data.next||'/');
 pending.set(state,{role,invited,verifier,next:/^\/(?:car|valuation|requests|index)\.html(?:\?[^#]*)?$/.test(next)?next:'/',until:Date.now()+300000});
 const params=new URLSearchParams({client_id:process.env.GOOGLE_CLIENT_ID,redirect_uri:callback(req),response_type:'code',scope:'openid email profile',state,code_challenge_method:'S256',code_challenge:createHash('sha256').update(verifier).digest('base64url'),prompt:'select_account'});
 res.writeHead(200,{'Set-Cookie':'mc_google='+state+'; HttpOnly; Path=/api/google; SameSite=Lax; Max-Age=300','Content-Type':'application/json','Cache-Control':'no-store'}).end(JSON.stringify({url:'https://accounts.google.com/o/oauth2/v2/auth?'+params}));
};
exports.finish=async(req,res,db,signIn)=>{
 const query=new URL(req.url,'http://localhost').searchParams,state=query.get('state');
 const flow=pending.get(state),cookie=(req.headers.cookie||'').match(/(?:^|;\s*)mc_google=([\w-]+)/)?.[1];
 const redirect=url=>res.writeHead(303,{Location:url,'Cache-Control':'no-store'}).end();
 if(!flow||state!==cookie||flow.until<Date.now())return redirect('/access.html?error=google');
 pending.delete(state);
 try{
  const exchange=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'authorization_code',client_id:process.env.GOOGLE_CLIENT_ID,client_secret:process.env.GOOGLE_CLIENT_SECRET,code:query.get('code')||'',code_verifier:flow.verifier,redirect_uri:callback(req)}),signal:AbortSignal.timeout(12000)});
  if(!exchange.ok)throw Error();
  const token=await exchange.json();
  const profile=await fetch('https://openidconnect.googleapis.com/v1/userinfo',{headers:{Authorization:'Bearer '+token.access_token},signal:AbortSignal.timeout(12000)});
  const info=await profile.json();
  if(!profile.ok||!info.sub||!info.email||info.email_verified!==true)throw Error();
  let row=db.prepare('SELECT account FROM identities WHERE role=? AND subject=?').get(flow.role,info.sub);
  if(!row){
   if(flow.role==='dealer'&&!flow.invited)return redirect('/access.html?role=dealer&error=invite');
   const account=random();
   db.exec('BEGIN');
   try{
    db.prepare('INSERT INTO identities(account,address,role,subject) VALUES(?,?,?,?)').run(account,info.email.toLowerCase(),flow.role,info.sub);
    db.prepare('INSERT INTO users VALUES(?,?,?,?)').run(account,info.name||info.email,'','');
    db.prepare('INSERT INTO profiles(email,role) VALUES(?,?)').run(account,flow.role);
    db.exec('COMMIT');
   }catch(e){db.exec('ROLLBACK');throw e}
   row={account};
  }
  signIn(row.account);redirect(flow.role==='dealer'?'/dealer.html':flow.next);
 }catch{redirect('/access.html?role='+flow.role+'&error=google')}
};
