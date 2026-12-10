import assert from 'node:assert/strict';
import {createRelay} from '../relay-core.mjs';
import {createRelayLobby} from '../relay-client.mjs';
import {PROTOCOL} from '../lobby.mjs';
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
guest.join('Guest',host.view().code);await Promise.resolve();assert.ok(guest.view().connected);assert.equal(host.view().players.length,2);
host.tick();guest.tick();relay.tick();assert.equal(guest.view().players.find(p=>p.name==='Host').state.x,0);
time+=100;hostState={...hostState,x:25};host.tick();relay.tick();assert.equal(guest.view().players.find(p=>p.name==='Host').state.x,25);
const receivedOther=[];const other=createRelayLobby({...options,getState:()=>hostState,onChat:m=>receivedOther.push(m)});other.host('Other');await Promise.resolve();assert.ok(other.view().connected);assert.ok(host.view().chat&&guest.view().chat);assert.ok(host.sendChat('Hello'));assert.equal(receivedGuest.at(-1).text,'Hello');assert.equal(receivedHost.at(-1).name,'Host');assert.ok(!host.sendChat('Spam'));time+=800;assert.ok(guest.sendChat('  Hi  '));assert.equal(receivedHost.at(-1).text,'Hi');assert.equal(receivedOther.length,0);assert.ok(other.sendChat('Private'));assert.equal(receivedGuest.length,2);other.leave();
host.leave();assert.ok(!guest.view().connected);assert.equal(relay.stats().rooms,0);
console.log('Relay host, join, state forwarding and disconnect passed');
