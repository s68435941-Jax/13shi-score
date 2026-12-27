/* ===== 畫面 ===== */
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ls={get(k,d=null){try{return JSON.parse(localStorage.getItem('s13b:'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('s13b:'+k,JSON.stringify(v))}catch{}}};
const clean=s=>String(s).toUpperCase().replace(/[^A-Z0-9]/g,''),okCode=c=>/^[A-HJ-NP-Z2-9]{10}$/.test(c);
const sg=n=>n>0?'+'+n:String(n),cls=n=>n>0?'pos':'neg';
let code='',S,N,V,me=null,host=false,tab='now',cur=0,who=null,sheet='',late=false,seen=new Set(),lastGame=0,lastMax=0;

function save(){ls.set('room:'+code,S.pack())}
function put(...kv){const out=[];for(let i=0;i<kv.length;i+=2)out.push(S.put(kv[i],kv[i+1]));S.prune();N.edit(out);refresh()}
const at=()=>V.all.find(r=>r.no===cur);
// 改一局：進行中的局各自記；已結束的局由房主重新簽一份完整結果
function change(kind,key,fn){const r=at();if(!r)return;
  if(r.live)return put(kind+':'+r.no+':'+key,fn(S.own(kind+':'+r.no+':'+key)));
  if(!host)return;const f=structuredClone(S.own('f:'+r.no)),v=fn(f[kind][key]);if(v===null)delete f[kind][key];else f[kind][key]=v;put('f:'+r.no,f)}
function refresh(){V=view(S);me=V.me;host=V.isHost;N.me=me;const live=V.c.at===undefined?0:V.no;
  if(live!==lastMax){if(!cur||cur===lastMax||!at()){cur=live;if(lastMax&&live>lastMax&&(tab==='now'||V.game.no>lastGame))toast(V.game.no>lastGame?'新的一場開始了，分數從零算':'現在是第 '+idx(live)+' 局')}lastMax=live}
  lastGame=V.game.no;
  if(!at())cur=live;
  render();if(sheet==='next'&&!at()?.empty){sheet='';draw()}}
const idx=no=>V.all.find(r=>r.no===no)?.i,nm=id=>esc(V.by[id]?.name??'?');

// 手指按著時不重畫，否則按鈕會在放開前被換掉而漏點；內容沒變也不重畫
let down=0,again=false;
addEventListener('pointerdown',()=>{down=Date.now()},true);
for(const t of['pointerup','pointercancel'])addEventListener(t,()=>{setTimeout(()=>{down=0;if(again){again=false;render()}},60)},true);
const html=(e,h)=>{if(e._h!==h){e._h=h;e.innerHTML=h}};
function render(force){
  if(!code)return;
  if(!force&&down&&Date.now()-down<1500){again=true;return}
  const ready=V.c.at!==undefined;
  if(!ready||!me)return join(ready);
  $('#home').hidden=true;$('#app').hidden=false;
  const r=at();
  if(!host)who=me;else if(!who||!r.ps.includes(who))who=r.ps.includes(me)?me:r.ps[0]||null;
  net();
  const on=new Set(N.online().map(p=>p.p));on.add(me);
  $('#board').style.setProperty('--n',V.P.length>4?3:Math.max(V.P.length,2));
  html($('#board'),V.P.map(p=>{const d=r?.d[p.id];return`<button class="seat${p.id===me?' me':''}${p.rest?' rest':''}" data-a="who" data-v="${p.id}"><span class="${on.has(p.id)?'on':''}">${esc(p.name)}</span><b class="${cls(V.tot[p.id])}">${V.tot[p.id]}</b><small>${p.rest&&d===undefined?'休息':d===undefined?'':'本局 '+sg(d)}</small></button>`}).join(''));
  document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('sel',b.dataset.v===tab);b.setAttribute('aria-current',b.dataset.v===tab?'page':'false')});
  const M=$('#main'),f=document.activeElement;
  if(!(tab==='set'&&M.contains(f)&&/INPUT|SELECT/.test(f.tagName)&&M.dataset.t==='set'))html(M,({now,log,pay,set})[tab](r));
  M.dataset.t=tab;
  const nx=$('#next');nx.hidden=tab!=='now'||!host;
  if(!r.live)html(nx,`<button class="wide key" data-a="live">改完了，回到第 ${idx(V.no)} 局</button>`);
  else html(nx,`<button class="wide key" data-a="next" ${r.ps.length<2?'disabled':''}>下一局</button>`);
}
function net(){const u=N.up(),o=N.online().length,e=$('#sync');e.className='sync'+(u?'':' off');e.querySelector('span').textContent=u?(o?`同步中，另有 ${o} 支手機在線`:'已連線，等其他人加入'):'連線中，先記沒關係，會自動補上'}

