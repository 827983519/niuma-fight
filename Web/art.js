'use strict';
const ink='#493738', ivory='#fff9df', amber='#ffbd43';
function pen(canvas,size){
 canvas.width=canvas.height=size;
 const c=canvas.getContext('2d');c.imageSmoothingEnabled=false;
 function r(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 function o(x,y,w,h,col){for(let i=-h;i<=h;i++){const d=Math.round(w*Math.sqrt(1-(i/h)**2));r(x-d,y+i,2*d+1,1,col)}}
 function l(a,b,x,y,col,n=1){const d=Math.max(Math.abs(x-a),Math.abs(y-b),1);for(let i=0;i<=d;i++)r(a+(x-a)*i/d,b+(y-b)*i/d,n,n,col)}
 function frame(x,y,w,h,col){r(x,y,w,h,ink);r(x+1,y+1,w-2,h-2,col)}
 return {o,r,l,frame,c};
}
// Layered portraits and full-body sprites share their rig. Outfits, appearance and
// tool provider are independent, including when a live project changes stations.
function human(el,a,pose='normal'){
 const c=pen(el,288).c;c.scale(3,3);c.lineWidth=2.2;c.lineJoin='round';c.lineCap='round';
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
 if(hat===5){
  path('M16 27Q17 5 47 6Q76 4 80 27Z',top);
  box(23,23,62,8,4,top);oval(48,15,5,5,ivory,null)
 }
 if(pose==='tray'||pose==='work'){
  path('M23 72H73Q68 89 48 89Q27 88 23 72Z',ivory);
  for(const x of [33,47,61])oval(x,71,9,5,x===61?'#70ac50':'#b15528');
  box(22,73,52,4,2,'#e46344');oval(48,81,3,3,'#d94526',null);
  oval(27,79,6,5,tone);oval(69,79,6,5,tone)
 }
}
function icon(el,k){
 const {o,r,l,frame}=pen(el,24),red='#ed663e',mint='#50b895',navy='#366680',white=ivory;
 if(k==='coin'){
  o(12,12,10,10,'#854323');o(12,11,9,9,'#ffb119');o(12,10,8,8,'#ffe27d');
  o(12,11,6,6,'#f7981f');r(10,7,4,8,'#fff19d');r(8,10,8,3,'#fff19d');r(6,4,4,2,'white');
 }else if(k==='heat'){
  for(const [d,col] of [[0,'#913722'],[1,'#f1622e'],[3,'#ffac24']]){
   o(12,14,9-d,8-d,col);l(11,2+d,9,10,col,3);l(19-d,6+d,17-d,12,col,2);l(3+d,9+d,6+d,13,col,2);
  }o(12,17,3,4,'#fff1aa');r(12,11,2,6,'#fff1aa');
 }else if(k==='shop'||k==='home'){
  frame(3,9,18,13,'#f3bc73');frame(6,13,5,8,'#936041');frame(12,13,7,6,'#96dbdd');
  r(5,4,14,4,ink);r(3,6,18,4,ink);r(1,8,22,4,ink);
  for(let i=0;i<5;i++){const col=i%2?white:k==='home'?mint:red;
   r(6+i*2.6,5,3,2,col);r(4+i*3.2,7,4,2,col);r(2+i*4,9,4,2,col);r(3+i*4,11,2,1,col)}
  r(2,21,20,2,ink);
 }else if(k==='team'){
  for(const [x,y,col] of [[16,8,mint],[8,12,amber]]){
   o(x,y+7,7,5,ink);o(x,y+7,6,4,col);o(x,y,6,6,ink);o(x,y,5,5,'#ffe0a3');r(x-4,y-3,9,2,col);r(x-5,y-1,10,1,ink);r(x-2,y+1,1,2,ink);r(x+2,y+1,1,2,ink);
  }
 }else if(k==='shirt'){
  r(5,4,14,18,ink);r(3,5,18,8,ink);r(1,7,22,6,ink);
  r(7,6,10,14,mint);r(4,6,16,5,mint);r(2,8,20,4,mint);r(9,4,6,3,ink);r(10,4,4,2,white);r(13,12,3,2,white);r(7,18,10,1,'#89e2b1');
 }else if(k==='book'){
  frame(3,3,18,20,'#ac5734');frame(3,1,18,19,'#ed9850');r(5,2,2,17,'#ba6539');r(5,20,15,2,white);r(9,5,9,5,white);r(10,7,7,1,ink);r(14,17,3,6,mint);
 }else if(k==='metro'){
  frame(3,2,18,18,mint);frame(5,5,14,8,'#bbe4f4');r(11,6,2,6,navy);r(6,15,3,2,white);r(15,15,3,2,white);l(7,19,4,22,ink,2);l(15,19,18,22,ink,2);
 }else if(k==='park'||k==='market'){
  if(k==='park'){r(10,14,4,9,ink);o(12,11,10,7,ink);o(12,8,7,7,ink);o(12,11,9,6,'#359261');o(12,8,6,6,'#87c653');r(7,5,4,2,'#d8ed7b')}
  else{for(const x of [6,12,18]){o(x,10,5,6,ink);o(x,10,4,5,x===6?red:x===12?amber:mint);r(x-1,2,3,4,'#48864b')}
   frame(3,12,18,10,'#ce8445');r(1,11,22,4,ink);r(2,12,20,2,'#f7c067');r(5,17,14,1,'#985531');}
 }else if(k==='sun'){
  for(let i=0;i<8;i++){const a=i*Math.PI/4;l(11+Math.sin(a)*8,11+Math.cos(a)*8,11+Math.sin(a)*10,11+Math.cos(a)*10,'#ec8626',2)}
  o(12,12,6,6,'#ec8626');o(12,12,5,5,'#ffd052');r(9,9,3,2,white);
 }else{
  o(12,15,10,7,ink);o(12,15,9,6,white);r(2,12,20,4,ink);r(3,13,18,2,red);
  for(const x of [7,13,18]){o(x,10,5,4,ink);o(x,10,4,3,x===18?'#69ae51':'#bb562d');r(x-2,8,4,1,amber)}
  if(k==='egg'){o(12,8,5,6,ink);o(12,8,4,5,white);o(12,9,3,3,amber)}
 }
}
const sprites=new Map();
function picture(key,pose='normal'){
 const name=JSON.stringify(key)+pose;
 if(!sprites.has(name)){
  const el=document.createElement('canvas');
  if(typeof key==='string')icon(el,key);else human(el,key,pose);
  if(sprites.size>180)sprites.clear();
  sprites.set(name,el.toDataURL());
 }
 return sprites.get(name);
}
function art(key,size=26,pose){return '<img class="pixel'+(typeof key==='string'?'':' person')+'" alt="" width="'+size+'" height="'+size+'" src="'+picture(key,pose)+'">'}
