import assert from 'node:assert/strict';
import {roadStyle,buildingStyle,stripAllowed} from '../world-detail.mjs';
import {STREETS,PLOTS,roadClearance} from '../portugal-layout.mjs';
import {worldBlocked} from '../city-layout.mjs';
const types=new Set(),regions=new Set();
for(const road of STREETS){const s=roadStyle(road);types.add(s.kind);assert.ok(s.lanes===2||s.lanes===4);assert.ok(s.dashPeriod>s.centerDash);assert.ok(s.sidewalk>=0&&s.sidewalk<=2);if(s.kind==='rural')assert.equal(s.sidewalk,0)}
assert.equal(types.size,4);
for(const [i,p] of PLOTS.entries()){const s=buildingStyle(p,i);regions.add(s.region);assert.ok(s.floors>=1&&s.floors<=7);assert.ok(s.tone>=0&&s.tone<4);if(s.rural)assert.ok(s.floors<=2);if(s.modern)assert.ok(s.flatRoof);assert.deepEqual(s,buildingStyle(p,i))}
assert.equal(regions.size,3);
const opts={clearance:(x,z)=>Math.abs(x)-10,blocked:()=>false};
assert.ok(stripAllowed([[10.2,0],[11.5,0],[11.5,2],[10.2,2]],opts));
assert.ok(!stripAllowed([[9.9,0],[11.5,0],[11.5,2],[10.2,2]],opts));
assert.ok(!stripAllowed([[10.2,0],[11.5,0],[11.5,2],[10.2,2]],{...opts,driveway:(x,z)=>z===2}));
assert.ok(!stripAllowed([[10.2,0],[11.5,0],[11.5,2],[10.2,2]],{...opts,blocked:(x,z)=>z===0}));
assert.ok(!stripAllowed([[15,0]],opts));
assert.ok(roadClearance(0,0)<0&&!worldBlocked(0,0));
console.log('Road hierarchy, architecture styles, reproducibility and shoulder clearance passed');
