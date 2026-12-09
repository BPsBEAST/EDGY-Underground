// Shared city layout, independent of Three.js and the career save.
export const DISTRICTS = [
  {id:'neon',name:'Neon Row',x:-60,z:-60,color:'#ff52ba',material:1,height:[18,35],landmark:{name:'Nightshift Arcade',x:-36,z:0,dx:24,dz:24,face:1}},
  {id:'skyline',name:'Skyline Quarter',x:60,z:-60,color:'#65d9ff',material:0,height:[38,76],landmark:{name:'Skyline Tower',x:36,z:0,dx:-24,dz:24,face:1}},
  {id:'iron',name:'Iron Works',x:-60,z:60,color:'#ffb86b',material:2,height:[6,14],landmark:{name:'Iron Works Customs',x:-36,z:120,dx:24,dz:24,face:1}},
  {id:'after',name:'After Hours',x:60,z:60,color:'#ad92ff',material:1,height:[12,26],landmark:{name:'After Hours Club',x:36,z:120,dx:-24,dz:24,face:1}}
];
export function districtAt(x,z) {
  return DISTRICTS.find(d=>Math.sign(d.x)===(x<0?-1:1)&&Math.sign(d.z)===(z<0?-1:1));
}
export function discoverAt(x,z,visited,radius=18) {
  const found=DISTRICTS.find(d=>!visited.has(d.id)&&Math.hypot(x-d.landmark.x,z-d.landmark.z)<=radius);
  if(found)visited.add(found.id);
  return found||null;
}
export function blockHeight(d,random,isLandmark=false) {
  const [lo,hi]=d.height;
  return isLandmark&&d.id==='skyline'?hi:lo+(hi-lo)*Math.max(0,Math.min(1,random));
}
