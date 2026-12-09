// Visual wheel kinematics; positive travel means forward on the local +Z axis.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function wrapSpin(a){return Math.atan2(Math.sin(a),Math.cos(a))}
export function wheelSteer(command,wheelX,wheelbase,track){
 const center=clamp(command,-.48,.48);if(Math.abs(center)<1e-5)return 0;
 const r=Math.max(.5,wheelbase)/Math.tan(Math.abs(center));
 const offset=Math.sign(center)*wheelX;
 return Math.sign(center)*Math.atan(Math.max(.5,wheelbase)/Math.max(.5,r-offset));
}
export function wheelTravel({forward,lateral,yawDelta,x,z,steer=0,locked=false}){
 if(locked)return 0;
 return (forward-yawDelta*x)*Math.cos(steer)+(lateral+yawDelta*z)*Math.sin(steer);
}
export function advanceSpin(angle,distance,radius){return wrapSpin(angle+distance/Math.max(.13,radius))}
export function damp(current,target,dt,rate=12){return current+(target-current)*(1-Math.exp(-Math.max(0,dt)*rate))}
