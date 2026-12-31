const BEATS={Water:'Fire',Fire:'Nature',Nature:'Earth',Earth:'Water'};
export function fight(o,log){
 const P=o.power??1,H=(n,hp,def,pow,spd)=>({n,hero:1,max:hp*P,hp:hp*P,def,pow:pow*P,spd,w:o.w?.[n],a:o.a?.[n],cd:{},t:0,g:0});
 const B=H('Beorn',1200,60,80,90),T=H('Troy',800,30,90,100),Z=H('Zoe',650,20,120,95),R=H('Revere',700,20,110,115);R.hits=0;
 const E=(n,hp,def,pow,spd,el)=>({n,max:hp,hp,def,pow,spd,w:el,a:el,t:0,g:0,sear:0});
 const J=E('Jr',o.jr??2200,30,100*(o.ep??1),80,'Fire'),L=E('Larry',o.larry??5000,30,130*(o.ep??1),90,'Earth');J.fuse=3;
 const heroes=[B,T,R,Z],all=[R,T,Z,B,L,J];const al=x=>x.hp>0;let turns=0;const lines=[];
 const say=s=>lines.push(s);const f=x=>Math.round(x);
 const front=()=>heroes.find(al),guard=()=>al(J)?J:L;
 const lose=(x,d)=>{x.hp-=d;if(x.hp<=0){x.hp=0;if(x===J){J.down=2;J.sear=0;say('   Jr collapses and EXPLODES: '+heroes.filter(al).map(h=>h.n+' '+f(hit(J,h,o.boom??3))).join(', '));fight.booms=(fight.booms||0)+1}else say('   '+x.n+' falls')}};
 const hit=(s,x,m,q={})=>{if(!al(x))return 0;let d=s.pow*m*(BEATS[s.w]===x.a?2:1)*100/(100+x.def);
  if(s===Z&&x.sear>0)d*=1.15;
  if(s===R){R.hits++;if(R.hits%7===0){d*=2;say('   Lucky Seven crit')}}
  if(x.hero){if(x===B&&front()===B)d*=.8;
   if(x===B&&B.rip&&!q.c){B.rip=0;d/=2;lose(x,d);if(al(B)){const c=hit(B,s,2,{c:1});say('   Riposte hits '+s.n+' for '+f(c))}return d}
   if(x!==B&&B.prot&&al(B)){d/=2;lose(B,d)}}
  lose(x,d);return d};
 const ready=(h,k)=>!(h.cd[k]>h.t),use=(h,k,c)=>h.cd[k]=h.t+c;
 const heal=(x,a)=>{if(al(x))x.hp=Math.min(x.max,x.hp+a)};
 const next=(x)=>(100-x.g)/x.spd;
 while(turns<200){
  const live=all.filter(x=>al(x)||(x===J&&J.down));let s=live[0];for(const x of live)if(next(x)<next(s)-1e-9)s=x;
  const dt=next(s);for(const x of live)x.g+=dt*x.spd;s.g=0;turns++;s.t++;let act='';
  if(s.hero&&s.regen>0){s.regen--;heal(s,T.pow*.35)}
  if(!s.hero&&s.sear>0&&al(s)){s.sear--;lose(s,Z.pow*.25);if(!al(s)||s===J&&J.down){if(s===L)break;continue}}
  if(s===B){B.prot=0;const boom=!o.noprot&&al(J)&&J.hp<(o.pt??300)*P;
   if(ready(B,'p')&&(o.auto||boom)){use(B,'p',4);B.prot=1;act='Stay Behind Me'}
   else if(ready(B,'r')){use(B,'r',3);B.rip=1;act='Riposte'}
   else act='Strike '+guard().n+' '+f(hit(B,guard(),1))}
  else if(s===T){const v=heroes.filter(al),lo=v.reduce((a,b)=>a.hp/a.max<b.hp/b.max?a:b);
   if(ready(T,'j')&&v.filter(x=>x.hp/x.max<.8).length>=2){use(T,'j',4);v.forEach(x=>{heal(x,T.pow*.75);x.regen=2});act='Rejuvenate'}
   else if(ready(T,'h')&&lo.hp/lo.max<.7){use(T,'h',2);heal(lo,T.pow*2);act='Restore '+lo.n}
   else{const g=guard();act='Strike '+g.n+' '+f(hit(T,g,1));heal(lo,T.pow*.35)}}
  else if(s===Z){if(Z.ch){Z.ch=0;const g=guard();act='Apocalypse lands on '+g.n+' '+f(hit(Z,g,5))}
   else if(ready(Z,'m')){use(Z,'m',3);const v=[J,L].filter(al);act='Meteor '+v.map(x=>{const d=hit(Z,x,.75);if(al(x))x.sear=3;return x.n+' '+f(d)}).join(', ')}
   else if(ready(Z,'a')&&(o.auto||o.apoc==='asap'||(J.down===2)||(al(J)&&J.hp<J.max*(o.thr??0)))){use(Z,'a',6);Z.ch=1;act='charges Apocalypse'}
   else act='Strike '+guard().n+' '+f(hit(Z,guard(),1))}
  else if(s===R){const cc=o.cc==='Jr'&&al(J)?J:L;
   if(ready(R,'c')&&(o.auto||cc.sear>0||!al(Z))){use(R,'c',4);act='Cold Cuts '+cc.n+' '+f(hit(R,cc,cc.sear>0?3:1.5))}
   else if(ready(R,'d')){use(R,'d',2);const g=guard();const a=hit(R,g,1),g2=al(g)?g:guard();act='Double Tap '+g.n+' '+f(a+(al(L)?hit(R,g2,1):0))}
   else act='Strike '+guard().n+' '+f(hit(R,guard(),1))}
  else if(s===L){heroes.filter(al).forEach(x=>lose(x,x.max*.02));if(!heroes.some(al))break;
   if(L.t%2===0){const v=heroes.filter(al).sort((a,b)=>a.max-b.max).slice(0,2);act='Bonerang '+v.map(x=>x.n+' '+f(hit(L,x,2))).join(', ')}
   else{const x=front();act='Strike '+x.n+' '+f(hit(L,x,1))}}
  else{if(J.down){J.down--;if(!J.down){J.hp=J.max*.5;J.fuse=3;act='rebuilds at half health'}else act='is a pile of bones'}
   else if(false){J.fuse=3;act='EXPLODES '+heroes.filter(al).map(x=>x.n+' '+f(hit(J,x,3))).join(', ')}
   else{const x=front();act='Strike '+x.n+' '+f(hit(J,x,1))}}
  say(turns+'. '+s.n+': '+act+'  ['+[B,T,Z,R].map(x=>x.n[0]+f(x.hp)).join(' ')+' | Jr '+f(J.hp)+' Larry '+f(L.hp)+']');
  if(!al(L)||!heroes.some(al))break}
 if(log)console.log(lines.join('\n'));
 return{win:!al(L),turns,larry:L.hp/L.max,alive:heroes.filter(al).length}}
