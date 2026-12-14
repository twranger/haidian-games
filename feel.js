/* 海佃小遊戲・遊戲手感共用程式（2026-12-14 新增）
   學好遊戲的做法：每個動作都有「聲音＋觸感＋畫面」的立即回饋。聲音全部用程式合成（Web Audio），
   不下載任何音檔，第一次開站不多載東西。要用的頁面自己載入：<script src="feel.js"></script>
   用法：
     FEEL.play('ok')            音效：tap ok no coin win lose tick hit swish rim whoosh buzzer
     FEEL.buzz(15)              平板震動（毫秒；不支援的裝置自動略過）
     FEEL.pop(x,y,'+1','#2A6F68')  在畫面座標 (x,y) 飄出一段字，0.7 秒淡出
     FEEL.shake(el)             元素左右輕晃一下（受擊）
     FEEL.toggle()              回傳「聲音：開／關」按鈕的 HTML，放進頁面自己的版面裡
     FEEL.stage('第 2 回合','還剩 5 顆球')  畫面中央浮出一張關卡標題卡，約 1.1 秒淡出（不擋按鈕）
     FEEL.best('hoop',7)        記錄個人最佳（數字越大越好），回傳 {best:之前的最佳或 null, isNew:這次是不是新紀錄}
   規則：
     - 尊重系統「減少動態效果」：pop、shake 都不做，聲音照常（可以用按鈕關掉）。
     - 動畫只動 transform 和 opacity；曲線一律減速（ease-out），不用彈跳、回彈。
     - 聲音開關記在 localStorage 的 hd-sound（fresh.js 換班時不清掉）。
     - 課堂實驗要觀察的東西（例如「全班打王」的求救按鈕）不要加聲音，不然會改變實驗結果。 */
