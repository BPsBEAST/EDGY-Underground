import assert from 'node:assert/strict';
import {DISTRICTS,CITIES,BRIDGES,ROAD_X,ROAD_Z,WORLD,RIVER,cityAt,bridgeAt,worldBlocked,districtAt,discoverAt,blockHeight} from '../city-layout.mjs';
assert.equal(DISTRICTS.length,12);
assert.equal(new Set(DISTRICTS.map(d=>d.id)).size,12);
assert.equal(cityAt(0).name,'Santa Marta City');
assert.equal(cityAt(360).name,'Penafiel City');
assert.equal(cityAt(200),null);assert.equal(cityAt(180,-350).name,'Santa Comba City');assert.equal(worldBlocked(180,-350),false);
const visited=new Set();
assert.equal(discoverAt(0,120,visited),null);
for(const d of DISTRICTS){
 assert.equal(districtAt(d.x,d.z),d);
 const {x,z,dx,dz}=d.landmark;
 assert.ok(!worldBlocked(x,z));assert.ok(d.city==='comba'||ROAD_Z.includes(z));
 assert.equal(x,d.x+dx);assert.equal(z,d.z+dz+36);
 assert.equal(discoverAt(x,z,visited),d);assert.equal(discoverAt(x,z,visited),null);
 assert.ok(blockHeight(d,0)>=d.height[0]);assert.ok(blockHeight(d,1)<=d.height[1]);
}
assert.equal(visited.size,12);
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
console.log('Regional layout, twelve landmarks, three bridges and original circuit checks passed.');

import {radarScale,radarView,radarProject,radarEdge} from '../radar.mjs';
for(const heading of [0,Math.PI/2,Math.PI,3*Math.PI/2]){
 const v=radarView({x:42,z:-18,heading,scale:2,width:360,height:240,world:WORLD});
 assert.deepEqual(radarProject(v,42,-18),[180,120]);
 const [x,y]=radarProject(v,42+Math.sin(heading)*20,-18+Math.cos(heading)*20);
 assert.ok(Math.abs(x-180)<1e-8&&Math.abs(y-80)<1e-8,'heading-up radar must put forward above the car');
}
assert.ok(radarScale(60)<radarScale(0));assert.equal(radarScale(-10),radarScale(0));
const overview=radarView({x:0,z:0,heading:1,scale:2,width:360,height:240,world:WORLD,overview:true});
for(const x of [WORLD.minX,WORLD.maxX])for(const z of [WORLD.minZ,WORLD.maxZ]){
 const [px,py]=radarProject(overview,x,z);assert.ok(px>=9&&px<=351&&py>=9&&py<=231);
}
assert.equal(radarEdge(180,120,360,240).offscreen,false);
const edge=radarEdge(1000,-1000,360,240);assert.equal(edge.offscreen,true);assert.ok(edge.x<=346&&edge.y>=14);
console.log('Radar centering, heading, speed zoom, overview and edge indicators passed.');
