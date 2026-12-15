'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const os=require('node:os');
const fs=require('node:fs');
const {pathToFileURL}=require('node:url');
const {chromium}=require(process.env.PLAYWRIGHT_DIR||'playwright');
async function screenshot(p,name){
 if(!process.env.PREVIEW_DIR)return;
 fs.mkdirSync(process.env.PREVIEW_DIR,{recursive:true});
 await p.evaluate(async()=>{
  await Promise.all([...document.images].map(el=>el.decode().catch(()=>{})));
  await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
 });
 await p.screenshot({path:path.join(process.env.PREVIEW_DIR,name+'.png')});
}
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'});
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'niuma-ui-'));
 try{
  fs.cpSync('Web',path.join(temp,'Web'),{recursive:true});
  const url=pathToFileURL(path.join(temp,'Web','index.html')).href;
  const full={width:1072,height:770};
  const p=await browser.newPage({viewport:full,reducedMotion:'reduce'});
  const errors=[],requests=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.on('request',r=>{if(/^https?:/.test(r.url()))requests.push(r.url())});
  p.setDefaultTimeout(5500);
  p.setDefaultNavigationTimeout(60000);
  await p.addInitScript(()=>{
   const real=Date.now;
   Date.now=()=>real()+Number(sessionStorage.clock||0);
   window.skip=ms=>{sessionStorage.clock=ms+Number(sessionStorage.clock||0);tick()};
  });
  const advance=ms=>p.evaluate(ms=>window.skip(ms),ms);
  const tap=op=>p.locator('button[data-do="'+op+'"]:visible').last().click();
  const close=()=>tap('close');
  const snap=async name=>{
   await p.evaluate(()=>$('toast').hidden=true);
   await screenshot(p,name);
  };
  await p.goto(url);
  assert.deepEqual(errors,[]);
  assert.equal(await p.locator('.site').count(),11);
  assert.equal(await p.locator('.person-pin').count(),3);
  assert.equal(await p.locator('#skyGem stop').first().getAttribute('stop-color'),'#e0fffb');
  assert.equal(await p.evaluate(()=>NF.compute(g)),2);
  await p.evaluate(async()=>{
   for(const name of ['fortified','districts','landmarks','bestiary','people']){
    const image=new Image();image.src=name+'.png';await image.decode();
   }
  });
  assert.equal(await p.locator('.vacant:visible').count(),0);
  assert.equal(await p.locator('#resources .charge i').evaluate(n=>n.style.width),'70.5%');
  await snap('initial');
  await p.locator('.person-pin').first().click();
  assert.match(await p.locator('#body').innerText(),/TOK/);
  await close();
  assert.equal(await p.locator('#wild .roamer').count(),2);
  await p.locator('#prowler').click();await snap('beasts');
  assert.match(await p.locator('#body').innerText(),/暮翼龙/);
  await close();
  await tap('station');
  assert.match(await p.locator('#body').innerText(),/精灵/);
  await p.locator('#body [data-do="village"]').click();
  assert.match(await p.locator('#body').innerText(),/磨坊主米娅/);
  assert.equal(await p.locator('#body [data-do="send:0"]').count(),0);
  await tap('atlas');
  assert.equal(await p.locator('#route .zone').count(),6);
  await p.locator('#route .home-pin').click();
  await tap('tasks');await tap('detail:0');await tap('back');await tap('sources');
  assert.equal(await p.locator('#body .row').count(),9);
  await close();
  await tap('team');await tap('person:1');await tap('chief:1');await tap('dress:1');
  await p.fill('#nickname','小鹏');
  await tap('pick:hat:4');await tap('pick:face:bo');await snap('dress');await tap('wear:1');await close();
  await p.reload();
  assert.deepEqual(await p.evaluate(()=>[g.chief,g.team[1].name,g.team[1].hat,g.team[1].face,g.total]),[1,'小鹏',4,'bo',27050]);
  await tap('place:wall');await snap('wall');await tap('manage');await tap('buildNow:wall:4');
  assert.ok(await p.locator('#walls svg').count());
  await tap('place:wall');await tap('rush:wall');
  assert.equal(await p.evaluate(()=>NF.compute(g)),1);
  await advance(65000);await snap('defense');
  assert.ok(await p.evaluate(()=>NF.online(g)&&!g.auto));
  assert.equal(await p.locator('.scout').count(),1);
  assert.equal(await p.locator('.scout:not(.west),.scout.watching').count(),0);
  assert.equal(await p.locator('.city-gate').count(),1);
  assert.equal(await p.locator('#walls .wall-photo:visible').count(),1);
  const scout=await p.locator('.scout').boundingBox();
  await advance(15000);
  const near=await p.locator('.scout').boundingBox();
  assert.equal(await p.locator('.scout:not(.west),.scout.watching').count(),0);
  const gate=await p.locator('.city-gate').boundingBox();
  const distance=box=>Math.hypot(box.x+box.width/2-gate.x-gate.width/2,box.y+box.height/2-gate.y-gate.height/2);
  assert.ok(distance(near)<distance(scout));
  await advance(15000);
  assert.equal(await p.locator('.scout').count(),0);
  assert.equal(await p.evaluate(()=>g.storms),1);
  await snap('city');
  await tap('plot:8');await tap('place:mill:8');await tap('buildNow:mill:8');
  await advance(40000);
  assert.equal(await p.evaluate(()=>g.plots[8]),'mill');
  assert.equal(await p.locator('[data-do="place:mill"] .structure .photo:visible').count(),1);
  await tap('place:mill');await tap('buildNow:mill:7');await advance(110000);
  assert.equal(await p.evaluate(()=>g.levels.mill),2);
  await tap('village');await snap('village');
  await tap('send:0');await tap('trip');await tap('repeat');await close();
  await tap('atlas');await advance(80000);
  const outbound=await p.locator('.traveler').boundingBox();
  await advance(140000);await snap('journey');
  const halfway=await p.locator('.traveler').boundingBox();
  assert.ok(halfway.y<outbound.y);
  await advance(300000);
  const returning=await p.locator('.traveler').boundingBox();
  assert.ok(returning.y>halfway.y);
  await p.locator('#route .home-pin').click();
  await advance(730000);
  assert.equal(await p.evaluate(()=>g.rounds),2);
  await tap('trip');await tap('cancelTrip');await close();
  for(let i=0;i<6;i++)await tap('step');
  await tap('core');await snap('core');await tap('over');await close();
  assert.ok(await p.evaluate(()=>g.over>g.at));
  await tap('atlas');await snap('atlas');await tap('stage:0');await tap('attune:2');
  await tap('fight:0');await tap('fast');
  await p.waitForFunction(()=>g.fight?.charge===4);
  await tap('burst');await p.waitForFunction(()=>g.report?.win);
  await tap('again');await tap('fight:1');await tap('withdraw');
  assert.equal(await p.evaluate(()=>g.stage),1);
  await p.evaluate(()=>{
   g.stage=5;
   for(const k of ['lab','hospital','mall','pearl']){
    if(!NF.build(g,k))throw Error(k);
    window.skip(9*60000);
   }
  });
  await snap('rich');
  assert.equal(await p.locator('#sites .structure .photo:visible').count(),9);
  assert.equal(await p.locator('#sites .vacant:visible').count(),0);
  await tap('village');
  assert.match(await p.locator('#body').innerText(),/已通车/);
  await close();
  await tap('in');assert.ok(await p.evaluate(()=>zoom>1));
  await tap('home');assert.equal(await p.evaluate(()=>zoom),1);
  await p.setViewportSize({width:432,height:460});
  await snap('mini');
  const visible=await p.locator('#sites button').evaluateAll(nodes=>nodes.every(n=>{
   const r=n.getBoundingClientRect(),x=r.x+r.width/2;
   return x>=0&&x<innerWidth;
  }));
  assert.ok(visible);
  for(const selector of ['.site.occupied','#brain','.person-pin','.gate','.station','.village','#prowler','#drake']){
   const covered=await p.locator(selector).evaluateAll(nodes=>nodes.filter(n=>{
    const r=n.getBoundingClientRect();
    return !n.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
   }).map(n=>n.getAttribute('aria-label')||n.innerText));
   assert.deepEqual(covered,[],selector+' covered: '+covered.join(', '));
  }
  await tap('build');await close();await tap('village');await tap('atlas');await snap('small-map');
  await tap('stage:5');await tap('attune:3');
  await tap('fight:5');await snap('mini-fight');
  await p.setViewportSize(full);
  await snap('fight');
  await p.reload();
  assert.equal(await p.evaluate(()=>g.fight?.driver),3);
  await tap('withdraw');
  await p.emulateMedia({reducedMotion:'no-preference'});
  await p.evaluate(()=>{window.removeEventListener('pagehide',save);localStorage.removeItem(storage)});
  await p.reload();
  const tracks=()=>p.evaluate(()=>['prowler','drake'].map(id=>$(id).style.left));
  const start=await tracks();
  await advance(4000);
  const moved=await tracks();
  assert.ok(moved.every((x,i)=>x!==start[i]));
  await p.evaluate(()=>window.setSleeping(true));
  await advance(5000);
  assert.deepEqual(await tracks(),moved);
  await p.evaluate(()=>window.setSleeping(false));
  assert.notDeepEqual(await tracks(),moved);
  await p.evaluate(()=>{window.removeEventListener('pagehide',save);localStorage.setItem(storage,'broken')});
  await p.reload();
  assert.deepEqual(await p.evaluate(()=>[hasSave,localStorage.getItem(storage)]),[false,'broken']);
  assert.deepEqual(errors,[]);assert.deepEqual(requests,[]);
  console.log('Browser checks passed · map, lifelines, real-time UI, combat, outfits, save and compact layout.');
 }finally{
  await browser.close();
  fs.rmSync(temp,{recursive:true,force:true});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
