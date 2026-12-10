import http from 'node:http';
import {WebSocketServer} from 'ws';
import {createRelay} from './relay-core.mjs';
const relay=createRelay(),server=http.createServer((req,res)=>{if(req.url==='/health'){res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*'});res.end(JSON.stringify({ok:true,version:'0.8.5',impostor:true,spawnGarage:true,chat:true,challenges:true,...relay.stats()}))}else{res.writeHead(404);res.end('Not found')}});
const wss=new WebSocketServer({noServer:true,maxPayload:2048,perMessageDeflate:false});
server.on('upgrade',(req,socket,head)=>{const origin=req.headers.origin||'';if(req.url!=='/ws'||!['https://bpsbeast.github.io','http://127.0.0.1:8080','http://localhost:8080'].includes(origin)){socket.write('HTTP/1.1 403 Forbidden\r\n\r\n');socket.destroy();return}wss.handleUpgrade(req,socket,head,ws=>wss.emit('connection',ws,req))});
wss.on('connection',ws=>{ws.alive=true;ws.on('pong',()=>ws.alive=true);relay.attach(ws)});
setInterval(()=>relay.tick(),100).unref();setInterval(()=>{for(const ws of wss.clients){if(!ws.alive){ws.terminate();continue}ws.alive=false;ws.ping()}},30000).unref();
server.listen(Number(process.env.PORT)||8081,'0.0.0.0');
