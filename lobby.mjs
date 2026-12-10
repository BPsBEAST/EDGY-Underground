// Private casual free roam. Host relays bounded state; no career data transmitted.
export const MAX_PLAYERS=4,PROTOCOL=1;
const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',prefix='edgy-underground-v1-';
export function makeCode(random=crypto){return Array.from(random.getRandomValues(new Uint8Array(8)),n=>alphabet[n&31]).join('')}
export function normalizeCode(s){return String(s??'').toUpperCase().replace(/[-\s]/g,'')}
export function validCode(s){return /^[A-HJ-NP-Z2-9]{8}$/.test(s)}
// Online loan cars never modify the career inventory.
export function onlineVehicle(cars,career,requested){return cars.find(c=>c.id===requested)||cars.find(c=>c.id===career?.active)||cars[0]}
export function cleanName(s){return String(s??'').replace(/[\x00-\x1f\x7f]/g,'').trim().slice(0,20)||'Driver'}
const finite=(n,min,max)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max;
export function cleanState(s,cars){
 if(!s||typeof s!=='object'||!cars.has(s.car)||!finite(s.x,-180,900)||!finite(s.z,-180,180)||!finite(s.h,-Math.PI,Math.PI)||!finite(s.color,0,0xffffff)||!Number.isInteger(s.color)||typeof s.driving!=='boolean')return null;
 return {car:s.car,x:s.x,z:s.z,h:s.h,color:s.color,driving:s.driving};
}
let peerLoader;
export function loadPeer(){
 if(globalThis.Peer)return Promise.resolve(globalThis.Peer);
 return peerLoader??=new Promise((resolve,reject)=>{
  const script=document.createElement('script');script.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';script.async=true;
  const timer=setTimeout(()=>{script.remove();reject(Error('Signaling library timed out'))},12000);
  script.onload=()=>{clearTimeout(timer);globalThis.Peer?resolve(globalThis.Peer):reject(Error('Signaling unavailable'))};
  script.onerror=()=>{clearTimeout(timer);script.remove();reject(Error('Signaling library unavailable'))};document.head.append(script);
 }).catch(e=>{peerLoader=null;throw e});
}
export function createLobby({cars,getState,onChange=()=>{},peerFactory=loadPeer,now=()=>performance.now()}){
 let peer=null,hostLink=null,role='',code='',name='',status='Offline',id='',connected=false,epoch=0,timer=null,lastSend=-Infinity,lastHello=-Infinity,phase='idle';
 const links=new Map(),members=new Map();let peers=[];
 const view=()=>({role,code,name,status,phase,connected,players:role==='host'?[{id,name,state:getState()},...members.values()].map(({id,name,state})=>({id,name,state})):peers,localId:id});
 const notify=()=>onChange(view());
 function stage(next,message){phase=next;status=message;notify()}
 function deadline(e,ms,message){clearTimeout(timer);timer=setTimeout(()=>{if(e===epoch)leave(message)},ms)}
 const send=(c,m)=>{if(c?.open&&(c.dataChannel?.bufferedAmount??0)<65536)try{c.send(m)}catch{}};
 const packet=(type,extra={})=>({v:PROTOCOL,type,...extra});
 function leave(reason='Offline'){
  epoch++;clearTimeout(timer);const old=peer;peer=null;hostLink=null;role='';code='';id='';connected=false;status=reason;links.clear();members.clear();peers=[];lastSend=-Infinity;lastHello=-Infinity;phase='idle';
  if(old&&!old.destroyed)old.destroy();notify();
 }
 function broadcast(){
  const players=view().players.map(p=>({id:p.id,name:p.name,state:p.state}));
  for(const [pid,c] of links)if(members.has(pid))send(c,packet('roster',{players}));
 }
 function accept(c,e){
  if(e!==epoch||links.size>=MAX_PLAYERS-1||links.has(c.peer)){c.on('open',()=>{send(c,packet('reject',{reason:'Lobby full'}));setTimeout(()=>c.close(),150)});return}
  links.set(c.peer,c);let last=-Infinity;
  const limit=setTimeout(()=>{if(!members.has(c.peer))c.close()},35000);
  c.on('data',m=>{
   if(e!==epoch||!m||m.v!==PROTOCOL)return;
   if(m.type==='hello'){
    if(!members.has(c.peer)){clearTimeout(limit);members.set(c.peer,{id:c.peer,name:cleanName(m.name),state:null});notify()}
    broadcast();return;
   }
   if(m.type==='state'&&members.has(c.peer)&&now()-last>=60){
    const s=cleanState(m.state,cars);if(!s)return;last=now();members.get(c.peer).state=s;
   }
  });
  const remove=()=>{clearTimeout(limit);if(e!==epoch||links.get(c.peer)!==c)return;links.delete(c.peer);members.delete(c.peer);broadcast();notify()};
  c.on('close',remove);c.on('error',()=>{remove();c.close()});
 }
 function joinHost(c,e){
  hostLink=c;stage('transport','Host located · establishing direct connection…');
  deadline(e,35000,'Could not establish WebRTC connection. Try disabling VPN or changing network.');
  const hello=()=>{lastHello=now();send(c,packet('hello',{name}))};
  c.on('open',()=>{if(e!==epoch)return;stage('handshake','Connection open · waiting for host confirmation…');deadline(e,18000,'Host did not confirm entry. Check both players are on the same game version.');hello()});
  const pc=c.peerConnection;if(pc?.addEventListener)pc.addEventListener('iceconnectionstatechange',()=>{if(e!==epoch||connected)return;if(pc.iceConnectionState==='failed')stage('transport','Direct connection failed · waiting for relay or timeout…')});
  c.on('data',m=>{
   if(e!==epoch||!m||m.v!==PROTOCOL)return;
   if(m.type==='reject'){leave('Lobby full or unavailable');return}
   if(m.type!=='roster'||!Array.isArray(m.players)||m.players.length>MAX_PLAYERS)return;
   const next=[],seen=new Set();for(const p of m.players){
    if(!p||typeof p.id!=='string'||p.id.length>120||seen.has(p.id))return;seen.add(p.id);
    const state=p.state==null?null:cleanState(p.state,cars);// A malformed or temporarily out-of-range driving snapshot must not block admission.
    
    next.push({id:p.id,name:cleanName(p.name),state});
   }
   if(!seen.has(id)||!seen.has(c.peer))return;
   peers=next;const first=!connected;connected=true;status='Connected';phase='ready';clearTimeout(timer);if(first)notify();
  });
  c.on('close',()=>{if(e===epoch)leave('Host disconnected')});
  c.on('error',()=>{if(e===epoch)leave('Connection failed')});
 }
 async function start(kind,displayName,inputCode){
  const normalized=normalizeCode(inputCode);if(kind==='guest'&&!validCode(normalized)){status='Enter an 8-character lobby code';notify();return}
  leave();const e=epoch;role=kind;name=cleanName(displayName);code=kind==='host'?makeCode():normalized;stage('signaling','Connecting to signaling service…');
  deadline(e,20000,'Signaling unavailable. Check network and VPN.');
  try{
   const Peer=await peerFactory();if(e!==epoch)return;
   peer=kind==='host'?new Peer(prefix+code,{debug:0}):new Peer({debug:0});
   peer.on('open',peerId=>{if(e!==epoch)return;id=peerId;if(kind==='host'){connected=true;status='Lobby open';phase='ready';clearTimeout(timer);notify()}else joinHost(peer.connect(prefix+code,{serialization:'json',reliable:true}),e)});
   peer.on('connection',c=>{if(kind==='host'&&e===epoch)accept(c,e);else c.close()});
   peer.on('error',err=>{if(e===epoch)leave(err?.type==='peer-unavailable'?'Lobby not found':err?.type==='unavailable-id'?'Code already used. Create again.':'Connection failed: '+String(err?.type||'network'))});
   peer.on('disconnected',()=>{if(e===epoch)leave('Signaling disconnected. Rejoin to reconnect.')});
  }catch{if(e===epoch)leave('Unable to connect to signaling service')}
 }
 function tick(){
  if(!connected){if(role==='guest'&&hostLink?.open&&now()-lastHello>=750){lastHello=now();send(hostLink,packet('hello',{name}))}return}
  if(now()-lastSend<100)return;lastSend=now();
  if(role==='host')broadcast();else{const state=cleanState(getState(),cars);if(state)send(hostLink,packet('state',{state}))}
 }
 return {host:n=>start('host',n),join:(n,c)=>start('guest',n,c),leave,tick,view};
}
