import assert from 'node:assert/strict';
import {DISTRICTS,CITIES,BRIDGES,ROAD_X,ROAD_Z,WORLD,RIVER,cityAt,bridgeAt,worldBlocked,districtAt,discoverAt,blockHeight} from '../city-layout.mjs';
assert.equal(DISTRICTS.length,8);
assert.equal(new Set(DISTRICTS.map(d=>d.id)).size,8);
assert.equal(cityAt(0).name,'Santa Marta City');
assert.equal(cityAt(360).name,'Penafiel City');
assert.equal(cityAt(200),null);
const visited=new Set();
assert.equal(discoverAt(0,120,visited),null);
for(const d of DISTRICTS){
 assert.equal(districtAt(d.x,d.z),d);
 const {x,z,dx,dz}=d.landmark;
 assert.ok(!worldBlocked(x,z));assert.ok(ROAD_Z.includes(z));
 assert.equal(x,d.x+dx);assert.equal(z,d.z+dz+36);
 assert.equal(discoverAt(x,z,visited),d);assert.equal(discoverAt(x,z,visited),null);
 assert.ok(blockHeight(d,0)>=d.height[0]);assert.ok(blockHeight(d,1)<=d.height[1]);
}
assert.equal(visited.size,8);
assert.equal(blockHeight(DISTRICTS[1],0,true),76);
for(const b of BRIDGES){
 assert.equal(bridgeAt(200,b.z),b);
 for(let x=120;x<=360;x++)for(const dz of [-5,0,5])assert.equal(worldBlocked(x,b.z+dz),false,'bridge crossing blocked');
 assert.equal(worldBlocked(200,b.z+11),true);
}
for(const z of [-175,-60,60,175])assert.equal(worldBlocked(200,z),true);
assert.equal(worldBlocked(536,0),true);assert.equal(worldBlocked(-176,0),true);
for(const x of ROAD_X)for(let z=-175;z<=175;z++)assert.equal(worldBlocked(x,z),false);
const oldRoute=[[0,120],[120,120],[120,0],[120,-120],[0,-120],[-120,-120],[-120,0],[-120,120],[0,120]];
for(let i=1;i<oldRoute.length;i++)for(let j=0;j<=120;j++){
 const [x,z]=oldRoute[i-1].map((v,k)=>v+(oldRoute[i][k]-v)*j/120);assert.equal(worldBlocked(x,z),false);
}
console.log('Regional layout, eight landmarks, three bridges and original circuit checks passed.');
