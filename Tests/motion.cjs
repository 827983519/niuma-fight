'use strict';
const assert=require('node:assert/strict');
const M=require('../Web/motion.js');
const base={now:0,id:0,pose:'walk',dir:1,distance:0,speed:42,route:'plaza'};
const frame=(time,options={},prev=null)=>M.advance(prev,{...base,now:time,distance:time*.042,...options});
const almost=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,[a,b].join(' vs '));
// One foot is planted while the opposite heel rises.
const a=frame(0),b=frame(120,{},a);
const ankle=m=>M.foot(m.cycle,1,m.step,m.strength);
almost(a.distance+ankle(a).x,b.distance+ankle(b).x);
almost(ankle(b).lift,0);
assert.ok(M.foot(b.cycle,-1,b.step,1).lift>0);
// Same stride after equal distance, irrespective of the render interval.
function travel(step){
 let pose=frame(0);
 for(let ms=step;ms<=3600;ms+=step)pose=frame(ms,{},pose);
 return pose;
}
almost(travel(20).cycle,travel(90).cycle);
const turn=frame(30,{dir:-1},a);
assert.ok(turn.turn>0&&turn.turn<a.turn);
const stopped=frame(33,{pose:'work'},a);
assert.ok(stopped.work>0&&stopped.work<1&&stopped.strength<1);
const frozen=frame(2000,{still:true});
almost(a.cycle,frozen.cycle);
assert.equal(frozen.blink,0);
const crouched=frame(3000,{actionTime:1.2,pose:'collect'});
assert.equal(crouched.crouch,1);
assert.equal(crouched.take,1);
assert.equal(frame(3000,{actionTime:2.9,pose:'collect'}).crouch,0);
for(const d of [0,2,13,23,30,45])assert.ok(M.joint(0,0,0,d,14,15,1).every(Number.isFinite));
console.log('Motion checks passed · stride, feet, turns, transitions, pickup and reduced motion.');
