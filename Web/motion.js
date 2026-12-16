'use strict';
// Motion lives only in the renderer. No frame rate, outfit or camera change
// can move a delivery deadline or modify the game clock.
const Motion=(()=>{
 const tau=2*Math.PI;
 const limit=x=>Math.min(1,Math.max(0,x));
 function smooth(x){x=limit(x);return x*x*(3-2*x)}
 const mix=(a,b,t)=>a+(b-a)*t;
 const walk=p=>p==='walk'||p==='travel'||p==='carry';
 // Walk a whole stride per cycle. The bearing foot travels backwards relative
 // to the hip at ground speed, then the heel lifts and the knee swings through.
 function foot(cycle,side,step,strength){
  const p=(cycle+(side<0?.5:0))%1,u=Math.max(0,p*2-1);
  const stride=p<=.5?.5-2*p:-.5+smooth(u);
  const lift=Math.sin(Math.PI*u);
  return {x:step*stride*strength,lift:lift*(9-4*u)*strength,
   roll:lift*(.6-1.04*u)*strength};
 }
 // Intersect two circles at a bent knee or elbow. Preserve the natural bend
 // direction as the distance between the two end points changes.
 function joint(x,y,u,v,upper,lower,bend){
  const dx=u-x,dy=v-y,d=Math.max(.01,Math.hypot(dx,dy));
  const along=Math.min(upper,Math.max(0,(upper*upper-lower*lower+d*d)/(2*d)));
  const height=Math.sqrt(Math.max(0,upper*upper-along*along))*bend;
  return [x+(dx*along+dy*height)/d,y+(dy*along-dx*height)/d];
 }
 function advance(last,{now,id,pose,dir,distance,speed,route,actionTime=0,still,dx=1,dy=0}){
  const elapsed=last?(now-last.now)/1000:0;
  const cut=still||!last||elapsed<0||elapsed>.35;
  const rate=cut?1:1-Math.exp(-elapsed*12);
  const blend=(key,target)=>mix(cut?target:last[key],target,rate);
  const length=Math.hypot(dx,dy)||1;
  const forward=blend('forward',Math.max(.42,Math.abs(dx)/length));
  const depth=blend('depth',dy/length*(dx<0?-1:1)*dir);
  const stride=Math.max(16,Math.min(34,speed*(pose==='carry'?.57:.49)));
  const delta=cut||route!==last.route?0:Math.abs(distance-last.distance);
  const cycle=cut?.11+id*.17:(last.cycle+delta/(stride*2))%1;
  const clock=still?1.05:now/1000+id*.59;
  const active=walk(pose);
  const turn=blend('turn',dir*(active?.96:pose==='collect'?.90:pose==='work'?.72:.28));
  const strength=blend('strength',active?1:0);
  const step=blend('step',stride);
  const work=blend('work',Number(pose==='work'));
  const wave=blend('wave',Number(pose==='wait'));
  const pack=blend('pack',Number(pose==='travel'||pose==='collect'||pose==='carry'));
  const carry=blend('carry',Number(pose==='carry'));
  const dig=blend('dig',Number(pose==='collect'));
  const reach=still?.34:(actionTime/3)%1;
  const crouch=dig*(smooth(reach/.32)-smooth((reach-.42)/.31));
  const take=dig*(smooth((reach-.31)/.08)-smooth((reach-.78)/.12));
  const weight=Math.cos(tau*cycle);
  const bob=(1-Math.cos(2*tau*cycle))*1.05*strength;
  const breath=Math.sin(3.1*clock)*(.68-.48*strength);
  const blink=still?0:Math.max(0,1-Math.abs(clock%(3.5+id*.1)-.42)*13);
  return {now,route,distance,forward,depth,clock,cycle,turn,strength,step,work,wave,pack,carry,dig,
   crouch,take,reach,weight,bob,breath,blink};
 }
 return {advance,foot,joint,smooth,mix};
})();
if(typeof module!=='undefined')module.exports=Motion;
