/* ===== 計分核心：純函式，不碰畫面 ===== */
// ptGun：打槍一家收幾分，獎金一次也是這個分數。ptHr：全壘打時每家付的總分，取代打槍的分數
const DEF={ptGun:1,ptHr:3};
// 舊版房間留下的規則：仍然轉送，讓新舊手機的資料一致，但不再影響分數
const OLD=/^(base|gun|hr|bonus|rate|gunMode|hrMode)$/;
const PAIR=(a,b)=>a<b?a+':'+b:b+':'+a;
const enc=new TextEncoder(),dec=new TextDecoder(),LOW='abcdefghijkmnpqrstuvwxyz23456789',AL='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,''),un64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const sha=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const short=async(s,n,a)=>[...(await sha(s)).slice(0,n)].map(x=>a[x%32]).join('');
// 每支手機在每個房間有一把簽章金鑰。裝置代號與房號都由公鑰算出，
// 所以拿到房號的人都能驗證哪些資料真的是房主寫的，改網頁程式也冒充不了房主
const EC={name:'ECDSA',namedCurve:'P-256'},SIG={name:'ECDSA',hash:'SHA-256'};
const idOf=pub=>short('id:'+pub,12,LOW),codeOf=pub=>short('room:'+pub,10,AL);
async function newKey(){const k=await crypto.subtle.generateKey(EC,true,['sign','verify']),j=await crypto.subtle.exportKey('jwk',k.privateKey);return{d:j.d,pub:b64(new Uint8Array(await crypto.subtle.exportKey('raw',k.publicKey)))}}
async function openKey(k){const r=un64(k.pub);return crypto.subtle.importKey('jwk',{kty:'EC',crv:'P-256',d:k.d,x:b64(r.slice(1,33)),y:b64(r.slice(33,65))},EC,false,['sign'])}

/* 資料表：每個「鍵＋裝置」一格，同一格以時間較新者為準。
   c:*      規則（房主）             q:玩家   休息／移出（房主）
   f:局     已結束的牌局（房主）     g:裝置   允許某支手機代表某玩家（房主）
   s:局     從這一局起是新的一場，並記下前一場結束時的規則（房主）
   p:玩家   名字（本人或房主）       w:裝置   想接手某玩家（該裝置）
   x:局:a:b 這一局的對戰（a、b 或房主）  b:局:玩家 這一局的獎金次數（本人或房主，各裝置相加） */
