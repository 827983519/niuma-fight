'use strict';
const skyIcon=t=>t.weather==='阵雨'?'rain':t.light==='night'?'moon':t.weather==='多云'?'cloud':'sun';
const pace=t=>t.busy?'忙碌时段':t.rush?'通勤高峰':phases[t.light];
function renderMail(){
 const letter=g.city.letter;
 $('mail').classList.toggle('waiting',!!letter);
 setHTML($('mail'),art('letter',24)+'<span>街坊来信</span>'+(letter?'<b>'+stories[letter.id].title+'</b>':'<small data-mail-time></small>'));
}
function bar(n,max){
 return '<div class="bar track"><i style="width:'+Math.min(100,n*100/max)+'%"></i></div>';
}
const links=(...ops)=>'<div class="split">'+ops.map(([op,name])=>button(op,name,'sub')).join('')+'</div>';
function streetPanel(m){
 const time=cityTime(),c=g.city;
 if(page==='inbox'){
  const letter=c.letter;
  let body='';
  if(letter){
   const s=stories[letter.id];
   const desc=offers(g).map((v,i)=>{
    const missing=v.count-g.stock;
    const text=missing>0?'还差 '+missing+' 份':v.count?'用 '+v.count+' 份'+(v.income?' · +¥'+fmt(v.income):'')+' · 声望 +'+v.rep:'不消耗库存';
    return button('reply:'+letter.serial+':'+i,'<b>'+v.name+'</b><small>'+text+'</small>','response',missing>0);
   }).join('');
   body='<section class="postcard">'+title('宝安 · 第 '+letter.serial+' 封',letter.why)+
    '<div class="row">'+art({...defaultCrew()[letter.id%9],hat:letter.id%3},56)+
    '<div><h2>'+s.title+'</h2><small>'+s.from+'</small></div></div><p>'+s.body+'</p></section>'+
    title('回个话吧','库存 '+fmt(g.stock)+' 份')+'<div class="responses">'+desc+'</div>';
  }else{
   body=row(art('letter',44),'下一封来信 · <span data-mail-time></span>','平时等 3 分钟，有任务时等 2 分钟，忙碌时等 90 秒。每口新锅再提前 30 秒，两封信至少间隔 45 秒。');
  }
  const open=c.rep>=CONTRACT_REP;
  const details=open?'每轮自动接单结束后，库存够 20 份就多送 10 份，收入 '+dollars(10*(15+bonus(g)))+'。已送 '+fmt(c.deliveries*10)+' 份。'+(!g.auto?'自动接单已暂停。':''):'攒够 '+CONTRACT_REP+' 点声望，就能给工业区长期供餐。';
  m('街坊来信',body+'<hr>'+title('工业区 · 长期供餐','街坊声望 '+c.rep)+(open?'':bar(c.rep,CONTRACT_REP))+
   '<p class="muted">'+details+'</p>'+(open?button('contract',c.contract?'暂停长期供餐':'签约供餐',c.contract?'sub':'primary'):'')+
   links(['news','牛马日报'],['orders','接单设置']));
 }else if(page==='news'){
  const d=g.daily,day=new Date(d.day*86400000);
  const crew=g.careers.map((p,i)=>({i,shifts:p.shifts-d.crew[i][0],done:p.done-d.crew[i][1],tokens:p.tokens-d.crew[i][2]}))
    .filter(v=>v.shifts||v.done||v.tokens).sort((a,b)=>b.tokens-a.tokens||b.shifts-a.shifts);
  const report=crew.map(v=>row(art(g.crew[v.i],38),esc(g.crew[v.i].name)+' · '+sources[v.i],
   '出勤 '+v.shifts+' 次 · 收工 '+v.done+' 次 · '+fmt(v.tokens)+' TOK 入账',button('career:'+v.i,'成长','sub small'))).join('');
  m('牛马日报',title((day.getUTCMonth()+1)+' 月 '+day.getUTCDate()+' 日 · 上川',pace(time))+
   row(art(skyIcon(time),42),phases[time.light]+' · '+time.weather,'深圳时间。天气是游戏模拟，每 20 分钟更新。'+(time.busy?'本机任务繁忙，来信更快。':''))+
   stat([[dollars(g.earn-d.earn),'今日收入'],[fmt(g.sold-d.sold),'售出份数'],['+'+(c.rep-d.rep),'声望']])+
   title('今日出勤',fmt(g.total-d.total)+' TOK 入账')+(report||'<p class="hint">今天还没有新的工作记录，街坊生意照常。</p>')+
   '<small>按深圳时间零点换日，统计启用日报后当天入账的变化。补算收入记在重新开店当天。</small>'+
   links(['inbox','街坊来信'],['partners','合伙人']));
 }else if(page==='partners'){
  const list=g.careers.map((p,i)=>({p,i})).sort((a,b)=>Number(b.i===g.lead)-Number(a.i===g.lead)||xp(b.p)-xp(a.p));
  m('合伙人成长',title('选一位店长带班','任命和换班免费')+
   '<p class="hint">出勤后就能当店长，带班特长持续生效。Lv.2 可选专长路线，Lv.3 解锁簕杜鹃帽。</p>'+
   list.map(({p,i})=>button('career:'+i,art(g.crew[i],44)+'<span class="stack"><b>'+esc(g.crew[i].name)+' · '+sources[i]+'</b><small>'+talents[i][0]+' · '+(p.shifts?'出勤 '+fmt(p.shifts)+' 次':'还未出勤')+'</small></span><span class="tag '+(p.shifts?'':'idle')+'">'+(i===g.lead?'店长 ':'')+'Lv.'+level(p)+'</span> ›','slot wide')).join('')+
   button('sources','合伙人与接入','sub'));
 }else{
  const i=arg,p=g.careers[i],a=g.crew[i],lv=level(p),next=milestones[lv];
  const [job,quote,,skill,n,unit]=talents[i];
  const choices=['备餐 · 每锅 +2 份','揽客 · 团餐每份 +¥3'].map((s,k)=>button('train:'+(k+1),s,'choice '+(p.track===k+1?'selected':''),lv<2)).join('');
  m(sources[i]+' · 成长手册',
    '<section class="postcard">'+row(art(a,66),esc(a.name)+' · '+job,'“'+quote+'”')+
    title('Lv.'+lv+' '+titles[lv-1],fmt(xp(p))+(next?' / '+next:'')+' 经验')+bar(xp(p),next||xp(p))+'</section>'+
    stat([[fmt(p.shifts),'出勤'],[fmt(p.done),'收工']])+
    '<small>每次出勤 +3，明确收工再 +3。累计新增 '+fmt(p.tokens)+' TOK，每满 5 万 +1。Codex 按轮计，其余按当天会话计。</small>'+
    title('店长特长',g.lead===i?'带班中':'任命后生效')+
    '<p>'+skill+' '+n*strength(p)+' '+unit+'。Lv.4 和 Lv.5 各再提升一次。</p>'+
    button('appoint:'+i,g.lead===i?'正在带班':p.shifts?'任命为店长':'首次出勤后可任命','primary',!p.shifts||g.lead===i)+
    title('Lv.2 · 专长路线','仅当店长时生效，可切换')+'<div class="split">'+choices+'</div>'+
    button('bloom:'+i,art({...a,hat:6},38)+(lv<3?'Lv.3 解锁簕杜鹃帽':a.hat===6?'摘下簕杜鹃帽':'戴上簕杜鹃帽'),'choice',lv<3)+
    links(['partners','全部合伙人'],['dress:'+i,'换装']));
 }
}

