// Oriented rectangles in the horizontal plane. Use measured model bounds,
// plus a small buffer for wheel steer and the network update interval.
export function carBox(x,z,h,dimensions={}){
 const length=Number.isFinite(dimensions.length)&&dimensions.length>0?dimensions.length:4.7;
 const width=Number.isFinite(dimensions.width)&&dimensions.width>0?dimensions.width:2.1;
 return {x,z,h,l:length/2+.065,w:width/2+.065,fx:Math.sin(h),fz:Math.cos(h),rx:Math.cos(h),rz:-Math.sin(h)};
}
export function moveBox(a,x,z){return {...a,x,z}}
export function carContact(a,b){
 const dx=a.x-b.x,dz=a.z-b.z;
 if(dx*dx+dz*dz>(Math.hypot(a.l,a.w)+Math.hypot(b.l,b.w))**2)return null;
 let depth=Infinity,nx=0,nz=0;
 for(const [x,z] of [[a.fx,a.fz],[a.rx,a.rz],[b.fx,b.fz],[b.rx,b.rz]]){
  const signed=dx*x+dz*z,ra=a.l*Math.abs(a.fx*x+a.fz*z)+a.w*Math.abs(a.rx*x+a.rz*z),rb=b.l*Math.abs(b.fx*x+b.fz*z)+b.w*Math.abs(b.rx*x+b.rz*z),overlap=ra+rb-Math.abs(signed);
  if(overlap<=0)return null;
  if(overlap<depth){depth=overlap;const sign=signed<0?-1:1;nx=x*sign;nz=z*sign}
 }
 return {depth,nx,nz};
}
export function clearOfCars(a,others){return !others.some(b=>carContact(a,b))}
export function recoverCar(a,others,blocked=()=>false){
 if(clearOfCars(a,others))return {x:a.x,z:a.z,moved:false};
 // Prefer the minimum translation vector; try alternatives when a wall
 // or another vehicle prevents the direct escape. Only rare overlaps use this.
 let current=a;
 for(let i=0;i<6;i++){
  const hits=others.map(b=>carContact(current,b)).filter(Boolean).sort((a,b)=>b.depth-a.depth);
  if(!hits.length)return {x:current.x,z:current.z,moved:true};
  const hit=hits[0],distance=hit.depth+.04,candidate=moveBox(current,current.x+hit.nx*distance,current.z+hit.nz*distance);
  if(blocked(candidate.x,candidate.z))break;current=candidate;
 }
 if(clearOfCars(current,others)&&!blocked(current.x,current.z))return {x:current.x,z:current.z,moved:true};
 for(let radius=.25;radius<=8;radius+=.25)for(let i=0;i<16;i++){
  const t=a.h+i*Math.PI/8,x=a.x+Math.sin(t)*radius,z=a.z+Math.cos(t)*radius;
  if(!blocked(x,z)&&clearOfCars(moveBox(a,x,z),others))return {x,z,moved:true};
 }
 return {x:a.x,z:a.z,moved:false};
}
export function chooseSpawn(candidates,dimensions,others,blocked=()=>false){
 return candidates.find(p=>!blocked(p.x,p.z,p.h)&&clearOfCars(carBox(p.x,p.z,p.h,dimensions),others))||null;
}

// Arcade contact impulse along the oriented-box contact normal.
// Relative velocity also pushes a stationary car hit by a moving remote car.
export function contactImpulse(hit,vx,vz,otherVx=0,otherVz=0){
 const {nx,nz}=hit,closing=(otherVx-vx)*nx+(otherVz-vz)*nz;
 if(closing<.65)return null;
 const kick=Math.min(13,Math.max(1.3,closing*.30));
 const outward=Math.max(kick,Math.min(11,otherVx*nx+otherVz*nz+kick));
 const normal=vx*nx+vz*nz;
 const tx=vx-normal*nx,tz=vz-normal*nz;
 return {vx:tx*.84+nx*outward,vz:tz*.84+nz*outward,strength:Math.min(.65,.12+closing*.014)};
}
