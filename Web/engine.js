// NIUMA FIGHT • all economy and progression paths run locally, without a model API.
'use strict';
const NF=(()=>{
const providers=['Codex','Gemini','Claude','Trae','Cursor','Copilot','Cline','Roo Code','OpenCode'];
const roles=['总工程师','远征领队','首席研究员','工业部长','规划师','民政官','医疗主管','勘探员','能源主管'];
const traits=['施工速度 +25%','远征收益 +25%','觉醒技威力 +35%','建材 +30%','建设费用 −15%','金币 +30%','城市耐久 +25%','远征时间 −20%','超频持续时间 +50%'];
const UNIT=10000,MIN=60000,MAX_IDLE=480*MIN;
const catalog={
 wall:['环城墙','先用预制构件封闭缺口，再逐级加固。每级增加 85 耐久。',90,75,10],
 power:['分布式电站','恢复孤网供电。每级保障 20 万人，城市输出 +5。',80,55,15],
 water:['净水厂','恢复饮用水。每级保障 20 万人，城市耐久 +35。',65,45,18],
 food:['垂直农场','恢复本地粮食供应。每级保障 20 万人，金币 +5/分。',65,40,18],
 mill:['工业园','加工回收材料。每级建材 +15/分，城市输出 +7。',140,90,35],
 home:['住宅小区','安置居民。每级增加 12 万人居住容量，提升经济与耐久。',110,85,30],
 mall:['商业中心','恢复城市贸易。每级金币 +24/分，远征收益 +5%。',150,90,45],
 lab:['科技园','解析异界法则。每级缩短施工时间，城市输出 +9。',180,130,55],
 hospital:['中心医院','恢复急救服务。每级城市耐久 +95，每轮恢复 4 点。',155,115,40],
 tower:['平安金融中心','觉醒为天穹塔，聚合能量。每级输出 +7。',180,135,45],
 wheel:['欢乐港湾摩天轮','觉醒为时空轮盘，额外恢复城市耐久。每级输出 +4。',165,125,45],
 civic:['市民中心','觉醒为机械鹏鸟，提升共鸣强度。每级耐久 +60。',170,120,45],
 pearl:['东方明珠','由浦东发来的共鸣蓝图。三颗球舱同时觉醒，每级输出 +10。',310,235,75]
};
const lifelines=['wall','power','water','food'];
const landmarks=['tower','wheel','civic','pearl'];
const skills=['天穹共振','时空回旋','鹏翼展开','三珠共鸣'];
const districts=['power','water','food','mill','home','mall','lab','hospital'];
const stages=[
 ['风车村麦田','棘背兽',580,36,0],['磨坊小径','暮翼龙',860,45,0],
 ['巨蕈之森','古林树灵',1160,56,1],['青藤深处','青藤飞龙',1460,68,1],
 ['遗迹回声','星门守灵',1900,81,2],['断联的信号','紫晶兽',2300,99,2],
 ['白石之都','山谷飞龙',2770,114,3],['冰晶峡谷','霜灵',3190,131,4],
 ['永冻王座','极地冰龙',3710,149,4],['裂隙之巅','赤曜古龙',4420,170,5]
];
const journeys=[['风车村往返',10,110,90],['巨蕈林寻路',30,370,280],['石门遗迹调查',120,1580,1180],['雪谷勘察',480,6700,5100]];
// Short trips run independently of the regional expedition. A provider has one
// physical character, even with several concurrent sessions and child tasks.
const camps=[
 {name:'城南林场',tag:'林场',job:'收集木料',duration:36000,gold:0,mat:10},
 {name:'东郊矿场',tag:'矿场',job:'分拣矿石',duration:42000,gold:12,mat:4}
];
const travel=12000;
const posted=(g,who)=>g.gathers.find(t=>t.who===who);
const atCamp=(g,site)=>g.gathers.find(t=>t.site===site);
const away=(g,who)=>g.trip?.chief===who||!!posted(g,who);
function supply(g,who,site){
 const active=g.until>g.at&&!!(g.running&(1<<who)),rate=active?1.5:1;
 const {gold,mat}=camps[site];
 return {active,gold:gold*rate,mat:mat*rate};
}
function gather(g,who,site,origin){
 if(!Number.isInteger(who)||!g.team[who]||!Number.isInteger(site)||!camps[site]||away(g,who)||atCamp(g,site))return false;
 const c=camps[site];
 g.gathers.push({who,site,origin,end:g.at+c.duration,repeat:false,...supply(g,who,site)});
 note(g,providers[who]+' · '+g.team[who].name+' 前往'+c.name);
 return true;
}
// Position, carried cargo and payment are derived from a single return time.
// Returning early retraces the part of the road already travelled.
function leg(t,now){
 const remaining=Math.max(0,t.end-now),elapsed=camps[t.site].duration-remaining;
 if(t.recall||remaining<=travel)return {phase:'back',p:Math.min(1,remaining/travel),loaded:!t.recall};
 if(elapsed<travel)return {phase:'out',p:Math.max(0,elapsed/travel)};
 return {phase:'collect',p:1};
}
function recall(g,who){
 const t=posted(g,who);
 if(!t||t.recall||leg(t,g.at).phase==='back')return false;
 t.end=g.at+Math.max(1,Math.round(leg(t,g.at).p*travel));
 t.recall=true;t.repeat=false;
 return true;
}
function deliver(g,t){
 const p=g.team[t.who],c=camps[t.site],title=providers[t.who]+' · '+p.name;
 if(t.recall)note(g,title+' 已从'+c.name+'召回，未领取物资');
 else{
  g.gold+=t.gold;g.mat+=t.mat;p.loads=(p.loads||0)+1;
  note(g,title+' 从'+c.name+'交货 · '+(t.gold?'+'+t.gold+' 金币 / ':'')+'+'+t.mat+' 建材');
  if(t.repeat){
   t.end+=c.duration;
   Object.assign(t,supply(g,t.who,t.site));
   return;
  }
 }
 g.gathers.splice(g.gathers.indexOf(t),1);
}
const initialCrew=()=>providers.map((src,i)=>({
 name:['阿码','双双','老柯','阿田','小夏','芳姐','阿诚','小陆','阿本'][i],
 face:['lin','yu','bo','mei','xia','fang','lin','xia','yu'][i],
 suit:[2,1,1,3,1,3,2,1,2][i],skin:[0,3,1,0,2,1,2,3,0][i],
 color:[2,3,0,1,2,4,1,0,3][i],hat:[1,2,0,5,0,0,5,0,1][i],
 shifts:0,done:0,tokens:0,runs:0
}));
function fresh(now=Date.now()){
 return {version:2,created:now,at:now,gold:880,mat:635,total:0,spent:0,paid:{},
  levels:{home:1,tower:1,wheel:1,civic:1},plots:['tower','wheel','civic','home','','','','','','','',''],
  jobs:[],team:initialCrew(),chief:0,driver:0,stage:0,trip:null,rounds:0,gathers:[],running:0,
  fight:null,report:null,auto:false,over:0,workers:0,until:0,storm:0,storms:0,
  history:[[now,'深圳出现在白石河谷。市区的公路尽头接上了一条通往风车村的土路。外部电网与物流中断。']]};
}
function restore(raw,now=Date.now()){
 if(!raw)return fresh(now);
 const d=JSON.parse(raw);
 if(d?.version!==2||!Array.isArray(d.plots)||d.plots.length!==12||!d.paid||!d.levels||
   !Array.isArray(d.team)||d.team.length!==providers.length||!d.team[d.chief]||
   !Number.isSafeInteger(d.at)||!Array.isArray(d.history)||!Array.isArray(d.jobs)||
   d.jobs.some(j=>!catalog[j.kind]||!Number.isFinite(j.left)||j.left<=0)||
   d.trip&&(!Number.isSafeInteger(d.trip.end)||!Number.isFinite(d.trip.duration)||d.trip.duration<=0)||
   ![d.gold,d.mat,d.total,d.spent,d.stage,d.storm].every(Number.isFinite))throw Error('save');
 d.gathers??=[];
 d.running??=0;
 if(!Array.isArray(d.gathers)||d.gathers.length>camps.length||d.gathers.some(t=>
  !Number.isInteger(t?.who)||!d.team[t.who]||!Number.isInteger(t.site)||!camps[t.site]||
  !Number.isSafeInteger(t.end)||t.end<=d.at||t.end-d.at>camps[t.site].duration||
  !Number.isFinite(t.gold)||!Number.isFinite(t.mat)||t.who===d.trip?.chief||
  posted(d,t.who)!==t||atCamp(d,t.site)!==t))throw Error('gathers');
 // Update legacy city reports only. Keep player names and local activity intact.
 for(const item of d.history)if(typeof item?.[1]==='string')item[1]=item[1].replaceAll('上川社区','住宅小区').replaceAll('上川','深圳');
 if(d.fight&&stages[d.fight.index])d.fight.name=stages[d.fight.index][1];
 return d;
}
const lv=(g,k)=>g.levels[k]||0;
const xp=p=>3*(p.shifts+p.done)+Math.floor(p.tokens/50000)+p.runs*2+Math.floor((p.loads||0)/10);
const rank=p=>Math.min(30,1+Math.floor(Math.sqrt(xp(p)/6)));
const compute=g=>Math.floor(g.total/UNIT)-g.spent;
const online=g=>lifelines.every(k=>lv(g,k)>0);
const source=t=>providers.indexOf(t?.source||'Codex');
function note(g,txt){g.history.unshift([g.at,txt]);g.history.length=Math.min(30,g.history.length)}
function latest(feed){
 const m=new Map();
 for(const t of feed.turns)if(!m.has(t.thread)||m.get(t.thread).start<t.start)m.set(t.thread,t);
 const pri={waiting:0,running:1,quiet:2,recent:3};
 return [...m.values()].sort((a,b)=>(pri[a.state]??4)-(pri[b.state]??4)||b.seen-a.seen);
}
// High-water marks are per client/session/turn. Never persist project, prompt or event text.
function receive(g,feed){
 if(!feed.ok){g.running=0;g.workers=0;g.until=0;return {changed:false,delta:0,gain:0}}
 const before=compute(g),total=g.total;
 let changed=false;
 for(const t of feed.turns){
  const i=source(t);
  if(i<0||!t.thread||!t.id)continue;
  const key=JSON.stringify([i,t.thread,t.id]);
  const [last=0,,flags=0]=g.paid[key]||[];
  const value=Number.isSafeInteger(t.tokens)&&t.tokens>=0?t.tokens:0;
  const next=Math.max(last,value),bits=flags|1|(t.state==='done'?2:0);
  if(next===last&&bits===flags)continue;
  const p=g.team[i];
  if(!flags)p.shifts++;
  if((bits&2)&&!(flags&2))p.done++;
  p.tokens+=next-last;g.total+=next-last;
  g.paid[key]=[next,feed.now,bits];changed=true;
 }
 if(changed)for(const [k,v] of Object.entries(g.paid))if(v[1]<feed.day-3*86400)delete g.paid[k];
 const active=latest(feed).filter(t=>t.state==='running'&&source(t)>=0);
 g.workers=active.length;
 g.running=active.reduce((mask,t)=>mask|(1<<source(t)),0);
 g.until=g.at+75000;
 return {changed,delta:g.total-total,gain:compute(g)-before};
}
function stats(g){
 const L=k=>lv(g,k),cap=12*L('home'),served=Math.min(cap,20*L('power'),20*L('water'),20*L('food'));
 const boost=g.at<g.over?2:1;
 const gold=Math.round((12+served+L('mall')*24+L('food')*5)*(g.chief===5?1.3:1)*boost);
 const mat=Math.round((9+L('power')*3+L('mill')*15+Math.floor(served/3))*(g.chief===3?1.3:1)*boost);
 const atk=18+L('power')*5+L('tower')*7+L('wheel')*4+L('pearl')*10+L('lab')*9+L('mill')*7+rank(g.team[g.chief])*2;
 const hp=Math.round((240+L('wall')*85+L('water')*35+L('home')*30+L('civic')*60+L('hospital')*95)*(g.chief===6?1.25:1));
 const speed=(1+(g.chief===0?.25:0)+.08*L('lab')+(g.until>g.at?Math.min(4,g.workers)*.15:0))*boost;
 return {gold,mat,served,cap,atk,hp,speed,score:hp+atk*10,slots:1+Number(L('power')>0)+Number(L('lab')>0)};
}
const openPlot=(g,i)=>Number.isInteger(i)&&i>=0&&i<g.plots.length&&(i<10||g.stage>=(i===10?2:5));
const job=(g,k)=>g.jobs.find(j=>j.kind===k);
const pending=(g,i)=>g.jobs.find(j=>j.plot===i);
const empty=g=>g.plots.findIndex((k,i)=>!k&&!pending(g,i)&&openPlot(g,i));
function price(g,k){
 const [, ,gold,mat,seconds]=catalog[k],n=lv(g,k),scale=(1+n*.65+n*n*.12)*(g.chief===4?.85:1);
 return {gold:Math.ceil(gold*scale),mat:Math.ceil(mat*scale),time:seconds*(1+n)**1.55*1000};
}
function blocked(g,k,i){
 if(!catalog[k])return '未知建筑';
 if(job(g,k))return '正在施工';
 if(lv(g,k)>=10)return '已满级';
 if(k!=='wall'&&!lv(g,'wall'))return '先建环城墙';
 if(!lv(g,k)&&k!=='wall'){
  if(!openPlot(g,i)||g.plots[i]||pending(g,i))return '请选择空地';
  if(k==='pearl'&&g.stage<5)return '通过第 5 关解锁';
  if(!districts.includes(k)&&k!=='pearl')return '仅限指定地标';
 }
 if(!online(g)&&!lifelines.includes(k))return '先恢复电、水、粮';
 if(k==='food'&&!lv(g,'water'))return '先恢复供水';
 if(k==='water'&&!lv(g,'power'))return '先恢复供电';
 if(g.jobs.length>=stats(g).slots)return '工程队已满';
 const c=price(g,k);
 if(g.gold<c.gold||g.mat<c.mat)return '资源不足';
 return '';
}
function build(g,k,i=empty(g)){
 if(blocked(g,k,i))return false;
 const c=price(g,k);
 g.gold-=c.gold;g.mat-=c.mat;
 g.jobs.push({kind:k,plot:k==='wall'?-1:lv(g,k)?g.plots.indexOf(k):i,time:c.time,left:c.time});
 note(g,catalog[k][0]+' 开工 · −'+c.gold+' 金币 / −'+c.mat+' 建材');return true;
}
function finish(g,j){
 g.jobs.splice(g.jobs.indexOf(j),1);
 g.levels[j.kind]=lv(g,j.kind)+1;
 if(j.plot>=0)g.plots[j.plot]=j.kind;
 if(j.kind==='wall'&&!g.storm)g.storm=g.at+90000;
 note(g,catalog[j.kind][0]+' 完工 · Lv.'+lv(g,j.kind));
 if(lv(g,j.kind)===1){
  const report={
   wall:'边界已封闭。第一批异兽预计在 90 秒后抵达，巡逻队已接管。',
   power:'电站并网。水泵可以启动了，第二支工程队已就绪。',
   water:'居民用水恢复。粮库只有存粮，需要建立本地粮食供应。',
   food:'第一批作物入库。地标已接入鹏城核心，可以出征。'
  }[j.kind];
  if(report)note(g,report);
 }
}
const accelCost=j=>Math.ceil(j.left/15000);
function accelerate(g,k){
 const j=job(g,k);
 if(!j||compute(g)<accelCost(j))return false;
 g.spent+=accelCost(j);finish(g,j);return true;
}
function overclock(g){
 if(!lv(g,'power')||compute(g)<10||g.over>g.at)return false;
 g.spent+=10;g.over=g.at+(g.chief===8?15:10)*MIN;
 note(g,'核心超频 · 建造和产出翻倍，消耗 10 算力');return true;
}
function governor(g){
 if(!g.auto||!lv(g,'wall'))return false;
 const k=lifelines.find(k=>!lv(g,k));
 if(k)return !job(g,k)&&build(g,k);
 g.auto=false;note(g,'电、水、粮已恢复，AI 托管完成。地标可以觉醒了。');return true;
}
function advice(g){
 const next=lifelines.find(k=>!lv(g,k));
 if(next)return [next,{wall:'边界出现异兽，先建环城墙',power:'外部电网中断，重建供电',water:'电力已接通，恢复市政供水',food:'外部物流中断，建设垂直农场'}[next]];
 if(!g.stage)return ['atlas','风车村求援，沿公路去麦田'];
 if(!lv(g,'mill'))return ['mill','建造工业园，提高建材产量'];
 if(g.stage>=5&&!lv(g,'pearl'))return ['pearl','收到上海信号，东方明珠可建造'];
 if(!lv(g,'lab'))return ['lab','建科技园，增派一支工程队'];
 const s=stats(g);
 if(s.served<s.cap){
  const k=['power','water','food'].sort((a,b)=>lv(g,a)-lv(g,b))[0];
  return [k,'人口超出保障范围，升级'+catalog[k][0]];
 }
 return ['atlas',g.stage===10?'收到上海浦东的回信':'下一站 · '+stages[g.stage][0]];
}
function journey(g,index,repeat){
 if(!online(g)||g.trip||posted(g,g.chief)||!journeys[index])return false;
 const [,minutes,gold,mat]=journeys[index];
 const scale=(1+g.stage*.08+lv(g,'mall')*.05)*(g.chief===1?1.25:1);
 const duration=minutes*MIN*(g.chief===7?.8:1);
 g.trip={index,repeat,chief:g.chief,duration,end:g.at+duration,gold:Math.round(gold*scale),mat:Math.round(mat*scale)};
 note(g,journeys[index][0]+' · '+providers[g.chief]+' 领队出发');return true;
}
// Integrate changes in production only at completion / boost / expedition boundaries.
// Catch-up is capped before processing. No missed jobs, repeat rewards or clock rollback payouts.
function advance(g,now){
 if(!Number.isFinite(now)||now<=g.at)return false;
 let dirty=false;
 if(now-g.at>MAX_IDLE){
  const gap=now-g.at-MAX_IDLE;
  if(g.trip)g.trip.end+=gap;
  for(const t of g.gathers)t.end+=gap;
  if(g.storm)g.storm+=gap;
  if(g.over>g.at)g.over+=gap;
  g.until=0;g.workers=0;g.running=0;
  g.at+=gap;dirty=true;
 }
 while(g.at<now){
  if(governor(g))dirty=true;
  const s=stats(g);
  let end=Math.min(now,g.trip?.end||Infinity,g.storm||Infinity);
  for(const t of g.gathers)end=Math.min(end,t.end);
  if(g.over>g.at)end=Math.min(end,g.over);
  if(g.until>g.at)end=Math.min(end,g.until);
  for(const j of g.jobs)end=Math.min(end,g.at+Math.ceil(j.left/s.speed));
  const dt=end-g.at;
  g.gold+=dt*s.gold/MIN;g.mat+=dt*s.mat/MIN;
  g.at=end;
  for(const j of [...g.jobs]){
   j.left-=dt*s.speed;
   if(j.left<=.001){finish(g,j);dirty=true}
  }
  for(const t of [...g.gathers])if(t.end<=g.at){deliver(g,t);dirty=true}
  if(g.trip&&g.at>=g.trip.end){
   const t=g.trip;
   g.gold+=t.gold;g.mat+=t.mat;g.team[t.chief].runs++;g.rounds++;
   note(g,journeys[t.index][0]+' 归来 · +'+t.gold+' 金币 / +'+t.mat+' 建材');
   if(t.repeat)t.end+=t.duration;else g.trip=null;
   dirty=true;
  }
  if(g.storm&&g.at>=g.storm){
   g.storm+=15*MIN;g.storms++;
   const strong=lv(g,'wall')>=Math.min(10,1+Math.floor(g.storms/4));
   const salvage=strong?40+lv(g,'wall')*10:10;
   g.mat+=salvage;
   note(g,(strong?'环城墙挡住了异兽潮':'巡逻队驱散了异兽，建议升级城墙')+' · +'+salvage+' 建材');
   dirty=true;
  }
 }
 return governor(g)||dirty;
}
function begin(g,index,driver){
 if(!online(g)||g.fight||!stages[index]||index>g.stage||!lv(g,landmarks[driver]))return false;
 const s=stats(g),[,name,health,attack]=stages[index];
 g.driver=driver;g.report=null;
 g.fight={index,driver,turn:0,hp:s.hp,max:s.hp,atk:s.atk,regen:lv(g,'hospital')*4,
  foe:health,health,name,attack,charge:0,uses:0};
 return true;
}
function burst(g,paid=false){
 const b=g.fight;
 if(!b||b.charge<4&&(!paid||compute(g)<2)||b.charge>=4&&paid||b.used===b.turn)return false;
 if(paid)g.spent+=2;
 b.used=b.turn;b.charge=0;b.uses++;
 const spec=[3,2.1,3.2,4][b.driver];
 const amp=1+lv(g,landmarks[b.driver])*.06;
 b.foe=Math.max(0,b.foe-Math.round(b.atk*spec*amp*(g.chief===2?1.35:1)));
 if(b.driver===1)b.hp=Math.min(b.max,b.hp+Math.round(b.max*.25));
 if(b.foe===0)resolve(g,true);
 return true;
}
function resolve(g,win){
 const b=g.fight,first=win&&b.index===g.stage;
 const gold=first?200+b.index*75:0,mat=first?155+b.index*65:0;
 if(first){g.stage++;g.team[g.chief].runs+=3;g.gold+=gold;g.mat+=mat}
 g.report={win,index:b.index,turn:b.turn,first,gold,mat};
 g.fight=null;
 note(g,stages[b.index][0]+(win?' · 胜利':' · 撤回主城')+(first?' +'+gold+' 金币 / +'+mat+' 建材':''));
 if(first&&g.stage===2)note(g,'磨坊恢复运转，风车村的第一辆粮车抵达深圳。西郊地块开放。');
 if(first&&g.stage===5)note(g,'遗迹旁的旧路已接通东郊，传来上海的信号。');
}
function turn(g){
 const b=g.fight;if(!b)return false;
 b.turn++;b.charge=Math.min(4,b.charge+1);
 b.foe=Math.max(0,b.foe-b.atk);
 if(b.foe===0)resolve(g,true);
 else{
  b.hp=Math.max(0,Math.min(b.max,b.hp+b.regen)-b.attack);
  if(!b.hp||b.turn>=25)resolve(g,false);
 }
 return true;
}
return {providers,roles,traits,UNIT,MIN,MAX_IDLE,catalog,districts,lifelines,landmarks,skills,stages,journeys,fresh,restore,initialCrew,
 lv,xp,rank,compute,online,source,note,latest,receive,stats,price,job,pending,openPlot,empty,blocked,build,accelCost,accelerate,
 overclock,governor,advice,journey,camps,travel,posted,atCamp,away,supply,gather,leg,recall,advance,begin,burst,turn};
})();
if(typeof module!=='undefined')module.exports=NF;
