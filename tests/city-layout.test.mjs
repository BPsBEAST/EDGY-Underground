import assert from 'node:assert/strict';
import {DISTRICTS,districtAt,discoverAt,blockHeight} from '../city-layout.mjs';
assert.equal(DISTRICTS.length,4);
assert.equal(new Set(DISTRICTS.map(d=>d.id)).size,4);
const visited=new Set();
assert.equal(discoverAt(0,120,visited),null);
for(const d of DISTRICTS){
 assert.equal(districtAt(d.x,d.z),d);
 const {x,z,dx,dz}=d.landmark;
 assert.ok(Math.abs(x)<=175&&Math.abs(z)<=175);
 assert.ok([-120,0,120].includes(x)||[-120,0,120].includes(z),'marker on road');
 assert.equal(x,d.x+dx);
 assert.equal(z,d.z+dz+36);
 assert.equal(discoverAt(x,z,visited),d);
 assert.equal(discoverAt(x,z,visited),null);
 assert.ok(blockHeight(d,0)>=d.height[0]);
 assert.ok(blockHeight(d,1)<=d.height[1]);
}
assert.equal(visited.size,4);
assert.equal(blockHeight(DISTRICTS[1],0,true),76);
console.log('City layout checks passed.');
