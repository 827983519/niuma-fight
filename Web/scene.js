'use strict';
const $=id=>document.getElementById(id);
const fmt=n=>Number(n||0).toLocaleString('en-US');
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const setHTML=(el,html)=>{if(el._html!==html){el.innerHTML=html;el._html=html}};
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
const scene=$('scene'),view=$('viewport');
let shop=false,zoom=1,dx=0,dy=0,factor=1;
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v));
function layout(){
 const w=view.clientWidth,h=view.clientHeight;
 const small=w<=795;
 factor=Math.max(w/1536,h/1024)*(shop?1:zoom);
 const sw=Math.round(1536*factor),sh=Math.round(1024*factor);
 dx=clamp(dx,(w-sw)/2,(sw-w)/2);
 dy=clamp(dy,(h-sh)/2,(sh-h)/2);
 scene.style.width=sw+'px';scene.style.height=sh+'px';
 scene.style.transform='translate3d('+Math.round((w-sw)/2+(shop?0:dx))+'px,'+Math.round((h-sh)/2+(shop?0:dy))+'px,0)';
 $('zoom').hidden=shop;view.style.cursor=shop?'default':'';
 if(!shop)keepPinsVisible();
 $('zoom').querySelector('[data-act=in]').disabled=zoom>=2.5;
 $('zoom').querySelector('[data-act=out]').disabled=zoom<=1;
 if(shop&&small)scene.style.transform='translate3d('+Math.round((w-sw)/2)+'px,'+Math.round((h-sh)/2-16)+'px,0)';
}
function keepPinsVisible(){
 const w=view.clientWidth,h=view.clientHeight;
 const left=(w-scene.offsetWidth)/2+dx,top=(h-scene.offsetHeight)/2+dy;
 for(const pin of $('pins').querySelectorAll('.pin')){
  if(pin.hidden)pin.hidden=false;
  const x=left+pin.offsetLeft,y=top+pin.offsetTop;
  const pad=pin.offsetWidth/2+5;
  pin.hidden=x<pad||x>w-pad||y-pin.offsetHeight<0||y>h-12;
 }
}
function zoomBy(m,x=view.clientWidth/2,y=view.clientHeight/2){
 if(shop)return;
 let n=clamp(zoom*m,1,2.5),v=n/zoom;
 dx=dx*v+(x-view.clientWidth/2)*(1-v);
 dy=dy*v+(y-view.clientHeight/2)*(1-v);
 zoom=n;layout();
}
function homeCamera(){
 zoom=1;dx=dy=0;layout();
}
let drag=null,suppress=false;
view.onpointerdown=e=>{
 if(shop||e.button!==0)return;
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
view.addEventListener('click',e=>{if(suppress){suppress=false;e.stopImmediatePropagation()}},true);
view.addEventListener('wheel',e=>{
 if(shop)return;
 e.preventDefault();
 if(e.ctrlKey||e.metaKey||e.deltaMode||Math.abs(e.deltaY)>=60)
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
const locations=[
 [674,450,289,175,'shop','上川总店'],[1166,199,320,170,'market','上川市场'],
 [1198,691,215,167,'order:2','上川站'],[319,763,250,150,'order:1','街心公园'],
 [327,292,278,214,'dress','衣柜'],[129,580,135,97,'branch:1','公园店'],
 [1398,500,190,144,'branch:2','上川路店']
];
function mapPins(){
 let s=locations.map(v=>hit(...v)).join('');
 const narrow=view.clientWidth<620;
 s+=pin(679,390,'shop','shop',esc(g.sign)+(g.stock?'<i>接单</i>':''),'main');
 s+=pin(narrow?1095:1150,narrow?211:170,'market','market','上川市场');
 s+=pin(narrow?402:324,252,'dress','shirt','衣柜');
 s+=pin(narrow?1076:1227,narrow?585:595,'order:2','metro','上川站');
 s+=pin(narrow?420:353,narrow?656:729,'order:1','park','街心公园');
 for(const [i,x,y] of [[1,134,551],[2,1353,424]]){
   const owned=g.shops.includes(i);
   s+=pin(x,y,'branch:'+i,owned?'shop':'',owned?branches[i].name:'＋ 招租',owned?'owned':'rent');
 }
 return s;
}
function enter(next){
 shop=next;
 $('back').src=shop?'kitchen.png':'shangchuan.png';
 $('back').alt=shop?'上川店后厨':'深圳宝安上川街区';
 if(!shop)homeCamera();
 layout();update();
}
// The route uses real street corners of the illustrated map. One worker per session.
const route=[[1161,331],[1083,373],[1008,441],[932,508],[799,583],[738,612],[828,590],[924,553],[1017,519],[1108,604],[1161,659],[1088,617],[1017,519],[924,553],[828,590],[738,612],[799,583],[932,508],[1008,441],[1083,373],[1161,331]];
const pos=[0,5,10,6];
let people=[],signature='',timer=0,paused=false;
function peopleForMap(){
 const all=threads.filter(t=>running(t)||pending(t)||(t.state==='recent'&&feed.now-t.seen<120));
 if(!all.length)all.push(threads[0]||null);
 return all.slice(0,14).map((t,i)=>{
  const job=action(t)?.stop??1, char=g.crew[engine(t)];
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
   const posts=[[609,558],[835,542],[915,571]];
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
window.setSleeping=value=>{paused=value;document.body.classList.toggle('sleep',value);animate()};
document.addEventListener('visibilitychange',()=>window.setSleeping(document.hidden));

// A delivery is dispatched by an actual sale. It never awards extra income.
function deliver(destination){
 if(reduce)return;
 if(shop)enter(false);
 const rider=document.createElement('div');
 rider.className='actor';
 rider.style.cssText='width:5%;pointer-events:none;z-index:40';
 rider.innerHTML='<span class="shadow"></span>'+art({...staff[2],hat:5,suit:2,color:1},48,'tray');
 scene.append(rider);
 const stops=destination===1?[[852,588],[700,666],[633,693],[564,658],[504,724],[422,762]]:
   [[853,590],[937,550],[1024,522],[1121,569],[1142,645],[1172,711]];
 const trip=rider.animate(stops.map(([x,y])=>({left:x/15.36+'%',top:y/10.24+'%'})),
  {duration:g.staff.includes(2)?2400:3800,easing:'ease-in-out',fill:'forwards'});
 trip.onfinish=()=>rider.remove();
}