const asks=()=>host?V.asks.map(a=>`<div class="note"><p><b>有支手機說自己是「${nm(a.pid)}」</b><br>允許後，它可以填${nm(a.pid)}的牌局。</p><div class="chips" style="margin-top:10px"><button class="key" data-a="allow" data-v="${a.dev}" data-o="${a.pid}">允許</button><button data-a="deny" data-v="${a.dev}">拒絕</button></div></div>`).join(''):'';
function now(r){
  if(r.ps.length<2)return asks()+`<section><h2>第 ${idx(r.no)} 局</h2><p>目前上場 ${r.ps.length} 人。${host?'按上方「邀請」把連結傳給朋友，或到「設定」新增沒帶手機的人。':'等其他人加入就可以開始。'}</p>${host?'<button class="key" data-a="invite">邀請朋友</button>':''}</section>`;
  if(!r.ps.includes(who))return`<section><h2>第 ${idx(r.no)} 局，你這局休息</h2><p class="dim">要上場請房主到「設定」把你加回來。</p></section>`+table(r);
  const opp=r.ps.filter(p=>p!==who);
  const old=!r.live,b=r.b[who],get=b*r.c.ptGun*(r.ps.length-1);
  return asks()+`<section><div class="head"><h2>${old?'修改':''}${r.game!==V.game.no?`第 ${r.game} 場`:''}第 ${idx(r.no)} 局，${nm(who)}的牌</h2></div>
  ${host?`<div class="chips" role="group" aria-label="幫誰輸入">${r.ps.map(p=>`<button data-a="who" data-v="${p}" class="${p===who?'sel':''}">${nm(p)}${p===me?'（我）':''}</button>`).join('')}</div>`:''}
  <p class="dim">你打槍誰就按誰，沒有就不用按。對方手機會顯示被你打槍，再按一次可取消。${host?'要取消別人的打槍，先在上面切換到打槍的那個人。':'按錯的話請按的人取消，或找房主改。'}${host?'':'填完等房主換下一局。'}</p></section>
  ${r.hr?`<p class="note"><b>${nm(r.hr)} 全壘打！</b>每家付 ${r.c.ptHr} 分</p>`:''}
  <section class="vss">${opp.map(o=>{const v=res(r,who,o);return`<div class="vs"><b>對 ${nm(o)}</b>${v<0?`<span class="hit">被${nm(o)}打槍</span>`:`<button data-a="vs" data-o="${o}" aria-pressed="${v>0}" aria-label="打槍 ${nm(o)}" class="${v>0?'w':''}">打槍</button>`}</div>`}).join('')}</section>
  <section class="bonus"><h2>${nm(who)}的特殊牌型</h2><p class="dim">按一下向每家收一次獎金，每次 ${r.c.ptGun} 分</p>
  <div class="tap"><button data-a="bonus" data-v="-1" aria-label="少收一次" ${b?'':'disabled'}>−</button><output>${b}<small> 次</small></output><button class="plus" data-a="bonus" data-v="1">＋1 次</button></div>
  <p class="dim">${b?`共收 ${round(get)} 分。`:''}彩金 1 次，彩金鐵支 3 次，五枚 3 次，彩金五枚 5 次</p></section>`+table(r)}
