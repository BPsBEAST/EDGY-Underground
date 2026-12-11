import assert from 'node:assert/strict';
import {radarCircleEdge,radarEdge,radarView,radarProject,radarScale} from '../radar.mjs';
for(const [w,h] of [[360,360],[480,320]]){
 for(let i=0;i<32;i++){
  const t=i*Math.PI/16,r=Math.min(w,h)/2-23,x=w/2+Math.cos(t)*900,y=h/2+Math.sin(t)*900;
  const edge=radarCircleEdge(x,y,w,h,23);
  assert.ok(edge.offscreen);
  assert.ok(Math.abs(Math.hypot(edge.x-w/2,edge.y-h/2)-r)<1e-8);
  assert.ok(Math.abs(Math.sin(edge.angle-t))<1e-8);
 }
 const center=radarCircleEdge(w/2,h/2,w,h);assert.equal(center.offscreen,false);assert.equal(center.x,w/2);assert.equal(center.y,h/2);
}
assert.equal(radarCircleEdge(190,190,360,360).offscreen,false);
assert.equal(radarCircleEdge(320,320,360,360,23).offscreen,true);
assert.equal(radarEdge(320,320,360,360,23).offscreen,false);
const v=radarView({x:18,z:24,heading:1.6,scale:radarScale(12),width:360,height:360,world:{minX:0,maxX:100,minZ:0,maxZ:100}});
assert.deepEqual(radarProject(v,18,24),[180,180]);
console.log('Circular radar edges, diagonal clipping and local projection passed');
