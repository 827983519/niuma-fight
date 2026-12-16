'use strict';
const bridge=window.webkit?.messageHandlers?.line;
const post=(cmd,value='')=>bridge?.postMessage({cmd,value});
const storage='niuma.rift.2';
let g,ready=false,hasSave=true,compact=false,asleep=false;
let feed={ok:false,turns:[],windows:null},threads=[],targets=[],detailKey='',draft;
let stack=[],clockTimer,toastTimer,battleTimer,fast=false;
function say(text){
 clearTimeout(toastTimer);
 (panel.open?panel:$('game')).append($('toast'));
 $('toast').textContent=text;$('toast').hidden=false;
 toastTimer=setTimeout(()=>$('toast').hidden=true,2600);
}
function save(){
 if(!ready||!hasSave)return;
 try{
  const data=JSON.stringify(g);
  if(bridge){
   if(data.length>=1024*1024)throw Error('size');
   post('save',data);
  }else localStorage.setItem(storage,data);
 }catch{hasSave=false;say('无法写入存档，本次进度仅临时保留')}
}
function drawPanel(reset=false){
 const entry=stack.at(-1);
 if(!entry)return;
 const [page,arg,extra]=entry;
 if(page==='dress'&&$('nickname')&&!reset)draft.name=$('nickname').value;
 const [title,content]=playPanel(page,arg,extra);
 const body=$('body'),scroll=body.scrollTop;
 const focus=body.contains(document.activeElement)?document.activeElement.dataset.do:null;
 html($('heading'),title);
 html(body,content);
 $('back').hidden=stack.length<2;
 if(!panel.open)panel.showModal();
 const preview=body.querySelector('.figure');
 if(preview){
  const who=page==='camp'?NF.atCamp(g,Number(arg))?.who:Number(arg);
  const t=NF.posted(g,who),leg=t&&NF.leg(t,g.at);
  const pose=page==='dress'?'idle':leg?.loaded?'carry':leg?.phase==='collect'?'collect':NF.away(g,who)?'travel':'idle';
  Crew.previewPose(preview,page==='dress'?draft:g.team[who],pose,who,t?.site);
 }
 if(!reset&&focus)Array.from(body.querySelectorAll('button')).find(b=>b.dataset.do===focus)?.focus({preventScroll:true});
 body.scrollTop=reset?0:scroll;
}
function openPanel(page,arg='',extra=''){
 const at=stack.findIndex(([p,a,e])=>p===page&&a===arg&&e===extra);
 if(at>=0)stack.length=at;else if(stack.length>=10)stack.shift();
 stack.push([page,arg,extra]);
 drawPanel(true);
}
function closePanel(){
 stack=[];
 if(panel.open)panel.close();
 Crew.animate();
 if(panel.contains($('toast')))$('game').append($('toast'));
}
function back(){stack.pop();if(stack.length)drawPanel(true);else closePanel()}
panel.addEventListener('cancel',e=>{e.preventDefault();back()});
panel.addEventListener('click',e=>{
 if(e.target!==panel)return;
 const r=panel.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();
});
function refresh(){
 if(!ready||asleep||document.hidden)return;
 if(!g.fight)paint();
 if(panel.open&&stack.at(-1)?.[0]!=='dress')drawPanel();
}
function advanceCity(){
 const before=g.gathers.map(t=>({...t}));
 const changed=NF.advance(g,Date.now());
 if(!asleep&&!document.hidden&&!panel.open&&!g.fight&&!g.report){
  const deliveries=before.filter(t=>!t.recall&&t.end<=g.at);
  if(deliveries.length)say(deliveries.map(t=>NF.providers[t.who]+' 回城  '+(t.gold?'+'+t.gold+' 金币  ':'')+'+'+t.mat+' 建材').join(' · '));
 }
 return changed;
}
function tick(){
 if(!ready)return;
 if(advanceCity())save();
 refresh();
}
function wake(){
 clearInterval(clockTimer);
 const paused=asleep||document.hidden;
 document.body.classList.toggle('sleep',paused);
 if(!ready)return;
 if(!paused){tick();clockTimer=setInterval(tick,1000)}else Crew.animate();
 scheduleTurn();
}
window.addEventListener('pagehide',save);
document.addEventListener('visibilitychange',wake);
window.setSleeping=v=>{asleep=v;wake()};
window.setCompact=v=>{compact=v;homeMap()};
window.startNative=(raw,mini)=>{
 if(ready)return;
 try{g=NF.restore(raw)}catch{
  g=NF.fresh();hasSave=false;say('原存档异常，临时试玩不会覆盖它');
 }
 ready=true;
 window.setCompact(mini);
 // WebKit can report a hidden document during launch. Prepare its first
 // frame once, even if the next animation is deferred until the window shows.
 if(asleep||document.hidden){advanceCity();paint()}
 wake();save();
 if(g.fight||g.report)drawBattle();
};
window.receive=data=>{
 if(!ready)return;
 const dirty=advanceCity();
 feed=data;
 threads=data.ok?NF.latest(feed):[];
 const r=NF.receive(g,feed);
 if(dirty||r.changed)save();
 if(!asleep&&r.gain>0&&g.total!==r.delta&&!panel.open&&!g.fight)say('鹏城核心  +'+r.gain+' 算力  ·  '+fmt(r.delta)+' TOK');
 if(g.fight&&r.gain)drawBattle();
 refresh();
};
window.copiedConfig=()=>say('已复制接入配置');
window.openFailed=()=>say('请切回 Codex 查看该会话');

