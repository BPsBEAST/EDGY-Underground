import assert from 'node:assert/strict';import {playerColors,rosterChanges,distanceLabel,canShowTag,markerAngle} from '../online-hud.mjs';
const a=[{id:'one',name:'Pinto'},{id:'two',name:'GG'},{id:'three',name:'Hugo'},{id:'four',name:'João'}];
const colors=playerColors(a);assert.equal(new Set(colors.values()).size,4);assert.deepEqual([...playerColors([...a].reverse())],[...colors]);
assert.deepEqual(rosterChanges(a.slice(0,2),[a[0],a[2]],'one'),[{id:'three',name:'Hugo',joined:true},{id:'two',name:'GG',joined:false}]);
assert.equal(distanceLabel(18.6),'19 m');assert.equal(distanceLabel(1200),'1.2 km');
assert.ok(canShowTag({x:0,y:0,z:.5},50,true));assert.ok(!canShowTag({x:0,y:0,z:2},50,true));assert.ok(!canShowTag({x:0,y:0,z:0},96,true));assert.ok(!canShowTag({x:0,y:0,z:0},50,false));
for(const h of [0,Math.PI/2,Math.PI,-Math.PI/2])assert.ok(Math.abs(markerAngle(h,h-Math.PI))<1e-10);
console.log('Online HUD colors, roster notifications, tag visibility and blip direction passed');
