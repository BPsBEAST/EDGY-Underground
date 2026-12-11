// Arcade chassis and tire dynamics. SI-like game units; not a rigid-body simulator.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function handling(type){
 const key=String(type).split(' ')[0];
 return key==='FWD'?{powerGrip:.78,understeer:.30,oversteer:.06,driftGrip:2.9,brakeGrip:1.04,spring:1.06}:key==='AWD'?{powerGrip:1.03,understeer:.12,oversteer:.11,driftGrip:2.25,brakeGrip:1.02,spring:1.02}:{powerGrip:.91,understeer:.08,oversteer:.29,driftGrip:1.55,brakeGrip:1,spring:String(type).includes('Track')?1.35:1};
}
export function tireDynamics({type,grip=10,speed=0,slip=0,steer=0,throttle=0,brake=0,handbrake=false,surface=1}){
 const p=handling(type),v=Math.abs(speed),turn=Math.abs(steer),load=clamp(v/32,0,1.5),power=throttle*turn*clamp(v/14,0,1);
 const mu=clamp(surface,.38,1),tire=clamp(grip/10,.6,2.1);
 const steerScale=1/(1+p.understeer*power*load+.28*load*load/tire);
 const yaw=steer*1.72*clamp(v/5,0,1)*Math.sign(speed||1)*steerScale*mu**.45*(handbrake?1.38+p.oversteer:1+p.oversteer*power);
 const lateralRate=(handbrake?p.driftGrip:grip*(1-p.oversteer*power*.85)) *mu*(brake?p.brakeGrip:1);
 const driveLimit=clamp(mu*p.powerGrip*(1-.23*power)*(1+.12*(tire-1)),.27,1.12);
 return {yaw,lateralRate,driveLimit,drag:(1-mu)*.20};
}
export function springStep(value,velocity,target,dt,frequency=4,damping=.86){
 const w=2*Math.PI*frequency,step=Math.min(.025,Math.max(0,dt));
 const a=(target-value)*w*w-2*damping*w*velocity;
 const v=velocity+a*step;
 return {value:value+v*step,velocity:v};
}
export function chassisTargets(ax,ay,type){
 const stiffness=handling(type).spring;
 // +X local pitch lowers the front (+Z); positive roll raises the +X side.
 return {pitch:clamp(-ax*.0042/stiffness,-.052,.065),roll:clamp(ay*.0038/stiffness,-.065,.065),heave:clamp(-Math.abs(ay)*.0015/stiffness,-.025,0)};
}
export function wheelSuspension({pitch,roll,heave,x,z,terrainDelta}){
 return clamp(terrainDelta+Math.sin(pitch)*z-Math.sin(roll)*x-heave,-.12,.12);
}
// A conservative three-disc footprint, with the largest disc staying inside
// the bridge lanes. The existing city colliders include a 1.5m safety margin.
export function footprint(length=4.5,width=1.8){
 const radius=clamp(width*.45,.45,1.05),offset=Math.max(0,length*.5-radius-.12);
 return {radius,offset};
}
export function footprintBlocked(x,z,h,shape,pointBlocked,colliders=[]){
 const dx=Math.sin(h),dz=Math.cos(h),r=shape.radius;
 for(const n of [-shape.offset,0,shape.offset]){
  const cx=x+dx*n,cz=z+dz*n;
  for(const [ox,oz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.707,r*.707],[-r*.707,r*.707],[r*.707,-r*.707],[-r*.707,-r*.707]])if(pointBlocked(cx+ox,cz+oz))return true;
  for(const b of colliders){
   const w=Math.max(.1,b.w-(b.margin??0)),d=Math.max(.1,b.d-(b.margin??0));
   if(Number.isFinite(b.radius)){if(Math.hypot(cx-b.x,cz-b.z)<b.radius+r)return true;continue}
   const qx=Math.max(0,Math.abs(cx-b.x)-w),qz=Math.max(0,Math.abs(cz-b.z)-d);
   if(qx*qx+qz*qz<r*r)return true;
  }
 }
 return false;
}
export function sweepMove(x,z,vx,vz,dt,blocked){
 const n=Math.max(1,Math.ceil(Math.hypot(vx,vz)*dt/.42)),step=dt/n;
 let hit=false,impact=0;
 for(let i=0;i<n;i++){
  const nx=x+vx*step,nz=z+vz*step;
  if(!blocked(nx,nz)){x=nx;z=nz;continue}
  hit=true;
  const xFree=!blocked(nx,z),zFree=!blocked(x,nz);
  if(xFree){x=nx;impact=Math.max(impact,Math.abs(vz));vz=0;vx*=.96}
  else if(zFree){z=nz;impact=Math.max(impact,Math.abs(vx));vx=0;vz*=.96}
  else{impact=Math.max(impact,Math.hypot(vx,vz));vx=0;vz=0;break}
 }
 return {x,z,vx,vz,hit,impact};
}

// Static broad phase: exact collision geometry is unchanged. Query all cells
// touched by the footprint; deduplicate bodies crossing a cell boundary.
export function createCollisionIndex(bodies,cell=24){
 const cells=new Map(),key=(x,z)=>x+','+z;
 for(const b of bodies){
  const w=Math.max(.1,b.w-(b.margin??0)),d=Math.max(.1,b.d-(b.margin??0));
  for(let ix=Math.floor((b.x-w)/cell);ix<=Math.floor((b.x+w)/cell);ix++)
   for(let iz=Math.floor((b.z-d)/cell);iz<=Math.floor((b.z+d)/cell);iz++){
    const k=key(ix,iz);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b);
   }
 }
 return {near(x,z,r=0){
  const ax=Math.floor((x-r)/cell),bx=Math.floor((x+r)/cell),az=Math.floor((z-r)/cell),bz=Math.floor((z+r)/cell);
  if(ax===bx&&az===bz)return cells.get(key(ax,az))||[];
  const result=new Set();for(let ix=ax;ix<=bx;ix++)for(let iz=az;iz<=bz;iz++)for(const b of cells.get(key(ix,iz))||[])result.add(b);
  return [...result];
 }};
}

// Resolve only existing overlaps, never skip a wall in ordinary driving.
// Search nearby free poses; prefer the last confirmed legal position when close.
export function recoverFootprint(x,z,h,blocked,last=null,maxDistance=1.6){
 if(!blocked(x,z,h))return null;
 if(last&&Math.hypot(last.x-x,last.z-z)<=maxDistance&&!blocked(last.x,last.z,h))return {x:last.x,z:last.z};
 for(let r=.08;r<=maxDistance+1e-8;r+=.08){
  for(let i=0;i<16;i++){const a=h+i*Math.PI/8,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;if(!blocked(px,pz,h))return {x:px,z:pz}}
 }
 return null;
}
