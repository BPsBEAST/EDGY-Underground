// Shared geometric placement rules for street furniture. Distances are world metres.
export function safeShoulder(x,z,{roadClearance,worldBlocked,plots=[],reserved=[],spawnBlocked=()=>false,min=.65,max=4.5,spacing=2.5}){
 const c=roadClearance(x,z);
 return Number.isFinite(c)&&c>=min&&c<=max&&!worldBlocked(x,z)&&!spawnBlocked(x,z)
 &&!plots.some(p=>Math.abs(p.x-x)<p.w/2+1.4&&Math.abs(p.z-z)<p.d/2+1.4)
 &&!reserved.some(p=>Math.hypot(p.x-x,p.z-z)<spacing);
}
export function approachSignal(junction,dx,dz,half,valid){
 // Right-hand traffic: select the right shoulder on the incoming approach.
 const l=Math.hypot(dx,dz);if(l<.001)return null;dx/=l;dz/=l;
 for(const back of [half+5,half+8,half+11,half+14])for(const extra of [1.4,2.1,3]){
  const x=junction[0]-dx*back+dz*(half+extra),z=junction[1]-dz*back-dx*(half+extra);
  if(valid(x,z))return {x,z,dx,dz,heading:Math.atan2(-dx,-dz)};
 }return null;
}
export function reconcileRoadside(points,valid,spacing=2.5){
 const placed=[];for(const p of points)if(valid(p.x,p.z)&&!placed.some(q=>Math.hypot(p.x-q.x,p.z-q.z)<spacing))placed.push(p);return placed;
}