// Paths follow the paths and plazas on the illustrated map. Only small sprites
// are animated, in their own coordinates, with no animation loop on the JS side.
const walks=[
 [[260,518],[442,491],[544,497],[620,547],[708,595],[665,751],[488,875]],
 [[1345,334],[1150,361],[1008,408],[957,460],[946,499],[1070,509],[1188,542]],
 [[1257,792],[1088,857],[969,914],[868,938],[740,869],[640,792],[500,853]],
 [[285,304],[374,352],[492,412],[592,465],[563,532],[447,508],[296,555]],
 [[1281,826],[1217,856],[1174,815],[1132,733],[1037,734],[893,720],[774,757]],
 [[186,737],[253,699],[300,561],[400,511],[534,490],[628,538],[700,602]]
];
let ambient=[],streetKey='';
function pauseStreet(){
 const stop=paused||document.hidden||panel.open||full||shop;
 for(const a of ambient){
  if(stop&&a.playState!=='paused')a.pause();
  if(!stop&&a.playState==='paused')a.play();
 }
}
function renderTraffic(count){
 ambient.forEach(a=>a.cancel());ambient=[];
 const parent=$('passers');parent.replaceChildren();
 const locals=defaultCrew();
 for(let i=0;i<count;i++){
  const [x,y]=walks[i][0],width=44;
  const walker=document.createElement('div');
  walker.className='pedestrian';
  walker.style.cssText=xy(x,y)+'width:'+width/15.36+'%';
  walker.innerHTML=art({...locals[(i+4)%9],suit:1+i%3,hat:i===1?5:0});
  parent.append(walker);
  const frames=walks[i].map(([u,v])=>({transform:'translate('+(u-x)*100/width+'%,'+(v-y)*100/width+'%)'}));
  ambient.push(walker.animate(frames,{duration:21500+i*1400,delay:-7300-i*8300,iterations:Infinity,direction:'alternate'}));
 }
}
function paintStreet(t){
 const timeKey=[t.light,t.weather,t.busy,t.rush,shop].join();
 if(timeKey!==streetKey){
  streetKey=timeKey;
  $('scene').dataset.light=shop?'day':t.light;
  $('scene').dataset.sky=shop?'晴':t.weather;
  const rain=t.weather==='阵雨'&&!shop&&!reduce;
  $('rain').hidden=!rain;
  if(rain&&!$('rain').childElementCount){
   $('rain').innerHTML=Array.from({length:32},(_,i)=>'<i style="left:'+(i*37%105)+'%;top:'+(i*53%102-5)+'%;animation-delay:-'+(i*.07)+'s"></i>').join('');
  }
  const bulbs=[[474,285],[493,282],[557,269],[479,319],[555,343],[928,338],[1018,348],[755,498],[1001,651],[1285,153],[1397,209],[291,824]];
  setHTML($('lighting'),t.light==='day'||shop?'':bulbs.map(([x,y])=>'<i style="'+xy(x,y)+'"></i>').join(''));
  const n=(t.light==='night'?1:2)+(t.rush?2:0)+(t.busy?2:0);
  renderTraffic(shop||reduce?0:n);
 }
 pauseStreet();
}
