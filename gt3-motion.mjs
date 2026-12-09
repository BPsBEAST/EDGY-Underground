// GT3 RS material-merger partition: preserve original indexed triangle geometry.
export const SLOTS=['FP','FN','RP','RN'];
export function corner(x,z){return (z>0?'F':'R')+(x>0?'P':'N')}
export function partitionCorners(indices,position){
 const out=Object.fromEntries(SLOTS.map(s=>[s,[]]));
 if(indices.length%3)return null;
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i],b=indices[i+1],c=indices[i+2];
  const s=corner(...position(a));if(s!==corner(...position(b))||s!==corner(...position(c)))return null;
  out[s].push(a,b,c);
 }
 return out;
}
export function cameraPreset(view){return [{distance:5.7,height:1.75,look:.7,fov:66},{distance:9,height:3.4,look:3,fov:67},{distance:16,height:8,look:3,fov:68},{distance:-2.1,height:1.22,look:24,fov:73}][view]||{distance:5.7,height:1.75,look:.7,fov:66}}
export function orbitOffset(yaw,pitch,distance,height){return {x:-Math.sin(yaw)*distance*Math.cos(pitch),z:-Math.cos(yaw)*distance*Math.cos(pitch),y:height+Math.sin(pitch)*distance}}
