import assert from 'node:assert/strict';
import {handling,tireDynamics,springStep,chassisTargets,wheelSuspension,footprint,footprintBlocked,sweepMove} from '../chassis-physics.mjs';
const sample={speed:24,steer:.7,throttle:1,grip:10};
const fwd=tireDynamics({...sample,type:'FWD'}),rwd=tireDynamics({...sample,type:'RWD'}),awd=tireDynamics({...sample,type:'AWD'});
assert.ok(fwd.yaw<rwd.yaw);assert.ok(awd.driveLimit>fwd.driveLimit);
assert.ok(tireDynamics({...sample,type:'RWD',surface:.57}).lateralRate<rwd.lateralRate);
assert.ok(tireDynamics({...sample,type:'RWD',handbrake:true}).lateralRate<rwd.lateralRate);
assert.ok(tireDynamics({...sample,speed:-24,type:'RWD'}).yaw<0);
assert.equal(tireDynamics({...sample,speed:0,type:'AWD'}).yaw,0);
let s={value:0,velocity:0};for(let i=0;i<240;i++)s=springStep(s.value,s.velocity,.05,1/120);
assert.ok(Math.abs(s.value-.05)<1e-5);assert.ok(Number.isFinite(s.velocity));
const t=chassisTargets(12,10,'RWD');assert.ok(t.pitch<0&&t.roll>0);
assert.ok(chassisTargets(12,10,'RWD · Track').roll<t.roll);
assert.ok(Math.abs(wheelSuspension({pitch:.03,roll:0,heave:0,x:0,z:1.4,terrainDelta:0})-.042)<.001);
assert.equal(wheelSuspension({pitch:0,roll:0,heave:0,x:0,z:0,terrainDelta:9}),.12);
const shape=footprint(4.5,1.8),wall=[{x:0,z:5,w:2,d:.2}];
assert.ok(footprintBlocked(0,3.2,0,shape,()=>false,wall));
assert.ok(!footprintBlocked(0,0,0,shape,()=>false,wall));
assert.ok(!footprintBlocked(0,0,Math.PI/2,shape,()=>false,wall));
const move=sweepMove(0,0,0,100,.1,(x,z)=>footprintBlocked(x,z,0,shape,()=>false,wall));
assert.ok(move.hit&&move.z<5&&move.vz===0);
const slide=sweepMove(0,0,10,10,.1,(x,z)=>z>.55);
assert.ok(slide.hit&&slide.x>.55&&slide.z<=.55);
for(const type of ['FWD','RWD','AWD'])for(const speed of [-11,0,20,90])for(const surface of [.57,1]){
 const r=tireDynamics({type,speed,slip:4,steer:1,throttle:1,surface,grip:15});
 assert.ok(Object.values(r).every(Number.isFinite));assert.ok(r.lateralRate>0&&r.driveLimit>0);
}
console.log('Chassis springs, tire grip, drivetrain differences and swept footprint collision checks passed.');

import {createCollisionIndex} from '../chassis-physics.mjs';
const obstacles=Array.from({length:100},(_,i)=>({x:(i%10)*17-85,z:Math.floor(i/10)*19-95,w:3+i%6,d:2+i%4,margin:i%2?1.25:0}));
const index=createCollisionIndex(obstacles);
for(let x=-100;x<=100;x+=3)for(let z=-100;z<=100;z+=7)for(const h of [0,.9,2.1]){
 assert.equal(footprintBlocked(x,z,h,shape,()=>false,index.near(x,z,shape.offset+shape.radius)),footprintBlocked(x,z,h,shape,()=>false,obstacles));
}
assert.ok(index.near(0,0,3).length<obstacles.length/4 || index.near(0,0,3).size<obstacles.length/4);
console.log('Indexed collision candidates match full scan.');