class Store{
  constructor(code,dev,key,pub){this.code=code;this.dev=dev;this.key=key;this.m=new Map();this.pubs=new Map();this.vk=new Map();this.clock=0;this.host=null;this.pend=new Set();this.pub=pub}
  async addPub(d,pub){if(this.pubs.has(d)||typeof pub!=='string'||pub.length!==87)return;try{if(await idOf(pub)!==d)return;this.vk.set(d,await crypto.subtle.importKey('raw',un64(pub),EC,false,['verify']));this.pubs.set(d,pub);if(await codeOf(pub)===this.code)this.host=d}catch{}}
  text(k,v,t,d){return enc.encode(JSON.stringify([this.code,k,v,t,d]))}
  own(k){return this.m.get(k+'@'+this.dev)?.v}
  put(k,v){const t=Math.max(Date.now(),this.clock+1);this.clock=t;const e={k,v,t,d:this.dev,s:null};this.m.set(k+'@'+this.dev,e);
    const p=crypto.subtle.sign(SIG,this.key,this.text(k,v,t,this.dev)).then(s=>{e.s=b64(new Uint8Array(s));this.pend.delete(p)});this.pend.add(p);return e}
  signed(){return Promise.all([...this.pend])}
  prune(){let n=0;for(const e of this.m.values())if(e.k[0]==='f'&&e.d===this.host)n=Math.max(n,+e.k.slice(2));this.closed=n;
    if(n)for(const[s,e]of this.m)if((e.k[0]==='x'||e.k[0]==='b')&&+e.k.split(':')[1]<=n)this.m.delete(s)}
  load(o){if(o?.e)for(const[k,v,t,d,s]of o.e){this.m.set(k+'@'+d,{k,v,t,d,s});if(t>this.clock)this.clock=t}}
  async merge(o){let n=0;
    if(Array.isArray(o.p))for(const x of o.p.slice(0,60))if(Array.isArray(x)&&typeof x[0]==='string')await this.addPub(x[0],x[1]);
    for(const x of o.e){if(!Array.isArray(x))continue;const[k,v,t,d,s]=x,slot=k+'@'+d;
      if(!valid(k,v)||!Number.isInteger(t)||t<0||t>1e14||typeof s!=='string'||!this.vk.has(d))continue;
      if((k[0]==='x'||k[0]==='b')&&+k.split(':')[1]<=(this.closed||0))continue;
      const old=this.m.get(slot);if(old?old.t>=t:this.m.size>6000)continue;
      try{if(!await crypto.subtle.verify(SIG,this.vk.get(d),un64(s),this.text(k,v,t,d)))continue}catch{continue}
      if((this.m.get(slot)?.t??-1)>=t)continue;
      this.m.set(slot,{k,v,t,d,s});if(t>this.clock)this.clock=t;n++}
    if(n)this.prune();return n}
  pack(list){const e=(list||[...this.m.values()]).filter(e=>e.s),D=new Set(e.map(x=>x.d));if(this.host)D.add(this.host);return{e:e.map(e=>[e.k,e.v,e.t,e.d,e.s]),p:[...D].filter(d=>this.pubs.has(d)).map(d=>[d,this.pubs.get(d)])}}
  digest(){let h=0;for(const[k,e]of this.m){let x=2166136261;for(const c of k+'|'+e.t)x=Math.imul(x^c.charCodeAt(0),16777619);h=(h+(x>>>0))%4294967296}return this.m.size+'-'+h.toString(36)}
}
const isId=s=>typeof s==='string'&&/^[a-z0-9]{12}$/.test(s);
function valid(k,v){
  if(typeof k!=='string'||k.length>60)return false;const p=k.split(':'),n=p.length,rn=s=>/^[1-9]\d{0,3}$/.test(s||''),ob=o=>!!o&&typeof o==='object'&&!Array.isArray(o);
  const num=(lo,hi,x=v)=>typeof x==='number'&&x>=lo&&x<=hi,int=(lo,hi,x=v)=>Number.isInteger(x)&&num(lo,hi,x),pr=(a,b)=>isId(a)&&isId(b)&&a<b;
  switch(p[0]){
    case'c':return n===2&&(p[1]==='at'?num(0,1e15):OLD.test(p[1])?v==='x'||v==='+'||num(0,1e6):Object.hasOwn(DEF,p[1])&&num(0,1e6));
    case'p':return n===2&&isId(p[1])&&ob(v)&&typeof v.n==='string'&&v.n.trim().length>0&&v.n.length<=12&&Number.isFinite(v.o);
    case'q':return n===2&&isId(p[1])&&(typeof v==='boolean'||v==='out');
    case'w':case'g':return n===2&&isId(p[1])&&(isId(v)||(v===null&&p[0]==='g'));
    case'f':return n===2&&rn(p[1])&&ob(v)&&Number.isFinite(v.at)&&Array.isArray(v.ps)&&v.ps.length<=12&&v.ps.every(isId)&&ob(v.x)&&ob(v.b)&&Object.entries(v.x).every(([q,x])=>pr(...q.split(':'))&&int(-3,3,x))&&Object.entries(v.b).every(([q,x])=>isId(q)&&int(0,999,x));
    case's':return n===2&&rn(p[1])&&ob(v)&&Number.isFinite(v.at)&&ob(v.c)&&Object.keys(DEF).every(q=>num(0,1e6,v.c[q]));
    case'x':return n===4&&rn(p[1])&&pr(p[2],p[3])&&(v===null||int(-3,3));
    case'b':return n===3&&rn(p[1])&&isId(p[2])&&int(-999,999);
  }return false}
