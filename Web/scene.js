'use strict';
const $=id=>document.getElementById(id);
const fmt=n=>Number(n||0).toLocaleString('en-US');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const setHTML=(el,html)=>{if(el._html!==html){el.innerHTML=html;el._html=html}};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=$('scene'),view=$('viewport');
let shop=false,full=false,zoom=1,dx=0,dy=0,factor=1;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function layout(){
 const w=view.clientWidth,h=view.clientHeight;
 const small=w<=795;
 $('game').classList.toggle('overview',full);
 pauseStreet();
 factor=full?Math.min((w-24)/1536,(h-72)/1024):Math.max(w/1536,h/1024)*(shop?1:zoom);
 const sw=Math.round(1536*factor),sh=Math.round(1024*factor);
 if(full){dx=0;dy=24}
 else if(!shop){
   dx=clamp(dx,(w-sw)/2,(sw-w)/2);
   dy=clamp(dy,(h-sh)/2,(sh-h)/2);
 }
 scene.style.width=sw+'px';scene.style.height=sh+'px';
 scene.style.transform='translate3d('+Math.round((w-sw)/2+(shop?0:dx))+'px,'+Math.round((h-sh)/2+(shop?0:dy))+'px,0)';
 $('zoom').hidden=shop;view.style.cursor=shop?'default':'';
 if(!shop)keepPinsVisible();
 $('zoom').querySelector('[data-act=in]').disabled=zoom>=3;
 $('zoom').querySelector('[data-act=out]').disabled=zoom<=1;
 if(shop&&small)scene.style.transform='translate3d('+Math.round((w-sw)/2)+'px,'+Math.round((h-sh)/2-16)+'px,0)';
}
function keepPinsVisible(){
 const w=view.clientWidth,h=view.clientHeight;
 const left=(w-scene.offsetWidth)/2+dx,top=(h-scene.offsetHeight)/2+dy;
 const blocked=full?[]:[...document.querySelectorAll('#game>header button,#service,#mode:not([hidden]),#zoom,#bottom')].map(el=>el.getBoundingClientRect());
 for(const pin of $('pins').querySelectorAll('.pin')){
  const x=left+pin.offsetLeft,y=top+pin.offsetTop;
  const pad=pin.offsetWidth/2+4,t=y-pin.offsetHeight;
  const hide=x<pad||x>w-pad||t<0||y>h-10||
    blocked.some(r=>x+pad>r.left&&x-pad<r.right&&y+5>r.top&&t<r.bottom+4);
  pin.classList.toggle('offscreen',hide);
  if(!hide)blocked.push({left:x-pad,right:x+pad,top:t,bottom:y});
 }
}
function overview(){
 if(shop)return;
 full=true;layout();paintScene();
}
function focusMap(x,y){
 full=false;zoom=1.45;
 const w=view.clientWidth,h=view.clientHeight,k=Math.max(w/1536,h/1024)*zoom;
 dx=(768-x)*k;dy=(512-y)*k;
 layout();paintScene();
}
function zoomBy(m,x=view.clientWidth/2,y=view.clientHeight/2){
 if(shop)return;
 if(full){
   const r=scene.getBoundingClientRect();
   if(m>1)focusMap((x-r.left)/factor,(y-r.top)/factor);
   return;
 }
 let n=clamp(zoom*m,1,3),v=n/zoom;
 dx=dx*v+(x-view.clientWidth/2)*(1-v);
 dy=dy*v+(y-view.clientHeight/2)*(1-v);
 zoom=n;layout();
}
function homeCamera(){
 full=false;zoom=view.clientWidth<620?1.14:1.25;dx=dy=0;layout();
 if(ready)paintScene();
}
let drag=null,suppress=false;
view.onpointerdown=e=>{
 if(shop||full||e.button!==0)return;
 drag={x:e.clientX,y:e.clientY,dx,dy,id:e.pointerId};suppress=false;
};
view.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const sx=e.clientX-drag.x,sy=e.clientY-drag.y;
 if(!suppress&&Math.hypot(sx,sy)<5)return;
 if(!suppress){view.setPointerCapture(e.pointerId);view.classList.add('dragging');suppress=true}
 dx=drag.dx+sx;dy=drag.dy+sy;layout();
};
view.onpointerup=view.onpointercancel=()=>{drag=null;view.classList.remove('dragging')};
view.addEventListener('click',e=>{
 if(suppress){suppress=false;e.stopImmediatePropagation();return}
 if(full&&!e.target.closest('button'))zoomBy(1.5,e.clientX,e.clientY);
},true);
view.addEventListener('wheel',e=>{
 if(shop)return;
 e.preventDefault();
 if(full||e.ctrlKey||e.metaKey||e.deltaMode||Math.abs(e.deltaY)>=60)
   zoomBy(Math.exp(-e.deltaY*(e.ctrlKey?.009:.002)),e.clientX,e.clientY);
 else{dx-=e.deltaX;dy-=e.deltaY;layout()}
},{passive:false});
let scale0=1;
view.addEventListener('gesturestart',e=>{e.preventDefault();scale0=zoom});
view.addEventListener('gesturechange',e=>{e.preventDefault();zoomBy(scale0*e.scale/zoom)});
view.ondblclick=e=>{if(!e.target.closest('button'))zoomBy(zoom<2?1.65:0.45,e.clientX,e.clientY)};
window.addEventListener('resize',()=>{layout();if(ready)paintScene()});
const xy=(x,y)=>'left:'+x/15.36+'%;top:'+y/10.24+'%;';
function pin(x,y,act,img,label,kind=''){
 return '<button class="pin '+kind+'" style="'+xy(x,y)+'" data-act="'+act+'">'+(img?art(img):'')+label+'</button>';
}
function hit(x,y,w,h,act,label){
 return '<button class="hit" aria-label="'+label+'" data-act="'+act+'" style="'+xy(x,y)+'width:'+w/15.36+'%;height:'+h/10.24+'%"></button>';
}
// Each landmark has a generous hit area. Its floating caption can disappear
// near the edges without making the building itself unclickable.
const outer=[[1330,185,214,230,293],[1315,690,182,185,581],[245,180,263,123,116],
             [165,630,184,143,549],[307,838,192,121,766]];
