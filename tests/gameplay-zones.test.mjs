import assert from 'node:assert/strict';
import {checkpointRadius,COURSE,COURSES,createRace,updateRaceProgress} from '../online-race.mjs';
import {carBox,carContact,contactImpulse} from '../vehicle-contact.mjs';
const a=carBox(0,0,0),front=carBox(0,4,0),side=carBox(1.9,0,0);
const head=carContact(a,front),flank=carContact(a,side);
assert.ok(head&&flank);
assert.ok(contactImpulse(head,0,35).vz<0);
assert.ok(contactImpulse(flank,20,8).vx<0);
assert.ok(contactImpulse(head,0,0,0,-25).vz<0);
assert.equal(contactImpulse(head,0,-10),null);
assert.ok(Math.abs(contactImpulse(head,0,100).vz)<=13);
assert.equal(checkpointRadius(COURSE,1),23);
for(const points of [COURSE,...Object.values(COURSES).map(c=>c.points)]){
 for(let i=1;i<points.length;i++){
  const r=checkpointRadius(points,i);
  assert.ok(r>0&&r<=23);
  assert.equal(r,checkpointRadius(points.map(([x,y])=>({x,y})),i));
  if(i+1<points.length){const d=Math.hypot(points[i+1][0]-points[i][0],points[i+1][1]-points[i][1]);assert.ok(r+checkpointRadius(points,i+1)<d)}
 }
}
const race=createRace(['a'],0,'test','centre'),target=COURSES.centre.points[1],radius=checkpointRadius(COURSES.centre.points,1);
updateRaceProgress(race,'a',{driving:true,x:target[0]+radius+.1,z:target[1]},6000);
assert.equal(race.entries[0].idx,1);
updateRaceProgress(race,'a',{driving:true,x:target[0]+radius-.1,z:target[1]},6100);
assert.equal(race.entries[0].idx,2);
console.log('Checkpoint zones, shared relay validation and vehicle knockback passed');
