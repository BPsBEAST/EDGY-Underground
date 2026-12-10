// Shared map coordinates and stable lobby slot allocation.
export const SPAWN_GARAGE={x:40,z:104,w:36,d:28};
export const SPAWN_SLOTS=Object.freeze([28,36,44,52].map(x=>Object.freeze({x,z:103,h:0})));
export const inSpawnGarage=(x,z,padding=0)=>Math.abs(x-40)<=20+padding&&z>=89-padding&&z<=120+padding;
export function freeSpawnSlot(used){return SPAWN_SLOTS.findIndex((_,i)=>!used.includes(i))}
export function stoppedForSpawn(speed){return Number.isFinite(speed)&&Math.abs(speed)<=.12}
