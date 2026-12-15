'use strict';
const $=id=>document.getElementById(id);
const fmt=n=>Math.floor(n).toLocaleString('en-US');
const short=n=>n>=1e6?(n/1e6).toFixed(1)+'M':n>=10000?(n/1000).toFixed(1)+'k':fmt(n);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const html=(el,value)=>{if(el.cached!==value){el.innerHTML=value;el.cached=value}};
const time=t=>new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
function duration(ms){
 const s=Math.max(0,Math.ceil(ms/1000));
 return s>=3600?Math.floor(s/3600)+'时'+Math.floor(s%3600/60)+'分':s>=60?Math.floor(s/60)+'分'+s%60+'秒':s+'秒';
}
const icon=V.icon;
const btn=(action,words,cls='',off=false)=>`<button class="${cls}" data-do="${action}" ${off?'disabled':''}>${words}</button>`;
const meter=(n,max,cls='')=>`<div class="meter ${cls}"><i style="width:${Math.min(100,n*100/max)}%"></i></div>`;
const where=(x,y)=>'left:'+x/15.36+'%;top:'+y/10.24+'%;';
const names={waiting:'等你确认',running:'工作中',quiet:'待核实',done:'已完成',stopped:'已中断',failed:'未成功',unknown:'未知',recent:'有记录'};
const stateOf=t=>t?.state==='running'?t.events?.at(-1)?.name||'工作中':names[t?.state]||'待命';
const role=t=>Math.max(0,NF.source(t));
const turnId=t=>t.thread+'/'+t.id;
const tok=t=>Number.isSafeInteger(t?.tokens)?fmt(t.tokens):'未知';
const actionName=t=>t.child?'子助手 · '+(t.nick||t.role||t.thread.slice(-4)):(t.project||NF.providers[role(t)]);
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const view=$('view'),board=$('board'),panel=$('panel');
let atlas=false,zoom=1,dx=0,dy=0,scale=1;
const clamp=(v,n,m)=>Math.max(n,Math.min(v,m));
function layout(){
 const w=view.clientWidth,h=view.clientHeight;
 const baseline=Math.min(Math.max(w/1536,h/1024),w/1440,h/945);
 scale=baseline*zoom;
 const sw=1536*scale,sh=1024*scale;
 view.classList.toggle('fit',sw<w-.5||sh<h-.5);
 const x=Math.abs(sw-w)/2,y=Math.abs(sh-h)/2;
 dx=sw<=w?0:clamp(dx,-x,x);
 dy=sh<=h?0:clamp(dy,-y,y);
 board.style.width=sw+'px';board.style.height=sh+'px';
 board.style.transform='translate3d('+((w-sw)/2+dx)+'px,'+((h-sh)/2+dy)+'px,0)';
 board.style.setProperty('--label',clamp(scale,.72,1.12));
 $('lens').querySelector('[data-do="in"]').disabled=zoom>=2.4;
 $('lens').querySelector('[data-do="out"]').disabled=zoom<=.65;
}
function homeMap(){zoom=1;dx=dy=0;layout()}
function zoomAt(by,x=view.clientWidth/2,y=view.clientHeight/2){
 const n=clamp(zoom*by,.65,2.4),ratio=n/zoom;
 dx=dx*ratio+(x-view.clientWidth/2)*(1-ratio);
 dy=dy*ratio+(y-view.clientHeight/2)*(1-ratio);
 zoom=n;layout();
}
let start=null,moved=false;
view.onpointerdown=e=>{
 if(e.button!==0)return;
 moved=false;start={x:e.clientX,y:e.clientY,dx,dy,id:e.pointerId};
};
view.onpointermove=e=>{
 if(!start||e.pointerId!==start.id)return;
 let x=e.clientX-start.x,y=e.clientY-start.y;
 if(!moved&&Math.hypot(x,y)<6)return;
 if(!moved){moved=true;view.setPointerCapture(e.pointerId);view.classList.add('drag')}
 dx=start.dx+x;dy=start.dy+y;layout();
};
view.onpointerup=view.onpointercancel=()=>{start=null;view.classList.remove('drag')};
view.addEventListener('click',e=>{if(moved){e.stopPropagation();moved=false}},true);
view.onwheel=e=>{
 e.preventDefault();
 if(e.ctrlKey||e.metaKey||e.deltaMode||Math.abs(e.deltaY)>=60)zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?.009:.002)),e.clientX,e.clientY);
 else{dx-=e.deltaX;dy-=e.deltaY;layout()}
};
let pinch;
view.addEventListener('gesturestart',e=>{pinch=zoom;e.preventDefault()});
view.addEventListener('gesturechange',e=>{e.preventDefault();zoomAt(pinch*e.scale/zoom)});
view.ondblclick=e=>{if(!e.target.closest('button'))zoomAt(zoom>1.5?.66:1.55,e.clientX,e.clientY)};
window.addEventListener('resize',layout);

