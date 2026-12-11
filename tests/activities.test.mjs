import assert from 'node:assert/strict';
import {ACTIVITIES,selectActivity,tickActivity,activityTarget,activityMedal,activityReward} from '../activities.mjs';
import {STREETS,roadClearance} from '../portugal-layout.mjs';
import {worldBlocked} from '../city-layout.mjs';
assert.equal(ACTIVITIES.length,6);
assert.equal(new Set(ACTIVITIES.map(e=>e.id)).size,6);
for(const e of ACTIVITIES){
 for(const [x,z] of e.points){assert.ok(!worldBlocked(x,z));assert.ok(roadClearance(x,z)<-3)}
 const r=selectActivity(e.id),[x,z]=e.points[0];
 tickActivity(r,{x:x+500,z,speed:0,dt:1});assert.equal(r.phase,'approach');assert.equal(r.elapsed,0);
 tickActivity(r,{x,z,speed:0,dt:1/120});assert.equal(r.phase,'running');
 if(e.type==='drift'){
  tickActivity(r,{x:x+100,z,speed:100,drift:10000,dt:1});assert.equal(r.score,0);
  for(let i=0;i<e.limit;i++)tickActivity(r,{x,z,speed:60,drift:50,dt:1});
  assert.equal(r.phase,'done');assert.equal(r.medal,3);
 }else{
  for(const [x,z] of e.points.slice(1))tickActivity(r,{x,z,speed:160,dt:1});
  assert.equal(r.phase,'done');assert.equal(r.medal,3);
 }
 assert.equal(activityTarget(r),null);const old=r.score;
 tickActivity(r,{x,z,speed:1000,drift:10000,dt:100});assert.equal(r.score,old);
 assert.equal(activityMedal(e,e.tiers[0]),1);assert.equal(activityMedal(e,e.tiers[1]),2);assert.equal(activityMedal(e,e.tiers[2]),3);
}
const expired=selectActivity('marta-trial');tickActivity(expired,{x:0,z:-65,dt:1,speed:0});tickActivity(expired,{x:500,z:500,dt:100,speed:0});assert.equal(expired.phase,'failed');
assert.deepEqual(activityReward(3,0),{cash:4000,rep:100});
assert.deepEqual(activityReward(3,2),{cash:1800,rep:45});
assert.deepEqual(activityReward(2,2),{cash:0,rep:0});
assert.deepEqual(activityReward(1,3),{cash:0,rep:0});
assert.equal(selectActivity('unknown'),null);
for(const id of ['comba-rua-das-vinhas','comba-estrada-do-miradouro','comba-rua-da-feira','comba-estrada-florestal']){
 const road=STREETS.find(s=>s.id===id);assert.ok(road);
 for(const p of [road.points[0],road.points.at(-1)])assert.ok(STREETS.some(s=>s!==road&&(Math.hypot(s.points[0][0]-p[0],s.points[0][1]-p[1])<.01||Math.hypot(s.points.at(-1)[0]-p[0],s.points.at(-1)[1]-p[1])<.01)));
}
console.log('Activity lifecycle, scoring, rewards, road locations and road connections passed');