function scheduleTurn(){
 clearTimeout(battleTimer);
 if(!g.fight||asleep||document.hidden)return;
 battleTimer=setTimeout(()=>{
  NF.advance(g,Date.now());
  NF.turn(g);
  save();drawBattle();scheduleTurn();
 },fast?450:2000);
}
function drawBattle(){
 const el=$('battle'),b=g.fight,r=g.report;
 el.hidden=!b&&!r;
 for(const id of ['view','top','mode','live','lens','advisor','trip','dock'])$(id).inert=!el.hidden;
 if(el.hidden){html(el,'');return}
 const k=NF.landmarks[g.driver],chief=g.team[g.chief];
 const side=(name,n,max,c='')=>'<div class="side"><b>'+name+'</b>'+meter(n,max,c)+'<small>'+fmt(n)+' / '+fmt(max)+'</small></div>';
 if(b){
  const paid=b.charge<4,need=NF.compute(g);
  const label=NF.skills[g.driver]+(paid?' · 2 算力':' · 免费释放');
  html(el,`<div class="arena">
    <div class="round">${sub('withdraw','撤回')}<b>${NF.stages[b.index][0]} · ${b.turn} / 25</b>${sub('fast',fast?'恢复原速':'加速')}</div>
    <div class="bars">${side('深圳 · '+NF.catalog[k][0],b.hp,b.max)}${side(b.name,b.foe,b.health,'enemy')}</div>
    <div class="duel ${b.used===b.turn?'pulse':''}"><div class="ally">${V.mark(k)}</div>
     <div class="exchange">VS</div><div class="foe">${V.foe(b.index)}</div></div>
    <div class="command">${art(chief,58,'field')}<span><b>${esc(chief.name)} · ${need} 算力</b>
     <small>${paid?'再过 '+(4-b.charge)+' 轮可免费觉醒':'地标已充能，点击觉醒'}</small>${meter(b.charge,4)}</span>
     ${primary('burst',label,(paid&&need<2)||b.used===b.turn)}</div></div>`);
 }else{
  const unlock={1:'风车村恢复通车，西郊地块开放。',4:'收到上海信号。东方明珠蓝图和东郊地块已解锁。',9:'收到浦东回信，十个关卡全部通过！'};
  const msg=r.first?'首通奖励　'+costText(r)+'。'+(unlock[r.index]||''):r.win?'本关首通奖励已领取。':'可以升级城墙、医院和地标，或在充能满时释放觉醒技。';
  html(el,`<div class="result">${V.mark(k)}<h2>${r.win?'守住了 · ':'暂时撤回 · '}${NF.stages[r.index][0]}</h2>
   <p>${r.turn} 轮交锋。${msg}</p>
   ${split(sub('return','回到主城'),primary('again',!r.win?'再战一次':g.stage===10?'查看回信':'下一关'))}</div>`);
 }
}
function dispatch(action){
 if(!ready||!action)return;
 const [cmd,a='',b='']=action.split(':'),i=Number(a);
 if(advanceCity())save();
 switch(cmd){
 case 'close':closePanel();return;
 case 'back':back();return;
 case 'size':
  if(bridge)post('size');
  else if(document.fullscreenElement)document.exitFullscreen();
  else document.documentElement.requestFullscreen?.();
  return;
 case 'step':demoStep((g.step||0)+1);return;
 case 'in':zoomAt(1.22);return;
 case 'out':zoomAt(1/1.22);return;
 case 'home':homeMap();return;
 case 'city':case 'atlas':closePanel();mapMode(cmd==='atlas');return;
 case 'plot':
  if(!NF.lv(g,'wall'))openPanel('place','wall');else openPanel(cmd,a);return;
 case 'manage':
  if(!NF.online(g)){g.auto=!g.auto;NF.governor(g);say(g.auto?'AI 将在城墙建成后恢复电、水、粮':'已停止托管，已开工项目继续施工')}
  break;
 case 'buildNow':
  if(NF.build(g,a,Number(b))){closePanel();if(atlas)mapMode(false);say(NF.catalog[a][0]+' 开工')}
  else say(NF.blocked(g,a,Number(b)));
  break;
 case 'rush':
  if(NF.accelerate(g,a)){NF.governor(g);closePanel();say(NF.catalog[a][0]+' 已完工')}
  break;
 case 'over':if(NF.overclock(g))say('全城超频已启动');break;
 case 'locate':
  Crew.show(i);closePanel();mapMode(g.trip?.chief===i);return;
 case 'collect':{
  const site=Number(b);
  if(!NF.gather(g,i,site,Crew.origin(i))){say('将领或采集点正在忙');break}
  Crew.show(i);closePanel();if(atlas)mapMode(false);else homeMap();
  say(NF.providers[i]+' · '+g.team[i].name+' 出城前往'+NF.camps[site].name);
  break;
 }
 case 'autoGather':{
  const t=NF.posted(g,i);
  if(t&&!t.recall)t.repeat=!t.repeat;
  break;
 }
 case 'recall':
  if(NF.recall(g,i)){closePanel();mapMode(false);say(g.team[i].name+' 正原路返回，本次不带物资')}
  break;
 case 'send':if(NF.journey(g,i,false)){closePanel();say(NF.journeys[i][0]+' 出发')};break;
 case 'repeat':if(g.trip)g.trip.repeat=!g.trip.repeat;break;
 case 'cancelTrip':if(g.trip){g.trip=null;NF.note(g,'远征队已提前返回，本轮没有收益')}break;
 case 'attune':if(NF.lv(g,NF.landmarks[i]))g.driver=i;break;
 case 'fight':
  if(NF.begin(g,i,g.driver)){fast=false;closePanel();drawBattle();scheduleTurn()}
  break;
 case 'burst':
  if(g.fight&&NF.burst(g,g.fight.charge<4)){drawBattle();if(!g.fight)scheduleTurn()}
  break;
 case 'fast':fast=!fast;drawBattle();scheduleTurn();return;
 case 'withdraw':case 'return':case 'again':{
  const next=g.report?.win?g.stage:g.report?.index;
  g.fight=null;g.report=null;drawBattle();scheduleTurn();mapMode(cmd==='again');
  if(cmd==='again')openPanel(next>=10?'stages':'stage',String(next));
  break;
 }
 case 'chief':g.chief=i;say(g.team[i].name+' 已任命为主将');break;
 case 'dress':draft={...g.team[i]};openPanel(cmd,a);return;
 case 'pick':draft[a]=a==='face'?b:Number(b);drawPanel();return;
 case 'wear':
  draft.name=$('nickname').value.trim()||g.team[i].name;
  for(const key of ['name','face','suit','hat','color','skin'])g.team[i][key]=draft[key];
  back();say('形象已保存');break;
 case 'worker':
  if(threads[i]){detailKey=turnId(threads[i]);openPanel('detail',a)}return;
 case 'detail':detailKey=turnId(targets[i]);openPanel(cmd,a);return;
 case 'open':{
  const t=feed.turns.find(t=>turnId(t)===detailKey);
  if(t)post('open',t.parent||t.thread);return;
 }
 case 'copy':post('hookConfig',NF.providers[i]);return;
 default:openPanel(cmd,a,b);return;
 }
 save();refresh();
}
document.addEventListener('click',e=>{
 const target=e.target.closest('button[data-do]');
 if(target&&!target.disabled)dispatch(target.dataset.do);
});
function demoStep(step){
 if(bridge)return;
 g.step=step;
 const now=Math.floor(Date.now()/1000);
 const turns=['Codex','Gemini','Codex'].map((source,i)=>({
  thread:'preview-'+i,id:'demo',child:i===2,role:'绘图',source,project:['深圳新城','河谷计划'][i],
  state:i===2&&step%3===2?'done':'running',tokens:[16700,6200,4150][i]+step*5400,
  start:Math.floor(g.created/1000),seen:now,events:[{stop:(step+i)%3,name:['读取文件','执行测试','更新地图'][(step+i)%3],at:now}]
 }));
 window.receive({ok:true,now,day:now-now%86400,windows:2,turns});
}
mount();
if(!bridge){
 let raw;
 try{raw=localStorage.getItem(storage)}catch{hasSave=false}
 window.startNative(raw,false);demoStep(g.step||0);
}
