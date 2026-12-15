'use strict';
const V=(()=>{
const svg=(box,body,cls='')=>'<svg class="'+cls+'" viewBox="'+box+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
const path=(d,c,more='')=>'<path fill="'+c+'" d="'+d+'" '+more+'/>';
const line=(d,c,w=2)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"');
const oval=(x,y,w,h,c,more='')=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'" '+more+'/>';
const ring=(x,y,w,h,c,t=2)=>oval(x,y,w,h,'none','stroke="'+c+'" stroke-width="'+t+'"');
const many=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const group=(transform,body,cls='')=>'<g class="'+cls+'" transform="'+transform+'">'+body+'</g>';
const mirrored=body=>body+group('translate(200 0) scale(-1 1)',body);
const white='#f5fffe',blue='#265b87',sea='#047687',aqua='#5ef5ff',gold='#ffc856';
const defs='<svg width="0" height="0" style="position:absolute"><defs>'+Object.entries({
 glass:['#c2fbff','#3b9ece','#286197'],metal:['#f7fff4','#aed6de','#6388a9'],steel:['#b3e6e9','#577ca4','#1e4d75'],
 skyGem:['#e0fffb','#11ecfd','#077cfc'],pearl:['#ffe2e1','#fa6f87','#ab3164'],purple:['#edd8ff','#9967e1','#532b88'],
 moss:['#efff8e','#7cd98b','#1f7f77'],ember:['#fff5a3','#ec8066','#972d68']
}).map(([id,[a,b,c]])=>'<linearGradient id="'+id+'" x2="55%" y2="100%"><stop stop-color="'+a+'"/><stop offset=".5" stop-color="'+b+'"/><stop offset="1" stop-color="'+c+'"/></linearGradient>').join('')+'</defs></svg>';
const icons={
 city:'M3 21V8L10 5V21M10 21V3L17 6V21M17 12L21 10V21M2 21H22M6 11V12M6 16V17M13 8V9M13 13V14',
 crew:'M15 20H2V17Q3 13 8 13T15 17ZM12 7A4 4 0 1 1 4 7A4 4 0 1 1 12 7ZM16 4Q22 7 16 11M17 14Q22 15 22 20H19',
 trip:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM16.5 7.5L14 14L7.5 16.5L10 10Z',
 atlas:'M3 21V4Q8 1 12 4T21 4V15Q17 18 12 15T3 15M7 2V5',
 log:'M5 3H20V21H5ZM2 7H6M2 12H6M2 17H6M10 8H16M10 12H16M10 16H14',
 size:'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
 center:'M20 12A8 8 0 1 1 4 12A8 8 0 1 1 20 12ZM12 1V6M12 18V23M1 12H6M18 12H23M12 11V13',
 arrow:'M9 5L16 12L9 19',wall:'M3 4V20H21V4H17V8H14V4H10V8H7V4ZM9 20V15A3 3 0 1 1 15 15V20M3 11H21',
 core:'M12 2L22 9L18 18L12 22L6 18L2 9ZM12 2L8 10L12 22L16 10ZM2 9L8 10H16L22 9',
 spark:'M13 2L4 14H11L10 22L20 10H13Z',tasks:'M2 12H7L10 4L14 20L17 12H22',
 plus:'M4 12H20M12 4V20',minus:'M4 12H20'
};
function icon(k){
 if(k==='gold')return svg('0 0 26 26',oval(13,14,11,11,'#bc7230')+oval(13,12,11,11,'#ffca49')+ring(13,12,8,8,'#fff4ae')+path('M13 5L18 12L13 19L8 12Z','#da8029'),'ico');
 if(k==='mat')return svg('0 0 26 26',path('M2 7L14 2L24 7V19L12 25L2 19Z','#ad623b')+path('M2 7L14 2L24 7L13 13Z','#ffd396')+path('M2 7L13 13V25L2 19Z','#d98f56')+path('M6 5L17 11V16L20 14V9L10 3Z','#fff0b9'),'ico');
 if(k==='compute')return svg('0 0 26 26',path('M13 1L24 9L19 21L13 25L7 21L2 9Z','url(#skyGem)')+line('M13 2L8 10L13 24L18 10ZM3 9L8 10H18L23 9','#c5ffff',1.4),'ico');
 return svg('0 0 24 24',line(icons[k]||icons.core,'currentColor',1.8),'ico');
}
const gem=path('M100 26L147 62L134 111L100 143L66 111L53 62Z','url(#skyGem)','stroke="#edffff" stroke-width="3"')+
 path('M54 63L100 27L81 66Z','#e1fffa')+path('M81 66H119L100 141Z','#22aaf9')+path('M81 66L100 28L119 66Z','#affff5')+
 path('M81 66L66 111L100 141Z','#1682d1')+line('M54 62L81 66H119L147 62M100 27L81 66L100 141L119 66L100 27','#f6ffff',1.8);
function base(y=170){
 return oval(103,y+7,90,23,'#285e7955')+oval(100,y,87,24,'url(#steel)')+
 oval(100,y-6,87,23,'url(#metal)')+oval(100,y-10,82,22,'#fff6dc')+oval(100,y-11,72,19,blue)+ring(100,y-10,66,15,aqua,3);
}
function core(n){
 return svg('0 0 200 206',base(176)+oval(100,155,49,15,'url(#glass)')+ring(100,151,52,15,white,5)+
 path('M64 152L82 116H118L136 152Z','#34edfd7d')+oval(100,150,32,7,white)+
 group('',ring(100,88,83,23,white,3)+group('rotate(-23 100 88)',ring(100,88,86,28,gold,4)+oval(15,85,6,6,white))+
 gem+group('rotate(24 100 88)',line('M16 88C16 122 181 122 184 88',white,4)),'crystal')+
 mirrored(path('M24 158L17 110L36 135L43 165Z','url(#steel)')+line('M22 124L30 151',aqua,4))+
 many(Math.min(6,n),i=>oval(70+12*i,188,3,3,aqua)),'form core-shape');
}
function tower(){
 return base(204)+mirrored(path('M36 197L59 65L97 0L102 9V209Z','url(#metal)')+
 path('M46 194L66 67L95 16L99 207Z','url(#glass)')+
 many(16,i=>line('M'+(66-i*1.2)+' '+(69+i*8.3)+'L98 '+(76+i*8.7),'#d8ffff',.9))+
 line('M58 196L72 69L96 15',white,3)+path('M38 196L58 72L53 183Z',blue))+
 path('M99 3L117 66L129 203L100 211Z','#2554829c')+line('M100 9V209','#fff9e1',3)+
 line('M72 192V142M132 188V139',gold,2);
}
function wheel(){
 const rotate=(i,body)=>group('rotate('+i*20+' 100 88)',body);
 return base(191)+mirrored(line('M60 186L100 86',blue,12)+line('M60 186L100 86',white,7))+
 group('',ring(100,88,80,80,blue,8)+ring(100,88,80,80,white,5)+ring(100,88,66,66,white,2)+
 many(18,i=>rotate(i,line('M100 88L98 7',white,2)+oval(99,8,8,8,blue)+oval(99,7,7,7,i%2?gold:'#f78378')+oval(98,6,5,3,white))),'wheel')+
 oval(100,88,15,15,blue)+oval(100,88,11,11,gold)+oval(100,88,6,6,white);
}
function civic(){
 return base(147)+path('M22 93H178V144Q97 160 22 144Z','url(#glass)')+
 many(10,i=>line('M'+(28+i*16)+' 95v48',white,3))+
 path('M70 78H103V149H70Z','#ec7549')+path('M104 78H131V149H104Z','#e6ae47')+
 mirrored(path('M4 55Q47 92 100 69V112Q26 136 4 55Z','url(#steel)')+path('M4 55Q47 85 100 63V100Q31 110 4 55Z','url(#metal)')+line('M4 55Q43 102 100 87',white,5))+
 line('M24 143H176','#fff5cc',5);
}
function pearl(){
 return base(200)+mirrored(line('M52 198L98 119',blue,10)+line('M52 198L98 119',white,6))+
 line('M100 197V36',blue,24)+line('M100 198V30',white,15)+line('M100 165V0','#c94d63',4)+
 [14,27,43].map((r,i)=>oval(100,[35,82,153][i],r,r,'url(#pearl)')+ring(100,[35,82,153][i],r,r*.38,white,3)).join('');
}
function mark(k,level=1,awake=false){
 const id=NF.landmarks.indexOf(k);
 const bands=many(Math.min(4,Math.floor(level/2)),i=>ring(100,175-i*9,69-i*4,19,white,2));
 const wings=mirrored(group('',path('M62 145L-32 42L-22 107L10 146L-5 147L28 180L65 179Z','url(#steel)','stroke="#fdf8c5" stroke-width="3"')+
 line('M53 147L-23 64L-14 102L27 151M41 168L25 158',aqua,4),'wing'));
 return svg('0 0 200 230',(awake?wings+ring(100,120,132,101,aqua,3):'')+bands+[tower,wheel,civic,pearl][id]()+
 (awake?group('',ring(100,133,107,26,white,4)+ring(100,133,116,32,aqua,3)+group('translate(60 87) scale(.4)',gem),'halo'):''),
 'form landmark '+k);
}
function tile(k,l=1){
 const n=NF.districts.indexOf(k);
 if(n<0)return mark(k,l);
 const x=(n%4)*100/3,y=n<4?0:100;
 const piece='<span class="tile" style="background-position:'+x+'% '+y+'%"></span>';
 return '<div class="district">'+(l>=3?piece:'')+(l>=6?piece:'')+piece+'</div>';
}
function wall(level,progress,stage){
 // Each road crosses the wall at a pair of gateposts. The two new roads stop at the suburban lots.
 const pts=[[90,401],[99,366],[110,244],[270,106],[440,93],[583,78],[723,90],[770,90],
  [920,84],[1070,94],[1260,126],[1447,188],[1479,373],[1460,428],[1402,507],[1332,574],
  [1300,601],[1140,677],[978,736],[797,768],[732,768],[564,740],[403,675],[248,602],
  [213,571],[129,499],[90,401]];
 const gates=[1,7,13,20];
 const spurs=[];
 if(stage>=2){gates.push(24);spurs.push('M273 550 Q218 595 156 663')}
 if(stage>=5){gates.push(16);spurs.push('M1256 535 Q1327 579 1374 652')}
 const h=level?17+level*2:10;
 let s=spurs.map(d=>line(d,'#fff1d3',23)+line(d,'#a6bac9',16)+
   path(d,'none','stroke="#fff" stroke-width="2" stroke-dasharray="10 7"')).join('');
 for(let i=1;i<pts.length;i++){
  const [x,y]=pts[i-1],[a,b]=pts[i];
  if(!level&&i>progress*(pts.length-1)){
   s+=path('M'+x+' '+y+'L'+a+' '+b,'none','stroke="#ffefb7" stroke-width="6" stroke-dasharray="10 14"');continue;
  }
  if(!gates.includes(i)){
   s+=path('M'+x+' '+y+'L'+a+' '+b+'v-'+h+'L'+x+' '+(y-h)+'Z',i%2?'#547b94':'#7498a7')+
    line('M'+x+' '+(y-h)+'L'+a+' '+(b-h),'#e7f6ee',8)+line('M'+x+' '+(y-7)+'L'+a+' '+(b-7),level>=3?aqua:'#c6e0e5',2);
  }else if(i===20){
   s+=group('translate(765 '+(768-h)+')',path('M-44 20V-21H44V20H26V-5H-26V20Z','url(#steel)')+
    path('M-51 -21L-41 -30H41L51 -21Z',white)+line('M-34 -13H34',aqua,4),'city-gate');
  }
  s+=group('translate('+x+' '+(y-h)+') scale(1 '+h/20+')',path('M-11 -7H11L15 18L0 22L-15 18Z','url(#steel)')+path('M-12 -7L0 -13L12 -7L0 -2Z',white)+line('M0 4V16',gold,4));
 }
 // The western skyline occludes the far wall. The eastern wall arcs behind the metro.
 const outline='M0 0H156V255H474V0H1536V1024H0Z';
 return svg('0 0 1536 1024','<defs><clipPath id="skyline"><path d="'+outline+'"/></clipPath></defs><g clip-path="url(#skyline)">'+s+'</g>','boundary');
}
function foe(index){
 const tint='url(#'+['moss','skyGem','ember','moss','purple','purple','ember','skyGem','skyGem','ember'][index]+')';
 const border='stroke="#383554" stroke-width="3.2" stroke-linejoin="round"';
 const dragon=[3,6,8,9].includes(index);
 const wings=mirrored(group('',path('M74 132Q48 41 -21 26Q0 72 -15 105Q12 85 21 111Q43 103 54 144Z',tint,border)+
 line('M58 126L-9 42L20 101M-4 51L4 86',white,3),'wing'));
 const horns=mirrored(path('M68 77Q24 62 31 14Q53 43 81 43Z','#ffeaba',border)+line('M34 27L58 57',gold,5));
 const tail=path('M142 151Q203 166 203 111Q226 171 143 185Z',tint,border);
 const shroom=path('M31 98C8 61 47 16 95 13C145 9 191 65 171 92Q95 66 31 98Z','#be5475',border)+
 oval(70,42,18,12,white)+oval(121,43,12,11,white)+oval(148,63,6,7,white);
 const body=path('M36 129C29 35 165 17 164 128Q188 194 104 192Q16 195 36 129Z',tint,border);
 const face=mirrored(oval(68,113,10,16,'#27334c')+oval(65,107,4,5,white)+oval(54,133,10,5,'#ffb499')+
  (dragon?line('M52 92L83 103','#352846',6):''))+
  path('M85 134Q100 144 115 134Q100 159 85 134Z','#593752')+
  mirrored(path('M85 134L93 137L90 143Z',white));
 const crown=path('M59 66L49 32L80 46L100 14L120 46L151 32L141 66Z',gold,border)+group('translate(80 31) scale(.2)',gem);
 return svg('-30 -5 260 250',oval(100,222,80,12,'#12476133')+group('',
 (dragon||index===1?wings:'')+(dragon?tail+horns:'')+body+
 (index===2?shroom:index>=4?crown:line('M101 58Q108 35 134 36M98 58Q90 36 70 36','#478d58',9))+
 face+mirrored(oval(62,183,23,13,tint,border)),'creature'),'form');
}
return {defs,icon,tile,mark,core,wall,foe,svg,path,line};
})();
