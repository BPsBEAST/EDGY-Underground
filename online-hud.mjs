// Presentation only; no extra network traffic or server changes.
const PALETTE=['#ffbd68','#86eaa7','#f592e0','#83b5ff','#e1e878','#bca4ff','#ff8a87','#64ded8'];
export function playerColors(players){
 const used=new Set(),colors=new Map();
 for(const id of [...new Set(players.map(p=>p.id))].sort()){
  let hash=2166136261;for(let i=0;i<id.length;i++)hash=Math.imul(hash^id.charCodeAt(i),16777619);
  let slot=(hash>>>0)%PALETTE.length;while(used.has(slot)&&used.size<PALETTE.length)slot=(slot+1)%PALETTE.length;
  used.add(slot);colors.set(id,PALETTE[slot]);
 }return colors;
}
export function rosterChanges(before,after,localId){const a=new Map(before.map(p=>[p.id,p])),b=new Map(after.map(p=>[p.id,p]));return [...after.filter(p=>p.id!==localId&&!a.has(p.id)).map(p=>({id:p.id,name:p.name,joined:true})),...before.filter(p=>p.id!==localId&&!b.has(p.id)).map(p=>({id:p.id,name:p.name,joined:false}))]}
export function distanceLabel(d){return d>=1000?(d/1000).toFixed(1)+' km':Math.round(Math.max(0,d))+' m'}
export function canShowTag(projected,distance,ready){return ready&&distance<=95&&projected.z>=-1&&projected.z<=1&&Math.abs(projected.x)<.97&&Math.abs(projected.y)<.94}
export function markerAngle(heading,radarAngle){return radarAngle+Math.PI-heading}
