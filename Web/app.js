'use strict';
const bridge=window.webkit?.messageHandlers?.line;
const post=(cmd,value='')=>bridge?.postMessage({cmd,value});
const panel=$('panel'),content=$('contents');
let g=fresh(),ready=false,compact=false,feed={ok:false,turns:[],windows:null},threads=[],page='',arg=0,timeout=0,loaded=false;
let orderExtra='',orderSeq=0,draft,hasSave=true;
const player=t=>g.crew[engine(t)];
const model=t=>t?.source||'Codex';
const clock=t=>new Date(t).toLocaleTimeString('zh-CN',{hour:'2-digit',minute:'2-digit',hour12:false});
const dollars=n=>'¥'+fmt(n);
const storage='niuma.demo.1';
const button=(op,label,style='primary',disabled=false)=>'<button class="'+style+'" data-act="'+op+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const title=(s,text)=>'<div class="between"><h3>'+s+'</h3><small>'+(text||'')+'</small></div>';
const row=(pic,name,text,action='')=>'<div class="slot">'+pic+'<div class="stack"><b>'+name+'</b><p>'+text+'</p></div>'+action+'</div>';
const say=s=>{clearTimeout(timeout);$('toast').textContent=s;$('toast').hidden=false;timeout=setTimeout(()=>$('toast').hidden=true,3200)};
const sum=data=>data.reduce((s,t)=>s+(t.tokens??0),0);
const tok=t=>t?.tokens==null?'未知':fmt(t.tokens);
const active=()=>threads.filter(running);
const counts=()=>{
 const run=active(),children=run.filter(t=>t.child);
 return {main:run.length-children.length,kids:children.length,wait:threads.filter(pending).length};
};
function save(){
 if(!hasSave)return;
 try{
  const data=JSON.stringify(g);
  if(bridge)post('save',data);else localStorage.setItem(storage,data);
 }catch{hasSave=false;say('没有存储权限，本次进度仅保留在窗口中')}
}
function startNative(raw,mini){
 if(raw)try{
  const data=JSON.parse(raw);
  if(data.version!==1||!Array.isArray(data.crew)||!data.paid)throw Error();
  g={...fresh(),...data};
  g.crew=defaultCrew().map((v,i)=>faces[data.crew[i]?.face]?{...v,...data.crew[i]}:v);
  if(!g.gear.includes(5))g.gear.push(5);
 }catch{hasSave=false;say('旧存档读取失败，已暂停写入以保护存档')}
 compact=mini;ready=true;layout();update();
}
window.startNative=startNative;
window.setCompact=v=>{compact=v;homeCamera();update()};
window.copiedConfig=()=>{panel.close();say('配置已复制，请合并到对应客户端的 Hooks 设置')};
window.openFailed=()=>say('无法打开会话，请切回 Codex 查看');
window.receive=data=>{
 if(!ready)return;
 const prev=threads;
 const diff=settle(g,data);
 if(diff.tokens)save();
 feed=data;threads=data.ok?latest(feed):[];
 if(loaded&&feed.ok){
  const req=threads.find(t=>pending(t)&&!prev.some(s=>s.id===t.id&&pending(s)));
  const done=threads.find(t=>t.state==='done'&&prev.some(s=>s.id===t.id&&running(s)));
  if(req)say('有任务等你确认，点左下角看详情');
  else if(done)say(player(done).name+' 收工了 · '+(done.project||model(done)));
  else if(diff.pots&&!panel.open)say('新出 '+diff.pots+' 锅 · '+fmt(diff.pots*yieldPer(g))+' 份饭');
 }
 loaded=loaded||data.ok;
 update();
 if(panel.open&&['tasks','detail','ledger','pot','orders','order','shops'].includes(page))renderPanel(true);
};
function primaryText(t){
 if(!feed.ok)return '实况未连接';
 if(!t)return '暂无任务';
 if(pending(t))return '等你确认';
 if(running(t))return action(t)?.name||'工作中';
 return statusName[t.state]||'未知';
}
function update(){
 const c=counts(),t=threads[0],p=player(t);
 const info=feed.ok?c.main+' 主任务 · '+c.kids+' 子助手 · '+(feed.windows??'—')+' 窗口':'打开账本查看连接状态';
 setHTML($('location'),shop?'‹　返回街区':art('sun',25)+'<b>深圳 · 上川</b><i class="sep optional"></i><small class="optional">'+clock(Date.now())+'</small>');
 $('location').classList.toggle('back',shop);
 setHTML($('wallet'),art('coin',25)+dollars(g.cash)+'<i class="sep"></i>'+art('rice',26)+fmt(g.stock)+' <em>份</em>');
 $('wallet').title='资金、库存与账本';
 const iconPath=compact?'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5':'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5';
 setHTML($('resize'),'<svg viewBox="0 0 24 24"><path d="'+iconPath+'"/></svg>');
 $('resize').title=bridge?(compact?'恢复大地图':'置顶悬浮窗 ⌘P'):'全屏切换';
 $('resize').setAttribute('aria-label',$('resize').title);
 const mode=!bridge?'模拟试玩 · 推进一次 ›':!hasSave?'存档暂停':!feed.ok?'未连接 · 查看原因':feed.missing?'部分记录缺失':'';
 $('mode').hidden=!mode;$('mode').textContent=mode;$('mode').dataset.act=bridge?'help':'step';
 $('signal').classList.toggle('wait',c.wait>0);
 setHTML($('signal'),art(p,48)+( `<div><div class="name"><span class="clip">${esc(p.name)} · ${model(t)}</span><span class="tag ${c.wait?'wait':!c.main&&!c.kids?'idle':''}"><i class="dot"></i><span class="clip">${primaryText(t)}</span></span></div><small class="clip">${info}</small></div><span class="chev">›</span>`));
 $('signal').title='本机任务和子助手 · 状态来自最近记录';
 setHTML($('kettle'),art('heat',31)+`<div><div class="line"><b>卤锅</b><span>${fmt(g.heat)} / 50,000</span></div><div class="bar"><i style="width:${100*g.heat/POT}%"></i></div><small class="line"><span>${t?model(t)+' '+tok(t):'本轮 —'} TOK</span><span class="optional">${yieldPer(g)} 份/锅</span></small></div>`);
 $('kettle').title='本轮 Token · 生产明细';
 setHTML($('nav'),[['shop',shop?'街区':'后厨',shop?'home':'shop'],['shops','分店','metro'],['hire','雇佣','team'],['dress','衣柜','shirt'],['ledger','账本','book']].map(([op,text,k])=>button(op,art(k,32)+text,'')).join(''));
 paintScene();
}
function show(next,index=0){
 page=next;arg=index;
 renderPanel();if(!panel.open)panel.showModal();
 panel.scrollTop=0;
}
function modal(label,html,keep){
 $('title').textContent=label;
 const top=panel.scrollTop,focus=panel.contains(document.activeElement)?document.activeElement.dataset.act:'';
 setHTML(content,html);
 if(keep){
  panel.scrollTop=top;
  if(focus)Array.from(content.querySelectorAll('button')).find(b=>b.dataset.act===focus)?.focus({preventScroll:true});
 }
}
const go=(n,i=0)=>show(n,i);
function stat(items){return '<div class="split">'+items.map(([n,s])=>'<div class="stack slot"><small>'+s+'</small><strong class="big">'+n+'</strong></div>').join('')+'</div>'}
function startOrder(i){orderExtra='';orderSeq=g.tickets[i];show('order',i)}
function renderPanel(keep=false){
 const m=(title,html)=>modal(title,html,keep);
 const cash='<strong class="money">'+dollars(g.cash)+'</strong>';
 const buyBtn=(type,i,cost)=>button('buy-'+type+':'+i,dollars(cost),'primary small',g.cash<cost);

 const c=counts();
 switch(page){
 case 'orders':{
   const list=[0,1,2].map(i=>{
    const t=ticket(g,i);
    return row(art('rice',39),t.name+' · '+t.count+' 份','每份 '+dollars(t.unit)+' · 想加'+t.extra,button('order:'+i,g.stock>=t.count?'接单 +'+dollars(t.value):'缺 '+(t.count-g.stock)+' 份','primary small',g.stock<t.count))
   }).join('');
   m('上川店 · 接单',title('备好 '+fmt(g.stock)+' 份',cash)+list+'<p class="muted">每次出餐后补一张新单。照备注加小菜，每份多赚 5 元。库存不够时，等本机任务产出下一锅。</p><div class="split">'+button('market','学新菜','sub')+button('pot','查看卤锅','sub')+'</div>');break;
 }
 case 'order':{
   const t=ticket(g,arg),enough=g.stock>=t.count;
   const extra=t.extra===orderExtra?t.count*5:0;
   const choose=['卤蛋','酸菜','青菜'].map((s,i)=>button('side:'+i,art(i===0?'egg':i===1?'market':'park',27)+s,'choice '+(s===orderExtra?'selected':''))).join('');
   m(t.name+' · 取餐单',row(art('rice',53),menu[g.recipe].name+' × '+t.count,'每份 '+dollars(t.unit)+' · 备好 '+fmt(g.stock)+' 份')+
   '<p class="hint">“老板，帮我加点'+t.extra+'！”</p>'+title('顺手加份小菜','合口味每份奖 ¥5')+
   '<div class="split">'+choose+'</div><div class="between"><span>本单结算'+(extra?' · 含奖励 '+dollars(extra):'')+'</span><b class="money big">'+dollars(t.value+extra)+'</b></div>'+
   '<div class="split">'+button('orders','换一单','sub')+(enough?button('serve','打包出餐'):button('pot','还缺 '+(t.count-g.stock)+' 份 ›'))+'</div>');break;
 }
 case 'pot':{
   const next=POT-g.heat;
   m('卤锅 · 生产明细',row(art('heat',47),fmt(g.heat)+' / 50,000 TOK','<span class="bar" style="display:block"><i style="width:'+100*g.heat/POT+'%"></i></span>还差 '+fmt(next)+' TOK 出 '+yieldPer(g)+' 份')+
    stat([[fmt(g.potCount),'累计出锅'],[fmt(g.stock),'饭盒库存'],[fmt(g.sold),'累计售出']])+
    '<p class="hint">每 5 万个已记录 Token 自动出一锅，余量保留。首次打开会计入今天的本地记录。游戏不会调用模型，也不会额外消耗 Token。</p>'+
    '<p class="muted">基础 10 份'+(g.staff.includes(0)?' ＋ 师傅 2 份':'')+(g.shops.includes(1)?' ＋ 公园店 3 份':'')+'。'+(automatic(g)?'收银员每锅自动售出 5 份。':'库存可以留到下次卖。')+'</p>'+
    '<div class="split">'+button('tasks','用量来源','sub')+button('orders','接单卖饭')+'</div>');break;
 }
 case 'hire':{
   const s=staff.map((a,i)=>row(art({...a,color:i,hat:i===0?3:0},47),a.name+' · '+a.job,a.desc,
     !g.staff.includes(i)?buyBtn('staff',i,a.price):i===1?button('auto',g.auto?'自动中 · 暂停':'开启自动','sub small'):'<span class="tag">已上岗</span>')).join('');
   m('街坊招聘',title('已雇 '+g.staff.length+' / 3 人',cash)+s+'<small>一次签约，持续生效。合伙人跟随真实任务出勤，街坊负责提高产量和帮你经营。</small>'+button('shops','看看分店','sub'));break;
 }
 case 'market':{
   m('上川市场',title('向街坊师傅学菜',cash)+menu.map((v,i)=>row(art(i===0?'rice':i===1?'market':'egg',39),v.name,v.desc,i===g.recipe?'<span class="tag">招牌</span>':i<g.recipe?'已学会':i===g.recipe+1?buyBtn('recipe',i,v.price):'待解锁')).join('')+
   '<small>学会后自动换成新招牌，按当前菜品计算售价。每份利润不叠加。</small>'+button('order:1','接市场团餐'));break;
 }
 case 'shops':case 'branch':{
   const ids=page==='shops'?[0,1,2]:[arg];
   m('店铺经营',title(g.shops.length+' 家店营业中',cash)+ids.map(i=>{
    const b=branches[i];
    return row(art('shop',44),i?b.name:esc(g.sign)+' · 总店',b.desc,
      g.shops.includes(i)?button('order:'+i,'接单 ›','sub small'):buyBtn('shops',i,b.cost));
   }).join('')+'<small>所有分店共享库存和资金。地图上挂牌招租的铺面，签约后会换上店招。</small>'+
    '<div class="split">'+button('rename','改店名','sub')+button('kitchen','进后厨')+'</div>');break;
 }
 case 'rename':
  m('更换地图店招','<input id="sign" maxlength="10" value="'+esc(g.sign)+'" aria-label="店铺名字">'+button('save-sign','保存店名'));break;
 case 'ledger':{
  const hr=g.history.map(([time,s])=>'<div class="between"><small>'+clock(time)+'</small><span>'+esc(s)+'</span></div>').join('');
  m('经营账本',stat([[dollars(g.cash),'可用资金'],[dollars(g.earn),'累计收入']])+title('开局资金 ¥500','游戏币 · 含自动卖饭 '+fmt(g.autoSold)+' 份')+
    row(art('heat',36),fmt(g.total)+' TOK','累计结算 · '+fmt(g.potCount)+' 锅',button('tasks','本机实况','sub small'))+
    '<div class="split">'+button('shops','管理分店')+button('market','市场学菜','sub')+'</div>'+
    '<hr>'+title('最近流水','本机保存')+'<div class="history">'+(hr||'<small>有了第一锅饭，就可以接单了。</small>')+'</div>'+button('help','玩法与数据','sub'));break;
 }
 case 'sources':{
  const list=sources.map((src,i)=>{
   const here=feed.available?.includes(src);
   const own=threads.filter(t=>model(t)===src);
   const label=own.length?own.length+' 个会话':here?'发现本地记录':'未发现记录';
   const type=['桌面端 / CLI','Gemini CLI','Claude Code','IDE 事件','IDE 事件','CLI / VS Code','VS Code 扩展','VS Code 扩展','本机数据库'][i];
   return row(art(g.crew[i],36),src+' · '+esc(g.crew[i].name),type+'　'+(bridge?label:'仅预览'),(i===3||i===4)&&bridge?button('setup:'+i,'接入','sub small'):button('dress:'+i,'换装','sub small'));
  }).join('');
  m('合伙人与接入',list+'<small>仅读取可识别的本机记录。未检测到记录不代表没有安装。网页对话不在读取范围内。无可靠用量时只展示活动。</small>');break;
 }
 case 'setup':{
   const src=sources[arg];
   const target=src==='Trae'?'中国版 ~/.trae-cn/hooks.json 或项目里的 .trae/hooks.json':'~/.cursor/hooks.json';
   m(src+' · 可选接入','<p>点击复制后，在 '+src+' 的 Hooks 设置中合并配置。请保留已有的规则。</p><p class="hint">'+target+'</p><p>配置会在任务和工具事件发生时调用本机应用。只保存匿名会话编号、时间、动作类别和状态，不发送请求或审批操作。移动应用后请更新路径。</p><small>这些事件不含可靠 Token 用量，只展示工作状态。移除对应条目即可停止同步。</small>'+button('copy-config:'+arg,'复制 Hooks 配置'));break;
 }
 case 'dress':dressPanel(m);break;
 case 'tasks':case 'detail':taskPanel(m);break;
 case 'help':{
   m('牛马开饭 · 上川篇','<p class="hint">'+(!bridge?'浏览器试玩使用模拟任务和独立存档。打开 Mac 应用才能查看本机实况。':!feed.ok?'本地记录暂时不可读。请确认本机 Codex 有会话记录，客户端数据库格式可能已变化。':'本机只读连接。仅使用可识别的本地记录，未识别的用量保持未知。')+'</p>'+
    row(art('shop',36),'从红屋顶的猪脚饭店开始','点地图上的店招进后厨，点接单出餐。滚轮或触控板缩放，放大后拖动。定位键回总店。')+
    row(art('team',36),'合伙人跟着任务上班','最近一次查阅去市场，编辑回店，测试到出餐点。子助手戴小厨师帽。点左下工牌看进度。')+
    row(art('heat',36),'本地用量是灶火','5 万 Token 做 10 份饭。聘请街坊、学新菜、开分店提高产量和收入。没有离线惩罚。')+
    '<p class="muted">角色和游戏币只在本机保存。⌘P 切换置顶小窗，关窗后可从菜单栏恢复，⌘Q 退出。</p>'+
    button('sources','合伙人与接入','sub')+button('tasks','查看工作记录'));break;
 }
 }
}
function dressPanel(m){
 const ap=draft,staffName=esc(ap.name);
 const f=Object.keys(faces).map((face,i)=>button('face:'+i,art({...ap,face},35)+faces[face],'choice '+(face===ap.face?'selected':''))).join('');
 const h=gear.map((hat,i)=>button('hat:'+i,art({...ap,hat:i},36)+(g.gear.includes(i)?hat.name:dollars(hat.cost)),'choice '+(i===ap.hat?'selected':''))).join('');
 const cost=g.gear.includes(ap.hat)?0:gear[ap.hat].cost;
 m('合伙人衣柜','<select id="closet" aria-label="合伙人">'+sources.map((s,i)=>'<option value="'+i+'" '+(arg===i?'selected':'')+'>'+s+' · '+esc(g.crew[i].name)+'</option>').join('')+'</select>'+
  '<div class="slot">'+art(ap,82)+'<div class="stack"><input id="nickname" maxlength="8" value="'+staffName+'" aria-label="合伙人昵称"><small>形象随时换，保留工作记录。</small></div></div>'+
  title('选择形象',dollars(g.cash))+'<div class="choices hangers">'+f+'</div>'+title('头饰','购买后全员都能用')+
  '<div class="choices hangers">'+h+'</div>'+title('肤色')+'<div class="choices">'+skinTones.map((s,i)=>button('skin:'+i,'<i class="swatch" title="肤色 '+(i+1)+'" style="background:'+s+'"></i>','choice '+(i===ap.skin?'selected':''))).join('')+'</div>'+
  title('穿衣风格')+'<div class="split">'+clothes.map((v,i)=>button('suit:'+i,v,'choice '+(i===ap.suit?'selected':''))).join('')+'</div>'+
  title('工装颜色')+'<div class="choices">'+colors.map((s,i)=>button('color:'+i,'<i class="swatch" title="工装 '+(i+1)+'" style="background:'+s+'"></i>','choice '+(i===ap.color?'selected':''))).join('')+'</div>'+
  button('wear',cost?'买下'+gear[ap.hat].name+'并换装 · '+dollars(cost):'保存穿搭','primary',g.cash<cost));
}
let targets=[];
const taskLabel=t=>t.child?'子助手 · '+(t.nick||t.role||t.thread.slice(-4)):(t.project||model(t));
function taskPanel(m){
 const c=counts();
 if(page==='detail'){
   const t=feed.turns.find(x=>x.thread+'/'+x.id===arg);
   if(!t){m('本轮记录',button('tasks','返回任务列表'));return}
   const items=t.events.slice().reverse().map(e=>'<div class="between"><small>'+clock(e.at*1000)+'</small><span>'+esc(e.name)+(e.file?' · '+esc(e.file):'')+'</span></div>').join('');
   const children=feed.turns.filter(x=>x.child&&(x.root===t.id||x.parent===t.thread&&x.start>=t.start&&x.start<=(t.end||feed.now)));
   const ct=!t.child&&children.length?'<p class="muted">关联子助手 '+children.length+' 轮，独立用量 '+fmt(sum(children))+' TOK</p>':'';
   m(model(t)+' · '+taskLabel(t),row(art(player(t),45),tok(t)+' TOK · '+statusName[t.state],clock(t.start*1000)+' 开始 · '+t.thread.slice(-6)+' / '+t.id.slice(-5))+ct+
     (t.note?'<p class="hint">'+esc(t.note)+'</p>':'')+title('最近记录')+'<div class="history">'+(items||'<small>暂无可识别的动作。</small>')+'</div><div class="split">'+button('tasks','全部任务','sub')+
     (bridge&&model(t)==='Codex'?button('open','回到 Codex ↗'):'')+'</div>');
   return;
 }
 const seen=new Set(),rest=[];
 for(const t of [...threads,...feed.turns]){
  const id=t.thread+'/'+t.id;
  if(!seen.has(id)){rest.push(t);seen.add(id)}
 }
 targets=rest.map(t=>t.thread+'/'+t.id);
 const rows=rest.map((t,i)=>{
   const last=action(t);
   return button('detail:'+i,art(player(t),36)+'<span class="stack"><span class="rowname">'+model(t)+' · '+esc(taskLabel(t))+'</span><small>'+clock(t.start*1000)+'　'+statusName[t.state]+(last?' · '+esc(last.name):'')+'</small></span><span style="text-align:right">'+tok(t)+'<br><small>TOK ›</small></span>','slot wide');
 }).join('');
 m(bridge?'本机实况':'模拟工作记录',stat([[feed.ok?c.main:'—','主任务'],[feed.ok?c.kids:'—','子助手'],[feed.ok?c.wait:'—','等你'],[feed.windows??'—','可见窗口']])+
  '<small>窗口只统计当前桌面的 ChatGPT / Codex 主窗口。运行数按活跃会话统计，两者可以不同。</small>'+
  button('sources','合伙人与接入 ›','sub')+title('本日及跨日任务',fmt(sum(feed.turns))+' TOK 已知')+
  '<p class="muted">用量含缓存输入。Codex 按轮显示，其他来源按当日会话合并。仅有明确请求才标为等你。'+(feed.missing?'部分记录暂时无法读取。':'')+'</p>'+
  (rows||'<p class="hint">'+(feed.ok?'今天暂无可读取的会话。':'本地记录连接中或不可用。')+'</p>')+
  '<small>Gemini 仅支持本地 CLI 记录，不读取浏览器。游戏不代替你回复或批准操作。</small>');
}
function changed(msg,stay=false){
 save();update();
 if(stay)renderPanel();else{panel.close();if(msg)say(msg)}
}
function dispatch(code){
 const [op,s]=code.split(':'),i=Number(s)||0;
 if(op.startsWith('buy-')){
  const type=op.slice(4);
  if(buy(g,type,i))changed('',true);
  return;
 }
 switch(op){
  case 'close':panel.close();break;
  case 'copy-config':post('hookConfig',sources[i]);break;
  case 'location':if(shop)enter(false);else homeCamera();break;
  case 'shop':enter(!shop);break;
  case 'kitchen':panel.close();enter(true);break;
  case 'size':if(bridge)post('size');else if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.();break;
  case 'step':demoStep();break;
  case 'in':zoomBy(1.25);break;
  case 'center':homeCamera();break;
  case 'out':zoomBy(.8);break;
  case 'order':startOrder(i);break;
  case 'person':{
    const t=threads.find(t=>t.thread===people[i]?.id);
    if(t)go('detail',t.thread+'/'+t.id);else go('tasks');
    break;
  }
  case 'detail':go('detail',targets[i]);break;
  case 'side':orderExtra=['卤蛋','酸菜','青菜'][i];renderPanel(true);break;
  case 'serve':{
   const result=complete(g,arg,orderSeq,orderExtra);
   if(result){
     changed('出餐成功　+'+dollars(result)+'　·　库存 '+fmt(g.stock)+' 份');
     if(arg>0)deliver(arg);
   }
   break;
  }
  case 'auto':g.auto=!g.auto;changed('',true);break;
  case 'open':{
    const t=feed.turns.find(x=>x.thread+'/'+x.id===arg);
    if(t){panel.close();post('open',t.parent||t.thread)}
    break;
  }
  case 'dress':{const target=s==null?engine(threads[0]):i;draft={...g.crew[target]};go(op,target)};break;
  case 'skin':case 'suit':case 'face':case 'color':case 'hat':
   draft.name=$('nickname').value;draft[op]=op==='face'?Object.keys(faces)[i]:i;renderPanel(true);break;
  case 'wear':{
   draft.name=$('nickname').value.trim()||g.crew[arg].name;
   if(!g.gear.includes(draft.hat)&&!buy(g,'gear',draft.hat))break;
   g.crew[arg]={...draft};changed(draft.name+' 换上了新装');break;
  }
  case 'save-sign':g.sign=$('sign').value.trim()||g.sign;changed('店招已更新');break;
  default:go(op,i);
 }
}
document.addEventListener('change',e=>{if(e.target.id==='closet')dispatch('dress:'+e.target.value)});
document.addEventListener('click',e=>{
 const b=e.target.closest('button');
 if(b&&!b.disabled&&b.dataset.act)dispatch(b.dataset.act);
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!panel.open&&shop)enter(false);
 if(!panel.open&&e.key==='?')go('help');
});
panel.addEventListener('click',e=>{
 if(e.target!==panel)return;
 const r=panel.getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)panel.close();
});
panel.addEventListener('close',()=>{animate()});
// Browser-only fixture. Native initialization never loads it, even if SQLite is unavailable.
function demoStep(step=(g.step||0)+1){
 if(bridge)return;
 g.step=step;
 const now=Math.floor(Date.now()/1000);
 const test=(id,tokens,stop,state,source,child=false)=>({
  id,thread:id,start:now-45,seen:now,child,state,source,tokens,project:source==='Gemini'?'菜单设计':'小店项目',
  events:[{stop,name:['查看文件','编辑文件','运行测试','准备交付'][stop],at:now-2}]
 });
 const turns=[test('demo1',62400+step*35000,step%3,step%5===2?'waiting':'running','Codex'),
 test('demo2',36720+step*29000,0,'running','Gemini')];
 if(step>0)turns.push({...test('demo3',step*16000,2,step%5===4?'done':'running','Codex',true),root:'demo1'});
 window.receive({ok:true,windows:2,now,day:0,turns});save();
}
if(!bridge){
 let raw='';try{raw=localStorage.getItem(storage)}catch{}
 startNative(raw,false);demoStep(g.step||0);
}
