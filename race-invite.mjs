export const INVITE_MS=20000;
export function makeInvite(id,creator,drivers,now,course){return {id,creator,course,expires:now+INVITE_MS,answers:drivers.map(id=>({id,status:id===creator?'accepted':'pending'}))}}
export function answerInvite(invite,id,accept){const entry=invite.answers.find(x=>x.id===id);if(!entry||entry.status!=='pending')return false;entry.status=accept?'accepted':'declined';return true}
export function inviteResult(invite,drivers,now){
 const active=new Set(drivers);if(!active.has(invite.creator))return [];
 for(const a of invite.answers)if(!active.has(a.id))a.status='declined';
 if(now<invite.expires&&invite.answers.some(a=>a.status==='pending'))return null;
 return invite.answers.filter(a=>a.status==='accepted'&&active.has(a.id)).map(a=>a.id);
}
export function inviteSnapshot(invite,now){return invite?{id:invite.id,creator:invite.creator,course:invite.course,remaining:Math.max(0,invite.expires-now),answers:invite.answers.map(a=>({...a}))}:null}
