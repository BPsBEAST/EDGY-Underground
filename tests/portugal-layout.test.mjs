import assert from 'node:assert/strict';
import {STREETS,PLOTS,LANDMARKS,ROUNDABOUT,MEET,CHAPEL,scenicHeight,roadClearance,streetDistance,discoverStreet} from '../portugal-layout.mjs';
import {worldBlocked,BRIDGES} from '../city-layout.mjs';
assert.ok(STREETS.length>=25);
assert.ok(PLOTS.length>=35);
assert.ok(PLOTS.some(p=>p.kind==='house')&&PLOTS.some(p=>p.kind==='apartment')&&PLOTS.some(p=>p.kind==='workshop'));
for(const p of PLOTS){assert.ok(roadClearance(p.x,p.z)>=Math.hypot(p.w/2,p.d/2)+2.4-1e-7);assert.ok(!worldBlocked(p.x,p.z))}
const seen=new Set();
for(const l of LANDMARKS){assert.ok(roadClearance(l.x,l.z)<=0);assert.equal(discoverStreet(l.x,l.z,seen)?.id,l.id);assert.equal(discoverStreet(l.x,l.z,seen),null)}
assert.equal(seen.size,8);
for(const b of BRIDGES)for(let x=120;x<=240;x++){assert.ok(!worldBlocked(x,b.z));assert.ok(roadClearance(x,b.z)<=0)}
const route=[[0,120],[120,120],[120,0],[120,-120],[0,-120],[-120,-120],[-120,0],[-120,120],[0,120]];
for(let i=1;i<route.length;i++)for(let j=0;j<=120;j++){
 const [x,z]=route[i-1].map((v,k)=>v+(route[i][k]-v)*j/120);
 assert.ok(roadClearance(x,z)<=0);assert.ok(PLOTS.every(p=>Math.abs(p.x-x)>p.w/2+1.5||Math.abs(p.z-z)>p.d/2+1.5));
}
console.log('Portuguese street plan passed: '+PLOTS.length+' buildings, '+STREETS.length+' street segments.');

 // Every street endpoint touches another street and all streets form one connected network.
 const graph=STREETS.map(()=>new Set());
 for(let i=0;i<STREETS.length;i++)for(const p of [STREETS[i].points[0],STREETS[i].points.at(-1)]){
  assert.ok(!worldBlocked(...p),'endpoint outside playable bounds '+STREETS[i].id);
  const neighbours=STREETS.map((s,j)=>j!==i&&streetDistance(...p,s)<.02?j:-1).filter(j=>j>=0);
  assert.ok(neighbours.length>0,'unconnected end '+STREETS[i].id+' '+p);
  for(const j of neighbours){graph[i].add(j);graph[j].add(i)}
 }
 const reached=new Set([0]),queue=[0];while(queue.length){for(const j of graph[queue.shift()])if(!reached.has(j)){reached.add(j);queue.push(j)}}
 assert.equal(reached.size,STREETS.length,'street network disconnected');
 for(const s of STREETS)for(const p of s.points)assert.ok(!worldBlocked(...p),'street leaves playable region '+s.id);
 assert.ok(MEET&&CHAPEL&&MEET!==CHAPEL);assert.ok(scenicHeight(-280,50)>0);assert.ok(scenicHeight(0,0)<0);
 console.log('All '+STREETS.length+' streets connected; zero unconnected road endpoints.');
