import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const TAU=Math.PI*2;
let seed=17;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const scene=new T.Scene();scene.background=new T.Color(0x101324);scene.fog=new T.FogExp2(0x101324,.0046);
const camera=new T.PerspectiveCamera(67,innerWidth/innerHeight,.1,520);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;$('world').appendChild(renderer.domElement);
scene.add(new T.HemisphereLight(0x9caaff,0x42343e,2.1));const moon=new T.DirectionalLight(0xc5d5ff,2.0);moon.position.set(-80,120,60);scene.add(moon);
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
const asphalt=mat(0x232836,{roughness:.72}), sidewalk=mat(0x4d4d62), dark=mat(0x101320), white=mat(0xc3c7d7), yellow=mat(0xedae48);
const neonC=mat(0x24d6ff,{emissive:0x18aaff,emissiveIntensity:2.6}),neonP=mat(0xfc37bb,{emissive:0xe814a9,emissiveIntensity:2.5}),warm=mat(0xffda9f,{emissive:0xff9a42,emissiveIntensity:1.6});
const unit=new T.BoxGeometry(1,1,1);const colliders=[];
function box(parent,m,w,h,d,x,y,z){const o=new T.Mesh(unit,m);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o}
box(scene,asphalt,360,.3,360,0,-.17,0);
const roads=[-120,0,120];
for(const k of roads){for(let j=-174;j<180;j+=12){if(roads.some(r=>Math.abs(j-r)<15))continue;box(scene,yellow,.13,.025,5,k,.012,j);box(scene,yellow,5,.025,.13,j,.013,k)}
for(const side of [-1,1]){box(scene,white,.14,.026,360,k+side*10,.018,0);box(scene,white,360,.026,.14,0,.018,k+side*10)}}
function windows(index){const c=document.createElement('canvas');c.width=128;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=['#202538','#2f253b','#242c38'][index];ctx.fillRect(0,0,128,256);for(let y=8;y<256;y+=18)for(let x=6;x<128;x+=22){ctx.fillStyle=rand()<.48?['#719dc3','#d8b27e','#a783ba'][Math.floor(rand()*3)]:'#131826';ctx.fillRect(x,y,13,9)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const buildings=[0,1,2].map(i=>{const tex=windows(i);return new T.MeshStandardMaterial({color:0xffffff,map:tex,emissive:0x404966,emissiveMap:tex,emissiveIntensity:.75,roughness:.85})});
for(const bx of [-60,60])for(const bz of [-60,60]){
 box(scene,sidewalk,96,.28,96,bx,.13,bz);
 for(const dx of [-24,24])for(const dz of [-24,24]){
  const x=bx+dx,z=bz+dz,w=28+rand()*12,d=28+rand()*12,h=14+rand()*37;
  const b=box(scene,buildings[Math.floor(rand()*3)],w,h,d,x,h/2+.28,z);colliders.push({x,z,w:w/2+1.5,d:d/2+1.5});
  box(scene,dark,w+1,.6,d+1,x,h+.5,z);
  if(rand()>.24){const n=rand()>.5?neonC:neonP;box(scene,n,w+.05,.24,.25,x,2.9,z+d/2+.13);box(scene,n,.25,.24,d+.05,x+w/2+.13,2.9,z);box(scene,n,5,.9,.28,x,h-1.6,z+d/2+.14)}
  box(scene,dark,5,2,6,x,h+1.3,z);
 }
}
// Smaller industrial buildings outside the circuit.
for(const s of [-1,1])for(let q=-90;q<=90;q+=45){for(const swap of [false,true]){
 const x=swap?s*154:q,z=swap?q:s*154,w=30,d=25,h=6+rand()*9;
 box(scene,buildings[1],w,h,d,x,h/2,z);colliders.push({x,z,w:w/2+1.5,d:d/2+1.5});
 box(scene,neonP,w,.18,.2,x,2.5,z+d/2+.12)
}}
const pole=mat(0x596176,{metalness:.65});
for(const x of roads)for(let z=-165;z<=165;z+=30){if(roads.some(v=>Math.abs(z-v)<14))continue;for(const s of [-1,1]){box(scene,pole,.2,6,.2,x+s*12,3,z);box(scene,pole,2,.15,.15,x+s*11,5.9,z);box(scene,warm,1.15,.12,.43,x+s*10,5.8,z)}}
// Decorative neon billboards and boundary barriers.
for(let i=0;i<4;i++){const x=i%2?174:-174,z=i<2?174:-174;box(scene,neonC,4,.4,4,x,.3,z)}
const rail=mat(0x697287,{metalness:.6});for(const s of [-1,1]){box(scene,rail,354,.7,.5,0,.35,s*178);box(scene,rail,.5,.7,354,s*178,.35,0)}
const route=[[0,120],[120,120],[120,0],[120,-120],[0,-120],[-120,-120],[-120,0],[-120,120],[0,120]].map(([x,z])=>new T.Vector2(x,z));
const checkpoint=new T.Group();const ring=new T.Mesh(new T.TorusGeometry(5.8,.12,8,48),neonC);ring.position.y=5.8;checkpoint.add(ring);for(const x of [-7,7])box(checkpoint,neonC,.23,5.8,.23,x,2.9,0);scene.add(checkpoint);checkpoint.visible=false;
function makeCar(color){
 const g=new T.Group();const paint=mat(color,{metalness:.55,roughness:.27}),glass=mat(0x131e33,{metalness:.5,roughness:.2}),rubber=mat(0x101014),rim=mat(0x9ca6b7,{metalness:.85,roughness:.25});
 box(g,paint,2.12,.54,4.35,0,.63,0);box(g,paint,2.08,.23,1.45,0,.99,1.28);box(g,glass,1.68,.64,1.95,0,1.1,-.28);box(g,paint,1.58,.12,1.55,0,1.45,-.32);box(g,dark,2.18,.15,.46,0,.38,2.03);box(g,dark,2.18,.15,.35,0,.4,-2.05);
 const tail=mat(0xff183c,{emissive:0xff0022,emissiveIntensity:3});for(const s of [-1,1]){box(g,warm,.6,.18,.1,s*.69,.79,2.19);box(g,tail,.63,.17,.1,s*.69,.78,-2.19);box(g,paint,.12,.45,.12,s*.73,1.08,-1.79)}
 box(g,paint,2.04,.12,.42,0,1.34,-1.83);
 const wheels=[];for(const x of [-1.04,1.04])for(const z of [-1.37,1.37]){const pivot=new T.Group();pivot.position.set(x,.43,z);g.add(pivot);const mesh=new T.Mesh(new T.CylinderGeometry(.42,.42,.29,16),rubber);mesh.rotation.z=Math.PI/2;pivot.add(mesh);const hub=new T.Mesh(new T.CylinderGeometry(.24,.24,.305,12),rim);hub.rotation.z=Math.PI/2;pivot.add(hub);wheels.push({pivot,mesh,hub,front:z>0})}
 const glow=new T.Mesh(new T.PlaneGeometry(3.2,5.3),new T.MeshBasicMaterial({color,transparent:true,opacity:.10,depthWrite:false,side:T.DoubleSide}));glow.rotation.x=-Math.PI/2;glow.position.y=.045;g.add(glow);
 const shadow=new T.Mesh(new T.PlaneGeometry(2.4,4.6),new T.MeshBasicMaterial({color:0x02030a,transparent:true,opacity:.42,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.035;g.add(shadow);scene.add(g);return {g,wheels};
}
const player=makeCar(0x29bddd);let pos=new T.Vector2(0,120),vel=new T.Vector2(),heading=Math.PI/2,nitro=100,view=0,mode='menu',running=false,race=null,clock=0,keys=new Set(),soundOn=false,audio=null,best=null;
try{best=Number(localStorage.getItem('edgy-midnight-best'))||null}catch{}
const format=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
function showBest(){$('best').textContent='PERSONAL BEST · '+(best?format(best):'—')}showBest();
const bots=[0xef497b,0xf6a744,0xa989ff].map((c,i)=>({...makeCar(c),p:new T.Vector2(),idx:1,h:Math.PI/2,speed:30+i*1.4,finish:null}));
function reset(){pos.set(0,120);vel.set(0,0);heading=Math.PI/2;nitro=100;player.g.position.set(pos.x,0,pos.y);player.g.rotation.y=heading}
function updateCheckpoint(){if(!race||race.idx>=route.length){checkpoint.visible=false;return}const p=route[race.idx],prev=route[race.idx-1];checkpoint.position.set(p.x,0,p.y);checkpoint.rotation.y=Math.atan2(p.x-prev.x,p.y-prev.y);checkpoint.visible=true}
function start(isRace){reset();mode=isRace?'race':'free';running=true;race=isRace?{idx:1,elapsed:0,count:3,finished:false,place:1}:null;for(let i=0;i<bots.length;i++){const b=bots[i];b.p.set(-8-i*7,120+(i%2?4:-4));b.idx=1;b.h=Math.PI/2;b.finish=null;b.g.visible=isRace;b.g.position.set(b.p.x,0,b.p.y);b.g.rotation.y=b.h}
 updateCheckpoint();$('menu').hidden=true;$('hud').hidden=false;$('mode').textContent=isRace?'MIDNIGHT CIRCUIT':'FREE ROAM';$('objective').textContent=isRace?'Checkpoint 1 / 8':'Own the night.';$('raceinfo').textContent=isRace?'Get ready.':'Explore the city or press R to race.';$('countdown').textContent=isRace?'3':'';camera.position.set(-10,6,120);keys.clear()}
function menu(){running=false;keys.clear();$('menu').hidden=false;$('hud').hidden=true;showBest()}
$('play').onclick=()=>start(false);$('race').onclick=()=>start(true);$('pause').onclick=menu;
function onKey(e,down){const k=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Backspace'].includes(k))e.preventDefault();if(down){keys.add(k);if(e.repeat)return;if(k==='Escape'){menu();return}if(k==='KeyR'&&running)start(true);if(k==='KeyC')view=(view+1)%3;if(k==='Backspace'&&running){if(mode==='race')start(true);else reset()}}else keys.delete(k)}
addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)menu()});
document.querySelectorAll('[data-key]').forEach(b=>{const key=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(key)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(key))});
const held=(...k)=>k.some(x=>keys.has(x));
$('sound').onclick=async()=>{try{if(!audio){const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type='sawtooth';filter.type='lowpass';filter.frequency.value=250;gain.gain.value=0;osc.connect(filter).connect(gain).connect(ctx.destination);osc.start();audio={ctx,osc,gain,filter}}await audio.ctx.resume();soundOn=!soundOn;$('sound').textContent=soundOn?'SOUND ON':'SOUND OFF'}catch(e){$('sound').textContent='AUDIO UNAVAILABLE'}};
function drive(dt){
 const forward=new T.Vector2(Math.sin(heading),Math.cos(heading)),side=new T.Vector2(forward.y,-forward.x);
 let longitudinal=vel.dot(forward),lateral=vel.dot(side);
 const throttle=held('KeyW','ArrowUp')?1:0,brake=held('KeyS','ArrowDown')?1:0,steer=(held('KeyA','ArrowLeft')?1:0)-(held('KeyD','ArrowRight')?1:0),drift=held('Space'),boost=held('ShiftLeft','ShiftRight')&&throttle&&nitro>0;
 longitudinal+=dt*(throttle*(boost?19:11)-brake*(longitudinal>1?24:6));
 longitudinal*=Math.exp(-dt*(drift?.46:.19));if(!throttle&&!brake)longitudinal*=Math.exp(-dt*.32);
 longitudinal=clamp(longitudinal,-12,boost?69:52);nitro=clamp(nitro+dt*(boost?-26:5),0,100);
 lateral*=Math.exp(-dt*(drift?1.25:7.5));
 heading+=steer*dt*(drift?1.65:1.28)*clamp(Math.abs(longitudinal)/9,0,1)*Math.sign(longitudinal||1)*(1-clamp(Math.abs(longitudinal)/100,0,.46));
 // Retain a portion of momentum during handbrake turns.
 const nf=new T.Vector2(Math.sin(heading),Math.cos(heading)),ns=new T.Vector2(nf.y,-nf.x);
 const desired=nf.multiplyScalar(longitudinal).addScaledVector(ns,lateral);
 vel.lerp(desired,1-Math.exp(-dt*(drift?4:14)));
 const next=pos.clone().addScaledVector(vel,dt);
 const blocked=(x,z)=>Math.abs(x)>175||Math.abs(z)>175||colliders.some(b=>Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.d);
 if(blocked(next.x,next.y)){if(!blocked(next.x,pos.y))pos.x=next.x;else vel.x*=-.23;if(!blocked(pos.x,next.y))pos.y=next.y;else vel.y*=-.23;vel.multiplyScalar(.72)}else pos.copy(next);
 player.g.position.set(pos.x,0,pos.y);player.g.rotation.y=heading;
 for(const w of player.wheels){if(w.front)w.pivot.rotation.y=steer*.28;w.mesh.rotation.x+=longitudinal*dt/0.42;w.hub.rotation.x=w.mesh.rotation.x}
}
function advanceRace(dt){
 if(!race||race.finished)return;
 race.elapsed+=dt;
 for(const b of bots){if(b.finish!==null)continue;let target=route[b.idx];const d=target.clone().sub(b.p);const len=d.length(),step=b.speed*dt;if(len<=step){b.p.copy(target);b.idx++;if(b.idx>=route.length)b.finish=race.elapsed}else{b.p.addScaledVector(d,step/len);b.h+=angle(b.h,Math.atan2(d.x,d.y))*Math.min(1,dt*7)}b.g.position.set(b.p.x,0,b.p.y);b.g.rotation.y=b.h}
 if(pos.distanceTo(route[race.idx])<11){race.idx++;if(race.idx>=route.length){race.finished=true;race.place=1+bots.filter(b=>b.finish!==null).length;checkpoint.visible=false;if(!best||race.elapsed<best){best=race.elapsed;try{localStorage.setItem('edgy-midnight-best',String(best))}catch{}}$('objective').textContent='FINISH · P'+race.place;$('raceinfo').textContent=format(race.elapsed)+' · Press R to race again.';return}updateCheckpoint()}
 const progress=(idx,p)=>idx-1+(1-clamp(p.distanceTo(route[idx]||route.at(-1))/120,0,1));const mine=progress(race.idx,pos);race.place=1+bots.filter(b=>b.finish!==null||progress(b.idx,b.p)>mine).length;
 $('objective').textContent='Checkpoint '+race.idx+' / 8';$('raceinfo').textContent='P'+race.place+' / 4 · '+format(race.elapsed);
}
const ctx=$('map').getContext('2d');function drawMap(){const scale=.59,project=(x,z)=>[110+x*scale,110+z*scale];ctx.clearRect(0,0,220,220);ctx.fillStyle='#111526';ctx.fillRect(0,0,220,220);ctx.strokeStyle='#49516a';ctx.lineWidth=12;for(const r of roads){const [x,z]=project(r,r);ctx.beginPath();ctx.moveTo(x,4);ctx.lineTo(x,216);ctx.moveTo(4,z);ctx.lineTo(216,z);ctx.stroke()}if(race&&!race.finished){ctx.strokeStyle='#22d3ee';ctx.lineWidth=1.4;ctx.beginPath();route.forEach((v,i)=>{const [x,y]=project(v.x,v.y);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();const [x,y]=project(route[race.idx].x,route[race.idx].y);ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(x,y,5,0,TAU);ctx.stroke();for(const b of bots){const [x,y]=project(b.p.x,b.p.y);ctx.fillStyle='#f960ac';ctx.fillRect(x-2,y-2,4,4)}}const [x,y]=project(pos.x,pos.y);ctx.save();ctx.translate(x,y);ctx.rotate(-heading);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(-4,-4);ctx.lineTo(0,-2);ctx.lineTo(4,-4);ctx.closePath();ctx.fill();ctx.restore()}
function hud(){const speed=vel.length()*3.6;$('speed').textContent=String(Math.round(speed)).padStart(3,'0');$('gear').textContent=vel.dot(new T.Vector2(Math.sin(heading),Math.cos(heading)))<-.5?'R':speed<1?'N':Math.min(6,1+Math.floor(speed/37));$('nitro').style.width=nitro+'%';$('nitrotext').textContent=Math.round(nitro)+'%';$('rpm').style.width=clamp(12+(speed%38)/38*87,12,100)+'%';drawMap()}
function cam(dt){const f=new T.Vector3(Math.sin(heading),0,Math.cos(heading));const p=player.g.position;const d=view===0?10:view===1?17:.3,h=view===0?4.7:view===1?9:1.6;const dest=p.clone().addScaledVector(f,-d);dest.y=h;camera.position.lerp(dest,1-Math.exp(-dt*5.5));camera.lookAt(p.clone().addScaledVector(f,view===2?24:4).add(new T.Vector3(0,view===2?1.5:1.05,0)));camera.fov=67+clamp(vel.length()/60,0,1)*9;camera.updateProjectionMatrix()}
reset();bots.forEach(b=>b.g.visible=false);
let prev=performance.now(),acc=0;const fixed=1/120;
function frame(now){requestAnimationFrame(frame);const dt=clamp((now-prev)/1000,0,.05);prev=now;clock+=dt;
 if(running){if(race&&race.count>0){race.count=Math.max(0,race.count-dt);$('countdown').textContent=race.count>0?Math.ceil(race.count):'GO!'}else{if(race&&race.elapsed>.65)$('countdown').textContent='';acc+=dt;while(acc>=fixed){drive(fixed);advanceRace(fixed);acc-=fixed}}cam(dt);hud()}else{const a=clock*.17;camera.position.set(pos.x+Math.cos(a)*11,4.5,pos.y+Math.sin(a)*11);camera.lookAt(pos.x,.8,pos.y)}
 if(audio){const t=audio.ctx.currentTime;audio.gain.gain.setTargetAtTime(running&&soundOn?.045:0,t,.08);audio.osc.frequency.setTargetAtTime(38+vel.length()*2.2,t,.06);audio.filter.frequency.setTargetAtTime(150+vel.length()*12,t,.06)}
 renderer.render(scene,camera)
}
requestAnimationFrame(frame);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