// The last two slots are connected to the city's west and east roads after exploration.
const plots=[[440,329,205],[1146,344,214],[935,267,220],[674,239,168],
 [277,452,164],[1255,467,167],[438,517,177],[1066,522,182],[572,580,171],[887,605,173],
 [146,653,158],[1380,645,158]];
// Measure in the map's native coordinates so travelers stay on the roads at any zoom.
function road(d){
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');
 path.setAttribute('d',d);
 const length=path.getTotalLength();
 return {d,point:f=>path.getPointAtLength(length*clamp(f,0,1))};
}
const tag=(s,style='')=>`<span class="tag ${style}">${s}</span>`;
function cityLayer(){
 const j=NF.job(g,'wall'),wall=NF.lv(g,'wall');
 html($('walls'),wall||j?V.wall(wall,j?Math.floor(26*(1-j.left/j.time))/26:1,g.stage):'');
 const power=NF.lv(g,'power');
 const sel=NF.empty(g);
 let out=plots.map(([x,y,w],i)=>{
  if(!NF.openPlot(g,i))return '';
  const build=NF.pending(g,i),k=g.plots[i]||build?.kind;
  const level=NF.lv(g,k),cls=k?'occupied':'vacant',mark=NF.landmarks.includes(k);
  const name=k?NF.catalog[k][0]:i>9?(i===10?'西郊':'东郊')+'地块':'可建设地块 '+(i+1);
  const state=build?'worksite':mark&&!power?'standby':'';
  const label=build?tag('施工中','hot'):k?tag(name+(level>1?' Lv.'+level:''),'site-name'):'';
  const tile=k?V.tile(k,level):'<span class="add">＋</span>';
  return `<button class="site ${cls} ${state} ${mark?'keysite':''} ${i===sel&&wall&&!k?'suggest':''}"
   aria-label="${name}" title="${name}" data-do="${k?'place:'+k:'plot:'+i}" style="${where(x,y)}width:${w/15.36}%;z-index:${Math.floor(y/10)}">
   <span class="structure" style="--level:${1+Math.min(level-1,8)*.022}">${tile}</span>${label}</button>`;
 }).join('');
 out+=`<button id="brain" class="site" aria-label="鹏城 AI 核心" data-do="core" style="${where(768,414)}width:15%;z-index:42">
 ${V.core(threads.filter(t=>t.state==='running').length)}${tag('AI 核心','core-name')}</button>`;
 const incoming=g.storm&&g.storm-g.at<=60000;
 out+=`<button class="gate ${!wall?'first':''} ${incoming?'incoming':''}" data-do="place:wall" style="${where(375,632)}">${icon('wall')}${incoming?'异兽潮 · '+duration(g.storm-g.at):j?'城墙施工中':wall?'环城墙 Lv.'+wall:'修建环城墙'}</button>`;
 out+=`<button class="station" data-do="station" aria-label="深圳公交总站" style="${where(666,673)}">${tag('城门总站','site-name')}</button>`;
 out+=`<button class="village" data-do="village" style="${where(1096,853)}">风车村 ${icon('arrow')}</button>`;
 html($('sites'),out);
 const present=threads.filter(t=>['running','waiting'].includes(t.state));
 const staff=(present.length?present:[null]).slice(0,6);
 const posts=[[607,456],[937,437],[724,532],[612,366],[947,365],[810,536]];
 g.jobs.forEach((j,i)=>{
  const [x,y]=plots[j.plot]||[541,704];
  posts[i]=[x+(x>768?-60:60),y+25];
 });
 const free=new Set(posts.map((_,i)=>i));
 html($('people'),staff.map((t,i)=>{
  const stop=i<g.jobs.length?i:t?.events?.at(-1)?.stop||0;
  const spot=free.has(stop)?stop:free.values().next().value;
  free.delete(spot);
  const [x,y]=posts[spot];
  const a=g.team[t?role(t):g.chief];
  const title=esc(a.name+' · '+stateOf(t));
  return `<button class="person-pin ${t?.state==='running'?'walking':''}" title="${title}" aria-label="${title}" data-do="${t?'tasks':'team'}" style="${where(x,y)}width:${t?.child?3.6:4.6}%">
  ${art(t?.child?{...a,hat:5}:a,56,t?'normal':'blink')}${t?.state==='waiting'?'<b>!</b>':''}</button>`;
 }).join(''));
}
const zones=[[489,521],[272,271],[803,764],[875,372],[1193,755],[1226,314]];
const millRoad='M216 628 C255 590 184 573 264 539 S273 504 286 466';
const ruinsRoad='M352 705 Q416 722 400 771 Q449 748 514 771 T612 758 Q617 736 671 730';
const trips=[
 road(millRoad),
 road(millRoad+' L362 365 C361 343 399 353 405 318 S514 309 469 266 L484 247'),
 road(ruinsRoad),
 road(ruinsRoad+' L673 699 L804 644 C822 629 765 616 877 594 S827 542 997 552 Q1173 560 1109 640 L1174 695')
];
function renderAtlas(){
 let body=`<button class="home-pin" style="${where(307,767)}" data-do="city">${icon('city')}深圳</button>`;
 if(g.trip){
  const t=g.trip,route=trips[t.index];
  const {x,y}=route.point(1-Math.abs(2*(t.end-g.at)/t.duration-1));
  body+=V.svg('0 0 1536 1024',V.path(route.d,'none','stroke="#075c60" stroke-width="6" stroke-linecap="round" stroke-dasharray="2 16"'),'trail');
  body+=`<span class="traveler" style="${where(x,y)}">${art(g.team[t.chief],52,'field')}</span>`;
 }
 zones.forEach(([x,y],i)=>{
  const levels=NF.stages.map((s,n)=>s[4]===i?n:-1).filter(n=>n>=0);
  const at=levels.find(n=>n>=g.stage)??levels.at(-1);
  body+=`<button class="zone ${at===g.stage?'next':''}" style="${where(x,y)}" data-do="stage:${at}" ${at>g.stage?'disabled':''}>
   <small>${at<g.stage?'✓ 已通过':at===g.stage?'第 '+(at+1)+' 关':'未抵达'}</small><b>${NF.stages[at][0]}</b></button>`;
 });
 html($('route'),body);
}
function mapMode(next){
 atlas=next;
 $('city').hidden=next;$('atlas').hidden=!next;$('terrain').hidden=next;
 $('game').classList.toggle('world',next);
 homeMap();paint();
}
function paint(){
 if(!ready)return;
 const s=NF.stats(g),cost=NF.compute(g);
 const run=threads.filter(t=>t.state==='running'),kids=run.filter(t=>t.child).length;
 const t=threads[0],p=g.team[t?role(t):g.chief];
 const hint=feed.ok?(run.length-kids)+' 主任务 · '+kids+' 子助手 · '+(feed.windows??'—')+' 窗口':'本机记录未连接 · 查看接入';
 const active=g.over>g.at;
 html($('live'),`<b>${esc(t?stateOf(t):'待命')}</b>${hint}`);
 const day=1+Math.floor((g.at-g.created)/86400000);
 html($('brand'),icon('city')+`<span><b>${atlas?'白石河谷':'深圳'}</b><small>断联第 ${day} 天</small></span>`);
 html($('resources'),[['gold',g.gold,'金币'],['mat',g.mat,'建材'],['compute',cost,'算力']].map(([type,n,label])=>
  `<button title="${label} ${fmt(n)}" data-do="${type==='compute'?'core':'brief'}">${icon(type)}<span>${n>99999?short(n):fmt(n)}<small>${label}</small></span></button>`).join(''));
 const status=bridge?(!hasSave?'存档未写入':!feed.ok?'未连接 · 接入':feed.missing?'部分记录缺失':''):'模拟试玩 · 推进一次';
 $('mode').hidden=!status;$('mode').textContent=status;$('mode').dataset.do=bridge?'sources':'step';
 html($('work'),art(p,45)+`<span><b>${esc(p.name)} · ${NF.providers[t?role(t):g.chief]}</b>
 <small>${hint}</small></span><em class="${t?.state==='waiting'?'waiting':''}">${t?esc(stateOf(t)):'待命'}</em>`);
 const [target,tip]=NF.advice(g);
 const current=g.jobs[0];
 $('advisor').dataset.do=atlas?'stages':current?'place:'+current.kind:target==='atlas'?'atlas':'place:'+target;
 const goal=atlas?(g.stage===10?'浦东来信 · 已通关':'第 '+(g.stage+1)+' 关 · '+NF.stages[g.stage][0]):
   current?NF.catalog[current.kind][0]+' · '+duration(current.left/s.speed):tip;
 html($('advisor'),`<span class="spark">${icon(atlas?'atlas':'core')}</span><span><small>${atlas?'河谷地图':current?'工程进度 · '+g.jobs.length+'/'+s.slots:'鹏城 AI · '+(NF.online(g)?'城市在线':'应急指令')}</small><b>${goal}</b>${current&&!atlas?meter(current.time-current.left,current.time):''}</span>${icon('arrow')}`);
 $('trip').hidden=!g.trip;
 if(g.trip)html($('trip'),icon('trip')+duration(g.trip.end-g.at));
 $('go').dataset.do=atlas?'city':'atlas';
 html($('go'),icon(atlas?'city':'atlas')+'<span>'+(atlas?'回城':'征战')+'</span>');
 $('game').classList.toggle('charged',active);
 $('game').classList.toggle('powered',!!NF.lv(g,'power'));
 if(atlas)renderAtlas();else cityLayer();
 Wild.paint();
}
function mount(){
 $('game').insertAdjacentHTML('afterbegin',V.defs);
 Wild.mount();
 html($('resize'),icon('size'));
 html($('lens'),[['in','plus','放大'],['home','center','回到中心'],['out','minus','缩小']].map(([act,k,a])=>`<button data-do="${act}" aria-label="${a}">${icon(k)}</button>`).join(''));
 html($('nav'),[['build','city','建设'],['team','crew','将领'],['core','core','核心'],['trip','trip','远征'],['log','log','简报']].map(([a,k,t])=>btn(a,icon(k)+t)).join(''));
 homeMap();
}
