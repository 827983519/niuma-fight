'use strict';
// All parts share one rig. Feet use map coordinates, the upper body pivots at
// the pelvis, and the face follows the gaze rather than mirroring the sprite.
const Figure=(()=>{
 const ink='#172542',milk='#fffcf1';
 const colors=[
  ['#99ffda','#20b994','#126d71','#123f52'],
  ['#ffdb78','#ff8341','#be4330','#71283a'],
  ['#91efff','#2995f4','#2754b3','#193674'],
  ['#e0c7ff','#a37bfa','#6645be','#3b296b'],
  ['#fff29c','#ffc348','#cf732c','#793b2a']
 ];
 const skins=[
  ['#fff1c9','#ffbe88','#d37a56','#924338'],
  ['#ffe5ae','#f2ab72','#c36b44','#8d4639'],
  ['#fff7e6','#ffd3ab','#e69779','#aa5747'],
  ['#ffdfaf','#eca276','#b95e43','#803330']
 ];
 const paths=new Map();
 const {mix,foot,joint}=Motion;
 function draw(canvas,a,m,site=-1){
  const c=canvas.getContext('2d');
  const {clock,cycle,step,strength,breath,bob,weight,work,wave,carry,pack,dig,crouch,take}=m;
  const yaw=Math.abs(m.turn),face=a.face;
  const silver=face==='bo'||face==='fang',woman=['yu','mei','fang'].includes(face);
  const [gleam,accent,marine,deep]=colors[a.color]||colors[2];
  const [light,skin,tan,rose]=skins[a.skin]||skins[0];
  const suit=a.suit;
  const hair=silver?['#fffffb','#d6dae6','#8a92ab','#545977']:
   face==='mei'?['#bd7963','#773d3b','#48283a','#27182b']:['#747c99','#424460','#22243e','#101328'];
  const jacket=suit===1?['#71829e','#394a6e','#233253','#14203d']:
    suit===3?['#ffffff','#fff9e4','#c6d0e1','#72839c']:[gleam,accent,marine,deep];
  c.setTransform(1,0,0,1,0,0);
  c.clearRect(0,0,canvas.width,canvas.height);
  c.scale(canvas.width/100,canvas.height/120);c.translate(50,109);
  c.scale(m.turn<0?-.939:.939,.939);
  c.lineCap='round';c.lineJoin='round';
  function paint(p,color,edge,width=1){
   if(color){c.fillStyle=color;c.fill(p)}
   if(edge){c.lineWidth=width;c.strokeStyle=edge;c.stroke(p)}
  }
  function path(d,...inks){
   if(!paths.has(d))paths.set(d,new Path2D(d));
   paint(paths.get(d),...inks);
  }
  function oval(x,y,w,h,...inks){
   const p=new Path2D();p.ellipse(x,y,w,h,0,0,Math.PI*2);paint(p,...inks);
  }
  function box(x,y,w,h,r,...inks){
   const p=new Path2D();
   if(p.roundRect)p.roundRect(x,y,w,h,r);
   else p.rect(x,y,w,h);
   paint(p,...inks);
  }
  function stops(gradient,inks){
   inks.forEach((col,i)=>gradient.addColorStop(i/(inks.length-1),col));return gradient;
  }
  const gradient=(x,y,u,v,...inks)=>stops(c.createLinearGradient(x,y,u,v),inks);
  const glow=(x,y,r,...inks)=>stops(c.createRadialGradient(x,y,0,x,y,r),inks);
  function pivot(x,y,angle=0){c.save();c.translate(x,y);c.rotate(angle)}
  function head(){
   const hairColor=glow(-6,-17,28,...hair);
   const locks=gradient(-6,-22,2,3,hair[0],hair[1],hair[2],hair[3]);
   const smile=face==='yu'||face==='mei'||wave>.7;
   const look=yaw*5.6+Math.sin(clock*1.9)*.55*(1-work);
   if(face==='yu'){
    pivot(-13,-9,.15+Math.sin(6.283*cycle-.7)*strength*.28+.08*breath+crouch*.4);
    path('M3 0C-15 -8 -12 14 -19 27C-13 27 -6 24 -3 14Q-4 21 -8 26C3 22 -1 6 6 4Z',
     gradient(-13,1,0,8,hair[1],hair[2],hair[3]),hair[3],.8);
    path('M-7 2Q-13 12 -13 19Q-5 10 -7 2',hair[1]);
    oval(0,1,3,5,accent);c.restore();
   }
   if(face==='fang')oval(-13,9,9,9,glow(-17,3,16,...hair));
   if(face==='mei')path('M-18 -9Q-22 4 -22 14Q-19 22 0 19Q23 20 20 7L16 -8Z',locks,hair[3],1);
   const width=face==='xia'?1.06:woman?.94:1;
   c.scale(width,1);
   oval(0,-4,18.4,17.9,hairColor,hair[3],.75);
   oval(15,4,3.1,4.4,skin,rose,.7);
   path('M-16 -6C-15 -21 14 -23 16 -7C18 1 17 10 11 14Q5 19 -2 16Q-15 13 -16 -2Z',
    glow(6,-2,24,light,skin,tan,rose),'#723c3a',.9);
   oval(-14.2,4.7,4.2,4.9,glow(-15,2,6,light,skin,tan),tan,.6);
   oval(-14.4,5.3,1.8,2.6,tan);
   if(woman)oval(-14,9.2,1.55,1.55,'#fff0a2');
   pivot(look,1.1+2.3*work+1.4*dig);
   for(const sign of [-1,1]){
    const far=sign===1?yaw:0;
    pivot(sign*(6.45-1.4*far),2.25-.5*far,sign*-.045);
    c.scale(1-.24*far,1);
    oval(0,4.3,4.7,2.8,glow(0,4,4,'#ff775b99','#ed6f5e00'));
    const eyes=1-m.blink;
    if(eyes>.14){
     pivot(.5,.3);c.scale(1,eyes*(silver?.78:1));
     oval(.1,0,3.18,3.22,'#fff8e7');
     oval(.6,0,2.55,3.18,gradient(0,-1,0,3,ink,'#844338'));
     oval(.65,-.4,1.67,2.28,'#201c2e');
     oval(1.35,-1.45,.96,.99,'#fff');
     oval(-.2,1.6,.55,.42,'#ffd886');
     path('M-3 -1.3Q-.4 -4.7 3 -1.4',null,hair[3],1.05);
     c.restore();
    }else path('M-3 0Q0 2 3 0',null,hair[3],1.5);
    pivot(0,-5.4-.6*wave,sign*(.28-.1*work));c.scale(sign,1);
    path('M-3.5 0Q.5 -2.5 4 0Q1.5 -.6 -3.4 .8Z',silver?'#555572':hair[2],hair[2],woman?.48:1);
    c.restore();c.restore();
   }
   path('M1 2Q1 4 2.6 5Q1 6 -.8 5',tan);
   if(face==='bo'){
    path('M-7 10Q-3 4 1 6Q6 4 9 10L2 9L1 8Q-2 10 -7 10Z',gradient(0,5,0,10,hair[0],hair[2]),hair[2],.45);
    path('M-2 10Q1 11.8 4 10',null,rose,.8);
   }else{
    path(smile?'M-3 8.5Q1 10 5.2 8Q1.6 14 -3 8.5Z':'M-2 9Q1.7 11.3 5.4 8.2',
     smile?'#b74642':null,'#8b3934',1);
    if(smile)path('M-2 8.8Q1.8 10 4.5 8.4Q1 11.4 -2 8.8',milk);
   }
   c.restore();
   // Sculpt the hairline independently of the face so the eyes can turn.
   if(face==='lin'){
    path('M-14 4Q-15 -4 -21 -6L-18 -7Q-23 -11 -22 -17Q-18 -14 -12 -19Q-6 -25 2 -23Q9 -25 15 -21L12 -20Q21 -18 19 -9L16 -2Q15 -9 9 -13Q8 -8 -1 -5L3 -11Q-3 -5 -10 -5Q-14 -2 -12 4Z',locks,hair[3],.9);
    path('M-18 -13Q-12 -16 -8 -20Q-2 -23 5 -21Q-4 -21 -11 -11L-10 -15ZM-5 -10Q6 -22 13 -18Q6 -18 2 -12L4 -16Z',hair[0]+'b0');
    path('M-18 -9Q-10 -10 -6 -15Q-8 -8 -15 -5ZM2 -14Q3 -8 -3 -5Q1 -10 2 -14',hair[2]);
   }else if(face==='yu'){
    path('M-14 4Q-21 -4 -16 -13C-13 -25 14 -27 18 -10L17 0Q14 -6 8 -10Q6 -6 1 -5L4 -12Q-9 1 -8 6Q-11 2 -8 -5Q-14 -1 -14 4Z',locks,hair[3],.85);
    path('M-16 -6Q-13 -21 4 -20Q-9 -17 -16 -6ZM-10 -8Q-4 -17 4 -18L1 -17Z',hair[0]+'a1');
   }else if(face==='xia'){
    path('M-14 3Q-23 -10 -13 -18Q-1 -25 13 -17Q17 -15 17 -4Q14 -12 9 -11Q2 -10 -7 -12Q-13 -11 -14 3Z',locks);
   }else if(face==='bo'){
    path('M-14 4Q-18 0 -19 -9Q-18 -21 -3 -22Q18 -24 18 -9L16 -4Q15 -12 6 -11Q-12 -14 -14 4',locks);
    path('M-16 -6Q-14 -19 0 -20L-6 -16Q5 -22 12 -16Q-3 -18 -16 -6',hair[0]);
   }else{
    path('M-14 8Q-24 4 -17 -11Q-10 -25 6 -21Q20 -20 19 2Q15 -9 7 -12Q0 -4 -11 -2Z',locks,hair[3],.85);
    path('M-19 3Q-17 -17 3 -20Q-11 -14 -12 -7L-6 -11Q-9 -5 -19 3',hair[0]+'aa');
   }
  }
  // Taper each section along its two joints and round the overlap at the elbow/knee.
  function segment(x,y,u,v,r,s,palette,near){
   const len=Math.hypot(u-x,v-y);
   pivot(x,y,Math.atan2(x-u,v-y));
   const shape=new Path2D();
   shape.moveTo(-r,0);shape.bezierCurveTo(-r,-1.32*r,r,-1.32*r,r,0);
   shape.lineTo(s,len);shape.bezierCurveTo(s,len+1.18*s,-s,len+1.18*s,-s,len);shape.closePath();
   const [a,b,d,e]=palette;
   paint(shape,gradient(-r,0,r,1,...(near?[d,b,b,a]:[e,d,d,b])));
   c.restore();
  }
  const denim=['#708ab1','#384e74','#233557','#15223e'];
  const lean=weight*strength;
  const rest=(1-strength)*(1-dig)*(1-work)*(1-wave)*(1-carry);
  const sway=rest*Math.sin(clock*1.9)+strength*Math.sin(cycle*6.283)*.75;
  const hips=-38.7+2.2*strength-bob+16.5*crouch+carry*2.1;
  const spine=-4*crouch-yaw*carry*1.5+sway;
  function leg(side){
   const near=side<0;
   const sole=foot(cycle,side,step,strength);
   const spread=7.2-yaw*2.5;
   const ankle=side*spread+sole.x*m.forward+side*(1-strength)*(near?1:1.6);
   const floor=(near?1.5*yaw:-1.5*yaw)+m.depth*sole.x*.56;
   const py=floor-5-sole.lift;
   const hipX=spine+side*spread*.91;
   const [kx,ky]=joint(hipX,hips,ankle,py,18,17,.18+.5*yaw);
   oval(ankle+1.6,floor+1,8-sole.lift*.45,2.6,'#18274738');
   segment(hipX,hips,kx,ky,7.3,6.1,denim,near);
   segment(kx,ky,ankle,py-1,6,4.5,denim,near);
   pivot(ankle,py,sole.roll);
   box(-4.8,-6,9.6,5,1.2,near?denim[2]:denim[3]);
   box(-4.4,-2,9,4,1,milk);
   c.scale(.8+.2*yaw,1);
   path('M-5.5 -1Q-3 -4 3 -3L7 -.7Q14 0 12 5Q6 7 -6 5Z',gradient(3,-4,4,6,marine,deep,ink),ink,.8);
   path('M-6 2.4Q2 4.2 12 2L12 5Q3 6.8 -6 5Z',gradient(0,3,0,7,milk,'#a5bcd2'));
   path('M-5 -1H-2L0 1L5 -1L3 2H-5Z',gleam);
   path('M4 -2L2 0M7 -.5L5 1',null,milk,.85);c.restore();
  }
  function backpack(){
   pivot(-10-3*yaw,-18+1.3*Math.sin(12.56*cycle-1)*strength,-.13+breath*.05);
   c.globalAlpha=pack;
   box(-10,-14,17,30,5.2,gradient(-10,-5,7,-7,'#663a2c','#cf692b','#e69a4f','#683529'),ink,1.1);
   box(-10,-14,15,9,3,gradient(0,-14,0,-5,'#ffe282','#e58227','#ac511d'));
   box(-11,0,12,11,2.8,gradient(-10,0,1,1,'#974729','#ff9b37','#b65a31'));
   box(-8,-9,3,6,1,milk);
   box(-11,.7,11,2,1,'#ffd374');
   c.restore();
  }
  function shirt(){
   const [hi,mid,lo,base]=jacket;
   const cloth=glow(8,-24,33,hi,mid,lo,base);
   path('M-13 -22Q-14 -31 -4 -32L6 -32Q15 -31 14 -20L13 -8Q16 2 12 4Q2 6 -12 4Q-16 2 -13 -9Z',cloth,ink,.95);
   path('M-12 -4Q-3 1 13 -3L13 3Q3 5 -13 3Z',base);
   if(suit===3){
    for(let y=-22;y<-1;y+=7)box(-13,y,26,3.4,1,marine);
   }
   pivot(4*yaw,0);
   if(suit===1){
    path('M-9 -30L1 -8L8 -30Z',gradient(0,-30,1,-10,'#c7d7ed',milk));
    path('M0 -26L-2 -23L0 -9L3 -22L1 -26Z',accent);
    path('M-8 -31L2 -7L-10 -20L-7 -22L-12 -23ZM7 -31L2 -8L10 -21L7 -22L9 -24Z',gradient(-9,-28,8,-12,hi,marine,base));
    path('M1 -8V3',null,ink,.8);
    box(-8,-13,6,1,1,gleam);
   }
   if(suit===0){
    path('M0 -26V2M-13 -18H9',null,milk,2.5);
    path('M-9 -31L0 -22L8 -31L9 -25L0 -20L-10 -26Z',deep);
    box(-10,-14,7,6,1.3,marine);box(2,-14,6,6,1.2,marine);
   }
   if(suit===2){
    path('M-10 -5L-5 -11L4 -11L8 -5Q1 -2 -10 -5',gradient(0,-12,2,-5,accent,marine));
    path('M-12 -26Q-7 -22 1 -22Q7 -23 9 -28L8 -31L-12 -32Z',deep);
    path('M-3 -24Q-3 -16 -1 -15M5 -24L6 -17',null,milk,1.65);
   }
   c.restore();
   if(pack>.01){
    c.save();c.globalAlpha=pack;
    path('M-10 -28Q-6 -19 -9 -5M10 -28Q9 -21 11 -13',null,'#293653',3.5);
    path('M-10 -28Q-6 -19 -9 -5',null,'#b8c7dc',1);
    c.restore();
   }
   if(a.hat){
    const x=7+yaw;
    oval(x,-17,3.65,3.7,deep,'#ffffffa6',.55);
    c.font='bold 5.8px sans-serif';c.fillStyle=milk;c.textAlign='center';
    c.fillText(['','◆','★','≡','✦','⬟','⬢'][a.hat]||'',x,-14.9);
   }
   // Neck and layered collar.
   box(-4,-36,10,9,3,gradient(0,-30,0,-26,tan,skin));
   if(suit===2){
    path('M-11 -23Q-20 -25 -17 -34Q-11 -41 6 -32L11 -28Q6 -19 -11 -23Z',
     gradient(-12,-34,1,-20,gleam,accent,marine),deep,.85);
    path('M-14 -32Q-10 -24 4 -25',null,gleam,1.2);
   }
  }
  function crystal(){
   path('M-7 -1L-1 -9L6 -5L7 1L2 6L-6 4Z',gradient(-6,-9,4,6,'#fff694','#ffb528','#f47716'),'#99482a',1);
   path('M-7 -1L-1 -9L-1 -1L6 -5L0 3Z',milk);
  }
  function log(){
   path('M-7 -5L9 -7Q15 -5 12 3L-6 5Z',gradient(0,-7,1,4,'#ffbf55','#af5828','#6c3022'),'#6e3026',.7);
   oval(-6,0,5.4,5.3,'#ffcc79','#80391c',1.3);
   oval(-6,0,2.6,2.7,'#cc752d');
  }
  function cargo(){
   pivot(13,-9+.6*breath);
   for(const [x,y] of [[-4,-10],[6,-11],[0,-16]]){
    pivot(x,y);if(site===1)crystal();else log();c.restore();
   }
   path('M-15 -14H16L14 4L-14 4Z',gradient(0,-12,0,4,'#ce7122','#a4471c','#733629'),'#4b2f32',1.2);
   box(-16,-14,32,4,1,'#ffbd54');box(-14,-2,28,4,1,'#ffb248');
   for(const x of [-9,8])box(x,-14,3.6,18,1,'#3e4350');
   c.restore();
  }
  function tablet(){
   pivot(15,-19,-.05+breath*.055);
   path('M-12 5L-7 -9L13 -9L10 6Z',gradient(0,-10,0,7,'#635e85',ink,'#314768'),ink,.9);
   path('M-9 3L-5 -7L11 -7L8 4Z',gradient(2,-7,7,3,'#89fff1','#369cff'));
   path('M-4 -3H7M-5 0H2',null,milk,1.1);c.restore();
  }
  function arm(side){
   const near=side<0;
   const sx=side*(12.2-2.3*yaw)+side*lean*1.6,sy=-23.6-side*lean;
   const swing=lean*(10.7+1.4*pack);
   const pump=side*swing;
   let x=near?sx+swing+3:sx-swing*.82+5;
   x+=(near?-1:1)*rest*.7;
   let y=2.4-Math.abs(pump)*.21+side*breath;
   if(near)y-=Math.max(0,swing)*.58;
   else y-=Math.max(0,-swing)*.73;
   function target(u,v,amount){x=mix(x,u,amount);y=mix(y,v,amount)}
   if(!near)target(28+3*Math.sin(clock*8),-45-1.9*Math.cos(clock*8),wave);
   if(near)target(-11+1.2*breath,-3+1.2*sway,rest);
   target(near?5:23,near?-18+2.3*Math.sin(clock*10):-15,work);
   target(near?2:25,-7,carry);
   const lift=take*(1-crouch);
   target(near?6+4*crouch:19,-4+11*crouch-6*lift,dig);
   const [ex,ey]=joint(sx,sy,x,y,14,15,near?-.74:.8);
   segment(sx,sy,ex,ey,6.7,5.25,jacket,near);
   segment(ex,ey,x,y-1,5.5,4.2,suit===3?[light,skin,tan,rose]:jacket,near);
   if(suit===0||suit===3){
    pivot(sx+(ex-sx)*.52,sy+(ey-sy)*.52,Math.atan2(sx-ex,ey-sy));
    box(-5.9,-1.7,11.9,3.7,1,suit===3?marine:milk);c.restore();
   }
   pivot(x,y,Math.atan2(ex-x,y-ey));
   if(suit!==3)box(-4.6,-5.5,9.2,5,1.6,suit===1?milk:marine);
   if(wave>.55&&!near)for(let finger=0;finger<4;finger++){
    pivot((finger-1.5)*1.85,4,(1.5-finger)*.17);
    box(-1.15,0,2.28,finger===0?4:5.35,1,skin);c.restore();
   }
   oval(0,.8,4.6,wave>.6&&!near?6:4.7,glow(2,-1,8,light,skin,tan),rose,.55);
   oval(near?2.5:-2.5,-.1,2.55,2.95,skin);c.restore();
  }
  const shade=glow(0,0,24,'#10234299','#0d2d4855','#05153a00');
  pivot(0,1);c.scale(1.21,.32);oval(0,0,25,24,shade);c.restore();
  leg(1);leg(-1);
  const tilt=.055*strength+.016*breath+.62*crouch+.1*work-.074*carry+.014*lean-.021*sway;
  pivot(spine,hips-breath,tilt);
  if(pack>.01)backpack();
  arm(1);shirt();
  pivot(yaw*1.1-.56*lean,-46.2+breath*.26+bob*.31,-.62*tilt+.019*lean+.04*breath+.126*work+.235*crouch-.04*sway);
  head();c.restore();
  if(carry>.02){c.save();c.globalAlpha=carry;cargo();c.restore()}
  if(work>.02){c.save();c.globalAlpha=work;tablet();c.restore()}
  if(take>.02){
   pivot(15,1+6*crouch-12*take*(1-crouch),-.15);
   c.globalAlpha=take;if(site===1)crystal();else log();c.restore();
  }
  arm(-1);c.restore();
 }
 return {draw};
})();
