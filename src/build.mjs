import fs from 'fs';const r=f=>fs.readFileSync(new URL(f,import.meta.url),'utf8');
const js=(r('qrcode.js')).replace(/<\/script/gi,'<\\/script');
fs.writeFileSync(new URL('../index.html',import.meta.url),`<!DOCTYPE html>
<html lang="zh-Hant-TW"><head><meta charset="utf-8"><title>十三支計分</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#b3151d"><meta name="robots" content="noindex"><meta name="referrer" content="no-referrer">
<style>
${r('style.css')}</style></head><body>
<div id="home" hidden></div>
<div id="app" hidden><header class="top"><div class="bar"><div class="sync" id="sync" role="status"><i></i><span></span></div><button data-a="invite">邀請</button></div><div class="board" id="board"></div></header>
<main id="main"></main>
<div class="foot"><div class="next" id="next"></div><nav aria-label="分頁"><button data-a="tab" data-v="now">本局</button><button data-a="tab" data-v="log">紀錄</button><button data-a="tab" data-v="pay">結算</button><button data-a="tab" data-v="set">設定</button></nav></div></div>
<div class="sheet" id="sheet" hidden></div><div class="toast" id="toast" role="status" hidden></div>
<noscript>請開啟 JavaScript。</noscript>
<script>
${js}
</script>
<script>
${r('core.js')}
${r('net.js')}
${r('app.js')}</script></body></html>
`);