(function(){
var F=window.FEEL={},ctx=null,master=null,lastAt={};
var RM=false;try{RM=matchMedia('(prefers-reduced-motion: reduce)').matches}catch(e){}
F.reduced=RM;
function on(){try{return localStorage.getItem('hd-sound')!=='0'}catch(e){return true}}
F.on=on;
function ac(){if(ctx)return ctx;var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
 try{ctx=new C();master=ctx.createGain();master.gain.value=.55;master.connect(ctx.destination)}catch(e){ctx=null}return ctx}
/* 瀏覽器規定：要使用者先按過一次，才能出聲音。第一次按任何地方時順便叫醒音效。 */
function wake(){var c=ac();if(c&&c.state==='suspended')c.resume()}
document.addEventListener('pointerdown',wake,true);document.addEventListener('keydown',wake,true);

function tone(o){var c=ctx,t=c.currentTime+(o.at||0),os=c.createOscillator(),g=c.createGain();
 os.type=o.type||'sine';os.frequency.setValueAtTime(o.f,t);if(o.to)os.frequency.exponentialRampToValueAtTime(o.to,t+o.d);
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(o.v||.3,t+(o.a||.008));g.gain.exponentialRampToValueAtTime(.0001,t+o.d);
 os.connect(g);g.connect(master);os.start(t);os.stop(t+o.d+.02)}
var noiseBuf=null;
function noise(o){var c=ctx,t=c.currentTime+(o.at||0);
 if(!noiseBuf){noiseBuf=c.createBuffer(1,c.sampleRate*.5,c.sampleRate);var d=noiseBuf.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 var s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=noiseBuf;
 f.type=o.ft||'bandpass';f.frequency.setValueAtTime(o.f,t);if(o.to)f.frequency.exponentialRampToValueAtTime(o.to,t+o.d);f.Q.value=o.q||1;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(o.v||.3,t+(o.a||.01));g.gain.exponentialRampToValueAtTime(.0001,t+o.d);
 s.connect(f);f.connect(g);g.connect(master);s.start(t);s.stop(t+o.d+.02)}

var SFX={
 tap:function(){tone({f:520,to:380,d:.06,type:'triangle',v:.18})},
 ok:function(){tone({f:660,d:.12,type:'triangle',v:.25});tone({f:990,d:.22,type:'triangle',v:.25,at:.08})},
 no:function(){tone({f:220,to:150,d:.22,type:'square',v:.08})},
 coin:function(){tone({f:988,d:.08,type:'square',v:.07});tone({f:1319,d:.3,type:'square',v:.07,at:.07})},
 hit:function(){noise({f:900,to:200,d:.09,v:.35,q:.8});tone({f:140,to:60,d:.1,type:'sine',v:.4})},
 whoosh:function(){noise({f:400,to:1800,d:.28,v:.18,q:.7,a:.08})},
 swish:function(){noise({f:5000,to:2500,d:.32,v:.22,ft:'highpass',a:.03})},
 rim:function(){tone({f:310,d:.35,type:'triangle',v:.3});tone({f:467,d:.25,type:'sine',v:.15});noise({f:2500,d:.05,v:.2})},
 tick:function(){tone({f:1200,d:.04,type:'square',v:.06})},
 buzzer:function(){tone({f:180,d:.5,type:'sawtooth',v:.09});tone({f:184,d:.5,type:'sawtooth',v:.09})},
 win:function(){[523,659,784,1047].forEach(function(f,i){tone({f:f,d:i===3?.5:.16,type:'triangle',v:.22,at:i*.11})})},
 lose:function(){[392,330,262].forEach(function(f,i){tone({f:f,d:i===2?.45:.2,type:'triangle',v:.2,at:i*.16})})}
};
/* 連點時同一種聲音一秒最多約 14 次，避免全班狂點時變成噪音 */
F.play=function(n){if(!on()||!SFX[n])return;var c=ac();if(!c)return;if(c.state==='suspended')c.resume();
 var now=performance.now();if(lastAt[n]&&now-lastAt[n]<70)return;lastAt[n]=now;try{SFX[n]()}catch(e){}};
F.buzz=function(p){if(!on())return;try{if(navigator.vibrate)navigator.vibrate(p)}catch(e){}};

var css=document.createElement('style');
css.textContent='.fx-pop{position:fixed;z-index:99990;pointer-events:none;font:900 30px/1 "Noto Sans TC",sans-serif;transform:translate(-50%,-50%);animation:fxPop .7s cubic-bezier(.2,.7,.3,1) forwards}'+
 '@keyframes fxPop{0%{opacity:0;transform:translate(-50%,-30%) scale(.8)}15%{opacity:1;transform:translate(-50%,-60%) scale(1)}100%{opacity:0;transform:translate(-50%,-160%) scale(1)}}'+
 '.fx-shake{animation:fxShake .22s ease-out}@keyframes fxShake{0%{transform:translateX(0)}25%{transform:translateX(-6px)}50%{transform:translateX(5px)}75%{transform:translateX(-3px)}100%{transform:translateX(0)}}'+
 '.fx-snd{font:inherit;font-size:16px;font-weight:700;display:inline-flex;align-items:center;gap:6px;min-height:44px;padding:6px 14px;border-radius:12px;border:2px solid #E3DED7;background:#fff;color:#475569;cursor:pointer;touch-action:manipulation}'+
 '.fx-stage{position:fixed;left:50%;top:38%;z-index:99980;pointer-events:none;transform:translate(-50%,-50%);background:#1E242B;color:#fff;border-radius:20px;padding:18px 34px;text-align:center;font-family:"Noto Sans TC",sans-serif;box-shadow:0 10px 30px rgba(30,36,43,.25);animation:fxStage 1.1s cubic-bezier(.2,.7,.3,1) forwards}'+
 '.fx-stage b{display:block;font-size:clamp(30px,7vw,52px);font-weight:900;line-height:1.25}.fx-stage span{display:block;font-size:clamp(17px,3vw,22px);font-weight:700;color:#F2A65A;margin-top:4px}'+
 '@keyframes fxStage{0%{opacity:0;transform:translate(-50%,-40%) scale(.94)}18%{opacity:1;transform:translate(-50%,-50%) scale(1)}75%{opacity:1;transform:translate(-50%,-50%) scale(1)}100%{opacity:0;transform:translate(-50%,-56%) scale(1)}}'+
 '.fx-snd:hover{border-color:#94A3B8}.fx-snd:active{background:#F3EEE7}.fx-snd:focus-visible{outline:4px solid #2A6F68;outline-offset:2px}';
(document.head||document.documentElement).appendChild(css);

F.pop=function(x,y,txt,color){if(RM)return;var d=document.createElement('div');d.className='fx-pop';d.textContent=txt;d.style.left=x+'px';d.style.top=y+'px';d.style.color=color||'#D95D39';
 document.body.appendChild(d);setTimeout(function(){d.remove()},720)};
/* 關卡標題卡：學好遊戲每一關開頭都有一張大字卡（「TAPE 01／05」「第一重・聽潮台」），讓人知道進到下一段了。
   減少動態效果時不顯示，資訊要在頁面上另外寫清楚。 */
F.stage=function(title,sub){if(RM)return;var old=document.querySelector('.fx-stage');if(old)old.remove();
 var d=document.createElement('div');d.className='fx-stage';d.setAttribute('aria-hidden','true');
 d.innerHTML='<b></b>'+(sub?'<span></span>':'');d.firstChild.textContent=title;if(sub)d.lastChild.textContent=sub;
 document.body.appendChild(d);setTimeout(function(){d.remove()},1150)};
/* 個人最佳：存在這台平板（hd-best-名稱）。換班時 fresh.js 會清掉，所以每個班從零開始比。 */
F.best=function(k,v){var key='hd-best-'+k,b=null;try{var x=localStorage.getItem(key);b=x==null?null:+x}catch(e){}
 var isNew=b==null||v>b;if(isNew){try{localStorage.setItem(key,String(v))}catch(e){}}return {best:b,isNew:isNew&&b!=null}};
F.shake=function(el){if(RM||!el)return;el.classList.remove('fx-shake');void el.offsetWidth;el.classList.add('fx-shake')};

var SPK='<svg viewBox="0 0 24 24" width="1.1em" height="1.1em" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z"/>';
F.toggle=function(){var o=on();return '<button type="button" class="fx-snd" data-fx-snd aria-pressed="'+o+'">'+SPK+(o?'<path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>':'<path d="m16 9.5 5 5M21 9.5l-5 5"/>')+'</svg>聲音：'+(o?'開':'關')+'</button>'};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-fx-snd]');if(!b)return;e.preventDefault();e.stopPropagation();
 try{localStorage.setItem('hd-sound',on()?'0':'1')}catch(x){}var t=document.createElement('span');t.innerHTML=F.toggle();b.innerHTML=t.firstChild.innerHTML;b.setAttribute('aria-pressed',String(on()));F.play('tap')},true);
})();
