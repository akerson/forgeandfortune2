import {sim} from './eco6.mjs';
const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const S={right:1,manual:1},q=(a,p)=>a.slice().sort((x,y)=>x-y)[Math.floor(p*(a.length-1))],f=[.78,.82,.87,.93,1],R0=1.09/1.40;
const B=sim({right:1},null,40,{merge:1}).hist.map((x,i)=>x.P/R0*f[i]);
const c=sim({right:1},B,60,{merge:1}),lg=c.hist.log,P=t=>{const i=Math.max(0,Math.min(lg.length-1,Math.round(t)-1));return lg[i].p};
const mk=n=>n.map((m,k)=>{const a=k?c.beaten[k-1]:0,b=c.beaten[k];return Array.from({length:m},(_,j)=>P(a+(j+1)/(m+1)*(b-a))/Math.sqrt(R0))});
const PL={'smart twice':S,'smart once 20h':{...S,visits:[20],cap:20},'auto plain':{},'buys everything':{...S,cap:24,extra:150,ee:8,rec:1}};
for(const[n,o]of Object.entries({'no stages':{},'4-5-6-7-8 summon only':{st:mk([4,5,6,7,8])},'+30 mats each':{st:mk([4,5,6,7,8]),sm:30},'3-4-6-8-9':{st:mk([3,4,6,8,9])}})){console.log('##',n);
 for(const[k,p]of Object.entries(PL)){const A=[];for(let s=1;s<=200;s++)A.push(sim(p,B,120,{merge:1,...o,rnd:rng(s*7919)}));
  const gaps=r=>{const w=[...new Set(r.wins)];return w.map((x,i)=>x-(i?w[i-1]:0))},before=r=>r.beaten.map(b=>{const w=r.wins.filter(x=>x<b);return b-(w.at(-1)??0)});
  console.log('  '+k.padEnd(16),[0,1,2,3,4].map(i=>q(A.map(r=>r.beaten[i]),.5)).join(' ').padEnd(22),'longest no-win',q(A.map(r=>Math.max(...gaps(r))),.5),'(unlucky',q(A.map(r=>Math.max(...gaps(r))),.9)+')','avg',q(A.map(r=>r.beaten[4]/new Set(r.wins).size),.5).toFixed(1),'wall before each boss',[0,1,2,3,4].map(i=>q(A.map(r=>before(r)[i]),.5)).join(' '))}}
