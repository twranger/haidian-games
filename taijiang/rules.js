/* 台江十六寮：遊戲規則與結算（老師端和學生端共用）
   一回合＝一個年代。三回合：1830、1866、1895，對應考證的拓墾時序（見 assets/taijiang/map/SOURCES.md）。
   數字都是為了好玩好懂，不是史實產量。 */
(function(){
var TJ=window.TJ={};
// 十六寮位置（WGS84），來源見 assets/taijiang/map/SOURCES.md
var LIAO={'學甲寮':[120.1474,23.0776],'溪南寮':[120.1563,23.0719],'公親寮':[120.2003,23.0783],'新寮':[120.1973,23.0689],'中洲寮':[120.2160,23.0648],'五塊寮':[120.2270,23.0613],'布袋嘴寮':[120.2069,23.0633],'總頭寮':[120.2029,23.0545],'溪心寮':[120.1885,23.0575],'本淵寮':[120.1750,23.0516],'海尾寮':[120.1840,23.0392],'草湖寮':[120.1975,23.0408],'陳卿寮':[120.2056,23.0409],'南路寮':[120.2108,23.0396],'和順寮':[120.2144,23.0461],'溪頂寮':[120.2137,23.0324]};
TJ.LIAO=LIAO;
// 各組依序分到的寮（分散在地圖各方位，水災才分得出輸贏）
var ORDER=['學甲寮','公親寮','中洲寮','海尾寮','五塊寮','本淵寮','溪頂寮','總頭寮'];
var ROLES=['頭人','漁夫','商人','書記'];TJ.ROLES=ROLES;
TJ.YEARS=[1830,1866,1895];
// 各寮出現的回合（考證見 SOURCES.md「十六寮成庄年代」與 Fable 審圖報告）：
// 1830：海尾寮（浮覆之初已有漁戶）、和順寮（道光初成村）——最早有人住，不一定已成庄
// 1866：《台灣縣輿圖纂要》武定里庄名單上有的：中洲、新寮、本淵、總頭、布袋嘴、溪心
// 1895：五塊寮、溪頂寮見於 1895 外武定里地圖；公親、學甲、溪南、草湖、陳卿、南路六寮年代不詳，暫列 1895
TJ.FOUND={'海尾寮':1830,'和順寮':1830,'中洲寮':1866,'新寮':1866,'本淵寮':1866,'總頭寮':1866,'布袋嘴寮':1866,'溪心寮':1866};
TJ.foundYear=function(name){return TJ.FOUND[name]||1895};
TJ.isFounded=function(name,year){return year>=TJ.foundYear(name)};
TJ.PRICE={fish:3,salt:2};
TJ.LAB=[['sweet','番薯田','sweet'],['pond','魚塭','pond'],['salt','鹽田','salt'],['clear','開墾新魚塭',null]];
// 地圖投影：和 assets/taijiang/map 的 SVG 一樣（viewBox 1000×1021）
TJ.xy=function(name){var p=LIAO[name],X0=120.09,X1=120.255,Y1=23.13,c=Math.cos(23.05*Math.PI/180),k=1000/((X1-X0)*c);
 return [(p[0]-X0)*c*k/10,(Y1-p[1])*k/10.21]};  // 百分比
TJ.zone=function(name){var p=LIAO[name],z=[];if(p[1]>23.062)z.push('北');if(p[1]<23.046)z.push('南');if(p[0]>120.205)z.push('東');if(p[0]<120.18)z.push('西');return z};
TJ.EVENTS={
 1830:{title:'1830 年：菅仔埔浮出來了',text:'七年前曾文溪改道，泥沙把台江填出一大片新地，官府也開放招墾。大家搶著來搭草寮。新浮出來的地長滿菅芒，叫「菅仔埔」，土很鹹，要挖池塘存雨水才有淡水喝（這種池塘叫「食水堀」）。現在只有海尾寮、和順寮一帶比較多人住，其他地方還只是幾間草寮。內海還剩一大片水，魚很多，是大家共用的。',card:'機會成本：每個人只能做一件事。派去捕魚，就不能種番薯。'},
 1866:{title:'1866 年：雨季又到了',text:'三十多年過去，依後人考證，這時至少有十二個寮已經成庄；地圖上的實心點，是官府里冊裡查得到名字的七個。曾文溪沒有堤防，常常淹大水。今年會淹到哪一邊？誰也不知道。',card:'雞蛋分籃：田、魚塭、鹽田都有的寮，淹到一種還有別的。蓋好堤防的寮不怕淹。'},
 1895:{title:'1895 年：颱風把堤防沖壞了一半',text:'十六寮都成庄了，內海大多變成魚塭和田，只剩四草湖一帶的水。已經花錢蓋堤防的寮，堤防被沖壞了一半。要再花錢修，還是不修了？',card:'沉沒成本：已經花掉的錢拿不回來。要不要再花，只看「以後會不會淹、修了有沒有用」。'}
};
TJ.rulesHtml='<h2>玩法</h2><p>全班分成幾個寮，每個寮 3～4 人，每人一個角色：<b>頭人</b>分配人力、<b>漁夫</b>決定派幾艘船到共用的內海、<b>商人</b>決定魚要賣掉還是留著吃、<b>書記</b>幫大家算糧食夠不夠。</p><p>一回合是一個年代：1830、1866、1895。一開始大家只是來搭草寮的墾戶，寮會一個一個成庄。每一年，寮裡的人都要吃飯：糧食不夠，民心會下降、有人離開。內海的魚是大家共用的，捕太多，明年就變少。</p><p>最後比三樣：<b>財富</b>、<b>民心</b>，還有全班共用的<b>內海魚群</b>。</p>';

function newLiao(name){return {name:name,mem:[],ppl:8,food:12,silver:10,heart:60,plots:{sweet:2,pond:1,salt:1},dike:0,dec:blankDec(),log:[]}}
function blankDec(){return {lab:{sweet:0,pond:0,salt:0,clear:0},boats:0,sell:'half',dike:'no',lock:false,who:{}}}
TJ.setup=function(H){
 var seats=Object.keys(H.seats).map(Number).sort(function(a,b){return a-b}),n=seats.length;
 var G=Math.max(1,Math.min(ORDER.length,Math.round(n/4)||1)),L=[];
 for(var i=0;i<G;i++)L.push(newLiao(ORDER[i]));
 var per=Math.ceil(n/G);seats.forEach(function(s,i){L[Math.min(G-1,Math.floor(i/per))].mem.push(s)});
 H.g={r:0,fish:100,liao:L,hist:[],flood:null};
};
TJ.myLiao=function(g,seat){for(var i=0;i<g.liao.length;i++)if(g.liao[i].mem.indexOf(seat)>=0)return i;return -1};
// 這個座號負責哪些角色（人少的寮，第一個人兼其他角色）
TJ.rolesOf=function(l,seat){var k=l.mem.indexOf(seat),out=[];if(k<0)return out;
 if(k>=ROLES.length)return [ROLES[k%ROLES.length]];   // 第 5 個人起，和前面的人共用角色
 for(var r=0;r<ROLES.length;r++){var owner=r<l.mem.length?r:0;if(owner===k)out.push(ROLES[r])}return out};
TJ.capOf=function(l,key){return key==='clear'?99:l.plots[key]*2};
TJ.used=function(d){return d.lab.sweet+d.lab.pond+d.lab.salt+d.lab.clear+d.boats};
TJ.catchPerBoat=function(fish){return Math.round(fish/25*10)/10};
// 試算：不含水災，給書記和學生看
TJ.project=function(l,fish,boatsAll){var d=l.dec,over=Math.max(0,TJ.used(d)-l.ppl),boats=Math.max(0,d.boats-over);
 var per=TJ.catchPerBoat(fish),want=boatsAll||boats,share=want?Math.min(1,fish/(want*per||1)):1;
 var sea=Math.round(boats*per*share*10)/10,pondFish=d.lab.pond,fishAll=sea+pondFish;
 var keep=d.sell==='keep'?fishAll:d.sell==='half'?fishAll/2:0;
 var food=d.lab.sweet*4+keep*2,eat=l.ppl*2,salt=d.lab.salt*2;
 var silver=Math.round((fishAll-keep)*TJ.PRICE.fish+salt*TJ.PRICE.salt);
 return {boats:boats,sea:sea,pondFish:pondFish,keep:keep,food:food,eat:eat,net:Math.round((l.food+food-eat)*10)/10,silver:silver,idle:Math.max(0,l.ppl-TJ.used(d))}};
TJ.pub=function(H){var g=H.g;if(!g.liao)return {};
 return {r:g.r,year:TJ.YEARS[g.r],fish:g.fish,flood:g.flood,liao:g.liao.map(function(l){return {name:l.name,mem:l.mem,ppl:l.ppl,food:l.food,silver:l.silver,heart:l.heart,plots:l.plots,dike:l.dike,dec:l.dec,log:l.log}}),hist:g.hist}};
TJ.onMsg=function(H,d,seat){var g=H.g;if(!g.liao||H.ph!=='plan')return;var i=TJ.myLiao(g,seat);if(i<0)return;var l=g.liao[i],dec=l.dec,roles=TJ.rolesOf(l,seat);
 if(dec.lock&&d.t!=='unlock')return;
 if(d.t==='lab'&&roles.indexOf('頭人')>=0){var k=d.k;if(!(k in dec.lab))return;var v=Math.max(0,Math.min(TJ.capOf(l,k),+d.v||0));dec.lab[k]=v;dec.who['頭人']=1;return true}
 if(d.t==='dike'&&roles.indexOf('頭人')>=0){dec.dike=d.v==='go'?'go':'no';return true}
 if(d.t==='boats'&&roles.indexOf('漁夫')>=0){dec.boats=Math.max(0,Math.min(4,+d.v||0));dec.who['漁夫']=1;return true}
 if(d.t==='sell'&&roles.indexOf('商人')>=0){if(['all','half','keep'].indexOf(d.v)<0)return;dec.sell=d.v;dec.who['商人']=1;return true}
 if(d.t==='check'&&roles.indexOf('書記')>=0){dec.who['書記']=1;return true}
 if(d.t==='lock'&&roles.indexOf('頭人')>=0){dec.lock=true;return true}
 if(d.t==='unlock'&&roles.indexOf('頭人')>=0){dec.lock=false;return true}
};
// 新的一年：沿用去年的安排當預設（人力變少時從開墾、鹽田先減），只有堤防要重新決定
TJ.beginYear=function(H){var g=H.g;g.liao.forEach(function(l){var o=l.dec,d=blankDec();d.boats=o.boats;d.sell=o.sell;
  ['sweet','pond','salt','clear'].forEach(function(k){d.lab[k]=Math.min(o.lab[k],TJ.capOf(l,k))});
  ['clear','salt','pond','sweet'].forEach(function(k){var over=TJ.used(d)-l.ppl;if(over>0){var cut=Math.min(over,d.lab[k]);d.lab[k]-=cut}});
  l.dec=d});g.flood=null;H.ph='plan'};
TJ.settle=function(H){var g=H.g,year=TJ.YEARS[g.r];
 var flood=null;if(g.r===1)flood=['北','南','東','西'][Math.floor(Math.random()*4)];
 if(g.r===2&&Math.random()<0.5)flood=['北','南','東','西'][Math.floor(Math.random()*4)];
 g.flood=flood;
 if(g.r===2)g.liao.forEach(function(l){if(l.dike>=2)l.dike=1});
 var boatsAll=0;g.liao.forEach(function(l){boatsAll+=TJ.project(l,g.fish).boats});
 var per=TJ.catchPerBoat(g.fish),share=boatsAll?Math.min(1,g.fish/(boatsAll*per)):1,taken=0;
 g.liao.forEach(function(l){var d=l.dec,pr=TJ.project(l,g.fish,boatsAll),hit=flood&&TJ.zone(l.name).indexOf(flood)>=0,safe=l.dike>=2;
  if(d.dike==='go'&&l.silver>=4){l.silver-=4;l.dike=Math.min(2,l.dike+1)}
  safe=safe||l.dike>=2;
  var sweet=d.lab.sweet*4,salt=d.lab.salt*2,pond=d.lab.pond,sea=Math.round(pr.boats*per*share*10)/10;taken+=sea;
  var dmg=hit&&!safe;if(dmg){sweet=Math.round(sweet*0.3);salt=0;pond=Math.round(pond*0.5)}
  var fishAll=sea+pond,keep=d.sell==='keep'?fishAll:d.sell==='half'?fishAll/2:0;
  var food=sweet+keep*2,eat=l.ppl*2,earn=Math.round((fishAll-keep)*TJ.PRICE.fish+salt*TJ.PRICE.salt);
  l.food=Math.round((l.food+food-eat)*10)/10;l.silver+=earn;
  var newPond=Math.floor(d.lab.clear/3);l.plots.pond+=newPond;
  var note=[];
  if(l.food<0){l.heart=Math.max(0,l.heart-15);l.ppl=Math.max(2,l.ppl-1);l.food=0;note.push('糧食不夠，有人離開')}
  else if(l.food>=l.ppl){l.heart=Math.min(100,l.heart+5)}
  if(dmg){l.heart=Math.max(0,l.heart-10);note.push('淹大水')}
  if(hit&&safe)note.push('堤防擋住大水');
  if(TJ.isFounded(l.name,year)&&(g.r===0||!TJ.isFounded(l.name,TJ.YEARS[g.r-1]))){l.heart=Math.min(100,l.heart+8);note.push(TJ.foundYear(l.name)<=1830?'有人定居了':'成庄了')}
  if(l.heart>=60)l.ppl+=1;
  if(newPond)note.push('開出 '+newPond+' 塊新魚塭');
  l.log.push({year:year,sweet:sweet,salt:salt,pond:pond,sea:sea,earn:earn,food:food,eat:eat,flood:!!dmg,note:note.join('、')});
 });
 g.fish=Math.max(0,Math.round(g.fish-taken));
 var regrow=Math.round(0.35*g.fish*(1-g.fish/100));g.fish=Math.min(100,g.fish+regrow);
 g.hist.push({year:year,fishAfter:g.fish,taken:Math.round(taken),flood:flood});
 H.ph='result'};
TJ.nextYear=function(H){var g=H.g;if(g.r<TJ.YEARS.length-1){g.r++;H.ph='intro'}else H.ph='end'};
TJ.wealth=function(l){return l.silver+l.plots.sweet*4+l.plots.pond*5+l.plots.salt*4+Math.round(l.food)};
})();
