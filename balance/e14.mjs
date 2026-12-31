import {W,fight,need,plans} from './ch2.mjs';
const m=(n,hp,def,pow,spd,el,acts)=>({n,hp,def,pow,spd,el,acts}),N='Nature';
const beeA=[['strike',2,3],['strike',1]];
export const F={'1':[[m('Ooze',1700,20,115,80,N,[['strike',1],['heal',1.5]]),m('Bee',890,10,120,105,N,beeA)],{r0:1,gr:3}],
'2':[[m('Ooze',1280,20,125,80,'Water',[['strike',1],['heal',1.5]]),m('Bee1',550,10,135,105,N,beeA),m('Bee2',550,10,135,105,N,beeA)],{r0:1,gr:3}],
'3':[[m('Minimush',1270,30,130,85,'Earth',[['wilt',1],['strike',1]]),m('Spider',1015,15,155,95,N,[['back',1,3]])],{r0:1,gr:3}],
'4':[[m('Scout',1140,15,155,100,'Water',[['strike',1],['strike',2]]),m('Acorn',2980,20,160,80,N,[['strike',1],['strike',1],['warn',0],['wallop',2.5]])],{r0:.5,gr:3}],
Oak:[[m('Oak',10000,30,145,80,N,[['strike',1.5],['strike',1.5],['warn',1],['wallop',3.5]])],{r0:4,gr:1}]};
const R={Revere:'Fire'},Z={Zoe:'Fire'};
const sc=(e,o)=>{let last=.5,first=null;for(let p=.6;p<=2.6;p+=.02){const w=fight(e,{...o,power:p}).win;if(!w)last=p;else first??=p}return[(last+.02),first]};
const key=process.argv[2];if(key){const[e,r]=F[key];const o={k:1,...r};
const bs=(w,np)=>plans.filter(p=>(!np||!p.prot)&&(!p.focus||e.some(x=>x.n===p.focus))).map(p=>({p,n:sc(e,{...o,w,...p})[0]})).sort((a,b)=>a.n-b.n)[0];
const b2=bs(W),b1=[bs(R),bs(Z)].sort((a,b)=>a.n-b.n)[0],bn=bs(W,1);const f=x=>x.map(v=>v?.toFixed(2)).join('/first ');
const ea=structuredClone(e);const arm=key==='Oak'?bs2():'';function bs2(){return plans.filter(p=>!p.focus).map(p=>sc(e,{...o,w:W,a:{Beorn:'Earth',Troy:'Earth',Revere:'Earth',Zoe:'Earth'},...p})[0]).sort((a,b)=>a-b)[0].toFixed(2)}
const t=fight(e,{...o,w:W,...b2.p,power:b2.n+.02}),ta=fight(e,{...o,auto:1,w:R,power:sc(e,{...o,auto:1,w:R})[0]});
console.log(key,'man2F',b2.n.toFixed(2),'noprot',bn.n.toFixed(2),'man1F',b1.n.toFixed(2),'auto2F',f(sc(e,{...o,auto:1,w:W})),'auto1F R',f(sc(e,{...o,auto:1,w:R})),'Z',f(sc(e,{...o,auto:1,w:Z})),'plain auto',f(sc(e,{...o,auto:1})),'Earth armor',arm,'turns',t.turns,ta.turns,'alive',t.alive,ta.alive,JSON.stringify(b2.p));
if(key==='Oak')fight(e,{...o,w:W,...b2.p,power:b2.n+.02},1)}
