import assert from 'node:assert/strict';
import {createRelay} from '../relay-core.mjs';
import {createRelayLobby} from '../relay-client.mjs';
import {PROTOCOL} from '../lobby.mjs';
import {COURSE,courseFor} from '../online-race.mjs';
let time=1000;
const relay=createRelay({now:()=>time}),cars=new Set(['s13','gt3rs']);
class MockServerSocket{
 constructor(){this.readyState=1;this.bufferedAmount=0;this.handlers={}}
 on(type,fn){this.handlers[type]=fn}
 send(raw){this.client.onmessage?.({data:raw})}
 close(){if(this.readyState!==1)return;this.readyState=3;this.handlers.close?.();this.client.readyState=3;this.client.onclose?.()}
}
class MockClientSocket{
 constructor(){this.readyState=0;this.bufferedAmount=0;this.server=new MockServerSocket();this.server.client=this;relay.attach(this.server);Promise.resolve().then(()=>{this.readyState=1;this.onopen?.()})}
 send(raw){this.server.handlers.message?.(raw)}
 close(){this.server.close()}
}
let hostState={car:'s13',x:0,z:120,h:0,color:0xffffff,driving:true};
const options={cars,Socket:MockClientSocket,url:'https://example.test',now:()=>time};
const receivedHost=[],receivedGuest=[];const host=createRelayLobby({...options,getState:()=>hostState,onChat:m=>receivedHost.push(m)});
const guest=createRelayLobby({...options,getState:()=>({...hostState,car:'gt3rs',x:10}),onChat:m=>receivedGuest.push(m)});
host.host('Host');await Promise.resolve();assert.ok(host.view().connected);
guest.join('Guest',host.view().code);await Promise.resolve();assert.ok(guest.view().connected);assert.equal(host.view().players.length,2);assert.equal(host.view().spawnSlot,0);assert.equal(guest.view().spawnSlot,1);
const third=createRelayLobby({...options,getState:()=>hostState});const fourth=createRelayLobby({...options,getState:()=>hostState});third.join('Third',host.view().code);fourth.join('Fourth',host.view().code);await Promise.resolve();assert.equal(third.view().spawnSlot,2);assert.equal(fourth.view().spawnSlot,3);third.leave();assert.equal(fourth.view().spawnSlot,3);const replacement=createRelayLobby({...options,getState:()=>hostState});replacement.join('Replacement',host.view().code);await Promise.resolve();assert.equal(replacement.view().spawnSlot,2);replacement.leave();fourth.leave();
host.tick();guest.tick();relay.tick();assert.equal(guest.view().players.find(p=>p.name==='Host').state.x,0);
time+=100;hostState={...hostState,x:25};host.tick();relay.tick();assert.equal(guest.view().players.find(p=>p.name==='Host').state.x,25);
const receivedOther=[];const other=createRelayLobby({...options,getState:()=>hostState,onChat:m=>receivedOther.push(m)});other.host('Other');await Promise.resolve();assert.ok(other.view().connected);assert.ok(host.view().chat&&guest.view().chat);assert.ok(host.sendChat('Hello'));assert.equal(receivedGuest.at(-1).text,'Hello');assert.equal(receivedHost.at(-1).name,'Host');assert.ok(!host.sendChat('Spam'));time+=800;assert.ok(guest.sendChat('  Hi  '));assert.equal(receivedHost.at(-1).text,'Hi');assert.equal(receivedOther.length,0);assert.ok(other.sendChat('Private'));assert.equal(receivedGuest.length,2);other.leave();
assert.ok(host.view().impostorEnabled&&guest.view().impostorEnabled);assert.ok(host.despawn());assert.equal(guest.view().players.find(p=>p.id===host.view().localId).state.driving,false);time+=100;hostState={...hostState,driving:true};host.tick();guest.tick();relay.tick();
assert.ok(host.view().racing&&guest.view().racing);assert.ok(guest.startRace());assert.ok(host.view().invite);assert.equal(host.view().race,null);assert.ok(host.answerRace(false));assert.equal(guest.view().invite,null);assert.equal(guest.view().race,null);assert.ok(host.startRace('cavalum'));assert.equal(guest.view().invite.course,'cavalum');assert.equal(guest.view().invite.creator,host.view().localId);assert.ok(guest.answerRace(true));assert.equal(guest.view().race.phase,'countdown');assert.equal(guest.view().race.entries.length,2);
const started=host.view().race.id;assert.ok(host.startRace());assert.equal(host.view().race.id,started);time+=5100;relay.tick();assert.equal(guest.view().race.phase,'running');
const selected=courseFor('cavalum').points;for(const [x,z] of selected.slice(1)){time+=1000;hostState={...hostState,x,z};host.tick();relay.tick()}assert.equal(guest.view().race.entries.find(e=>e.id===host.view().localId).idx,selected.length);assert.ok(guest.view().race.entries.find(e=>e.id===host.view().localId).finish>0);guest.leave();relay.tick();assert.equal(host.view().race.phase,'finished');assert.ok(host.view().race.entries.find(e=>e.id!==host.view().localId).dnf);
const again=createRelayLobby({...options,getState:()=>({...hostState,x:40,z:0})});again.join('Again',host.view().code);await Promise.resolve();time+=100;hostState={...hostState,x:180,z:-350,driving:true};host.tick();again.tick();relay.tick();assert.equal(again.view().players.find(p=>p.id===host.view().localId).state.x,180);assert.ok(host.startRace('impostor'));assert.equal(again.view().invite.course,'impostor');assert.ok(again.answerRace(true));assert.equal(host.view().impostor.phase,'countdown');assert.equal(host.view().impostor.entries.length,2);time+=5100;host.tick();again.tick();relay.tick();assert.equal(host.view().impostor.phase,'running');assert.equal(again.view().impostor.id,host.view().impostor.id);assert.ok(again.despawn());assert.equal(host.view().impostor.phase,'finished');again.leave();
host.leave();assert.ok(!guest.view().connected);assert.equal(relay.stats().rooms,0);
console.log('Relay host, join, state forwarding and disconnect passed');
