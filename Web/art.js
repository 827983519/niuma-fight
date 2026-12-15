'use strict';
const ivory='#fff9df', amber='#ffbd43';
function pen(canvas,size,scale){
 canvas.width=canvas.height=size*scale;
 const c=canvas.getContext('2d');c.scale(scale,scale);c.lineJoin='round';c.lineCap='round';
 return {c};
}
// Layered portraits and full-body sprites share their rig. Outfits, appearance and
// tool provider are independent, including when a live project changes stations.
function human(el,a,pose='normal'){
 const c=pen(el,96,3).c;c.lineWidth=2.2;
 const {face='lin',hat=0,color=0,skin=0,suit=0}=a;
 const [tone,shadow]=[['#ffdfbe','#e69873'],['#f5bd88','#ce805b'],['#b9744e','#884735'],['#ffecda','#eba788']][skin]||['#ffdfbe','#e69873'];
 const top=colors[color],line='#383135';
 const hair=({lin:'#493631',yu:'#382f36',bo:'#dde1da',mei:'#8e6254',fang:'#afa89e',xia:'#242d3a'})[face]||'#493631';
 const age=face==='bo'||face==='fang',bob=face==='yu'||face==='mei'||face==='fang';
 function draw(fill,outline=line){if(fill){c.fillStyle=fill;c.fill()}if(outline){c.strokeStyle=outline;c.stroke()}}
 function oval(x,y,w,h,col,l=line){c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);draw(col,l)}
 function box(x,y,w,h,rr,col,l=line){c.beginPath();c.roundRect(x,y,w,h,rr);draw(col,l)}
 function path(d,col,l=line){const p=new Path2D(d);if(col){c.fillStyle=col;c.fill(p)}if(l){c.strokeStyle=l;c.stroke(p)}}
 if(bob){
   if(face==='mei'){oval(74,30,13,16,hair);oval(22,30,13,16,hair)}
   box(14,13,68,56,23,hair);
   if(face==='yu'){oval(69,17,12,11,hair);path('M64 18L75 25',null,top)}
 }
 for(const x of [31,51]){box(x,78,14,15,5,'#3e4b5c');box(x-1,87,16,7,3,'#fff5d6')}
 box(27,56,42,30,11,top);
 if(suit===0){
  path('M34 58L39 59L41 68H55L57 59H62V84H34Z','#fcf2d7');
  box(41,73,14,8,3,top,null);oval(48,76,2,2,'#f4ce5c',null)
 }else if(suit===1){
  path('M35 61L48 80L61 61Z','#fffdfa');path('M48 65L44 69L48 78L52 69Z','#c95338');
  path('M30 62L38 76L32 73M66 62L58 76L63 73',null,line)
 }else if(suit===2){
  path('M33 58Q25 68 47 69Q72 69 63 58Z',top);
  path('M43 68V74M53 68V74M39 80L42 77H54L57 80',null,'#fff4d7')
 }else{
  for(const y of [66,72,78])box(32,y,31,3,1,'#fff4de',null)
 }
 for(const d of [-1,1]){box(43+d*20,60,11,15,5,top);oval(48+d*20,76,6,6,tone)}
 oval(19,46,7,8,tone);oval(77,46,7,8,tone);
 box(19,13,58,51,24,tone);
 oval(48,31,28,16,shadow,null);
 box(21,23,54,37,17,tone,null);
 if(face==='bo'){
  path('M20 47C4 14 28 6 47 10C73 4 89 25 75 48L71 32Q59 34 47 24Q37 33 25 31Z',hair);
  path('M35 54Q41 49 48 53Q55 49 61 54Q54 59 48 55Q41 59 35 54',hair)
 }else if(face==='lin'){
  path('M20 45Q6 26 20 17L15 11L30 13Q39 4 58 8L56 4Q85 10 76 44L67 28Q54 36 42 32L49 23Q38 32 25 32Z',hair);
  path('M24 21Q31 14 39 15M43 13L48 12',null,'#795449')
 }else if(face==='xia'){
  path('M20 44C7 23 23 10 37 13C55 -1 87 18 76 44L69 28Q44 33 25 28Z',hair);
  path('M25 22L36 18M47 16L55 17',null,'#536677')
 }else if(face==='fang'){
  path('M19 48Q5 21 31 12Q57 -2 77 23L76 47L65 28Q52 36 39 26L26 34Z',hair)
 }else{
  path('M19 54Q6 15 39 12C65 1 86 29 77 52L68 31Q62 36 51 33L52 26Q42 35 25 34L22 53Z',hair);
  path('M22 26Q26 19 34 18M34 22L36 20',null,face==='yu'?'#725663':'#ca9080')
 }
 for(const x of [36,60]){
  oval(x+(x<48?-5:5),51,5,2.6,shadow,null);
  if(pose==='blink')path('M'+(x-4)+' 46q4 -5 8 0',null,line);
  else{oval(x,44,2.7,4.1,line,null);oval(x+.7,42.5,.9,1.1,'white',null)}
  if(age||hat===1)oval(x,44,9,7,null);
  if(age)path('M'+(x-3)+' 35l6 0',null,line)
 }
 if(age||hat===1)path('M45 44Q48 41 51 44',null,line);
 path(face==='bo'?'M45 58q3 2 6 0':'M44 53Q48 57 52 53',null,line);
 if(hat===2)path('M24 27L27 20L31 26L38 26L33 32L35 38L27 35L21 38L22 31L17 26Z','#ffd451');
 if(hat===3){
  path('M24 24L22 18C7 11 25 1 35 7Q48 -4 60 7C79 0 86 18 74 18L72 24Z','#fffdf4');
  path('M26 19H70M39 16L37 11M56 16L58 11',null,'#c1bba5')
 }
 if(hat===4){
  path('M16 34L15 20Q21 4 48 6Q80 4 81 29L78 36L63 30L48 27L32 31Z','#e34c30');
  for(const x of [29,67]){oval(x,19,12,12,'#fff7dc');oval(x,19,8,8,'#fcbd43');oval(x,19,5,5,line);oval(x-1,17,2,2,ivory,null)}
  oval(48,10,6,6,amber);oval(48,23,9,5,'#ffba33')
 }
 if(hat===6){
  path('M15 30Q16 5 48 6Q78 4 81 30Q47 22 15 30Z',top);
  path('M12 30Q31 19 74 25Q88 28 77 34Q44 30 20 35Z',ivory);
  for(let i=0;i<5;i++)oval(66+Math.cos(i*1.256)*6,19+Math.sin(i*1.256)*6,5,5,'#f37fa1','#ab426c');
  oval(66,19,4,4,amber,'#993758');
 }
 if(hat===5){
  path('M16 27Q17 5 47 6Q76 4 80 27Z',top);
  box(23,23,62,8,4,top);oval(48,15,5,5,ivory,null)
 }
 if(pose==='field'){
  path('M21 59L38 65L48 81L58 65L75 59L71 75L58 78L56 85H40L38 78L25 75Z','#355177');
  path('M42 72L48 67L54 72L48 79Z','#59ecfc','#d2fdff');
 }
}
const colors=['#248777','#e06643','#4974a9','#965ba6','#de9b2c'];
const sprites=new Map();
function art(a,size=40,pose='normal'){
 const {skin,face,suit,color,hat}=a;
 const key=[skin,face,suit,color,hat,pose].join('/');
 if(!sprites.has(key)){
  const el=document.createElement('canvas');
  human(el,a,pose);
  if(sprites.size>=144)sprites.clear();
  sprites.set(key,el.toDataURL());
 }
 return '<img class="person" alt="" width="'+size+'" height="'+size+'" draggable="false" src="'+sprites.get(key)+'">';
}
