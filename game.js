import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {setupGarage} from './garage.js?v=053';
import {createExternalCars} from './external-cars.js?v=055c';
import {CARS} from './career.js?v=053';
import {drivetrain,stepLongitudinal,transmission} from './driving.js?v=054';
import {DISTRICTS,districtAt,discoverAt,blockHeight,WORLD,RIVER,ROAD_X,ROAD_Z,BRIDGES,CITIES,cityAt,bridgeAt,worldBlocked} from './city-layout.mjs?v=061';
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const TAU=Math.PI*2;
let seed=17;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const scene=new T.Scene();scene.background=new T.Color(0x101324);scene.fog=new T.FogExp2(0x101324,.0038);
const camera=new T.PerspectiveCamera(67,innerWidth/innerHeight,.1,520);
const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;$('world').appendChild(renderer.domElement);
scene.add(new T.HemisphereLight(0x9caaff,0x42343e,2.1));const moon=new T.DirectionalLight(0xc5d5ff,2.0);moon.position.set(-80,120,60);scene.add(moon);
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
function roadTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const data=x.createImageData(256,256);
 for(let i=0;i<data.data.length;i+=4){const n=35+Math.floor(rand()*18);data.data[i]=n;data.data[i+1]=n+3;data.data[i+2]=n+9;data.data[i+3]=255}
 x.putImageData(data,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(28,28);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
const asphalt=mat(0xa6a6b0,{map:roadTexture(),roughness:.68}), sidewalk=mat(0x4d4d62), dark=mat(0x101320), white=mat(0xc3c7d7), yellow=mat(0xedae48);
const neonC=mat(0x24d6ff,{emissive:0x18aaff,emissiveIntensity:2.6}),neonP=mat(0xfc37bb,{emissive:0xe814a9,emissiveIntensity:2.5}),warm=mat(0xffda9f,{emissive:0xff9a42,emissiveIntensity:1.6});
const unit=new T.BoxGeometry(1,1,1);const colliders=[];
function box(parent,m,w,h,d,x,y,z){const o=new T.Mesh(unit,m);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o}
box(scene,asphalt,360,.3,360,0,-.17,0);
box(scene,asphalt,320,.3,360,380,-.17,0);
const riverMat=mat(0x163b57,{metalness:.48,roughness:.27,emissive:0x12304d,emissiveIntensity:.65});
box(scene,riverMat,40,.2,360,200,-1.7,0);
const bank=mat(0x38414e),bridgeSteel=mat(0x596a80,{metalness:.6});
for(const x of [180.35,219.65])box(scene,bank,.7,1.7,360,x,-.85,0);
const waterGlints=new T.InstancedMesh(unit,new T.MeshBasicMaterial({color:0x65b9db,transparent:true,opacity:.18}),80);
const ripple=new T.Object3D();
for(let i=0;i<80;i++){ripple.position.set(182+rand()*36,-1.585,-178+rand()*356);ripple.scale.set(2+rand()*7,.012,.08+rand()*.16);ripple.updateMatrix();waterGlints.setMatrixAt(i,ripple.matrix)}
waterGlints.instanceMatrix.needsUpdate=true;scene.add(waterGlints);
for(const b of BRIDGES){
 box(scene,asphalt,44,.5,24,200,-.27,b.z);
 for(const side of [-1,1]){
  const z=b.z+side*11.4;
  box(scene,bridgeSteel,44,.65,.36,200,.35,z);box(scene,neonC,44,.07,.09,200,.72,z);
  for(const x of [181,190,200,210,219])box(scene,bridgeSteel,.25,1.05,.25,x,.53,z);
  box(scene,bank,2,1.6,2,200,-1.05,b.z+side*8);
 }
}
function glowTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(255,255,255,0.65)');g.addColorStop(.32,'rgba(255,255,255,0.22)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);return new T.CanvasTexture(c)
}
const glowTex=glowTexture();
function groundGlow(parent,color,x,z,w,d,opacity=.6,y=.028){const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:glowTex,color,transparent:true,opacity,depthWrite:false,blending:T.AdditiveBlending}));mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);parent.add(mesh);return mesh}
function sign(label,color,w=8){const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#0b1020';x.fillRect(0,0,512,128);x.strokeStyle=color;x.lineWidth=5;x.strokeRect(8,8,496,112);x.font='bold 54px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=color;x.shadowColor=color;x.shadowBlur=15;x.fillText(label,256,66,465);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return new T.Mesh(new T.PlaneGeometry(w,w/4),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))}
const cityVisited=new Set();let discoveryMessage='',discoveryUntil=0,lastDistrict='';
const districtTrim=Object.fromEntries(DISTRICTS.map(d=>[d.id,mat(d.color,{emissive:d.color,emissiveIntensity:1.55})]));
const labels=['NIGHTSHIFT','EDGY MOTORS','AFTER HOURS','NEON GARAGE','MIDNIGHT','DISTRICT 01'];

for(const x of ROAD_X){
 for(let z=-174;z<180;z+=12){if(ROAD_Z.some(r=>Math.abs(z-r)<15))continue;box(scene,yellow,.13,.025,5,x,.012,z)}
 for(const side of [-1,1])box(scene,white,.14,.026,360,x+side*10,.018,0);
}
for(const z of ROAD_Z){
 for(let x=-174;x<540;x+=12){if(ROAD_X.some(r=>Math.abs(x-r)<15))continue;box(scene,yellow,5,.025,.13,x,.013,z)}
 for(const side of [-1,1])box(scene,white,720,.026,.14,180,.018,z+side*10);
}
function windows(index){const c=document.createElement('canvas');c.width=128;c.height=256;const ctx=c.getContext('2d');ctx.fillStyle=['#202538','#2f253b','#242c38'][index];ctx.fillRect(0,0,128,256);for(let y=8;y<256;y+=18)for(let x=6;x<128;x+=22){ctx.fillStyle=rand()<.48?['#719dc3','#d8b27e','#a783ba'][Math.floor(rand()*3)]:'#131826';ctx.fillRect(x,y,13,9)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t}
const buildings=[0,1,2].map(i=>{const tex=windows(i);return new T.MeshStandardMaterial({color:0xffffff,map:tex,emissive:0x404966,emissiveMap:tex,emissiveIntensity:.75,roughness:.85})});
// Four recognizable neighbourhoods. Keep existing block footprints and race roads.
for(const district of DISTRICTS){
 const {x:bx,z:bz,landmark}=district,trim=districtTrim[district.id];
 box(scene,sidewalk,96,.28,96,bx,.13,bz);
 for(const dx of [-24,24])for(const dz of [-24,24]){
  const isLandmark=dx===landmark.dx&&dz===landmark.dz;
  const x=bx+dx,z=bz+dz,w=28+rand()*12,d=28+rand()*12,h=blockHeight(district,rand(),isLandmark);
  box(scene,buildings[district.material],w,h,d,x,h/2+.28,z);
  colliders.push({x,z,w:w/2+1.5,d:d/2+1.5});
  box(scene,dark,w+1,.6,d+1,x,h+.5,z);
  box(scene,trim,w+.05,.22,.25,x,2.9,z+d/2+.13);
  box(scene,trim,.25,.22,d+.05,x+w/2+.13,2.9,z);
  if(['skyline','centre'].includes(district.id)){
   // Art-deco crown, illuminated vertical mullions and rooftop beacon.
   box(scene,dark,w*.72,3,d*.72,x,h+1.9,z);
   box(scene,trim,w*.74,.28,d*.74,x,h+3.45,z);
   for(const s of [-1,1])box(scene,trim,.32,h*.82,.28,x+s*w*.42,h*.48,z+d/2+.18);
   if(isLandmark){box(scene,poleMaterial(),.32,7,.32,x,h+7,z);box(scene,warm,.6,.6,.6,x,h+10.5,z)}
  }else if(['iron','riverside','customs'].includes(district.id)){
   // Low warehouses with segmented roofs and loading doors.
   box(scene,dark,w*.68,1.4,d*.82,x,h+1,z);
   for(const s of [-1,0,1]){
    box(scene,dark,w*.22,3.8,.26,x+s*w*.27,2.2,z+d/2+.2);
    box(scene,trim,w*.22,.15,.3,x+s*w*.27,4.2,z+d/2+.24);
   }
  }else{
   box(scene,dark,5,2,6,x,h+1.3,z);
   for(const s of [-1,1])box(scene,dark,.24,h,.28,x+s*w*.43,h/2+.28,z+d/2+.18);
   if(district.id==='after')box(scene,trim,w*.76,.16,.28,x,h-1.6,z+d/2+.2);
  }
  if(isLandmark||rand()>.50){
   const board=sign(isLandmark?landmark.name.toUpperCase():labels[Math.floor(rand()*labels.length)],district.color,isLandmark?Math.min(w-2,20):10);
   board.position.set(x,Math.min(h-1.5,5.6),z+d/2+.42);scene.add(board);
   groundGlow(scene,district.color,x,z+d/2+4,16,10,.64,.31);
  }
 }
}
function poleMaterial(){return dark;}
// Outer blocks stay clear of all road mouths, including bridge approaches.
for(const x of [-90,-45,45,90,270,315,405,450])for(const z of [-154,154]){
 const w=26,d=25,h=6+rand()*9;
 box(scene,buildings[1],w,h,d,x,h/2,z);colliders.push({x,z,w:w/2+1.5,d:d/2+1.5});
 box(scene,neonP,w,.18,.2,x,2.5,z+d/2+.12)
}
const pole=mat(0x596176,{metalness:.65});
for(const x of ROAD_X)for(let z=-165;z<=165;z+=30){
 if(ROAD_Z.some(v=>Math.abs(z-v)<14))continue;
 for(const side of [-1,1]){
  box(scene,pole,.2,6,.2,x+side*12,3,z);box(scene,pole,2,.15,.15,x+side*11,5.9,z);box(scene,warm,1.15,.12,.43,x+side*10,5.8,z);groundGlow(scene,0xffbc70,x+side*8,z,15,20,.43)
 }
}
for(const x of ROAD_X)for(const z of ROAD_Z)for(const side of [-1,1])for(let i=-4;i<=4;i++){
 box(scene,white,.66,.025,2.1,x+i*1.9,.027,z+side*13);box(scene,white,2.1,.025,.66,x+side*13,.027,z+i*1.9);
}
for(const z of ROAD_Z)for(let x=-150;x<=510;x+=30){
 if(ROAD_X.some(v=>Math.abs(x-v)<17)||x>166&&x<234)continue;
 for(const side of [-1,1]){box(scene,pole,.2,6,.2,x,3,z+side*12);box(scene,pole,.15,.15,2,x,5.9,z+side*11);box(scene,warm,.43,.12,1.15,x,5.8,z+side*10);groundGlow(scene,0xb4c9ff,x,z+side*8,20,15,.36)}
}
for(const b of BRIDGES){
 const board=sign(b.name.toUpperCase(),'#65d9ff',18);board.position.set(200,7,b.z);board.rotation.y=Math.PI/2;scene.add(board);
 for(const z of [b.z-11.4,b.z+11.4])box(scene,bridgeSteel,.32,7,.32,200,3.5,z);
 for(const [x,name,color] of [[166,'SANTA MARTA CITY','#ff52ba'],[234,'PENAFIEL CITY','#65d9ff']]){
  const welcome=sign(name,color,17);welcome.position.set(x,6.8,b.z);welcome.rotation.y=Math.PI/2;scene.add(welcome);
 }
}
for(const x of [177.5,222.5])for(const [lo,hi] of [[-178,-132],[-108,-12],[12,108],[132,178]]){
 box(scene,bridgeSteel,.35,.8,hi-lo,x,.4,(lo+hi)/2);
 for(let z=lo+5;z<hi;z+=15){box(scene,pole,.2,2.8,.2,x,1.4,z);box(scene,warm,.34,.2,.34,x,2.8,z)}
}
const startSign=sign('MIDNIGHT CIRCUIT','#32e7ff',14);startSign.position.set(1,8,120);startSign.rotation.y=Math.PI/2;scene.add(startSign);for(const z of [108,132])box(scene,pole,.35,8,.35,1,4,z);
for(let i=0;i<12;i++)box(scene,i%2?dark:white,.8,.026,1.5,1,.032,111.75+i*1.5);
// Decorative neon billboards and boundary barriers.
for(let i=0;i<4;i++){const x=i%2?174:-174,z=i<2?174:-174;box(scene,neonC,4,.4,4,x,.3,z)}
const rail=mat(0x697287,{metalness:.6});for(const s of [-1,1]){box(scene,rail,358,.7,.5,0,.35,s*178);box(scene,rail,318,.7,.5,380,.35,s*178)}for(const x of [-178,538])box(scene,rail,.5,.7,354,x,.35,0);
const route=[[0,120],[120,120],[120,0],[120,-120],[0,-120],[-120,-120],[-120,0],[-120,120],[0,120]].map(([x,z])=>new T.Vector2(x,z));
const checkpoint=new T.Group();const ring=new T.Mesh(new T.TorusGeometry(5.8,.12,8,48),neonC);ring.position.y=5.8;checkpoint.add(ring);for(const x of [-7,7])box(checkpoint,neonC,.23,5.8,.23,x,2.9,0);scene.add(checkpoint);checkpoint.visible=false;
// Lofted original coupe: cross sections describe a tapered, sculpted body.
// Imported vehicles only. The rig contains effects and transform groups, never a placeholder car.
function createVehicleRig(color){
 const g=new T.Group(),body=new T.Group(),flames=new T.Group();
 g.add(body,flames);g.visible=false;flames.visible=false;
 const underglow=groundGlow(g,color,0,0,3.8,5.6,.6,.045);
 const shadow=new T.Mesh(new T.PlaneGeometry(2.6,4.8),new T.MeshBasicMaterial({color:0x02030a,map:glowTex,transparent:true,opacity:.66,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.035;g.add(shadow);
 // Effects are not shown until the imported vehicle is ready.
 for(const x of [-.54,.54]){const f=new T.Mesh(new T.ConeGeometry(.095,.58,10),neonC);f.rotation.x=-Math.PI/2;f.position.set(x,.31,-2.5);flames.add(f)}
 // Ground-projected lighting avoids covering imported headlights with artificial geometry.
 const beams=new T.Group();g.add(beams);
 const head=groundGlow(beams,0xd1e8ff,0,6,6.6,13,.64,.04);
 const tailGlow=groundGlow(beams,0xff2645,0,-3,3.8,4.2,.23,.041);
 beams.visible=false;
 function fitEffects(d){
  head.position.z=d.length/2+4;head.scale.x=Math.max(.65,d.width/1.8);
  tailGlow.position.z=-d.length/2-.65;tailGlow.scale.x=Math.max(.65,d.width/1.8);
  shadow.scale.set(d.width/2.6,d.length/4.8,1);
  underglow.scale.set(d.width/1.8,d.length/4.5,1);
  for(let i=0;i<flames.children.length;i++){const flame=flames.children[i];flame.position.x=(i===0?-1:1)*d.width*.28;flame.position.z=-d.length/2-.20;flame.position.y=Math.min(.35,d.height*.20)}
 }
 scene.add(g);return {g,body,flames,wheels:[],tail:{emissiveIntensity:0},underglow,beams,head,tailGlow,fitEffects};
}
const player=createVehicleRig(0x29bddd);
let reverseHold=0,gear=1,engineRPM=900,throttleNow=false;let steering=0,boosting=false,nitroLocked=false,driftChain=0,driftTotal=0,impact=0,lastSkid=null;let pos=new T.Vector2(0,120),vel=new T.Vector2(),heading=Math.PI/2,nitro=100,view=0,mode='menu',running=false,race=null,clock=0,keys=new Set(),soundOn=false,audio=null,best=null;
try{best=Number(localStorage.getItem('edgy-midnight-best'))||null}catch{}
let garageOpen=false,performanceStats,startPending=false,startGeneration=0,testingMode=false,testBest=null;
const botIds=['e46','e92','a80'];
const format=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
function showBest(){const record=testingMode?testBest:best;$('best').textContent=(testingMode?'TEST BEST · ':'PERSONAL BEST · ')+(record?format(record):'—')}showBest();
const bots=[0xef497b,0xf6a744,0xa989ff].map((c,i)=>({...createVehicleRig(c),p:new T.Vector2(),idx:1,h:Math.PI/2,speed:0,maxSpeed:34+i*2.2,finish:null}));
function reset(){for(const skid of skids)skid.visible=false;reverseHold=0;gear=1;engineRPM=900;throttleNow=false;steering=0;boosting=false;nitroLocked=false;driftChain=0;driftTotal=0;impact=0;lastSkid=null;player.flames.visible=false;for(const w of player.wheels){w.pivot.rotation.y=0;w.spin.rotation.x=0}player.body.rotation.set(0,0,0);pos.set(0,120);vel.set(0,0);heading=Math.PI/2;nitro=100;player.g.position.set(pos.x,0,pos.y);player.g.rotation.y=heading}
function updateCheckpoint(){if(!race||race.idx>=route.length){checkpoint.visible=false;return}const p=route[race.idx],prev=route[race.idx-1];checkpoint.position.set(p.x,0,p.y);checkpoint.rotation.y=Math.atan2(p.x-prev.x,p.y-prev.y);checkpoint.visible=true}
async function start(isRace){
 if(startPending)return;
 if(!garage.state.active){garage.open('Buy your first car to start driving.');return}
 const token=++startGeneration;startPending=true;running=false;garageOpen=false;camera.clearViewOffset();$('garage').hidden=true;$('hud').hidden=true;$('menu').hidden=false;
 const status=$('startstatus');status.hidden=false;status.textContent=isRace?'PREPARING RACE VEHICLES…':'PREPARING YOUR VEHICLE…';
 for(const id of ['play','race','garageopen','testmode'])$(id).disabled=true;
 bots.forEach(b=>b.g.visible=false);
 try{
  const tasks=[garage.applyActive()];
  if(isRace)for(let i=0;i<bots.length;i++){const b=bots[i],c=CARS.find(c=>c.id===botIds[i]);tasks.push(botImports[i].select(b,c,[0xef497b,0xf6a744,0xa989ff][i]).then(ok=>{b.g.visible=false;return ok}))}
  const results=await Promise.all(tasks);if(token!==startGeneration)return;
  if(!results.every(Boolean)){status.textContent='MODEL COULD NOT LOAD. TRY AGAIN.';return}
  status.hidden=true;launch(isRace);
 }catch(e){if(token===startGeneration)status.textContent='MODEL COULD NOT LOAD. TRY AGAIN.';console.warn(e)}
 finally{if(token===startGeneration){startPending=false;for(const id of ['play','race','garageopen','testmode'])$(id).disabled=false}}
}
function launch(isRace){reset();discoveryMessage='';discoveryUntil=0;lastDistrict='';acc=0;player.beams.visible=headlights;mode=isRace?'race':'free';running=true;race=isRace?{idx:1,elapsed:0,count:3,finished:false,place:1}:null;for(let i=0;i<bots.length;i++){const b=bots[i];b.p.set(-8-i*7,120+(i%2?4:-4));b.idx=1;b.h=Math.PI/2;b.finish=null;b.speed=0;b.g.visible=isRace;b.beams.visible=isRace;b.g.position.set(b.p.x,0,b.p.y);b.g.rotation.y=b.h}
 updateCheckpoint();$('menu').hidden=true;$('hud').hidden=false;$('mode').textContent=isRace?'MIDNIGHT CIRCUIT':'FREE ROAM';$('objective').textContent=isRace?'Checkpoint 1 / 8':'Own the night.';$('raceinfo').textContent=isRace?'Get ready.':'Explore the city or press R to race.';$('countdown').textContent=isRace?'3':'';camera.position.set(-10,6,120);keys.clear()}
function menu(){if(startPending)return;if(garageOpen){garage.close();return}running=false;boosting=false;player.beams.visible=false;bots.forEach(b=>b.g.visible=false);player.flames.visible=false;keys.clear();$('menu').hidden=false;$('hud').hidden=true;showBest()}
$('play').onclick=()=>start(false);$('race').onclick=()=>start(true);$('pause').onclick=menu;$('camera').onclick=()=>{view=(view+1)%3};
let headlights=true;function toggleLights(){headlights=!headlights;player.beams.visible=running&&headlights;$('lights').setAttribute('aria-pressed',String(headlights));$('lights').textContent=headlights?'LIGHTS ON':'LIGHTS OFF'}
$('lights').onclick=toggleLights;
function onKey(e,down){const k=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Backspace'].includes(k))e.preventDefault();if(down){keys.add(k);if(e.repeat)return;if(k==='Escape'){menu();return}if(k==='KeyR'&&running)start(true);if(k==='KeyC')view=(view+1)%3;if(k==='KeyL'&&running)toggleLights();if(k==='Backspace'&&running){if(mode==='race')start(true);else reset()}}else keys.delete(k)}
addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)menu()});
document.querySelectorAll('[data-key]').forEach(b=>{const key=b.dataset.key;b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys.add(key)});for(const ev of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(ev,()=>keys.delete(key))});
const held=(...k)=>k.some(x=>keys.has(x));
$('sound').onclick=async()=>{try{if(!audio){const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type='sawtooth';filter.type='lowpass';filter.frequency.value=250;gain.gain.value=0;osc.connect(filter).connect(gain).connect(ctx.destination);osc.start();audio={ctx,osc,gain,filter}}await audio.ctx.resume();soundOn=!soundOn;$('sound').textContent=soundOn?'SOUND ON':'SOUND OFF'}catch(e){$('sound').textContent='AUDIO UNAVAILABLE'}};
// Fixed-size skid pool: no per-frame mesh allocation.
const skidMat=new T.MeshBasicMaterial({color:0x11131b,transparent:true,opacity:.65,depthWrite:false});
const skids=Array.from({length:160},()=>{const m=new T.Mesh(new T.PlaneGeometry(.18,1),skidMat);m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return m});let skidCursor=0;
function skidAt(x,z,dir,length){const m=skids[skidCursor++%skids.length];m.position.set(x,.035,z);m.rotation.set(-Math.PI/2,0,-dir);m.scale.y=length;m.visible=true}
function drive(dt){
 const f=new T.Vector2(Math.sin(heading),Math.cos(heading)),side=new T.Vector2(f.y,-f.x);
 let speed=vel.dot(f),slip=vel.dot(side);
 const throttle=held('KeyW','ArrowUp')?1:0,brake=held('KeyS','ArrowDown')?1:0,raw=(held('KeyA','ArrowLeft')?1:0)-(held('KeyD','ArrowRight')?1:0),handbrake=held('Space');throttleNow=!!throttle&&!brake;const profile=drivetrain(performanceStats.type);
 const nitroHeld=held('ShiftLeft','ShiftRight');if(!nitroHeld&&nitro>8)nitroLocked=false;if(nitro<=.5)nitroLocked=true;boosting=!!(nitroHeld&&!nitroLocked&&throttle&&!brake&&nitro>.5&&speed>=0);
 steering=lerp(steering,raw,1-Math.exp(-dt*(raw?10:15)));
 const motion=stepLongitudinal(speed,reverseHold,{throttle,brake,handbrake,boosting},performanceStats,dt);speed=motion.speed;reverseHold=motion.reverseHold;
 nitro=clamp(nitro+dt*(boosting?-performanceStats.nitroDrain:6),0,100);
 // Steering changes the car direction without immediately rotating the world velocity.
 const oldHeading=heading;heading+=steering*dt*1.85*profile.turn*(handbrake?profile.driftTurn:1)*clamp(Math.abs(speed)/6,0,1)*Math.sign(speed||1)*(1-clamp(Math.abs(speed)/83,0,.64));
 const delta=heading-oldHeading;
 const longitudinal=speed*Math.cos(delta)+slip*Math.sin(delta), lateral=-speed*Math.sin(delta)+slip*Math.cos(delta);
 const forward=new T.Vector2(Math.sin(heading),Math.cos(heading)),right=new T.Vector2(forward.y,-forward.x);
 vel.copy(forward).multiplyScalar(longitudinal).addScaledVector(right,lateral*Math.exp(-dt*(handbrake?profile.driftGrip:performanceStats.grip)));
 const next=pos.clone().addScaledVector(vel,dt);
 const blocked=(x,z)=>worldBlocked(x,z)||colliders.some(b=>Math.abs(x-b.x)<b.w&&Math.abs(z-b.z)<b.d);
 let hit=false;
 if(blocked(next.x,next.y)){hit=true;if(!blocked(next.x,pos.y))pos.x=next.x;else vel.x*=-.23;if(!blocked(pos.x,next.y))pos.y=next.y;else vel.y*=-.23;vel.multiplyScalar(.72)}else pos.copy(next);
 if(hit){impact=Math.max(impact,Math.min(1,Math.abs(speed)/24));driftChain=0}
 if(race&&!race.finished)for(const bot of bots){if(bot.finish!==null)continue;const d=pos.clone().sub(bot.p),dist=d.length();if(dist<2.6&&dist>.001){d.divideScalar(dist);const corrected=pos.clone().addScaledVector(d,Math.min(.16,2.6-dist));if(!blocked(corrected.x,corrected.y))pos.copy(corrected);const toward=vel.dot(d);if(toward<0){vel.addScaledVector(d,-toward*.45);impact=Math.max(impact,.18)}}}
 const drifting=(handbrake||Math.abs(lateral)>3.5)&&Math.abs(lateral)>1.5&&Math.abs(speed)>7&&!hit;
 if(drifting){driftChain+=Math.abs(lateral)*dt*18;if(!lastSkid||pos.distanceTo(lastSkid)>1.3){for(const x of [-.98,.98])skidAt(pos.x+right.x*x-forward.x*1.35,pos.y+right.y*x-forward.y*1.35,heading,1.6);lastSkid=pos.clone()}}
 else if(driftChain>0){driftTotal+=Math.floor(driftChain);driftChain=0;lastSkid=null}
 impact*=Math.exp(-dt*5);
 player.g.position.set(pos.x,0,pos.y);player.g.rotation.y=heading;player.body.rotation.z=lerp(player.body.rotation.z,-steering*clamp(Math.abs(speed)/35,0,1)*.075,dt*7);player.body.rotation.x=lerp(player.body.rotation.x,(brake?-.035:throttle?.022:0),dt*7);
 const trans=transmission(vel.dot(forward),performanceStats.speed,gear,throttleNow,boosting);gear=trans.gear;engineRPM=lerp(engineRPM,trans.rpm,1-Math.exp(-dt*12));
 player.tail.emissiveIntensity=brake||handbrake?6:2.5;player.tailGlow.material.opacity=brake||handbrake?.70:.23;player.flames.visible=boosting;
 for(const w of player.wheels){if(w.front)w.pivot.rotation.y=steering*.38;w.spin.rotation.x+=longitudinal*dt/w.radius}
}
function advanceRace(dt){
 if(!race||race.finished)return;
 race.elapsed+=dt;
 for(let i=0;i<bots.length;i++){
  const b=bots[i];if(b.finish!==null)continue;
  const target=route[b.idx],prev=route[b.idx-1],axis=target.clone().sub(prev).normalize(),lane=(i-1)*2.5;
  const aim=target.clone().add(new T.Vector2(axis.y,-axis.x).multiplyScalar(lane));
  const d=aim.clone().sub(b.p),dist=d.length();
  const corner=b.idx<route.length-1;const desired=corner?Math.min(b.maxSpeed,12+dist*.68):b.maxSpeed;
  b.speed=clamp(b.speed+clamp(desired-b.speed,-22*dt,10*dt),0,b.maxSpeed);
  if(dist<2.0){b.idx++;if(b.idx>=route.length){b.finish=race.elapsed;b.speed=0}}
  else {const wanted=Math.atan2(d.x,d.y);b.h+=angle(b.h,wanted)*Math.min(1,dt*8);b.p.addScaledVector(d,Math.min(b.speed*dt,dist)/dist)}
  b.g.position.set(b.p.x,0,b.p.y);b.g.rotation.y=b.h;for(const w of b.wheels)w.spin.rotation.x+=b.speed*dt/w.radius
 }

 if(pos.distanceTo(route[race.idx])<11){race.idx++;if(race.idx>=route.length){race.finished=true;race.place=1+bots.filter(b=>b.finish!==null).length;checkpoint.visible=false;if(testingMode){if(!testBest||race.elapsed<testBest)testBest=race.elapsed}else if(!best||race.elapsed<best){best=race.elapsed;try{localStorage.setItem('edgy-midnight-best',String(best))}catch{}}$('objective').textContent='FINISH · P'+race.place;const payout=garage.payout(race.place);$('raceinfo').textContent=format(race.elapsed)+' · '+payout.message+(payout.saved?'':' · SAVE UNAVAILABLE')+' · R to race again.';return}updateCheckpoint()}
 const progress=(idx,p)=>idx-1+(1-clamp(p.distanceTo(route[idx]||route.at(-1))/120,0,1));const mine=progress(race.idx,pos);race.place=1+bots.filter(b=>b.finish!==null||progress(b.idx,b.p)>mine).length;
 $('objective').textContent='Checkpoint '+race.idx+' / 8';$('raceinfo').textContent='P'+race.place+' / 4 · '+format(race.elapsed);
}
const ctx=$('map').getContext('2d');
function drawMap(){
 const scale=.48,project=(x,z)=>[7+(x-WORLD.minX)*scale,8+(z-WORLD.minZ)*scale];
 ctx.clearRect(0,0,360,190);ctx.fillStyle='#111526';ctx.fillRect(0,0,360,190);
 for(const d of DISTRICTS){const [x,y]=project(d.x,d.z);ctx.globalAlpha=.14;ctx.fillStyle=d.color;ctx.fillRect(x-25,y-25,50,50)}
 ctx.globalAlpha=1;
 const [rx,ry]=project(RIVER.west,WORLD.minZ);ctx.fillStyle='#184b70';ctx.fillRect(rx,ry,40*scale,360*scale);
 ctx.strokeStyle='#49516a';ctx.lineWidth=7;
 for(const r of ROAD_X){const [x,y]=project(r,WORLD.minZ);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y+360*scale);ctx.stroke()}
 for(const r of ROAD_Z){const [x,y]=project(WORLD.minX,r);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+720*scale,y);ctx.stroke()}
 for(const b of BRIDGES){const [x,y]=project(RIVER.west,b.z);ctx.strokeStyle='#a1ccde';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(x-1,y);ctx.lineTo(x+40*scale+1,y);ctx.stroke()}
 ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.fillStyle='#f0badc';ctx.fillText('SANTA MARTA',93,19);ctx.fillStyle='#a8e7ff';ctx.fillText('PENAFIEL',267,19);
 ctx.save();const [tx,ty]=project(200,54);ctx.translate(tx,ty);ctx.rotate(-Math.PI/2);ctx.font='bold 9px sans-serif';ctx.fillStyle='#9ddcff';ctx.fillText('RIO CAVALUM',0,3);ctx.restore();
 if(mode==='free')for(const d of DISTRICTS){const [x,y]=project(d.landmark.x,d.landmark.z);ctx.strokeStyle=d.color;ctx.fillStyle=cityVisited.has(d.id)?d.color:'#111526';ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(x,y-4);ctx.lineTo(x+4,y);ctx.lineTo(x,y+4);ctx.lineTo(x-4,y);ctx.closePath();ctx.fill();ctx.stroke()}
 if(race&&!race.finished){
  ctx.strokeStyle='#22d3ee';ctx.lineWidth=1.4;ctx.beginPath();route.forEach((v,i)=>{const [x,y]=project(v.x,v.y);i?ctx.lineTo(x,y):ctx.moveTo(x,y)});ctx.stroke();
  const [x,y]=project(route[race.idx].x,route[race.idx].y);ctx.strokeStyle='#fff';ctx.beginPath();ctx.arc(x,y,5,0,TAU);ctx.stroke();
  for(const b of bots){const [x,y]=project(b.p.x,b.p.y);ctx.fillStyle='#f960ac';ctx.fillRect(x-2,y-2,4,4)}
 }
 const [x,y]=project(pos.x,pos.y);ctx.save();ctx.translate(x,y);ctx.rotate(-heading);ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,7);ctx.lineTo(-4,-4);ctx.lineTo(0,-2);ctx.lineTo(4,-4);ctx.closePath();ctx.fill();ctx.restore()
}
function hud(){const speed=vel.length()*3.6;
 const district=districtAt(pos.x,pos.y),city=cityAt(pos.x),bridge=bridgeAt(pos.x,pos.y),location=bridge?bridge.name:city?.name||RIVER.name;
 if(location!==lastDistrict){lastDistrict=location;$('districtname').textContent=location.toUpperCase()}
 if(mode==='free'){
  const found=discoverAt(pos.x,pos.y,cityVisited);
  if(found){discoveryMessage='DISCOVERED · '+found.landmark.name;discoveryUntil=clock+4}
  $('objective').textContent=location;
  $('raceinfo').textContent=clock<discoveryUntil?discoveryMessage:(bridge?RIVER.name:district.name)+' · '+cityVisited.size+'/'+DISTRICTS.length+' landmarks · R to race';
 }
 const score=$('driftscore');if(score)score.textContent=driftChain>0?'DRIFT +'+Math.floor(driftChain):'DRIFT SCORE · '+driftTotal;
 const nav=$('nav');if(nav){if(race&&!race.finished){const d=route[race.idx].clone().sub(pos);const a=angle(heading,Math.atan2(d.x,d.y));nav.hidden=false;nav.querySelector('i').style.transform='rotate('+(-a)+'rad)';nav.querySelector('span').textContent=Math.round(d.length())+' M'}else nav.hidden=true}
 $('hud').classList.toggle('boosting',boosting);$('hud').classList.toggle('impact',impact>.22);
$('speed').textContent=String(Math.round(speed)).padStart(3,'0');$('gear').textContent=gear<0?'R':speed<1&&!throttleNow?'N':gear;$('nitro').style.width=nitro+'%';$('nitrotext').textContent=Math.round(nitro)+'%';$('rpm').style.width=clamp(engineRPM/7800*100,0,100)+'%';$('rpmvalue').textContent=Math.round(engineRPM/100)*100;drawMap()}
function cam(dt){const f=new T.Vector3(Math.sin(heading),0,Math.cos(heading));const p=player.g.position;const d=view===0?8.8+vel.length()*.038:view===1?17:-2.3,h=view===0?3.5:view===1?9:1.32;const dest=p.clone().addScaledVector(f,-d);dest.y=h;if(view===2)camera.position.copy(dest);else camera.position.lerp(dest,1-Math.exp(-dt*5.5));camera.lookAt(p.clone().addScaledVector(f,view===2?24:4).add(new T.Vector3(0,view===2?1.5:1.05,0)));if(impact>.05){camera.position.x+=Math.sin(clock*89)*impact*.22;camera.position.y+=Math.cos(clock*71)*impact*.12}camera.fov=lerp(camera.fov,65+clamp(vel.length()/70,0,1)*13+(boosting?7:0),1-Math.exp(-dt*5));camera.updateProjectionMatrix()}
const previewEl=$('carpreview'),orbit={yaw:.75,pitch:.20,distance:6.7,auto:false},targetOrbit={...orbit};let drag=null;
function resetOrbit(){Object.assign(targetOrbit,{yaw:.75,pitch:.20,distance:6.7,auto:false});$('autoorbit').setAttribute('aria-pressed','false')}
function manualOrbit(){targetOrbit.auto=false;$('autoorbit').setAttribute('aria-pressed','false')}
previewEl.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.button!==0)return;manualOrbit();drag={id:e.pointerId,x:e.clientX,y:e.clientY};previewEl.setPointerCapture(e.pointerId);previewEl.classList.add('dragging')});
previewEl.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId)return;targetOrbit.yaw-=(e.clientX-drag.x)*.009;targetOrbit.pitch=clamp(targetOrbit.pitch+(e.clientY-drag.y)*.007,.06,1.18);drag.x=e.clientX;drag.y=e.clientY});
for(const event of ['pointerup','pointercancel','lostpointercapture'])previewEl.addEventListener(event,e=>{if(drag?.id===e.pointerId){drag=null;previewEl.classList.remove('dragging')}});
previewEl.addEventListener('wheel',e=>{e.preventDefault();manualOrbit();targetOrbit.distance=clamp(targetOrbit.distance*Math.exp(e.deltaY*.0012),4,12)},{passive:false});
previewEl.addEventListener('keydown',e=>{if(e.target!==previewEl)return;const d={ArrowLeft:[.15,0],ArrowRight:[-.15,0],ArrowUp:[0,.12],ArrowDown:[0,-.12]}[e.key];if(d){e.preventDefault();e.stopPropagation();manualOrbit();targetOrbit.yaw+=d[0];targetOrbit.pitch=clamp(targetOrbit.pitch+d[1],.06,1.18)}});
$('resetorbit').onclick=resetOrbit;$('autoorbit').onclick=()=>{targetOrbit.auto=!targetOrbit.auto;$('autoorbit').setAttribute('aria-pressed',String(targetOrbit.auto))};
function showroomCamera(dt){
 if(targetOrbit.auto)targetOrbit.yaw+=dt*.32;
 const ease=1-Math.exp(-dt*13);for(const k of ['yaw','pitch','distance'])orbit[k]=lerp(orbit[k],targetOrbit[k],ease);
 const rect=previewEl.getBoundingClientRect(),w=innerWidth,h=innerHeight;
 // Centre the 3D projection on the visible showroom rather than the side panels.
 const centerX=rect.left+rect.width/2,centerY=rect.top+rect.height*.49;
 camera.setViewOffset(w,h,w/2-centerX,h/2-centerY,w,h);
 camera.fov=48;camera.updateProjectionMatrix();
 const aspectFit=Math.max(1,w/Math.max(rect.width,1)*.52,h/Math.max(rect.height,1)*.50);
 const d=orbit.distance*aspectFit,radial=d*Math.cos(orbit.pitch);
 camera.position.set(pos.x+Math.cos(orbit.yaw)*radial,.72+d*Math.sin(orbit.pitch),pos.y+Math.sin(orbit.yaw)*radial);camera.lookAt(pos.x,.72,pos.y);
}
// Neutral inspection lighting is isolated from the night driving scene.
const studioLights=[new T.DirectionalLight(0xfff4e4,1.8),new T.DirectionalLight(0xe4efff,1.2)];
studioLights[0].position.set(5,8,7);studioLights[1].position.set(-5,4,-7);
for(const light of studioLights){light.visible=false;scene.add(light)}
let studioEnabled=true;
function syncStudio(){for(const light of studioLights)light.visible=garageOpen&&studioEnabled;$('studiolight').setAttribute('aria-pressed',String(studioEnabled))}
$('studiolight').onclick=()=>{studioEnabled=!studioEnabled;syncStudio()};
let retrySelection=null;
const importedCars=createExternalCars({capacity:3,note:(state,meta)=>{
 $('previewmodel').textContent=state==='ready'?'3D VEHICLE':state==='loading'?'LOADING 3D MODEL':'MODEL UNAVAILABLE';
 $('modelload').hidden=state==='ready';$('modelload').classList.toggle('error',state==='error');
 $('loadmessage').textContent=state==='error'?'UNABLE TO LOAD VEHICLE':'LOADING VEHICLE';$('retrymodel').hidden=state!=='error';
 const info=$('modeldetails');info.textContent=state==='ready'&&meta?((meta.bytes/1e6).toFixed(2)+' MB · '+meta.triangles.toLocaleString('en-US')+' TRI · '+meta.meshes+' MESHES · '+meta.loadMs+' MS · '+(meta.paint?'PAINT READY':'FACTORY PAINT ONLY')+' · '+(meta.wheels===4?'4 WHEELS RIGGED':'STATIC WHEELS · RIG NOT VALIDATED')):state==='error'?(meta?.message||'Model unavailable'):'Preparing model…';
 $('paintstatus').textContent=state==='ready'?(meta?.paint?'Body paint supported.':'This model has no recognized editable body paint material. Neon color still changes.'):' ';
}});
$('retrymodel').onclick=()=>retrySelection?.();
const botImports=bots.map(()=>createExternalCars({capacity:1}));
const garage=setupGarage({
 apply(c,o,p){
  const color=o?.color??c.color;
  player.underglow.material.color.setHex(color);
  performanceStats={...p,type:c.type};
  retrySelection=()=>importedCars.select(player,c,color);
  return retrySelection();
 },
 enter(){running=false;player.beams.visible=false;garageOpen=true;keys.clear();checkpoint.visible=false;bots.forEach(b=>b.g.visible=false);reset();resetOrbit();syncStudio()},
 exit(){garageOpen=false;camera.clearViewOffset();syncStudio()},
 onModeChange(value){testingMode=value;race=null;checkpoint.visible=false;showBest();$('testhud').hidden=!value;vel.set(0,0)}
});
reset();bots.forEach(b=>b.g.visible=false);
let prev=performance.now(),acc=0,frameCount=0,frameTime=0;const fixed=1/120;
function frame(now){requestAnimationFrame(frame);const realDt=Math.max(0,(now-prev)/1000),dt=clamp(realDt,0,.05);prev=now;clock+=dt;
 if(testingMode){frameCount++;frameTime+=realDt;if(frameTime>=.6){const fps=Math.round(frameCount/frameTime)+' FPS';$('testfps').textContent=fps;$('testhud').textContent='TEST RUN · CAREER NOT SAVED · '+fps;frameCount=0;frameTime=0}}else{frameCount=0;frameTime=0}
 if(running){if(race&&race.count>0){race.count=Math.max(0,race.count-dt);$('countdown').textContent=race.count>0?Math.ceil(race.count):'GO!'}else{if(race&&race.elapsed>.65)$('countdown').textContent='';acc+=dt;while(acc>=fixed){drive(fixed);advanceRace(fixed);acc-=fixed}}cam(dt);hud()}else if(garageOpen){showroomCamera(dt)}else{camera.clearViewOffset();const a=clock*.17,distance=11;camera.fov=67;camera.updateProjectionMatrix();camera.position.set(pos.x+Math.cos(a)*distance,4.5,pos.y+Math.sin(a)*distance);camera.lookAt(pos.x,.72,pos.y)}
 if(audio){const t=audio.ctx.currentTime;audio.gain.gain.setTargetAtTime(running&&soundOn?.045:0,t,.08);const rpm=engineRPM;audio.osc.frequency.setTargetAtTime(rpm/60*1.8,t,.055);audio.filter.frequency.setTargetAtTime(150+rpm*.17+(throttleNow?250:0),t,.08)}
 renderer.render(scene,camera)
}
requestAnimationFrame(frame);
addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)});
