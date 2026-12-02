const json=(value,status=200)=>new Response(JSON.stringify(value),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const owner=(req,env)=>!!req.headers.get('oai-authenticated-user-id') && !!env.ADMIN_EMAIL && req.headers.get('oai-authenticated-user-email')?.toLowerCase()===env.ADMIN_EMAIL.toLowerCase();
const configKey='admin/password-v1';
const encode=buf=>btoa(String.fromCharCode(...new Uint8Array(buf)));
async function hash(password,salt){const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(password),'PBKDF2',false,['deriveBits']);return encode(await crypto.subtle.deriveBits({name:'PBKDF2',salt:Uint8Array.from(atob(salt),c=>c.charCodeAt(0)),iterations:100000,hash:'SHA-256'},key,256));}
async function config(env){const obj=await env.BUCKET.get(configKey);return obj?obj.json():null;}
async function valid(req,cfg){const p=req.headers.get('x-admin-password');if(!cfg||!p||p.length>200)return false;const h=await hash(p,cfg.salt);let d=h.length^cfg.hash.length;for(let i=0;i<h.length;i++)d|=h.charCodeAt(i)^cfg.hash.charCodeAt(i);return d===0;}
async function reports(env){let cursor;let items=[];do{const page=await env.BUCKET.list({prefix:'reports/',limit:1000,cursor});items.push(...page.objects);cursor=page.truncated?page.cursor:undefined;}while(cursor);const result=await Promise.all(items.map(async item=>{const obj=await env.BUCKET.get(item.key);return obj?obj.json():null}));return result.filter(Boolean).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.updatedAt.localeCompare(a.updatedAt));}
const timerEvents=[['55m','55m · 6U'],['100m','100m'],['200m','200m'],['400m','400m'],['800m','800m'],['1500m','1500m'],['4x100m','4 × 100m'],['long-jump','Long jump'],['shot-put','Shot put'],['javelin','Javelin'],['discus','Discus'],['racewalk','Racewalk · through 14U']];
const baseTimer=(id,name)=>({id,name,division:'All divisions',status:'upcoming',purpose:'start',durationMs:600000,remainingMs:600000,running:false,deadline:null,updatedAt:null});
async function timerList(env){return Promise.all(timerEvents.map(async([id,name])=>{const obj=await env.BUCKET.get('timers/'+id);return obj?await obj.json():baseTimer(id,name)}));}
async function timerAction(req,env,id){
 const entry=timerEvents.find(e=>e[0]===id);if(!entry)return json({error:'Event not found.'},404);
 const b=await req.json();const obj=await env.BUCKET.get('timers/'+id);let t=obj?await obj.json():baseTimer(...entry);const now=Date.now();
 const remaining=()=>t.running?Math.max(0,t.deadline-now):t.remainingMs;
 if(b.action==='configure'){
  if(!Number.isInteger(b.minutes)||b.minutes<1||b.minutes>1440||!['start','checkin'].includes(b.purpose)||typeof b.division!=='string'||b.division.length>80)return json({error:'Choose 1–1440 whole minutes and a division of at most 80 characters.'},400);
  t={...t,purpose:b.purpose,division:b.division.trim()||'All divisions',durationMs:b.minutes*60000,remainingMs:b.minutes*60000,running:false,deadline:null};
 }else if(b.action==='start'){
  if(t.status==='complete')return json({error:'Change the event status before starting a countdown.'},400);
  if(!t.running){if(t.remainingMs<=0)return json({error:'Reset or set a new countdown first.'},400);t.deadline=now+t.remainingMs;t.running=true;}
 }else if(b.action==='pause'){t.remainingMs=remaining();t.running=false;t.deadline=null;
 }else if(b.action==='reset'){t.running=false;t.deadline=null;t.remainingMs=t.durationMs;
 }else if(b.action==='adjust'){
  if(!Number.isInteger(b.seconds)||Math.abs(b.seconds)>3600)return json({error:'Adjust by up to 60 minutes at a time.'},400);
  t.remainingMs=Math.max(0,Math.min(86400000,remaining()+b.seconds*1000));if(t.running)t.deadline=now+t.remainingMs;
 }else if(b.action==='status'){
  if(!['upcoming','checkin','in-progress','complete'].includes(b.status))return json({error:'Invalid event status.'},400);
  t.status=b.status;if(['in-progress','complete'].includes(b.status)){t.remainingMs=remaining();t.running=false;t.deadline=null;}
 }else return json({error:'Unknown timer action.'},400);
 t.updatedAt=new Date(now).toISOString();await env.BUCKET.put('timers/'+id,JSON.stringify(t));return json({timer:t,serverNow:Date.now()});
}
export default {async fetch(req,env){try{
 const url=new URL(req.url),path=url.pathname;
 if(path==='/admin'||path==='/admin/'){
  if(!req.headers.get('oai-authenticated-user-id'))return Response.redirect(url.origin+'/signin-with-chatgpt?return_to=%2Fadmin',302);
  if(!owner(req,env))return new Response('This dashboard is restricted to the meet administrator.',{status:403});
 }
 if(path.startsWith('/api/')){
  if(!env.BUCKET)return json({error:'Report storage is unavailable.'},503);
  if(req.method!=='GET'&&req.headers.get('Origin')!==url.origin)return json({error:'Request origin rejected.'},403);
  if(path==='/api/timers'&&req.method==='GET')return json({timers:await timerList(env),serverNow:Date.now()});
  if(path==='/api/reports'&&req.method==='GET')return json({reports:(await reports(env)).filter(r=>r.status==='published')});
  if(!owner(req,env))return json({error:'Administrator sign-in required.'},403);
  const cfg=await config(env);
  if(path==='/api/admin/state'&&req.method==='GET')return json({configured:!!cfg});
  if(path==='/api/admin/password'&&req.method==='POST'){
   if(cfg&&!await valid(req,cfg))return json({error:'Current password is incorrect.'},401);
   const body=await req.json();if(typeof body.password!=='string'||body.password.length<12||body.password.length>200)return json({error:'Use a password between 12 and 200 characters.'},400);
   const salt=encode(crypto.getRandomValues(new Uint8Array(16)));await env.BUCKET.put(configKey,JSON.stringify({salt,hash:await hash(body.password,salt)}));return json({ok:true});
  }
  if(!await valid(req,cfg))return json({error:'Unlock the dashboard with your admin password.'},401);
  if(path==='/api/admin/timers'&&req.method==='GET')return json({timers:await timerList(env),serverNow:Date.now()});
  const timerMatch=path.match(/^\/api\/admin\/timers\/([a-z0-9-]+)$/);
  if(timerMatch&&req.method==='POST')return await timerAction(req,env,timerMatch[1]);
  if(path==='/api/admin/reports'&&req.method==='GET')return json({reports:await reports(env)});
  const match=path.match(/^\/api\/admin\/reports\/([a-f0-9-]{36})$/);
  if(match&&req.method==='DELETE'){await env.BUCKET.delete('reports/'+match[1]);return json({ok:true});}
  if((path==='/api/admin/reports'&&req.method==='POST')||(match&&req.method==='PUT')){
   if(Number(req.headers.get('Content-Length'))>20000)return json({error:'Report too large.'},413);
   const body=await req.json();
   if(typeof body.title!=='string'||!body.title.trim()||body.title.length>120||typeof body.body!=='string'||!body.body.trim()||body.body.length>5000||!['general','urgent','schedule','weather'].includes(body.category)||!['all','coaches','families'].includes(body.audience)||!['draft','published'].includes(body.status))return json({error:'Check the report fields and length limits.'},400);
   const id=match?match[1]:crypto.randomUUID();let old=null;if(match){const obj=await env.BUCKET.get('reports/'+id);if(!obj)return json({error:'Report not found.'},404);old=await obj.json();}
   const now=new Date().toISOString();const report={id,title:body.title.trim(),body:body.body.trim(),category:body.category,audience:body.audience,status:body.status,pinned:!!body.pinned,createdAt:old?.createdAt||now,updatedAt:now};await env.BUCKET.put('reports/'+id,JSON.stringify(report));return json({report});
  }
  return json({error:'Not found.'},404);
 }
 const asset=ASSETS[path==='/admin/'?'/admin':path];if(!asset)return new Response('Not found',{status:404});if(!['GET','HEAD'].includes(req.method))return new Response('Method not allowed',{status:405});
 const bytes=Uint8Array.from(atob(asset.body),c=>c.charCodeAt(0));return new Response(req.method==='HEAD'?null:bytes,{headers:{'Content-Type':asset.type,'Cache-Control':path.startsWith('/assets/')?'public, max-age=86400':'no-cache','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"frame-ancestors 'self' https://chatgpt.com",...(path.startsWith('/admin')?{'Cache-Control':'no-store'}:{})}});
 }catch{return json({error:'Unable to complete this request. Please try again.'},500);}}};
