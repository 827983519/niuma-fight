const assert=require('node:assert/strict');
const path=require('path');
const {pathToFileURL}=require('url');
const {chromium}=require(process.env.PLAYWRIGHT_DIR||'playwright');
const screenshot=async(p,name)=>{if(process.env.PREVIEW_DIR)await p.screenshot({path:path.join(process.env.PREVIEW_DIR,name+'.png')})};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 try{
 const url=pathToFileURL(path.resolve('Web/index.html')).href;
 const p=await browser.newPage({viewport:{width:1072,height:770},reducedMotion:'reduce'});
 const errs=[];p.on('pageerror',e=>errs.push(e.message));p.setDefaultTimeout(8000);p.setDefaultNavigationTimeout(30000);
 const tap=async op=>p.locator('button[data-act="'+op+'"]:visible').last().click();
 await p.goto(url);
 assert.equal(await p.locator('.pin').count(),7);
 await screenshot(p,'map');
 await tap('in');assert(await p.evaluate(()=>zoom>1));
 await p.mouse.move(325,450);await p.mouse.down();await p.mouse.move(455,480,{steps:5});await p.mouse.up();
 assert(await p.evaluate(()=>dx!==0));
 await tap('center');
 await tap('shop');await screenshot(p,'kitchen');
 await tap('orders');await tap('order:0');await tap('side:0');await tap('serve');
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
  assert(await p.evaluate(()=>[...document.querySelectorAll('#bottom > *, #game >header>*, .pin:not([hidden])')].every(e=>{
   const r=e.getBoundingClientRect();return r.x>=-1&&r.right<=innerWidth+1&&r.top>=-1&&r.bottom<=innerHeight+1
  })),width+' layout');
  await tap('shop');await tap('orders');await tap('close');await tap('shop');
 }
 const live=await browser.newPage({viewport:{width:1072,height:760}});
 live.on('pageerror',e=>errs.push(e.message));
 await live.addInitScript(()=>{window.sent=[];window.webkit={messageHandlers:{line:{postMessage:d=>{window.sent.push(d)}}}}});
 await live.goto(url);
 const now=Math.floor(Date.now()/1000);
 const t={id:'b',thread:'1',state:'running',start:now,seen:now,tokens:38610,events:[{stop:1,at:now,name:'编辑文件'}],project:'<b>我的项目</b>'};
 const payload={turns:[t],now,day:0,windows:1,ok:true,available:['Codex']};
 await live.evaluate(f=>{startNative('',false);receive(f);receive(f)},payload);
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
 assert.deepEqual(errs,[]);
 console.log('PASS · UI gameplay, pan & zoom, compact window, hiring, auto-sales, branch, human wardrobe, save/reload, mock native reconnect');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
