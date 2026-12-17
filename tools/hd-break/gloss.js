// 找出 BudouX 會切開、但 jieba 認為是一個詞的詞（2–5 字），做成保護清單
const fs=require('fs');const {loadDefaultTraditionalChineseParser:L}=require('budoux');const P=L();const {execFileSync}=require('child_process');
const games=process.argv.slice(2);let texts=new Set();
for(const g of games){const s=fs.readFileSync('../haidian-games/'+g+'.html','utf8');(s.match(/[\u4e00-\u9fff][^<>'"`{}\n]{1,80}/g)||[]).forEach(t=>texts.add(t))}
texts=[...texts];fs.writeFileSync('texts.json',JSON.stringify(texts));
const jb=JSON.parse(execFileSync('python3',['-c',`
import json,jieba,logging;jieba.setLogLevel(logging.ERROR)
T=json.load(open('texts.json'));print(json.dumps([list(jieba.cut(t)) for t in T]))`],{maxBuffer:1e8}).toString());
const words=new Map();
texts.forEach((t,i)=>{const b=new Set();let k=0;for(const x of P.parse(t).slice(0,-1)){k+=x.length;b.add(k)}
 let s=0;for(const w of jb[i]){const e=s+w.length;if(w.length>=2&&w.length<=5&&/^[\u4e00-\u9fff]+$/.test(w)){for(let q=s+1;q<e;q++)if(b.has(q)){words.set(w,(words.get(w)||0)+1);break}}s=e}});
const list=[...words.keys()].sort((a,b)=>b.length-a.length);console.log(list.length);fs.writeFileSync('gloss.json',JSON.stringify(list));
