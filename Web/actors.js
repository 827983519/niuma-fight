'use strict';
const Crew=(()=>{
 const A=[443,414],B=[668,508],C=[836,424],D=[673,298];
 // Each patrol ends at a junction. The rest of its path leads to the city gate.
 const streets=[
  [[474,405],[584,450],B],[[289,505],A],[[730,490],C],
  [[114,436],[249,525]],[[569,345],D],[[322,666],[472,571],[573,510]],
  [[80,626],[205,544]],[[743,590],[801,625]],[[769,361],[705,315]]
 ];
 const exit=[[C],[B,C],[],[A,B,C],[C],[B,C],[A,B,C],[[883,564],[929,505]],[C]];
 const outside=[[[1149,607],[1126,680],[1076,738]],[[1210,610],[1257,586],[1287,559]]];
 const poly=points=>road('M'+points.map(p=>p.join(' ')).join(' L'));
 const paths=streets.map(poly),pins=new Map(),routes=new WeakMap();
 let visitor;
 const preview='<canvas class="figure" width="250" height="300" aria-hidden="true"></canvas>';
 const status=t=>t.recall?'召回中':({out:'出城中',collect:NF.camps[t.site].job,back:'运送中'})[NF.leg(t,g.at).phase];
 function route(t){
  if(routes.has(t))return routes.get(t);
  const j=Number.isInteger(t.origin?.lane)&&streets[t.origin.lane]?t.origin.lane:0;
  const f=Number.isFinite(t.origin?.fraction)?t.origin.fraction:1;
  const {x,y}=paths[j].point(f);
  // Only include street corners that still lie ahead of this person.
  const street=streets[j],corner=street[1];
  const distance=p=>Math.hypot(corner[0]-p[0],corner[1]-p[1]);
  const rest=street.length===3&&f<distance(street[0])/(distance(street[0])+distance(street[2]))?street.slice(1):street.slice(-1);
  const path=poly([[x,y],...rest,...exit[j],[937,500],[1019,543],[1090,581],...outside[t.site]]);
  routes.set(t,path);return path;
 }
 function patrol(j,now,offset=0){
  const period=15800+j*340;
  const t=reduce?[.42,.18,.51][j%3]:((now-g.created)/period+offset+[.32,.08,.24,.71,.18,.28,.17,.37,.4][j])%1;
  return {time:t,lane:j,fraction:reduce?t:clamp(t<.5?t/.39:(.89-t)/.39,0,1),back:t>=.5,stop:reduce||t>=.39&&t<.5||t>=.89};
 }
 function origin(i){
  const o=pins.get(i)?.place;
  return {lane:i,fraction:o?.fraction??patrol(i,g.at).fraction};
 }
 function campArt(mine){
  const {svg,path,line}=V;
  const shadow='<ellipse cx="47" cy="58" rx="43" ry="10" fill="#2e462970"/>';
  const logs=[[8,45],[29,53],[50,49],[20,33],[40,34],[29,20]].map(([x,y])=>
   `<g transform="translate(${x} ${y})">`+
   path('M0 -8L27 -16Q40 -16 35 -2L3 8Z','#844028','stroke="#67361e" stroke-width="2"')+
   path('M1 -7L27 -15L32 -12L5 -3Z','#d78438')+
   '<circle r="9" fill="#ffdb92" stroke="#89431e" stroke-width="2"/><circle r="4" fill="#db924a"/></g>').join('');
  const rock=path('M4 47L13 30L30 26L43 36L60 23L78 28L91 50L68 62L30 64L6 58Z','#48546b','stroke="#364057" stroke-width="2"')+
   path('M5 47L13 30L30 26L21 42L32 55ZM53 37L60 23L78 28L83 39L69 34Z','#a7b2cb')+
   [[35,50,-28,.86],[45,53,6,1.1],[54,55,36,.74]].map(([x,y,r,s])=>
    `<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">`+
    path('M-10 -29L0 -43L10 -30L9 -2L-2 2L-9 -5Z','#f49127','stroke="#94451f" stroke-width="2"')+
    path('M-10 -29L0 -43L1 -23L-2 2L-9 -5Z','#ffce38')+
    path('M-10 -29L0 -43L10 -30L0 -24Z','#fff9b4')+'</g>').join('')+
    line('M63 4V17M57 10H69','#fff9bb',3);
  return svg('0 0 96 70',shadow+(mine?rock:logs),'supply');
 }
 const icons=[campArt(false),campArt(true)];
 function camps(){
  const trails=g.gathers.map(t=>V.path(route(t).d,'none','stroke="#fffbcc" stroke-width="5" stroke-linecap="round" stroke-dasharray="2 13"')).join('');
  html($('camps'),(trails?V.svg('0 0 1536 1024',trails,'trail'):'')+
   NF.camps.map(({name,tag,duration},i)=>{
    const t=NF.atCamp(g,i);
    return `<button class="camp ${t?'occupied':''}" data-do="camp:${i}" aria-label="${name} · ${t?status(t):'派遣采集'}" style="${where(...(i?[1346,557]:[1012,739]))}">
     ${icons[i]}<span>${tag}${t?meter(duration-(t.end-g.at),duration):''}</span></button>`;
   }).join(''));
 }
 function makePin(i){
  const el=document.createElement('button');
  el.dataset.do='person:'+i;
  el.innerHTML=preview+'<span></span>';
  $('people').append(el);
  const pin={el,canvas:el.firstChild,tag:el.lastChild};
  pins.set(i,pin);
  return pin;
 }
 function position(pin,i,now){
  const {el,canvas,t,state}=pin;
  let pose='walk',dir=1,x,y,way,distance,speed,dx,dy;
  let actionTime=0;
  if(atlas!==el.classList.contains('traveler'))return;
  if(t){
   const progress=atlas?(now-t.end)/t.duration+1:0;
   const leg=atlas?{phase:progress<.5?'out':'back',p:1-Math.abs(2*progress-1)}:NF.leg(t,now);
   way=atlas?trips[t.index]:route(t);
   distance=way.length*leg.p;
   speed=atlas?39:way.length/(NF.travel/1000);
   ({x,y}=way.point(leg.p));
   const prev=way.point(leg.p-.012),next=way.point(leg.p+.012);
   dx=next.x-prev.x;dy=next.y-prev.y;
   dir=(next.x<prev.x?-1:1)*(leg.phase==='back'?-1:1);
   pose=leg.loaded?'carry':leg.phase==='collect'?'collect':'travel';
   if(pose==='collect'){
    dir=t.site?1:-1;
    actionTime=(now-t.end+NF.camps[t.site].duration-NF.travel)/1000;
   }
   if(atlas)distance=(now-g.created)*.039;
   if(!atlas&&NF.lv(g,'wall')&&x>924&&x<1020){
    // Pass behind the gatehouse and emerge under its arch.
    el.style.opacity=clamp(Math.abs(x-972)/26-1,0,1);
   }else el.style.opacity='';
   pin.place=null;
  }else{
   const p=patrol(i,now,pin.offset);
   pin.place=p;
   way=paths[i];distance=way.length*p.fraction;
   speed=way.length/((15.8+i*.34)*.39);
   ({x,y}=way.point(p.fraction));
   const prev=way.point(p.fraction-.012),next=way.point(p.fraction+.012);
   dx=next.x-prev.x;dy=next.y-prev.y;
   dir=(p.back?-1:1)*(dx<0?-1:1);
   if(p.stop)pose=state==='waiting'?'wait':state==='running'?'work':'idle';
   el.style.opacity='';
  }
  const motion=Motion.advance(pin.motion,{now:now-g.created,id:i,pose,dir,distance,speed,dx,dy,route:way,actionTime,still:reduce});
  pin.motion=motion;
  el.style.transform=`translate3d(${x*scale}px,${y*scale}px,0) translate(-50%,-100%)`;
  if(el.dataset.pose!==pose)el.dataset.pose=pose;
  if(pose==='collect'||pin.tag.style.bottom)pin.tag.style.bottom=motion.crouch>.01?(100-21*motion.crouch)+'%':'';
  Figure.draw(canvas,g.team[i],motion,t?.site);
 }
 let timer,portrait;
 function previewPose(canvas,actor,pose,id,site){
  const motion=portrait?.id===id&&portrait.pose===pose?portrait.motion:null;
  portrait={canvas,actor,pose,id,site,motion};
  animate();
 }
 function animate(initial=false){
  clearTimeout(timer);
  if(!ready||!$('battle').hidden)return;
  const suspended=asleep||document.hidden;
  if(suspended&&!initial)return;
  const now=reduce?g.at:clamp(Date.now(),g.at,g.at+1200);
  if(panel.open){
   if(!portrait?.canvas.isConnected)return;
   const {canvas,actor,pose,id,site}=portrait;
   const seconds=(now-g.created)/1000;
   const m=Motion.advance(portrait.motion,{now:now-g.created,id,pose,dir:1,distance:seconds*43,
    speed:43,route:pose,actionTime:seconds,still:reduce});
   portrait.motion=m;
   Figure.draw(canvas,actor,m,site);
  }else{
   portrait=null;
   if(!pins.size)return;
   for(const [i,pin] of pins)position(pin,i,now);
  }
  if(!reduce&&!suspended)timer=setTimeout(animate,panel.open?50:33);
 }
 function sync(){
  const active=threads.filter(t=>['running','waiting'].includes(t.state)&&NF.source(t)>=0);
  const visible=new Set(atlas?(g.trip?[g.trip.chief]:[]):[0,1,2,g.chief,...active.map(role),...g.gathers.map(t=>t.who)]);
  if(!atlas&&visitor!=null)visible.add(visitor);
  if(!atlas&&g.trip)visible.delete(g.trip.chief);
  for(const [i,pin] of pins)if(!visible.has(i)){pin.el.remove();pins.delete(i)}
  for(const i of visible){
   const pin=pins.get(i)||makePin(i),{el,tag}=pin;
   const tasks=active.filter(t=>role(t)===i),t=atlas?g.trip:NF.posted(g,i);
   const state=tasks[0]?.state||'idle';
   if(!t&&pin.t?.origin?.lane===i&&Number.isFinite(pin.t.origin.fraction)){
    // Continue walking from the exact drop-off, even after a manual recall.
    const base=patrol(i,g.at).time;
    pin.offset=1+pin.t.origin.fraction*.39-base;
   }
   Object.assign(pin,{t,state});
   el.className='person-pin '+state+(atlas?' traveler':'')+(t?' away':'');
   tag.textContent=NF.providers[i]+(state==='waiting'?' !':tasks.length>1?' ×'+tasks.length:'');
   el.setAttribute('aria-label',NF.providers[i]+' · '+g.team[i].name+' · '+(atlas?'远征中':t?status(t):stateOf(tasks[0])));
  }
  if(!atlas)camps();
  animate(true);
 }
 function show(i){visitor=i}
 return {sync,animate,origin,status,preview,previewPose,show};
})();