const table=r=>`<section><h2>這一局的結果</h2>${r.empty?'<p class="dim">還沒有人打槍或收獎金。</p>':''}<div class="list">${r.det.map(x=>`<div class="row"><span>${nm(x.w)} 打槍 ${nm(x.l)}</span><span>${x.p} 分</span></div>`).join('')}${r.ps.filter(p=>r.b[p]).map(p=>`<div class="row"><span>${nm(p)} 特殊牌型 ${r.b[p]} 次</span><span>每家 ${round(r.b[p]*r.c.ptGun)} 分</span></div>`).join('')}</div></section>`
const real=g=>g.rounds.filter(r=>!r.live||!r.empty),hm=t=>new Date(t).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false});
const rows=L=>[...L].reverse().map(r=>`<div class="rd"><div class="head"><h3>第 ${r.i} 局${r.hr?`，${nm(r.hr)}全壘打`:''}</h3>${host?`<span><button data-a="fix" data-v="${r.no}">修改</button>${r.live?'':` <button data-a="del" data-v="${r.no}">刪除</button>`}</span>`:''}</div><div class="cells" style="--n:${Math.min(r.ps.length,6)}">${r.ps.map(p=>`<div><span>${nm(p)}</span><b class="${cls(r.d[p])}">${sg(r.d[p])}</b></div>`).join('')}</div></div>`).join('');
function bill(g){const T=settle(g),row=t=>`<div class="pay"><span>${nm(t.from)}</span><b>${t.amt} 分<small>付給</small></b><span>${nm(t.to)}</span></div>`;
  return`${T.top?`<section><h2>輸的人先付給${nm(T.top)}</h2><div>${T.pays.map(row).join('')}</div></section>${T.gets.length?`<section><h2>${nm(T.top)}再轉給其他贏家</h2><div>${T.gets.map(row).join('')}</div></section>`:''}`:'<section><h2>目前大家打平</h2></section>'}
  <section><h2>總分</h2><div class="list">${[...g.P].sort((a,b)=>g.tot[b.id]-g.tot[a.id]).map(p=>`<div class="row"><span>${esc(p.name)}</span><b class="${cls(g.tot[p.id])}">${sg(g.tot[p.id])} 分</b></div>`).join('')}</div>
  <button class="key" data-a="copypay" data-v="${g.no}">複製結算，貼到群組</button></section>`}
function log(){const L=real(V.game),n=V.past.length;
  return`<section><h2>${n?`第 ${n+1} 場，`:''}${L.length?`已記 ${L.length} 局`:'還沒有紀錄'}</h2>${L.length?'':'<p class="dim">記下第一局後會列在這裡，房主可以回頭修改。</p>'}
  ${host&&L.length?'<button data-a="newgame">開始新的一場，分數歸零</button>':''}${rows(L)}</section>
  ${n?`<section><h2>之前的場次</h2>${[...V.past].reverse().map(g=>{const R=real(g),o=seen.has(g.no);return`<div class="rd"><div class="head"><div><h3>第 ${g.no} 場，${R.length} 局</h3>${R.length?`<p class="dim">${hm(R[0].at)} 到 ${hm(R.at(-1).at)}</p>`:''}</div><button data-a="game" data-v="${g.no}" aria-expanded="${o}">${o?'收起':'查看'}</button></div>
  ${o?`<div class="old">${R.length?bill(g)+`<section><h2>每一局</h2><div>${rows(R)}</div></section>`:''}${host&&g.no===n?'<button data-a="rejoin">接回這一場繼續記</button>':''}</div>`:''}</div>`}).join('')}</section>`:''}`}
