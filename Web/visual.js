'use strict';
const V=(()=>{
const svg=(box,body,cls='')=>'<svg class="'+cls+'" viewBox="'+box+'" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">'+body+'</svg>';
const path=(d,c,more='')=>'<path fill="'+c+'" d="'+d+'" '+more+'/>';
const line=(d,c,w=2)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round" stroke-linecap="round"');
const defs='<svg width="0" height="0" style="position:absolute"><defs><linearGradient id="skyGem" x2="55%" y2="100%"><stop stop-color="#e0fffb"/><stop offset="1" stop-color="#30c1ec"/></linearGradient></defs></svg>';
const icons={
 tower:'M5 21H19M8 21V7L12 2L16 7V21M12 2V21',
 wheel:'M20 10A8 8 0 1 1 4 10A8 8 0 1 1 20 10ZM5 21H19M8 21L12 10L16 21M12 2V10M4 10H20',
 civic:'M2 6L12 11L22 6L18 13L12 16L6 13ZM8 15V20H16V15',
 pearl:'M12 1V7M12 11V14M10 10A3 3 0 1 1 14 10A3 3 0 0 1 10 10M8 17A4 4 0 1 1 16 17A4 4 0 1 1 8 17M9 19L6 22M15 19L18 22',
 home:'M2 11L12 3L22 11M5 10V21H19V10M10 21V14H14V21',
 water:'M12 2C10 6 5 10 5 14A7 7 0 0 0 19 14C19 10 14 6 12 2ZM9 14Q9 17 12 18',
 food:'M4 20L16 9M7 17Q1 5 21 3Q21 21 7 17Z',
 mill:'M2 20V10L8 6V11L14 7V11H16L17 3H20L22 20ZM6 16H7M11 16H12M16 16H17',
 mall:'M4 9H20L21 21H3ZM8 12V7A4 4 0 1 1 16 7V12',
 lab:'M8 3H16M10 3V10L4 19Q3 21 6 21H18Q21 21 20 19L14 10V3M8 14H16',
 hospital:'M9 3H15V9H21V15H15V21H9V15H3V9H9Z',
 rail:'M6 17Q4 17 4 14V6Q4 3 7 3H17Q20 3 20 6V14Q20 17 18 17ZM5 10H19M8 14H9M15 14H16M8 17L5 21M16 17L19 21',
 gold:'M22 12A10 10 0 1 1 2 12A10 10 0 1 1 22 12ZM12 6L17 12L12 18L7 12Z',
 mat:'M2 7L12 2L22 7V17L12 22L2 17ZM2 7L12 12L22 7M12 12V22M7 5L17 10V14',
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
 if(k==='compute')return svg('0 0 24 24',path(icons.core,'url(#skyGem)'),'ico');
 return svg('0 0 24 24',line(icons[k==='power'?'spark':k]||icons.core,'currentColor',1.7),'ico');
}
// Each illustration is square. Percentages select a single cell independently of display size.
function photo(name,index,columns,rows){
 const i=Math.max(0,index),x=(i%columns)*100/(columns-1),y=Math.floor(i/columns)*100/(rows-1);
 return `<span aria-hidden="true" class="photo" style="background-image:url(${name}.png);background-size:${100*columns}% ${100*rows}%;background-position:${x}% ${y}%"></span>`;
}
// The upper two illustrations end at row 562 of 1254. Center-crop their square frames.
function mark(k){
 const i=NF.landmarks.indexOf(k),x=i%2?100:0;
 return `<span aria-hidden="true" class="photo" style="background-image:url(landmarks.png);background-size:201% ${i<2?224:200}%;background-position:${x}% ${i<2?0:96}%"></span>`;
}
const tile=k=>k==='pearl'?photo('districts',8,3,3):NF.landmarks.includes(k)?mark(k):photo('districts',NF.districts.indexOf(k),3,3);
const foe=i=>photo('bestiary',i,5,2);
const core=n=>svg('0 0 36 36',line('M18 1L33 9V27L18 35L3 27V9Z','#8be7fb',1)+
 path('M18 6L28 18L18 30L8 18Z','url(#skyGem)')+path('M18 6L28 18L18 30Z','#3089ac')+
 line('M9 18H27',n?'white':'#b9efff',1.5),'core-icon');
function wall(level,progress){
 const y=100*Math.min(1,Math.max(0,progress));
 const sweep=level||y>=100?'':svg('0 0 1536 1024',line('M1101 0L961 155L1058 287L979 380L1020 460L934 485L795 726L666 890L658 1025','#a3edff',4),'boundary');
 return `<div class="wall-photo" style="clip-path:inset(0 0 ${level?0:100-y}% 0)"></div>`+sweep;
}
return {defs,icon,tile,mark,core,wall,foe,svg,path,line};
})();