function mapPins(){
 let areas='',labels='';
 function spot(x,y,w,h,labelY,act,name,kind=''){
   areas+=hit(x,y,w,h,act,name);
   labels+=pin(x,labelY,act,null,name,kind);
 }
 spot(756,475,227,170,383,'shop',full?'上川总店':esc(g.sign),'main');
 outer.forEach(([x,y,w,h,labelY],j)=>{
   const event=g.specials&&specialStop(g)===3+j;
   spot(x,y,w,h,labelY,'order:'+(event?SPECIAL:3+j),districts[j].name+(event?' · 团餐':''),event?'festival':'');
 });
 spot(993,311,254,168,216,'market','上川市场');
 spot(505,297,163,192,199,'dress','衣柜');
 spot(985,652,170,129,580,'order:2','上川站');
 spot(512,675,258,167,575,'order:1','街心公园');
 for(const [i,x] of [[1,351],[2,1177]]){
   const owned=g.shops.includes(i);
   spot(x,464,137,120,400,'branch:'+i,owned?branches[i].name:'＋ 招租',owned?'owned':'rent');
 }
 return areas+labels;
}
function enter(next){
 shop=next;full=false;
 scene.querySelectorAll('.rider').forEach(el=>el.remove());
 $('back').hidden=shop;$('interior').hidden=!shop;
 if(shop)layout();else homeCamera();
 update();
}
// The route uses real street corners of the illustrated map. One worker per session.
const route=[[1004,408],[965,423],[935,462],[910,508],[848,565],[757,587],[836,577],[879,584],[903,565],[921,536],[949,520]];
const pos=[0,5,10,6];
let people=[],signature='',timer=0,paused=false;
function peopleForMap(){
 const all=threads.filter(t=>running(t)||pending(t)||(t.state==='recent'&&feed.now-t.seen<120));
 if(!all.length)all.push(g.lead>=0?null:threads[0]||null);
 return all.slice(0,14).map((t,i)=>{
  const job=action(t)?.stop??1, char=g.crew[!t&&g.lead>=0?g.lead:engine(t)];
  const idle=!t||(!running(t)&&!pending(t));
  return {id:t?.thread||'idle',i,char:t?.child?{...char,hat:3}:char,child:t?.child,
    dest:idle?5:pending(t)?6:pos[job],idle,job,ask:t&&pending(t)};
 });
}
function drawPeople(list){
 const was=people;
 const groups={};
 people=list.map(p=>{
   const old=reduce?null:was.find(v=>v.id===p.id);
   const n=groups[p.dest]||0;groups[p.dest]=n+1;
   return {...p,x:old?.x??route[p.dest][0],y:old?.y??route[p.dest][1],
     from:old?.from??p.dest,ox:(n%3===0?0:n%3===1?-1:1)*72,oy:Math.floor(n/3)*48};
 });
 let html='';
 if(shop){
   const crew=people.slice(0,4);
   for(const i of g.staff)if(crew.length<4)crew.push({char:{...staff[i],color:i,hat:i===0?3:0},idle:false,npc:true});
   const w=view.clientWidth/factor;
   const places=crew.length===1?[710]:crew.length===2?[550,958]:crew.length===3?[460,785,1080]:[370,644,922,1180];
   crew.forEach((p,i)=>{
    const x=768+(places[i]-768)*Math.min(1,w/1320);
    const size=Math.min(p.child?215:300,w/(crew.length+.35));
    const y=(i%2?680:672)-Math.round(Math.max(0,300-size)*.15);
    html+='<button class="worker '+(p.idle?'':'active')+'" style="'+xy(x,y)+'width:'+size/15.36+'%;animation-delay:-'+i*.6+'s" data-act="'+(p.npc?'hire':'tasks')+'">'+art(p.char,48,p.idle?'blink':i===0?'work':'normal')+'</button>';
   });
   for(let i=0;i<5;i++)html+='<i class="steam" style="'+xy(157+i*33,616)+'animation-delay:-'+i*.6+'s"></i>';
   const compact=view.clientWidth<730;
   setHTML($('pins'),pin(768,compact?330:347,'tasks',null,people[0].idle?'休息中':esc(g.crew[engine(threads[0])].name)+' · '+(people[0].ask?'等你确认':['备菜','掌勺','试味','带班'][people[0].job]),'main')+
     pin(768,compact?717:755,'orders','rice','今日接单　›','main'));
 }else{
   people.forEach(p=>{
    html+='<button data-act="person:'+p.i+'" aria-label="查看合伙人动态" class="actor agent '+(!p.idle&&!p.ask?'walking':'')+'" style="'+xy(p.x+p.ox,p.y+p.oy)+'width:'+(p.child?3.9:5.4)+'%;z-index:'+(20-p.i)+'"><span class="shadow"></span>'+art(p.char,48,p.idle?'blink':p.job===2?'tray':'normal')+(p.ask?'<b class="ask">!</b>':'')+'</button>';
   });
   // Hired residents have persistent jobs even when the AI shift ends.
   const posts=[[643,536],[891,552],[630,605]];
   for(const i of g.staff)html+='<button class="actor" data-act="hire" style="'+xy(...posts[i])+'width:3.7%"><span class="shadow"></span>'+art({...staff[i],color:i,hat:i===0?3:0},48,'tray')+'</button>';
 }
 $('actors').innerHTML=html;
 people.forEach((p,i)=>p.el=$('actors').children[i]);
 animate();
}
function animate(){
 clearTimeout(timer);
 if(paused||document.hidden||shop||reduce||$('panel').open)return;
 let moving=false;
 people.forEach((p,i)=>{
   const step=p.from===p.dest?0:p.from<p.dest?1:-1, [x,y]=route[p.from+step];
   const a=x-p.x,b=y-p.y,len=Math.hypot(a,b);
   if(len<14){p.from+=step;p.x=x;p.y=y}
   else{p.x+=a*14/len;p.y+=b*14/len}
   if(step||len>=14)moving=true;
   p.el.style.left=(p.x+p.ox)/15.36+'%';p.el.style.top=(p.y+p.oy)/10.24+'%';
 });
 if(moving)timer=setTimeout(animate,105);
}
function paintScene(){
 if(!shop){setHTML($('pins'),mapPins());keepPinsVisible()}
 const list=peopleForMap(), stamp=JSON.stringify([list,shop,g.staff,view.clientWidth,view.clientHeight]);
 if(stamp!==signature){signature=stamp;drawPeople(list)}
}
window.setSleeping=value=>{paused=value;document.body.classList.toggle('sleep',value);animate();tick();pauseStreet()};
document.addEventListener('visibilitychange',()=>window.setSleeping(document.hidden));

