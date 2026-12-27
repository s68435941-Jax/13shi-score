import {chromium} from 'playwright-core';import http from 'http';import fs from 'fs';import {createRequire} from 'module';import assert from 'assert';
const rq=createRequire(import.meta.url),{WebSocketServer,createWebSocketStream}=rq('ws');const am=rq('aedes');
const mk=async()=>am.Aedes?.createBroker?await am.Aedes.createBroker():(am.default||am)();
const socks=new Set();const brk=await Promise.all([mk(),mk()]);
const ws=brk.map((b,i)=>{const w=new WebSocketServer({port:9101+i,handleProtocols:()=>'mqtt'});w.on('connection',c=>{socks.add(c);const s=createWebSocketStream(c);s.on('error',()=>{});b.handle(s)});return w});
http.createServer((q,r)=>{r.setHeader('content-type','text/html; charset=utf-8');r.end(fs.readFileSync(new URL('../index.html',import.meta.url)))}).listen(9100);
const b=await chromium.launch({executablePath:'/usr/bin/google-chrome'});const errs=[];
const U='http://localhost:9100/',ctxs=[];
async function phone(u,scheme='light'){const c=await b.newContext({viewport:{width:375,height:740},deviceScaleFactor:2,colorScheme:scheme,locale:'zh-TW'});ctxs.push(c);await c.addInitScript(()=>{window.S13_BROKERS=['ws://localhost:9101/','ws://localhost:9102/']});const p=await c.newPage();p.setDefaultTimeout(5000);p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text()));await p.goto(u);return p}
const tap=(p,s)=>p.click(s),vs=async(p,name,l)=>p.locator('.vs',{hasText:'對 '+name}).getByText(l,{exact:true}).click();
const tot=p=>p.evaluate(()=>Object.fromEntries(V.P.map(x=>[x.name,V.tot[x.id]])));
const dig=p=>p.evaluate(()=>S.digest());const wait=ms=>new Promise(r=>setTimeout(r,ms));
const J=(p,f,x)=>p.evaluate(f,x);const seat=(p,n)=>p.locator('.chips button',{hasText:n}).click();
async function same(ps,ms=9000){const t=Date.now();for(;;){const d=await Promise.all(ps.map(dig));if(new Set(d).size===1)return Date.now()-t;if(Date.now()-t>ms)throw Error('not converged '+d);await wait(50)}}

