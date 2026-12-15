const assert=require('node:assert/strict');
const path=require('path');
const {pathToFileURL}=require('url');
const {chromium}=require(process.env.PLAYWRIGHT_DIR||'playwright');
const screenshot=async(p,name)=>{
 if(!process.env.PREVIEW_DIR)return;
 await p.evaluate(async()=>{
  await document.querySelector('#scene>img:not([hidden])').decode();
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
 });
 await p.screenshot({path:path.join(process.env.PREVIEW_DIR,name+'.png')});
};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
 const url=pathToFileURL(path.resolve('Web/index.html')).href;
 const p=await browser.newPage({viewport:{width:1072,height:770},reducedMotion:'reduce'});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(8000);p.setDefaultNavigationTimeout(30000);
 const tap=async op=>p.locator('button[data-act="'+op+'"]:visible').last().click();
 await p.goto(url);
 assert.equal(await p.locator('.pin').count(),12);
 await screenshot(p,'map');
 await tap('overview');await screenshot(p,'overview');
 assert.equal(await p.locator('.pin:visible').count(),12);
 assert.match(await p.locator('.festival').innerText(),/科技园/);
 for(const label of ['科技园','欢乐港湾','体育场','工业区','美食街']){
  await p.locator('.pin').filter({hasText:label}).click();
  assert.match(await p.locator('#contents').innerText(),new RegExp(label));
  await tap('close');
 }
 await p.mouse.click(888,635);
 assert(await p.evaluate(()=>!full&&dx<0&&dy<0));
 await tap('center');
 const startZoom=await p.evaluate(()=>zoom);
 await tap('in');assert((await p.evaluate(()=>zoom))>startZoom);
 await p.mouse.move(325,450);await p.mouse.down();await p.mouse.move(455,480,{steps:5});await p.mouse.up();
 assert(await p.evaluate(()=>dx!==0));
 await tap('center');
 await tap('shop');assert(await p.locator('#interior').isVisible());await screenshot(p,'kitchen');
 await p.locator('.pin[data-act=orders]').click();await tap('order:0');await tap('side:0');await tap('serve');
 assert.equal(await p.evaluate(()=>g.cash),575);
 await tap('hire');await tap('buy-staff:1');await tap('close');
 for(let i=0;i<12;i++)await tap('step');
 await tap('shops');await tap('buy-shops:1');await tap('rename');
 await p.locator('#sign').fill('上川小饭堂');await tap('save-sign');
 await tap('shop');
 assert((await p.locator('.pin.owned').innerText()).includes('公园店'));
 await tap('dress');await p.selectOption('#closet','2');
 await tap('face:4');await tap('hat:5');await tap('skin:2');await tap('suit:2');await tap('color:3');
 await p.locator('#nickname').fill('陈姨');await screenshot(p,'dress');await tap('wear');
 const before=await p.evaluate(()=>JSON.stringify(g));
 await p.reload();assert.equal(await p.evaluate(()=>JSON.stringify(g)),before);
 assert.equal(await p.evaluate(()=>g.crew[2].name),'陈姨');
 await tap('tasks');await tap('sources');await tap('dress:4');await tap('close');
 for(const [width,height] of [[432,460],[390,440],[840,620],[1080,745]]){
  await p.setViewportSize({width,height});
  await p.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done()))));
  assert(await p.evaluate(()=>[...document.querySelectorAll('#bottom > *, #game >header>*, #service, .pin:not(.offscreen)')].every(e=>{
   const r=e.getBoundingClientRect();return r.x>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1
  })),width+' layout');
  await tap('overview');
  assert.equal(await p.locator('.pin:visible').count(),12,width+' overview labels');
  assert(await p.evaluate(()=>[...document.querySelectorAll('.pin')].every(e=>{
   const r=e.getBoundingClientRect();return document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e;
  })),width+' accessible markers');
  await tap('center');
  await tap('shop');await tap('orders');await tap('close');await tap('shop');
 }
 const live=await browser.newPage({viewport:{width:1072,height:760}});
 live.on('pageerror',e=>errs.push(e.message));
 await live.addInitScript(()=>{window.sent=[];window.webkit={messageHandlers:{line:{postMessage:d=>{window.sent.push(d)}}}}});
 await live.goto(url);
 const now=Math.floor(Date.now()/1000);
 const t={id:'b',thread:'1',state:'running',start:now,seen:now,tokens:38610,events:[{stop:1,at:now,name:'编辑文件'}],project:'<b>我的项目</b>'};
 const payload={turns:[t],now,day:0,windows:1,ok:true,available:['Codex']};
 await live.evaluate(f=>{startNative('',false);sent.length=0;receive(f);receive(f)},payload);
 assert.equal(await live.evaluate(()=>g.total),38610);
 assert.equal(await live.evaluate(()=>sent.filter(d=>d.cmd==='save').length),1);
 await screenshot(live,'window');
 await live.setViewportSize({width:432,height:460});await screenshot(live,'compact');
 await live.evaluate(f=>{f.turns[0].state='waiting';receive(f);dispatch('tasks')},payload);
 assert.equal(await live.locator('#contents b b').count(),0);
 await live.evaluate(f=>{f.turns[0].tokens=60444;receive(f)},payload);
 assert.equal(await live.evaluate(()=>g.stock),10);
 await live.evaluate(()=>{dispatch('detail:0');dispatch('open')});
 assert.equal(await live.evaluate(()=>sent.at(-1).cmd),'open');
 await live.evaluate(()=>{dispatch('sources');dispatch('setup:3');dispatch('copy-config:3')});
 assert.equal(await live.evaluate(()=>sent.at(-1).value),'Trae');
 // Run the visible timer with disconnected sources, then exercise sleep and catch-up.
 const idle=await browser.newPage({viewport:{width:1072,height:760}});
 idle.on('pageerror',e=>errs.push(e.message));
 await idle.addInitScript(()=>{window.webkit={messageHandlers:{line:{postMessage:d=>{if(d.cmd==='save')window.saved=d.value}}}}});
 await idle.clock.install({time:new Date('2026-06-01T12:00:00Z')});
 await idle.goto(url);
 await idle.evaluate(()=>{startNative('',false);receive({ok:false,turns:[]})});
 await idle.clock.runFor(45000);
 assert.deepEqual(await idle.evaluate(()=>[g.stock,g.cash,g.total,g.sold,g.specials]),[1,512,0,1,0]);
 await idle.locator('#service').click();
 await idle.locator('[data-act=auto]').click();
 await idle.clock.runFor(45000);
 assert.deepEqual(await idle.evaluate(()=>[g.stock,g.cash,g.total,g.sold,g.specials]),[3,512,0,1,0]);
 await idle.locator('[data-act=auto]').click();
 await idle.evaluate(f=>{f.turns[0].tokens=51000;receive(f);receive(f);dispatch('order:'+SPECIAL)},payload);
 await idle.clock.runFor(45000);
 assert.deepEqual(await idle.evaluate(()=>[g.specials,g.total,g.stock,panel.open]),[1,51000,14,true]);
 await idle.evaluate(()=>{dispatch('close');enter(true);window.setSleeping(true)});
 await idle.clock.fastForward(90000);
 await idle.evaluate(()=>{window.setSleeping(false);window.setSleeping(false)});
 assert.deepEqual(await idle.evaluate(()=>[g.specials,g.total,g.stock,g.tickets[SPECIAL],shop]),[0,51000,12,1,true]);
 assert.equal(await idle.evaluate(()=>saved===JSON.stringify(g)),true);
 await idle.evaluate(()=>{enter(false);dispatch('orders')});
 await screenshot(idle,'orders');
 await idle.evaluate(()=>dispatch('close'));
 await idle.clock.fastForward(1200);
 await screenshot(idle,'night');
 await idle.locator('#mail').click();
 await screenshot(idle,'inbox');
 await idle.locator('[data-act="reply:1:1"]').click();
 assert.equal(await idle.evaluate(()=>g.city.rep),3);
 await idle.clock.fastForward(125000);
 await idle.locator('#mail').click();
 await idle.locator('[data-act="reply:2:1"]').click();
 await idle.locator('#mail').click();
 await idle.locator('[data-act=contract]').click();
 assert.equal(await idle.evaluate(()=>g.city.contract),true);
 await idle.locator('[data-act=close]').click();
 await idle.evaluate(f=>{
  f.turns[0].state='done';f.turns[0].tokens=1150000;
  receive(f);receive(f);
 },payload);
 await idle.locator('#nav [data-act=partners]').click();
 await idle.locator('[data-act="career:0"]').click();
 await idle.locator('[data-act="appoint:0"]').click();
 await idle.locator('[data-act="train:1"]').click();
 await idle.locator('[data-act="bloom:0"]').click();
 assert.deepEqual(await idle.evaluate(()=>[g.crew[0].hat,g.lead,yieldPer(g),g.careers[0].done]),[6,0,14,1]);
 await screenshot(idle,'career');
 await idle.locator('[data-act="dress:0"]').click();
 await idle.locator('[data-act="wear"]').click();
 await idle.locator('#location').click();
 await screenshot(idle,'news');
 assert.match(await idle.locator('#contents').innerText(),/收工 1 次/);
 await idle.locator('[data-act=close]').click();
 await idle.evaluate(()=>{startNative(saved,false);window.setSleeping(true)});
 assert(await idle.evaluate(()=>ambient.every(a=>a.playState==='paused')));
 assert.deepEqual(await idle.evaluate(()=>[g.city.rep,g.city.contract,g.crew[0].hat,g.lead,g.careers[0].track]),[6,true,6,0,1]);
 await idle.evaluate(()=>{window.setSleeping(false);paintStreet({...cityTime(),light:'day',weather:'阵雨',rush:true,busy:true})});
 assert.equal(await idle.locator('.pedestrian').count(),6);
 assert(await idle.locator('#rain').isVisible());
 await idle.evaluate(()=>show('inbox'));
 assert(await idle.evaluate(()=>ambient.every(a=>a.playState==='paused')));
 await idle.evaluate(()=>dispatch('close'));
 for(const width of [390,432,795,810,1080]){
  await idle.setViewportSize({width,height:width<=432?455:700});
  await idle.evaluate(()=>{g.cash=1234567;g.stock=23456;update()});
  assert(await idle.evaluate(()=>['mail','location','wallet','service','nav'].every(id=>{
   const el=document.getElementById(id),r=el.getBoundingClientRect();
   return r.left>=0&&r.right<=innerWidth&&el.scrollWidth<=el.clientWidth+1&&
    el.contains(document.elementFromPoint(r.left+5,r.top+r.height/2));
  })),width+' game controls');
 }
 assert.deepEqual(errs,[]);
 console.log('PASS · 12 map markers, pan & zoom, compact window, hiring, timed orders, pause & sleep, branch, wardrobe, save/reload, native reconnect');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
