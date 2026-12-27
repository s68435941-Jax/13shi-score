/* ===== 畫面 ===== */
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ls={get(k,d=null){try{return JSON.parse(localStorage.getItem('s13b:'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('s13b:'+k,JSON.stringify(v))}catch{}}};
const clean=s=>String(s).toUpperCase().replace(/[^A-Z0-9]/g,''),okCode=c=>/^[A-HJ-NP-Z2-9]{10}$/.test(c);
const sg=n=>n>0?'+'+n:String(n),cls=n=>n>0?'pos':'neg';
let code='',S,N,V,me=null,host=false,tab='now',cur=0,who=null,ties=false,sheet='',late=false,lastMax=0;

function save(){ls.set('room:'+code,S.pack())}
function put(...kv){const out=[];for(let i=0;i<kv.length;i+=2)out.push(S.put(kv[i],kv[i+1]));S.prune();N.edit(out);refresh()}
const at=()=>V.rounds.find(r=>r.no===cur);
// 改一局：進行中的局各自記；已結束的局由房主重新簽一份完整結果
function change(kind,key,fn){const r=at();if(!r)return;
  if(r.live)return put(kind+':'+r.no+':'+key,fn(S.own(kind+':'+r.no+':'+key)));
  if(!host)return;const f=structuredClone(S.own('f:'+r.no)),v=fn(f[kind][key]);if(v===null)delete f[kind][key];else f[kind][key]=v;put('f:'+r.no,f)}
function refresh(){V=view(S);me=V.me;host=V.isHost;N.me=me;const live=V.c.at===undefined?0:V.no;
  if(live!==lastMax){if(!cur||cur===lastMax||!at()){cur=live;if(lastMax&&live>lastMax&&tab==='now')toast('現在是第 '+idx(live)+' 局')}lastMax=live}
  if(!at())cur=live;
  render();if(sheet==='next')draw()}
const idx=no=>V.rounds.findIndex(r=>r.no===no)+1,nm=id=>esc(V.by[id]?.name??'?');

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
  else html(nx,`<button class="wide key" data-a="next" ${!r||r.empty?'disabled':''}>${r&&!r.empty&&r.miss?`下一局（還有 ${r.miss} 組沒填）`:'下一局'}</button>`);
}
function net(){const u=N.up(),o=N.online().length,e=$('#sync');e.className='sync'+(u?'':' off');e.querySelector('span').textContent=u?(o?`同步中，另有 ${o} 支手機在線`:'已連線，等其他人加入'):'連線中，先記沒關係，會自動補上'}

const txt=(v,p)=>v===null?'未填':v===3?'打槍':v===-3?'被打槍':v===0?'平手':(v>0?'贏 ':'輸 ')+Math.abs(v)+' 墩';
const asks=()=>host?V.asks.map(a=>`<div class="note"><p><b>有支手機說自己是「${nm(a.pid)}」</b><br>允許後，它可以填${nm(a.pid)}的牌局。</p><div class="chips" style="margin-top:10px"><button class="key" data-a="allow" data-v="${a.dev}" data-o="${a.pid}">允許</button><button data-a="deny" data-v="${a.dev}">拒絕</button></div></div>`).join(''):'';
function now(r){
  if(r.ps.length<2)return asks()+`<section><h2>第 ${idx(r.no)} 局</h2><p>目前上場 ${r.ps.length} 人。${host?'按上方「邀請」把連結傳給朋友，或到「設定」新增沒帶手機的人。':'等其他人加入就可以開始。'}</p>${host?'<button class="key" data-a="invite">邀請朋友</button>':''}</section>`;
  if(!r.ps.includes(who))return`<section><h2>第 ${idx(r.no)} 局，你這局休息</h2><p class="dim">要上場請房主到「設定」把你加回來。</p></section>`+table(r);
  const opp=r.ps.filter(p=>p!==who),B=(a,v,l,c)=>{const s=res(r,who,a)===v;return`<button data-a="vs" data-o="${a}" data-v="${v}" aria-pressed="${s}" class="${s?c:''}">${l}</button>`};
  const old=!r.live,b=r.b[who],get=b*V.c.bonus*(r.ps.length-1);
  return asks()+`<section><div class="head"><h2>${old?'修改':''}第 ${idx(r.no)} 局，${nm(who)}的牌</h2></div>
  ${host?`<div class="chips" role="group" aria-label="幫誰輸入">${r.ps.map(p=>`<button data-a="who" data-v="${p}" class="${p===who?'sel':''}">${nm(p)}${p===me?'（我）':''}</button>`).join('')}</div>`:''}
  <p class="dim">每組對戰只要其中一人填，對方手機會自動顯示相反結果。再按一次可清除。${host?'':'填完等房主換下一局。'}</p></section>
  ${r.hr?`<p class="note"><b>${nm(r.hr)} 全壘打！</b>每家付 ${hrPts(V.c)} 分</p>`:''}
  <section>${opp.map(o=>{const v=res(r,who,o),d=r.det.find(x=>PAIR(x.a,x.b)===PAIR(who,o));
    return`<div class="vs"><div class="head"><b>對 ${nm(o)}</b><span class="${v>0?'pos':'dim'}">${v===null?'未填':txt(v)+'　'+sg(v<0?-d.p:d.p)}</span></div>
    <div class="four">${B(o,3,'打槍','w')}${B(o,1,'贏 1 墩','w')}${B(o,-1,'輸 1 墩','l')}${B(o,-3,'被打槍','l')}</div>
    ${ties||v===2||v===-2||v===0?`<div class="four three">${B(o,2,'贏 2 墩','w')}${B(o,0,'平手','l')}${B(o,-2,'輸 2 墩','l')}</div>`:''}</div>`}).join('')}
  <button class="link" data-a="ties">${ties?'收起平墩選項':'有平墩？顯示更多結果'}</button>
  <p class="dim">「贏 1 墩」是互抵後的淨勝，也就是贏兩墩輸一墩。</p></section>
  <section class="bonus"><h2>${nm(who)}的特殊牌型</h2><p class="dim">按一下向每家收一次獎金，每次 ${V.c.bonus} 分</p>
  <div class="tap"><button data-a="bonus" data-v="-1" aria-label="少收一次" ${b?'':'disabled'}>−</button><output>${b}<small> 次</small></output><button class="plus" data-a="bonus" data-v="1">＋1 次</button></div>
  <p class="dim">${b?`共收 ${round(get)} 分。`:''}彩金 1 次，彩金鐵支 3 次，五枚 3 次，彩金五枚 5 次</p></section>`+table(r)}
const table=r=>`<section><h2>全桌對戰${r.miss?`，還差 ${r.miss} 組`:'，都填好了'}</h2><div class="list">${r.det.map(x=>{const[w,l]=x.v>=0?[x.a,x.b]:[x.b,x.a];return`<div class="row"><span>${x.v===null?`${nm(x.a)} 對 ${nm(x.b)}`:x.v===0?`${nm(x.a)} 和 ${nm(x.b)}`:Math.abs(x.v)===3?`${nm(w)} 打槍 ${nm(l)}`:`${nm(w)} 贏 ${nm(l)}`}</span>${x.v===null?'<span class="miss">未填</span>':`<span>${x.p} 分</span>`}</div>`}).join('')}${r.ps.filter(p=>r.b[p]).map(p=>`<div class="row"><span>${nm(p)} 特殊牌型 ${r.b[p]} 次</span><span>每家 ${round(r.b[p]*V.c.bonus)} 分</span></div>`).join('')}</div></section>`
function log(){const L=[...V.rounds].reverse().filter(r=>!r.empty);
  return`<section><h2>${L.length?`已記 ${L.length} 局`:'還沒有紀錄'}</h2>${L.length?'':'<p class="dim">填完第一局後會列在這裡，房主可以回頭修改。</p>'}${L.map(r=>`<div class="rd"><div class="head"><h3>第 ${idx(r.no)} 局${r.miss?`<span class="pos">，缺 ${r.miss} 組</span>`:''}${r.hr?`，${nm(r.hr)}全壘打`:''}</h3>${host?`<span><button data-a="fix" data-v="${r.no}">修改</button>${r.live?'':` <button data-a="del" data-v="${r.no}">刪除</button>`}</span>`:''}</div><div class="cells" style="--n:${Math.min(r.ps.length,6)}">${r.ps.map(p=>`<div><span>${nm(p)}</span><b class="${cls(r.d[p])}">${sg(r.d[p])}</b></div>`).join('')}</div></div>`).join('')}</section>`}
function pay(){const T=settle(V),m=V.rounds.reduce((n,r)=>n+(r.empty?0:r.miss),0),k=V.c.rate;
  return`<section><h2>${T.length?'這樣付最省事':'目前不用付錢'}</h2>${m?`<p class="note">還有 ${m} 組對戰沒填，金額可能會變。房主可以到「紀錄」補。</p>`:''}
  <div>${T.map(t=>`<div class="pay"><span>${nm(t.from)}</span><b>${t.amt} 元<small>付給</small></b><span>${nm(t.to)}</span></div>`).join('')}</div></section>
  <section><h2>總分</h2><div class="list">${[...V.P].sort((a,b)=>V.tot[b.id]-V.tot[a.id]).map(p=>`<div class="row"><span>${esc(p.name)}</span><b class="${cls(V.tot[p.id])}">${sg(V.tot[p.id])} 分${k===1?'':`，${sg(round(V.tot[p.id]*k))} 元`}</b></div>`).join('')}</div>
  <button class="key" data-a="copypay">複製結算，貼到群組</button><p class="dim">1 分 = ${k} 元，房主可在「設定」修改。</p></section>`}
function set(){const c=V.c,dis=host?'':'disabled',I=(k,l)=>`<label class="set" for="c-${k}"><span>${l}</span><input id="c-${k}" data-c="${k}" type="number" inputmode="decimal" min="0" step="any" value="${c[k]}"></label>`,
  X=(k,l)=>`<div class="set two"><label for="c-${k}">${l}</label><select id="c-${k}Mode" data-c="${k}Mode" aria-label="${l}算法"><option value="x" ${c[k+'Mode']==='x'?'selected':''}>乘以倍數</option><option value="+" ${c[k+'Mode']==='+'?'selected':''}>每家再加</option></select><input id="c-${k}" data-c="${k}" type="number" inputmode="decimal" min="0" step="any" value="${c[k]}"></div>`,
  rules=host?`<p class="dim">全房間共用，修改後之前的局也會重算。</p>${I('base','每墩幾分')}${X('gun','打槍')}${X('hr','全壘打')}${I('bonus','獎金每次幾分')}${I('rate','1 分等於幾元')}<p class="note" id="eg">${eg()}</p>`:`<p class="note">${eg()}1 分 = ${c.rate} 元。</p><p class="dim">只有房主能修改規則、換下一局和改之前的局。</p>`;
  return asks()+`<section><h2>計分規則</h2>${rules}</section>
  <section><h2>${host?'玩家':'你的名字'}</h2>${host?'<p class="dim">休息的人這一局起不列入，之前的分數會保留。</p>':''}${(host?V.every:V.every.filter(p=>p.id===me)).map(p=>p.out?`<div class="row"><span class="dim">${esc(p.name)}（已移出）</span><button data-a="rest" data-v="${p.id}" style="flex:none">恢復</button></div>`:`<div class="row"><input id="n-${p.id}" aria-label="玩家名字" data-n="${p.id}" maxlength="12" value="${esc(p.name)}">${host?`<button data-a="rest" data-v="${p.id}" style="flex:none">${p.rest?'上場':'休息'}</button>${p.id===me?'':`<button data-a="out" data-v="${p.id}" style="flex:none">移出</button>`}`:''}</div>`).join('')}
  ${host?`<form id="add"><label for="newname">新增沒帶手機的人</label><div class="row" style="border:0;padding:0"><input id="newname" maxlength="12" autocomplete="off" placeholder="名字"><button style="flex:none">新增</button></div></form>`:''}</section>
  <section><h2>這支手機</h2>${host?`<p>你是房主。重新整理或關掉再開都還是房主。</p><button data-a="backup">複製房主備用連結</button><p class="dim">換手機、換瀏覽器或清除瀏覽資料後，要用這個連結才能恢復房主身分。拿到它的人就能當房主，不要傳給別人。</p>`:''}<button data-a="leave">離開房間</button><p class="dim">離開後分數仍保留，用同一個瀏覽器打開同一個連結就能回來。</p></section>`}
const eg=()=>`贏 1 墩收 ${V.c.base} 分，打槍收 ${round(gunPts(V.c))} 分，全壘打每家收 ${round(hrPts(V.c))} 分，獎金每次每家 ${V.c.bonus} 分。`;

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
function draw(){const e=$('#sheet');e.hidden=!sheet;if(!sheet)return e.innerHTML='';
  let h='';
  if(sheet==='invite'){const q=qrcode(0,'M');q.addData(url());q.make();const local=!/^https?:$/.test(location.protocol);
    h=`<h2>邀請朋友加入</h2>${local?'<p class="note">目前是直接開電腦裡的檔案，朋友的手機打不開。先把網頁放上網路，再從那個網址開房間。</p>':`<div class="qr">${q.createSvgTag({cellSize:4,margin:0,scalable:true})}</div>`}<p class="code">${fmt(code)}</p><p class="dim">用手機相機掃描，或開啟同一個網址輸入房號。加入的人只能填自己這一局的結果，規則和舊局只有房主能改。</p>${local?'':'<button class="key" data-a="share">傳送連結</button>'}<button data-a="close">關閉</button>`}
  if(sheet==='next'){const r=at();h=`<h2>還有 ${r.miss} 組沒填</h2><div class="list">${r.det.filter(x=>x.v===null).map(x=>`<div class="row">${nm(x.a)} 對 ${nm(x.b)}</div>`).join('')}</div><p class="dim">換局後其他人就不能再填這一局。沒填的先算 0 分，你之後可到「紀錄」補。</p><button class="key" data-a="close">回去填完</button><button data-a="nextok">照樣進下一局</button>`}
  e.innerHTML=`<div role="dialog" aria-modal="true">${h}</div>`;e.querySelector('button')?.focus({preventScroll:true})}
let tt,undo;function toast(m,u){undo=u;const e=$('#toast');e.hidden=false;e.innerHTML=`<span>${esc(m)}</span>${u?'<button data-a="undo">復原</button>':''}`;clearTimeout(tt);tt=setTimeout(()=>e.hidden=true,u?7000:2500)}
async function copy(t,m){let ok=false;try{await navigator.clipboard.writeText(t);ok=true}catch{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();try{ok=document.execCommand('copy')}catch{}a.remove()}toast(ok?m:'無法複製，請長按選取')}
function goNext(){sheet='';draw();const r=at();if(!host||!r?.live||r.empty)return;who=null;tab='now';
  const x={};for(const d of r.det)if(d.v!==null)x[PAIR(d.a,d.b)]=res(r,...[d.a,d.b].sort());
  put('f:'+r.no,{at:Date.now(),ps:r.ps,x,b:Object.fromEntries(r.ps.filter(p=>r.b[p]).map(p=>[p,r.b[p]]))});scrollTo(0,0)}

const act={
  tab:v=>{tab=v;if(v==='now')cur=lastMax;render();scrollTo(0,0)},
  who:v=>{if(!host||!at()?.ps.includes(v))return;who=v;tab='now';render()},
  vs:(v,b)=>{const o=b.dataset.o;let x=+v;if(res(at(),who,o)===x)x=null;change('x',PAIR(who,o),()=>x===null?null:who<o?x:-x||0)},
  bonus:v=>{const r=at();if(r.b[who]+ +v<0)return;change('b',who,o=>(o||0)+ +v-Math.min(0,r.raw[who]||0))},
  ties:()=>{ties=!ties;render()},
  next:()=>{if(at().miss){sheet='next';draw()}else goNext()},nextok:goNext,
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
  copypay:()=>{const k=V.c.rate;copy(['十三支結算，共 '+V.rounds.filter(r=>!r.empty).length+' 局',...[...V.P].sort((a,b)=>V.tot[b.id]-V.tot[a.id]).map(p=>`${p.name}：${sg(V.tot[p.id])} 分${k===1?'':`（${sg(round(V.tot[p.id]*k))} 元）`}`),'',...settle(V).map(t=>`${V.by[t.from].name} 付 ${V.by[t.to].name} ${t.amt} 元`)].join('\n'),'已複製結算')},
  open:v=>{location.hash=v},
  leave:()=>{N?.snap();setTimeout(()=>{history.replaceState(null,'',location.href.split('#')[0]);location.reload()},150)}
};
document.addEventListener('click',e=>{if(e.target.id==='sheet')return act.close();const b=e.target.closest('[data-a]');if(b&&!b.disabled){down=0;act[b.dataset.a](b.dataset.v,b)}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&sheet)act.close()});
document.addEventListener('change',e=>{const d=e.target.dataset;
  if(d.c&&host){const v=/Mode$/.test(d.c)?e.target.value:parseFloat(e.target.value);if(typeof v==='number'&&!(v>=0&&v<=1e6)){e.target.value=V.c[d.c];return toast('請輸入 0 以上的數字')}put('c:'+d.c,v);$('#eg')&&($('#eg').textContent=eg())}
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
