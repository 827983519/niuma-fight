// Numeric ledgers only. Chat content and project names never enter the save file.
'use strict';
const POT=50000;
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
 {name:'厨师帽',cost:180},{name:'醒狮帽',cost:680},{name:'棒球帽',cost:0}
];
const colors=['#248777','#e06643','#4974a9','#965ba6','#de9b2c'];
const fresh=()=>({
 version:1,heat:0,cash:500,sold:0,stock:0,earn:0,auto:true,autoSold:0,
 staff:[],shops:[0],recipe:0,tickets:[0,0,0],paid:{},total:0,
 potCount:0,crew:defaultCrew(),
 gear:[0,1,2,5],history:[],sign:'隆江猪脚饭',started:Date.now()
});
function note(g,msg){
 g.history.unshift([Date.now(),msg]); g.history.length=Math.min(g.history.length,28);
}
const yieldPer=g=>10+(g.staff.includes(0)?2:0)+(g.shops.includes(1)?3:0);
const bonus=g=>menu[g.recipe].margin+(g.shops.includes(2)?5:0);
const automatic=g=>g.auto&&g.staff.includes(1);
function ticket(g,idx){
 const seq=g.tickets[idx], driver=g.staff.includes(2);
 const count=[3+seq%3,6+(seq*3)%5,5+seq%4+(driver?4:0)][idx];
 const unit=[20,16,18+(driver?3:0)][idx]+bonus(g);
 const names=[['街坊堂食','楼下邻里','熟客拼桌'],['菜档团餐','市场午饭','果摊拼单'],['地铁自提','上川站团单','打包外卖']];
 const extra=['卤蛋','酸菜','青菜'][(seq+idx)%3];
 return {name:names[idx][seq%3],index:idx,seq,count,unit,value:count*unit,extra};
}
function complete(g,idx,seq,extra){
 const t=ticket(g,idx);
 if(seq!==t.seq || g.stock<t.count)return 0;
 const money=t.value+(extra===t.extra?5*t.count:0);
 g.tickets[idx]++;g.stock-=t.count;g.cash+=money;g.sold+=t.count;g.earn+=money;
 note(g,t.name+' · '+t.count+' 份　+¥'+money);
 return money;
}
function buy(g,type,i){
 const catalog={staff,shops:branches,gear,recipe:menu}[type];
 const item=catalog?.[i];
 if(!item)return false;
 const cost=item.cost??item.price;
 if(g.cash<cost || (type==='recipe'?i!==g.recipe+1:g[type].includes(i)))return false;
 g.cash-=cost;
 if(type==='recipe')g.recipe=i;else g[type].push(i);
 note(g,({staff:'雇佣',shops:'开业',gear:'入手',recipe:'学会'})[type]+' · '+item.name+'　−¥'+cost);
 return true;
}
// A higher cumulative total is a new delivery. Replays, old values, missing data
// and overlapping polls cannot issue another reward for the same turn.
function settle(g,feed){
 if(!feed.ok)return {tokens:0,pots:0};
 let tokens=0;
 for(const t of feed.turns){
   if(!Number.isSafeInteger(t.tokens)||t.tokens<0||!t.id||!t.thread)continue;
   const key=t.thread+'/'+t.id;
   const last=g.paid[key]?.[0]||0;
   if(t.tokens>last){
     tokens+=t.tokens-last;
     g.paid[key]=[t.tokens,feed.now];
   }
 }
 if(!tokens)return {tokens,pots:0};
 // The reader returns today's turns and overnight work, never old completed history.
 for(const [k,v] of Object.entries(g.paid))if(v[1]<feed.day-3*86400)delete g.paid[k];
 g.total+=tokens;
 const pots=Math.floor((tokens+g.heat)/POT);
 g.heat=(tokens+g.heat)%POT;
 if(pots){
   g.potCount+=pots;
   const portions=pots*yieldPer(g);
   const sold=automatic(g)?pots*5:0;
   g.stock+=portions-sold;
   const amount=sold*(20+bonus(g));
   g.cash+=amount;g.earn+=amount;g.sold+=sold;g.autoSold+=sold;
   note(g,'出锅 '+portions+' 份'+(sold?' · 自动售出 '+sold+' 份　+¥'+amount:''));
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
if(typeof module!=='undefined')module.exports={fresh,settle,latest,buy,ticket,complete,yieldPer};
