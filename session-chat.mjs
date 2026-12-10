export const CHAT_LIMIT=180,CHAT_HISTORY=50;
export function cleanChat(value){return typeof value==='string'?value.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,CHAT_LIMIT):''}
export function recenterOrbit(orbit,now,dt){
 if(now-orbit.lastMove<650)return;
 const t=Math.exp(-Math.max(0,dt)*5.5);orbit.yaw*=t;orbit.pitch*=t;
 if(Math.abs(orbit.yaw)<.002)orbit.yaw=0;if(Math.abs(orbit.pitch)<.002)orbit.pitch=0;
}
