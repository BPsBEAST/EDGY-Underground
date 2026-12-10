'use strict';
const http=require('node:http'), fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const MAP=["333333333333333","300000000000003","300000000000003","300110000220003","300110000220003","300000000000003","300020100000003","300000010000003","300000001020003","300000000000003","300022000011003","300022000011003","300000000000003","300000000000003","333333333333333"];
const HEIGHT={'1':1.85,'2':1.48,'3':.94}, EYE=.92, PLAYER_HEIGHT=1.12, RADIUS=.19;
const SPAWNS=[[2.5,2.5,Math.PI/4],[12.5,12.5,-3*Math.PI/4]];
const rooms=new Map(), now=Date.now, clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const cell=(x,y)=>MAP[Math.floor(y)]?.[Math.floor(x)]||'3';
function free(x,y){return [[-RADIUS,-RADIUS],[RADIUS,-RADIUS],[-RADIUS,RADIUS],[RADIUS,RADIUS]].every(([a,b])=>cell(x+a,y+b)==='0');}
function clearShot(p,a,pitch,dist){for(let t=.04;t<dist;t+=.035){let h=EYE+Math.tan(pitch)*t,c=cell(p.x+Math.cos(a)*t,p.y+Math.sin(a)*t);if(h<0||HEIGHT[c]>=h)return false;}return true;}
function makePlayer(name){return {id:crypto.randomUUID(),name,x:0,y:0,a:0,pitch:0,hp:100,ammo:30,score:0,last:now(),lastShot:0,lastHit:0,reload:0,input:{},inputAt:0,ready:false};}
function spawn(p,i){[p.x,p.y,p.a]=SPAWNS[i];Object.assign(p,{pitch:0,hp:100,ammo:30,reload:0,lastShot:0,lastHit:0,input:{},inputAt:0});}
function reset(r){r.round++;r.state='countdown';r.until=now()+3000;r.winnerSlot=null;r.players.forEach(spawn);}
function finish(r,w){w.score++;r.winnerSlot=r.players.indexOf(w);r.state=w.score>=7?'finished':'roundover';r.until=now()+2800;}
function waiting(r){r.state='waiting';r.round=0;r.winnerSlot=null;r.until=0;r.players.forEach((p,i)=>{p.score=0;p.ready=false;spawn(p,i);});}
function snapshot(r,p){return {id:r.id,private:r.private,state:r.state,round:r.round,until:r.until,serverTime:now(),winnerSlot:r.winnerSlot,me:p.id,players:r.players.map((v,slot)=>({id:v===p?v.id:null,slot,name:v.name,x:v.x,y:v.y,a:v.a,pitch:v.pitch,hp:v.hp,ammo:v.ammo,score:v.score,reload:v.reload,lastShot:v.lastShot,lastHit:v.lastHit,ready:v.ready})),map:MAP};}
function simulate(r,p,t,dt,enemy){let q=t-p.inputAt<400?p.input:{};let f=Number(!!q.w)-Number(!!q.s),s=Number(!!q.d)-Number(!!q.a),n=Math.max(1,Math.hypot(f,s)),speed=(q.shift?1.7:3.0)*dt/n;
let dx=(Math.cos(p.a)*f-Math.sin(p.a)*s)*speed,dy=(Math.sin(p.a)*f+Math.cos(p.a)*s)*speed;
if(free(p.x+dx,p.y)&&(!enemy||Math.hypot(p.x+dx-enemy.x,p.y-enemy.y)>.4))p.x+=dx;
if(free(p.x,p.y+dy)&&(!enemy||Math.hypot(p.x-enemy.x,p.y+dy-enemy.y)>.4))p.y+=dy;
if(p.reload&&t>=p.reload){p.ammo=30;p.reload=0;}
if((q.reload||q.fire&&!p.ammo)&&p.ammo<30&&!p.reload)p.reload=t+1800;
if(!q.fire||p.reload||!p.ammo||t-p.lastShot<135)return;
p.lastShot=t;p.ammo--;
if(!enemy)return;
const vx=enemy.x-p.x,vy=enemy.y-p.y,along=vx*Math.cos(p.a)+vy*Math.sin(p.a),side=Math.abs(-vx*Math.sin(p.a)+vy*Math.cos(p.a)),height=EYE+Math.tan(p.pitch)*along;
if(along>0&&side<.20&&height>.035&&height<PLAYER_HEIGHT&&clearShot(p,p.a,p.pitch,along-.08)){enemy.hp=Math.max(0,enemy.hp-(height>.94&&side<.13?100:34));p.lastHit=t;if(!enemy.hp)finish(r,p);}
}
let lastTick=now();function tick(){let t=now(),dt=clamp((t-lastTick)/1000,0,.065);lastTick=t;
for(const [id,r] of rooms){const old=r.players.length;r.players=r.players.filter(p=>t-p.last<15000);if(!r.players.length){rooms.delete(id);continue;}if(r.players.length<2){if(old!==r.players.length||r.state!=='waiting')waiting(r);simulate(r,r.players[0],t,dt,null);continue;}
if(r.state==='waiting'){reset(r);continue;}if(r.state==='countdown'&&t>=r.until){r.state='live';r.until=t+60000;}
if(r.state==='roundover'&&t>=r.until){reset(r);continue;}if(r.state!=='live')continue;
if(t>=r.until){const [a,b]=r.players;if(a.hp===b.hp){r.state='roundover';r.winnerSlot=null;r.until=t+2000;}else finish(r,a.hp>b.hp?a:b);continue;}
for(const p of r.players){simulate(r,p,t,dt,r.players.find(v=>v!==p));if(r.state!=='live')break;}}}
setInterval(tick,33).unref();
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store','Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'Content-Type','Access-Control-Allow-Methods':'GET,POST,OPTIONS'});res.end(JSON.stringify(data));}
async function body(req){let raw='';for await(const c of req){raw+=c;if(raw.length>16000)throw Error('Pedido demasiado grande');}return JSON.parse(raw||'{}');}
const staticFiles={};
const server=http.createServer(async(req,res)=>{try{const u=new URL(req.url,'http://localhost');if(req.method==='OPTIONS')return json(res,204,{});
if(u.pathname==='/api/rooms'&&req.method==='GET')return json(res,200,[...rooms.values()].filter(r=>!r.private&&r.players.length===1).map(r=>({id:r.id,host:r.players[0].name,count:1,map:'Rooftop'})));
if(u.pathname.startsWith('/api/')&&req.method==='POST'){let b=await body(req),r=rooms.get(String(b.room||'').toUpperCase());
if(u.pathname==='/api/create'||u.pathname==='/api/join'){let name=String(b.name||'').trim().slice(0,20);if(!name)return json(res,400,{error:'Escolhe um nickname.'});if(u.pathname==='/api/create'){if(rooms.size>=100)return json(res,503,{error:'Servidor cheio. Tenta novamente.'});let id;do{id=crypto.randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(id));r={id,private:!!b.private,players:[],state:'waiting',round:0,until:0,winnerSlot:null};rooms.set(id,r);}
if(!r)return json(res,404,{error:'Sala inexistente.'});if(r.players.length>=2)return json(res,409,{error:'Sala cheia.'});let p=makePlayer(name);spawn(p,r.players.length);r.players.push(p);return json(res,200,snapshot(r,p));}
let p=r?.players.find(p=>p.id===b.token);if(!p)return json(res,404,{error:'Sessão terminada.'});p.last=now();
if(u.pathname==='/api/leave'){r.players=r.players.filter(v=>v!==p);if(!r.players.length)rooms.delete(r.id);else waiting(r);return json(res,200,{});}
if(u.pathname==='/api/rematch'){if(r.state==='finished'){p.ready=true;if(r.players.length===2&&r.players.every(v=>v.ready)){r.players.forEach(v=>{v.ready=false;v.score=0;});r.round=0;reset(r);}}return json(res,200,snapshot(r,p));}
if(u.pathname==='/api/input'){if(r.state==='live'||r.state==='waiting'){let q=b.input||{};if(Number.isFinite(q.angle))p.a=Math.atan2(Math.sin(q.angle),Math.cos(q.angle));if(Number.isFinite(q.pitch))p.pitch=clamp(q.pitch,-1.05,1.05);p.input=q;p.inputAt=now();}return json(res,200,snapshot(r,p));}}
if(req.method==='GET'&&staticFiles[u.pathname]){const file=staticFiles[u.pathname];res.writeHead(200,{'Content-Type':file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':'text/css; charset=utf-8'});return res.end(fs.readFileSync(path.join(__dirname,file)));}
return json(res,404,{error:'Not found'});}catch(e){if(!res.headersSent)json(res,400,{error:'Pedido inválido.'});else res.end();}});
if(require.main===module)server.listen(process.env.PORT||3000,'0.0.0.0',()=>console.log('EDGY X1 Rooftop online'));
module.exports={server,MAP,rooms,free,clearShot};
