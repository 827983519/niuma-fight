'use strict';
// Keep the appearance keys used by existing saves. Hat slots now select insignia.
function art(a,size=40,pose='normal'){
 const faces=['lin','yu','bo','mei','fang','xia'];
 const colors=['#5cd2a3','#ef8057','#6bc8ff','#bc9ef7','#f2ca73'];
 const badges=['','◆','★','≡','✦','⬟','⬢'];
 const x=Math.max(0,faces.indexOf(a.face))*20;
 const y=([0,1,2,3].indexOf(a.suit)<0?0:a.suit)*100/3;
 const tint=['none','sepia(.26) saturate(1.12)','saturate(.64) brightness(1.12)','contrast(1.12) brightness(.88)'];
 const badge=badges[a.hat]||'';
 return `<i aria-hidden="true" class="person ${pose}" style="--size:${size}px;--accent:${colors[a.color]||colors[2]}">
  <i style="background-position:${x}% ${y}%;filter:${tint[a.skin]||'none'}"></i>${badge?'<em>'+badge+'</em>':''}</i>`;
}
