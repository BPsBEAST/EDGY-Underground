import {PROTOCOL,MAX_PLAYERS,normalizeCode,validCode,cleanName,cleanState} from './lobby.mjs?v=086';
import {cleanChat} from './session-chat.mjs';
export function createRelayLobby({cars,getState,onChange=()=>{},onChat=()=>{},onChatError=()=>{},onRaceError=()=>{},url,Socket=globalThis.WebSocket,now=()=>performance.now()}){
 let ws=null,epoch=0,timer=null,lastSend=-Infinity,role='',code='',name='',status='Offline',phase='idle',connected=false,id='',players=[],spawnSlot=null,chat=false,lastChat=-Infinity,racing=false,race=null,challenges=false,invite=null,impostorEnabled=false,impostor=null;
 const view=()=>({role,code,name,status,phase,connected,localId:id,players,spawnSlot,chat,racing,race,challenges,invite,impostorEnabled,impostor});
 const notify=()=>onChange(view());
 const send=m=>{if(ws?.readyState===1&&ws.bufferedAmount<65536)try{ws.send(JSON.stringify({v:PROTOCOL,...m}));return true}catch{}return false};
 function leave(reason='Offline'){epoch++;clearTimeout(timer);const old=ws;ws=null;role='';code='';id='';players=[];spawnSlot=null;connected=false;chat=false;racing=false;race=null;challenges=false;invite=null;impostorEnabled=false;impostor=null;lastChat=-Infinity;phase='idle';status=reason;lastSend=-Infinity;if(old){try{old.close()}catch{}}notify()}
 function start(kind,n,c){
  if(kind==='guest'&&!validCode(normalizeCode(c))){status='Enter an 8-character lobby code';notify();return}
  leave();const e=epoch;role=kind;name=cleanName(n);code=kind==='guest'?normalizeCode(c):'';phase='transport';status='Connecting to relay server…';notify();
  timer=setTimeout(()=>{if(e===epoch)leave('Relay unavailable or waking up. Retry.')},90000);
  try{const endpoint=new URL('/ws',url);endpoint.protocol=endpoint.protocol==='https:'?'wss:':'ws:';ws=new Socket(endpoint.href);
   ws.onopen=()=>{if(e!==epoch)return;phase='handshake';status='Connected to server · opening lobby…';notify();send({type:kind==='host'?'host':'join',name,code})};
   ws.onmessage=event=>{if(e!==epoch)return;let m;try{m=JSON.parse(event.data)}catch{return}if(m.v!==PROTOCOL)return;
    if(m.type==='error'||m.type==='closed'){leave(String(m.reason||'Lobby closed'));return}
    if(m.type==='welcome'&&validCode(m.code)&&typeof m.id==='string'){id=m.id;code=m.code;role=m.role;spawnSlot=Number.isInteger(m.spawnSlot)&&m.spawnSlot>=0&&m.spawnSlot<MAX_PLAYERS?m.spawnSlot:null;chat=m.chat===true;racing=m.racing===true;challenges=m.challenges===true;impostorEnabled=m.impostorEnabled===true;connected=true;phase='ready';status=role==='host'?'Lobby open · relay':'Connected · relay';clearTimeout(timer);notify()}
    if(m.type==='chat'&&connected&&typeof m.id==='string'&&typeof m.sender==='string'&&cleanChat(m.text)){onChat({id:m.id,sender:m.sender,name:cleanName(m.name),text:cleanChat(m.text)});return}
    if(m.type==='impostor-start'&&connected&&impostorEnabled&&m.impostor&&Array.isArray(m.impostor.entries)){impostor=m.impostor;invite=null;return}
    if(m.type==='race-error'){onRaceError(String(m.reason||'Race unavailable'));return}
    if(m.type==='chat-error'){onChatError(String(m.reason||'Message not sent'));return}
    if(m.type==='roster'&&connected&&Array.isArray(m.players)&&m.players.length<=MAX_PLAYERS){players=m.players.filter(p=>p&&typeof p.id==='string').map(p=>({id:p.id,name:cleanName(p.name),state:cleanState(p.state,cars),spawnSlot:p.spawnSlot}));race=racing&&m.race&&Array.isArray(m.race.entries)?m.race:null;invite=challenges&&m.invite&&Array.isArray(m.invite.answers)?m.invite:null;if(m.chat===true)chat=true;if(m.challenges===true)challenges=true;if(m.impostorEnabled===true)impostorEnabled=true;impostor=impostorEnabled&&m.impostor&&Array.isArray(m.impostor.entries)?m.impostor:null;}
   };
   ws.onclose=()=>{if(e===epoch)leave(connected?'Relay disconnected. Rejoin to reconnect.':'Could not reach the shared server. It may be waking up. Retry.')};
   ws.onerror=()=>{if(e===epoch){status='Relay connection error · check server URL or retry';notify()}};
  }catch{leave('Invalid relay server URL')}
 }
 function tick(force=false){if(!connected||!force&&now()-lastSend<100)return;lastSend=now();const state=cleanState(getState(),cars);if(state)send({type:'state',state})}
 function sendChat(value){const text=cleanChat(value);if(!connected||!text||now()-lastChat<750)return false;if(!send({type:'chat',text}))return false;lastChat=now();return true}
 return {host:n=>start('host',n),join:(n,c)=>start('guest',n,c),view,leave,tick,despawn:()=>connected&&send({type:'despawn'}),sendChat,startRace:course=>connected&&challenges&&(course!=='impostor'||impostorEnabled)&&send({type:'race-invite',course}),answerRace:accept=>connected&&challenges&&!!invite&&send({type:'race-answer',id:invite.id,accept}),cancelRace:()=>connected&&!!invite&&send({type:'race-cancel',id:invite.id})};
}
