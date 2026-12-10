// Shared course and lightweight arcade vehicle contact.
export const COURSE=[[0,120],[120,120],[120,0],[120,-120],[0,-120],[-120,-120],[-120,0],[-120,120],[0,120]];
export const COURSES={
 centre:{name:'Santa Marta Downtown',points:[[0,120],[0,0],[120,0],[120,-120],[0,-120],[0,-55],[-22,-45.1],[-62.1,-52.6],[-95.1,-73.7],[-120,-65],[-120,0],[0,0],[0,120]]},
 cavalum:{name:'Cavalum Cross-City Sprint',points:[[-120,0],[0,0],[120,0],[240,0],[237.2,-14.1],[231,-56.2],[236.1,-100.3],[240,-120],[258,-113.3],[298.4,-102],[337.1,-102.2],[350,-103],[359.8,-86.1],[374.1,-48.3]]}
};
export function courseFor(id){return COURSES[id]||{name:'Midnight Circuit',points:COURSE}}
// Same checkpoint area in the 3D client and authoritative relay.
// Wider at junctions, capped on closely spaced bends to avoid overlapping zones.
export function checkpointRadius(points,index){
 const p=points[index],prev=points[index-1],next=points[index+1];if(!p||!prev)return 18;
 const coord=q=>Array.isArray(q)?q:[q.x,q.y];
 const [x,z]=coord(p),[ax,az]=coord(prev),a=Math.hypot(x-ax,z-az);
 if(!next)return Math.min(20,a*.48);
 const [bx,bz]=coord(next),b=Math.hypot(bx-x,bz-z);
 const turn=Math.abs(Math.atan2((x-ax)*(bz-z)-(z-az)*(bx-x),(x-ax)*(bx-x)+(z-az)*(bz-z)));
 const desired=turn>.65?23:turn>.25?20:18;
 return Math.min(desired,a*.48,b*.48);
}
export function gridPosition(i,course){const [a,b]=courseFor(course).points,h=Math.atan2(b[0]-a[0],b[1]-a[1]),back=4+Math.floor(i/2)*7,side=i%2===0?3:-3;return {x:a[0]-Math.sin(h)*back+Math.cos(h)*side,z:a[1]-Math.cos(h)*back-Math.sin(h)*side,h}}
export function contactDepth(a,b){
 if(Math.hypot(a.x-b.x,a.z-b.z)>a.shape.offset+b.shape.offset+a.shape.radius+b.shape.radius)return 0;
 let depth=0;for(const i of [-1,0,1])for(const j of [-1,0,1]){
 const ax=a.x+Math.sin(a.h)*a.shape.offset*i,az=a.z+Math.cos(a.h)*a.shape.offset*i,bx=b.x+Math.sin(b.h)*b.shape.offset*j,bz=b.z+Math.cos(b.h)*b.shape.offset*j;
 depth=Math.max(depth,a.shape.radius+b.shape.radius-Math.hypot(ax-bx,az-bz));
 }return depth;
}
export function vehicleBlocks(from,to,other){const next=contactDepth(to,other);return next>.025&&next>contactDepth(from,other)+.0001}
export function createRace(ids,now,id,course){return {id,course,startAt:now+5000,entries:ids.map((p,i)=>({id:p,grid:i,idx:1,finish:null,dnf:false}))}}
export function racePhase(r,now){return now<r.startAt?'countdown':r.entries.every(e=>e.finish!==null||e.dnf)||now-r.startAt>300000?'finished':'running'}
export function updateRaceProgress(r,id,state,now){const e=r.entries.find(e=>e.id===id);if(!e||e.dnf||e.finish!==null||racePhase(r,now)!=='running')return;if(!state.driving){e.dnf=true;return}const points=courseFor(r.course).points,target=points[e.idx];if(target&&Math.hypot(state.x-target[0],state.z-target[1])<=checkpointRadius(points,e.idx)){e.idx++;if(e.idx===points.length)e.finish=now-r.startAt}}
export function raceSnapshot(r,now){if(!r)return null;const phase=racePhase(r,now);return {id:r.id,course:r.course,phase,remaining:Math.max(0,r.startAt-now),elapsed:Math.max(0,now-r.startAt),entries:r.entries.map(e=>({...e,dnf:e.dnf||(phase==='finished'&&e.finish===null)}))}}