// 權限在這裡判斷：每支手機都用同一套規則，不合權限的資料一律不採計
function view(s){
  const c={...DEF},H=s.host,E=[...s.m.values()],G={},W={},Q={},F=new Map(),T=[],best={},bon={};
  for(const e of E)if(e.d===H){const i=e.k.slice(2);if(e.k[0]==='g')G[i]=e;else if(e.k[0]==='c')c[i]=e.v;else if(e.k[0]==='q')Q[i]=e.v;else if(e.k[0]==='f')F.set(+i,e.v);else if(e.k[0]==='s'&&!e.v.del)T.push({no:+i,c:e.v.c})}
  T.sort((a,b)=>a.no-b.no);const from=T.at(-1)?.no||1;
  const pid=d=>d!==H&&G[d]?.v||d,no=Math.max(0,...F.keys())+1;
  for(const e of E){const p=e.k.split(':'),who=pid(e.d),h=e.d===H;
    if(p[0]==='w'&&p[1]===e.d&&!h)W[e.d]=e;
    const ok=p[0]==='p'?h||who===p[1]:p[0]==='x'?+p[1]===no&&(h||who===p[2]||who===p[3]):p[0]==='b'?+p[1]===no&&(h||who===p[2]):false;if(!ok)continue;
    if(p[0]==='b')bon[p[2]]=(bon[p[2]]||0)+e.v;
    else{const o=best[e.k];if(!o||e.t>o.t||(e.t===o.t&&e.d>o.d))best[e.k]=e}}
  const used=new Set([...F].flatMap(([n,f])=>f.del||n<from?[]:f.ps)),every=[],live={no,live:true,x:{},raw:bon};
  for(const[k,e]of Object.entries(best)){if(k[0]==='p'){const id=k.slice(2);every.push({id,name:e.v.n.trim(),o:id===H?-1:e.v.o,rest:!!Q[id],out:Q[id]==='out',used:used.has(id)})}else if(e.v!==null)live.x[k.split(':').slice(2).join(':')]=e.v}
  every.sort((a,b)=>a.o-b.o||(a.id<b.id?-1:1));
  const P=every.filter(p=>!p.out||p.used),by=Object.fromEntries(every.map(p=>[p.id,p])),tot={};P.forEach(p=>tot[p.id]=0);
  live.ps=P.filter(p=>!p.rest).map(p=>p.id);
  const all=[...F].sort((a,b)=>a[0]-b[0]).map(([no,f])=>({no,at:f.at,del:!!f.del,x:f.x,raw:f.b,ps:f.ps.filter(p=>by[p])}));if(c.at!==undefined)all.push(live);
  // 分場：每一場各自從零計分；已結束的場次沿用當時的規則，之後改設定不會動到
  const games=[...T.map(t=>({c:t.c,rounds:[]})),{c,rounds:[]}],keep=all.filter(r=>!r.del);
  for(const r of keep){const g=T.filter(t=>t.no<=r.no).length,G=games[g];r.game=g+1;r.i=G.rounds.push(r);r.b={};r.ps.forEach(p=>r.b[p]=Math.max(0,r.raw[p]||0));score(r,G.c)}
  games.forEach((g,i)=>{const now=i===games.length-1;g.no=i+1;g.P=now?P:every.filter(p=>g.rounds.some(r=>r.ps.includes(p.id)));g.tot=now?tot:{};g.P.forEach(p=>g.tot[p.id]=round(g.rounds.reduce((s,r)=>s+(r.d[p.id]||0),0)))});
  const d=s.dev,me=d===H?H:by[pid(d)]&&!by[pid(d)].out?pid(d):null;
  const asks=Object.values(W).filter(e=>by[e.v]&&e.v!==H&&!(G[e.d]&&G[e.d].t>e.t)).map(e=>({dev:e.d,pid:e.v}));
  return{c,P,by,rounds:games.at(-1).rounds,all:keep,game:games.at(-1),past:games.slice(0,-1),from,tot,no,me,isHost:d===H,asks,ask:W[d],said:G[d],every}}
// res(r,a,b)：a 打槍 b 為 1，被打槍為 -1，都沒有為 0。資料裡以 3／-3 記打槍，舊版的輸贏墩數不計分
function res(r,a,b){const v=r.x[PAIR(a,b)]||0;return Math.abs(v)<3?0:(a<b?v:-v)/3}
function score(r,c){
  r.c=c;r.d={};r.det=[];r.ps.forEach(p=>r.d[p]=0);
  r.hr=r.ps.length>=3?r.ps.find(a=>r.ps.every(b=>a===b||res(r,a,b)===1))||null:null;
  for(const w of r.ps)for(const l of r.ps)if(w!==l&&res(r,w,l)===1){const p=r.hr===w?c.ptHr:c.ptGun;r.d[w]+=p;r.d[l]-=p;r.det.push({w,l,p})}
  for(const p of r.ps){const k=r.b[p]*c.ptGun;if(k)for(const q of r.ps)if(q!==p){r.d[p]+=k;r.d[q]-=k}}
  r.empty=!r.det.length&&!r.ps.some(p=>r.b[p]);
  for(const p of r.ps)r.d[p]=round(r.d[p])}
const round=n=>Math.round(n*100)/100||0;
// 輸的人全部付給最大贏家，最大贏家再分給其他贏家。同分時取名單較前面的人，每支手機結果相同
function settle(v){
  const L=v.P.map(p=>({id:p.id,s:v.tot[p.id]})).sort((a,b)=>b.s-a.s),top=L[0];
  if(!top||top.s<=0)return{top:null,pays:[],gets:[]};
  return{top:top.id,pays:L.filter(x=>x.s<0).reverse().map(x=>({from:x.id,to:top.id,amt:-x.s})),gets:L.slice(1).filter(x=>x.s>0).map(x=>({from:top.id,to:x.id,amt:x.s}))}}
