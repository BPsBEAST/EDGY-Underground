import assert from 'node:assert/strict';
import {carBox,moveBox,carContact,clearOfCars,recoverCar,chooseSpawn} from '../vehicle-contact.mjs';
import {sweepMove} from '../chassis-physics.mjs';
const dims={length:4.5,width:1.9},a=carBox(0,0,0,dims);
for(const [x,z,h] of [[0,0,0],[.5,0,0],[0,2,0],[1,1,Math.PI/2],[0,0,.7]]){
 const b=carBox(x,z,h,dims);assert.ok(carContact(a,b));const p=recoverCar(a,[b]);assert.ok(p.moved);assert.ok(clearOfCars(moveBox(a,p.x,p.z),[b]));
}
const b=carBox(0,6,0,dims);const result=sweepMove(0,0,0,80,.15,(x,z)=>!clearOfCars(moveBox(a,x,z),[b]));assert.ok(result.hit);assert.ok(clearOfCars(moveBox(a,result.x,result.z),[b]));assert.ok(result.z<2);
const side=carBox(3,0,0,dims);const lateral=sweepMove(0,0,50,0,.15,(x,z)=>!clearOfCars(moveBox(a,x,z),[side]));assert.ok(lateral.hit);assert.ok(clearOfCars(moveBox(a,lateral.x,lateral.z),[side]));
const same=carBox(0,0,0,dims),recovered=recoverCar(a,[same],(x,z)=>x>0);assert.ok(recovered.moved);assert.ok(recovered.x<=0);assert.ok(clearOfCars(moveBox(a,recovered.x,recovered.z),[same]));
assert.equal(chooseSpawn([{x:0,z:0,h:0},{x:8,z:0,h:0}],dims,[same]).x,8);
const rotated=carBox(2.4,2.4,Math.PI/4,dims);assert.ok(carContact(a,rotated));assert.ok(!carContact(a,carBox(15,15,Math.PI/4,dims)));
console.log('Full-body collision: head-on, sides, rotation, spawn, overlap recovery and walls passed');
