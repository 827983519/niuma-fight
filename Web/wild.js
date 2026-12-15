'use strict';
// Road positions come from the same simulation clock as the next incursion.
// The board only updates positions on the normal game tick. CSS handles the gait.
const Wild=(()=>{
 const ink='#231d39',dark='#29213f',fur='#473b6b',ridge='#8776be',fire='#ff673d',light='#fff5ae';
 const {path,line,svg}=V;
 const outline=d=>path(d,fur,'stroke="'+ink+'" stroke-width="3" stroke-linejoin="round"');
 const group=(cls,body)=>'<g class="'+cls+'">'+body+'</g>';
 const shadow=(cx,cy,rx,ry)=>`<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#30204855"/>`;
 const eye=(x,y)=>`<g class="wild-eye" transform="translate(${x} ${y})">
   <ellipse rx="16" ry="9" fill="#ff3e2936"/><path d="M-9 -5L9 1L1 5L-5 3Z" fill="#ff5529"/>
   <path d="M-6 -3L6 1L-1 3L-4 2Z" fill="#fffa9d"/></g>`;
 const leg=(rear,far)=>{
  const upper=rear?'M61 68Q49 77 68 86L56 98L67 101L82 82L75 66Z':'M120 67Q114 83 131 100L141 98L137 68Z';
  const foot=rear?'M56 95L53 109L75 110Q74 103 65 103L67 99Z':'M130 97L131 110H155Q153 102 142 102L141 96Z';
  return `<g transform="translate(${far?(rear?15:-16):0} ${far?-4:0})">`+
   group('stride '+(far===rear?'phase-a':'phase-b'),path(upper,far?ink:fur)+
    group('paw',path(foot,dark)+line(rear?'M64 106L67 109M70 106L73 109':'M144 106L147 109M150 106L153 109',light,1.6)))+'</g>';
 };
 function beast(){
  const tail=group('wild-tail',outline('M74 67Q40 89 24 58L6 51L18 49Q7 34 20 20L27 37L35 29Q28 60 62 58Z')+
   path('M17 26Q19 48 39 59L26 56L15 42Z',ridge));
  const back=outline('M52 75Q50 51 80 53L99 51L88 38L111 41L104 29L133 35L144 48L131 80Q117 93 98 81Q83 74 75 83L58 87Z')+
   path('M57 70Q63 54 98 57L117 50Q110 74 87 68Z','#675785')+
   path('M68 57L60 40L84 54L73 32L104 54L93 23L119 45L108 14L136 43L134 57L109 62L98 56Z',ink)+
   path('M74 49L80 53L68 46ZM86 47L80 37L98 52ZM101 41L98 31L114 47ZM116 33L113 22L131 41Z','#be95f5');
  const face=group('wild-head',
   outline('M115 55L106 42L134 42L139 23L146 43L160 48L167 62L183 68L177 80L148 82L138 90L111 80L121 72L102 65L119 65Z')+
   path('M124 55L105 29L134 46L133 55L146 49L166 67L180 71L170 76L146 72L139 85L131 71L112 70L131 64Z',dark)+
   path('M123 49L108 31L134 47ZM143 47L156 50L163 57L151 54Z',ridge)+
   path('M154 58L177 43L173 53L160 62Z',ink)+path('M159 56L174 46L167 55Z',ridge)+
   path('M156 76L176 73L166 80L162 78L159 86Z',light)+path('M172 66L184 67L179 74Z',ink)+eye(148,62));
  return svg('0 0 190 120',shadow(100,108,77,8)+leg(true,true)+leg(false,true)+
   group('wild-spine',tail+back)+leg(false,false)+leg(true,false)+face,'beast-art');
 }
 function drake(){
  const wing=outline('M96 81L74 37Q51 14 4 15Q26 29 19 56Q40 43 49 63Q64 52 73 79Z')+
   path('M85 69L73 43L16 21Q29 27 24 49Q42 39 49 58Q61 47 73 68Z','#904969')+
   line('M21 53L35 27L51 61L52 33L74 73M13 17L62 31L76 43',dark,3)+
   line('M12 16Q57 15 75 40',ridge,3);
  const tail=group('wild-tail',outline('M107 75C65 81 56 114 24 91L18 99L9 72L40 76L30 83Q44 96 65 79L95 63Z')+
   path('M12 75L27 80L21 89Z',fire));
  const head=outline('M96 68L118 51L103 28L130 45L154 24L146 49L160 58L164 72L182 79L173 91L141 92L121 103L95 93L72 79Z')+
   path('M80 79L119 74L109 60L127 69L122 53L143 63L156 76L176 85L143 84L124 97L95 90Z',dark)+
   path('M111 34L130 47L124 49ZM150 31L143 52L137 50Z',ridge)+
   line('M153 85L160 90L171 88',light,2)+eye(147,71)+
   path('M108 93L103 109L114 103L120 110L119 95ZM129 94L132 109L140 102L150 103L143 91Z',ink);
  const far='<g transform="translate(205 0) scale(-1 1)">'+group('wing-stroke',wing)+'</g>';
  return svg('0 0 205 150',shadow(107,139,52,7)+group('airborne',far+tail+head+group('wing-stroke',wing)),'drake-art');
 }
 const verge=road('M214 748 C301 743 345 769 435 784 S495 853 548 898');
 const approach=road('M548 898 Q662 901 688 849');
 const orchard=road('M1136 727 Q1280 703 1386 593');
 const foothills=road('M1048 747 Q1170 719 1235 696');
 const forest=road('M622 535 Q774 470 915 555');
 const ridgeRoad=road('M1008 353 C1106 235 1237 229 1397 393');
 function pace(t,seconds){
  // Walk, listen, turn, then retrace the same path.
  const f=((t/1000/seconds)%1+1)%1;
  return {p:f<.4?1-f/.4:f<.5?0:f<.9?(f-.5)/.4:1,left:f<.45||f>.97,still:f>=.4&&f<.5||f>=.9};
 }
 function place(el,track,pose){
  const {x,y}=track.point(pose.p);
  el.style.left=x/15.36+'%';el.style.top=y/10.24+'%';
  el.classList.toggle('west',!!pose.left);
  el.classList.toggle('watching',!!pose.still);
 }
 function mount(){
  html($('wild'),'<button id="prowler" class="roamer" data-do="wild" aria-label="查看棘背兽">'+beast()+'</button>'+
   '<button id="drake" class="roamer" data-do="wild" aria-label="查看暮翼龙">'+drake()+'</button>');
 }
 let previous,previousMap,wasIncoming;
 function paint(){
  const remaining=g.storm-g.at;
  const incoming=!atlas&&g.storm>0&&remaining<=60000;
  const changed=previousMap!==atlas||Math.abs(g.at-previous)>2700||wasIncoming&&!incoming;
  $('wild').classList.toggle('jump',changed);
  previous=g.at;previousMap=atlas;wasIncoming=incoming;
  const t=reduce?0:g.at-g.created;
  const stalk=reduce?{p:.47,left:false,still:true}:pace(!atlas&&g.storm?60000-remaining:t+6400,33);
  const swoop=reduce?{p:.37,left:true}:pace(t+3400,21);
  const prowler=$('prowler');
  prowler.classList.toggle('scout',incoming);
  place(prowler,incoming?approach:atlas?forest:verge,incoming?{p:1-remaining/60000}:stalk);
  place($('drake'),atlas?ridgeRoad:NF.openPlot(g,11)?foothills:orchard,swoop);
 }
 return {mount,paint};
})();
