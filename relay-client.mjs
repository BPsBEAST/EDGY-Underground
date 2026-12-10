import {PROTOCOL,MAX_PLAYERS,normalizeCode,validCode,cleanName,cleanState} from './lobby.mjs';
export function createRelayLobby({cars,getState,onChange=()=>{},url,Socket=globalThis.WebSocket,now=()=>performance.now()}){
 let ws=null,epoch=0,timer=null,lastSend=-Infinity,role='',code='',name='',status='Offline',phase='idle',connected=false,id='',players=[];
 const view=()=>({role,code,name,status,phase,connected,localId:id,players});
 const notify=()=>onChange(view());
 const send=m=>{if(ws?.readyState===1&&ws.bufferedAmount<65536)try{ws.send(JSON.stringify({v:PROTOCOL,...m}))}catch{}};
 function leave(reason='Offline'){epoch++;clearTimeout(timer);const old=ws;ws=null;role='';code='';id='';players=[];connected=false;phase='idle';status=reason;lastSend=-Infinity;if(old){try{old.close()}catch{}}notify()}
 function start(kind,n,c){
  if(kind==='guest'&&!validCode(normalizeCode(c))){status='Enter an 8-character lobby code';notify();return}
  leave();const e=epoch;role=kind;name=cleanName(n);code=kind==='guest'?normalizeCode(c):'';phase='transport';status='Connecting to relay server…';notify();
  timer=setTimeout(()=>{if(e===epoch)leave('Relay unavailable or waking up. Retry.')},90000);
  try{const endpoint=new URL('/ws',url);endpoint.protocol=endpoint.protocol==='https:'?'wss:':'ws:';ws=new Socket(endpoint.href);
   ws.onopen=()=>{if(e!==epoch)return;phase='handshake';status='Connected to server · opening lobby…';notify();send({type:kind==='host'?'host':'join',name,code})};
   ws.onmessage=event=>{if(e!==epoch)return;let m;try{m=JSON.parse(event.data)}catch{return}if(m.v!==PROTOCOL)return;
    if(m.type==='error'||m.type==='closed'){leave(String(m.reason||'Lobby closed'));return}
    if(m.type==='welcome'&&validCode(m.code)&&typeof m.id==='string'){id=m.id;code=m.code;role=m.role;connected=true;phase='ready';status=role==='host'?'Lobby open · relay':'Connected · relay';clearTimeout(timer);notify()}
    if(m.type==='roster'&&connected&&Array.isArray(m.players)&&m.players.length<=MAX_PLAYERS){players=m.players.filter(p=>p&&typeof p.id==='string').map(p=>({id:p.id,name:cleanName(p.name),state:cleanState(p.state,cars)}));}
   };
   ws.onclose=()=>{if(e===epoch)leave(connected?'Relay disconnected. Rejoin to reconnect.':'Could not reach the shared server. It may be waking up. Retry.')};
   ws.onerror=()=>{if(e===epoch){status='Relay connection error · check server URL or retry';notify()}};
  }catch{leave('Invalid relay server URL')}
 }
 function tick(){if(!connected||now()-lastSend<100)return;lastSend=now();const state=cleanState(getState(),cars);if(state)send({type:'state',state})}
 return {host:n=>start('host',n),join:(n,c)=>start('guest',n,c),view,leave,tick};
}
