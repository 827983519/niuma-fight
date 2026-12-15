'use strict';
const sub=(a,t)=>btn(a,t,'sub');
const primary=(a,t,off=false)=>btn(a,t,'primary',off);
const row=(icon,title,text,button='')=>`<div class="row">${icon}<span><b>${title}</b><small>${text}</small></span>${button}</div>`;
const split=(...items)=>'<div class="split">'+items.join('')+'</div>';
const hint=t=>'<p class="hint">'+t+'</p>';
const h=t=>'<h3>'+t+'</h3>';
const statsBox=items=>'<div class="stats">'+items.map(([label,x])=>`<span><small>${label}</small><strong>${x}</strong></span>`).join('')+'</div>';
const stamp=k=>'<span class="stamp">'+(k==='wall'?icon('wall'):V.tile(k))+'</span>';
const costText=c=>fmt(c.gold)+' 金币 · '+fmt(c.mat)+' 建材';
const groupLink=(k,at='')=>'place:'+k+':'+at;
function buildingCard(k,i){
 const level=NF.lv(g,k),j=NF.job(g,k),c=NF.price(g,k);
 return row(stamp(k),NF.catalog[k][0]+(level?' · Lv.'+level:''),
  j?'施工中 · '+duration(j.left/NF.stats(g).speed):level===10?'已满级':costText(c),
  sub(groupLink(k,i),j?'查看':level?'升级':'选址'));
}
function plan(){
 return NF.lifelines.map((k,i)=>`<div class="${NF.lv(g,k)?'done':''}">${NF.lv(g,k)?'✓ ':''}${['城墙','供电','净水','粮食'][i]}</div>`).join('');
}
const intro=()=>'<div class="plan">'+plan()+'</div>';
const governorBtn=()=>NF.online(g)?'':sub('manage',g.auto?'停止 AI 托管':'托管电、水、粮建设');
const supplyText='电力、净水和粮食每级各支持 20 万居民。保障人口按三项中最低的容量和住宅容量计算。';
const dispatches=[
 '村长把求援信绑在信鸽腿上。信鸽径直飞进了地铁站，站务员刚把信送到。',
 '公路尽头的红灯已经亮了半小时。赶车人以为这是禁行咒，谁也没敢告诉他，磨坊后面还有只暮翼龙。',
 '园林工人带着卷尺进了森林。最高的蘑菇比住宅小区的住宅楼还高两层。',
 '幼龙把测绘无人机叼回了巢。最后一帧航拍画面里，三只小龙正围着镜头孵蛋。',
 '考古队在古城门上找到了一块和鹏城 AI 核心同频的晶石。石门已经沉睡了七百年。',
 '地铁广播里忽然响起一句“下一站，陆家嘴”。值班员反复听了三遍，信号来自遗迹深处。',
 '白石城的使者骑了三天马来送国书。鹏城的回信搭第一班公交，午饭前就到了。',
 '雪谷的法师靠冰晶保存食物。深圳的冷链司机一开车厢，他们就挤过来找藏在里面的法阵。',
 '王座上的霜灵认定供暖站偷走了冬天。工程师带上了一张热泵原理图，想和它谈谈。',
 '赤曜古龙从裂隙中醒来。河谷所有钟楼同时鸣响，深圳的地标也收到了来自上海的同步信号。'
];
const loot=t=>(t.gold?'+'+t.gold+' 金币 · ':'')+'+'+t.mat+' 建材';
function campChoices(who){
 return h('城外采集')+NF.camps.map((c,j)=>{
  const t=NF.atCamp(g,j),choose=who===undefined||!!t;
  const yieldInfo=who===undefined?c:NF.supply(g,who,j);
  return row(icon(j?'gold':'mat'),c.name+' · '+duration(t?t.end-g.at:c.duration),
   t?NF.providers[t.who]+' · '+Crew.status(t):loot(yieldInfo)+(yieldInfo.active?' · 已加成 50%':''),
   btn(choose?'camp:'+j:'collect:'+who+':'+j,choose?t?'查看':'选人':'派遣',choose?'mini':'primary'));
 }).join('');
}
function campPanel(j){
 const c=NF.camps[j],t=NF.atCamp(g,j);
 if(!t)return [c.name+' · 派遣采集',
  hint('往返共 '+duration(c.duration)+'。出发时对应 Agent 有任务运行，本趟物资增加 50%。不消耗算力。')+
  g.team.map((v,i)=>{
   const busy=NF.away(g,i),gain=NF.supply(g,i,j);
   return row(art(v,40),NF.providers[i]+' · '+esc(v.name),busy?'已外派':loot(gain)+(gain.active?' · 已加成 50%':''),
    btn('collect:'+i+':'+j,busy?'外派中':'派遣',gain.active&&!busy?'primary':'mini',busy));
  }).join('')];
 const i=t.who,remaining=t.end-g.at;
 return [c.name+' · '+Crew.status(t),
  row(Crew.preview,NF.providers[i]+' · '+esc(g.team[i].name),duration(remaining)+' 后回城'+
    (t.recall?' · 已召回':'<br>'+loot(t)+(t.active?' · 已加成 50%':'')))+
  meter(c.duration-remaining,c.duration)+
  primary('city','回主城看现场')+
  (t.recall?'':sub('autoGather:'+i,t.repeat?'停止连续采集':'开启连续采集')+
   (NF.leg(t,g.at).phase==='back'?'':sub('recall:'+i,'提前召回 · 本趟无收益'))+
   hint('物资在回城时入库。连续采集会在每次出发时重新计算加成。'))];
}
function playPanel(page,arg,extra){
 const s=NF.stats(g),k=arg,i=Number(arg),lev=NF.lv(g,k),idle=!NF.online(g);
 const ready=NF.compute(g),[target,tip]=NF.advice(g);
 switch(page){
 case 'brief':
  return ['深圳 · 城市总览',
   hint('周一早高峰，深圳突然出现在白石河谷。一名公交司机开到终点站，看见了麦田和一座还在转的风车。电网、供水和物流全部中断。全市公告，今日正常上班。')+
   intro()+statsBox([['保障人口',s.served+' 万'],['住宅容量',s.cap+' 万'],['战力',fmt(s.score)]])+
   row(icon('gold'),'每分钟 +'+s.gold+' 金币','库存 '+fmt(g.gold)+' · 恢复生活和建设城区')+
   row(icon('mat'),'每分钟 +'+s.mat+' 建材','库存 '+fmt(g.mat)+' · 工业园和巡逻队供给')+
   row(icon('wall'),g.storm?'下一次异兽潮 · '+duration(g.storm-g.at):'城墙尚未合拢','已抵御 '+g.storms+' 次。自动处理，不会拆掉已有建筑。')+
   hint(supplyText+' 无人值守最多结算 8 小时。')+split(sub('log','城市简报'),primary('build','建设城市'))];
 case 'core':{
  const left=g.total%NF.UNIT,boost=g.over>g.at;
  const share=g.team.map((p,i)=>({p,i})).filter(v=>v.p.shifts).sort((a,b)=>b.p.tokens-a.p.tokens);
  return ['鹏城 · 城市 AI 核心',
   row('<span class="ai-gem">'+V.core(g.workers)+'</span>',boost?'全城超频 · '+duration(g.over-g.at):idle?'备用电源运行中':'核心在线',tip)+
   statsBox([['可用算力',fmt(ready)],['累计消耗',fmt(g.spent)],['工程速度',s.speed.toFixed(2)+' ×']])+
   h(fmt(left)+' / 10,000 TOK'+(bridge?'':' · 模拟'))+meter(left,NF.UNIT)+
   '<small>累计 '+fmt(g.total)+' TOK。每满 1 万生成 1 点算力。首次连接计入当天可读记录，重复读取不重复发放。</small>'+
   primary('over',boost?'超频进行中':!NF.lv(g,'power')?'恢复供电后可超频':'全城超频 · 10 算力',!NF.lv(g,'power')||ready<10||boost)+
   '<small>金币、建材和施工速度翻倍，持续 '+(g.chief===8?'15':'10')+' 分钟。也可用于工程赶工和地标觉醒。仅扣游戏内算力。</small>'+
   governorBtn()+(idle?hint('托管会在城墙建成后依次消耗金币和建材，选择空地恢复电、水、粮。完成后自动停止。'):'')+
   h('来自原世界的连接')+share.map(({p,i})=>row(art(p),NF.providers[i],fmt(p.tokens)+' TOK 入账 · '+p.shifts+' 次出勤')).join('')+
   split(sub('sources','接入设置'),sub('tasks','查看本机实况'))];
 }
 case 'build':case 'plot':{
  const land=page==='plot'?i:NF.empty(g);
  const missing=NF.districts.concat(g.stage>=5?['pearl']:[]).filter(type=>!NF.lv(g,type)&&!NF.job(g,type));
  const more=page==='plot'?'':h('已接入城区')+['wall',...g.plots.filter(Boolean)].filter(type=>NF.lv(g,type)&&!NF.job(g,type)).map(type=>buildingCard(type)).join('');
  return [page==='plot'?'地块 '+(i+1)+' · 选择建筑':'城市建设',
    intro()+hint('鹏城 AI　'+tip)+
    (idle?primary(NF.lifelines.includes(target)?groupLink(target,land):'core','去'+NF.catalog[target][0]):'')+
    (g.jobs.length?h('在建工程 · '+g.jobs.length+'/'+s.slots)+g.jobs.map(j=>buildingCard(j.kind)).join(''):'')+
    (missing.length?h(land>=0?'可建项目 · 地块 '+(land+1):'通过更多关卡解锁地块')+
    missing.filter(type=>!idle||NF.lifelines.includes(type)).map(type=>buildingCard(type,land)).join(''):'')+more+
    (idle?sub('core','设置 AI 托管'):'')];
 }
 case 'place':{
  if(!NF.catalog[k])return ['建设',sub('build','查看工程')];
  const [name,description]=NF.catalog[k],land=(extra==null||extra==='')?NF.empty(g):Number(extra);
  const j=NF.job(g,k),c=NF.price(g,k),reason=NF.blocked(g,k,land),n=NF.landmarks.indexOf(k);
  let body=(k==='wall'&&!lev&&!j?hint('鹏城 AI　深圳全城穿越，电网和物流中断。备用电源还能维持核心运作。异兽正在靠近，先把居民区围起来。'):'')+
    row(stamp(k),name+(lev?' · Lv.'+lev:''),description)+
    statsBox([['金币',fmt(g.gold)],['建材',fmt(g.mat)],['算力',fmt(ready)]]);
  if(j){
   const need=NF.accelCost(j);
   body+=h('预计 '+duration(j.left/s.speed)+' 后完工')+meter(j.time-j.left,j.time)+
    primary('rush:'+k,'立即完工 · '+need+' 算力',ready<need)+
    '<small>每 1 点算力抵 15 秒标准工时。当前施工速度 '+s.speed.toFixed(2)+' ×。</small>';
  }else if(lev<10){
   body+=h(lev?'升级至 Lv.'+(lev+1):k==='wall'?'第一项应急工程':'选址 · '+(land>=0?'地块 '+(land+1):'暂无空地'))+
    hint(costText(c)+' · 预计 '+duration(c.time/s.speed))+
    primary('buildNow:'+k+':'+land,reason||(lev?'确认升级':'立即开工'),!!reason);
   if(k==='wall')body+=hint((g.storm?'下一波还有 '+duration(g.storm-g.at):'城墙合拢 90 秒后异兽抵达')+'。此后每 15 分钟自动巡防，城墙等级越高，带回的建材越多。');
   if(NF.lifelines.includes(k)&&k!=='wall')body+='<small>'+supplyText+'</small>';
  }else body+=hint('建筑已满级');
  if(idle)body+=intro()+governorBtn();
  if(n>=0&&lev)body+=btn('attune:'+n,'觉醒形态 · '+NF.skills[n]+(g.driver===n?'　已选':'　设为出征地标'),'sub',g.driver===n);
  return [name,body+split(sub('build','全部工程'),sub('core','AI 核心'))];
 }
 case 'log':
  return ['城市简报',row(icon('city'),'都市异界 · 深圳','穿越后第 '+(1+Math.floor((g.at-g.created)/86400000))+' 天 · 自动巡防 '+g.storms+' 次')+
   g.history.map(([t,text])=>`<div class="log"><small>${time(t)}</small><span>${esc(text)}</span></div>`).join('')];
 case 'wild':{
  const near=g.storm&&g.storm-g.at<=60000;
  return ['城外动静',row(icon('wall'),!g.storm?'城外发现异兽':near?'异兽潮接近 · '+duration(g.storm-g.at):'城外巡防中','已抵御 '+g.storms+' 波异兽潮')+
   row('<span class="stamp">'+V.foe(0)+'</span>','棘背兽',near?'兽群离开了裂隙，沿土路向城门逼近。':'麦秆一片片倒下。领头的棘背兽突然停下，身后的两头也压低了身子。它们在看城门。')+
   row('<span class="stamp">'+V.foe(1)+'</span>','暮翼龙','高架列车的车窗上掠过一道黑影。村民说，平时它只在裂隙附近盘旋。')+
   hint(g.storm?'环城墙会自动处理兽潮。离开电脑也不会损失建筑。':'先合拢城墙。异兽潮抵达时，巡逻队会自动接手。')+
   split(sub('log','巡防记录'),primary('place:wall',g.storm?'查看城墙':'修建环城墙'))];
 }
 case 'station':{
  const driver={face:'bo',suit:1,color:2,hat:5,skin:0};
  const message=g.stage>=2?'“早班车今天多停一站。村长把站牌钉在磨坊前的橡树上，叮嘱我赶集日加一班。”':
   NF.lv(g,'power')?'“红绿灯刚通电，穿盔甲的骑士在路口等了三轮。他问我，得念什么咒语才能让它变绿？”':
   '“我跑这条线十几年了。今天一开车门，上来个戴尖帽的精灵，问我这趟到不到王都。”';
  return ['深圳公交 · 城门总站',row(art(driver,55),'早班司机陈师傅',g.stage>=2?'临时线路 · 城门总站 ⇄ 风车村':'终点站外出现了一条陌生的路')+
   hint(message)+split(sub('atlas','查看沿途地图'),primary('village','去风车村看看'))];
 }
 case 'village':{
  const message=[
   '“昨天路那头还是橡树林。今天多了一座玻璃城，还有不用马拉的铁车！你们能帮忙赶走麦田里的棘背兽吗？”',
   '“麦田保住了！可暮翼龙还守着磨坊那段路，运粮的马车过不去。”',
   '“你们的电工修好了磨坊。早上第一车面粉已经送进城了，回来时记得捎些水泵零件！”'
  ][Math.min(2,g.stage)];
  const villager={face:'fang',suit:0,color:4,hat:6,skin:1};
  return ['风车村 · 深圳城外',row(art(villager,55),'磨坊主米娅',g.stage>=2?'磨坊小径已通车':'来自麦田的求助')+hint(message)+
   (idle?intro()+primary('build','先恢复城内供应'):g.stage<2?primary('stage:'+g.stage,'前往'+NF.stages[g.stage][0]):'')+
   (g.trip?sub('trip','查看远征 · '+NF.journeys[g.trip.index][0]):idle?'':NF.posted(g,g.chief)?sub('team','主将正在采集 · 更换主将'):btn('send:0','派队往返风车村 · '+(g.chief===7?8:10)+' 分钟',g.stage>=2?'primary':'sub'))+
   split(sub('station','去城门总站'),sub('atlas','查看河谷地图'))];
 }
 case 'camp':return campPanel(i);
 case 'trip':{
  const t=g.trip;
  return ['派遣将领',campChoices()+h('定时远征')+row(art(g.team[t?.chief??g.chief],55,'field'),esc(g.team[t?.chief??g.chief].name)+' · 领队','已完成 '+g.rounds+' 次远征，收益自动入账')+
   (t?h(NF.journeys[t.index][0]+' · '+duration(t.end-g.at))+meter(t.duration-(t.end-g.at),t.duration)+
   hint('每次带回 '+costText(t))+
   sub('repeat',t.repeat?'关闭自动重复':'开启自动重复')+sub('cancelTrip','提前召回 · 本轮无收益'):
   (idle?hint('先完成四项应急工程。')+sub('build','前往建设'):NF.posted(g,g.chief)?sub('team','主将正在采集 · 更换主将'):'')+
    NF.journeys.map(([name,min,coins,mat],n)=>row(icon('trip'),name+' · '+duration(min*60000*(g.chief===7?.8:1)),
    '基础收益 '+coins+' 金币 · '+mat+' 建材',btn('send:'+n,'出发','mini',idle||!!NF.posted(g,g.chief)))).join('')+
    '<small>出发后可开启自动重复。每个已通关关卡增加 8% 收益。远征可在离线时完成，不影响本机任务和主动征战。</small>')];
 }
 case 'stages':{
  const message=g.stage===10?hint('“这里是上海浦东新区。东方明珠已完成第一次觉醒。深圳，收到请回答。”')+sub('place:pearl','查看东方明珠'):
    idle?hint('电、水、粮恢复后，地标才能觉醒出征。')+primary('build','优先恢复城市'):'';
  return ['河谷征战 · '+g.stage+' / 10',message+NF.stages.map(([name,enemy],i)=>row(icon('atlas'),(i+1)+' · '+name,enemy,btn('stage:'+i,i<g.stage?'回顾':i===g.stage?'挑战':'未抵达','mini',i>g.stage))).join('')];
 }
 case 'stage':{
  const [name,enemy,hp,atk]=NF.stages[i];
  return ['第 '+(i+1)+' 关 · '+name,hint(dispatches[i])+row('<span class="stamp">'+V.foe(i)+'</span>',enemy,'耐久 '+hp+' · 每轮消耗 '+atk+' 城市耐久')+
    statsBox([['我方耐久',s.hp],['每轮输出',s.atk],['主将',esc(g.team[g.chief].name)]])+
    h('选择觉醒地标')+NF.landmarks.map((type,n)=>!NF.lv(g,type)?'':btn('attune:'+n,stamp(type)+'<span>'+NF.catalog[type][0]+'<small>'+NF.skills[n]+'</small></span>'+(g.driver===n?'✓':''),'choose '+(g.driver===n?'selected':''))).join('')+
    hint('每 2 秒交锋一轮，每 4 轮可免费释放觉醒技。最多 25 轮，失败无损失。'+(i<g.stage?'已领取首通奖励。':'首通获得 '+(200+i*75)+' 金币、'+(155+i*65)+' 建材。'))+
    (idle?primary('build','恢复城市后出征'):primary('fight:'+i,'出征 · '+NF.skills[g.driver]))+sub('stages','全部关卡')];
 }
 case 'team':case 'person':case 'dress':return teamPanel(page,i);
 case 'tasks':case 'detail':case 'sources':case 'setup':return feedPanel(page,i);
 default:return ['NIUMA FIGHT · 都市异界',
   hint('整座深圳跌入异界，你的电脑是与原世界的连接。三角形的蓝色建筑是鹏城 AI 的算力核心。')+
   row(icon('wall'),'生存与重建','点公路上的城墙标记开工，再恢复电力、净水和粮食。可把后三项交给 AI。点「＋」选址，点城区标记升级。')+
   row(icon('core'),'连接真实工作','每 1 万已记录 Token 生成 1 算力。运行中的主任务与子助手加速施工。核心按城市状态提供建议，不会调用模型。')+
   row(icon('mat'),'出城采集','点击街上的将领，派去林场或矿场。出发时对应 Agent 正在运行，本趟多带回 50% 物资。可同时派两人，分头采集。')+
   row(icon('trip'),'远征与地标觉醒','远征自动产出。征战需要主动发起，完成第 2、5 关可接入新地块，第 5 关还可解锁东方明珠。')+
   '<small>拖动地图平移，滚轮缩放。⌘P 切换悬浮窗，关窗后从菜单栏恢复。桌面使用本机只读记录，浏览器独立模拟试玩。</small>'+
   split(sub('sources','接入管理'),primary('core','AI 核心'))];
 }
}
function teamPanel(page,i){
 const crew=g.team,p=crew[i],a=draft;
 if(page==='team')return ['城市将领',hint('点将领可以派去林场或矿场。对应 Agent 在出发时有任务运行，这一趟多带回 50% 物资。')+
  crew.map((v,n)=>btn('person:'+n,art(v,50)+'<span>'+esc(v.name)+' · '+NF.providers[n]+'<small>'+NF.roles[n]+' · Lv.'+NF.rank(v)+' · '+NF.traits[n]+'</small></span>'+(NF.away(g,n)?'外派中':g.chief===n?'主将':'›'),'choose '+(g.chief===n?'selected':''))).join('')+
  sub('sources','设置本地接入')];
 if(page==='dress'){
  const choices=(key,items)=>'<div class="choices">'+items.map((name,n)=>btn('pick:'+key+':'+n,art({...a,[key]:n},37)+name,'option '+(a[key]===n?'selected':''))).join('')+'</div>';
  return ['将领形象 · '+NF.providers[i],'<div class="row">'+Crew.preview+'<input id="nickname" value="'+esc(a.name)+'" maxlength="8" aria-label="将领名字"></div>'+
   '<div class="choices">'+['林','雨','华叔','阿美','芳姨','小夏'].map((name,n)=>{
     const f=['lin','yu','bo','mei','fang','xia'][n];
     return btn('pick:face:'+f,art({...a,face:f},40)+name,'option '+(a.face===f?'selected':''));
   }).join('')+'</div>'+
   h('服装')+choices('suit',['工装','正装','帽衫','条纹'])+h('徽章')+choices('hat',['无','菱形','星章','三杠','星芒','盾徽','六角'])+
   h('识别色')+choices('color',['翠绿','赤橙','蓝','紫','金'])+h('光影')+choices('skin',['自然','暖光','柔光','硬光'])+primary('wear:'+i,'保存形象')];
 }
 const rank=NF.rank(p),t=NF.posted(g,i);
 const tasks=threads.filter(v=>role(v)===i&&['running','waiting'].includes(v.state));
 const assign=t?primary('camp:'+t.site,NF.camps[t.site].name+' · '+Crew.status(t)+' · '+duration(t.end-g.at)):
  g.trip?.chief===i?primary('trip','正在远征 · '+duration(g.trip.end-g.at)):campChoices(i);
 return [NF.providers[i]+' · '+NF.roles[i],row(Crew.preview,esc(p.name)+' · Lv.'+rank,
    '主将效果　'+NF.traits[i]+'<br>'+fmt(p.tokens)+' TOK · 采集 '+(p.loads||0)+' 趟',sub('dress:'+i,'换装'))+
  assign+sub('locate:'+i,g.trip?.chief===i?'去河谷看远征':'在主城查看人物')+
  (tasks.length?h((bridge?'本机':'模拟')+'任务 · '+tasks.length)+tasks.map(v=>
    btn('worker:'+threads.indexOf(v),icon('tasks')+'<span>'+esc(actionName(v))+'<small>'+esc(stateOf(v))+' · '+tok(v)+' TOK</small></span>›','choose')).join(''):'')+
  statsBox([['出勤',fmt(p.shifts)],['收工',fmt(p.done)],['经验',fmt(NF.xp(p))]])+
  meter(NF.xp(p),6*rank*rank)+hint('出勤和明确收工各 +3 经验，每 5 万 Token 或每 10 趟采集 +1，远征归来 +2。主将每级增加 2 点城市输出。')+
  split(primary('chief:'+i,g.chief===i?'担任主将中':'任命为主将',g.chief===i),sub('tasks','工作记录'))];
}
function feedPanel(page,i){
 const src=NF.providers[i];
 if(page==='sources')return ['本机接入',NF.providers.map((name,n)=>{
  const found=threads.filter(t=>role(t)===n).length;
  return row(art(g.team[n]),name,!bridge?'模拟预览':found?found+' 个会话':feed.available?.includes(name)?'发现本机记录':'未发现记录',
   [3,4].includes(n)&&bridge?sub('setup:'+n,'接入'):sub('person:'+n,'将领'));
 }).join('')+hint('只读本机可识别的桌面端、CLI 和插件记录。网页聊天不计入。没有明确 Token 用量时只记出勤。')];
 if(page==='setup')return [src+' · 本地事件接入',
   hint(src==='Trae'?'中国版 ~/.trae-cn/hooks.json 或项目内 .trae/hooks.json':'~/.cursor/hooks.json')+
   '<p>复制后合并到客户端的 Hooks 配置，保留已有规则。应用移动后要更新路径。只记录匿名会话编号、时间、动作类别和状态，不提供可靠用量。删除对应条目可停用。</p>'+
   primary('copy:'+i,'复制 Hooks 配置')];
 if(page==='detail'){
  const t=feed.turns.find(v=>turnId(v)===detailKey);
  if(!t)return ['本轮记录',hint('这条记录已不在本次读取范围内。')];
  return [NF.providers[role(t)]+' · '+esc(actionName(t)),row(art(g.team[role(t)],54),tok(t)+' TOK · '+(names[t.state]||'未知'),time(t.start*1000)+' 开始')+
    (t.note?hint(esc(t.note)):'')+(t.events||[]).slice().reverse().map(e=>`<div class="log"><small>${time(e.at*1000)}</small><span>${esc(e.name)} ${esc(e.file)}</span></div>`).join('')+
    (bridge&&role(t)===0?primary('open','回到 Codex ↗'):'')];
 }
 const runs=threads.filter(t=>t.state==='running'),kids=runs.filter(t=>t.child);
 targets=[...new Map([...threads,...feed.turns].map(t=>[turnId(t),t])).values()];
 return [bridge?'本机实况':'模拟实况',statsBox([['主任务',runs.length-kids.length],['子助手',kids.length],['等你',threads.filter(t=>t.state==='waiting').length],['窗口',feed.windows??'—']])+
   hint('当前桌面可见的 Codex / ChatGPT 窗口与运行会话分别计数。每个运行任务或子助手增加 15% 施工速度，最多 4 个。'+(feed.missing?'部分记录暂时不可读。':''))+
   sub('sources','9 位将领与接入设置')+
   (targets.map((t,n)=>btn('detail:'+n,art(g.team[role(t)],38)+'<span>'+NF.providers[role(t)]+' · '+esc(actionName(t))+'<small>'+time(t.start*1000)+' · '+esc(stateOf(t))+'</small></span><small>'+tok(t)+' TOK ›</small>','choose')).join('')||
   hint(feed.ok?'今天还没有可用记录。':'未连接到本地记录，城市继续自主生产。'))+
   '<small>Codex 按轮计，其余按当日会话合并。显示已知用量，含已记录缓存。只读，不会回复或确认任务。</small>'];
}