function pay(){const n=V.past.length;return(n?`<section><h2>第 ${n+1} 場結算</h2><p class="dim">只算這一場。之前的場次在「紀錄」。</p>${real(V.game).length?'':`<button data-a="past" data-v="${n}">看第 ${n} 場的結算</button>`}</section>`:'')+(n&&!real(V.game).length?'':bill(V.game))}
function set(){const c=V.c,I=(k,l)=>`<label class="set" for="c-${k}"><span>${l}</span><input id="c-${k}" data-c="${k}" type="number" inputmode="decimal" min="0" step="any" value="${c[k]}"></label>`,
  rules=host?`<p class="dim">全房間共用，修改後這一場的每一局都會重算，之前的場次不變。</p>${I('ptGun','打槍幾分')}${I('ptHr','全壘打每家幾分')}<p class="note" id="eg">${eg()}</p>`:`<p class="note">${eg()}</p><p class="dim">只有房主能修改規則、換下一局和改之前的局。</p>`;
  return asks()+`<section><h2>計分規則</h2>${rules}</section>
  <section><h2>${host?'玩家':'你的名字'}</h2>${host?'<p class="dim">休息的人這一局起不列入，之前的分數會保留。</p>':''}${(host?V.every:V.every.filter(p=>p.id===me)).map(p=>p.out?`<div class="row"><span class="dim">${esc(p.name)}（已移出）</span><button data-a="rest" data-v="${p.id}" style="flex:none">恢復</button></div>`:`<div class="row"><input id="n-${p.id}" aria-label="玩家名字" data-n="${p.id}" maxlength="12" value="${esc(p.name)}">${host?`<button data-a="rest" data-v="${p.id}" style="flex:none">${p.rest?'上場':'休息'}</button>${p.id===me?'':`<button data-a="out" data-v="${p.id}" style="flex:none">移出</button>`}`:''}</div>`).join('')}
  ${host?`<form id="add"><label for="newname">新增沒帶手機的人</label><div class="row" style="border:0;padding:0"><input id="newname" maxlength="12" autocomplete="off" placeholder="名字"><button style="flex:none">新增</button></div></form>`:''}</section>
  <section><h2>這支手機</h2>${host?`<p>你是房主。重新整理或關掉再開都還是房主。</p><button data-a="backup">複製房主備用連結</button><p class="dim">換手機、換瀏覽器或清除瀏覽資料後，要用這個連結才能恢復房主身分。拿到它的人就能當房主，不要傳給別人。</p>`:''}<button data-a="leave">離開房間</button><p class="dim">離開後分數仍保留，用同一個瀏覽器打開同一個連結就能回來。</p></section>`}
const eg=()=>`打槍一家收 ${V.c.ptGun} 分。獎金跟打槍同分，每次向每家收 ${V.c.ptGun} 分。全壘打每家共收 ${V.c.ptHr} 分，不另外加打槍的分數。`;

/* 首頁與加入 */
const hero=`<div class="hero"><h1>十三支計分</h1><p>每人一支手機，分數同步，最後一次結清。</p><svg viewBox="0 0 680 210" aria-hidden="true">${[3,5,5].map((n,row)=>Array.from({length:n},(_,i)=>{const x=340+(i-(n-1)/2)*92-41,y=10+row*62,s='♠♥♣♦'[(i+row)%4],R=(i+row)%2,t=[['Q','Q','K'],['7','7','7','9','9'],['10','J','Q','K','A']][row][i];return`<g transform="translate(${x} ${y})"><rect x="3" y="4" width="82" height="118" rx="8" fill="#6d080e"/><rect width="82" height="118" rx="8" fill="#fff"/><text x="9" y="30" font-size="26" font-weight="700" font-family="Georgia,serif" fill="${R?'#b3151d':'#17100f'}">${t}</text><text x="${t==='10'?42:34}" y="29" font-size="22" fill="${R?'#b3151d':'#17100f'}">${s}&#xFE0E;</text></g>`}).join('')).join('')}</svg></div>`;
function home(msg=''){$('#app').hidden=true;const h=$('#home');h.hidden=false;const L=ls.get('rooms',[]);
  h.innerHTML=hero+`<main>${msg?`<p class="note">${msg}</p>`:''}
  ${L.length?`<section><h2>回到之前的房間</h2>${L.slice(0,3).map(x=>`<button data-a="open" data-v="${esc(x.c)}">${esc(fmt(x.c))}，${new Date(x.t).toLocaleString('zh-TW',{month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})}</button>`).join('')}</section>`:''}
  <form id="new"><h2>開新房間</h2><label for="myname">你的名字<input id="myname" required maxlength="12" autocomplete="nickname" value="${esc(ls.get('name',''))}"></label><button class="key">開房間</button></form>
  <form id="enter"><h2>加入朋友的房間</h2><label for="roomcode">10 碼房號<input id="roomcode" required autocomplete="off" autocapitalize="characters" placeholder="ABCDE-FGHJK"></label><button>加入</button></form></main>`}
