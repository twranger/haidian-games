/* 台江十六寮 v2：畫面（老師大螢幕、學生平板） */
(function(){
var V=window.TJV={},TJ=window.TJ,G=window.TJG,S=G.S,MAP='assets/taijiang/map/';
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function fc(p){return TJ.FAC[p.f].c}
function who(g,s){var p=g.P[s];return p?esc(p.liao)+(TJ.isBot(s)?'（電腦）':' '+s+' 號'):''}
function secs(until,skew){return Math.max(0,Math.ceil((until-(Date.now()+(skew||0)))/1000))}
function person(c,n){return '<svg class="tj-man" viewBox="0 0 20 26" aria-hidden="true"><circle cx="10" cy="6" r="5" fill="'+c+'"/><path d="M1 26Q1 13 10 13T19 26Z" fill="'+c+'"/></svg>'}
function men(c,n,ghost){var h='';for(var i=0;i<n;i++)h+=person(c);for(i=0;i<(ghost||0);i++)h+='<span class="tj-gone">'+person('#C9C3BA')+'</span>';return '<span class="tj-men">'+h+'</span>'}
function harmBar(v){return '<div class="tj-harm"><span>全班和氣</span><div class="tj-meter" role="img" aria-label="全班和氣 '+v+' / 100，跌到 '+TJ.HARM_LINE+' 以下官府會來查辦"><i style="width:'+v+'%"></i><em style="left:'+TJ.HARM_LINE+'%"></em></div><b>'+v+'</b></div>'+
 '<p class="net">打一輪械鬥和氣 −3，請公親和解 +3；年代結束時跌到 '+TJ.HARM_LINE+' 以下，官府派兵查辦，每一寮都罰。</p>'}
function mapOf(g){return g.step==='intro'||g.step==='stake'?TJ.ERAS[g.era].pre||TJ.ERAS[g.era].map:TJ.ERAS[g.era].map}

/* ---------- 地圖格子（大螢幕與平板共用） ---------- */
// data-em：浮出的時間（老師端時鐘，毫秒）；計時器依時間換 class，不用整頁重畫
function cellsSvg(g,o){o=o||{};var h='',stake=g.step==='stake';
 G.cells.forEach(function(c,i){if(c[2]>g.era+1)return;var own=g.own[i],x=c[0]*S,y=c[1]*S,cls='tj-c',fill='',em='';
  if(o.box&&(x+S<o.box[0]||y+S<o.box[1]||x>o.box[0]+o.box[2]||y>o.box[1]+o.box[2]))return;
  if(own>0&&g.P[own]){fill=' style="fill:'+fc(g.P[own])+'"';cls+=' own'+(o.me&&own===o.me?' mine':'')}
  else if(own<0)cls+=' dis';
  else if(stake){em=' data-em="'+TJ.emergeAt(g,i)+'"';cls+=' '+V.emClass(TJ.emergeAt(g,i),o.skew)}
  else cls+=o.reach?' land':' free';
  var tap=o.reach&&TJ.inReach(o.reach,i)&&stake&&own===0;
  if(o.reach&&!TJ.inReach(o.reach,i))cls+=' far';
  if(o.sel&&o.only&&o.only.indexOf(i)>=0)cls+=o.sel.indexOf(i)>=0?' sel1':' sel2';
  if(o.only&&o.only.indexOf(i)<0)cls+=' far';
  h+='<rect x="'+(x+1)+'" y="'+(y+1)+'" width="'+(S-2)+'" height="'+(S-2)+'" rx="5" class="'+cls+'"'+fill+em+
   (tap?' data-cell="'+i+'" role="button" tabindex="0" aria-label="插標"':'')+(o.pick&&o.only&&o.only.indexOf(i)>=0?' data-pick="'+i+'" role="button" tabindex="0" aria-label="選這一格"':'')+'/>';
  if(own>0&&g.P[own]&&o.nums)h+='<text x="'+(x+S/2)+'" y="'+(y+S/2+6)+'" class="tj-cn">'+(TJ.isBot(own)?'':own)+'</text>';
  if(own<0)h+='<path d="M'+(x+9)+' '+(y+9)+'l'+(S-18)+' '+(S-18)+'M'+(x+S-9)+' '+(y+9)+'l-'+(S-18)+' '+(S-18)+'" class="tj-dx"/>'});
 return h}
V.emClass=function(em,skew){var d=em-(Date.now()+(skew||0));return d>3000?'deep':d>0?'shoal':'land'};
function pins(g,o){o=o||{};var h='';Object.keys(G.liao).forEach(function(l){var p=G.liao[l],f=TJ.facOf(l),ppl=[];
  Object.keys(g.P).forEach(function(s){if(g.P[s].liao===l)ppl.push(s)});if(!ppl.length&&!o.all)return;
  h+='<g class="tj-pin'+(o.me===l?' me':'')+'"><circle cx="'+p[0]+'" cy="'+p[1]+'" r="9" fill="'+TJ.FAC[f].c+'"/>'+
   '<text x="'+p[0]+'" y="'+(p[1]-16)+'">'+l+'</text>'+(o.seats&&ppl.length?'<text class="s" x="'+p[0]+'" y="'+(p[1]+30)+'">'+ppl.map(function(s){return TJ.isBot(s)?'電腦':s}).join('・')+'</text>':'')+'</g>'});
 return h}
function bigMap(g){return '<div class="tj-map"><svg viewBox="0 0 1000 1021" role="img" aria-label="台江浮埔地圖：各寮插標的格子"><image href="'+MAP+mapOf(g)+'" width="1000" height="1021"/>'+
 '<g>'+cellsSvg(g,{nums:true})+'</g>'+pins(g,{seats:true})+'</svg></div>'}
function cropMap(g,me,o){var p=g.P[me],c=G.liao[p.liao],r=G.reach[p.liao]+S;var box=[c[0]-r,c[1]-r,2*r];
 if(o.only){var xs=[c[0]],ys=[c[1]];o.only.forEach(function(i){var q=TJ.cxy(i);xs.push(q[0]);ys.push(q[1])});
  var x0=Math.min.apply(0,xs),x1=Math.max.apply(0,xs),y0=Math.min.apply(0,ys),y1=Math.max.apply(0,ys),sz=Math.max(x1-x0,y1-y0,5*S)+3*S;box=[(x0+x1-sz)/2,(y0+y1-sz)/2,sz]}
 o.box=box;o.me=me;
 return '<div class="tj-crop"><svg viewBox="'+box.join(' ')+' '+box[2]+'" role="img" aria-label="你的寮附近的浮埔"><image href="'+MAP+mapOf(g)+'" width="1000" height="1021"/>'+
  (o.reach?'<circle cx="'+c[0]+'" cy="'+c[1]+'" r="'+G.reach[p.liao]+'" class="tj-reach"/>':'')+cellsSvg(g,o)+pins(g,{me:p.liao,all:false})+'</svg></div>'}

/* ---------- 大螢幕 ---------- */
V.host=function(H){var g=H.g;if(!g||!g.P)return '';var era=TJ.ERAS[g.era],h='<div class="tj-host">'+bigMap(g)+'<div class="tj-side">';
 if(g.step==='intro')h+='<div class="card dark"><h2>1823 年，一場大風雨</h2><p class="lead tj-on-dark">道光三年七月，大風雨把曾文溪的泥沙沖進台江內海，海一年年變成浮埔。四家墾號帶著人丁來插標搶地。</p>'+
  '<p class="lead tj-on-dark">你們是 1830 年前後的拓墾者：先搶埔，再決定人丁做什麼，最後處理界址。四家墾戶依史料；彼此爭戰的情節是遊戲虛構。</p></div>'+facCards(g)+harmBar(g.harmony);
 else if(g.step==='stake')h+='<div class="card"><h2>插標搶埔</h2><p class="lead">浮埔一格一格浮出水面。淺灘發亮才插得住，插太早會被潮水沖走。每人 '+TJ.FLAGS+' 支竹標。</p><p class="tj-clock" id="tjclock">'+secs(g.until)+' 秒</p>'+KEY+'</div>'+facTable(g);
 else if(g.step==='alloc')h+='<div class="card"><h2>分人丁</h2><p class="lead">天公伯的預報：今年可能是<b>'+(g.forecast==='fresh'?'淡水年（雨多）':'鹹水年（雨少、海水倒灌）')+'</b>。預報七成準。</p>'+
  '<p class="lead">番薯、魚塭、稻，還是留壯丁守界？隔壁寮缺人，可以借人丁（相放伴）。</p><p class="tj-clock" id="tjclock">'+secs(g.until)+' 秒</p></div>'+logCard(g)+facTable(g);
 else if(g.step==='harvest')h+='<div class="card dark"><h2>'+(g.water==='fresh'?'淡水年：雨水足，稻子大豐收':'鹹水年：海水倒灌，稻田白白種了')+'</h2><p class="lead tj-on-dark">預報說「'+(g.forecast==='fresh'?'淡水':'鹹水')+'」，'+(g.forecast===g.water?'這次準了。':'這次不準。')+'內海魚群剩 '+g.fish+'。</p></div>'+facTable(g)+disList(g);
 else if(g.step==='dispute')h+=disBoard(g)+harmBar(g.harmony)+logCard(g);
 else if(g.step==='eraend')h+=eraEnd(g);
 return h+'</div></div>'};
function facCards(g){return '<div class="tj-facs">'+TJ.FAC.map(function(f,fi){var ppl=Object.keys(g.P).filter(function(s){return g.P[s].f===fi});
 return '<div class="tj-fac" style="--c:'+f.c+'"><h3>'+f.n+'</h3><p>'+f.who+'</p><p class="tj-ppl">'+(ppl.map(function(s){return who(g,s)}).join('、')||'（沒有人）')+'</p></div>'}).join('')+'</div>'}
function facTable(g){var st=TJ.facStats(g);return '<table class="tj-tab"><tr><th>集團</th><th>人</th><th>埔地</th><th>存糧</th><th>人丁</th><th>聲望</th></tr>'+
 st.map(function(x){return '<tr><td><b style="color:'+x.c+'">'+x.n+'</b></td><td>'+x.ppl+'</td><td>'+x.cells+' 格</td><td>'+x.grain+' 擔</td><td>'+x.men+'</td><td>'+x.rep+'</td></tr>'}).join('')+'</table>'}
function logCard(g){if(!g.log.length)return '';return '<div class="card tj-log">'+g.log.slice(0,5).map(function(l){return '<p'+(l.f>=0?' style="color:'+TJ.FAC[l.f].c+'"':'')+'>'+esc(l.t)+'</p>'}).join('')+'</div>'}
function disList(g){var n=g.dis.length;if(!n)return '<div class="card"><h2>沒有爭界</h2><p class="lead">大家插的地都沒有撞在一起，直接結算這個年代。</p></div>';
 return '<div class="card"><h2>'+n+' 處爭界</h2><p class="lead">兩個集團幾乎同時插到同一塊地。下一步，雙方偷偷決定：要械鬥，還是請公親？</p>'+g.dis.map(function(D){return '<p><b style="color:'+fc(g.P[D.a])+'">'+who(g,D.a)+'</b> 對 <b style="color:'+fc(g.P[D.b])+'">'+who(g,D.b)+'</b>：'+D.cells.length+' 格</p>'}).join('')+'</div>'}
var STN={choose:'雙方偷偷決定中',fight:'佈兵中',after:'再打，還是請公親？',cut:'一方劃線中',pick:'另一方挑選中',judge:'公親判斷中',done:'已解決'};
function disBoard(g){var act=g.dis.filter(function(D){return D.st!=='done'}),done=g.dis.filter(function(D){return D.st==='done'});
 return '<p class="lead">還在處理 '+act.length+' 處、已解決 '+done.length+' 處</p>'+disCards(g,act)+(done.length?'<div class="card tj-log">'+done.map(function(D){return '<p>'+who(g,D.a)+' 對 '+who(g,D.b)+'：'+(D.how==='fight'?'械鬥，'+who(g,D.winner)+' 拿下':D.how==='cut'?'我切你選':D.how==='commons'?'公親變事主':'公親劃界')+'</p>'}).join('')+'</div>':'')}
function disCards(g,L){return L.map(function(D){var A=g.P[D.a],B=g.P[D.b],h='<div class="card tj-dis">';
 h+='<div class="tj-vs"><b style="color:'+fc(A)+'">'+who(g,D.a)+'</b><span>對</span><b style="color:'+fc(B)+'">'+who(g,D.b)+'</b></div>';
 h+='<p class="lead">'+D.cells.length+' 格爭界地・'+(D.st==='done'?(D.how==='fight'?'械鬥：'+who(g,D.winner)+' 拿下':D.how==='cut'?'我切你選：分好了':D.how==='commons'?'公親變事主':'公親劃界'):STN[D.st]+(D.until?'（'+secs(D.until)+' 秒）':''))+'</p>';
 if(D.round){h+='<p class="tj-score">第 '+D.round+' 輪・'+D.wA+' : '+D.wB+'</p>';
  if(D.last)h+='<div class="tj-fight"><div>'+men(fc(A),D.last.pa)+'</div><div>'+men(fc(B),D.last.pb)+'</div></div>';
  h+='<p class="tj-loss">已經賠掉：'+(D.lossA+D.lossB)+' 擔（人丁折損＋誤了農時）</p>'}
 if(D.med)h+='<p class="lead">'+ICON('scale')+' 公親：'+who(g,D.med)+'</p>';
 return h+'</div>'}).join('')}
function eraEnd(g){var st=TJ.facStats(g).map(function(x,i){x.i=i;return x}).sort(function(a,b){return b.score-a.score});
 var fought=0,peace=0,lost=0;g.dis.forEach(function(D){if(D.how==='fight')fought++;else peace++});Object.keys(g.P).forEach(function(s){lost+=g.P[s].lost});
 return '<div class="card dark"><h2>1830 年代結束</h2><p class="lead tj-on-dark">'+g.dis.length+' 處爭界：'+fought+' 處打到底、'+peace+' 處請公親。全班一共折損 '+lost+' 個人丁。'+(g.punish?'和氣跌破門檻，官府派兵查辦，每一寮罰 3 擔。':'')+'</p></div>'+
  '<table class="tj-tab"><tr><th>集團</th><th>埔地</th><th>存糧</th><th>聲望</th><th>合計</th></tr>'+st.map(function(x){return '<tr><td><b style="color:'+x.c+'">'+x.n+'</b></td><td>'+x.cells+' 格 ×5</td><td>'+x.grain+'</td><td>'+x.rep+'</td><td><b>'+x.score+'</b></td></tr>'}).join('')+'</table>'+
  '<div class="card warm"><p>想一想：打贏械鬥的寮，扣掉賠掉的人丁和存糧，真的賺到了嗎？聲望高的人，為什麼大家願意請他當公親？</p></div>'+harmBar(g.harmony)+
  '<p class="net">下一節：1866 年・爭界與魚市（製作中）。先按下方「存檔」，下一節用同一台電腦打開會自動接著玩；換電腦時在開始畫面讀檔。</p>'}
V.bar=function(H){var g=H.g;if(!g||!g.P)return '';V.hostClock(H);
 var b={intro:'<button class="btn te" data-act="stake">開始插標搶埔</button>',stake:'<button class="btn gh" data-act="skip">提早結束插標</button>',
  alloc:'<button class="btn gh" data-act="skip">提早收成</button>',harvest:'<button class="btn te" data-act="dispute">'+(g.dis.length?'進入爭界':'結算這個年代')+'</button>',
  dispute:'<button class="btn gh" data-act="skip">時間到，沒決定的由遊戲決定</button>',eraend:'<button class="btn te" data-act="save">存檔（下載）</button>'}[g.step]||'';
 return b};
V.tickText=function(H){var g=H.g;return g&&g.until?secs(g.until)+' 秒':''};

/* ---------- 學生平板 ---------- */
V.student=function(ST,me,api){var g=ST.g;V._api=api;V._ST=ST;V._me=me;
 if(!g||!g.P||!g.P[me])return '<div class="card"><h2>等老師分寮</h2></div>';
 if(ST.ts&&api._ts!==ST.ts){api._ts=ST.ts;api.skew=ST.ts-Date.now()}
 var p=g.P[me],f=TJ.FAC[p.f],h='<div class="tj-me" style="--c:'+f.c+'"><b>'+esc(p.liao)+'</b><span>'+f.n+'</span></div>'+
  '<div class="tj-stats"><span><b>'+TJ.menNow(p)+'</b>人丁</span><span><b>'+p.grain+'</b>存糧</span><span><b>'+TJ.plots(g,me)+'</b>埔地</span><span><b>'+p.rep+'</b>聲望</span></div>';
 var fn=SV[g.step];return h+(fn?fn(g,me,p,api):'')};
var SV={},KEY='<div class="tj-key"><span><i class="k shoal"></i>快浮出來（還插不住）</span><span><i class="k land"></i>可以插</span><span><i class="k dis"></i>爭界</span></div>';
SV.intro=function(g,me,p){var f=TJ.FAC[p.f],mates=Object.keys(g.P).filter(function(s){return +s!==me&&g.P[s].f===p.f});
 return '<div class="card"><h2>你是'+esc(f.n)+'的人</h2><p>'+f.who+'</p><p class="lead">同集團：'+(mates.map(function(s){return who(g,s)}).join('、')||'只有你')+'</p></div>'+
  '<div class="card cool"><p>等一下浮埔會一格一格浮出水面。<b>淺灘發亮</b>的格子再插標；插太早會被潮水沖走，要等 3 秒。</p></div>'};
SV.stake=function(g,me,p,api){var lock=p.lock>Date.now()+(api.skew||0);
 return '<div class="tj-stakebar"><span class="tj-flags">'+ICON('flag')+' 竹標 <b>'+p.flags+'</b></span><span class="tj-clock" id="tjclock">'+secs(g.until,api.skew)+' 秒</span></div>'+
  (lock?'<p class="tj-warn" role="alert">'+ICON('wave')+' 插太早，被潮水沖走了！等 3 秒</p>':'<p class="lead">點虛線圈裡發亮的格子插標。</p>')+
  cropMap(g,me,{reach:p.liao,skew:api.skew})+
  KEY};
SV.alloc=function(g,me,p,api){var a=p.alloc||TJ.defaultAlloc(g,me),wm=TJ.workMax(g,me),m=TJ.menNow(p),fish=TJ.canFish(p);
 var rows=[['sweet','番薯','淡水 4・鹹水 3：哪一年都還好'],['pond','魚塭','淡水 2・鹹水 5：鹹水年好'],['rice','稻','淡水 7・鹹水 0：賭一把']];
 if(fish)rows.push(['fish','下海捕魚','全班共用魚群；捕的人越多，每人分越少']);
 rows.push(['guard','壯丁','守界、械鬥時派得上用場，不生產']);
 var h='<div class="card cool"><p>預報：今年可能是<b>'+(g.forecast==='fresh'?'淡水年':'鹹水年')+'</b>（七成準）。每個人丁吃 1 擔。</p><p class="net">能耕作的人最多 '+wm+' 個（你的埔地 '+TJ.plots(g,me)+' 格＋寮邊 1 塊）。</p></div><div class="card">';
 rows.forEach(function(r){h+='<div class="tj-step"><div><b>'+r[1]+'</b><span>'+r[2]+'</span></div>'+
   (r[0]==='guard'?'<span></span><b class="tj-num">'+a.guard+'</b><span></span>':'<button class="btn gh" data-act="al" data-arg="'+r[0]+'-" aria-label="'+r[1]+'減 1"'+(a[r[0]]?'':' disabled')+'>−</button><b class="tj-num">'+a[r[0]]+'</b><button class="btn gh" data-act="al" data-arg="'+r[0]+'+" aria-label="'+r[1]+'加 1"'+(a.guard?'':' disabled')+'>＋</button>')+'</div>'});
 h+='<p class="net">一共 '+m+' 個人丁。'+(p.lent?'借出 '+p.lent+' 個。':'')+(p.borrowed?'借來 '+p.borrowed+' 個。':'')+'</p></div>';
 h+=p.sent?'<p class="tj-ok" role="status">'+ICON('check')+' 已經送出。還能改，改了再按一次。</p>':'';
 h+='<button class="btn te" data-act="alsend">決定了，送出人丁安排</button>';
 var near=Object.keys(g.P).filter(function(s){return +s!==me&&TJ.liaoNear(p.liao,g.P[s].liao)});
 if(near.length)h+='<div class="card"><h3>相放伴：借 1 個人丁給鄰寮</h3><p class="net">借出去的人丁這一年替對方做事，你的聲望 +1，帳本上會記一筆。</p><div class="tj-lend">'+
  near.map(function(s){return '<button class="btn gh sm" data-act="lend" data-arg="'+s+'"'+(m<=1?' disabled':'')+'>借給 '+who(g,s)+'</button>'}).join('')+'</div></div>';
 return h};
SV.harvest=function(g,me,p){var r=p.got||{};
 return '<div class="card dark"><h2>'+(g.water==='fresh'?'淡水年':'鹹水年')+'</h2><p class="lead tj-on-dark">作物收 '+(r.crop||0)+' 擔'+(r.fish?'、捕魚 '+r.fish+' 擔':'')+'，人丁吃掉 '+(r.eat||0)+' 擔。'+(r.left?'存糧不夠，走了 1 個人丁。':'')+'</p></div>'+
  (r.best>r.crop?'<p class="lead">如果全種最合今年水的作物，可以收 '+r.best+' 擔。</p>':'')+
  '<div class="card cool"><p>壯丁 '+(p.guard||0)+' 個。'+(g.dis.some(function(D){return D.a===me||D.b===me})?'<b>你有爭界地</b>，等老師開始爭界。':'你沒有爭界地，等一下可以支援同集團的人。')+'</p></div>'};
SV.dispute=function(g,me,p,api){var h='',mine=false;
 g.dis.forEach(function(D,di){if(D.st==='done')return;var sd=me===D.a?'A':me===D.b?'B':null,o=sd?g.P[sd==='A'?D.b:D.a]:null,os=sd==='A'?D.b:D.a;
  if(sd){mine=true;h+='<div class="card tj-dis"><h2>和 '+who(g,os)+' 爭 '+D.cells.length+' 格</h2>'+cropMap(g,me,{only:D.cells,sel:D.st==='cut'&&D.cutter===me?(api.local.cut||[]):D.st==='pick'?D.grp:null,pick:D.st==='cut'&&D.cutter===me});
   if(D.st==='choose')h+=D.ch[sd]?'<p class="tj-ok">'+ICON('check')+' 你選了「'+(D.ch[sd]==='fight'?'械鬥':'請公親')+'」，等對方。</p>':
    '<p class="lead">雙方偷偷選。都選請公親就調解；有一方要打，就開打（先伸手的一方聲望 +2）。</p><div class="tj-two"><button class="btn" data-act="dis" data-arg="'+di+':choose:fight">械鬥</button><button class="btn te" data-act="dis" data-arg="'+di+':choose:peace">'+ICON('scale')+' 請公親</button></div>';
   else if(D.st==='fight'){var gl=TJ.guardLeft(p),n=Math.min(api.local['c'+di]==null?gl:api.local['c'+di],gl);
    h+='<p class="tj-score">第 '+D.round+' 輪・你 '+D['w'+sd]+' : '+D['w'+(sd==='A'?'B':'A')]+' 對方　三戰兩勝</p>'+(D['in'+sd]?'<p class="tj-ok">同集團援軍到了：'+D['in'+sd]+' 人</p>':'')+
     (D['ok'+sd]?'<p class="tj-ok">'+ICON('check')+' 已派 '+D['c'+sd]+' 人，等對方。</p>':
     '<p class="lead">要派幾個壯丁上陣？派越多越容易贏，但每輪會折損三成，也誤了農時。</p><div class="tj-step"><div><b>上陣</b><span>壯丁 '+gl+' 個</span></div><button class="btn gh" data-act="cm" data-arg="'+di+':-"'+(n?'':' disabled')+' aria-label="少派 1 人">−</button><b class="tj-num">'+n+'</b><button class="btn gh" data-act="cm" data-arg="'+di+':+"'+(n<gl?'':' disabled')+' aria-label="多派 1 人">＋</button></div>'+men(fc(p),n)+
     '<button class="btn" data-act="dis" data-arg="'+di+':commit:'+n+'">派 '+n+' 人上陣</button>')+
     '<p class="tj-loss">已經賠掉：'+(sd==='A'?D.lossA:D.lossB)+' 擔</p>'}
   else if(D.st==='after')h+='<p class="tj-score">這一輪 '+(D.last.win===sd?'你贏了':'對方贏了')+'・'+D['w'+sd]+' : '+D['w'+(sd==='A'?'B':'A')]+'</p><p class="tj-loss">已經賠掉：'+(sd==='A'?D.lossA:D.lossB)+' 擔。賠掉的拿不回來。</p>'+
    (D['go'+sd]?'<p class="tj-ok">'+ICON('check')+' 等對方決定</p>':'<div class="tj-two"><button class="btn" data-act="dis" data-arg="'+di+':after:go">再打一輪</button><button class="btn te" data-act="dis" data-arg="'+di+':after:peace">'+ICON('scale')+' 停手，請公親</button></div>');
   else if(D.st==='cut')h+=D.cutter===me?'<p class="lead">你負責<b>劃線</b>：點格子分成兩塊（橘框是第一塊）。分好後，<b>對方先挑</b>，所以要分得公平。</p><button class="btn te" data-act="cutsend" data-arg="'+di+'"'+((api.local.cut||[]).length&&(api.local.cut||[]).length<D.cells.length?'':' disabled')+'>分好了，讓對方先挑</button>':'<p class="lead">對方正在劃線，分好後由你先挑。</p>';
   else if(D.st==='pick')h+=D.picker===me?'<p class="lead">對方分好了，你先挑：</p><div class="tj-two"><button class="btn" data-act="dis" data-arg="'+di+':pick:1">要第一塊（橘框 '+D.grp.length+' 格）</button><button class="btn te" data-act="dis" data-arg="'+di+':pick:2">要第二塊（'+(D.cells.length-D.grp.length)+' 格）</button></div>':'<p class="lead">對方正在挑。你分得公平嗎？</p>';
   else if(D.st==='judge')h+='<p class="lead">'+ICON('scale')+' 公親 '+who(g,D.med)+' 正在判。</p>';
   h+='</div>'}
  else if(D.med===me&&D.st==='judge'){mine=true;var A=g.P[D.a],B=g.P[D.b];
   h+='<div class="card warm"><h2>'+ICON('scale')+' 你被請去當公親</h2><p>大家看你聲望高，請你判這一格。雙方各付你 2 擔謝禮。</p><div class="tj-col"><button class="btn gh" data-act="dis" data-arg="'+di+':judge:A">判給 '+who(g,D.a)+'（聲望 '+A.rep+'）</button><button class="btn gh" data-act="dis" data-arg="'+di+':judge:B">判給 '+who(g,D.b)+'（聲望 '+B.rep+'）</button><button class="btn gh sm" data-act="dis" data-arg="'+di+':judge:M">劃給自己（大家都會看到）</button></div></div>'}
  else if(D.st==='fight'&&(g.P[D.a].f===p.f||g.P[D.b].f===p.f)){var sd2=g.P[D.a].f===p.f?'A':'B',tg=sd2==='A'?D.a:D.b;
   h+='<div class="card"><h3>同集團的 '+who(g,tg)+' 在械鬥</h3><p class="net">派壯丁去援助，下一輪到。援軍也會折損。你還有 '+TJ.guardLeft(p)+' 個壯丁。</p><button class="btn gh" data-act="dis" data-arg="'+di+':aid:'+sd2+'"'+(TJ.guardLeft(p)?'':' disabled')+'>派 1 個壯丁去援助</button></div>'}});
 if(!mine&&!h)h='<div class="card"><h2>看大螢幕</h2><p class="lead">其他寮正在處理界址。</p></div>';
 return h};
SV.eraend=function(g,me,p){var nt=p.notes.filter(function(x,i,a){return a.indexOf(x)===i});
 return '<div class="card dark"><h2>1830 年代結束</h2><p class="lead tj-on-dark">埔地 '+TJ.plots(g,me)+' 格、存糧 '+p.grain+' 擔、聲望 '+p.rep+'。折損人丁 '+p.lost+'、相放伴 '+p.helped+' 次、當公親 '+p.mediated+' 次。</p></div>'+
  (nt.length?'<div class="card"><h3>你這個年代遇到的事</h3>'+nt.map(function(x){return '<p>'+esc(x)+'</p>'}).join('')+'</div>':'')};
V.sact={
 al:function(ST,me,api,arg){var g=ST.g,p=g.P[me],k=arg.slice(0,-1),d=arg.slice(-1)==='+'?1:-1,a=JSON.parse(JSON.stringify(p.alloc||TJ.defaultAlloc(g,me)));
  if(d>0&&a.guard<=0)return;if(d<0&&a[k]<=0)return;a[k]+=d;a.guard-=d;a=TJ.fixAlloc(g,me,a);p.alloc=a;p.sent=false;api.send({t:'alloc',a:a});api.save()},
 alsend:function(ST,me,api){var p=ST.g.P[me];p.sent=true;api.send({t:'alloc',a:p.alloc||TJ.defaultAlloc(ST.g,me),send:1});api.save()},
 lend:function(ST,me,api,arg){api.send({t:'lend',to:+arg})},
 dis:function(ST,me,api,arg){var x=arg.split(':'),m={di:+x[0],t:x[1]};if(x[1]==='commit')m.n=+x[2];else if(x[1]==='aid'){m.side=x[2];m.n=1}else m.v=x[2];api.send(m)},
 cm:function(ST,me,api,arg){var x=arg.split(':'),gl=TJ.guardLeft(ST.g.P[me]),k='c'+x[0],n=api.local[k]==null?gl:api.local[k];n=Math.max(0,Math.min(gl,n+(x[1]==='+'?1:-1)));api.local[k]=n;api.save()},
 cutsend:function(ST,me,api,arg){api.send({t:'cut',di:+arg,grp:api.local.cut||[]});api.local.cut=[];api.save()}
};
// 插標與劃線：pointerdown 立刻送，不等 click（狀態一直更新，click 容易掉）
function tapCell(e){var el=e.target.closest&&e.target.closest('[data-cell],[data-pick]');if(!el||!V._api)return;e.preventDefault();var api=V._api;
 if(el.hasAttribute('data-cell')){var i=+el.getAttribute('data-cell');if(el.classList.contains('land'))el.classList.add('pend');api.send({t:'stake',i:i})}
 else{var j=+el.getAttribute('data-pick'),c=api.local.cut||[],k=c.indexOf(j);if(k>=0)c.splice(k,1);else c.push(j);api.local.cut=c;api.save()}}
document.addEventListener('pointerdown',tapCell);
document.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' ')tapCell(e)});
// 浮出與倒數：只改 class 與文字
setInterval(function(){var sk=V._api&&location.hash.indexOf('host')<0?V._api.skew||0:0;
 var els=document.querySelectorAll('[data-em]');for(var i=0;i<els.length;i++){var el=els[i],c=V.emClass(+el.getAttribute('data-em'),sk),cl=el.classList;
  if(!cl.contains(c)){cl.remove('deep','shoal','land');cl.add(c)}}
 var ck=document.getElementById('tjclock'),src=location.hash.indexOf('host')>=0?null:V._ST;
 if(ck&&src&&src.g&&src.g.until){var t=secs(src.g.until,sk)+' 秒';if(ck.textContent!==t)ck.textContent=t}},200);
