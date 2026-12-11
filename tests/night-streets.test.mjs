import assert from 'node:assert/strict';
import {TouchKeys} from '../mobile.mjs';
import {safeShoulder,approachSignal,reconcileRoadside} from '../street-furniture.mjs';
import {STREETS,roadClearance,PLOTS,ROUNDABOUT,nearestRoad} from '../portugal-layout.mjs';
import {worldBlocked} from '../city-layout.mjs';
import {inSpawnGarage} from '../spawn-garage.mjs';
const k=new TouchKeys();
k.press('touch-1','ArrowUp');k.press('touch-2','ArrowLeft');k.press('touch-3','ArrowUp');
k.reconcileTouches([2,3]);assert.ok(k.has('ArrowUp')&&k.has('ArrowLeft'));
k.reconcileTouches([2]);assert.ok(!k.has('ArrowUp')&&k.has('ArrowLeft'));
k.reconcileTouches([]);assert.equal(k.pointers.size,0);
k.press(8,'ArrowUp');k.reconcileTouches([]);assert.ok(k.has('ArrowUp'));k.release(8);assert.ok(!k.has('ArrowUp'));
k.press('touch-4','ArrowUp');k.clear();k.reconcileTouches([4]);assert.ok(!k.has('ArrowUp'));
const synthetic={roadClearance:(x,z)=>Math.abs(x)-10,worldBlocked:()=>false,plots:[],reserved:[]};
assert.ok(!safeShoulder(0,0,synthetic));assert.ok(safeShoulder(12,0,synthetic));assert.ok(!safeShoulder(20,0,synthetic));
assert.ok(!safeShoulder(12,0,{...synthetic,reserved:[{x:12,z:1}]}));
assert.ok(!safeShoulder(12,0,{...synthetic,plots:[{x:12,z:0,w:4,d:4}]}));
const fit={roadClearance:(x,z)=>Math.min(Math.abs(x)-10,Math.abs(z)-10),worldBlocked:()=>false};
for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const q=approachSignal([0,0],dx,dz,10,(x,z)=>safeShoulder(x,z,fit));assert.ok(q);assert.ok(q.x*dx+q.z*dz<0);assert.ok(q.x*dz-q.z*dx>0);assert.ok(fit.roadClearance(q.x,q.z)>.65)}
const placed=[],services=PLOTS.filter(p=>['fuel','meet','market'].includes(p.kind)).map(p=>({p,r:nearestRoad(p.x,p.z)}));
const valid=(x,z)=>safeShoulder(x,z,{roadClearance,worldBlocked,plots:PLOTS,reserved:placed,spawnBlocked:(x,z)=>inSpawnGarage(x,z,3)||Math.hypot(x-ROUNDABOUT.x,z-ROUNDABOUT.z)<ROUNDABOUT.radius+1||z>=-180&&x>173&&x<227,spacing:3});
for(const j of [[-120,0],[0,0],[120,0],[0,-120]])for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const p=approachSignal(j,dx,dz,10,valid);if(p){assert.ok(valid(p.x,p.z));placed.push(p)}}
assert.ok(placed.length>=8);
assert.equal(reconcileRoadside([{x:12,z:0},{x:12,z:1},{x:12,z:7},{x:0,z:0}],(x,z)=>safeShoulder(x,z,synthetic)).length,2);
console.log('Touch reconciliation, signal facing, roadside clearance and duplicate rejection passed');