const step=m=>console.log('ok',m);
{const p=await phone(U);for(const[n,win]of[[4,9],[5,12]])assert.deepEqual(await J(p,n=>{const ps=[...'abcdef'].slice(0,n),r={ps,x:{},b:{}};ps.slice(1).forEach(q=>r.x['a:'+q]=3);score(r,DEF);return Object.values(r.d)},n),[win,...Array(n-1).fill(-3)]);step('home run: 4 players 9, 5 players 12');
const st=o=>J(p,o=>{const T=settle({P:Object.keys(o).map(id=>({id})),tot:o});return[...T.pays,...T.gets].map(t=>t.from+'>'+t.to+t.amt).join()},o);
assert.equal(await st({w:4,x:1,y:-2,z:-3}),'z>w3,y>w2,w>x1');assert.equal(await st({y:-6,a:3,b:3}),'y>a6,a>b3');assert.equal(await st({a:0,b:0}),'');step('settlement through top winner')}
const A=await phone(U);await A.fill('#myname','阿傑');await tap(A,'#new button');await A.waitForSelector('.qr svg');const link=A.url();await A.screenshot({path:process.env.SHOTS+'invite.png'});await tap(A,'[data-a=close]');await wait(500);
const ph=[A];for(const n of['小美','大雄','阿明']){const p=await phone(link,n==='小美'?'dark':'light');await p.waitForSelector('#joinname');await p.fill('#joinname',n);if(n==='小美')await p.screenshot({path:process.env.SHOTS+'join.png'});await tap(p,'#joinf button');await p.waitForSelector('#board .seat');ph.push(p)}
await wait(800);await same(ph);const[a,m,d,k]=ph;
await vs(a,'小美','打槍');await vs(a,'大雄','打槍');await vs(a,'阿明','打槍');await vs(d,'阿明','打槍');for(let i=0;i<3;i++)await tap(m,'.plus');
await wait(500);await same(ph);const exp={'阿傑':6,'小美':6,'大雄':-5,'阿明':-7};for(const p of ph)assert.deepEqual(await tot(p),exp);assert.equal(await k.locator('.vs button').count(),1);assert.match(await k.locator('.vs').first().textContent(),/被阿傑打槍/);assert.equal(await k.getByText('被打槍',{exact:true}).count(),0);
await J(k,()=>act.vs('',{dataset:{o:S.host}}));await wait(200);for(const p of ph)assert.deepEqual(await tot(p),exp);await k.screenshot({path:process.env.SHOTS+'hit.png'});step('round 1 scoring on every phone; beaten player sees status and cannot flip it');
await a.screenshot({path:process.env.SHOTS+'now.png'});await m.screenshot({path:process.env.SHOTS+'dark.png'});
// player UI
assert.equal(await m.locator('[data-a=next],.chips').filter({visible:true}).count(),0);await tap(m,'nav [data-v=set]');assert.equal(await m.locator('[data-c],[data-a=rest],#add').count(),0);await m.screenshot({path:process.env.SHOTS+'pset.png'});await tap(m,'nav [data-v=now]');step('player has no host controls');
// attack from a modified client
const ids=await J(a,()=>Object.fromEntries(V.P.map(p=>[p.name,p.id])));
await J(m,async ids=>{S.put('c:ptGun',100);S.put('q:'+ids['阿明'],'out');S.put('p:'+ids['大雄'],{n:'駭客',o:1});S.put('x:1:'+PAIR(ids['大雄'],ids['阿明']),-3);S.put('b:1:'+ids['阿明'],50);S.put('f:1',{at:1,ps:[],x:{},b:{}});S.put('g:'+S.dev,ids['阿傑']);
  await N.edit([...S.m.values()].filter(e=>e.d===S.dev));const t=Date.now()+1e6;await N.send({k:'e',f:'zz',p:[],e:[['c:ptGun',77,t,S.host,'AAAA'],['c:ptHr',9,t,S.host,[...S.m.values()].find(e=>e.d===S.host).s]]},'/m')},ids);
