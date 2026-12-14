/* 海佃小遊戲・QR code 產生器（2026-12-14 新增，不連外部網站）
   用法：QR.svg('https://games.twranger.com/pondshare.html?k=1234', 220) 回傳一段 <svg> 字串。
   只做「位元組模式、錯誤修正 M 級、版本 1–10」：網址 213 字以內都放得下，教室投影掃得到就夠。
   演算法照 ISO/IEC 18004（寫法參考 Project Nayuki 的公開說明）。 */
(function(){
var Q=window.QR={};
// 版本 1–10、M 級：每個區塊的錯誤修正碼字數、區塊數
var ECC=[0,10,16,26,18,24,16,18,22,22,26],BLK=[0,1,1,1,2,2,4,4,4,5,5];
function rawMods(v){var r=(16*v+128)*v+64;if(v>=2){var n=Math.floor(v/7)+2;r-=(25*n-10)*n-55;if(v>=7)r-=36}return r}
function dataCw(v){return Math.floor(rawMods(v)/8)-ECC[v]*BLK[v]}
// GF(256) 乘法與 Reed-Solomon
function mul(x,y){var z=0;for(var i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255}
function rsDiv(deg){var r=[];for(var i=0;i<deg-1;i++)r.push(0);r.push(1);var root=1;
 for(i=0;i<deg;i++){for(var j=0;j<r.length;j++){r[j]=mul(r[j],root);if(j+1<r.length)r[j]^=r[j+1]}root=mul(root,2)}return r}
function rsRem(data,div){var r=div.map(function(){return 0});data.forEach(function(b){var f=b^r.shift();r.push(0);div.forEach(function(c,i){r[i]^=mul(c,f)})});return r}
function utf8(s){return Array.prototype.slice.call(new TextEncoder().encode(s))}
function encode(text){
 var bytes=utf8(text),v,bits=[];
 for(v=1;v<=10;v++){var cc=v<10?8:16;if(4+cc+bytes.length*8<=dataCw(v)*8)break}
 if(v>10)throw new Error('QR 網址太長');
 function put(val,n){for(var i=n-1;i>=0;i--)bits.push((val>>>i)&1)}
 put(4,4);put(bytes.length,v<10?8:16);bytes.forEach(function(b){put(b,8)});
 var cap=dataCw(v)*8;put(0,Math.min(4,cap-bits.length));put(0,(8-bits.length%8)%8);
 for(var pad=0xEC;bits.length<cap;pad^=0xEC^0x11)put(pad,8);
 var data=[];for(var i=0;i<bits.length;i+=8){var b=0;for(var j=0;j<8;j++)b=b<<1|bits[i+j];data.push(b)}
 // 分區塊加上錯誤修正碼，再交錯排列
 var nb=BLK[v],ecl=ECC[v],raw=Math.floor(rawMods(v)/8),nShort=nb-raw%nb,shortLen=Math.floor(raw/nb),div=rsDiv(ecl),blocks=[],k=0;
 for(i=0;i<nb;i++){var d=data.slice(k,k+shortLen-ecl+(i<nShort?0:1));k+=d.length;var e=rsRem(d,div);if(i<nShort)d.push(0);blocks.push(d.concat(e))}
 var out=[];for(i=0;i<blocks[0].length;i++)blocks.forEach(function(bl,j){if(i!==shortLen-ecl||j>=nShort)out.push(bl[i])});
 return {v:v,cw:out};
}
function build(v,cw){
 var n=v*4+17,m=[],fn=[];for(var y=0;y<n;y++){m.push(new Array(n).fill(0));fn.push(new Array(n).fill(false))}
 function set(x,y,d){m[y][x]=d?1:0;fn[y][x]=true}
 for(var i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
 function finder(cx,cy){for(var dy=-4;dy<=4;dy++)for(var dx=-4;dx<=4;dx++){var x=cx+dx,y=cy+dy,d=Math.max(Math.abs(dx),Math.abs(dy));if(x>=0&&x<n&&y>=0&&y<n)set(x,y,d!==2&&d!==4)}}
 finder(3,3);finder(n-4,3);finder(3,n-4);
 if(v>=2){var na=Math.floor(v/7)+2,step=v===32?26:Math.ceil((v*4+4)/(na*2-2))*2,pos=[6];for(var p=n-7;pos.length<na;p-=step)pos.splice(1,0,p);
  pos.forEach(function(a,ai){pos.forEach(function(b,bi){if((ai===0&&bi===0)||(ai===0&&bi===na-1)||(ai===na-1&&bi===0))return;
   for(var dy=-2;dy<=2;dy++)for(var dx=-2;dx<=2;dx++)set(a+dx,b+dy,Math.max(Math.abs(dx),Math.abs(dy))!==1)})})}
 function fmt(mask){var d=0<<3|mask,r=d;for(var i=0;i<10;i++)r=(r<<1)^((r>>>9)*0x537);var b=(d<<10|r)^0x5412;
  for(i=0;i<=5;i++)set(8,i,(b>>>i)&1);set(8,7,(b>>>6)&1);set(8,8,(b>>>7)&1);set(7,8,(b>>>8)&1);for(i=9;i<15;i++)set(14-i,8,(b>>>i)&1);
  for(i=0;i<8;i++)set(n-1-i,8,(b>>>i)&1);for(i=8;i<15;i++)set(8,n-15+i,(b>>>i)&1);set(8,n-8,1)}
 fmt(0);
 if(v>=7){var r=v;for(i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);var bb=v<<12|r;for(i=0;i<18;i++){var bit=(bb>>>i)&1,a=n-11+i%3,b2=Math.floor(i/3);set(a,b2,bit);set(b2,a,bit)}}
 // 放資料（之字形）
 var bi=0;for(var right=n-1;right>=1;right-=2){if(right===6)right=5;for(var vert=0;vert<n;vert++)for(var j=0;j<2;j++){var x=right-j,up=((right+1)&2)===0,yy=up?n-1-vert:vert;
  if(!fn[yy][x]&&bi<cw.length*8){m[yy][x]=(cw[bi>>>3]>>>(7-(bi&7)))&1;bi++}}}
 function applyMask(k){for(var y=0;y<n;y++)for(var x=0;x<n;x++){if(fn[y][x])continue;var inv;
  switch(k){case 0:inv=(x+y)%2===0;break;case 1:inv=y%2===0;break;case 2:inv=x%3===0;break;case 3:inv=(x+y)%3===0;break;
   case 4:inv=(Math.floor(x/3)+Math.floor(y/2))%2===0;break;case 5:inv=x*y%2+x*y%3===0;break;case 6:inv=(x*y%2+x*y%3)%2===0;break;default:inv=((x+y)%2+x*y%3)%2===0}
  if(inv)m[y][x]^=1}}
 function penalty(){var s=0,y,x,run,c,dark=0;
  for(var pass=0;pass<2;pass++)for(y=0;y<n;y++){run=0;c=-1;var line=[];for(x=0;x<n;x++){var val=pass?m[x][y]:m[y][x];line.push(val);if(val===c){run++;if(run===5)s+=3;else if(run>5)s++}else{c=val;run=1}}
   var str=line.join('');for(var q=str.indexOf('1011101');q>=0;q=str.indexOf('1011101',q+1)){if(str.substr(Math.max(0,q-4),4)==='0000'&&q>=4||str.substr(q+7,4)==='0000'&&q+11<=n)s+=40}}
  for(y=0;y<n-1;y++)for(x=0;x<n-1;x++){c=m[y][x];if(c===m[y][x+1]&&c===m[y+1][x]&&c===m[y+1][x+1])s+=3}
  for(y=0;y<n;y++)for(x=0;x<n;x++)dark+=m[y][x];var tot=n*n;s+=Math.ceil(Math.abs(dark*20-tot*10)/tot-1)*10;return s}
 var best=0,bestS=Infinity;for(var k=0;k<8;k++){applyMask(k);fmt(k);var ps=penalty();if(ps<bestS){bestS=ps;best=k}applyMask(k)}
 applyMask(best);fmt(best);return m;
}
Q.matrix=function(text){var e=encode(text);return build(e.v,e.cw)};
Q.svg=function(text,px){var m=Q.matrix(text),n=m.length,d='';
 for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(m[y][x])d+='M'+(x+4)+' '+(y+4)+'h1v1h-1z';
 return '<svg viewBox="0 0 '+(n+8)+' '+(n+8)+'" width="'+(px||200)+'" height="'+(px||200)+'" shape-rendering="crispEdges" role="img" aria-label="用平板相機掃這個 QR code 進場"><rect width="100%" height="100%" fill="#fff"/><path d="'+d+'" fill="#1E242B"/></svg>'};
})();