V.hostClock=function(H){var ck=document.getElementById('tjclock');if(ck&&H.g&&H.g.until){var t=secs(H.g.until)+' 秒';if(ck.textContent!==t)ck.textContent=t}};

/* ---------- 開始畫面的說明、存檔讀檔 ---------- */
V.rulesHtml='<h2>怎麼玩</h2><p>全班分進十六寮、四個集團。每個年代三件事：<b>插標搶埔</b>（看準浮埔浮出的瞬間點下去）、<b>分人丁</b>（種什麼、要不要留壯丁、借人給鄰寮）、<b>爭界</b>（械鬥或請公親；聲望最高的人當公親）。</p>'+
 '<p class="net">人數不到 8 人時，缺的集團由電腦當鄰寮，老師一個人也能測試。</p>'+
 '<p><label class="btn gh sm" for="tjload">讀取存檔（上一節下載的檔案）</label><input id="tjload" type="file" accept=".json,application/json" class="tj-file"></p><p class="net" id="tjloadmsg"></p>';
document.addEventListener('change',function(e){if(e.target.id!=='tjload')return;var f=e.target.files[0];if(!f)return;var r=new FileReader();
 r.onload=function(){try{var d=JSON.parse(r.result);if(!d.g||!d.g.P)throw 0;window._tjLoad=d;document.getElementById('tjloadmsg').textContent='讀到存檔：'+d.when+'，'+Object.keys(d.g.P).length+' 個寮民。按「開始」就接著玩。'}
  catch(x){document.getElementById('tjloadmsg').textContent='這個檔案讀不出來，請確認是「台江十六寮」下載的存檔。'}};r.readAsText(f)});
V.download=function(H){var d={game:'taijiang',v:2,when:new Date().toLocaleString('zh-TW'),g:H.g},a=document.createElement('a');
 a.href=URL.createObjectURL(new Blob([JSON.stringify(d)],{type:'application/json'}));a.download='台江十六寮_存檔_'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();a.remove()};
})();
