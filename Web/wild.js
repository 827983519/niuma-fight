'use strict';
// Road positions come from the same simulation clock as the next incursion.
// The board only updates positions on the normal game tick. CSS handles the gait.
const Wild=(()=>{
 const {path,line,svg}=V;
 const group=(cls,body)=>'<g class="'+cls+'">'+body+'</g>';
 const dark='#202031',fur='#49405f';
 // The far legs lead the opposite near legs. Paw flexion is relative to the joint.
 function leg(rear,far){
  const color=far?'#110f14':dark;
  const upper=rear?'M51 46Q42 62 61 73L49 83L55 89L73 75L67 50Z':'M109 41L101 71L111 84L118 79L124 46Z';
  const foot=rear?'M48 81L54 104H71L68 99L60 98L56 84Z':'M110 76L112 104H129L126 99L119 97L118 76Z';
  return group('stride phase-'+(rear===far?'a':'b'),path(upper,color)+group('paw',path(foot,color)));
 }
 function wolf(){
  const tail=group('wild-tail',path('M63 44Q40 36 28 60Q20 76 2 70Q18 90 36 69Q50 50 62 54Z',dark));
  const body=path('M40 61Q45 35 65 39L84 41Q120 14 143 34L129 59Q117 77 92 65L78 60L61 66Z',fur)+
   path('M45 50L61 47L83 51L111 36L136 43L127 62L116 71L98 69L80 59L61 64Z',dark)+
   path('M58 39L78 40L68 32L89 36L80 23L105 32L95 14L120 28L112 12L137 32L107 39L80 46Z','#6a409a')+
   line('M55 41L80 42L70 33L90 37L82 25L108 34L97 16L120 29L114 15L136 32','#c59bf2',2.6);
  const head=group('wild-head',path('M118 32L125 19L139 33L144 20L148 36L157 43L158 47L174 52L169 61L151 60L143 66L127 60L121 69L115 45Z',dark)+
   path('M128 31L140 38L148 36L157 46L142 43L152 55L130 45Z','#4e4964')+
   path('M146 44L155 47L150 50Z','#ffac50','class="wild-eye"'));
  return '<ellipse cx="87" cy="99" rx="72" ry="7" fill="#24150580"/>'+leg(true,true)+leg(false,true)+group('wild-spine',tail+body+head)+leg(true,false)+leg(false,false);
 }
 function beast(){
  const animal=wolf();
  return svg('0 0 295 158','<g transform="translate(12 0) scale(.53)">'+animal+'</g>'+
   '<g transform="translate(85 18) scale(.86)">'+animal+'</g>'+
   '<g transform="translate(173 89) scale(.63)">'+animal+'</g>');
 }
 function drake(){
  const wing=path('M155 85L106 28L98 11L96 23L38 16L5 5L48 31L58 45Q73 38 90 69Q103 56 127 84L145 95Z','#24222a')+
   path('M109 36L45 22L60 41Q74 36 90 65Q103 54 129 82Z','#cb6329')+
   line('M110 33L89 65M110 33L58 42M110 33L49 28','#4b2828',2);
  const far=group('wing-stroke',path('M143 87L170 33L165 18L177 25L230 6L191 39Q173 43 172 72L154 88Z','#874126'));
  const body=path('M94 104L134 73L156 71Q169 72 182 57L170 61L198 46L192 55L206 49L201 55L217 64L229 65L220 72L205 69Q196 70 188 75Q160 103 141 98L130 108L114 109L128 99L128 91Z','#161920')+
   path('M139 75L127 61L147 73L144 60L156 72L155 62L164 70L176 65L168 82Z','#191b20')+
   path('M114 90L147 78L164 78L184 67L159 86L133 87L118 95Z','#474056')+
   line('M207 62L210 63','#ffce84',3);
  const tail=group('wild-tail',path('M128 83C85 94 80 138 32 116Q13 108 6 117Q19 112 30 120Q82 150 128 95Z','#191920'));
  return svg('0 0 235 144','<ellipse cx="120" cy="136" rx="56" ry="9" fill="#1c263b40"/>'+group('airborne',far+tail+body+group('wing-stroke',wing)));
 }
 const verge=road('M1219 382 C1198 279 1393 288 1354 206');
 const approach=road('M1219 382 C1221 429 1245 506 1184 599 Q1140 620 1054 563');
 const orchard=road('M920 763 Q1146 640 1355 758');
 const forest=road('M460 407 Q579 426 650 336');
 const ridgeRoad=road('M964 378 Q1105 220 1266 274');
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
  const stalk=reduce?{p:.47,left:false,still:true}:pace(!atlas&&g.storm?73200-remaining:t+6400,33);
  const swoop=reduce?{p:.37,left:true}:pace(t+3400,21);
  const prowler=$('prowler');
  prowler.classList.toggle('scout',incoming);
  place(prowler,incoming?approach:atlas?forest:verge,incoming?{p:1-remaining/60000,left:true}:stalk);
  place($('drake'),atlas?ridgeRoad:orchard,swoop);
 }
 return {mount,paint};
})();