// A delivery is dispatched by an actual sale. It never awards extra income.
function deliver(destination){
 if(reduce)return;
 if(shop)enter(false);
 const rider=document.createElement('div');
 rider.className='actor rider';
 rider.style.cssText='width:4.8%;pointer-events:none;z-index:40';
 rider.innerHTML='<span class="shadow"></span>'+art({...staff[2],hat:0,suit:2,color:1},48,'ride');
 scene.append(rider);
 const west=[[705,575],[636,543],[572,503],[474,502],[414,520]];
 const east=[[837,558],[921,519],[1018,522],[1144,551]];
 const south=[[759,601],[721,647],[696,714],[666,769]];
 const stops=[
   [...west,[350,544]],
   [[710,575],[653,555],[573,594],[503,621]],
   [...east,[1146,624],[1103,686],[1032,729]],
   [[854,572],[916,524],[956,431],[1016,410],[1130,375],[1223,340],[1327,309]],
   [...east,[1186,649],[1225,725],[1271,793]],
   [...west.slice(0,3),[488,411],[402,381],[375,320],[290,275]],
   [...west,[312,549],[281,637],[236,701]],
   [...south,[545,830],[435,905],[354,913]],
   [[848,565],[910,508],[956,431],[1016,410]]
 ][destination];
 if(stops.at(-1)[0]<stops[0][0])rider.querySelector('img').style.transform='scaleX(-1)';
 const trip=rider.animate(stops.map(([x,y])=>({left:x/15.36+'%',top:y/10.24+'%'})),
  {duration:g.staff.includes(2)?2400:3800,easing:'ease-in-out',fill:'forwards'});
 trip.onfinish=()=>rider.remove();
}