function join(ready){$('#app').hidden=true;const h=$('#home');h.hidden=false;
  const gone=V.by[S.dev]?.out,wait=V.asks.find(a=>a.dev===S.dev),no=V.ask&&V.said&&V.said.t>V.ask.t&&!V.said.v,L=V.P.filter(p=>p.id!==S.host&&!p.out);
  const key='j'+[ready,late,gone,!!wait,no,...L.map(p=>p.id+p.name)].join();if(h.dataset.k===key)return;const keep=$('#joinname')?.value;h.dataset.k=key;
  h.innerHTML=hero+`<main>${!ready?`<section><h2>正在找房間 ${esc(fmt(code))}</h2><p>${late?'還沒收到資料。請確認房號正確，並請房主打開計分網頁，這裡會自動繼續。':'連上後會自動進入，通常只要幾秒。'}</p></section>`
  :gone?'<section><h2>房主已把你移出</h2><p>要回來的話，請房主到「設定」按「恢復」。</p></section>'
  :wait?`<section><h2>等房主允許</h2><p>請房主在他的畫面上允許你使用「${nm(wait.pid)}」，允許後會自動進入。</p></section>`
  :`<form id="joinf"><h2>加入牌局</h2>${no?'<p class="note">房主沒有允許剛才的名字，請重新選擇。</p>':''}<label for="joinname">你的名字<input id="joinname" required maxlength="12" value="${esc(keep??ls.get('name',''))}"></label><button class="key">加入</button></form>${L.length?`<section><h2>名單上已經有你？</h2><p class="dim">換了手機，或房主已經先幫你加好名字，就點自己的名字，再請房主允許。</p><div class="chips">${L.map(p=>`<button data-a="be" data-v="${p.id}">${esc(p.name)}</button>`).join('')}</div></section>`:''}`}<button data-a="leave">回首頁</button></main>`}
const fmt=c=>c.slice(0,5)+'-'+c.slice(5);
const order=()=>Date.now(),full=()=>V.every.filter(p=>!p.out).length>=8&&!toast('房間已滿 8 人');
// name：開新房間的房主名字；key：房主備用連結帶來的金鑰
async function enter(c,name,key){
  if(!crypto.subtle)return home('這個網址不是 https，瀏覽器不允許加密同步。請改用 https 網址開啟。');
  try{
    let K=key||(c&&ls.get('key:'+c)),sk;if(!K)K=await newKey();
    if(name)c=await codeOf(K.pub);
    if(key&&await codeOf(K.pub)!==c)throw 0;
    sk=await openKey(K);ls.set('key:'+c,K);
    const store=new Store(c,await idOf(K.pub),sk),old=ls.get('room:'+c);for(const[d,p]of[[store.dev,K.pub],...(old?.p||[])])await store.addPub(d,p);
    store.load(old);store.prune();S=store;code=c;
  }catch{return home('無法開啟這個房間，連結可能不完整。')}
  cur=lastMax=0;N=new Net(S,{state:()=>{if(!$('#app').hidden)render()},data:()=>{save();refresh()},save});
  history.replaceState(null,'','#'+code);remember();
  if(name){S.put('c:at',Date.now());S.put('p:'+S.dev,{n:name,o:1});await S.signed();save();sheet='invite'}
  refresh();draw();
  N.start(code);setTimeout(()=>{late=true;if(!me||V.c.at===undefined)render()},9000);setInterval(()=>{if(!$('#app').hidden)net()},5000)}
function remember(){ls.set('rooms',[{c:code,t:Date.now()},...ls.get('rooms',[]).filter(x=>x.c!==code)].slice(0,8))}

