/* 海佃課堂小遊戲・清空紀錄、換新班級（平板是好幾班共用的）
   老師在「老師頁面」（全班統計大螢幕、全班連線遊戲的老師大螢幕，或任何遊戲網址後面加 #teacher）
   按「清空紀錄・換新班級」：每一台學生平板（包括已經點進來、正在玩的）都會被退出、清掉進度、
   回到遊戲開頭；按鈕之前的結果，大螢幕不再計入。
   另外：平板超過 15 分鐘沒人玩，打開時也會先清掉上一位的進度。 */
(function(){
/* 海佃探究護照（sound.twranger.com/journey.html）把遊戲開在頁面裡：學生按「拿畫面上的字」時，回答現在畫面上看得到的句子。
   只回答那一個網站，只在它問的時候才看，不記錄、不送到別的地方。做法和 haidian-soundscape 的 src/journey-stage.js 一樣，改了要一起改。 */
if(window.parent!==window)addEventListener('message',function(e){
 if(e.origin!=='https://sound.twranger.com'||e.source!==window.parent||!e.data||e.data.type!=='journey:ask'||!document.body)return;
 var a=[],seen={},W=document.createTreeWalker(document.body,4),n;
 while((n=W.nextNode())&&a.length<400){var p=n.parentElement;if(!p||/^(SCRIPT|STYLE|TEXTAREA|OPTION|NOSCRIPT)$/.test(p.tagName)||p.closest('button,nav,select,label'))continue;
  var b=p.closest('p,li,td,h1,h2,h3,h4,dd,dt,figcaption,text')||p,t=(b.innerText||b.textContent||'').replace(/\u200B/g,'').replace(/\s+/g,' ').trim();if(t.length<4||t.length>70||seen[t])continue;
  var r=b.getBoundingClientRect();if(r.width<2||r.bottom<0||r.top>innerHeight||r.right<0||r.left>innerWidth)continue;var s=getComputedStyle(b);if(s.visibility==='hidden'||+s.opacity<.3)continue;
  seen[t]=1;a.push([(/\d/.test(t)?3:0)+(/你|我/.test(t)?1:0)+(/^H/.test(b.tagName)?.5:0),t])}
 a=a.filter(function(x){return !a.some(function(y){return y!==x&&y[1].length>5&&y[1].length<x[1].length&&x[1].indexOf(y[1])>=0})});a.sort(function(x,y){return y[0]-x[0]});e.source.postMessage({type:'journey:lines',lines:a.slice(0,8).map(function(x){return x[1]})},e.origin)});
var IDLE=15*60*1000,LS;
try{LS=window.localStorage;LS.getItem('x')}catch(e){return}
var KEEP=/^(hd-cid|hd-room|hd-touch|hd-epoch|hdboard-v1)$/;
function keys(){var a=[];for(var i=0;i<LS.length;i++){var k=LS.key(i);if(k&&!KEEP.test(k))a.push(k)}return a}
function wipe(){keys().forEach(function(k){LS.removeItem(k)});LS.removeItem('hd-touch')}
var touch=+LS.getItem('hd-touch')||0;
if(touch&&Date.now()-touch>IDLE){wipe();touch=0}
var orig=Storage.prototype.setItem;
Storage.prototype.setItem=function(k,v){orig.call(this,k,v);if(this===LS&&!KEEP.test(k))orig.call(this,'hd-touch',String(Date.now()))};
var setW=Storage.prototype.setItem;
/* 2026-12-11 老師：先全部取消（只能改最後一題，不好用）。要恢復就把 UNDO 改回遊戲清單。
   按錯了可以改：只用在「點選答案」的題目型遊戲。
   只有在「有好幾個選項的題目頁」點了答案、畫面換到下一頁時，右上角才出現一個小小的「↩ 改上一題」，
   底下一條細線慢慢縮短，8 秒後自動消失，答案就確定。「開始」「下一步」這類只有一顆按鈕的頁面不會出現。 */
var UNDO=/(?!)/,SEC=8; /* 原清單：glasses|cookiejar|label|rewrite|coinstall|forkraft|souvenir|pondwall|pursepig|robotlens|tidefield|notice|passball|mathbreak|analysislive|splitlive|wordrecall|witness|knewit|walk100|anchorwheel|lostticket|moneydrawer */
var page=(location.pathname.split('/').pop()||'');
if(UNDO.test(page)&&location.hash.indexOf('host')<0&&location.hash.indexOf('teacher')<0){
 var lastTap=0,tapQ=false,snapTap=-1,ub=null,uT=null;
 function optCount(){var n=0;document.querySelectorAll('button,[role=button]').forEach(function(b){if(b.id==='hdUndo'||b.disabled)return;var r=b.getBoundingClientRect();if(r.width>0&&r.height>0)n++});return n}
 function sig(){var h=[].map.call(document.querySelectorAll('h1,h2,h3'),function(x){return x.textContent.trim()}).join('|');return h||(document.body?document.body.innerText.slice(0,160):'')}
 var preSig='';
 function onTap(e){if(e.target&&e.target.closest&&e.target.closest('#hdUndo'))return;lastTap=Date.now();tapQ=optCount()>=2;preSig=sig()}
 document.addEventListener('pointerdown',onTap,true);
 function all(){var o={};keys().forEach(function(k){o[k]=LS.getItem(k)});return o}
 function hideU(){clearTimeout(uT);if(ub){var x=ub;ub=null;x.style.opacity='0';setTimeout(function(){x.remove()},250)}}
 if(!document.getElementById('hdUndoCss')){var cs=document.createElement('style');cs.id='hdUndoCss';cs.textContent='#hdUndo{position:fixed;top:10px;right:10px;z-index:99998;font:700 17px/1.2 "Noto Sans TC",sans-serif;border:1.5px solid #CBD5E1;background:rgba(255,255,255,.96);color:#475569;border-radius:999px;padding:8px 16px 10px;cursor:pointer;overflow:hidden;transition:opacity .25s;box-shadow:0 2px 8px rgba(0,0,0,.08)}#hdUndo i{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#94A3B8;transform-origin:left;animation:hdU linear forwards}@keyframes hdU{to{transform:scaleX(0)}}';(document.head||document.documentElement).appendChild(cs)}
 function showU(s){hideU();var b=document.createElement('button');b.type='button';b.id='hdUndo';b.setAttribute('aria-label','剛剛那一題按錯了，回去改');
  b.innerHTML='<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-.14em"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg> 改上一題<i style="animation-duration:'+SEC+'s"></i>';
  b.onclick=function(e){e.stopPropagation();e.preventDefault();clearTimeout(uT);keys().forEach(function(k){if(!(k in s))LS.removeItem(k)});Object.keys(s).forEach(function(k){orig.call(LS,k,s[k])});location.reload()};
  ub=b;(document.body||document.documentElement).appendChild(b);uT=setTimeout(hideU,SEC*1000)}
 Storage.prototype.setItem=function(k,v){
  if(this===LS&&!KEEP.test(k)){var now=Date.now();
   if(now-lastTap<1500&&lastTap!==snapTap){snapTap=lastTap;
    if(tapQ&&!(window.HDundoOK&&!window.HDundoOK())){var s0=all(),p0=preSig;setTimeout(function(){if(sig()!==p0)showU(s0)},200)}else hideU()}}
  return setW.call(this,k,v)};
}
var K=null;try{K=new URLSearchParams(location.search).get('k')}catch(e){}
if(!K||!/^[a-z0-9]{3,16}$/.test(K))return;
var H=location.hash,isHost=H.indexOf('host')>=0,isTeacher=H.indexOf('teacher')>=0,T='hdboard/'+K+'/epoch';
function need(cb){if(window.LIVE&&LIVE.connect)return cb();var s=document.createElement('script');s.src='live.js';s.onload=cb;document.head.appendChild(s)}
function toast(t){var d=document.createElement('div');d.textContent=t;d.style.cssText='position:fixed;left:50%;top:16px;transform:translateX(-50%);z-index:99999;background:#1E242B;color:#fff;font:900 20px/1.4 "Noto Sans TC",sans-serif;padding:12px 22px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.3)';document.body.appendChild(d);setTimeout(function(){d.remove()},5000)}
/* 老師：網址加 #teacher，出現清空按鈕 */
window.HDnewClass=function(conn){var ts=Date.now();(conn||HDc).pub(T,{ts:ts},true);orig.call(LS,'hd-epoch',String(ts));return ts};
var HDc=null;
function teacherUI(){need(function(){HDc=LIVE.connect([],function(){});
 var b=document.createElement('div');b.style.cssText='position:fixed;right:16px;bottom:16px;z-index:99999;display:flex;flex-direction:column;gap:6px;align-items:flex-end;font-family:"Noto Sans TC",sans-serif';
 b.innerHTML='<button type="button" style="font:inherit;font-size:22px;font-weight:900;border:0;border-radius:14px;padding:14px 22px;background:#D95D39;color:#fff;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.25)">老師：清空紀錄・換新班級</button><span style="font-size:15px;color:#475569;background:#fff;border-radius:8px;padding:2px 8px"></span>';
 var s=b.querySelector('span');b.querySelector('button').onclick=function(){if(!confirm('清空紀錄、換新班級？\n所有學生平板（包括已經進來的）都會被退出、回到開頭，之前的紀錄不再計入。'))return;HDnewClass();s.innerHTML='<svg viewBox="0 0 24 24" width="1em" height="1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" style="vertical-align:-.14em"><path d="M20 6.5 9.5 17 4 11.5"/></svg> 已送出：學生平板會自動回到開頭'};
 document.body.appendChild(b)})}
/* 學生：收到換班訊號，就退出、清掉進度、回到開頭 */
function listen(){need(function(){LIVE.connect([T],function(t,d){var ts=+d.ts||0,seen=+LS.getItem('hd-epoch')||0;if(!ts||ts<=seen)return;
  orig.call(LS,'hd-epoch',String(ts));var tc=+LS.getItem('hd-touch')||0;
  if(tc&&tc<ts){wipe();try{sessionStorage.setItem('hd-kicked','1')}catch(e){}location.replace(location.pathname+location.search)}})})}
function boot(){
 try{if(sessionStorage.getItem('hd-kicked')){sessionStorage.removeItem('hd-kicked');toast('老師換新班級了，請從頭開始。')}}catch(e){}
 if(isTeacher)teacherUI();else if(!isHost)listen()}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',function(){setTimeout(boot,0)});else boot();
})();
/* 2026-12-17 老師：小遊戲的文字要自適應、一目了然。
   清單裡的頁面會載入 hd-break.js：中文只在詞和詞之間換行、數字和單位不拆開，最後一行不會只剩一兩個字。
   哪一節的簡報「產生」時，就把那一節的遊戲加進清單、並逐頁檢查（規則見 DESIGN.md「文字排版」）。 */
(function(){
var BREAK=/^(halo|draftteam|label|label-quest|rewrite|notice|board|passball|mathbreak|slowchange|bossraid|notifyquiz|shopgrab|analysislive|splitlive|tellchain|wordrecall|witness|knewit|fivestar|anchorwheel|walk100|coinfair|lostticket|moneydrawer|fairdesign|pctrace)\.html$/;
var page=(location.pathname.split('/').pop()||'');
if(!BREAK.test(page))return;
var st=document.createElement('style');
st.textContent='p,li,h1,h2,h3,td,th,.lead,.stat,.btn{text-wrap-style:pretty}h1,h2{text-wrap-style:balance}';
(document.head||document.documentElement).appendChild(st);
function go(){var s=document.createElement('script');s.src='hd-break.js?v=1';s.onload=function(){if(window.HDBreak)HDBreak.watch(document.body)};document.head.appendChild(s)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',go);else go();
})();
