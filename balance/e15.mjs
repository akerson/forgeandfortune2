import {W,fight} from './ch2.mjs';import {F} from './e14.mjs';
const sc=(e,o)=>{let last=.5;for(let p=.6;p<=2.6;p+=.02)if(!fight(e,{...o,power:p}).win)last=p;return(last+.02).toFixed(2)};
const fo={'2':'Bee2','3':'Spider','4':'Acorn'};
for(const k of['1','2','3','4','Oak']){const[e,r]=F[k];const o={k:1,...r,auto:1};console.log(k,'auto today: 1F',sc(e,{...o,w:{Revere:'Fire'}}),'2F',sc(e,{...o,w:W}),'| auto aims Cold Cuts at backline: 1F',sc(e,{...o,w:{Revere:'Fire'},focus:fo[k]}),'2F',sc(e,{...o,w:W,focus:fo[k]}))}
