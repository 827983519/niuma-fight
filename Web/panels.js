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
function playPanel(page,arg,extra){
 const s=NF.stats(g),k=arg,i=Number(arg),lev=NF.lv(g,k),idle=!NF.online(g);
 const ready=NF.compute(g),[target,tip]=NF.advice(g);
 switch(page){
 case 'brief':
  return ['深圳 · 城市总览',
   hint('周一早高峰，深圳忽然出现在一片云海。对岸是魔法王国，外部电网与物流全部中断。全市公告：今日正常上班。')+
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
 case 'trip':{
  const t=g.trip;
  return ['定时远征',row(art(g.team[t?.chief??g.chief],55,'field'),esc(g.team[t?.chief??g.chief].name)+' · 领队','已完成 '+g.rounds+' 次远征，收益自动入账')+
   (t?h(NF.journeys[t.index][0]+' · '+duration(t.end-g.at))+meter(t.duration-(t.end-g.at),t.duration)+
   hint('每次带回 '+costText(t))+
   sub('repeat',t.repeat?'关闭自动重复':'开启自动重复')+sub('cancelTrip','提前召回 · 本轮无收益'):
   (idle?hint('先完成四项应急工程。')+sub('build','前往建设'):'')+
    NF.journeys.map(([name,min,coins,mat],n)=>row(icon('trip'),name+' · '+duration(min*60000*(g.chief===7?.8:1)),
    '基础收益 '+coins+' 金币 · '+mat+' 建材',btn('send:'+n,'出发','mini',idle))).join('')+
    '<small>出发后可开启自动重复。每个已通关关卡增加 8% 收益。远征可在离线时完成，不影响本机任务和主动征战。</small>')];
 }
 case 'stages':{
  const message=g.stage===10?hint('“这里是上海浦东新区。东方明珠已完成第一次觉醒。深圳，收到请回答。”')+sub('place:pearl','查看东方明珠'):
    idle?hint('电、水、粮恢复后，地标才能觉醒出征。')+primary('build','优先恢复城市'):'';
  return ['云海征战 · '+g.stage+' / 10',message+NF.stages.map(([name,enemy],i)=>row(icon('atlas'),(i+1)+' · '+name,enemy,btn('stage:'+i,i<g.stage?'回顾':i===g.stage?'挑战':'未抵达','mini',i>g.stage))).join('')];
 }
 case 'stage':{
  const [name,enemy,hp,atk]=NF.stages[i];
  return ['第 '+(i+1)+' 关 · '+name,row('<span class="stamp">'+V.foe(i)+'</span>',enemy,'耐久 '+hp+' · 每轮消耗 '+atk+' 城市耐久')+
    statsBox([['我方耐久',s.hp],['每轮输出',s.atk],['主将',esc(g.team[g.chief].name)]])+
    h('选择觉醒地标')+NF.landmarks.map((type,n)=>!NF.lv(g,type)?'':btn('attune:'+n,stamp(type)+'<span>'+NF.catalog[type][0]+'<small>'+NF.skills[n]+'</small></span>'+(g.driver===n?'✓':''),'choose '+(g.driver===n?'selected':''))).join('')+
    hint('每 2 秒交锋一轮，每 4 轮可免费释放觉醒技。最多 25 轮，失败无损失。'+(i<g.stage?'已领取首通奖励。':'首通获得 '+(200+i*75)+' 金币、'+(155+i*65)+' 建材。'))+
    (idle?primary('build','恢复城市后出征'):primary('fight:'+i,'出征 · '+NF.skills[g.driver]))+sub('stages','全部关卡')];
 }
 case 'team':case 'person':case 'dress':return teamPanel(page,i);
 case 'tasks':case 'detail':case 'sources':case 'setup':return feedPanel(page,i);
 default:return ['NIUMA FIGHT · 都市异界',
   hint('整座深圳跌入异界，你的电脑是与原世界的连接。中央晶体是鹏城 AI 的算力核心。')+
   row(icon('wall'),'生存与重建','点下方城墙开工，再恢复电力、净水和粮食。可把后三项交给 AI。点空地选址，点建筑升级。')+
   row(icon('core'),'连接真实工作','每 1 万已记录 Token 生成 1 算力。运行中的主任务与子助手加速施工。核心按城市状态提供建议，不会调用模型。')+
   row(icon('trip'),'远征与地标觉醒','远征自动产出。征战需要主动发起，完成第 2、5 关可接入新地块，第 5 关还可解锁东方明珠。')+
   '<small>拖动地图平移，滚轮缩放。⌘P 切换悬浮窗，关窗后从菜单栏恢复。桌面使用本机只读记录，浏览器独立模拟试玩。</small>'+
   split(sub('sources','接入管理'),primary('core','AI 核心'))];
 }
}
function teamPanel(page,i){
 const crew=g.team,p=crew[i],a=draft;
 if(page==='team')return ['城市将领',hint('将领平时参与城市生产，出征时可担任主将。出勤、收工、算力和远征都能积累经验。')+
  crew.map((v,n)=>btn('person:'+n,art(v,50)+'<span>'+esc(v.name)+' · '+NF.providers[n]+'<small>'+NF.roles[n]+' · Lv.'+NF.rank(v)+' · '+NF.traits[n]+'</small></span>'+(g.chief===n?'主将':'›'),'choose '+(g.chief===n?'selected':''))).join('')+
  sub('sources','设置本地接入')];
 if(page==='dress'){
  const choices=(key,items)=>'<div class="choices">'+items.map((name,n)=>btn('pick:'+key+':'+n,art({...a,[key]:n},37)+name,'option '+(a[key]===n?'selected':''))).join('')+'</div>';
  return ['将领形象 · '+NF.providers[i],'<div class="row">'+art(a,76)+'<input id="nickname" value="'+esc(a.name)+'" maxlength="8" aria-label="将领名字"></div>'+
   '<div class="choices">'+['林','雨','华叔','阿美','芳姨','小夏'].map((name,n)=>{
     const f=['lin','yu','bo','mei','fang','xia'][n];
     return btn('pick:face:'+f,art({...a,face:f},40)+name,'option '+(a.face===f?'selected':''));
   }).join('')+'</div>'+
   choices('suit',['工装','正装','帽衫','条纹'])+choices('hat',['无','眼镜','星星','白帽','醒狮','棒球','花帽'])+
   choices('color',['翠绿','赤橙','蓝','紫','金'])+choices('skin',['肤色一','肤色二','肤色三','肤色四'])+primary('wear:'+i,'保存形象')];
 }
 const rank=NF.rank(p);
 return [NF.providers[i]+' · '+NF.roles[i],row(art(p,68),esc(p.name)+' · Lv.'+rank,'主将效果　'+NF.traits[i])+
  statsBox([['出勤',fmt(p.shifts)],['收工',fmt(p.done)],['经验',fmt(NF.xp(p))]])+
  meter(NF.xp(p),6*rank*rank)+hint(fmt(p.tokens)+' TOK 已入账。出勤和明确收工各 +3 经验，每 5 万 Token +1，远征归来 +2。主将每级增加 2 点城市输出。')+
  primary('chief:'+i,g.chief===i?'担任主将中':'任命为主将',g.chief===i)+split(sub('dress:'+i,'换装与改名'),sub('tasks','工作记录'))];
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
