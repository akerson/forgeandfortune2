import {fight} from './l3.mjs';
const W={plain:{},'Revere Nature':{Revere:'Nature'},'split':{Revere:'Nature',Zoe:'Water'},'both Water':{Revere:'Water',Zoe:'Water'},'both Nature':{Revere:'Nature',Zoe:'Nature'}};
const S=[];for(const cc of['Larry','Jr'])for(const x of[{},{apoc:'asap'},{thr:.3},{thr:.6}])for(const pt of[150,300,500])S.push({cc,...x,pt});
const need=o=>{let last=.39;for(let p=.4;p<=2.5;p+=.01)if(!fight({...o,power:p}).win)last=p;return last+.01};
const best=(o,F=S)=>F.map(s=>({s,p:need({...o,...s})})).sort((a,b)=>a.p-b.p)[0];
const bad={Troy:'Nature',Zoe:'Nature',Revere:'Nature',Beorn:'Nature'};
for(const boom of[1.5,2,3]){const c={larry:2600,jr:900,ep:1.6,boom};console.log('## explosion',boom);
 for(const[k,w]of Object.entries(W)){const o={...c,w},a=best(o,S.filter(s=>s.cc==='Larry')),b=best(o,S.filter(s=>s.cc==='Jr')),m=a.p<=b.p?a:b;const t=fight({...o,...m.s,power:m.p+.02});
 console.log(k.padEnd(14),'auto',need({...o,auto:1}).toFixed(2),'reach',a.p.toFixed(2),'break',b.p.toFixed(2),JSON.stringify(m.s),'turns',t.turns,'alive',t.alive)}
 const o={...c,w:W.split};console.log('split: weak armor',best({...o,a:bad}).p.toFixed(2),'weak armor auto',need({...o,a:bad,auto:1}).toFixed(2),'never Stay Behind Me',best({...o,noprot:1}).p.toFixed(2),'noprot+weak',best({...o,a:bad,noprot:1}).p.toFixed(2))}
const o={larry:2600,jr:900,ep:1.6,boom:2,w:W.split},m=best(o);console.log(m);fight({...o,...m.s,power:Math.max(1,m.p)},1);
