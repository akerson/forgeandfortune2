import {S as S0,W,fight,best,need} from './ch2.mjs';
const g=(k,i)=>structuredClone(S0[k][0][i]),el=(e,x)=>({...e,el:x});
const scout={n:'Scout',hp:420,def:15,pow:85,spd:100,el:'Water',acts:[['strike',1],['strike',2]]};
export const C={'1':[[g('1 Ooze+Bee',0),g('1 Ooze+Bee',1)],.8],'2':[[el(g('2 Ooze+2 Bees',0),'Water'),g('2 Ooze+2 Bees',1),g('2 Ooze+2 Bees',2)],.95],'3':[[el(g('3 Mush+Spider',0),'Earth'),g('3 Mush+Spider',1)],1.08],'4':[[scout,g('4 Bee+Acorn',1)],1.14],Oak:[g('Oak',0)].map(x=>[x]).concat([1.2])};
C.Oak=[[g('Oak',0)],1.2];
const n=process.argv[2];if(n&&process.argv[1].endsWith("e11.mjs")){const[e,t]=C[n];
for(const kh of n==='Oak'?[1.6,2,2.4]:[1.6,2.1,2.7])for(const gr of n==='Oak'?[.1,.2,.35]:[.15,.35,.6]){const o={kh,gr,r0:0};let a=.2,b=40;while(b/a>1.02){const c=Math.sqrt(a*b);if(best(e,{...o,w:W,kp:c}).n>t)b=c;else a=c}o.kp=a;
 const mr=best(e,{...o,w:W}),mp=best(e,o),ap=need(e,{...o,auto:1}),af=need(e,{...o,auto:1,w:W});const x=fight(e,{...o,w:W,...mr.p,power:mr.n+.05}),y=fight(e,{...o,auto:1,power:ap+.05});
 console.log(n.padEnd(4),'hp',kh,'grow',gr,'kp',a.toFixed(2),'| man Fire',mr.n.toFixed(2),'auto Fire',af.toFixed(2),'man plain',mp.n.toFixed(2),'auto plain',ap.toFixed(2),'| turns',x.turns,y.turns,'alive',x.alive,y.alive,'protected hits',x.prot,JSON.stringify(mr.p))}}
