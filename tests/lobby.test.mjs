import assert from 'node:assert/strict';
import {MAX_PLAYERS,makeCode,normalizeCode,validCode,cleanName,cleanState,createLobby,onlineVehicle} from '../lobby.mjs';
assert.equal(MAX_PLAYERS,4);assert.equal(makeCode({getRandomValues:a=>a.fill(0)}),'AAAAAAAA');
assert.equal(normalizeCode('ab cd-2345'),'ABCD2345');assert.ok(validCode('ABCD2345'));assert.ok(!validCode('IO123456'));
assert.equal(cleanName('  Driver  '),'Driver');assert.equal(cleanName('x'.repeat(50)).length,20);
const cars=new Set(['s13','gt3rs']),state={car:'s13',x:0,z:120,h:0,color:0xffffff,driving:true};
assert.deepEqual(cleanState(state,cars),state);for(const bad of [{x:9999},{z:NaN},{h:Infinity},{color:-1},{car:'unknown'},{driving:'yes'}])assert.equal(cleanState({...state,...bad},cars),null);
console.log('Lobby code and state validation passed');

// Deterministic fake transport: exercise host/guest lifecycle and state relay without the cloud.
class Events{
 constructor(){this.events=new Map()}
 on(type,fn){if(!this.events.has(type))this.events.set(type,[]);this.events.get(type).push(fn)}
 emit(type,data){for(const fn of this.events.get(type)||[])fn(data)}
}
const registry=new Map();let sequence=0;
const defer=fn=>Promise.resolve().then(fn);
class Link extends Events{
 constructor(peer){super();this.peer=peer;this.open=false}
 send(data){if(this.open&&this.other.open)this.other.emit('data',JSON.parse(JSON.stringify(data)))}
 close(){if(!this.open&&!this.other?.open)return;this.open=false;this.other.open=false;this.emit('close');this.other.emit('close')}
}
class FakePeer extends Events{
 constructor(id){super();this.id=typeof id==='string'?id:'guest-'+(++sequence);this.links=[];registry.set(this.id,this);defer(()=>this.emit('open',this.id))}
 connect(id){const remote=registry.get(id),a=new Link(id),b=new Link(this.id);a.other=b;b.other=a;this.links.push(a);remote.links.push(b);defer(()=>{remote.emit('connection',b);a.open=b.open=true;b.emit('open');a.emit('open')});return a}
 destroy(){this.destroyed=true;registry.delete(this.id);for(const l of this.links)l.close()}
}
let dropHello=true,dropRoster=true;
const originalSend=Link.prototype.send;Link.prototype.send=function(data){if(data.type==='hello'&&dropHello){dropHello=false;return}if(data.type==='roster'&&dropRoster){dropRoster=false;return}return originalSend.call(this,data)};
let clock=1000,guestState={...state,x:17};const factory=async()=>FakePeer;
const host=createLobby({cars,getState:()=>state,peerFactory:factory,now:()=>clock});
const guest=createLobby({cars,getState:()=>guestState,peerFactory:factory,now:()=>clock});
const flush=async()=>{for(let i=0;i<8;i++)await Promise.resolve()};
await host.host('Host');await flush();assert.ok(host.view().connected);
await guest.join('Guest',host.view().code);await flush();assert.equal(guest.view().phase,'handshake');assert.ok(!guest.view().connected);clock+=800;guest.tick();assert.ok(!guest.view().connected);clock+=800;guest.tick();assert.ok(guest.view().connected);assert.equal(host.view().players.length,2);
guest.tick();host.tick();assert.equal(host.view().players.find(p=>p.name==='Guest').state.x,17);
guestState={...guestState,x:25};clock+=110;guest.tick();host.tick();assert.equal(guest.view().players.find(p=>p.name==='Guest').state.x,25);
guestState={...guestState,x:9999};clock+=110;guest.tick();host.tick();assert.equal(host.view().players.find(p=>p.name==='Guest').state.x,25);
guest.leave();assert.equal(host.view().players.length,1);await guest.join('Guest',host.view().code);await flush();assert.ok(guest.view().connected);host.leave();assert.ok(!guest.view().connected);
console.log('Simulated host, join, relay, validation, leave and host disconnect passed');

const roster=[{id:'s13'},{id:'gt3rs'}],freshCareer={active:null,owned:{},cash:12000};const before=JSON.stringify(freshCareer);assert.equal(onlineVehicle(roster,freshCareer).id,'s13');assert.equal(onlineVehicle(roster,freshCareer,'gt3rs').id,'gt3rs');assert.equal(onlineVehicle(roster,{active:'gt3rs'}).id,'gt3rs');assert.equal(onlineVehicle(roster,freshCareer,'unknown').id,'s13');assert.equal(JSON.stringify(freshCareer),before);console.log('Online loan car selection works without changing career');
