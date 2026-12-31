const L=Math.log,EL=['Fire','Nature','Water','Nature','Fire']; // weapon element that beats Oak, Larry, Phoenix(Water), Krak(Earth beats Water), Goblin
EL[3]='Earth';
const R={autoPlain:1,manualPlain:1.17/1.40,autoRight:1.09/1.40,manualRight:1.02/1.40};
const SLOTS=[...Array(4)].map(()=>[100,10,'w']).concat([...Array(4)].map(()=>[60,5,'a']),[...Array(4)].map(()=>[60,0,'t']));
export function sim(p,B,days=120,o={}){
 const rate=200/24,cap=p.cap??o.cap??16,visits=p.visits??[8,20];
 let chest=1,mats=0,old=0,ess={},gear=SLOTS.map(()=>0),wel=[null,null],owed=0,sc=0,wins=[],plus=SLOTS.map(()=>0),ranks=[0,0,0,0],tok=0,merges=0,rnd=o.rnd,spare=0,heroLog=0,orders=0,dup=0,last=8-12,beaten=[],hist=[];
 for(let d=1;d<=days;d++){let left=3;
  for(const h of visits){const now=(d-1)*24+h;const hrs=Math.min(cap,now-last);last=now;
   mats+=hrs*rate;const need=EL[Math.min(chest,5)-1];const e=hrs*10/24;const k=p.right&&(ess[need]??0)<10*wel.filter(x=>x!==chest).length?need:'other';ess[k]=(ess[k]??0)+e;
   if(h===visits[0]){mats+=p.extra??0;if(p.ee){const n=EL[Math.min(chest,5)-1];const k2=p.right&&(ess[n]??0)<10*wel.filter(x=>x!==chest).length?n:'other';ess[k2]=(ess[k2]??0)+p.ee}}
   if(h===visits[0]){
     const rank=()=>{const i=ranks.indexOf(Math.min(...ranks));ranks[i]++;dup+=L(1.045)/4};
     const pull=()=>{if(rnd){const x=Math.floor(rnd()*12);if(x<4){ranks[x]++;dup+=L(1.045)/4}}else dup+=L(1.045)/12;tok++;if(tok>=20){tok-=20;rank()}};
     pull();if(!o.st)pull();for(;owed>0;owed--)pull();if(p.rec&&(d%7===1||d%7===4))pull()}
   const doOrders=()=>{while(left>0){if(spare>0)spare--;else if(old>=25)old-=25;else if(mats>=25)mats-=25;else break;left--;orders++;heroLog+=L(1.127)/21*(orders<=21?2:1)}};
   const craft=()=>{for(let i=0;i<12;i++){if(gear[i]>=chest)continue;const[m,es,t]=SLOTS[i];const cost=chest===1?m/2:m;if(mats<cost)break;
     const isR=i<2&&p.right;let src=isR?need:'other';if(es&&(ess[src]??0)<es){if(isR)break;src=Object.keys(ess).find(x=>ess[x]>=es&&!(p.right&&x===need&&wel[1]!==chest));if(!src)continue}
     if(es)ess[src]-=es;mats-=cost;if(gear[i]>0)spare++;gear[i]=chest;if(isR)wel[i]=chest}};
   const power=()=>Math.exp(gear.reduce((a,t,i)=>a+t*SLOTS[i][0]/880*L(1.19),0)+plus.reduce((a,t,i)=>a+t*SLOTS[i][0]/880*L(o.mv??1.08),0)+heroLog+dup);
   doOrders();craft();if(o.merge&&gear.every(t=>t>=chest)){for(;;){const c=SLOTS.map((x,i)=>i).filter(i=>plus[i]<chest).sort((a,b)=>plus[a]-plus[b]);let ok=false;
     for(const i of c){const n=plus[i]+1,[m,es]=SLOTS[i];const tot=Object.values(ess).reduce((a,b)=>a+b,0);if(mats>=m*n&&tot>=es*n){mats-=m*n;let q=es*n;for(const e of Object.keys(ess)){const u=Math.min(q,ess[e]);ess[e]-=u;q-=u}plus[i]++;merges++;ok=true;break}}
     if(!ok)break}}
   const right=p.right&&wel[0]===chest&&wel[1]===chest;const ratio=p.manual?(right?R.manualRight:R.manualPlain):(right?R.autoRight:R.autoPlain);
   if(o.st&&beaten.length<5){const S=o.st[beaten.length];const q=Math.sqrt(ratio);while(sc<S.length&&power()>=S[sc]*q){sc++;owed++;mats+=o.sm??0;wins.push(d+(h>12?.5:0))}}
   if(beaten.length<5&&(!o.st||sc>=o.st[beaten.length].length)){const k=beaten.length;const win=B?power()>=B[k]*ratio:(d>=7*(k+1)&&h===visits.at(-1));
    if(win){(hist.m??=[]).push([merges,plus.join('')]);beaten.push(d+(h>12?.5:0));sc=0;owed+=o.st?1:0;wins.push(d+(h>12?.5:0));hist.push({P:power(),full:gear.every(t=>t>=chest)});if(o.nocarry)plus=SLOTS.map(()=>0);if(chest<6){old+=mats;mats=0;chest++}}}
   hist.log??=[];if(h===visits.at(-1))hist.log.push({d,p:power(),chest,done:gear.filter(t=>t>=chest).length,mats:Math.round(mats),e:Math.round(Object.values(ess).reduce((x,y)=>x+y,0)),spare});if(d===30&&h===visits.at(-1))hist.p30=power();
  }}
 return{wins,beaten,hist,merges,plus,mats}}
const ref=sim({right:1},null,40);const B=ref.hist.map(x=>x.P/R.autoRight);
if(process.argv[1].endsWith('eco.mjs')){
console.log('ref full tier at each boss',ref.hist.map(x=>x.full).join(),'boss plain-auto power',B.map(x=>x.toFixed(2)).join(' '));
const P={smart:{right:1,manual:1},'auto, right weapons':{right:1},'auto-only, plain':{},'manual, plain':{manual:1},
'once a day (smart)':{right:1,manual:1,visits:[20]},'once, cap 20h':{right:1,manual:1,visits:[20],cap:20},'once, cap 24h':{right:1,manual:1,visits:[20],cap:24},
'paying (smart)':{right:1,manual:1,cap:24,extra:100,dup:2},'card only (24h+dup)':{right:1,manual:1,cap:24,dup:1.5},'paying auto-only':{cap:24,extra:100,dup:2}};
for(const[k,p]of Object.entries(P)){const r=sim(p,B);console.log(k.padEnd(22),r.beaten.join(' ').padEnd(26),'by day30:',r.beaten.filter(x=>x<=30.5).length,'power30',r.hist.p30.toFixed(2),'full tier at win',r.hist.map(x=>x.full?'Y':'n').join(''))}}
