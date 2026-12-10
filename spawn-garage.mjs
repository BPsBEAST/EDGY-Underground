// Shared map coordinates and stable lobby slot allocation.
export const SPAWN_GARAGE={x:40,z:102,w:44,d:32};
export const SPAWN_SLOTS=Object.freeze([25,35,45,55].map(x=>Object.freeze({x,z:100,h:0})));
export const inSpawnGarage=(x,z,padding=0)=>Math.abs(x-40)<=24+padding&&z>=84-padding&&z<=120+padding;
export function freeSpawnSlot(used){return SPAWN_SLOTS.findIndex((_,i)=>!used.includes(i))}
export function stoppedForSpawn(speed){return Number.isFinite(speed)&&Math.abs(speed)<=.12}
