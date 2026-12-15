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
 const baseline=Math.min(Math.max(w/1536,h/1024),w/1408,h/992);
 scale=baseline*zoom;
 const sw=1536*scale,sh=1024*scale;
 view.classList.toggle('fit',sw<w-.5||sh<h-.5);
 const x=Math.abs(sw-w)/2,y=Math.abs(sh-h)/2;
 dx=sw<=w?0:clamp(dx,-x,x);
 dy=sh<=h?0:clamp(dy,-y,y);
 board.style.width=sw+'px';board.style.height=sh+'px';
 board.style.transform='translate3d('+((w-sw)/2+dx)+'px,'+((h-sh)/2+dy)+'px,0)';
 board.style.setProperty('--label',clamp(scale,.61,1.12));
 board.classList.toggle('closeup',scale>1.05);
 board.classList.toggle('distant',scale<.46);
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

// All click targets and routes use the original 1536 × 1024 frame.
const plots=[[416,174],[829,210],[224,374],[450,516],
 [312,591],[585,586],[449,663],[192,675],[319,747],[582,740],
 [457,820],[713,655]];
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
 html($('walls'),wall||j?V.wall(wall,j?1-j.left/j.time:1):'');
 const power=NF.lv(g,'power'),sel=NF.empty(g);
 let out=plots.map(([x,y],i)=>{
  if(!NF.openPlot(g,i))return '';
  const build=NF.pending(g,i),k=g.plots[i]||build?.kind;
  const level=NF.lv(g,k),landmark=i<3;
  const name=k?NF.catalog[k][0]:i>9?(i===10?'西郊':'东郊')+'地块':'可建设地块 '+(i+1);
  const label=build?name+' · 施工中':k?name+' Lv.'+level:name;
  const state=build?'worksite':landmark&&!power?'standby':'';
  const cls=k?'occupied':!wall?'prewall':i===sel?'vacant suggest':'vacant';
  const structure=landmark?'':k?`<span class="structure">${V.tile(k)}</span>`:icon('plus');
  const badge=build?meter(build.time-build.left,build.time):level>1?'<small>'+level+'</small>':'';
  return `<button class="site ${cls} ${state} ${landmark?'landmark '+k:''}" data-do="${k?'place:'+k:'plot:'+i}"
   style="${where(x,y)}--z:${Math.floor(y/12)}" aria-label="${label}">
   ${structure}${badge}${tag(label,'site-name')}</button>`;
 }).join('');
 const online=threads.filter(t=>t.state==='running').length;
 out+=`<button id="brain" class="site" aria-label="鹏城 AI 核心" data-do="core" style="${where(664,387)}">
   <span class="core-name">${V.core(online)}AI 核心</span></button>`;
 const incoming=g.storm&&g.storm-g.at<=60000;
 out+=`<button class="gate ${wall?'city-gate':'first'} ${incoming?'incoming':''}" data-do="place:wall" style="${where(961,591)}">
   ${icon('wall')}${incoming?'异兽潮 · '+duration(g.storm-g.at):j?'城墙施工中':wall?'环城墙 Lv.'+wall:'修建环城墙'}</button>`;
 out+=`<button class="station" data-do="station" aria-label="城门站 · 公交接驳" style="${where(227,838)}">${icon('rail')}${tag('城门站','site-name')}</button>`;
 out+=`<button class="village" data-do="village" style="${where(1127,254)}">风车村 ${icon('arrow')}</button>`;
 html($('sites'),out);
 const present=threads.filter(t=>['running','waiting'].includes(t.state));
 const staff=(present.length?present:[null]).slice(0,6);
 const posts=[[497,399],[782,448],[359,466],[1003,399],[645,507],[770,328]];
 g.jobs.forEach((job,i)=>{
  const [x,y]=plots[job.plot]||[869,502];
  posts[i]=[x+(x>600?-83:83),y+24];
 });
 const free=new Set(posts.map((_,i)=>i));
 html($('people'),staff.map((t,i)=>{
  const stop=i<g.jobs.length?i:t?.events?.at(-1)?.stop||0;
  const spot=free.has(stop)?stop:free.values().next().value;
  free.delete(spot);
  const [x,y]=posts[spot],a=g.team[t?role(t):g.chief];
  const title=esc(a.name+' · '+stateOf(t)+(t?' · '+tok(t)+' TOK':''));
  return `<button class="person-pin ${t?.state||'idle'}" title="${title}" aria-label="${title}" data-do="${t?'worker:'+threads.indexOf(t):'team'}" style="${where(x,y)}">
   ${art(a,36)}${t?.state==='waiting'?'<b>!</b>':''}</button>`;
 }).join(''));
}
const zones=[[525,523],[255,276],[736,749],[851,333],[1280,712],[1287,281]];
const millRoad='M284 575 C258 535 326 510 332 457';
const ruinsRoad='M391 737 Q427 676 504 695 C565 701 552 626 661 655 Q716 670 750 603';
const trips=[
 road(millRoad),
 road(millRoad+' C195 437 149 396 224 394 Q291 382 245 348 C202 314 340 271 275 234'),
 road(ruinsRoad),
 road(ruinsRoad+' C832 636 894 686 975 643 L1074 637 Q1134 601 1182 640 L1337 601')
];
function renderAtlas(){
 let body=`<button class="home-pin" style="${where(235,781)}" data-do="city">${icon('city')}深圳</button>`;
 if(g.trip){
  const t=g.trip,route=trips[t.index];
  const {x,y}=route.point(1-Math.abs(2*(t.end-g.at)/t.duration-1));
  body+=V.svg('0 0 1536 1024',V.path(route.d,'none','stroke="#fffbd0" stroke-width="8" stroke-linecap="round" stroke-dasharray="2 16"'),'trail');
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
 const energy=g.total%NF.UNIT,progress=fmt(energy)+' / '+fmt(NF.UNIT)+' TOK';
 html($('live'),`<b>${esc(t?stateOf(t):'待命')}</b>${hint}`);
 const day=1+Math.floor((g.at-g.created)/86400000);
 html($('brand'),icon('city')+`<span><b>${atlas?'白石河谷':'深圳'}</b><small>断联第 ${day} 天</small></span>`);
 html($('resources'),[['gold',g.gold,'金币'],['mat',g.mat,'建材'],['compute',cost,'算力']].map(([type,n,label])=>
  `<button title="${label} ${fmt(n)}${type==='compute'?' · '+progress:''}" data-do="${type==='compute'?'core':'brief'}">${icon(type)}<span>${n>99999?short(n):fmt(n)}<small>${label}</small></span>${type==='compute'?meter(energy,NF.UNIT,'charge'):''}</button>`).join(''));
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