await wait(900);for(const p of ph){assert.deepEqual(await tot(p),exp);assert.equal(await J(p,()=>V.c.ptGun+V.c.ptHr),4);assert.equal(await J(p,()=>V.P.map(x=>x.name).join()),'阿傑,小美,大雄,阿明')}step('forged settings / other players / rounds ignored everywhere');
// next round, host only; late edit to closed round ignored
await J(m,()=>act.next());await wait(200);assert.equal(await J(a,()=>V.no),1);
await tap(a,'[data-a=next]');await wait(500);await same(ph);assert.equal(await J(k,()=>V.no),2);assert.deepEqual(await tot(k),exp);step('host closes round');
await J(m,async ids=>{S.put('x:1:'+PAIR(S.dev,ids['阿傑']),3);await N.snap()},ids);await wait(500);assert.deepEqual(await tot(k),exp);
// host edits old round, then back
await tap(a,'nav [data-v=log]');await a.locator('[data-a=fix]').last().click();await seat(a,'小美');await vs(a,'阿明','打槍');await wait(500);assert.equal((await tot(k))['小美'],7);assert.equal(await m.locator('[data-a=fix]').count(),0);await vs(a,'阿明','打槍');await wait(300);assert.deepEqual(await tot(k),exp);await tap(a,'[data-a=live]');step('host edits closed round');
// outage, offline edits, reconnect
for(const s of socks)s.terminate();ws.forEach(w=>w.close());socks.clear();await wait(200);await vs(d,'阿傑','打槍');await vs(k,'小美','打槍');await tap(k,'.plus');await tap(k,'.plus');await a.reload();await a.waitForSelector('#board .seat');assert.equal(await J(a,()=>host),true);await vs(a,'阿明','打槍');
brk.forEach((x,i)=>{const w=new WebSocketServer({port:9101+i,handleProtocols:()=>'mqtt'});w.on('connection',c=>{socks.add(c);const s=createWebSocketStream(c);s.on('error',()=>{});x.handle(s)})});
await wait(3000);await same(ph,30000);assert.equal(await J(a,i=>V.rounds.at(-1).b[i],ids['阿明']),2);assert.equal(await J(d,()=>Object.keys(V.rounds.at(-1).x).length),3);step('offline edits merge; host survives reload');
// host adds phoneless player; new phone claims; host allows
await tap(a,'nav [data-v=set]');await a.fill('#newname','志明');await tap(a,'#add button');assert.equal(await a.locator('[data-c]').count(),2);await a.fill('#c-ptGun','5');await a.locator('#c-ptGun').blur();await wait(500);assert.equal(await J(k,()=>V.c.ptGun),5);await a.screenshot({path:process.env.SHOTS+'set.png',fullPage:true});
const z=await phone(link);await z.waitForSelector('[data-a=be]');await z.locator('[data-a=be]',{hasText:'志明'}).click();await z.getByText('等房主允許').first().waitFor();await z.screenshot({path:process.env.SHOTS+'wait.png'});await a.locator('[data-a=deny]').click();await z.getByText('沒有允許').waitFor();await wait(20);await z.locator('[data-a=be]',{hasText:'志明'}).click();await tap(a,'nav [data-v=now]');await a.locator('[data-a=allow]').waitFor();await a.screenshot({path:process.env.SHOTS+'ask.png'});await tap(a,'[data-a=allow]');await z.waitForSelector('#board .seat');await vs(z,'阿傑','打槍');await wait(400);assert.equal(await J(a,()=>V.rounds.at(-1).ps.length),5);assert.equal(await J(a,()=>{const p=V.P.find(p=>p.name==='志明').id;return res(V.rounds.at(-1),p,V.me)}),1);step('claim, deny, allow');
// rest / remove / undo
await tap(a,'nav [data-v=set]');await a.locator(`[data-a=out][data-v="${ids['大雄']}"]`).click();await d.getByText('已把你移出').waitFor();await tap(a,'[data-a=undo]');await d.waitForSelector('#board .seat',{state:'visible'});await a.locator(`[data-a=rest][data-v="${ids['大雄']}"]`).click();await d.getByText('你這局休息').waitFor();step('remove, undo, rest');
// sessions: k is offline when the host starts a new one
await tap(a,'nav [data-v=now]');await a.locator('[data-a=next]').click();await same(ph);const g1=await tot(a);await k.context().setOffline(true);await J(k,()=>{N.C.forEach(c=>{c.open=()=>{};c.drop()})});await seat(a,'阿傑').catch(()=>{});await vs(k,'小美','打槍');
await tap(a,'nav [data-v=log]');await tap(a,'[data-a=newgame]');await a.getByText('請確認大家都按完了').count();await a.screenshot({path:process.env.SHOTS+'newgame.png'});await tap(a,'[data-a=newok]');await wait(500);
for(const p of[a,m,z]){assert(Object.values(await tot(p)).every(x=>x===0));assert.equal(await J(p,()=>V.past.length),1);assert.deepEqual(await J(p,()=>Object.fromEntries(V.past[0].P.map(x=>[x.name,V.past[0].tot[x.id]]))),g1)}
await k.context().setOffline(false);await J(k,()=>N.C.forEach(c=>{delete c.open;c.again()}));await wait(1500);await same([a,m,d,k,z],20000);assert(Object.values(await tot(k)).every(x=>x===0));assert(Object.values(await tot(a)).every(x=>x===0));step('new session reaches an offline phone; its late entry stays out');
await vs(a,'小美','打槍');await tap(a,'nav [data-v=set]');await a.fill('#c-ptGun','2');await a.locator('#c-ptGun').blur();await wait(500);assert.equal((await tot(m))['阿傑'],2);assert.deepEqual(await J(m,()=>Object.fromEntries(V.past[0].P.map(x=>[x.name,V.past[0].tot[x.id]]))),g1);
await tap(m,'nav [data-v=log]');assert.equal(await m.locator('[data-a=newgame],[data-a=rejoin]').count(),0);await tap(m,'[data-a=game]');await m.screenshot({path:process.env.SHOTS+'past.png',fullPage:true});await J(m,()=>newGame());await J(m,()=>put('s:9',{at:1,c:{ptGun:1,ptHr:3}}));await wait(300);assert.equal(await J(a,()=>V.past.length),1);step('old session keeps its rules; players cannot start one');
await tap(a,'nav [data-v=log]');await a.screenshot({path:process.env.SHOTS+'log2.png'});await a.locator('[data-a=game]').click();await tap(a,'[data-a=rejoin]');await wait(300);assert.equal(await J(m,()=>V.past.length),0);await tap(a,'[data-a=undo]');await wait(300);assert.equal(await J(m,()=>V.past.length),1);await a.locator('[data-a=rejoin]').click();await tap(a,'nav [data-v=set]');await a.fill('#c-ptGun','5');await a.locator('#c-ptGun').blur();step('rejoin and undo');
// backup link gives host in a fresh browser; bad key refused
const bk=await J(a,()=>{const k=ls.get('key:'+code);return url()+'-'+k.d+'.'+k.pub});await wait(3500);const before=await tot(a);for(const c of ctxs.splice(0))await c.close();
// settings left by the old version are kept in sync but score nothing
const h=await phone(bk);await h.waitForSelector('#board .seat');await wait(500);assert.equal(await J(h,()=>host),true);assert.equal(h.url(),link);assert.deepEqual(await tot(h),before);
const bad=await phone(link.split('#')[0]+'#ABCDEFGHJK-'+bk.split('-').pop());await bad.getByText('連結可能不完整').waitFor();step('backup link restores host with everyone else gone');
await J(h,async()=>{put('c:base',9,'c:gunMode','x','c:gun',4);const f=structuredClone(S.own('f:1'));const q=Object.keys(f.x)[0];const o=f.x[q];f.x[q]=1;put('f:1',f);if(V.rounds[0].det.length!==3)throw Error('old value scored');f.x[q]=o;put('f:1',structuredClone(f))});assert.deepEqual(await tot(h),before);step('old-version data ignored in scoring');
const cnt=()=>J(h,()=>V.rounds.length),n0=await cnt(),no0=await J(h,()=>V.no);
await tap(h,'nav [data-v=now]');await tap(h,'[data-a=next]');assert.equal(await J(h,()=>V.no),no0+1);await tap(h,'[data-a=next]');await h.getByText('這局沒有人打槍').waitFor();await tap(h,'[data-a=nextok]');assert.equal(await J(h,()=>V.no),no0+2);assert.equal(await cnt(),n0+2);step('blank round needs confirmation');
await tap(h,'nav [data-v=log]');await h.screenshot({path:process.env.SHOTS+'log.png'});await h.locator('[data-a=del]').first().click();assert.equal(await cnt(),n0+1);await tap(h,'[data-a=undo]');assert.equal(await cnt(),n0+2);
await tap(h,'nav [data-v=pay]');await h.screenshot({path:process.env.SHOTS+'pay.png'});
await tap(h,'nav [data-v=log]');await tap(h,'[data-a=newgame]');await tap(h,'[data-a=newok]');await h.waitForTimeout(100);await tap(h,'nav [data-v=log]');await tap(h,'[data-a=game]');
await h.setViewportSize({width:320,height:640});for(const t of['now','log','pay','set']){await tap(h,`nav [data-v=${t}]`);assert(await J(h,()=>document.documentElement.scrollWidth<=innerWidth),t+' overflow')}
console.log('errors',errs.filter(e=>!/WebSocket/.test(e)));console.log('ALL OK');await b.close();process.exit(0);