/* 彈出頁與提示 */
const url=()=>location.href.split('#')[0]+'#'+code;
function draw(){const e=$('#sheet');e.hidden=!sheet;if(sheet)$('#toast').hidden=true;if(!sheet)return e.innerHTML='';
  let h='';
  if(sheet==='invite'){const q=qrcode(0,'M');q.addData(url());q.make();const local=!/^https?:$/.test(location.protocol);
    h=`<h2>邀請朋友加入</h2>${local?'<p class="note">目前是直接開電腦裡的檔案，朋友的手機打不開。先把網頁放上網路，再從那個網址開房間。</p>':`<div class="qr">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div>`}<p class="code">${fmt(code)}</p><p class="dim">用手機相機掃描，或開啟同一個網址輸入房號。加入的人只能填自己這一局的結果，規則和舊局只有房主能改。</p>${local?'':'<button class="key" data-a="share">傳送連結</button>'}<button data-a="close">關閉</button>`}
  if(sheet==='next'){h=`<h2>這局沒有人打槍或收獎金</h2><p class="dim">換局後其他人就不能再填這一局，你之後可以到「紀錄」修改。</p><button class="key" data-a="nextok">沒錯，下一局</button><button data-a="close">再等一下</button>`}
  if(sheet==='newgame'){const l=V.all.at(-1);h=`<h2>結束第 ${V.game.no} 場，開始新的一場？</h2><p>大家的分數會從零開始，玩家和計分設定不變。這一場的 ${real(V.game).length} 局和結算會留在「紀錄」，隨時可以查看。</p>${l.live&&!l.empty?`<p class="note">第 ${l.i} 局還在進行，會先記到這一場。請確認大家都按完了。</p>`:''}<button data-a="close">先不要</button><button class="key" data-a="newok">開始新的一場</button>`}
  e.innerHTML=`<div role="dialog" aria-modal="true">${h}</div>`;e.querySelector('button')?.focus({preventScroll:true})}
let tt,undo;function toast(m,u){undo=u;const e=$('#toast');e.hidden=false;e.innerHTML=`<span>${esc(m)}</span>${u?'<button data-a="undo">復原</button>':''}`;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,u?7000:2500)}
async function copy(t,m){let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch{}a.remove()}toast(ok?m:'無法複製，請長按選取')}
const seal=r=>{const x={};for(const d of r.det)x[PAIR(d.w,d.l)]=d.w<d.l?3:-3;return{at:Date.now(),ps:r.ps,x,b:Object.fromEntries(r.ps.filter(p=>r.b[p]).map(p=>[p,r.b[p]]))}};
function goNext(){sheet='';draw();const r=at();if(!host||!r?.live||r.ps.length<2)return;who=null;tab='now';put('f:'+r.no,seal(r));scrollTo(0,0)}
// 一律先結束目前這一局再開新場，斷線手機晚到的舊紀錄才不會跑進新的一場
function newGame(){sheet='';draw();const r=V.all.at(-1);if(!host||!real(V.game).length)return;who=null;tab='now';cur=lastMax;
  const k='s:'+(r.no+1),v={at:Date.now(),c:{ptGun:V.c.ptGun,ptHr:V.c.ptHr}};put('f:'+r.no,{...seal(r),del:r.empty},k,v);scrollTo(0,0);toast('新的一場開始了',()=>rejoin(k))}
