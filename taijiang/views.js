/* 台江十六寮：畫面（老師大螢幕、學生平板） */
(function(){
var V=window.TJV={},TJ=window.TJ;
var COL=['#205E86','#D95D39','#2A6F68','#8A5A12','#6B4E9B','#B0413E','#3C7A3A','#475569'];
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function mapFile(H){var g=H.g;return (g.r===0&&H.ph==='intro')?'map_1823.svg':['map_1830.svg','map_1866.svg','map_1904.svg'][g.r]}
function fishBar(f){return '<div class="tj-fish"><span>內海魚群</span><div class="tj-meter" role="img" aria-label="內海魚群 '+f+' / 100"><i style="width:'+f+'%"></i></div><b>'+f+'</b></div>'}
V.host=function(H){var g=H.g;if(!g.liao)return '';var ev=TJ.EVENTS[TJ.YEARS[g.r]],h='<div class="tj-host">';
 // 地圖
 h+='<div class="tj-map"><img src="assets/taijiang/map/'+mapFile(H)+'?v=20261205c" alt="台江地圖">';
 g.liao.forEach(function(l,i){var p=TJ.xy(l.name),st=H.ph==='plan'?(l.dec.lock?'已決定':'討論中'):'';
  var fd=TJ.isFounded(l.name,TJ.YEARS[g.r]);if(!st&&!fd)st=TJ.foundYear(l.name)===1895&&!TJ.FOUND[l.name]?'草寮，成庄年代不詳':'草寮，'+TJ.foundYear(l.name)+' 年前後成庄';
  h+='<div class="tj-pin" style="left:'+p[0]+'%;top:'+p[1]+'%;--c:'+COL[i]+'"><b>'+l.name+'</b>'+(st?'<span class="'+(H.ph==='plan'&&l.dec.lock?'ok':'')+'">'+(H.ph==='plan'&&l.dec.lock?ICON('check')+' ':'')+st+'</span>':'')+'</div>'});
 if(g.flood&&H.ph!=='intro')h+='<div class="tj-flood">今年大水淹到：'+g.flood+'邊</div>';
 h+='</div><div class="tj-side">';
 if(g.r===2)h+='<p class="tj-mapnote">這一回合暫用 1904 年堡圖。1904 年曾文溪又改道一次，1895 年的河道和這張圖不同。</p>';
 if(H.ph==='intro'){h+='<div class="card dark"><p class="kick" style="color:var(--or)">'+TJ.YEARS[g.r]+' 年</p><h2>'+ev.title+'</h2><p class="lead" style="color:#D9DED9">'+ev.text+'</p></div><div class="card warm"><p>'+ev.card+'</p></div>'+fishBar(g.fish)+groups(g)}
 else if(H.ph==='plan'){var n=g.liao.filter(function(l){return l.dec.lock}).length;h+='<div class="card"><h2>'+TJ.YEARS[g.r]+' 年：各寮討論中</h2><p class="lead">已經決定：'+n+' / '+g.liao.length+' 個寮</p></div>'+fishBar(g.fish)+table(g,false)}
 else if(H.ph==='result'){var last=g.hist[g.hist.length-1];h+='<div class="card"><h2>'+last.year+' 年結算</h2><p class="lead">全班從內海捕了 '+last.taken+' 份魚；魚群剩 '+last.fishAfter+'。'+(last.flood?'大水淹到'+last.flood+'邊。':'今年沒有淹大水。')+'</p></div>'+fishBar(g.fish)+table(g,true)}
 else if(H.ph==='end')h+=ending(g);
 return h+'</div></div>'};
function groups(g){return '<div class="card"><h2>各寮成員</h2>'+g.liao.map(function(l,i){return '<p><b style="color:'+COL[i]+'">'+l.name+'</b>：'+l.mem.map(function(s){return s+' 號（'+TJ.rolesOf(l,s).join('、')+'）'}).join('　')+'</p>'}).join('')+'</div>'}
function table(g,res){return '<table class="tj-tab"><tr><th>寮</th><th>人力</th><th>糧食</th><th>銀兩</th><th>民心</th><th>田／塭／鹽</th>'+(res?'<th>這一年</th>':'')+'</tr>'+
 g.liao.map(function(l,i){var lg=l.log[l.log.length-1];return '<tr><td><b style="color:'+COL[i]+'">'+l.name+'</b></td><td>'+l.ppl+'</td><td>'+Math.round(l.food)+'</td><td>'+l.silver+'</td><td>'+l.heart+'</td><td>'+l.plots.sweet+'／'+l.plots.pond+'／'+l.plots.salt+(l.dike>=2?'　有堤防':l.dike?'　堤防蓋一半':'')+'</td>'+
  (res&&lg?'<td>捕魚 '+lg.sea+'、賺 '+lg.earn+' 銀'+(lg.note?'；'+lg.note:'')+'</td>':'')+'</tr>'}).join('')+'</table>'}
function ending(g){var L=g.liao.map(function(l,i){return {l:l,i:i,w:TJ.wealth(l)}});
 var byW=L.slice().sort(function(a,b){return b.w-a.w}),byH=L.slice().sort(function(a,b){return b.l.heart-a.l.heart});
 return '<div class="card dark"><h2>三個年代結束</h2><p class="lead" style="color:#D9DED9">全班共用的內海魚群：剩 <b style="color:var(--or)">'+g.fish+'</b> / 100</p></div>'+
  '<div class="tj-two"><div class="card"><h2>財富</h2>'+byW.map(function(x){return '<p><b style="color:'+COL[x.i]+'">'+x.l.name+'</b>　'+x.w+'</p>'}).join('')+'<p class="net">銀兩＋土地＋存糧</p></div>'+
  '<div class="card"><h2>民心</h2>'+byH.map(function(x){return '<p><b style="color:'+COL[x.i]+'">'+x.l.name+'</b>　'+x.l.heart+'</p>'}).join('')+'</div></div>'+
  '<div class="card warm"><p>想一想：財富第一的寮，民心也第一嗎？內海的魚如果捕光了，誰會最先吃虧？</p></div>'}
V.bar=function(H){var g=H.g;if(!g.liao)return '';
 if(H.ph==='intro')return '<button class="btn" data-act="plan">開始討論 '+TJ.YEARS[g.r]+' 年</button>';
 if(H.ph==='plan')return '<button class="btn" data-act="settle">結算這一年</button>';
 if(H.ph==='result')return g.r<TJ.YEARS.length-1?'<button class="btn" data-act="next">進入 '+TJ.YEARS[g.r+1]+' 年</button>':'<button class="btn" data-act="next">看最後結果</button>';
 return ''};
// ---- 學生 ----
function step(act,k,v,max,label,sub){return '<div class="tj-step"><div><b>'+label+'</b>'+(sub?'<span>'+sub+'</span>':'')+'</div><button class="btn gh sm" data-act="'+act+'" data-arg="'+k+':'+(v-1)+'" '+(v<=0?'disabled':'')+' aria-label="'+label+'減一">−1</button><b class="tj-num">'+v+'</b><button class="btn gh sm" data-act="'+act+'" data-arg="'+k+':'+(v+1)+'" '+(v>=max?'disabled':'')+' aria-label="'+label+'加一">+1</button></div>'}
V.student=function(ST,me,api){var g=ST.g||{};if(!g.liao)return '<h2>等老師分寮</h2>';
 var i=TJ.myLiao(g,me);if(i<0)return '<h2>你這次沒有分到寮</h2><p class="lead">請舉手告訴老師。</p>';
 var l=g.liao[i],roles=TJ.rolesOf(l,me),d=l.dec,yr=g.year,h='<div class="tj-me" style="--c:'+COL[i]+'"><h1>'+l.name+'</h1><p class="lead">你是：<b>'+roles.join('、')+'</b>　｜　'+yr+' 年　｜　'+(TJ.isFounded(l.name,yr)?(TJ.foundYear(l.name)<=1830?'已有人定居（成庄年代待考）':'已成庄'):'還是草寮')+'</p></div>';
 h+='<div class="tj-stats"><span>人力 <b>'+l.ppl+'</b></span><span>糧食 <b>'+Math.round(l.food)+'</b></span><span>銀兩 <b>'+l.silver+'</b></span><span>民心 <b>'+l.heart+'</b></span></div>';
 if(ST.ph==='intro'){var ev=TJ.EVENTS[yr];return h+'<div class="card"><h2>'+ev.title+'</h2><p>'+ev.text+'</p></div><p class="lead">看大螢幕，等老師開始討論。</p>'}
 if(ST.ph==='result'||ST.ph==='end'){var lg=l.log[l.log.length-1];return h+(lg?'<div class="card"><h2>'+lg.year+' 年結果</h2><p>種出番薯 '+lg.sweet+'、魚塭 '+lg.pond+' 份、內海捕魚 '+lg.sea+' 份、鹽 '+lg.salt+'。</p><p>賣掉換得 '+lg.earn+' 銀；吃掉糧食 '+lg.eat+'。</p>'+(lg.note?'<p><b>'+lg.note+'</b></p>':'')+'</div>':'')+'<p class="lead">看大螢幕。</p>'}
 var pr=TJ.project(l,g.fish),used=TJ.used(d);
 if(d.lock)h+='<div class="card cool"><h2>'+ICON('check')+' 本寮已經決定</h2><p>等其他寮。'+(roles.indexOf('頭人')>=0?'想改的話：':'')+'</p>'+(roles.indexOf('頭人')>=0?'<button class="btn gh" data-act="unlock">再改一下</button>':'')+'</div>';
 h+='<p class="tj-left">還沒派工作的人力：<b>'+(l.ppl-used)+'</b> / '+l.ppl+(used>l.ppl?'　<span class="tj-warn">派太多了！多出來的船不會出海</span>':'')+'</p>';
 var dis=d.lock?' tj-off':'';
 if(roles.indexOf('頭人')>=0){h+='<div class="card'+dis+'"><h2>頭人：分配人力</h2>'+TJ.LAB.map(function(x){var cap=TJ.capOf(l,x[0]);return step('lab',x[0],d.lab[x[0]],x[0]==='clear'?l.ppl:cap,x[1],x[0]==='clear'?'每 3 人開出 1 塊新魚塭':'有 '+l.plots[x[2]]+' 塊，最多 '+cap+' 人')}).join('');
  if(g.r!==0||l.dike)h+='<p><b>堤防</b>（花 4 銀，蓋兩次才完成；現在'+(l.dike>=2?'已完成':l.dike?'蓋了一半':'還沒蓋')+'）</p><div class="tj-two"><button class="btn '+(d.dike==='go'?'te on':'gh')+'" data-act="dike" data-arg="go" aria-pressed="'+(d.dike==='go')+'">今年蓋／修</button><button class="btn '+(d.dike!=='go'?'te on':'gh')+'" data-act="dike" data-arg="no" aria-pressed="'+(d.dike!=='go')+'">今年不蓋</button></div>';
  else h+='<p><b>堤防</b>（花 4 銀，蓋兩次才完成）</p><div class="tj-two"><button class="btn '+(d.dike==='go'?'te on':'gh')+'" data-act="dike" data-arg="go">今年開始蓋</button><button class="btn '+(d.dike!=='go'?'te on':'gh')+'" data-act="dike" data-arg="no">今年不蓋</button></div>';
  h+='</div>'}
 if(roles.indexOf('漁夫')>=0)h+='<div class="card'+dis+'"><h2>漁夫：派船到內海</h2><p>內海魚群現在是 <b>'+g.fish+'</b> / 100（只有漁夫看得到）。每艘船大約捕 '+TJ.catchPerBoat(g.fish)+' 份，每艘要 1 個人力。</p>'+step('boats','b',d.boats,4,'船','最多 4 艘')+'</div>';
 if(roles.indexOf('商人')>=0)h+='<div class="card'+dis+'"><h2>商人：魚要賣還是留著吃？</h2><p>魚 1 份賣 '+TJ.PRICE.fish+' 銀，或當 2 份糧食；鹽 1 份賣 '+TJ.PRICE.salt+' 銀。</p><div class="tj-col">'+[['all','全部賣掉，換銀兩'],['half','賣一半、留一半吃'],['keep','全部留著吃']].map(function(o){return '<button class="btn '+(d.sell===o[0]?'te on':'gh')+'" data-act="sell" data-arg="'+o[0]+'" aria-pressed="'+(d.sell===o[0])+'">'+o[1]+'</button>'}).join('')+'</div></div>';
 if(roles.indexOf('書記')>=0)h+='<div class="card'+dis+'"><h2>書記：照現在的安排試算</h2><p>種出糧食 '+pr.food+'；全寮要吃 '+pr.eat+'。</p><p>年底存糧：<b class="'+(pr.net<0?'tj-warn':'')+'">'+pr.net+'</b>'+(pr.net<0?'（不夠吃！會有人離開）':'')+'</p><p>預估賺 '+pr.silver+' 銀（如果沒淹水、別的寮也照現在的船數）。</p><button class="btn gh" data-act="check">我算好了，告訴大家</button>'+(d.who['書記']?'<p class="net">已經告訴大家。</p>':'')+'</div>';
 if(roles.indexOf('頭人')>=0&&!d.lock)h+='<button class="btn" data-act="lock">本寮決定好了，送出</button>';
 else if(!d.lock)h+='<p class="lead">討論好以後，由頭人按「送出」。</p>';
 return h};
function setter(t){return function(ST,me,api,arg){var p=String(arg).split(':');api.send({t:t,k:p[0],v:+p[1]})}}
V.sact={lab:setter('lab'),boats:function(ST,me,api,arg){api.send({t:'boats',v:+String(arg).split(':')[1]})},
 sell:function(ST,me,api,arg){api.send({t:'sell',v:arg})},dike:function(ST,me,api,arg){api.send({t:'dike',v:arg})},
 check:function(ST,me,api){api.send({t:'check'})},lock:function(ST,me,api){api.send({t:'lock'})},unlock:function(ST,me,api){api.send({t:'unlock'})}};
})();
