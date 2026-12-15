'use strict';
const assert=require('node:assert/strict');
const N=require('../Web/engine.js');
const alive=(g,ms)=>N.advance(g,g.at+ms);
const load=g=>N.restore(JSON.stringify(g));
function rebuild(){
 const g=N.fresh(0);
 assert.equal(N.build(g,'water'),false);
 assert.equal(N.begin(g,0,0),false);
 assert.equal(N.journey(g,0,false),false);
 g.auto=true;
 assert.equal(N.governor(g),false);
 assert.ok(N.build(g,'wall'));
 assert.equal(N.build(g,'wall'),false);
 alive(g,7999);
 assert.equal(N.lv(g,'wall'),0);
 alive(g,1);
 assert.equal(N.lv(g,'wall'),1);
 assert.equal(g.jobs[0].kind,'power');
 assert.equal(N.build(g,'food'),false);
 alive(g,12000);
 assert.equal(N.stats(g).slots,2);
 assert.equal(g.jobs[0].kind,'water');
 alive(g,30000);
 assert.ok(N.online(g));
 assert.equal(g.auto,false);
 assert.equal(N.stats(g).served,12);
 assert.equal(N.compute(g),0);
 assert.equal(g.storm,98000);
 assert.deepEqual(g.plots.slice(4,7),['power','water','food']);
 return g;
}
{
 const g=rebuild();
 assert.ok(N.build(g,'home'));
 assert.ok(N.build(g,'mill',9));
 assert.equal(N.build(g,'lab'),false);
 alive(g,75000);
 assert.equal(g.storms,1);assert.equal(g.plots[9],'mill');
 assert.equal(N.stats(g).served,20);assert.equal(N.stats(g).cap,24);
 assert.ok(N.build(g,'lab',7));
 alive(g,50000);assert.equal(N.stats(g).slots,3);
 assert.equal(N.build(g,'pearl',8),false);
 alive(g,N.MAX_IDLE);
 assert.equal(N.build(g,'hospital',10),false);
 assert.equal(N.build(g,'mall',7),false);
 assert.equal(N.build(g,'mall',8),true);
 assert.equal(N.build(g,'mall',8),false);
}
{
 const g=N.fresh(0);
 const t={thread:'t',id:'a',start:12,tokens:9999,state:'running',project:'PRIVATE',events:[{name:'PRIVATE'}]};
 const feed={ok:true,now:500,day:0,turns:[t]};
 assert.equal(N.receive(g,feed).gain,0);
 assert.equal(N.receive(g,feed).changed,false);
 t.tokens=10001;
 assert.equal(N.receive(g,feed).gain,1);assert.equal(g.total%10000,1);
 assert.ok(!JSON.stringify(g).includes('PRIVATE'));
 t.tokens=1;t.state='done';
 N.receive(g,feed);
 feed.turns.push({...t,id:'b',start:14,tokens:49999,state:'running'},
  {...t,thread:'kid',child:true,state:'running',tokens:10000},
  {...t,source:'Gemini',thread:'gemini',tokens:40000},
  {...t,source:'Trae',thread:'trae',tokens:null});
 const reload=load(g);
 assert.equal(N.receive(reload,feed).delta,99999);
 assert.equal(N.receive(reload,feed).delta,0);assert.equal(N.compute(reload),11);
 assert.equal(reload.team[0].done,1);assert.equal(reload.team[3].shifts,1);
 assert.equal(reload.workers,2);assert.equal(N.stats(reload).speed,1.55);
 assert.equal(N.overclock(reload),false);
 assert.ok(N.build(reload,'wall'));assert.ok(N.accelerate(reload,'wall'));
 assert.equal(N.accelerate(reload,'wall'),false);assert.equal(N.compute(reload),10);
 assert.ok(N.build(reload,'power'));alive(reload,76000);
 assert.equal(N.stats(reload).speed,1.25);
 assert.ok(N.overclock(reload));assert.equal(N.overclock(reload),false);
 const gold=reload.gold;
 alive(reload,N.MIN*11);
 assert.ok(Math.abs(reload.gold-gold-21*N.stats(reload).gold)<.01);
 assert.equal(N.compute(reload),0);
}
{
 const g=rebuild();
 assert.ok(N.journey(g,0,true));assert.equal(N.journey(g,2,false),false);
 const saved=load(g);
 alive(g,3*86400000);alive(saved,8*60*N.MIN);
 assert.equal(g.rounds,48);assert.equal(g.storms,32);
 assert.equal(g.gold,saved.gold);assert.equal(g.mat,saved.mat);
 assert.equal(g.team[0].runs,48);
 assert.equal(N.advance(g,g.at-10000),false);
 g.trip.repeat=false;alive(g,12*N.MIN);
 assert.equal(g.trip,null);assert.equal(g.rounds,49);
 g.chief=7;assert.ok(N.journey(g,2,false));assert.equal(g.trip.duration,96*N.MIN);
}
{
 const g=rebuild();
 assert.equal(N.begin(g,1,0),false);assert.equal(N.begin(g,0,3),false);
 assert.ok(N.begin(g,0,0));assert.equal(N.burst(g,true),false);
 while(g.fight)N.turn(g);
 assert.equal(g.report.win,false);assert.equal(g.stage,0);
 const clear=(stage,driver)=>{
  assert.ok(N.begin(g,stage,driver));
  while(g.fight){
   if(g.fight.charge===4)assert.ok(N.burst(g));
   N.turn(g);
  }
  assert.equal(g.report.win,true);
 };
 clear(0,0);assert.equal(g.stage,1);
 const gold=g.gold;
 clear(0,1);assert.equal(g.gold,gold);assert.equal(g.report.first,false);
 // Progress entirely on idle income, without purchasing a single burst.
 for(let level=1;level<=10;level++){
  alive(g,N.MAX_IDLE);
  for(const k of ['power','tower','wall','hospital','lab','mill','wheel','water']){
   if(N.lv(g,k)>=level)continue;
   assert.ok(N.build(g,k),k);alive(g,N.MAX_IDLE);
  }
 }
 assert.equal(N.build(g,'tower'),false);
 for(let i=1;i<10;i++){
  clear(i,i>4?3:2);
  if(i===1)assert.ok(N.openPlot(g,10));
  if(i===4){assert.ok(N.build(g,'pearl',11));alive(g,90000)}
 }
 assert.equal(g.stage,10);assert.equal(N.compute(g),0);
 g.total=50000;assert.ok(N.begin(g,9,3));assert.ok(N.burst(g,true));
 assert.equal(N.compute(g),3);assert.equal(N.burst(g,true),false);
 assert.equal(N.compute(g),3);
}
assert.throws(()=>N.restore('{"version":2}'));
assert.throws(()=>load({...N.fresh(),trip:{duration:0,end:0}}));
{
 const g=N.fresh(0);
 delete g.gathers;delete g.running;
 const old=load(g);
 assert.deepEqual(old.gathers,[]);
 assert.equal(N.gather(old,-1,0),false);assert.equal(N.gather(old,3,9),false);
 assert.equal(N.gather(old,0,0),true);
 assert.equal(N.gather(old,0,1),false);assert.equal(N.gather(old,1,0),false);
 assert.equal(N.gather(old,1,1),true);
 assert.equal(N.leg(N.posted(old,0),4000).phase,'out');
 alive(old,13000);
 assert.equal(N.leg(N.posted(old,0),old.at).phase,'collect');
 const active=load(old);
 assert.ok(N.recall(active,1));
 assert.equal(N.leg(N.posted(active,1),active.at).loaded,false);
 alive(active,12000);
 assert.equal(N.posted(active,1),undefined);
 assert.equal(N.leg(N.posted(active,0),active.at).loaded,true);
 assert.equal(N.recall(active,0),false);
 const m=active.mat;
 alive(active,11000);
 assert.equal(active.gathers.length,0);assert.equal(active.team[0].loads,1);
 assert.ok(Math.abs(active.mat-m-10-9*11/60)<1e-6);
 const saved=load(active);
 N.advance(saved,saved.at-1000);
 assert.equal(saved.mat,active.mat);
 assert.equal(saved.team[0].loads,1);
 assert.ok(N.gather(saved,1,0));alive(saved,3300);
 const progress=N.leg(saved.gathers[0],saved.at).p;
 assert.ok(N.recall(saved,1));assert.equal(N.leg(saved.gathers[0],saved.at).p,progress);
 alive(saved,3300);assert.equal(saved.gathers.length,0);
}
{
 const g=rebuild();
 N.receive(g,{ok:true,turns:[{source:'Codex',id:'1',thread:'x',state:'running'}]});
 assert.equal(N.supply(g,0,0).mat,15);assert.equal(N.supply(g,1,0).mat,10);
 assert.ok(N.gather(g,0,0));g.gathers[0].repeat=true;
 assert.equal(N.journey(g,0,false),false);
 g.chief=1;assert.ok(N.journey(g,0,false));assert.equal(N.gather(g,1,1),false);
 alive(g,108000);assert.equal(g.team[0].loads,3);assert.equal(g.gathers[0].mat,10);
 const resumed=load(g);
 alive(resumed,N.MAX_IDLE*2);assert.equal(resumed.team[0].loads,803);
 assert.equal(resumed.team[1].runs,1);
 assert.equal(resumed.history.length,30);
 assert.throws(()=>load({...resumed,gathers:[{...resumed.gathers[0],end:0}]}));
}
console.log('Gathering, city, compute, logistics, defense, expeditions and ten stages passed.');