function rejoin(k='s:'+V.from){const v=S.own(k);if(host&&v&&!v.del){put(k,{...v,del:true});toast('已接回，分數繼續累計',()=>put(k,v))}}
const line=t=>`${V.by[t.from].name} 付 ${V.by[t.to].name} ${t.amt} 分`;
const act={
  tab:v=>{tab=v;if(v==='now')cur=lastMax;render();scrollTo(0,0)},
  who:v=>{if(!host||!at()?.ps.includes(v))return;who=v;tab='now';render()},
  // 被對方打槍時不能反過來按，要由對方或房主先取消
  vs:(v,b)=>{const o=b.dataset.o,x=res(at(),who,o);if(x<0)return;change('x',PAIR(who,o),()=>x?null:who<o?3:-3)},
  bonus:v=>{const r=at();if(r.b[who]+ +v<0)return;change('b',who,o=>(o||0)+ +v-Math.min(0,r.raw[who]||0))},
  next:()=>{if(at().empty){sheet='next';draw()}else goNext()},nextok:goNext,
  live:()=>{cur=lastMax;who=null;render();scrollTo(0,0)},
  fix:v=>{cur=+v;who=null;tab='now';render();scrollTo(0,0)},
  del:v=>{const k='f:'+v,n=idx(+v);put(k,{...S.own(k),del:true});toast('已刪除第 '+n+' 局',()=>put(k,{...S.own(k),del:false}))},
  allow:(v,b)=>put('g:'+v,b.dataset.o),deny:v=>put('g:'+v,null),
  undo:()=>{$('#toast').hidden=true;undo?.()},
  rest:v=>put('q:'+v,V.by[v].out?false:!V.by[v].rest),
  out:v=>{const o=V.by[v].rest;put('q:'+v,'out');toast('已移出 '+V.by[v].name,()=>put('q:'+v,o))},
  be:v=>put('w:'+S.dev,v),
  backup:()=>{const k=ls.get('key:'+code);copy(url()+'-'+k.d+'.'+k.pub,'已複製，請自己收好')},
  invite:()=>{sheet='invite';draw()},close:()=>{sheet='';draw()},
  share:async()=>{if(navigator.share)try{return await navigator.share({title:'十三支計分',text:'十三支計分，房號 '+fmt(code),url:url()})}catch(e){if(e.name==='AbortError')return}copy(url(),'已複製連結')},
  copypay:v=>{const g=[...V.past,V.game][v-1],T=settle(g);copy([(V.past.length?`十三支第 ${g.no} 場結算`:'十三支結算')+'，共 '+real(g).length+' 局',...[...g.P].sort((a,b)=>g.tot[b.id]-g.tot[a.id]).map(p=>`${p.name}：${sg(g.tot[p.id])} 分`),...(T.top?['','輸的人先付給 '+V.by[T.top].name,...T.pays.map(line),...(T.gets.length?['',V.by[T.top].name+' 再轉給其他贏家',...T.gets.map(line)]:[])]:[])].join('\n'),'已複製結算')},
  newgame:()=>{sheet='newgame';draw()},newok:newGame,rejoin:()=>rejoin(),
  game:v=>{seen.has(+v)?seen.delete(+v):seen.add(+v);render()},past:v=>{seen.add(+v);act.tab('log')},
  open:v=>{location.hash=v},
  leave:()=>{N?.snap();setTimeout(()=>{history.replaceState(null,'',location.href.split('#')[0]);location.reload()},150)}
};
document.addEventListener('click',e=>{if(e.target.id==='sheet')return act.close();const b=e.target.closest('[data-a]');if(b&&!b.disabled){down=0;act[b.dataset.a](b.dataset.v,b)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet)act.close()});
document.addEventListener('change',e=>{const d=e.target.dataset;
  if(d.c&&host){const v=parseFloat(e.target.value);if(!(v>=0&&v<=1e6)){e.target.value=V.c[d.c];return toast('請輸入 0 以上的數字')}put('c:'+d.c,v);$('#eg')&&($('#eg').textContent=eg())}
  if(d.n){const n=e.target.value.trim();if(!n)return e.target.value=V.by[d.n].name;put('p:'+d.n,{n,o:V.by[d.n].o})}});
document.addEventListener('submit',e=>{e.preventDefault();const f=e.target.id;
  if(f==='new'){const n=$('#myname').value.trim();if(!n)return;ls.set('name',n);enter('',n)}
  if(f==='enter'){const c=clean($('#roomcode').value);if(!okCode(c))return home('房號是 10 碼英文和數字，不含 0、1、I、O。');enter(c)}
  if(f==='joinf'){const n=$('#joinname').value.trim();if(!n)return;if(full())return;ls.set('name',n);put('p:'+S.dev,{n,o:order()})}
  if(f==='add'){const n=$('#newname').value.trim();if(!n)return;if(!host||full())return;document.activeElement.blur();put('p:'+rid(12),{n,o:order()});toast('已新增 '+n)}});
addEventListener('hashchange',()=>location.reload());
{const[c,k]=[location.hash.slice(1,11).toUpperCase(),location.hash.slice(12).split('.')];
if(okCode(c)&&location.hash.length>12){history.replaceState(null,'','#'+c);enter(c,'',{d:k[0],pub:k[1]||''})}
else if(okCode(c))enter(c);else home(location.hash.length>1?'連結裡的房號不完整，請重新掃描或輸入房號。':'')}
