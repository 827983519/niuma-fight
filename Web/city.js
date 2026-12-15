'use strict';
// Shenzhen time and locally simulated weather. No location or network access.
function streetTime(now,workers=0,windows=0){
 const minute=Math.floor(now/60000)+480;
 const hour=Math.floor(minute/60)%24;
 const light=hour<6||hour>=20?'night':hour<8?'dawn':hour>=17?'dusk':'day';
 const rush=(hour>=7&&hour<10)||(hour>=17&&hour<20);
 const slot=Math.floor(minute/20);
 const weather=['晴','多云','晴','阵雨','晴','晴','多云','阵雨','多云','晴','晴'][slot%11];
 const busy=workers>=2||(windows>=2&&workers>0);
 return {minute,hour,light,rush,weather,busy,workers,windows};
}
const phases={night:'夜宵档',dawn:'早市',day:'日间',dusk:'黄昏'};
function beginDay(g,now){
 const day=Math.floor((now+8*3600000)/86400000);
 if(g.daily&&g.daily.day>=day)return false;
 g.daily={day,sold:g.sold,earn:g.earn,total:g.total,rep:g.city.rep,
   crew:g.careers.map(p=>[p.shifts,p.done,p.tokens])};
 return true;
}
// Each card has an offer, a community option and a free way to pass it on.
const stories=[
 {title:'档口拼午饭',from:'上川市场 · 菜档老板',body:'“今天卸货晚，大家都走不开。能把饭分好，送到市场南门吗？”',reply:'送饭到菜档',favor:'分装小份给搬货师傅',stop:8,unit:21},
 {title:'周末草地音乐会',from:'欢乐港湾 · 舞台领队',body:'“乐队在摩天轮下试音，开场前只有十分钟吃饭。我们想订一批便当。”',reply:'接下乐队便当',favor:'给志愿者留饭',stop:4,unit:26},
 {title:'球场加时赛',from:'社区球场 · 教练',body:'“这场球踢到点球大战了，替补席也饿了。来几盒饭，卤汁麻烦分开放。”',reply:'送到看台',favor:'赞助社区球队',stop:5,unit:23},
 {title:'流水线换班',from:'工业区 · 车间班长',body:'“刚换班，门口的餐车已经走了。大家想吃口热的，我在厂门口接你。”',reply:'装车送厂门口',favor:'送给值夜班的师傅',stop:6,unit:20},
 {title:'美食街试吃摊',from:'美食街 · 街坊阿芳',body:'“街尾刚空出一个摊位。咱们合摆一晚，还是切点卤肉让街坊尝尝？”',reply:'摆摊卖便当',favor:'办一场免费试吃',stop:7,unit:24},
 {title:'需求又改了',from:'科技园 · 项目组',body:'“刚说好准时走，白板上又多了三行需求。老板，双拼饭还能送到楼下吗？”',reply:'接下加班餐',favor:'给最后走的同事加餐',stop:3,unit:32,when:'busy'},
 {title:'檐下等雨停',from:'上川站 · 外卖骑手',body:'“雨一下，出站的人都挤在檐下了。我能帮你带一批热饭过去。”',reply:'打包送到站口',favor:'给躲雨的人送热饭',stop:2,unit:27,when:'rain'},
 {title:'末班车后的灯',from:'上川站 · 夜班站务员',body:'“列车收了，检修才开始。还能给我们留几份夜宵吗？”',reply:'留一锅夜宵',favor:'给清洁班送宵夜',stop:2,unit:30,when:'night'},
 {title:'赶车的熟客',from:'上川站 · 通勤群',body:'“下一班地铁还有六分钟。我们在闸机外碰头，能提前把饭装好吗？”',reply:'开个自提窗口',favor:'为早晚班街坊留饭',stop:2,unit:25,when:'rush'},
 {title:'上线庆功宴',from:'科技园 · 研发组',body:'“跑了三轮测试，终于全绿了！想请一起守着发布的同事们吃顿好的。”',reply:'承包庆功宴',favor:'送隔壁团队尝鲜',stop:3,unit:34,when:'boost'}
];
function drawLetter(g,time,now,random=Math.random){
 const c=g.city;
 if(c.letter||now<c.next)return false;
 const cues={rain:time.weather==='阵雨',night:time.light==='night',rush:time.rush,busy:time.busy,boost:c.boosted};
 const pool=[];
 stories.forEach((story,i)=>{
   if(i===c.last)return;
   if(!story.when)pool.push(i);
   else if(cues[story.when])pool.push(i,i,i,i,i);
 });
 const id=pool[Math.floor(random()*pool.length)];
 const why={rain:'街区阵雨',rush:'通勤高峰',night:'深夜营业',busy:'本机任务繁忙',boost:'卤锅加速'}[stories[id].when];
 const portions=g.stock>=120?48:g.stock>=50?24:g.stock>=18?12:g.stock>=6?6:2;
 c.letter={id,serial:++c.serial,portions,why:why||(c.boosted?'卤锅加速':'街坊日常')};
 c.last=id;c.boosted=false;
 return true;
}
function offers(g){
 const {id,portions}=g.city.letter,story=stories[id];
 return [
   {name:story.reply,count:portions,income:portions*story.unit,rep:1},
   {name:story.favor,count:Math.ceil(portions/3),income:0,rep:3},
   {name:'帮忙转告邻店',count:0,income:0,rep:0}
 ];
}
const CONTRACT_REP=6;
function answerLetter(g,serial,index,time,now){
 const c=g.city;
 if(c.letter?.serial!==serial||!c.letter)return null;
 const offer=offers(g)[index],story=stories[c.letter.id];
 if(!offer||g.stock<offer.count)return null;
 const reward=offer.income;
 g.stock-=offer.count;
 if(reward)g.sold+=offer.count;
 g.cash+=reward;g.earn+=reward;c.rep+=offer.rep;
 c.letter=null;c.earliest=now+45000;
 c.next=now+(time.busy?90000:time.workers?120000:180000);
 const msg=offer.name+(reward?'　+¥'+reward:'')+(offer.rep?' · 声望 +'+offer.rep:'');
 return {msg,destination:offer.count?story.stop:0};
}
function toggleContract(g){
 if(g.city.rep<CONTRACT_REP)return false;
 g.city.contract=!g.city.contract;
 return true;
}
if(typeof module!=='undefined')module.exports={streetTime,stories,drawLetter,offers,answerLetter,toggleContract,beginDay};
