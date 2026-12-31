const BT={Water:'Fire',Fire:'Nature',Nature:'Earth',Earth:'Water'};
export function fight(en,o,log){const P=o.power??1,k=o.k??1;
 const H=(n,hp,def,pow,spd)=>({n,hero:1,max:hp*P,hp:hp*P,def,pow:pow*P,spd,w:o.w?.[n],a:o.a?.[n],cd:{},t:0,g:0,regen:0,wilt:0});
 const B=H('Beorn',1200,60,80,90),T=H('Troy',800,30,90,100),R=H('Revere',700,20,110,115),Z=H('Zoe',650,20,120,95);R.hits=0;
 const E=en.map(e=>({...e,max:e.hp*(o.kh??k),hp:e.hp*(o.kh??k),pow:e.pow*(o.kp??k),w:e.el,a:e.el,t:0,g:0,sear:0,c:0}));
 const hs=[B,T,R,Z],all=[R,T,Z,B,...E],al=x=>x.hp>0,f=Math.round,L=[];const say=s=>L.push(s);let turns=0,time=0,min=1,prot=0,wall=0;
 const front=()=>hs.find(al),guard=()=>E.find(al),ev=()=>E.filter(al),hv=()=>hs.filter(al);
 const lose=(x,d)=>{x.hp=Math.max(0,x.hp-d);if(x.hero)min=Math.min(min,x.hp/x.max);if(!x.hp)say('   '+x.n+' falls')};
 const hit=(s,x,m,c)=>{if(!x||!al(x)||!al(s))return 0;let d=s.pow*m*(s.hero?1:Math.pow(1+(o.gr??0),Math.max(0,time-(o.r0??99))))*(BT[s.w]===x.a?2:1)*100/(100+x.def);if(s===Z&&x.sear>0)d*=1.15;
  if(s===R&&++R.hits%7===0)d*=2;
  if(x.hero){if(x===B&&front()===B)d*=.8;if(x===B&&B.rip&&!c){B.rip=0;d/=2;lose(x,d);const q=hit(B,s,2,1);if(q)say('   Riposte '+f(q)+' to '+s.n);return d}
   if(x!==B&&B.prot&&al(B)){d/=2;prot++;lose(B,d)}}lose(x,d);return d};
 const ok=(h,k)=>!(h.cd[k]>h.t),use=(h,k,c)=>h.cd[k]=h.t+c,heal=(x,a)=>{if(al(x))x.hp=Math.min(x.max,x.hp+a*(x.wilt>0?.5:1))};
 while(turns<300&&hv().length&&ev().length){const live=all.filter(al);let s=live[0];const nx=x=>(100-x.g)/x.spd;for(const x of live)if(nx(x)<nx(s)-1e-9)s=x;const dt=nx(s);time+=dt;for(const x of live)x.g+=dt*x.spd;s.g=0;s.t++;turns++;let a='';
  if(s.hero){if(s.regen>0){s.regen--;heal(s,T.pow*.35)}if(s.wilt>0)s.wilt--}
  else if(s.sear>0){s.sear--;lose(s,Z.pow*.25);if(!al(s))continue}
  const g=guard(),pri=o.focus?(ev().find(e=>e.n===o.focus)??g):g;
  if(s===B){B.prot=0;const warn=ev().some(e=>e.aim||(e.acts.at(e.c%e.acts.length)[0]==='back'&&o.prot==='any'));
   if(ok(B,'p')&&(o.auto||(o.prot&&warn))){use(B,'p',4);B.prot=1;a='Stay Behind Me'}
   else if(ok(B,'r')&&(!o.saveRip||true)){use(B,'r',3);B.rip=1;a='Riposte'}else a='Strike '+f(hit(B,g,1))}
  else if(s===T){const v=hv(),lo=v.reduce((p,q)=>p.hp/p.max<q.hp/q.max?p:q);
   if(ok(T,'j')&&v.filter(x=>x.hp/x.max<.8).length>=2){use(T,'j',4);v.forEach(x=>{heal(x,T.pow*.75);x.regen=2});a='Rejuvenate'}
   else if(ok(T,'h')&&lo.hp/lo.max<.7){use(T,'h',2);heal(lo,T.pow*2);a='Restore '+lo.n}else{a='Strike '+f(hit(T,g,1));heal(lo,T.pow*.35)}}
  else if(s===Z){if(Z.ch){Z.ch=0;a='Apocalypse '+f(hit(Z,g,5))}
   else if(o.apFirst&&ok(Z,'a')||(!(ok(Z,'m'))&&ok(Z,'a')&&o.apoc!=='none')){use(Z,'a',6);Z.ch=1;a='charges Apocalypse'}
   else if(ok(Z,'m')){use(Z,'m',3);a='Meteor '+ev().map(x=>{const d=hit(Z,x,.75);if(al(x))x.sear=3;return f(d)}).join('/')}else a='Strike '+f(hit(Z,g,1))}
  else if(s===R){if(ok(R,'c')&&(o.auto||pri.sear>0||o.ccNow)){use(R,'c',4);a='Cold Cuts '+pri.n+' '+f(hit(R,pri,pri.sear>0?3:1.5))}
   else if(ok(R,'d')){use(R,'d',2);a='Double Tap '+f(hit(R,g,1)+hit(R,guard(),1))}else a='Strike '+f(hit(R,g,1))}
  else{const[ty,m,full]=s.acts.at(s.c%s.acts.length);const mm=full&&s.hp>=s.max-1e-6?full:m;s.c++;
   if(ty==='strike')a='hits '+front().n+' '+f(hit(s,front(),mm));
   else if(ty==='wilt'){const x=front();a='wilts '+x.n+' '+f(hit(s,x,m));x.wilt=2}
   else if(ty==='heal'){s.hp=Math.min(s.max,s.hp+s.pow*m);a='heals itself'}
   else if(ty==='warn'){const v=hv().filter(x=>x!==front()).sort((p,q)=>q.pow-p.pow);s.n2=(s.n2??-1)+1;s.aim=v.length?v.at(s.n2%Math.min(2,v.length)):front();a='AIMS at '+s.aim.n;if(m)a+=' and hits '+f(hit(s,front(),m))}
   else if(ty==='wallop'){const x=s.aim&&al(s.aim)?s.aim:front();s.aim=null;wall++;a='WALLOPS '+x.n+' '+f(hit(s,x,m))}
   else if(ty==='back'){const x=hv().at(-1);a='webs '+x.n+' '+f(hit(s,x,mm))}}
  say(turns+'. '+s.n+': '+a+'  ['+hs.map(x=>x.n[0]+f(x.hp)).join(' ')+' | '+E.map(x=>x.n+' '+f(x.hp)).join(', ')+']')}
 if(log)console.log(L.join('\n'));return{win:!ev().length&&hv().length>0,turns,alive:hv().length,min,prot,wall}}
