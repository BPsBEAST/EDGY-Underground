import assert from 'node:assert/strict';
import {SPAWN_SLOTS,inSpawnGarage,stoppedForSpawn,freeSpawnSlot} from '../spawn-garage.mjs';
import {carBox,clearOfCars,chooseSpawn} from '../vehicle-contact.mjs';
import {PLOTS,roadClearance,surfaceHeight} from '../portugal-layout.mjs';
assert.equal(SPAWN_SLOTS.length,4);
const boxes=SPAWN_SLOTS.map(p=>carBox(p.x,p.z,p.h,{length:5.5,width:2.5}));
for(let i=0;i<4;i++){const p=SPAWN_SLOTS[i];assert.ok(inSpawnGarage(p.x,p.z));assert.ok(clearOfCars(boxes[i],boxes.filter((_,j)=>j!==i)));assert.ok(Math.abs(surfaceHeight(p.x,p.z))<.05);assert.equal(chooseSpawn([p],{},[boxes[i]]),null)}
assert.ok(PLOTS.every(p=>!inSpawnGarage(p.x,p.z,Math.hypot(p.w/2,p.d/2)+2.4)));
assert.equal(freeSpawnSlot([0,2,3]),1);assert.equal(freeSpawnSlot([0,1,2,3]),-1);assert.ok(stoppedForSpawn(0));assert.ok(!stoppedForSpawn(.5));assert.ok(!stoppedForSpawn(-1));assert.ok(!stoppedForSpawn(NaN));console.log('Spawn garage, separation, obstruction and stop threshold passed');
