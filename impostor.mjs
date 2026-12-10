import {carBox,carContact} from './vehicle-contact.mjs';
export const ROUND_MS=120000,COUNTDOWN_MS=5000,TAG_COOLDOWN=3000;
export function createImpostor(ids,now,id,random=Math.random){
 const entries=ids.map(id=>({id,spent:0,left:false}));
 return {id,entries,it:ids[Math.min(ids.length-1,Math.floor(random()*ids.length))],startAt:now+COUNTDOWN_MS,endAt:now+COUNTDOWN_MS+ROUND_MS,lastAt:now+COUNTDOWN_MS,immuneUntil:now+COUNTDOWN_MS+TAG_COOLDOWN,finished:false,tags:0};
}
export function advanceImpostor(g,now,drivers){
 if(!g||g.finished)return;
 const t=Math.min(now,g.endAt),entry=g.entries.find(e=>e.id===g.it);
 if(t>g.lastAt){if(entry)entry.spent+=t-g.lastAt;g.lastAt=t}
 for(const e of g.entries)if(!drivers.has(e.id))e.left=true;
 const active=g.entries.filter(e=>!e.left);
 if(active.length<2||now>=g.endAt){g.finished=true;return}
 if(!active.some(e=>e.id===g.it)){g.it=active[0].id;g.immuneUntil=now+TAG_COOLDOWN}
 if(now<g.immuneUntil||now<g.startAt)return;
 const a=drivers.get(g.it);if(!a)return;
 // Enlarged oriented footprint allows contact just before the local collision solver separates cars.
 const box=s=>carBox(s.x,s.z,s.h,{length:5.7,width:2.7});
 const candidates=active.filter(e=>e.id!==g.it).map(e=>({e,s:drivers.get(e.id)})).filter(({s})=>s&&carContact(box(a),box(s))).sort((a1,b)=>Math.hypot(a1.s.x-a.x,a1.s.z-a.z)-Math.hypot(b.s.x-a.x,b.s.z-a.z));
 if(candidates.length){g.it=candidates[0].e.id;g.tags++;g.immuneUntil=now+TAG_COOLDOWN}
}
export function impostorSnapshot(g,now){
 if(!g)return null;
 const phase=g.finished?'finished':now<g.startAt?'countdown':'running';
 const entries=g.entries.map(e=>({...e}));const eligible=entries.filter(e=>!e.left).sort((a,b)=>a.spent-b.spent);
 return {id:g.id,it:g.it,phase,remaining:Math.max(0,(phase==='countdown'?g.startAt:g.endAt)-now),immune:Math.max(0,g.immuneUntil-now),tags:g.tags,entries,winners:phase==='finished'&&eligible.length?eligible.filter(e=>e.spent===eligible[0].spent).map(e=>e.id):[]};
}
