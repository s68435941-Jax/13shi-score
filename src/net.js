/* ===== 同步：每支手機都有完整資料，公開中繼站只負責轉送加密後的更新 ===== */
const BROKERS=window.S13_BROKERS||['wss://broker.emqx.io:8084/mqtt','wss://broker.hivemq.com:8884/mqtt','wss://test.mosquitto.org:8081/mqtt'];
class Mqtt{ // 最小的 MQTT 3.1.1 用戶端（QoS 0），斷線自動重連
  constructor(url,topic,on){Object.assign(this,{url,topic,on,up:false,tries:0});this.open()}
  open(){clearTimeout(this.rt);this.rx=Date.now();this.buf=new Uint8Array(0);let w;
    try{w=this.ws=new WebSocket(this.url,'mqtt')}catch{return this.retry()}
    w.binaryType='arraybuffer';
    w.onopen=()=>{if(w===this.ws)this.pkt(0x10,[0,4,77,81,84,84,4,2,0,50,...str('s13'+rid(12))])};
    w.onmessage=e=>{if(w===this.ws){this.rx=Date.now();this.feed(new Uint8Array(e.data))}};
    w.onclose=()=>{if(w===this.ws)this.drop()};
    clearInterval(this.iv);this.iv=setInterval(()=>{const q=Date.now()-this.rx;if(q>(this.up?45e3:12e3))this.drop();else if(this.up&&q>15e3)this.pkt(0xC0,[])},5e3)}
  drop(){const w=this.ws;this.ws=null;clearInterval(this.iv);try{w?.close()}catch{}const was=this.up;this.up=false;if(was)this.on.state();this.retry()}
  retry(){clearTimeout(this.rt);this.rt=setTimeout(()=>this.open(),Math.min(15e3,800*2**this.tries++)+Math.random()*500)}
  again(){const w=this.ws;this.ws=null;try{w?.close()}catch{}this.up=false;this.tries=0;this.on.state();this.open()}
  pkt(h,body){const b=body instanceof Uint8Array?body:new Uint8Array(body),l=[];let n=b.length;do{let x=n%128;n=Math.floor(n/128);l.push(n?x|128:x)}while(n);
    const o=new Uint8Array(1+l.length+b.length);o[0]=h;o.set(l,1);o.set(b,1+l.length);if(this.ws?.readyState===1)this.ws.send(o)}
  pub(t,data,retain){if(!this.up)return;const h=str(t),b=new Uint8Array(h.length+data.length);b.set(h);b.set(data,h.length);this.pkt(0x30|(retain?1:0),b)}
  feed(u){let b=new Uint8Array(this.buf.length+u.length);b.set(this.buf);b.set(u,this.buf.length);
    for(;;){let i=1,n=0,m=1,x;if(b.length<2)break;do{x=b[i++];if(x===undefined)break;n+=(x&127)*m;m*=128}while(x&128);
      if(x===undefined||b.length<i+n)break;this.got(b[0],b.subarray(i,i+n));b=b.slice(i+n)}
    this.buf=b}
  got(h,p){const k=h>>4;
    if(k===2){if(p[1])return this.drop();this.pkt(0x82,[0,1,...str(this.topic+'/#'),0])}
    else if(k===9){this.up=true;this.tries=0;this.on.state();this.on.up(this)}
    else if(k===3){const n=p[0]*256+p[1];this.on.msg(p.slice(2+n+(h&6?2:0)))}}
}
function str(s){const b=enc.encode(s);return[b.length>>8,b.length&255,...b]}
function rid(n,a=LOW){return[...crypto.getRandomValues(new Uint8Array(n))].map(x=>a[x%32]).join('')}
class Net{
  constructor(store,hooks){Object.assign(this,{s:store,h:hooks,peers:new Map(),C:[],me:null})}
  async start(code){
    this.topic='s13b/'+[...await sha('topic:'+code)].slice(0,14).map(x=>x.toString(16).padStart(2,'0')).join('');
    this.key=await crypto.subtle.importKey('raw',await sha('key:'+code),'AES-GCM',false,['encrypt','decrypt']);
    const on={state:()=>this.h.state(),msg:d=>this.msg(d),up:c=>{this.hello();if(this.s.m.size)this.snap(c)}};
    this.C=BROKERS.map(u=>new Mqtt(u,this.topic,on));
    setInterval(()=>this.hello(),20e3);
    let hid=0;const wake=()=>this.C.forEach(c=>c.again());
    addEventListener('online',wake);
    addEventListener('pageshow',e=>e.persisted&&wake());
    document.addEventListener('visibilitychange',()=>{if(document.hidden){hid=Date.now();if(this.st){clearTimeout(this.st);this.st=0;this.snap()}}else if(Date.now()-hid>4e3)wake()})}
  up(){return this.C.filter(c=>c.up).length}
  async seal(o){const iv=crypto.getRandomValues(new Uint8Array(12)),c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},this.key,enc.encode(JSON.stringify(o)))),r=new Uint8Array(12+c.length);r.set(iv);r.set(c,12);return r}
  async send(o,t,retain,only){if(!this.key)return;const d=await this.seal(o);(only?[only]:this.C).forEach(c=>c.pub(this.topic+t,d,retain))}
  async edit(list){await this.s.signed();this.h.save();this.send({k:'e',...this.s.pack(list),f:this.s.dev},'/m');clearTimeout(this.st);this.st=setTimeout(()=>{this.st=0;this.snap()},3000)}
  async snap(only){this.last=Date.now();await this.s.signed();return this.send({k:'e',...this.s.pack(),f:this.s.dev},'/s/'+this.s.dev,true,only)}
  hello(){this.send({k:'h',g:this.s.digest(),p:this.me,f:this.s.dev},'/m')}
  online(){const t=Date.now()-50e3;return[...this.peers.values()].filter(p=>p.t>t)}
  async msg(d){let o;try{o=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:d.slice(0,12)},this.key,d.slice(12))))}catch{return}
    if(!o||o.f===this.s.dev&&o.k==='h')return;
    if(o.k==='e'&&Array.isArray(o.e)){this.q=(this.q||Promise.resolve()).then(async()=>{if(await this.s.merge(o))this.h.data()}).catch(e=>console.warn(e))}
    else if(o.k==='h'){const isNew=!this.peers.has(o.f);this.peers.set(o.f,{t:Date.now(),p:o.p});this.h.state();
      if(isNew)setTimeout(()=>this.hello(),300+Math.random()*700);
      if(o.g!==this.s.digest()&&this.s.m.size&&!this.fix)this.fix=setTimeout(()=>{this.fix=0;if(Date.now()-(this.last||0)>2500)this.snap()},600+Math.random()*2000)}}
}
