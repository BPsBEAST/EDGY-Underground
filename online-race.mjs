// Shared course and lightweight arcade vehicle contact.
export const COURSE=[[0,120],[120,120],[120,0],[120,-120],[0,-120],[-120,-120],[-120,0],[-120,120],[0,120]];
export function gridPosition(i){return {x:-4-Math.floor(i/2)*7,z:120+(i%2===0?-3:3),h:Math.PI/2}}
export function contactDepth(a,b){
 if(Math.hypot(a.x-b.x,a.z-b.z)>a.shape.offset+b.shape.offset+a.shape.radius+b.shape.radius)return 0;
 let depth=0;for(const i of [-1,0,1])for(const j of [-1,0,1]){
 const ax=a.x+Math.sin(a.h)*a.shape.offset*i,az=a.z+Math.cos(a.h)*a.shape.offset*i,bx=b.x+Math.sin(b.h)*b.shape.offset*j,bz=b.z+Math.cos(b.h)*b.shape.offset*j;
 depth=Math.max(depth,a.shape.radius+b.shape.radius-Math.hypot(ax-bx,az-bz));
 }return depth;
}
export function vehicleBlocks(from,to,other){const next=contactDepth(to,other);return next>.025&&next>contactDepth(from,other)+.0001}
export function createRace(ids,now,id){return {id,startAt:now+5000,entries:ids.map((p,i)=>({id:p,grid:i,idx:1,finish:null,dnf:false}))}}
export function racePhase(r,now){return now<r.startAt?'countdown':r.entries.every(e=>e.finish!==null||e.dnf)||now-r.startAt>300000?'finished':'running'}
export function updateRaceProgress(r,id,state,now){const e=r.entries.find(e=>e.id===id);if(!e||e.dnf||e.finish!==null||racePhase(r,now)!=='running')return;if(!state.driving){e.dnf=true;return}const target=COURSE[e.idx];if(target&&Math.hypot(state.x-target[0],state.z-target[1])<11){e.idx++;if(e.idx===COURSE.length)e.finish=now-r.startAt}}
export function raceSnapshot(r,now){if(!r)return null;const phase=racePhase(r,now);return {id:r.id,phase,remaining:Math.max(0,r.startAt-now),elapsed:Math.max(0,now-r.startAt),entries:r.entries.map(e=>({...e,dnf:e.dnf||(phase==='finished'&&e.finish===null)}))}}
