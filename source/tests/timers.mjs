import fs from 'node:fs';import assert from 'node:assert/strict';import {webcrypto} from 'node:crypto';
const source=fs.readFileSync('worker/index.js','utf8');const {default:w}=await import('data:text/javascript;base64,'+Buffer.from('const ASSETS={};'+source).toString('base64'));
const map=new Map(),env={ADMIN_EMAIL:'owner@example.com',BUCKET:{async get(k){const s=map.get(k);return s?{json:async()=>JSON.parse(s)}:null},async put(k,v){map.set(k,v)},async delete(k){map.delete(k)},async list({prefix}){return{objects:[...map.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false}}}};
const call=(path,method='GET',body,pass,identity=true,origin='https://example.com')=>w.fetch(new Request('https://example.com'+path,{method,headers:{...(identity?{'oai-authenticated-user-email':'owner@example.com','oai-authenticated-user-id':'owner-id'}:{}),...(method!=='GET'?{Origin:origin}:{}),...(pass?{'x-admin-password':pass}:{}),'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})}),env);

const pass='timer-admin-password';
assert.equal((await call('/api/admin/password','POST',{password:pass})).status,200);
let pub=await (await call('/api/timers','GET',null,null,false)).json();assert.equal(pub.timers.length,12);assert(pub.timers.every(t=>!t.running&&t.updatedAt===null));
assert.equal((await call('/api/admin/timers/100m','POST',{action:'start'},null,false)).status,403);
assert.equal((await call('/api/admin/timers/100m','POST',{action:'start'},'wrong')).status,401);
async function action(body){const r=await call('/api/admin/timers/100m','POST',body,pass);assert.equal(r.status,200);return (await r.json()).timer;}
let t=await action({action:'configure',minutes:10,purpose:'checkin',division:'Girls 13–14 · Heat 1'});assert.equal(t.remainingMs,600000);assert.equal(t.running,false);
t=await action({action:'start'});assert(t.deadline>Date.now());assert(t.running);const deadline=t.deadline;
t=await action({action:'start'});assert.equal(t.deadline,deadline,'Start is idempotent while running');
t=await action({action:'adjust',seconds:300});assert(t.deadline>=deadline+299000);
t=await action({action:'pause'});assert(!t.running);assert.equal(t.deadline,null);const paused=t.remainingMs;
await new Promise(r=>setTimeout(r,15));pub=await (await call('/api/timers','GET',null,null,false)).json();assert.equal(pub.timers.find(t=>t.id==='100m').remainingMs,paused);
t=await action({action:'start'});assert(Math.abs(t.deadline-Date.now()-paused)<100);
t=await action({action:'reset'});assert(!t.running);assert.equal(t.remainingMs,600000);
t=await action({action:'status',status:'in-progress'});assert(!t.running);assert.equal(t.status,'in-progress');
t=await action({action:'status',status:'complete'});assert.equal(t.status,'complete');assert.equal((await call('/api/admin/timers/100m','POST',{action:'start'},pass)).status,400);
await action({action:'status',status:'upcoming'});t=await action({action:'adjust',seconds:-3600});assert.equal(t.remainingMs,0);assert.equal((await call('/api/admin/timers/100m','POST',{action:'start'},pass)).status,400);
assert.equal((await call('/api/admin/timers/100m','POST',{action:'configure',minutes:-1,purpose:'start',division:''},pass)).status,400);
assert.equal((await call('/api/admin/timers/no-event','POST',{action:'start'},pass)).status,404);
assert.equal((await call('/api/admin/timers/100m','POST',{action:'reset'},pass,true,'https://attacker.com')).status,403);
const fresh=await (await call('/api/timers','GET',null,null,false)).json();assert.equal(fresh.timers.find(t=>t.id==='100m').division,'Girls 13–14 · Heat 1');assert(Number.isFinite(fresh.serverNow));
console.log('Passed default event catalog, authenticated writes, shared state, pause/resume/reset, duration adjustment, status controls and validation checks.');