export const need=(e,o)=>{let a=.2,b=4;while(b-a>.005){const c=(a+b)/2;if(fight(e,{...o,power:c}).win)b=c;else a=c}return b};
export const scan=(e,o)=>{let last=.29;for(let p=.3;p<=2.5;p+=.02)if(!fight(e,{...o,power:p}).win)last=p;return last+.02};
export const tune=(e,t,o)=>{let a=.2,b=40;while(b/a>1.004){const c=Math.sqrt(a*b);if(need(e,{...o,auto:1,kp:c})>t)b=c;else a=c}return a};
const N='Nature',m=(n,hp,def,pow,spd,acts)=>({n,hp,def,pow,spd,el:N,acts});
const ooze=(h=1)=>m('Ooze',500*h,20,70,80,[['strike',1],['heal',1.5]]),bee=(n='Bee')=>m(n,260,10,75,105,[['strike',2,3],['strike',1]]),mush=()=>m('Minimush',650,30,80,85,[['wilt',1],['strike',1]]),
 spider=()=>m('Spider',520,15,95,95,[['back',1,3]]),acorn=()=>m('Acorn',1100,20,90,80,[['strike',1],['strike',1],['warn',0],['wallop',3.5]]),oak=()=>m('Oak',3200,30,105,80,[['strike',1.5],['strike',1.5],['warn',1],['wallop',7]]);
export const S={'1 Ooze+Bee':[[ooze(),bee()],.85],'2 Ooze+2 Bees':[[ooze(1.2),bee('Bee1'),bee('Bee2')],1.05],'3 Mush+Spider':[[mush(),spider()],1.2],'4 Bee+Acorn':[[bee(),acorn()],1.4],'Oak':[[oak()],1.65]};
export const W={Revere:'Fire',Zoe:'Fire'};
export const plans=[];for(const prot of[null,'warn','any'])for(const focus of[null,'Spider','Bee2','Acorn'])for(const x of[{},{apFirst:1},{apoc:'none'}])for(const c of[{},{ccNow:1}])plans.push({prot,focus,...x,...c});
export const best=(e,o)=>plans.filter(p=>!p.focus||e.some(x=>x.n===p.focus)).map(p=>({p,n:need(e,{...o,...p})})).sort((a,b)=>a.n-b.n)[0];
