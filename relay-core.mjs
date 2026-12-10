import {MAX_PLAYERS,PROTOCOL,validCode,normalizeCode,cleanName,cleanState} from './lobby.mjs';
import {CARS} from './career.js';
import {cleanChat} from './session-chat.mjs';
import {COURSES,createRace,racePhase,raceSnapshot,updateRaceProgress} from './online-race.mjs';
import {makeInvite,answerInvite,inviteResult,inviteSnapshot} from './race-invite.mjs';
import {freeSpawnSlot} from './spawn-garage.mjs';
import {randomBytes,randomUUID} from 'node:crypto';
const cars=new Set(CARS.map(c=>c.id)),alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function createRelay({now=Date.now,limit=250}={}){
 const rooms=new Map(),clients=new Map();
 function send(c,m){try{if(c.socket.readyState===1&&c.socket.bufferedAmount<65536)c.socket.send(JSON.stringify({v:PROTOCOL,...m}))}catch{}}
 function roster(room){const players=[...room.members].map(c=>({id:c.id,name:c.name,state:c.state,spawnSlot:c.spawnSlot}));for(const c of room.members)send(c,{type:'roster',code:room.code,host:room.host.id,players,race:raceSnapshot(room.race,now()),invite:inviteSnapshot(room.invite,now()),chat:true,challenges:true})}
 function resolveInvite(room){if(!room.invite)return;const ids=inviteResult(room.invite,[...room.members].filter(p=>p.state?.driving).map(p=>p.id),now());if(ids===null)return;const course=room.invite.course;room.invite=null;if(ids.length>=2)room.race=createRace(ids,now(),randomUUID(),course);else for(const c of room.members)send(c,{type:'race-error',reason:'Challenge ended · fewer than two accepted drivers'})}
 function leave(c){const room=c.room;if(!room)return;c.room=null;room.members.delete(c);const entry=room.race?.entries.find(e=>e.id===c.id);if(entry&&entry.finish===null)entry.dnf=true;if(room.host===c){rooms.delete(room.code);for(const m of room.members){m.room=null;send(m,{type:'closed',reason:'Host left the lobby'})}room.members.clear()}else{resolveInvite(room);roster(room)}}
 function attach(socket){
  if(clients.size>=limit){socket.close(1013,'Server busy');return}
  const c={socket,id:randomUUID(),room:null,name:'Driver',state:null,lastState:-Infinity,lastChat:-Infinity,window:now(),count:0};clients.set(socket,c);
  socket.on('message',raw=>{
   if(now()-c.window>=1000){c.window=now();c.count=0}if(++c.count>35)return;
   if(raw.length>2048)return;let m;try{m=JSON.parse(String(raw))}catch{return}if(!m||m.v!==PROTOCOL)return;
   if(m.type==='host'||m.type==='join'){
    if(c.room)return;let code=normalizeCode(m.code);let room;
    if(m.type==='host'){if(rooms.size>=100){send(c,{type:'error',reason:'Server busy'});return}do{code=Array.from(randomBytes(8),b=>alphabet[b&31]).join('')}while(rooms.has(code));room={code,host:c,members:new Set()};rooms.set(code,room)}
    else{room=validCode(code)?rooms.get(code):null;if(!room){send(c,{type:'error',reason:'Lobby not found'});return}if(room.members.size>=MAX_PLAYERS){send(c,{type:'error',reason:'Lobby full'});return}}
    c.room=room;c.name=cleanName(m.name);c.state=null;c.spawnSlot=freeSpawnSlot([...room.members].map(m=>m.spawnSlot));room.members.add(c);send(c,{type:'welcome',id:c.id,code,role:room.host===c?'host':'guest',spawnSlot:c.spawnSlot,chat:true,racing:true,challenges:true});roster(room);return;
   }
   if(m.type==='leave'){leave(c);return}
   if(m.type==='race-start'){send(c,{type:'race-error',reason:'Update game to send race challenges'});return}
   if(m.type==='race-invite'&&c.room){const room=c.room,drivers=[...room.members].filter(p=>p.state?.driving).map(p=>p.id);if(!drivers.includes(c.id)||drivers.length<2||room.invite||room.race&&racePhase(room.race,now())!=='finished'){send(c,{type:'race-error',reason:'At least 2 drivers · no active race or challenge'});return}const course=Object.hasOwn(COURSES,m.course)?m.course:'centre';room.invite=makeInvite(randomUUID(),c.id,drivers,now(),course);roster(room);return}
   if(m.type==='race-answer'&&c.room){const room=c.room;if(!room.invite||m.id!==room.invite.id||now()>=room.invite.expires||typeof m.accept!=='boolean'||!c.state?.driving)return;if(answerInvite(room.invite,c.id,m.accept)){resolveInvite(room);roster(room)}return}
   if(m.type==='race-cancel'&&c.room?.invite?.creator===c.id&&m.id===c.room.invite.id){c.room.invite=null;for(const p of c.room.members)send(p,{type:'race-error',reason:'Challenge cancelled'});roster(c.room);return}
   if(m.type==='chat'&&c.room){const text=cleanChat(m.text);if(!text||now()-c.lastChat<700){send(c,{type:'chat-error',reason:'Slow down or enter a message.'});return}c.lastChat=now();const msg={type:'chat',id:randomUUID(),sender:c.id,name:c.name,text};for(const member of c.room.members)send(member,msg);return}
   if(m.type==='state'&&c.room&&now()-c.lastState>=70){const s=cleanState(m.state,cars);if(s){c.lastState=now();c.state=s;if(c.room.race)updateRaceProgress(c.room.race,c.id,s,now())}}
  });
  const remove=()=>{leave(c);clients.delete(socket)};socket.on('close',remove);socket.on('error',remove);
 }
 return {attach,tick(){for(const room of rooms.values()){resolveInvite(room);roster(room)}},stats(){return {rooms:rooms.size,clients:clients.size}}};
}
