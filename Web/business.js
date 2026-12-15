// Numeric ledgers only. Chat content and project names never enter the save file.
'use strict';
const POT=50000;
const SERVICE_MS=45000,MAX_STEPS=40;
const districts=[
 {name:'科技园',order:'园区加班餐',event:'新品发布会',icon:'book'},
 {name:'欢乐港湾',order:'海边野餐',event:'摩天轮包场',icon:'sun'},
 {name:'体育场',order:'球友拼单',event:'足球联赛',icon:'team'},
 {name:'工业区',order:'车间午饭',event:'工厂赶货',icon:'metro'},
 {name:'美食街',order:'摊主拼桌',event:'街头美食节',icon:'market'}
];
const SPECIAL=3+districts.length;
const staff=[
 {name:'阿圆',job:'卤味师傅',face:'bo',skin:1,suit:0,price:360,desc:'从下一锅起，多出 2 份猪脚饭。'},
 {name:'豆花',job:'收银员',face:'fang',skin:3,suit:3,price:480,desc:'每锅自动售出 5 份，余下的留给你接单。可随时暂停。'},
 {name:'飞仔',job:'送餐员',face:'xia',skin:2,suit:2,price:600,desc:'上川站每次能多送 4 份，每份多赚 3 元。'}
];
const branches=[
 {name:'上川总店',cost:0,desc:'街坊熟客最爱，做好第一碗饭。'},
 {name:'公园店',cost:1280,desc:'社区团餐，每锅额外出 3 份。'},
 {name:'上川路店',cost:2860,desc:'临街旺铺，所有订单每份加 5 元。'}
];
const menu=[
 {name:'隆江猪脚饭',price:0,margin:0,desc:'猪脚、肉卷、酸菜，淋上老卤汁。'},
 {name:'上合烧骨双拼',price:320,margin:4,desc:'跟烧味档学做烧骨，每份多赚 4 元。'},
 {name:'上川叉烧饭',price:990,margin:8,desc:'加一道蜜汁叉烧，每份多赚 8 元。'}
];
const faces={lin:'阿林',yu:'小雨',bo:'华叔',mei:'阿美',fang:'芳姨',xia:'小夏'};
const sources=['Codex','Gemini','Claude','Trae','Cursor','Copilot','Cline','Roo Code','OpenCode'];
const clothes=['围裙','西装','帽衫','条纹'];
const skinTones=['#ffdfbe','#f5bd88','#b9744e','#ffecda'];
const defaultCrew=()=>sources.map((source,i)=>({
 name:['阿码','双双','老柯','阿田','小夏','芳姐','阿诚','小陆','阿本'][i],
 face:['lin','yu','bo','mei','xia','fang','lin','xia','yu'][i],
 suit:[0,2,1,3,1,3,2,0,1][i],skin:[0,3,1,0,2,1,2,3,0][i],
 color:[2,3,0,1,2,4,1,0,3][i],hat:[1,2,0,5,0,0,5,3,1][i]
}));
const gear=[
 {name:'素色',cost:0},{name:'圆眼镜',cost:0},{name:'星星',cost:0},
 {name:'厨师帽',cost:180},{name:'醒狮帽',cost:680},{name:'棒球帽',cost:0},{name:'簕杜鹃',unlock:3}
];
const ownsHat=(g,i,h)=>gear[h].unlock?level(g.careers[i])>=gear[h].unlock:g.gear.includes(h);
const colors=['#248777','#e06643','#4974a9','#965ba6','#de9b2c'];
// A partner's career stays with the provider, independent of their appearance.
const talents=[
 ['后厨工程师','我把切配顺序又排了一遍，能再多做两碗。','pot','每锅多做',2,'份'],
 ['创意策划','今天的团餐，盒盖上印一只摩天轮吧。','special','特别团餐每份多赚',4,'元'],
 ['卤味行家','卤水留一勺，明早的第一锅才够香。','all','每份饭多赚',2,'元'],
 ['骑手领班','上川站哪个口好停车，我最清楚。','metro','地铁单每份多赚',6,'元'],
 ['配菜能手','加蛋还是加菜？我记得每位熟客的口味。','side','配对小菜每份多赚',4,'元'],
 ['街坊熟客','附近几个档口都跟我订午饭。','street','自动街坊单多赚',5,'元'],
 ['菜市买手','第一筐新鲜芥菜，我帮你留着。','market','市场团餐每份多赚',6,'元'],
 ['跑街达人','我把全宝安的送餐路线画在本子上了。','outer','外围普通外送每份多赚',5,'元'],
 ['堂食管家','店里再挪一张凳子，刚好坐得下一家人。','local','手动堂食每份多赚',6,'元']
];
const milestones=[0,6,24,100,500];
const titles=['上川新人','熟练店员','金牌搭档','街坊名人','王牌掌柜'];
const xp=p=>3*(p.shifts+p.done)+Math.floor(p.tokens/POT);
const level=p=>milestones.filter(n=>xp(p)>=n).length;
const strength=p=>1+Math.max(0,level(p)-3);
function appoint(g,i){
 if(!g.careers[i]?.shifts||g.lead===i)return false;
 g.lead=i;return true;
}
function train(g,i,track){
 const p=g.careers[i];
 if(!p||level(p)<2||![1,2].includes(track)||p.track===track)return false;
 p.track=track;return true;
}
function perk(g,key){
 const p=g.careers[g.lead];
 if(!p)return 0;
 const trait=talents[g.lead];
 const native=trait[2]===key?trait[4]*strength(p):0;
 return native+(p.track===1&&key==='pot'?2:p.track===2&&key==='special'?3:0);
}
const sideBonus=g=>5+perk(g,'side');
const fresh=(now=Date.now())=>({
 version:1,heat:0,cash:500,sold:0,stock:0,earn:0,auto:true,autoSold:0,
 staff:[],shops:[0],recipe:0,tickets:Array(SPECIAL+1).fill(0),paid:{},total:0,
 lastService:now,streetOrders:0,specials:0,
 lead:-1,careers:sources.map(()=>({shifts:0,done:0,tokens:0,track:0})),
 city:{serial:0,next:now,rep:0,letter:null,last:-1,contract:false,deliveries:0},
 potCount:0,crew:defaultCrew(),
 gear:[0,1,2,5],history:[],sign:'隆江猪脚饭',started:now
});
function restoreGame(data,now=Date.now()){
 if(data.version!==1||!Array.isArray(data.crew)||!data.paid||!Array.isArray(data.tickets))throw Error();
 const defaults=fresh(now);
 // Existing stores start their first timed shift on upgrade, with no retroactive events.
 const g={...defaults,...data,tickets:defaults.tickets.map((_,i)=>data.tickets[i]??0)};
 g.careers=defaults.careers.map((p,i)=>({...p,...data.careers?.[i]}));
 g.city={...defaults.city,...data.city};
 g.crew=defaults.crew.map((v,i)=>faces[data.crew[i]?.face]?{...v,...data.crew[i]}:v);
 if(!g.gear.includes(5))g.gear.push(5);
 return g;
}
function note(g,msg){
 g.history.unshift([Date.now(),msg]); g.history.length=Math.min(g.history.length,28);
}
const yieldPer=g=>10+(g.staff.includes(0)?2:0)+(g.shops.includes(1)?3:0)+perk(g,'pot');
const bonus=g=>menu[g.recipe].margin+(g.shops.includes(2)?5:0)+perk(g,'all');
const automatic=g=>g.auto&&g.staff.includes(1);
const specialStop=g=>3+g.tickets[SPECIAL]%districts.length;
function ticket(g,idx){
 const seq=g.tickets[idx], driver=g.staff.includes(2);
 const special=idx===SPECIAL,destination=special?specialStop(g):idx;
 const place=districts[destination-3];
 const count=special?4:place?6+(idx+seq)%5:[3+seq%3,6+(seq*3)%5,5+seq%4+(driver?4:0)][idx];
 const skill=special?'special':place?'outer':['local','market','metro'][idx];
 const unit=(special?28:place?19:[20,16,18+(driver?3:0)][idx])+bonus(g)+perk(g,skill);
 const names=[['街坊堂食','楼下邻里','熟客拼桌'],['菜档团餐','市场午饭','果摊拼单'],['地铁自提','上川站团单','打包外卖']];
 const extra=['卤蛋','酸菜','青菜'][(seq+idx)%3];
 const name=special?place.event:place?place.order:names[idx][seq%3];
 return {name,index:idx,destination,seq,count,unit,value:count*unit,extra};
}
function sale(g,count,money,auto){
 g.stock-=count;g.cash+=money;g.sold+=count;g.earn+=money;
 if(auto)g.autoSold+=count;
}
function complete(g,idx,seq,extra,auto=false){
 if(idx===SPECIAL&&!g.specials)return 0;
 const t=ticket(g,idx);
 if(seq!==t.seq || g.stock<t.count)return 0;
 const money=t.value+(extra===t.extra?sideBonus(g)*t.count:0);
 g.tickets[idx]++;
 if(idx===SPECIAL)g.specials--;
 sale(g,t.count,money,auto);
 if(!auto)note(g,t.name+' · '+t.count+' 份　+¥'+money);
 return money;
}
// One clock for both live and catch-up service. Never touch the AI usage ledger here.
function service(g,now,held=-1){
 const elapsed=Math.floor((now-g.lastService)/SERVICE_MS);
 if(elapsed<1)return null;
 const steps=Math.min(elapsed,MAX_STEPS);
 g.lastService+=elapsed*SERVICE_MS;
 const reserve=held<0?0:ticket(g,held).count;
 const before=g.earn;
 let events=0,destination=0,name='',bulk=0;
 for(let i=0;i<steps;i++){
   g.stock+=2;
   if(!g.auto)continue;
   sale(g,1,12+bonus(g)+perk(g,'street'),true);
   g.streetOrders++;
   if(g.specials&&held!==SPECIAL){
     const t=ticket(g,SPECIAL);
     if(g.stock-reserve>=t.count){
       complete(g,SPECIAL,t.seq,'',true);
       events++;destination=t.destination;name=t.name;
     }
   }
   // A standing contract only draws on surplus stock. Leave ten meals for walk-ins.
   if(g.city.contract&&g.stock-reserve>=20){
     sale(g,10,10*(15+bonus(g)),true);
     bulk++;g.city.deliveries++;destination=destination||6;
   }
 }
 const income=g.earn-before;
 const label=steps===1?['街坊打包','隔壁小卖部','楼上邻居'][g.streetOrders%3]:'街坊 '+steps+' 单';
 const msg=g.auto?label+(events?' · '+(events===1?name:events+' 单团餐'):'')+(bulk?' · 供餐 '+bulk*10+' 份':'')+'　+¥'+income:'日常备餐 · '+steps*2+' 份';
 note(g,msg);
 return {steps,events,destination,income,msg};
}
function buy(g,type,i){
 const catalog={staff,shops:branches,gear,recipe:menu}[type];
 const item=catalog?.[i];
 if(!item||item.unlock)return false;
 const cost=item.cost??item.price;
 if(g.cash<cost || (type==='recipe'?i!==g.recipe+1:g[type].includes(i)))return false;
 g.cash-=cost;
 if(type==='recipe')g.recipe=i;else g[type].push(i);
 note(g,({staff:'雇佣',shops:'开业',gear:'入手',recipe:'学会'})[type]+' · '+item.name+'　−¥'+cost);
 return true;
}
// A higher cumulative total is a new delivery. Replays, old values, missing data
// and overlapping polls cannot issue another reward for the same turn.
function settle(g,feed,now=Date.now()){
 if(!feed.ok)return {tokens:0,pots:0};
 let tokens=0;
 for(const t of feed.turns){
   if(!t.id||!t.thread||t.source&&!sources.includes(t.source))continue;
   const measured=Number.isSafeInteger(t.tokens)&&t.tokens>=0;
   if(!measured&&(!statusName[t.state]||t.state==='unknown'))continue;
   const key=t.thread+'/'+t.id;
   // The third field records attendance and explicit completion independently.
   const [last=0,,flags=0]=g.paid[key]||[];
   const delta=measured?Math.max(0,t.tokens-last):0;
   const bits=flags|1|(t.state==='done'?2:0);
   if(!delta&&bits===flags)continue;
   const p=g.careers[engine(t)];
   if(!(flags&1))p.shifts++;
   if((bits&2)&&!(flags&2))p.done++;
   p.tokens+=delta;
   tokens+=delta;
   g.paid[key]=[last+delta,feed.now,bits];
 }
 // The reader returns today's turns and overnight work, never old completed history.
 for(const [k,v] of Object.entries(g.paid))if(v[1]<feed.day-3*86400)delete g.paid[k];
 g.total+=tokens;
 const pots=Math.floor((tokens+g.heat)/POT);
 g.heat=(tokens+g.heat)%POT;
 if(pots){
   if(!g.city.letter&&g.city.next>now){
     g.city.next=Math.min(g.city.next,Math.max(g.city.earliest||now,g.city.next-pots*30000));
     g.city.boosted=true;
   }
   g.potCount+=pots;g.specials+=pots;
   const portions=pots*yieldPer(g);
   const sold=automatic(g)?pots*5:0;
   g.stock+=portions;
   const amount=sold*(20+bonus(g));
   sale(g,sold,amount,true);
   note(g,'出锅 '+portions+' 份 · 团餐 +'+pots+(sold?' · 自动售出 '+sold+' 份　+¥'+amount:''));
 }
 return {tokens,pots};
}
function latest(feed){
 const unique=new Map();
 for (const t of feed.turns){
   if(!unique.has(t.thread)||t.start>unique.get(t.thread).start) unique.set(t.thread,t);
 }
 const priority={waiting:0,running:1,quiet:2,recent:3};
 return [...unique.values()].sort((a,b)=>(priority[a.state]??4)-(priority[b.state]??4)||b.seen-a.seen);
}
const running=t=>t.state==='running', pending=t=>t.state==='waiting';
const engine=t=>Math.max(0,sources.indexOf(t?.source));
const action=t=>t?.events?.at(-1);
const statusName={running:'工作中',waiting:'等你确认',quiet:'状态待核实',done:'已完成',stopped:'已中断',failed:'未成功',unknown:'未知',recent:'最近有记录'};
if(typeof module!=='undefined')module.exports={fresh,restoreGame,service,SERVICE_MS,MAX_STEPS,SPECIAL,settle,latest,buy,ticket,complete,yieldPer,level,xp,appoint,train,perk};
