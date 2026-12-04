/* 台江十六寮 v2：規則（老師端執行；學生端只拿來算顯示）
   設計書：https://claude.ai/artifact/HnoRu9BiYH8U5Ccmbwrveq
   第一期：1830 年代（分寮 → 插標搶埔 → 分人丁 → 爭界：械鬥或請公親 → 年代結算），可存檔分節玩。
   數字是遊戲設定，不是史實產量。 */
(function(){
var TJ=window.TJ={},G=window.TJG;
TJ.G=G;
// 四個拓墾集團（沿用「臺江風雲」1823 劇本；墾戶依原書，彼此爭戰為虛構）
TJ.FAC=[
 {k:'A',n:'府城墾號',c:'#B0413E',who:'府城的墾號大戶，吳搓舍、黃本淵來招墾。資本從南邊的魚市進來。',liao:['海尾寮','本淵寮','草湖寮','南路寮']},
 {k:'B',n:'學甲中洲',c:'#3D5A98',who:'學甲中洲林右柏率先移墾，告官討回墾地，起建公厝。',liao:['中洲寮','五塊寮','新寮','陳卿寮']},
 {k:'C',n:'麻豆佳里',c:'#2A6F68',who:'從北邊曾文溪來的移民，最先看見溪水的脾氣。',liao:['學甲寮','溪南寮','溪心寮','公親寮']},
 {k:'D',n:'布袋嘴蕭家',c:'#8A5A12',who:'蕭漢興從嘉義布袋嘴遷來，五個兒子開了布袋嘴寮、總頭寮。',liao:['布袋嘴寮','總頭寮','和順寮','溪頂寮']}
];
TJ.facOf=function(liao){for(var i=0;i<4;i++)if(TJ.FAC[i].liao.indexOf(liao)>=0)return i;return -1};
TJ.ERAS=[{y:1830,n:'1830 年・搶埔',map:'game_1830.svg',pre:'game_1823.svg'},{y:1866,n:'1866 年・爭界與魚市',map:'game_1866.svg'},{y:1895,n:'1895 年・青瞑蛇',map:'game_1904.svg'}];
TJ.NEAR_WATER=['海尾寮','本淵寮','草湖寮','南路寮','溪頂寮','學甲寮','溪南寮'];
TJ.CROP={sweet:{n:'番薯',salt:3,fresh:4},pond:{n:'魚塭',salt:5,fresh:2},rice:{n:'稻',salt:0,fresh:7}};
TJ.T={stake:22,alloc:45,choose:20,round:15,after:10,cut:30,pick:20,judge:25};   // 各段秒數
TJ.FLAGS=4;TJ.MEN0=6;TJ.GRAIN0=10;TJ.CONTEST=2.5;
var S=G.S;
TJ.cxy=function(i){var c=G.cells[i];return [c[0]*S+S/2,c[1]*S+S/2]};
TJ.inReach=function(liao,i){var p=G.liao[liao],q=TJ.cxy(i),dx=p[0]-q[0],dy=p[1]-q[1];return dx*dx+dy*dy<=G.reach[liao]*G.reach[liao]};
TJ.emergeAt=function(g,i){return g.stakeAt+2000+G.cells[i][3]*14000};   // 毫秒
TJ.liaoNear=function(a,b){var p=G.liao[a],q=G.liao[b],dx=p[0]-q[0],dy=p[1]-q[1];return a===b||dx*dx+dy*dy<=110*110};

/* ---------- 分寮 ---------- */
TJ.setup=function(H){
 var seats=Object.keys(H.seats).map(Number).sort(function(a,b){return a-b});
 // 依集團交錯排出十六寮，座號依序分進去，四隊人數幾乎相同
 var order=[];for(var j=0;j<4;j++)for(var i=0;i<4;i++)order.push(TJ.FAC[i].liao[j]);
 var P={};seats.forEach(function(s,i){var lz=order[i%16];P[s]={liao:lz,f:TJ.facOf(lz),men:TJ.MEN0,grain:TJ.GRAIN0,rep:0,flags:TJ.FLAGS,lock:0,
   alloc:null,lent:0,borrowed:0,lost:0,fought:0,mediated:0,peace:0,helped:0,notes:[]}});
 H.g={era:0,step:'intro',P:P,own:G.cells.map(function(){return 0}),dis:[],harmony:60,fish:100,log:[],stakeAt:0,until:0,water:null,forecast:null,seq:0,bots:[]};
 TJ.addBots(H);
};
// 人太少（老師自己測、小班）時，缺的集團由電腦來當鄰寮，才搶得起來、打得起來
TJ.BOT0=91;TJ.isBot=function(s){return +s>=TJ.BOT0};
TJ.addBots=function(H){var g=H.g,hum=Object.keys(g.P).filter(function(s){return !TJ.isBot(s)});if(hum.length>=8)return;
 var have={};hum.forEach(function(s){have[g.P[s].f]=1});var n=TJ.BOT0;
 TJ.FAC.forEach(function(f,fi){if(have[fi])return;var best=null,bd=1e9;
  f.liao.forEach(function(l){hum.forEach(function(s){var a=G.liao[l],b=G.liao[g.P[s].liao],d=(a[0]-b[0])*(a[0]-b[0])+(a[1]-b[1])*(a[1]-b[1]);if(d<bd){bd=d;best=l}})});
  if(!best)best=f.liao[0];
  g.P[n]={liao:best,f:fi,men:TJ.MEN0,grain:TJ.GRAIN0,rep:0,flags:TJ.FLAGS,lock:0,alloc:null,lent:0,borrowed:0,lost:0,fought:0,mediated:0,peace:0,helped:0,notes:[],bot:1};g.bots.push(n);n++})};
// 中途進場的學生：補一個寮
TJ.join=function(H,seat){var g=H.g;if(!g.P||g.P[seat])return;var cnt={};Object.keys(g.P).forEach(function(s){cnt[g.P[s].liao]=(cnt[g.P[s].liao]||0)+1});
 var best=null;TJ.FAC.forEach(function(f){f.liao.forEach(function(l){if(best===null||(cnt[l]||0)<(cnt[best]||0))best=l})});
 g.P[seat]={liao:best,f:TJ.facOf(best),men:TJ.MEN0,grain:TJ.GRAIN0,rep:0,flags:TJ.FLAGS,lock:0,alloc:null,lent:0,borrowed:0,lost:0,fought:0,mediated:0,peace:0,helped:0,notes:[]}};
function log(g,t,f){g.log.unshift({t:t,f:f==null?-1:f,at:Date.now()});g.log=g.log.slice(0,8)}
function note(p,t){p.notes.push(t)}
TJ.say=function(H,t,f){log(H.g,t,f)};

/* ---------- 插標搶埔 ---------- */
TJ.startStake=function(H){var g=H.g;g.step='stake';g.stakeAt=Date.now();g.until=g.stakeAt+TJ.T.stake*1000;g.claimAt={};
 Object.keys(g.P).forEach(function(s){g.P[s].flags=TJ.FLAGS;g.P[s].lock=0})};
TJ.stakeMsg=function(H,d,seat){var g=H.g,p=g.P[seat],i=+d.i,now=Date.now();if(!p||g.step!=='stake'||!(i>=0&&i<G.cells.length))return false;
 var c=G.cells[i];if(c[2]!==g.era+1||!TJ.inReach(p.liao,i))return false;
 if(now<p.lock)return false;
 if(now<TJ.emergeAt(g,i)){p.lock=now+3000;p.wash=(p.wash||0)+1;return true}   // 插太早，被潮水沖走
 if(p.flags<=0)return false;
 var o=g.own[i];
 if(o===0){g.own[i]=seat;g.claimAt[i]=now;p.flags--;return true}
 if(o>0&&o!==seat&&now-g.claimAt[i]<=TJ.CONTEST*1000&&g.P[o]&&g.P[o].f!==p.f){   // 幾乎同時插到，而且是不同集團：變成爭界地
  g.own[i]=-1;p.flags--;var a=o,b=seat;var dk=Math.min(a,b)+'-'+Math.max(a,b),D=null;
  g.dis.forEach(function(x){if(x.k===dk&&x.st==='new')D=x});
  if(!D){D={k:dk,a:a,b:b,cells:[],st:'new'};g.dis.push(D)}D.cells.push(i);return true}
 return false};
TJ.endStake=function(H){var g=H.g;g.step='alloc';g.until=Date.now()+TJ.T.alloc*1000;
 // 水情：淡水年或鹹水年；預報七成準
 g.water=Math.random()<0.5?'fresh':'salt';g.forecast=Math.random()<0.7?g.water:(g.water==='fresh'?'salt':'fresh');
 Object.keys(g.P).forEach(function(s){var p=g.P[s];p.alloc=TJ.defaultAlloc(g,+s);p.sent=false});
 var n=g.dis.length;log(g,'插標結束：'+g.own.filter(function(o){return o>0}).length+' 格有主，'+n+' 處爭界',-1)};
TJ.plots=function(g,seat){var n=0;g.own.forEach(function(o){if(o===seat)n++});return n};
TJ.canFish=function(p){return TJ.NEAR_WATER.indexOf(p.liao)>=0};
TJ.workMax=function(g,seat){return TJ.plots(g,seat)+1};      // 自己的埔地＋寮邊一小塊
TJ.menNow=function(p){return p.men-p.lent+p.borrowed};
// 預設選項：能種的人都去種番薯，其餘當壯丁
TJ.defaultAlloc=function(g,seat){var p=g.P[seat],m=TJ.menNow(p),w=Math.min(m,TJ.workMax(g,seat));return {sweet:w,pond:0,rice:0,fish:0,guard:m-w}};
TJ.fixAlloc=function(g,seat,a){var p=g.P[seat],m=TJ.menNow(p),o={};['sweet','pond','rice','fish','guard'].forEach(function(k){o[k]=Math.max(0,Math.floor(+a[k]||0))});
 if(!TJ.canFish(p))o.fish=0;var work=o.sweet+o.pond+o.rice,wm=TJ.workMax(g,seat);
 while(work>wm){if(o.rice)o.rice--;else if(o.pond)o.pond--;else o.sweet--;work--}
 var tot=work+o.fish+o.guard;while(tot>m){if(o.guard)o.guard--;else if(o.fish)o.fish--;else if(o.sweet)o.sweet--;else if(o.pond)o.pond--;else o.rice--;tot--}
 o.guard+=m-tot;return o};
TJ.allocMsg=function(H,d,seat){var g=H.g,p=g.P[seat];if(!p||g.step!=='alloc')return false;
 if(d.t==='alloc'){p.alloc=TJ.fixAlloc(g,seat,d.a||{});p.sent=!!d.send;return true}
 if(d.t==='lend'){var q=g.P[+d.to];if(!q||+d.to===seat||!TJ.liaoNear(p.liao,q.liao)||TJ.menNow(p)<=1)return false;
  p.lent++;q.borrowed++;p.rep+=1;p.helped++;p.alloc=TJ.fixAlloc(g,seat,p.alloc);q.alloc=TJ.fixAlloc(g,+d.to,q.alloc);
  log(g,p.liao+' '+seat+' 號借 1 個人丁給 '+q.liao+' '+d.to+' 號（相放伴）',p.f);return true}
 return false};
TJ.harvest=function(H){var g=H.g,w=g.water,fishMen=0;
 Object.keys(g.P).forEach(function(s){fishMen+=g.P[s].alloc?g.P[s].alloc.fish:0});
 var per=g.fish/100*3,total=Math.min(g.fish*0.9,fishMen*per);if(fishMen)per=total/fishMen;
 Object.keys(g.P).forEach(function(s){var p=g.P[s],a=p.alloc||TJ.defaultAlloc(g,+s);
  var crop=a.sweet*TJ.CROP.sweet[w]+a.pond*TJ.CROP.pond[w]+a.rice*TJ.CROP.rice[w];
  var best=Math.max(TJ.CROP.sweet[w],TJ.CROP.pond[w],TJ.CROP.rice[w])*(a.sweet+a.pond+a.rice);
  var fish=Math.round(a.fish*per),eat=TJ.menNow(p);
  p.got={crop:crop,fish:fish,eat:eat,best:best};p.grain+=crop+fish-eat;
  if(p.grain<0){p.grain=0;p.men=Math.max(2,p.men-1);p.got.left=1}
  p.guard=a.guard;
  if(a.rice&&w==='salt')note(p,'你押了稻，結果是鹹水年：看天吃飯、分散風險');
  if(crop<best*0.6&&a.sweet+a.pond+a.rice>=2)note(p,'你的作物不合今年的水：機會成本');
 });
 g.fish=Math.max(2,Math.round(g.fish-total));
 g.step='harvest';g.until=0;log(g,(w==='fresh'?'淡水年':'鹹水年')+'：全班收成出來了',-1)};

/* ---------- 爭界：械鬥或請公親 ---------- */
TJ.startDisputes=function(H){var g=H.g;g.dis.forEach(function(D){if(D.st==='new'){D.st='choose';D.ch={};D.until=Date.now()+TJ.T.choose*1000;D.lossA=0;D.lossB=0;D.wA=0;D.wB=0;D.round=0}});
 g.step=g.dis.length?'dispute':'eraend';if(!g.dis.length)TJ.endEra(H)};
function side(D,seat){return seat===D.a?'A':seat===D.b?'B':null}
TJ.guardLeft=function(p){return Math.max(0,(p.guard||0))};
TJ.disMsg=function(H,d,seat){var g=H.g,D=g.dis[+d.di],p=g.P[seat];if(!D||!p)return false;var sd=side(D,seat),now=Date.now();
 if(d.t==='choose'&&D.st==='choose'&&sd){D.ch[sd]=d.v==='fight'?'fight':'peace';if(D.ch.A&&D.ch.B)TJ.resolveChoose(H,D);return true}
 if(d.t==='commit'&&D.st==='fight'&&sd){if(D['ok'+sd])return false;var n=Math.max(0,Math.min(TJ.guardLeft(p),Math.floor(+d.n||0)));p.guard-=n;D['c'+sd]=n;D['ok'+sd]=true;if(D.okA&&D.okB)TJ.resolveRound(H,D);return true}
 if(d.t==='aid'&&D.st==='fight'&&!sd){var tgt=d.side==='A'?D.a:D.b;if(g.P[tgt].f!==p.f)return false;var n2=Math.max(0,Math.min(TJ.guardLeft(p),Math.floor(+d.n||0)));if(!n2)return false;
  p.guard-=n2;D['next'+d.side]=(D['next'+d.side]||0)+n2;(D['aidBy'+d.side]=D['aidBy'+d.side]||{})[seat]=((D['aidBy'+d.side]||{})[seat]||0)+n2;p.helped++;p.rep+=1;
  log(g,p.liao+' '+seat+' 號派 '+n2+' 個壯丁去援助 '+g.P[tgt].liao+'（下一輪到）',p.f);return true}
 if(d.t==='after'&&D.st==='after'&&sd){D['go'+sd]=d.v==='go'?'go':'peace';if(D.goA==='peace'||D.goB==='peace'){TJ.toMediation(H,D)}else if(D.goA&&D.goB)TJ.nextRound(H,D);return true}
 if(d.t==='cut'&&D.st==='cut'&&seat===D.cutter){var grp=(d.grp||[]).map(Number).filter(function(i){return D.cells.indexOf(i)>=0});if(!grp.length||grp.length===D.cells.length)return false;D.grp=grp;D.st='pick';D.until=now+TJ.T.pick*1000;return true}
 if(d.t==='pick'&&D.st==='pick'&&seat===D.picker){TJ.settleCut(H,D,d.v==='1');return true}
 if(d.t==='judge'&&D.st==='judge'&&seat===D.med){TJ.settleJudge(H,D,d.v);return true}
 return false};
TJ.resolveChoose=function(H,D){var g=H.g,A=g.P[D.a],B=g.P[D.b];
 if(D.ch.A==='peace'&&D.ch.B==='peace'){TJ.toMediation(H,D);return}
 if(D.ch.A==='peace'){A.rep+=2;note(A,'你先伸出手請公親，對方卻要打')}
 if(D.ch.B==='peace'){B.rep+=2;note(B,'你先伸出手請公親，對方卻要打')}
 log(g,A.liao+' 與 '+B.liao+' 為界址開打（爭戰虛構）',-1);TJ.nextRound(H,D)};
TJ.nextRound=function(H,D){D.st='fight';D.round++;D.cA=0;D.cB=0;D.okA=false;D.okB=false;D.goA=null;D.goB=null;D.until=Date.now()+TJ.T.round*1000;
 D.inA=D.nextA||0;D.inB=D.nextB||0;D.nextA=0;D.nextB=0};
TJ.resolveRound=function(H,D){var g=H.g,A=g.P[D.a],B=g.P[D.b];
 var pa=(D.cA+D.inA),pb=(D.cB+D.inB),ra=pa*(0.85+Math.random()*0.3),rb=pb*(0.85+Math.random()*0.3);
 if(pa===0&&pb===0){TJ.toMediation(H,D);return}
 var win=ra>=rb?'A':'B';D['w'+win]++;D.last={pa:pa,pb:pb,win:win};
 // 越打越貴：雙方都折損出陣的三成人丁，也誤了農時
 var la=Math.floor(D.cA*0.3+Math.random()),lb=Math.floor(D.cB*0.3+Math.random());
 A.guard+=D.cA-la;B.guard+=D.cB-lb;A.men=Math.max(2,A.men-la);B.men=Math.max(2,B.men-lb);
 A.lost+=la;B.lost+=lb;A.grain=Math.max(0,A.grain-2);B.grain=Math.max(0,B.grain-2);A.fought++;B.fought++;
 D.lossA+=la*5+2;D.lossB+=lb*5+2;g.harmony=Math.max(0,g.harmony-3);
 // 援軍也有折損
 ['A','B'].forEach(function(sd){var by=D['aidBy'+sd]||{},tot=D['in'+sd];Object.keys(by).forEach(function(s){var q=g.P[s];if(!q)return;var l=Math.floor(by[s]*0.3+Math.random());q.men=Math.max(2,q.men-l);q.lost+=l;q.guard+=by[s]-l});D['aidBy'+sd]={}});
 log(g,A.liao+' '+pa+' 人 對 '+B.liao+' '+pb+' 人：'+(win==='A'?A.liao:B.liao)+' 拿下這一輪',win==='A'?A.f:B.f);
 if(D.wA>=2||D.wB>=2){TJ.settleFight(H,D,D.wA>=2?'A':'B');return}
 D.st='after';D.until=Date.now()+TJ.T.after*1000};
TJ.settleFight=function(H,D,win){var g=H.g,ws=win==='A'?D.a:D.b,ls=win==='A'?D.b:D.a;D.cells.forEach(function(i){g.own[i]=ws});D.st='done';D.how='fight';D.winner=ws;
 var W=g.P[ws],L=g.P[ls];note(W,'你打贏了械鬥，但雙方一共賠掉 '+(D.lossA+D.lossB)+' 擔：沉沒成本');note(L,'你打輸了械鬥，賠掉的拿不回來：沉沒成本');
 log(g,W.liao+' 打贏，拿下 '+D.cells.length+' 格；雙方一共賠掉 '+(D.lossA+D.lossB)+' 擔',W.f);TJ.checkDone(H)};
// 公親：聲望最高、不是爭界雙方、手上沒有別的案子的人；沒有人選時由遊戲自動劃界
TJ.pickMediator=function(g,D){var best=0,bs=0;Object.keys(g.P).forEach(function(s){s=+s;if(s===D.a||s===D.b||TJ.isBot(s))return;
  var busy=g.dis.some(function(x){return x!==D&&x.med===s&&x.st!=='done'});if(busy)return;var r=g.P[s].rep;if(r>best||(r===best&&r>0&&Math.random()<0.5)){best=r;bs=s}});
 return best>=2?bs:0};
TJ.toMediation=function(H,D){var g=H.g;D.med=TJ.pickMediator(g,D);
 if(D.cells.length>=2){D.cutter=g.P[D.a].rep<=g.P[D.b].rep?D.a:D.b;D.picker=D.cutter===D.a?D.b:D.a;D.st='cut';D.until=Date.now()+TJ.T.cut*1000}
 else if(D.med){D.st='judge';D.until=Date.now()+TJ.T.judge*1000}
 else{TJ.settleJudge(H,D,g.P[D.a].rep>g.P[D.b].rep?'A':g.P[D.b].rep>g.P[D.a].rep?'B':(Math.random()<0.5?'A':'B'))}
 log(g,g.P[D.a].liao+' 與 '+g.P[D.b].liao+' 請公親'+(D.med?'：由 '+g.P[D.med].liao+' '+D.med+' 號出面':'（由公親會依規則劃界）'),-1)};
function fee(g,D){var A=g.P[D.a],B=g.P[D.b],m=D.med?g.P[D.med]:null;var fa=Math.min(2,A.grain),fb=Math.min(2,B.grain);A.grain-=fa;B.grain-=fb;
 if(m){m.grain+=fa+fb;m.rep+=2;m.mediated++;note(m,'你當了公親，調停 '+g.P[D.a].liao+' 與 '+g.P[D.b].liao)}
 A.rep+=1;B.rep+=1;A.peace++;B.peace++;g.harmony=Math.min(100,g.harmony+3)}
TJ.settleJudge=function(H,D,v){var g=H.g,i=D.cells[0];
 if(v==='M'&&D.med){g.own[i]=D.med;D.how='commons';g.P[D.med].rep-=3;note(g.P[D.med],'你把爭的地劃給自己：公親變事主')}else{g.own[i]=v==='A'?D.a:D.b;D.how='judge'}
 fee(g,D);D.st='done';log(g,'公親劃界：'+(D.how==='commons'?'公親把那一格劃給自己（公親變事主）':'那一格判給 '+g.P[g.own[i]].liao),-1);TJ.checkDone(H)};
TJ.settleCut=function(H,D,pickFirst){var g=H.g,g1=D.grp,g2=D.cells.filter(function(i){return g1.indexOf(i)<0});
 var mine=pickFirst?g1:g2,theirs=pickFirst?g2:g1;mine.forEach(function(i){g.own[i]=D.picker});theirs.forEach(function(i){g.own[i]=D.cutter});
 // 雙方各捐一小格當公親地（有公親時）
 if(D.med&&mine.length>1&&theirs.length>1){g.own[mine[mine.length-1]]=D.med;g.own[theirs[theirs.length-1]]=D.med}
 fee(g,D);D.st='done';D.how='cut';note(g.P[D.cutter],'你負責劃線、對方先選：我切你選');note(g.P[D.picker],'對方劃線、你先選：我切你選');
 log(g,g.P[D.cutter].liao+' 劃線、'+g.P[D.picker].liao+' 先選：界址劃定',-1);TJ.checkDone(H)};
TJ.checkDone=function(H){var g=H.g;if(g.step==='dispute'&&g.dis.every(function(x){return x.st==='done'}))TJ.endEra(H)};
// 時間到還沒選的，替他做預設的決定
TJ.tick=function(H){var g=H.g,now=Date.now(),ch=false;if(!g||!g.P)return false;
 if(g.bots&&g.bots.length&&TJ.botTick(H,now))ch=true;
 if(g.step==='stake'&&now>=g.until){TJ.endStake(H);return true}
 if(g.step==='alloc'&&now>=g.until){TJ.harvest(H);return true}
 if(g.step==='dispute')g.dis.forEach(function(D){if(D.st==='done'||!D.until||now<D.until)return;ch=true;
  if(D.st==='choose'){D.ch.A=D.ch.A||'peace';D.ch.B=D.ch.B||'peace';TJ.resolveChoose(H,D)}
  else if(D.st==='fight'){D.okA=D.okB=true;TJ.resolveRound(H,D)}
  else if(D.st==='after'){if(D.goA==='go'&&D.goB==='go')TJ.nextRound(H,D);else TJ.toMediation(H,D)}
  else if(D.st==='cut'){var h=D.cells.slice(0,Math.ceil(D.cells.length/2));D.grp=h;D.st='pick';D.until=now+TJ.T.pick*1000}
  else if(D.st==='pick'){TJ.settleCut(H,D,Math.random()<0.5)}
  else if(D.st==='judge'){TJ.settleJudge(H,D,g.P[D.a].rep>=g.P[D.b].rep?'A':'B')}});
 return ch};
TJ.HARM_LINE=30;
var STT={choose:'choose',fight:'round',after:'after',cut:'cut',pick:'pick',judge:'judge'};
TJ.botTick=function(H,now){var g=H.g,ch=false;
 if(g.step==='stake'&&now<g.until)g.bots.forEach(function(b){var p=g.P[b];if(p.flags<=0)return;
  // 電腦鄰寮：看到別集團剛插的地會衝過去搶（變成爭界）；平常只偶爾插，留兩支標等著搶
  var hot=[],free=[];G.cells.forEach(function(c,i){if(c[2]!==g.era+1||!TJ.inReach(p.liao,i))return;var o=g.own[i];
   if(o===0&&now>TJ.emergeAt(g,i)+500)free.push(i);else if(o>0&&!TJ.isBot(o)&&g.P[o].f!==p.f&&now-g.claimAt[i]>600&&now-g.claimAt[i]<2200)hot.push(i)});
  var i=-1;if(hot.length&&Math.random()<0.3)i=hot[Math.floor(Math.random()*hot.length)];
  else if(free.length&&(p.flags>2||g.until-now<5000)&&Math.random()<0.05)i=free[Math.floor(Math.random()*free.length)];
  if(i>=0){TJ.stakeMsg(H,{i:i},b);ch=true}});
 if(g.step==='dispute')g.dis.forEach(function(D,di){if(D.st==='done'||!STT[D.st])return;var since=now-(D.until-TJ.T[STT[D.st]]*1000);if(since<2500)return;
  ['A','B'].forEach(function(sd){var b=sd==='A'?D.a:D.b;if(!TJ.isBot(b)||D.st==='done')return;var p=g.P[b],m=null;
   if(D.st==='choose'&&!D.ch[sd])m={t:'choose',v:Math.random()<0.6?'fight':'peace'};
   else if(D.st==='fight'&&!D['ok'+sd])m={t:'commit',n:Math.max(1,Math.ceil(TJ.guardLeft(p)*(0.4+Math.random()*0.6)))};
   else if(D.st==='after'&&!D['go'+sd])m={t:'after',v:D.last&&D.last.win===sd&&Math.random()<0.7?'go':'peace'};
   else if(D.st==='cut'&&D.cutter===b)m={t:'cut',grp:D.cells.slice(0,Math.ceil(D.cells.length/2))};
   else if(D.st==='pick'&&D.picker===b)m={t:'pick',v:D.grp.length>=D.cells.length-D.grp.length?'1':'2'};
   if(m){m.di=di;TJ.disMsg(H,m,b);ch=true}})});
 return ch};
TJ.endEra=function(H){var g=H.g;g.step='eraend';g.until=0;g.dis.forEach(function(D){if(D.st!=='done')D.st='done'});
 // 全班和氣跌破門檻：官府派兵查辦，每一寮都罰
 g.punish=g.harmony<=TJ.HARM_LINE;
 if(g.punish)Object.keys(g.P).forEach(function(s){var p=g.P[s];p.grain=Math.max(0,p.grain-3);note(p,'全班械鬥太多，官府來查辦，每一寮都被罰：集體的門檻')});
 log(g,TJ.ERAS[g.era].y+' 年代結束'+(g.punish?'：官府派兵查辦，每寮罰 3 擔':''),-1)};
TJ.facStats=function(g){var st=TJ.FAC.map(function(f){return {n:f.n,c:f.c,cells:0,grain:0,men:0,rep:0,ppl:0}});
 g.own.forEach(function(o){if(o>0&&g.P[o])st[g.P[o].f].cells++});
 Object.keys(g.P).forEach(function(s){var p=g.P[s];var x=st[p.f];x.grain+=p.grain;x.men+=p.men;x.rep+=p.rep;x.ppl++});
 st.forEach(function(x){x.score=x.cells*5+x.grain});return st};
TJ.onMsg=function(H,d,seat){var g=H.g;if(!g||!g.P||!g.P[seat])return false;
 if(d.t==='stake')return TJ.stakeMsg(H,d,seat);
 if(d.t==='alloc'||d.t==='lend')return TJ.allocMsg(H,d,seat);
 if(d.di!=null)return TJ.disMsg(H,d,seat);
 return false};
TJ.pub=function(H){var g=H.g;if(!g||!g.P)return {};
 return {era:g.era,step:g.step,P:g.P,own:g.own,dis:g.dis,harmony:g.harmony,fish:g.fish,log:g.log.slice(0,5),stakeAt:g.stakeAt,until:g.until,
  water:g.step==='harvest'||g.step==='dispute'||g.step==='eraend'?g.water:null,forecast:g.forecast}};
})();
