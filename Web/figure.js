'use strict';
// Local coordinates are in centimetre-like drawing units with (0,0) at the feet.
// The same articulated figure is used on both maps and in the fitting room.
const Figure=(()=>{
 const palettes=[
  ['#24be93','#116b65','#afffe2'],['#fb8239','#9e4025','#ffe2a2'],
  ['#289cf2','#1958af','#a3f4ff'],['#9963ec','#553496','#f1c8ff'],['#f9b52a','#a96222','#fff7af']
 ];
 const paths=new Map();
 function draw(canvas,a,pose='idle',phase=0,left=false,site=-1){
  const c=canvas.getContext('2d');
  const [coat,shade,light]=palettes[a.color]||palettes[2];
  const ink='#17293f',white='#fff9ec';
  const skin=['#ffc08b','#ef9e67','#ffd7b0','#be754d'][a.skin]||'#ffc08b';
  const darkSkin=['#b55d3e','#a34c30','#c47550','#82432b'][a.skin]||'#b55d3e';
  const f=a.face,grey=f==='bo'||f==='fang',hair=grey?'#596075':'#201f30';
  const gloss=grey?'#d5d9e4':'#474056';
  const walk=['walk','travel','carry'].includes(pose),carry=pose==='carry';
  const work=pose==='work',pick=pose==='collect',wave=pose==='wait';
  const stride=walk?Math.sin(phase):0,bend=pick?.5+.5*Math.sin(phase):0;
  const drop=walk?2*stride*stride:pick?3+13*bend:Math.sin(phase)*.55;
  const suit=a.suit,cloth=suit===1?ink:suit===3?white:coat;
  c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,canvas.width,canvas.height);
  c.scale(canvas.width/100,canvas.height/120);c.translate(50,109);
  c.lineJoin='round';c.lineCap='round';c.scale(left?-1:1,1);
  function path(d,color,border='',w=1.6){
   if(!paths.has(d))paths.set(d,new Path2D(d));
   const p=paths.get(d);
   if(color){c.fillStyle=color;c.fill(p)}
   if(border){c.lineWidth=w;c.strokeStyle=border;c.stroke(p)}
  }
  function oval(x,y,w,h,color){
   c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,2*Math.PI);c.fill();
  }
  function line(x,y,u,v,width,color){
   c.beginPath();c.moveTo(x,y);c.lineTo(u,v);
   c.strokeStyle=color;c.lineWidth=width;c.stroke();
  }
  function leg(side){
   const near=side===-1,step=stride*side;
   const lift=walk?Math.max(0,Math.cos(phase)*side)*8:0;
   const x=side*6+step*(carry?10:14),y=-6-lift;
   const knee=side*5+step*7+lift*.76+11*bend,ky=-21+drop*.5-lift*.4;
   line(side*5,-39+drop,knee,ky,12,ink);
   line(knee,ky,x,y,10,ink);
   if(near){
    line(-6,-40+drop,knee-1,ky,7,'#374964');
    line(knee-1,ky,x-1,y-2,5,'#2d415e');
    line(-9,-39+drop,knee-4,ky-3,1.4,'#6c86a0');
   }
   c.save();c.translate(x,y);c.rotate(lift*.046);
   path('M-5 -1L3 -3L7 0Q12 0 11 5H-5Z',ink,ink);
   path('M-5 2L11 2L11 5H-5Z',white);
   line(1,-1,5,0,2,coat);c.restore();
  }
  function arm(near){
   const side=near?-1:1;
   let sx=side*10,sy=-25,ex=side*(10+stride*9),ey=-11;
   let x=side*(10+stride*14)+5,y=1-Math.abs(stride)*4;
   if(pick){ex=side*8+6;ey=-11;x=side*6+16;y=-5+12*bend}
   if(carry||work){
    ex=side*10+3;ey=-10;
    x=near?4:24;y=work?-17+(near?Math.sin(phase*3)*2:0):-10;
   }
   if(wave&&!near){ex=21;ey=-30;x=22+Math.sin(phase)*6;y=-44}
   const sleeve=near?cloth:shade;
   line(sx,sy,ex,ey,11,ink);line(ex,ey,x,y,9.5,ink);
   line(sx,sy,ex,ey,8,sleeve);line(ex,ey,x,y,6.4,suit===3?skin:sleeve);
   if(near)line(sx-3,sy,ex-3,ey,1.6,suit===1?'#7d92af':light);
   line(sx*.66+ex*.34-3,sy+5,sx*.66+ex*.34+3,sy+5,3,suit===3?ink:light);
   oval(x,y,4.6,4.7,darkSkin);oval(x+.5,y-.8,3.9,3.7,skin);
  }
  function head(){
   c.save();c.translate(1,-45);c.rotate(work||pick?.16:-.03);
   if(f==='yu'){
    c.save();c.translate(-13,-10);c.rotate(stride*.25+drop*.011);
    path('M3 0Q-10 -6 -10 10Q-9 28 -15 30Q-4 30 0 18L5 3Z',hair,ink);
    path('M-8 15Q-9 2 -2 2L-5 9Z',gloss);oval(0,2,4,5,coat);c.restore();
   }
   if(f==='fang')oval(-13,9,8,9,hair);
   if(f==='mei')path('M-13 -9Q-26 16 -14 18L12 16Q22 12 14 -7Z',hair,ink);
   path('M-14 -5Q-16 -19 3 -18Q18 -18 16 2L15 10Q5 23 -8 13L-12 8Z',skin,ink,2);
   path('M-12 -4Q-2 -16 13 -9L15 5L10 -3L3 -2L-4 4L-4 11L0 16L-9 12Z',darkSkin);
   oval(-11,5,4,5,skin);
   path('M-11 2L-15 4Q-23 -14 -7 -18Q11 -26 17 -9L16 1L11 -6Q0 -4 -6 -9L-9 5Z',hair);
   if(f==='lin'){
    path('M-16 0L-22 -3L-17 -6L-21 -13L-13 -13L-12 -19L-4 -17Q7 -25 18 -17L15 -14L20 -8L14 -6L8 -10Q4 -1 -4 0L-2 -6L-10 0Z',hair,ink);
    path('M-17 -11Q-8 -11 -2 -16Q8 -22 15 -16Q4 -16 0 -10L0 -14L-12 -7Z',gloss);
   }else if(f==='xia'){
    path('M-15 -8Q-14 -20 0 -18Q13 -18 15 -10L8 -13L-10 -12Z',gloss);
   }else if(f==='bo'){
    path('M-15 1Q-23 -21 2 -20Q18 -21 16 -6Q7 -12 -5 -8Z',gloss);
    path('M-10 -13Q1 -19 14 -13L0 -14Z',white);
    path('M-1 11Q5 4 13 10L10 12L6 10L0 13Z',hair);
   }else{
    path('M-16 8Q-22 -13 -5 -19Q13 -24 17 -7Q11 -7 8 -12Q-1 -1 -16 8Z',gloss);
    path('M-16 4Q-15 -8 7 -16Q-1 -8 -4 -3L-3 -9Z',grey?white:hair);
   }
   for(const x of [1,12]){
    line(x-2,-1,x+1,-1.5,1.7,hair);
    oval(x,3,1.8,2.45,ink);oval(x+.4,2,.65,.8,white);
   }
   if(f!=='bo')path('M4 10Q7 12 10 9','','#964631',1.25);
   oval(-3,7,2.6,1.3,'#e78466');c.restore();
  }
  oval(1,0,24,6,'#20364c54');oval(0,-.5,16,3.5,'#172b4559');
  leg(1);leg(-1);
  c.save();c.translate(-4*bend,-39+drop);c.rotate(pick?.24+bend*.39:walk?.065:0);
  if(pose==='travel'||pick||carry){
   path('M-18 -31Q-23 -29 -22 -21L-21 -4L-13 -1L-6 -7V-28Z','#bb6627',ink,2);
   line(-20,-24,-12,-24,5,'#ffc85e');line(-19,-16,-16,-16,3,white);
  }
  arm(false);
  path('M-12 -25Q-12 -32 1 -33Q15 -32 14 -24L12 -11L14 1L-12 1L-10 -13Z',cloth,ink,2.5);
  path('M-10 -24L-4 -12L-3 -4L13 -4L13 0H-11Z',suit===3?ink:shade);
  if(suit===1){
   path('M-4 -31L6 -14L12 -31Z',white);
   path('M-10 -28L-3 -32L6 -12L-6 -22L-3 -24Z',coat);
   path('M4 -27L6 -30L8 -27L6 -18Z',shade);
  }else if(suit===2){
   path('M-10 -21Q-22 -30 -14 -34L11 -32L15 -28L5 -22Z',shade,ink);
   path('M-12 -28L4 -23L12 -29M2 -23V-12M7 -23V-14','',white,2);
   path('M-4 -8L0 -12H9L12 -8Z',light);
  }else if(suit===0){
   line(5,-29,5,-3,2,ink);line(-10,-18,12,-18,4,white);
   path('M-5 -33L5 -23L13 -32L8 -19L1 -20Z',ink);
  }else for(let y=-24;y<-3;y+=8)line(-9,y,11,y,3.5,ink);
  if(a.hat){
   oval(-3,-20,5,5,shade);c.fillStyle=white;c.font='bold 8px sans-serif';c.textAlign='center';
   c.fillText(['','◆','★','≡','✦','⬟','⬢'][a.hat]||'',-3,-17);
  }
  head();
  if(carry){
   if(site===1)path('M4 -21L5 -31L11 -27L16 -36L22 -27L29 -30L27 -18Z','#ffcb33','#ab4f0c',2);
   else for(const [x,y] of [[9,-22],[21,-23],[16,-28]]){
    line(x,y,x+7,y-2,10,'#843e1b');oval(x,y,5,5,'#ffc26c');oval(x,y,2,2,'#c67432');
   }
   path('M1 -23H30L27 -5H3Z','#be6729','#532d22',2);
   path('M1 -23H30V-18H1ZM4 -12H27V-8H4Z','#ffca68');
   line(9,-22,9,-6,3,ink);line(23,-22,23,-6,3,ink);
  }else if(work){
   path('M5 -13L11 -27L29 -28L24 -13Z','#61eeff',ink,2.8);line(15,-24,23,-24,2,white);
  }else if(pick){
   c.save();c.translate(10,-6+12*bend);
   if(site===1)path('M-2 -4L6 -10L12 -1L4 5Z','#ffce54','#94440e');
   else{line(0,0,14,-2,9,'#975028');oval(0,0,4,4,'#ffcc81')}
   c.restore();
  }
  arm(true);c.restore();
 }
 return {draw};
})();
