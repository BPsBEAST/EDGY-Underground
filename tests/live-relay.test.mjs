// Explicit smoke test of the deployed service. Creates a temporary lobby and closes it.
import assert from 'node:assert/strict';
import {WebSocket} from 'ws';
import {RELAY_URL} from '../relay-config.mjs';
const endpoint=new URL('/ws',RELAY_URL);endpoint.protocol='wss:';
const sockets=[];
function client(){
 const socket=new WebSocket(endpoint,{origin:'https://bpsbeast.github.io',handshakeTimeout:85000});sockets.push(socket);
 const queue=[],waiters=new Set();let fail;
 socket.on('message',raw=>{const m=JSON.parse(String(raw));queue.push(m);if(queue.length>100)queue.shift();for(const wake of [...waiters])wake()});
 socket.on('error',e=>{fail=e;for(const wake of [...waiters])wake()});
 function wait(predicate,timeout=15000){return new Promise((resolve,reject)=>{let timer;const check=()=>{if(fail){finish();reject(fail);return}const index=queue.findIndex(predicate);if(index>=0){const m=queue.splice(index,1)[0];finish();resolve(m)}};function finish(){clearTimeout(timer);waiters.delete(check)}timer=setTimeout(()=>{finish();reject(Error('Relay response timeout'))},timeout);waiters.add(check);check()})}
 const open=new Promise((resolve,reject)=>{socket.once('open',resolve);socket.once('error',reject)});
 return {open,wait,send:m=>socket.send(JSON.stringify({v:1,...m})),socket};
}
try{
 const host=client();await host.open;host.send({type:'host',name:'EDGY smoke host'});const welcome=await host.wait(m=>m.type==='welcome');assert.match(welcome.code,/^[A-HJ-NP-Z2-9]{8}$/);assert.equal(welcome.chat,true,'deployed relay has no chat capability');assert.equal(welcome.challenges,true,'deployed relay has no challenge capability');assert.equal(welcome.impostorEnabled,true,'deployed relay has no Impostor capability');
 const guest=client();await guest.open;guest.send({type:'join',code:welcome.code,name:'EDGY smoke guest'});const joined=await guest.wait(m=>m.type==='welcome');assert.equal(joined.code,welcome.code);
 await host.wait(m=>m.type==='roster'&&m.players.length===2);await guest.wait(m=>m.type==='roster'&&m.players.length===2);
 guest.send({type:'state',state:{car:'s13',x:10,z:120,h:0,color:16777215,driving:true}});
 await host.wait(m=>m.type==='roster'&&m.players.some(p=>p.id===joined.id&&p.state?.x===10));
 host.send({type:'chat',text:'Smoke chat'});await guest.wait(m=>m.type==='chat'&&m.text==='Smoke chat'&&m.sender===welcome.id);
 host.send({type:'state',state:{car:'s13',x:0,z:120,h:0,color:16777215,driving:true}});await guest.wait(m=>m.type==='roster'&&m.players.some(p=>p.id===welcome.id&&p.state?.driving));
 guest.send({type:'race-invite',course:'impostor'});const invitation=await host.wait(m=>m.type==='roster'&&m.invite?.creator===joined.id&&m.invite.course==='impostor');host.send({type:'race-answer',id:invitation.invite.id,accept:true});await guest.wait(m=>m.type==='roster'&&m.impostor?.phase==='countdown'&&m.impostor.entries.length===2);
 await host.wait(m=>m.type==='roster'&&m.impostor?.phase==='running');await guest.wait(m=>m.type==='roster'&&m.impostor?.phase==='running');
 guest.send({type:'despawn'});await host.wait(m=>m.type==='roster'&&m.players.some(p=>p.id===joined.id&&p.state?.driving===false));
 await host.wait(m=>m.type==='roster'&&m.impostor?.phase==='finished');
 host.send({type:'leave'});await guest.wait(m=>m.type==='closed');
 console.log('Live WSS smoke passed: create, join, chat, Impostor countdown/run, despawn, close.');
}finally{for(const socket of sockets)socket.terminate()}
