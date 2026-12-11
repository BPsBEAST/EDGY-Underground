import {ACTIVITIES,selectActivity,tickActivity,activityTarget,activityType,activityScoreText,activityGoal} from './activities.mjs?v=093b';
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {setupGarage} from './garage.js?v=093b';
import {createExternalCars,warmVehicleLoader} from './external-cars.js?v=086b';
import {CARS} from './career.js?v=093';
import {stepLongitudinal,transmission} from './driving.js?v=086';
import {DISTRICTS,districtAt,discoverAt,blockHeight,WORLD,RIVER,ROAD_X,ROAD_Z,BRIDGES,CITIES,cityAt,bridgeAt,worldBlocked} from './city-layout.mjs?v=086';
import {STREETS,ROUNDABOUT,LANDMARKS,MEET,FUEL,MARKET,PLOTS,discoverStreet,surfaceHeight,gradeAt,regionalRoad,roadClearance,nearestRoad,segmentDistance} from './portugal-layout.mjs?v=093';
import {buildPortugal} from './portugal-art.js?v=094';
import {COURSE,COURSES,courseFor,gridPosition,checkpointRadius} from './online-race.mjs?v=089';
import {carBox,moveBox,clearOfCars,recoverCar,chooseSpawn,carContact,contactImpulse} from './vehicle-contact.mjs?v=089';
import {mobileDevice,renderProfile,TouchKeys} from './mobile.mjs?v=094';
import {wheelSteer,wheelTravel,advanceSpin,damp} from './vehicle-motion.mjs?v=066';
import {tireDynamics,springStep,chassisTargets,wheelSuspension,footprint,footprintBlocked,sweepMove,createCollisionIndex,recoverFootprint} from './chassis-physics.mjs?v=092';
import {cameraPreset,orbitOffset} from './gt3-motion.mjs?v=068';
import {frameGate,mixAngle,mixPose,resolutionStep} from './frame-motion.mjs?v=076';
import {onlineVehicle} from './lobby.mjs?v=086';
import {createRelayLobby} from './relay-client.mjs?v=086c';
import {CHAT_HISTORY,recenterOrbit} from './session-chat.mjs?v=079';
import {RELAY_URL} from './relay-config.mjs?v=077';
import {playerColors,rosterChanges,distanceLabel,canShowTag,markerAngle} from './online-hud.mjs?v=078';
import {radarScale,radarView,radarProject,radarEdge,radarCircleEdge} from './radar.mjs?v=091';
import {SPAWN_GARAGE,SPAWN_SLOTS,inSpawnGarage,stoppedForSpawn} from './spawn-garage.mjs?v=086';
import {tirePoint} from './skid-trace.mjs';
warmVehicleLoader(); // Begin network/module work before synchronous city construction.
const isMobile=mobileDevice({coarse:matchMedia('(pointer:coarse)').matches,touch:navigator.maxTouchPoints,width:screen.width,height:screen.height});
document.documentElement.classList.toggle('mobile',isMobile);
let quality='auto';try{quality=localStorage.getItem('edgy-quality')||'auto'}catch{}
if(!['auto','low','high'].includes(quality))quality='auto';
let graphics=renderProfile(isMobile,quality,devicePixelRatio),renderRatio=graphics.pixelRatio;
const touchKeys=new TouchKeys();
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const lerp=(a,b,t)=>a+(b-a)*t;
const angle=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const TAU=Math.PI*2;
let seed=17;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
const scene=new T.Scene();scene.background=new T.Color(0x081824);scene.fog=new T.FogExp2(0x10232e,.0030);
const camera=new T.PerspectiveCamera(67,innerWidth/innerHeight,.5,520);
const renderer=new T.WebGLRenderer({antialias:graphics.antialias,powerPreference:isMobile?'default':'high-performance'});
renderer.setPixelRatio(renderRatio);renderer.setSize(innerWidth,innerHeight);camera.far=graphics.far;camera.updateProjectionMatrix();renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.16;$('world').appendChild(renderer.domElement);
scene.add(new T.HemisphereLight(0x8db8df,0x342139,1.35));const moon=new T.DirectionalLight(0xa6c8ed,1.25);moon.position.set(-80,120,60);scene.add(moon);
const mat=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
function roadTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const data=x.createImageData(256,256);
 for(let i=0;i<data.data.length;i+=4){const px=(i/4)%256,pz=Math.floor(i/1024),n=38+Math.floor(rand()*19)+Math.floor(4*Math.sin(px*.14)*Math.cos(pz*.11));data.data[i]=n;data.data[i+1]=n+2;data.data[i+2]=n+5;data.data[i+3]=255}
 x.putImageData(data,0,0);const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(28,28);t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
const asphalt=mat(0xa6a6b0,{map:roadTexture(),roughness:.32,metalness:.08,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}), sidewalk=mat(0x4d4d62), dark=mat(0x101320), white=mat(0xc3c7d7), yellow=mat(0xedae48);
const neonC=mat(0x24d6ff,{emissive:0x18aaff,emissiveIntensity:2.6}),neonP=mat(0xfc37bb,{emissive:0xe814a9,emissiveIntensity:2.5}),warm=mat(0xffda9f,{emissive:0xff9a42,emissiveIntensity:1.6});
const unit=new T.BoxGeometry(1,1,1);const colliders=[];
function box(parent,m,w,h,d,x,y,z){const o=new T.Mesh(unit,m);o.scale.set(w,h,d);o.position.set(x,y,z);parent.add(o);return o}
// Terrain mesh built by portugal-art; no flat slab to hide elevation.
const riverMat=mat(0x112f40,{metalness:.55,roughness:.22,emissive:0x102a3e,emissiveIntensity:.5});
box(scene,riverMat,40,.2,660,200,-1.7,150);
const bank=mat(0x38414e),bridgeSteel=mat(0x596a80,{metalness:.6});
for(const x of [180.35,219.65])box(scene,bank,.7,1.7,660,x,-.85,150);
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
function groundGlow(parent,color,x,z,w,d,opacity=.6,y=.028){const mesh=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:glowTex,color,transparent:true,opacity,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3,blending:T.AdditiveBlending}));mesh.rotation.x=-Math.PI/2;mesh.position.set(x,y,z);parent.add(mesh);return mesh}
function sign(label,color,w=8){const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');x.fillStyle='#0b1020';x.fillRect(0,0,512,128);x.strokeStyle=color;x.lineWidth=5;x.strokeRect(8,8,496,112);x.font='bold 54px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillStyle=color;x.shadowColor=color;x.shadowBlur=15;x.fillText(label,256,66,465);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;const g=new T.Group(),geo=new T.PlaneGeometry(w,w/4),m=new T.MeshBasicMaterial({map:tex,side:T.FrontSide});for(const side of [-1,1]){const face=new T.Mesh(geo,m);face.position.z=side*.035;face.rotation.y=side<0?Math.PI:0;g.add(face)}return g}
const cityVisited=new Set();let discoveryMessage='',discoveryUntil=0,lastDistrict='';
const pole=mat(0x596176,{metalness:.65});
const cityArt=buildPortugal({T,scene,mat,asphalt,white,colliders,sign,groundGlow,lowDetail:false});
// Most building bounds were expanded by 1.5m for point collisions. Retain
// small props/roundabout bounds unchanged; use real car footprint instead.

function applyQuality(){graphics=renderProfile(isMobile,quality,devicePixelRatio);renderRatio=graphics.pixelRatio;renderer.setPixelRatio(renderRatio);camera.far=graphics.far;camera.updateProjectionMatrix();cityArt.setLow(graphics.low);$('quality').textContent='GRAPHICS · '+quality.toUpperCase();$('quality').setAttribute('aria-label','Graphics quality: '+quality);document.documentElement.dataset.graphics=graphics.low?'low':'high'}
$('quality').onclick=()=>{quality=['auto','low','high'][(['auto','low','high'].indexOf(quality)+1)%3];try{localStorage.setItem('edgy-quality',quality)}catch{}applyQuality()};applyQuality();
for(const b of BRIDGES){
 const board=sign(b.name.toUpperCase(),'#65d9ff',18);board.position.set(200,7,b.z);board.rotation.y=Math.PI/2;scene.add(board);
 for(const z of [b.z-11.4,b.z+11.4]){box(scene,bridgeSteel,.32,7,.32,200,3.5,z);colliders.push({x:200,z,w:.2,d:.2,kind:'pole'})}
 for(const [x,name,color] of [[166,'SANTA MARTA CITY','#ff52ba'],[234,'PENAFIEL CITY','#65d9ff']]){
  const welcome=sign(name,color,17);welcome.position.set(x,6.8,b.z);welcome.rotation.y=Math.PI/2;scene.add(welcome);
 }
}
for(const x of [177.5,222.5])for(const [lo,hi] of [[-178,-132],[-108,-12],[12,108],[132,178]]){
 box(scene,bridgeSteel,.35,.8,hi-lo,x,.4,(lo+hi)/2);
 for(let z=lo+5;z<hi;z+=15){box(scene,pole,.2,2.8,.2,x,1.4,z);box(scene,warm,.34,.2,.34,x,2.8,z);colliders.push({x,z,w:.15,d:.15,kind:'pole'})}
}
for(const x of [120,244]){const board=sign('SANTA COMBA CITY','#65d9ff',13);board.position.set(x,surfaceHeight(x,-198)+6,-198);scene.add(board)}
const startSign=sign('MIDNIGHT CIRCUIT','#32e7ff',14);startSign.position.set(24,surfaceHeight(24,120)+7,120);startSign.rotation.y=Math.PI/2;scene.add(startSign);for(const z of [108,132]){if(roadClearance(24,z)>.65&&!inSpawnGarage(24,z,2)){box(scene,pole,.3,7,.3,24,surfaceHeight(24,z)+3.5,z);colliders.push({x:24,z,w:.15,d:.15,kind:'pole'})}}
const collisionBodies=colliders.map(b=>({...b,margin:b.margin??0}));const collisionIndex=createCollisionIndex(collisionBodies);
for(let i=0;i<12;i++){const z=111.75+i*1.5;box(scene,i%2?dark:white,.8,.026,1.5,24,surfaceHeight(24,z)+.105,z)}
// The map and its signs/lighting are static. Keep their already computed world matrices.
scene.updateMatrixWorld(true);for(const root of scene.children)root.traverse(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false});
let route=COURSE.map(([x,z])=>new T.Vector2(x,z));
const checkpoint=new T.Group(),cpFill=new T.MeshBasicMaterial({color:0x32e7ff,transparent:true,opacity:.13,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3}),cpRim=new T.MeshBasicMaterial({color:0x32e7ff,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide});
const cpArea=new T.Mesh(new T.BufferGeometry(),cpFill),cpBorder=new T.Mesh(new T.BufferGeometry(),cpRim);checkpoint.add(cpArea,cpBorder);
const cpArrow=new T.Group(),arrowShape=new T.Shape();arrowShape.moveTo(-1.25,-3);arrowShape.lineTo(1.25,-3);arrowShape.lineTo(1.25,.5);arrowShape.lineTo(3,.5);arrowShape.lineTo(0,4);arrowShape.lineTo(-3,.5);arrowShape.lineTo(-1.25,.5);arrowShape.closePath();
const arrowMesh=new T.Mesh(new T.ShapeGeometry(arrowShape),new T.MeshBasicMaterial({color:0x8af5ff,side:T.DoubleSide,transparent:true,opacity:.96,depthWrite:false}));arrowMesh.rotation.x=Math.PI/2;cpArrow.add(arrowMesh);checkpoint.add(cpArrow);scene.add(checkpoint);checkpoint.visible=false;
function checkpointSurface(mesh,p,r,inner){const vertices=[],steps=64;const point=(radius,t)=>{const x=p.x+Math.cos(t)*radius,z=p.y+Math.sin(t)*radius;return [x-p.x,surfaceHeight(x,z)+.13,z-p.y]};for(let i=0;i<steps;i++){const a=i/steps*TAU,b=(i+1)/steps*TAU;vertices.push(...point(inner,a),...point(r,a),...point(r,b),...point(inner,a),...point(r,b),...point(inner,b))}mesh.geometry.dispose();mesh.geometry=new T.BufferGeometry();mesh.geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));mesh.geometry.computeBoundingSphere()}
// Lofted original coupe: cross sections describe a tapered, sculpted body.
// Imported vehicles only. The rig contains effects and transform groups, never a placeholder car.
function createVehicleRig(color){
 const g=new T.Group(),body=new T.Group(),flames=new T.Group();
 g.add(body,flames);g.visible=false;flames.visible=false;
 const underglow=groundGlow(g,color,0,0,3.8,5.6,.6,.045);
 const shadow=new T.Mesh(new T.PlaneGeometry(2.6,4.8),new T.MeshBasicMaterial({color:0x02030a,map:glowTex,transparent:true,opacity:.66,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-3}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.035;shadow.renderOrder=2;g.add(shadow);underglow.renderOrder=3;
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
 scene.add(g);return {g,body,flames,wheels:[],dimensions:{length:4.5,width:1.8},chassis:{pitch:0,pitchV:0,roll:0,rollV:0,heave:0,heaveV:0},tail:{emissiveIntensity:0},underglow,beams,head,tailGlow,fitEffects};
}
const player=createVehicleRig(0x29bddd);
const driveOrbit={yaw:0,pitch:0,zoom:1,drag:null,pointers:new Map(),pinch:0,lastMove:-Infinity};
let reverseHold=0,gear=1,engineRPM=900,throttleNow=false;let steering=0,boosting=false,nitroLocked=false,driftChain=0,driftTotal=0,impact=0,lastSkid=new Map();let pos=new T.Vector2(0,120),vel=new T.Vector2(),heading=Math.PI/2,nitro=100,view=0,mode='menu',running=false,race=null,clock=0,keys=new Set(),soundOn=false,audio=null,best=null;
try{best=Number(localStorage.getItem('edgy-midnight-best'))||null}catch{}
let garageOpen=false,performanceStats,startPending=false,startGeneration=0,testingMode=false,testBest=null;
const botIds=['e46','e92','a80'];
let onlineRun=false,onlineRaceId='',onlineRaceState=null,lastRacePacket=null;const remoteCars=new Map();let onlineContacts=[];
const onlineColors=new Map(),sessionRows=new Map();let trackedPlayer=null,previousRoster=[],rosterKey='',onlineRoom='',lastSessionPaint=0;const tagPoint=new T.Vector3(),tagCameraPoint=new T.Vector3();
const format=t=>Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
function showBest(){const record=testingMode?testBest:best;$('best').textContent=(testingMode?'TEST BEST · ':'PERSONAL BEST · ')+(record?format(record):'—')}showBest();
const bots=[0xef497b,0xf6a744,0xa989ff].map((c,i)=>({...createVehicleRig(c),p:new T.Vector2(),idx:1,h:Math.PI/2,speed:0,maxSpeed:34+i*2.2,finish:null}));
function fitCarGround(rig,p,h){
 const dx=Math.sin(h),dz=Math.cos(h);rig.g.position.set(p.x,surfaceHeight(p.x,p.y)+.07,p.y);rig.g.rotation.set(-Math.atan(gradeAt(p.x,p.y,dx,dz)),h,Math.atan(gradeAt(p.x,p.y,dz,-dx)),'YXZ');
}
// Keep separate physics snapshots; interpolation affects presentation only.
let previousPose={},currentPose={};const renderPose={};let poseReady=false;
const cameraOffset=new T.Vector3(),cameraTargetOffset=new T.Vector3(),cameraLook=new T.Vector3(),cameraDelta=new T.Vector3();let cameraReady=false,lastCameraView=-1,cameraClearance=1;
function capturePose(out){const g=player.g,b=player.body;Object.assign(out,{x:g.position.x,y:g.position.y,z:g.position.z,pitch:g.rotation.x,heading:g.rotation.y,roll:g.rotation.z,bodyPitch:b.rotation.x,bodyRoll:b.rotation.z,heave:b.position.y});const wheels=out.wheels??=[];wheels.length=player.wheels.length;for(let i=0;i<wheels.length;i++){const w=player.wheels[i],a=wheels[i]??={};a.y=w.pivot.position.y;a.steer=w.pivot.rotation.y;a.spin=w.spin.rotation.x}}
function applyPose(p){player.g.position.set(p.x,p.y,p.z);player.g.rotation.set(p.pitch,p.heading,p.roll,'YXZ');player.body.rotation.set(p.bodyPitch,0,p.bodyRoll);player.body.position.y=p.heave;for(let i=0;i<player.wheels.length;i++){const w=player.wheels[i],a=p.wheels[i];if(a){w.pivot.position.y=a.y;w.pivot.rotation.y=a.steer;w.spin.rotation.x=a.spin}}}
function presentPose(t){mixPose(previousPose,currentPose,t,renderPose);const wheels=renderPose.wheels??=[];wheels.length=currentPose.wheels.length;for(let i=0;i<wheels.length;i++){const b=currentPose.wheels[i],a=previousPose.wheels[i]||b,w=wheels[i]??={};w.y=lerp(a.y,b.y,t);w.steer=mixAngle(a.steer,b.steer,t);w.spin=mixAngle(a.spin,b.spin,t)}applyPose(renderPose)}
function resetPresentation(){poseReady=false;cameraReady=false;cameraClearance=1}
let surfaceGrip=1,surfaceX=Infinity,surfaceZ=Infinity,lastForward=0,lastLateral=0,yawRate=0,lastSafePosition=null,contactStall=0,gaugeReady=false,recoveryCooldown=0;
function resetChassis(rig){Object.assign(rig.chassis,{pitch:0,pitchV:0,roll:0,rollV:0,heave:0,heaveV:0});rig.body.position.y=0;rig.body.rotation.set(0,0,0);for(const w of rig.wheels){if(w.restY===undefined)w.restY=w.pivot.position.y;w.pivot.position.y=w.restY;w.suspension=0;w.pivot.rotation.y=0;w.spin.rotation.x=0}}
function reset(spawn=null){lastSafePosition=null;contactStall=0;gaugeReady=false;recoveryCooldown=0;resetPresentation();resetDriveOrbit();surfaceGrip=1;surfaceX=Infinity;surfaceZ=Infinity;lastForward=0;lastLateral=0;yawRate=0;resetChassis(player);for(const skid of skids)skid.visible=false;reverseHold=0;gear=1;engineRPM=900;throttleNow=false;steering=0;boosting=false;nitroLocked=false;driftChain=0;driftTotal=0;impact=0;lastSkid.clear();player.flames.visible=false;pos.set(0,120);vel.set(0,0);heading=Math.PI/2;nitro=100;if(spawn){pos.set(spawn.x,spawn.z);heading=spawn.h}fitCarGround(player,pos,heading)}
function updateCheckpoint(){if(!race||race.finished||race.idx>=route.length){checkpoint.visible=false;return}const p=route[race.idx],next=route[race.idx+1],r=checkpointRadius(route,race.idx);checkpoint.position.set(p.x,0,p.y);checkpoint.rotation.y=0;checkpointSurface(cpArea,p,r,0);checkpointSurface(cpBorder,p,r,Math.max(0,r-.65));cpFill.color.setHex(next?0x32e7ff:0xffcb73);cpRim.color.copy(cpFill.color);cpArrow.visible=!!next;if(next){cpArrow.position.set(0,surfaceHeight(p.x,p.y)+1.4,0);cpArrow.rotation.y=Math.atan2(next.x-p.x,next.y-p.y);cpArrow.scale.setScalar(Math.min(1.8,r/6))}checkpoint.visible=true}

let activityRun=null,activityDriftDelta=0,activityResultUntil=0,activityResultText='',activityPaintKey='';
const activityPanel=$('activitypanel'),activityHud=$('activityhud'),activityButton=$('activityopen'),activityList=$('activitylist');
const activityRing=new T.Group(),activityFill=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.08,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-3}),activityRim=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.95,depthWrite:false,side:T.DoubleSide});
const activityArea=new T.Mesh(new T.BufferGeometry(),activityFill),activityBorder=new T.Mesh(new T.BufferGeometry(),activityRim);
activityRing.add(activityArea,activityBorder);activityRing.visible=false;scene.add(activityRing);
const activityBeacons=ACTIVITIES.map(e=>{const [x,z]=e.points[0],root=new T.Group(),m=new T.MeshBasicMaterial({color:e.color,transparent:true,opacity:.82,depthWrite:false,side:T.DoubleSide});const ring=new T.Mesh(new T.RingGeometry(3.2,3.55,32),m);ring.rotation.x=-Math.PI/2;root.add(ring);const pin=new T.Mesh(new T.OctahedronGeometry(.85),m);pin.position.y=3;root.add(pin);root.position.set(x,surfaceHeight(x,z)+.16,z);root.visible=false;scene.add(root);return {e,root,pin}});
function activitiesAvailable(){return running&&!onlineRun&&mode==='free'&&(!race||race.finished)}
function closeActivityPanel(){activityPanel.hidden=true;keys.clear();clearTouch()}
function clearActivity(){activityRun=null;activityResultUntil=0;activityPaintKey='';activityRing.visible=false;activityHud.hidden=true;activityPanel.hidden=true;activityButton.hidden=true;for(const b of activityBeacons)b.root.visible=false}
function paintActivityMarker(){
 const target=activityTarget(activityRun);if(!target){activityRing.visible=false;return}
 const e=activityRun.event,p=new T.Vector2(...target),r=e.type==='drift'&&activityRun.phase==='approach'?10:e.radius;
 activityRing.position.set(p.x,0,p.y);checkpointSurface(activityArea,p,r,0);checkpointSurface(activityBorder,p,r,Math.max(0,r-.5));activityFill.color.set(e.color);activityRim.color.set(e.color);activityRing.visible=true;
}
function renderActivities(){
 activityList.replaceChildren();
 for(const e of ACTIVITIES){const row=document.createElement('button'),record=garage.state.activities?.[e.id],dist=Math.round(Math.hypot(pos.x-e.points[0][0],pos.y-e.points[0][1]));row.className='activity-card';row.style.setProperty('--event-color',e.color);row.disabled=activityRun?.phase==='running';row.setAttribute('aria-pressed',String(activityRun?.event.id===e.id&&!!activityTarget(activityRun)));
 const title=document.createElement('b'),detail=document.createElement('small'),medals=document.createElement('span');title.textContent=e.name;detail.textContent=activityType(e)+' · '+e.city+' · '+dist+' M';medals.textContent='★'.repeat(record?.medal||0)+'☆'.repeat(3-(record?.medal||0))+(record?' · '+activityScoreText(e,record.score):' · NO RECORD');const goals=document.createElement('small');goals.textContent='MEDALS · '+e.tiers.map(t=>activityScoreText(e,t)).join(' / ');row.append(title,detail,goals,medals);
 row.onclick=()=>{if(!activitiesAvailable()||activityRun?.phase==='running')return;activityRun=selectActivity(e.id);activityResultUntil=0;paintActivityMarker();closeActivityPanel();if(radarState.overview)setRadarOverview(false);spawnNotice('Route set · drive to the marked start.');};activityList.append(row)}
 $('activitycancel').hidden=!activityTarget(activityRun);
}
function openActivities(){if(!activitiesAvailable())return;if(vel.length()>2){spawnNotice('Stop the car to choose an activity.');return}if(!activityPanel.hidden){closeActivityPanel();return}keys.clear();clearTouch();if(radarState.overview)setRadarOverview(false);renderActivities();activityPanel.hidden=false;}
activityButton.onclick=openActivities;$('activityclose').onclick=closeActivityPanel;$('activitycancel').onclick=()=>{clearActivity();closeActivityPanel();activityButton.hidden=false;spawnNotice('Activity cancelled.')};
function advanceActivity(dt){
 if(!activitiesAvailable()||!activityRun||!activityTarget(activityRun))return;
 const prevPhase=activityRun.phase,prevIdx=activityRun.idx;
 tickActivity(activityRun,{x:pos.x,z:pos.y,speed:vel.length()*3.6,drift:activityDriftDelta,dt});
 if(prevPhase!==activityRun.phase||prevIdx!==activityRun.idx)paintActivityMarker();
 if(['done','failed'].includes(activityRun.phase)){
  const r=activityRun.phase==='done'?garage.activityPayout(activityRun):null;
  activityResultText=activityRun.phase==='failed'?'TIME EXPIRED':activityScoreText(activityRun.event,activityRun.score)+' · '+('★'.repeat(activityRun.medal)+'☆'.repeat(3-activityRun.medal))+' · '+r.message+(r.saved?'':' · SAVE UNAVAILABLE');
  activityResultUntil=clock+7;if(!activityPanel.hidden)renderActivities();
 }
}
function paintActivityHud(){
 const available=activitiesAvailable();activityButton.hidden=!available;
 for(const b of activityBeacons)b.root.visible=available&&Math.hypot(pos.x-b.e.points[0][0],pos.y-b.e.points[0][1])<160;
 if(!available){activityHud.hidden=true;activityRing.visible=false;if(!activityPanel.hidden)closeActivityPanel();return}
 const run=activityRun;if(!run||!activityTarget(run)&&clock>=activityResultUntil){activityHud.hidden=true;return}
 activityHud.hidden=false;activityHud.style.setProperty('--event-color',run.event.color);
 const title=run.event.name,detail=run.phase==='approach'?activityGoal(run.event)+' · DRIVE TO START':run.phase==='running'?(run.event.type==='drift'?activityScoreText(run.event,run.score):run.event.type==='trial'?'CHECKPOINT '+run.idx+'/'+(run.event.points.length-1):'CROSS FINISH AT SPEED')+' · '+Math.max(0,Math.ceil(run.event.limit-run.elapsed))+' S':activityResultText;
 if(activityPaintKey!==title+'|'+detail){activityPaintKey=title+'|'+detail;$('activitytitle').textContent=title;$('activitydetail').textContent=detail}
}

async function start(isRace,online=false){
 if(online&&!lobby.view().connected)return;
 if(onlineRun&&isRace)return;
 if(startPending)return;
 if(!online&&!garage.state.active){garage.open('Buy your first car to start driving.');return}
 const selected=online?onlineVehicle(CARS,garage.state,onlineCarId):null;if(online)onlineCarId=selected.id;
 const token=++startGeneration;startPending=true;running=false;garageOpen=false;camera.clearViewOffset();$('garage').hidden=true;$('hud').hidden=true;$('menu').hidden=false;
 const status=$('startstatus');status.hidden=false;status.textContent=isRace?'PREPARING RACE VEHICLES…':'PREPARING YOUR VEHICLE…';
 for(const id of ['play','race','garageopen','testmode','lobbyopen'])$(id).disabled=true;
 bots.forEach(b=>b.g.visible=false);
 try{
  const tasks=[online?garage.applyVehicle(selected.id):garage.applyActive()];
  if(isRace)for(let i=0;i<bots.length;i++){const b=bots[i],c=CARS.find(c=>c.id===botIds[i]);tasks.push(botImports[i].select(b,c,[0xef497b,0xf6a744,0xa989ff][i]).then(ok=>{b.g.visible=false;return ok}))}
  const results=await Promise.all(tasks);if(token!==startGeneration)return;
  if(!results.every(Boolean)){status.textContent='MODEL COULD NOT LOAD. TRY AGAIN.';return}
  if(online&&!lobby.view().connected){status.textContent='LOBBY DISCONNECTED. REJOIN TO DRIVE.';return}status.hidden=true;onlineRun=online;if(!launch(isRace)){onlineRun=false;status.hidden=false;status.textContent='SPAWN GARAGE OCCUPIED · TRY AGAIN.';}
 }catch(e){if(token===startGeneration)status.textContent='MODEL COULD NOT LOAD. TRY AGAIN.';console.warn(e)}
 finally{if(token===startGeneration){startPending=false;for(const id of ['play','race','garageopen','testmode','lobbyopen'])$(id).disabled=false}}
}
function launch(isRace){clearActivity();camera.clearViewOffset();const spawn=isRace?null:onlineRun?spawnOnline():SPAWN_SLOTS[0];if(!isRace&&!spawn)return false;route=COURSE.map(([x,z])=>new T.Vector2(x,z));reset(spawn);discoveryMessage='';discoveryUntil=0;lastDistrict='';acc=0;player.beams.visible=headlights;mode=isRace?'race':'free';running=true;race=isRace?{idx:1,elapsed:0,count:3,finished:false,place:1}:null;for(let i=0;i<bots.length;i++){const b=bots[i];b.p.set(-8-i*7,120+(i%2?4:-4));b.idx=1;b.h=Math.PI/2;b.finish=null;b.speed=0;resetChassis(b);b.g.visible=isRace;b.beams.visible=isRace;fitCarGround(b,b.p,b.h)}
 updateCheckpoint();$('menu').hidden=true;$('hud').hidden=false;$('mode').textContent=isRace?'MIDNIGHT CIRCUIT':onlineRun?'ONLINE FREE ROAM':'FREE ROAM';$('touchrace').hidden=onlineRun;$('onlinepanel').hidden=!onlineRun;resetMobileHud();$('playertags').hidden=!onlineRun;$('onlinetoasts').hidden=!onlineRun;$('drivechatbutton').hidden=!onlineRun;$('chatfeed').hidden=!onlineRun;if(onlineRun){lobby.tick(true);refreshOnlineHud(lobby.view(),true);paintChatFeed()}$('objective').textContent=isRace?'Checkpoint 1 / 8':'Own the night.';$('raceinfo').textContent=isRace?'Get ready.':'Explore the city or press R to race.';$('countdown').textContent=isRace?'3':'';camera.position.set(pos.x-Math.sin(heading)*6,2.1,pos.y-Math.cos(heading)*6);updateCameraButton();if(onlineRun){onlineRaceId='';onlineRaceState=null;lastRacePacket=null}keys.clear();return true}
function menu(){if(startPending)return;clearActivity();resetMobileHud();if(onlineRun){onlineRun=false;running=false;lobby.despawn();lobby.tick(true);clearRemoteCars();hideOnlineHud()}if(garageOpen){garage.close();return}running=false;boosting=false;player.beams.visible=false;bots.forEach(b=>b.g.visible=false);player.flames.visible=false;keys.clear();clearTouch();$('menu').hidden=false;$('hud').hidden=true;showBest()}
$('play').onclick=()=>start(false);$('race').onclick=()=>start(true);$('pause').onclick=menu;$('camera').onclick=cycleCamera;
let headlights=true;function toggleLights(){headlights=!headlights;player.beams.visible=running&&headlights;$('lights').setAttribute('aria-pressed',String(headlights));$('lights').textContent=headlights?'LIGHTS ON':'LIGHTS OFF';$('lights').setAttribute('aria-label',headlights?'Lights on; toggle lights':'Lights off; toggle lights')}
$('lights').onclick=toggleLights;
function onKey(e,down){if(!down)keys.delete(e.code);if(!activityPanel.hidden){if(down&&(e.code==='Escape'||e.code==='KeyE')){e.preventDefault();closeActivityPanel()}return}if(down&&running&&e.code==='KeyE'&&!e.repeat&&activitiesAvailable()){e.preventDefault();openActivities();return}if(e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return;if(down&&running&&onlineRun&&e.code==='KeyT'){e.preventDefault();if(!e.repeat)openDriveChat();return}if(!$('drivechat').hidden&&running&&onlineRun){if(down&&e.code==='Escape')$('drivechatclose').click();return}if(!$('lobby').hidden){if(down&&e.code==='Escape')closeLobbyPanel();return}const k=e.code;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Backspace'].includes(k))e.preventDefault();if(down){keys.add(k);if(e.repeat)return;if(k==='Escape'){menu();return}if(k==='KeyM'&&running){toggleRadar();return}if(k==='KeyR'&&running){if(onlineRun)requestOnlineRace();else start(true);return}if(k==='KeyC')cycleCamera();if(k==='KeyV'&&running)resetDriveOrbit();if(k==='KeyL'&&running)toggleLights();if(k==='Backspace'&&running)returnToSpawn()}else keys.delete(k)}
addEventListener('keydown',e=>onKey(e,true));addEventListener('keyup',e=>onKey(e,false));addEventListener('blur',()=>keys.clear());document.addEventListener('visibilitychange',()=>{if(document.hidden&&running)menu()});
const touchButtons=[...document.querySelectorAll('[data-key]')];function syncTouch(){for(const b of touchButtons)b.classList.toggle('pressed',touchKeys.has(b.dataset.key))}
function clearTouch(){touchKeys.clear();syncTouch()}
// One document-level touch lifecycle, including fingers released outside controls.
const touchRoot=$('touch');
function syncActiveTouches(e){touchKeys.reconcileTouches(Array.from(e.touches||[],t=>t.identifier));syncTouch()}
document.addEventListener('touchstart',e=>{
 syncActiveTouches(e);if(!running||!$('activitypanel').hidden||!$('drivechat').hidden)return;
 let consumed=false;
 for(const t of e.changedTouches){const b=t.target?.closest?.('#touch [data-key]');if(b&&!b.hidden){touchKeys.press('touch-'+t.identifier,b.dataset.key);consumed=true}}
 if(consumed){e.preventDefault();syncTouch()}
},{capture:true,passive:false});
document.addEventListener('touchmove',e=>{syncActiveTouches(e);if(Array.from(e.touches).some(t=>touchKeys.pointers.has('touch-'+t.identifier)))e.preventDefault()},{capture:true,passive:false});
for(const event of ['touchend','touchcancel'])document.addEventListener(event,e=>{let consumed=false;for(const t of e.changedTouches){const id='touch-'+t.identifier;if(touchKeys.pointers.has(id)){consumed=true;touchKeys.release(id)}}syncActiveTouches(e);if(consumed)e.preventDefault()},{capture:true,passive:false});
for(const b of touchButtons){
 b.addEventListener('pointerdown',e=>{if(e.pointerType==='touch'||!running)return;e.preventDefault();try{b.setPointerCapture(e.pointerId)}catch{}touchKeys.press(e.pointerId,b.dataset.key);syncTouch()});
 b.addEventListener('lostpointercapture',e=>{if(e.pointerType!=='touch'){touchKeys.release(e.pointerId);syncTouch()}});
}
for(const ev of ['pointerup','pointercancel'])document.addEventListener(ev,e=>{if(e.pointerType!=='touch'){touchKeys.release(e.pointerId);syncTouch()}},{capture:true});
touchRoot.addEventListener('dblclick',e=>e.preventDefault());
for(const ev of ['gesturestart','gesturechange','gestureend'])touchRoot.addEventListener(ev,e=>{e.preventDefault();clearTouch()},{passive:false});
for(const ev of ['blur','pagehide','orientationchange'])addEventListener(ev,clearTouch);
document.addEventListener('visibilitychange',clearTouch);
document.addEventListener('contextmenu',e=>{if(e.target.closest('#touch,#carpreview'))e.preventDefault()});
$('touchreset').onclick=()=>{clearTouch();returnToSpawn()};$('touchrace').onclick=()=>{clearTouch();if(running&&!onlineRun)start(true)};
const held=(...k)=>k.some(x=>keys.has(x)||touchKeys.has(x));
$('sound').onclick=async()=>{try{if(!audio){const ctx=new AudioContext(),osc=ctx.createOscillator(),gain=ctx.createGain(),filter=ctx.createBiquadFilter();osc.type='sawtooth';filter.type='lowpass';filter.frequency.value=250;gain.gain.value=0;osc.connect(filter).connect(gain).connect(ctx.destination);osc.start();audio={ctx,osc,gain,filter}}await audio.ctx.resume();soundOn=!soundOn;$('sound').textContent=soundOn?'SOUND ON':'SOUND OFF';$('sound').setAttribute('aria-pressed',String(soundOn));$('sound').setAttribute('aria-label',soundOn?'Sound on; toggle sound':'Sound off; toggle sound')}catch(e){$('sound').textContent='AUDIO UNAVAILABLE'}};
// Fixed-size skid pool: no per-frame mesh allocation.
const skidMat=new T.MeshBasicMaterial({color:0x11131b,transparent:true,opacity:.65,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4});
const skidGeometry=new T.PlaneGeometry(1,1);
const skids=Array.from({length:480},()=>{const m=new T.Mesh(skidGeometry,skidMat);m.rotation.x=-Math.PI/2;m.visible=false;scene.add(m);return m});let skidCursor=0;
function skidAt(a,b,width){const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);if(length<.015||length>3)return;const x=(a.x+b.x)/2,z=(a.z+b.z)/2,dir=Math.atan2(dx,dz),m=skids[skidCursor++%skids.length];m.position.set(x,surfaceHeight(x,z)+.105,z);m.rotation.set(-Math.atan(gradeAt(x,z,dx/length,dz/length)),dir,Math.atan(gradeAt(x,z,dz/length,-dx/length)),'YXZ');m.rotateX(-Math.PI/2);m.scale.set(width,length+.035,1);m.visible=true}
function traceSkids(){const wheels=player.wheels.filter(w=>!w.front);const rear=wheels.length===2?wheels:[{x:-player.dimensions.width*.39,z:-player.dimensions.length*.30,treadWidth:.23},{x:player.dimensions.width*.39,z:-player.dimensions.length*.30,treadWidth:.23}];for(let i=0;i<rear.length;i++){const w=rear[i],p=tirePoint(pos.x,pos.y,heading,w.x,w.z),last=lastSkid.get(i);if(!last)lastSkid.set(i,p);else if(Math.hypot(p.x-last.x,p.z-last.z)>.19){skidAt(last,p,w.treadWidth||.24);lastSkid.set(i,p)}}}
// Sample surface only after movement, not on every high-frequency physics step.
const serviceAccess=[MEET,FUEL,MARKET].filter(Boolean).map(p=>{const r=nearestRoad(p.x,p.z);return {p,road:[r.x,r.z]}});
function groundGrip(x,z){
 if(Math.hypot(x-surfaceX,z-surfaceZ)<2.5)return surfaceGrip;
 surfaceX=x;surfaceZ=z;
 const clearance=roadClearance(x,z);
 const paved=inSpawnGarage(x,z)||serviceAccess.some(({p,road})=>Math.abs(p.x-x)<p.w/2+1&&Math.abs(p.z-z)<p.d/2+1||segmentDistance(x,z,[p.x,p.z],road)<3);
 surfaceGrip=paved||clearance<.35?1:clearance<2?.96:.88;return surfaceGrip;
}
function updateChassis(rig,p,h,ax,ay,type,dt){
 const c=rig.chassis,t=chassisTargets(ax,ay,type);
 for(const key of ['pitch','roll','heave']){const r=springStep(c[key],c[key+'V'],t[key],dt,key==='heave'?3.4:3.1,.92);c[key]=r.value;c[key+'V']=r.velocity}
 rig.body.rotation.set(c.pitch,0,c.roll);rig.body.position.y=c.heave;
 const dx=Math.sin(h),dz=Math.cos(h),base=surfaceHeight(p.x,p.y);
 const gf=gradeAt(p.x,p.y,dx,dz),gs=gradeAt(p.x,p.y,dz,-dx);
 for(const w of rig.wheels){
  if(w.restY===undefined)w.restY=w.pivot.position.y;
  const wx=p.x+dz*w.x+dx*w.z,wz=p.y-dx*w.x+dz*w.z;
  const delta=surfaceHeight(wx,wz)-base-gf*w.z-gs*w.x;
  w.suspension=damp(w.suspension||0,wheelSuspension({pitch:c.pitch,roll:c.roll,heave:c.heave,x:w.x,z:w.z,terrainDelta:delta}),dt,22);
  w.pivot.position.y=w.restY+w.suspension;
 }
}
function drive(dt){
 const prevX=pos.x,prevZ=pos.y;activityDriftDelta=0;recoveryCooldown=Math.max(0,recoveryCooldown-dt);
 const f=new T.Vector2(Math.sin(heading),Math.cos(heading)),side=new T.Vector2(f.y,-f.x);
 let speed=vel.dot(f),slip=vel.dot(side);
 const throttle=held('KeyW','ArrowUp')?1:0,brake=held('KeyS','ArrowDown')?1:0,raw=(held('KeyA','ArrowLeft')?1:0)-(held('KeyD','ArrowRight')?1:0),handbrake=held('Space');throttleNow=!!throttle&&!brake;
 const nitroHeld=held('ShiftLeft','ShiftRight');if(!nitroHeld&&nitro>8)nitroLocked=false;if(nitro<=.5)nitroLocked=true;boosting=!!(nitroHeld&&!nitroLocked&&throttle&&!brake&&nitro>.5&&speed>=0);
 steering=lerp(steering,raw,1-Math.exp(-dt*(raw?10:15)));
 const surface=groundGrip(pos.x,pos.y);
 const tire=tireDynamics({type:performanceStats.type,grip:performanceStats.grip,speed,slip,steer:steering,throttle,brake,handbrake,surface});
 // At a blocked launch, let steering turn the wheels enough to escape a contact.
 if(contactStall>.16&&throttle&&!brake&&Math.abs(speed)<1.5&&Math.abs(steering)>.12){const crawl=tireDynamics({type:performanceStats.type,grip:performanceStats.grip,speed:2.5,slip,steer:steering,throttle,brake,handbrake,surface});tire.yaw=crawl.yaw;}
 const motion=stepLongitudinal(speed,reverseHold,{throttle,brake,handbrake,boosting},{...performanceStats,accel:performanceStats.accel*tire.driveLimit},dt);speed=motion.speed*Math.exp(-dt*tire.drag);reverseHold=motion.reverseHold;
 if(Math.abs(speed)>.5&&!brake&&!handbrake){const before=speed;speed-=gradeAt(pos.x,pos.y,f.x,f.y)*6*dt;if(before*speed<0)speed=0}
 nitro=clamp(nitro+dt*(boosting?-performanceStats.nitroDrain:6),0,100);
 // Steering changes the car direction without immediately rotating the world velocity.
 const oldHeading=heading;yawRate=damp(yawRate,tire.yaw,dt,10);heading+=yawRate*dt;
 const shape=footprint(player.dimensions.length,player.dimensions.width);
 // Don't rotate the nose through a wall when stationary near an obstacle.
 const blockedAt=(x,z,h)=>footprintBlocked(x,z,h,shape,worldBlocked,collisionIndex.near(x,z,shape.offset+shape.radius));
 if(blockedAt(pos.x,pos.y,heading)||onlineRun&&!clearOfCars(carBox(pos.x,pos.y,heading,player.dimensions),onlineContacts)){heading=oldHeading;yawRate*=.7}
 if(recoveryCooldown===0&&blockedAt(pos.x,pos.y,heading)){recoveryCooldown=.12;const fixedPose=recoverFootprint(pos.x,pos.y,heading,blockedAt,lastSafePosition);if(fixedPose){pos.set(fixedPose.x,fixedPose.z);vel.multiplyScalar(.45);lastSkid.clear();resetPresentation()}}
 const delta=heading-oldHeading;
 const longitudinal=speed*Math.cos(delta)+slip*Math.sin(delta), lateral=-speed*Math.sin(delta)+slip*Math.cos(delta);
 const forward=new T.Vector2(Math.sin(heading),Math.cos(heading)),right=new T.Vector2(forward.y,-forward.x);
 vel.copy(forward).multiplyScalar(longitudinal).addScaledVector(right,lateral*Math.exp(-dt*tire.lateralRate));
 const contacts=onlineRun?onlineContacts:race&&!race.finished?bots.filter(b=>b.finish===null).map(b=>({...carBox(b.p.x,b.p.y,b.h,b.dimensions),vx:Math.sin(b.h)*b.speed,vz:Math.cos(b.h)*b.speed})):[];
 if(recoveryCooldown===0&&!onlineRun&&contacts.length&&!clearOfCars(carBox(pos.x,pos.y,heading,player.dimensions),contacts)){recoveryCooldown=.12;const fix=recoverFootprint(pos.x,pos.y,heading,(x,z,h)=>blockedAt(x,z,h)||!clearOfCars(carBox(x,z,h,player.dimensions),contacts),lastSafePosition);if(fix){pos.set(fix.x,fix.z);vel.multiplyScalar(.65);lastSkid.clear();resetPresentation()}}
 const own=carBox(pos.x,pos.y,heading,player.dimensions),preX=vel.x,preZ=vel.y;
 let strike=null,carHit=false;
 const blocked=(x,z)=>{if(blockedAt(x,z,heading))return true;const candidate=moveBox(own,x,z);for(const other of contacts){const contact=carContact(candidate,other);if(contact){carHit=true;const impulse=contactImpulse(contact,preX,preZ,other.vx||0,other.vz||0);if(impulse&&(!strike||impulse.strength>strike.strength))strike={...impulse,...contact};return true}}return false};
 const resolved=sweepMove(pos.x,pos.y,preX,preZ,dt,blocked),hit=resolved.hit;
 pos.set(resolved.x,resolved.z);vel.set(resolved.vx,resolved.vz);
 if(!blockedAt(pos.x,pos.y,heading)&&clearOfCars(moveBox(own,pos.x,pos.y),contacts))lastSafePosition={x:pos.x,z:pos.y};
 contactStall=hit&&throttle&&!brake&&vel.length()<.8?Math.min(1,contactStall+dt):0;
 if(hit){impact=Math.max(impact,Math.min(.6,resolved.impact/35));reverseHold=0;driftChain=0}
 if(carHit&&strike){vel.set(strike.vx,strike.vz);yawRate+=clamp((strike.nx*right.x+strike.nz*right.y)*strike.strength*.45,-.3,.3);impact=Math.max(impact,strike.strength);reverseHold=0;lastSkid.clear()}
 const drifting=(handbrake||Math.abs(lateral)>3.5)&&Math.abs(lateral)>1.5&&Math.abs(speed)>7&&!hit;
 if(drifting){activityDriftDelta=Math.abs(lateral)*dt*18;driftChain+=activityDriftDelta;traceSkids()}
 else{if(driftChain>0){driftTotal+=Math.floor(driftChain);driftChain=0}lastSkid.clear()}
 impact*=Math.exp(-dt*10);
 fitCarGround(player,pos,heading);
 const fSpeed=vel.dot(forward),lSpeed=vel.dot(right);
 const ax=clamp((fSpeed-lastForward)/dt,-35,25),ay=clamp((lSpeed-lastLateral)/dt+fSpeed*yawRate,-24,24);
 updateChassis(player,pos,heading,ax,ay,performanceStats.type,dt);lastForward=fSpeed;lastLateral=lSpeed;
 const trans=transmission(vel.dot(forward),performanceStats.speed,gear,throttleNow,boosting);gear=trans.gear;engineRPM=lerp(engineRPM,trans.rpm,1-Math.exp(-dt*12));
 player.tail.emissiveIntensity=brake||handbrake?6:2.5;player.tailGlow.material.opacity=brake||handbrake?.70:.23;player.flames.visible=boosting;
 const dx=pos.x-prevX,dz=pos.y-prevZ,travel=dx*forward.x+dz*forward.y,sideTravel=dx*right.x+dz*right.y;
 for(const w of player.wheels){
  const desired=w.front?wheelSteer(steering*.42/(1+Math.abs(speed)*.015),w.x,w.wheelbase,w.track):0;
  w.pivot.rotation.y=damp(w.pivot.rotation.y,desired,dt,14);
  const distance=wheelTravel({forward:travel,lateral:sideTravel,yawDelta:delta,x:w.x,z:w.z,steer:w.pivot.rotation.y+(w.baseYaw||0),locked:handbrake&&!w.front&&Math.abs(speed)>2});
  w.spin.rotation.x=advanceSpin(w.spin.rotation.x,distance,w.radius)
 }
}
function advanceRace(dt){
 if(!race||race.finished||onlineRun)return;
 race.elapsed+=dt;
 for(let i=0;i<bots.length;i++){
  const b=bots[i];if(b.finish!==null)continue;
  const oldX=b.p.x,oldZ=b.p.y,oldH=b.h,oldSpeed=b.speed;const target=route[b.idx],prev=route[b.idx-1],axis=target.clone().sub(prev).normalize(),lane=(i-1)*2.5;
  const aim=target.clone().add(new T.Vector2(axis.y,-axis.x).multiplyScalar(lane));
  const d=aim.clone().sub(b.p),dist=d.length();
  const corner=b.idx<route.length-1;const desired=corner?Math.min(b.maxSpeed,12+dist*.68):b.maxSpeed;
  b.speed=clamp(b.speed+clamp(desired-b.speed,-22*dt,10*dt),0,b.maxSpeed);
  if(dist<2.0){b.idx++;if(b.idx>=route.length){b.finish=race.elapsed;b.speed=0}}
  else {const wanted=Math.atan2(d.x,d.y);b.h+=angle(b.h,wanted)*Math.min(1,dt*8);b.p.addScaledVector(d,Math.min(b.speed*dt,dist)/dist)}
  fitCarGround(b,b.p,b.h);updateChassis(b,b.p,b.h,clamp((b.speed-oldSpeed)/dt,-30,20),clamp(b.speed*angle(oldH,b.h)/dt,-20,20),'RWD',dt);const bh=angle(oldH,b.h),bdx=b.p.x-oldX,bdz=b.p.y-oldZ,bf=bdx*Math.sin(b.h)+bdz*Math.cos(b.h),bs=bdx*Math.cos(b.h)-bdz*Math.sin(b.h);
  for(const w of b.wheels){const turn=w.front?wheelSteer(clamp(Math.atan2(bh*w.wheelbase,Math.max(.1,bf)),-.42,.42),w.x,w.wheelbase,w.track):0;w.pivot.rotation.y=damp(w.pivot.rotation.y,turn,dt,12);w.spin.rotation.x=advanceSpin(w.spin.rotation.x,wheelTravel({forward:bf,lateral:bs,yawDelta:bh,x:w.x,z:w.z,steer:w.pivot.rotation.y+(w.baseYaw||0)}),w.radius)}
 }

 if(pos.distanceTo(route[race.idx])<=checkpointRadius(route,race.idx)){race.idx++;if(race.idx>=route.length){race.finished=true;race.place=1+bots.filter(b=>b.finish!==null).length;checkpoint.visible=false;if(testingMode){if(!testBest||race.elapsed<testBest)testBest=race.elapsed}else if(!best||race.elapsed<best){best=race.elapsed;try{localStorage.setItem('edgy-midnight-best',String(best))}catch{}}$('objective').textContent='FINISH · P'+race.place;const payout=garage.payout(race.place);$('raceinfo').textContent=format(race.elapsed)+' · '+payout.message+(payout.saved?'':' · SAVE UNAVAILABLE')+' · R to race again.';return}updateCheckpoint()}
 const progress=(idx,p)=>idx-1+(1-clamp(p.distanceTo(route[idx]||route.at(-1))/120,0,1));const mine=progress(race.idx,pos);race.place=1+bots.filter(b=>b.finish!==null||progress(b.idx,b.p)>mine).length;
 // Race telemetry is rendered at HUD frequency, not at 120 Hz physics frequency.
}
const radarCanvas=$('map'),ctx=radarCanvas.getContext('2d');
const radarState={overview:false,scale:radarScale(0),last:0};
let hudFocus=false;
function setOnlinePanel(open){$('onlinepaneltoggle').setAttribute('aria-expanded',String(open));$('onlinepanelbody').hidden=!open}
function setRadarOverview(open){radarState.overview=open;const width=open?480:360,height=open?320:360;if(radarCanvas.width!==width||radarCanvas.height!==height){radarCanvas.width=width;radarCanvas.height=height}radarCanvas.closest('.map').classList.toggle('overview',open);$('maptoggle').textContent=open?'RADAR':'MAP';$('maptoggle').setAttribute('aria-pressed',String(open))}
function resetMobileHud(){if(!isMobile)return;hudFocus=false;$('hud').classList.remove('hud-focus','is-drifting');setOnlinePanel(false);setRadarOverview(false)}
function syncMobileFocus(speed){if(!isMobile)return;const next=hudFocus?speed>8:speed>18;if(next!==hudFocus){hudFocus=next;$('hud').classList.toggle('hud-focus',next);if(next){setOnlinePanel(false);setRadarOverview(false)}}$('hud').classList.toggle('is-drifting',driftChain>0)}
// Cache the static street geometry once. The live radar only composites it.
const mapTexture=document.createElement('canvas'),mapResolution=3;
mapTexture.width=(WORLD.maxX-WORLD.minX)*mapResolution;mapTexture.height=(WORLD.maxZ-WORLD.minZ)*mapResolution;
const mapInk=mapTexture.getContext('2d');
mapInk.scale(mapResolution,mapResolution);mapInk.translate(-WORLD.minX,-WORLD.minZ);
mapInk.fillStyle='#101e2b';mapInk.fillRect(WORLD.minX,WORLD.minZ,WORLD.maxX-WORLD.minX,WORLD.maxZ-WORLD.minZ);
mapInk.fillStyle='#123e58';mapInk.fillRect(RIVER.west,-180,RIVER.east-RIVER.west,360);
mapInk.strokeStyle='#37748c';mapInk.lineWidth=1.1;for(const x of [RIVER.west,RIVER.east]){mapInk.beginPath();mapInk.moveTo(x,-180);mapInk.lineTo(x,180);mapInk.stroke()}
mapInk.fillStyle='#0b1421';mapInk.fillRect(-180,-540,200,360);mapInk.fillRect(380,-540,160,360);
for(const p of PLOTS){mapInk.fillStyle=p.kind==='meet'||p.kind==='fuel'||p.kind==='market'?'#40566b':'#243748';mapInk.fillRect(p.x-p.w/2,p.z-p.d/2,p.w,p.d)}
mapInk.lineCap='round';mapInk.lineJoin='round';
for(const outline of [true,false]){
 for(const s of STREETS){mapInk.strokeStyle=outline?'#080f1c':regionalRoad(s.id)?'#a7c3d2':'#607c91';mapInk.lineWidth=s.half*2+(outline?2:0);mapInk.beginPath();s.points.forEach(([x,z],i)=>i?mapInk.lineTo(x,z):mapInk.moveTo(x,z));mapInk.stroke()}
}
mapInk.strokeStyle='#7898ab';mapInk.lineWidth=ROUNDABOUT.radius-ROUNDABOUT.island;mapInk.beginPath();mapInk.arc(ROUNDABOUT.x,ROUNDABOUT.z,(ROUNDABOUT.radius+ROUNDABOUT.island)/2,0,TAU);mapInk.stroke();
for(const b of BRIDGES){mapInk.strokeStyle='#b9dbe5';mapInk.lineWidth=18;mapInk.beginPath();mapInk.moveTo(RIVER.west,b.z);mapInk.lineTo(RIVER.east,b.z);mapInk.stroke()}
function toggleRadar(){if(!running)return;setRadarOverview(!radarState.overview);if(isMobile&&radarState.overview)setOnlinePanel(false);drawMap()}
$('maptoggle').onclick=toggleRadar;radarCanvas.onclick=toggleRadar;radarCanvas.title='Open regional map';
function drawMap(){
 const w=radarCanvas.width,h=radarCanvas.height,now=performance.now(),dt=Math.min(.25,Math.max(0,(now-radarState.last)/1000));radarState.last=now;
 radarState.scale=lerp(radarState.scale,radarScale(vel.length()),1-Math.exp(-dt*3));
 const v=radarView({x:pos.x,z:pos.y,heading,scale:radarState.scale,width:w,height:h,world:WORLD,overview:radarState.overview});
 const project=(x,z)=>radarProject(v,x,z),edgeProject=radarState.overview?radarEdge:radarCircleEdge;
 ctx.clearRect(0,0,w,h);ctx.save();if(!radarState.overview){ctx.beginPath();ctx.arc(w/2,h/2,w/2,0,TAU);ctx.clip()}ctx.fillStyle='#0b1421';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(v.cx,v.cy);ctx.rotate(v.angle);ctx.scale(v.scale,v.scale);ctx.translate(-v.x,-v.z);
 ctx.drawImage(mapTexture,WORLD.minX,WORLD.minZ,WORLD.maxX-WORLD.minX,WORLD.maxZ-WORLD.minZ);
 if(race&&!race.finished){ctx.lineJoin='round';ctx.lineCap='round';ctx.strokeStyle='#170d2a';ctx.lineWidth=7/v.scale;ctx.beginPath();route.slice(Math.max(0,race.idx-1)).forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.stroke();ctx.strokeStyle='#ff3b9d';ctx.lineWidth=4/v.scale;ctx.stroke()}
 ctx.restore();
 if(!radarState.overview){const shade=ctx.createRadialGradient(w/2,h/2,h*.2,w/2,h/2,w*.56);shade.addColorStop(0,'rgba(4,10,20,0)');shade.addColorStop(1,'rgba(4,10,20,.62)');ctx.fillStyle=shade;ctx.fillRect(0,0,w,h);ctx.save();ctx.strokeStyle='rgba(151,213,233,.13)';ctx.lineWidth=1;for(const r of [h*.22,h*.43]){ctx.beginPath();ctx.arc(w/2,h/2,r,0,TAU);ctx.stroke()}ctx.restore()}
 function visible(x,y,pad=10){return !edgeProject(x,y,w,h,pad).offscreen}
 function marker(x,z,label,color){const [px,py]=project(x,z);if(!visible(px,py))return;ctx.fillStyle='#10212a';ctx.strokeStyle=color;ctx.lineWidth=1.8;ctx.beginPath();ctx.roundRect(px-8,py-8,16,16,4);ctx.fill();ctx.stroke();ctx.fillStyle=color;ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(label,px,py+.5)}
 for(const [p,label,color] of [[SPAWN_GARAGE,'S','#32e7ff'],[MEET,'P','#72def4'],[FUEL,'G','#7de6a8'],[MARKET,'M','#ffb86b']])if(p)marker(p.x,p.z,label,color);
 if(mode==='free')for(const l of LANDMARKS){const d=DISTRICTS.find(d=>d.id===l.id);const [x,y]=project(l.x,l.z);if(!d||!visible(x,y))continue;ctx.strokeStyle=d.color;ctx.fillStyle=cityVisited.has(d.id)?d.color:'#142126';ctx.lineWidth=1.8;ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+5,y);ctx.lineTo(x,y+5);ctx.lineTo(x-5,y);ctx.closePath();ctx.fill();ctx.stroke()}
 if(activitiesAvailable()){for(const e of ACTIVITIES){const [x,z]=e.points[0];marker(x,z,e.icon,e.color)}const target=activityTarget(activityRun);if(target){const p=edgeProject(...project(...target),w,h,23);ctx.save();ctx.translate(p.x,p.y);ctx.strokeStyle=activityRun.event.color;ctx.fillStyle=activityRun.event.color;ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,13,0,TAU);ctx.stroke();if(p.offscreen){ctx.rotate(p.angle);ctx.beginPath();ctx.moveTo(9,0);ctx.lineTo(-5,-5);ctx.lineTo(-5,5);ctx.closePath();ctx.fill()}else{ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(activityRun.event.icon,0,0)}ctx.restore()}}
 if(radarState.overview){ctx.font='bold 11px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';for(const c of CITIES){const [x,y]=project(c.x,c.z===0?-164:-516);ctx.fillStyle='#e2edf0';ctx.fillText(c.name.replace(' City','').toUpperCase(),x,y)}}
 if(race&&!race.finished){
  const next=route[race.idx],p=edgeProject(...project(next.x,next.y),w,h,22);ctx.strokeStyle='#ff56b2';ctx.fillStyle='#ff56b2';ctx.lineWidth=2;
  if(p.offscreen){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.angle);ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(-5,-5);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.restore()}
  else{ctx.save();ctx.globalAlpha=.22;ctx.beginPath();ctx.arc(p.x,p.y,checkpointRadius(route,race.idx)*v.scale,0,TAU);ctx.fill();ctx.globalAlpha=.9;ctx.stroke();ctx.restore();ctx.beginPath();ctx.arc(p.x,p.y,4,0,TAU);ctx.fill()}
  if(!onlineRun)for(const b of bots){const [x,y]=project(b.p.x,b.p.y);if(visible(x,y)){ctx.fillStyle='#ff70b8';ctx.beginPath();ctx.arc(x,y,3.8,0,TAU);ctx.fill()}}
 }
 if(onlineRun){const network=lobby.view();for(const p of network.players){if(p.id===network.localId||!p.state?.driving)continue;const remote=remoteCars.get(p.id),s=p.state,edge=edgeProject(...project(remote?.p.x??s.x,remote?.p.y??s.z),w,h,23),color=activeImpostor(network)?.it===p.id?'#ff5365':onlineColors.get(p.id)||'#ffcb73';
   ctx.save();ctx.translate(edge.x,edge.y);ctx.rotate(edge.offscreen?edge.angle+Math.PI/2:markerAngle(remote?.h??s.h,v.angle));ctx.fillStyle='#0c1724';ctx.strokeStyle=color;ctx.lineWidth=2;ctx.shadowColor=color;ctx.shadowBlur=5;ctx.beginPath();ctx.arc(0,0,8,0,TAU);ctx.fill();ctx.stroke();ctx.shadowBlur=0;ctx.fillStyle=color;ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(4,-5);ctx.lineTo(-4,-5);ctx.closePath();ctx.fill();ctx.beginPath();ctx.roundRect(-3,-4,6,9,2);ctx.fill();ctx.fillStyle='#e7f7ff';ctx.fillRect(-2,-2,4,2);ctx.restore();
   if(p.id===trackedPlayer){ctx.strokeStyle=color;ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(edge.x,edge.y,14,0,TAU);ctx.stroke()}
   if(radarState.overview&&!edge.offscreen){ctx.font='bold 10px sans-serif';ctx.textAlign='center';ctx.textBaseline='top';ctx.strokeStyle='#101822';ctx.lineWidth=3;ctx.strokeText(p.name.slice(0,14),edge.x,edge.y+9);ctx.fillStyle=color;ctx.fillText(p.name.slice(0,14),edge.x,edge.y+9)}
  }}
 // Keep the compass on the radar edge and the vehicle marker crisp at all zoom levels.
 const north=edgeProject(v.cx+Math.sin(v.angle)*10000,v.cy-Math.cos(v.angle)*10000,w,h,14);
 ctx.fillStyle='#d5e8ed';ctx.font='bold 12px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('N',north.x,north.y);
 const [x,y]=project(pos.x,pos.y);ctx.save();ctx.translate(x,y);if(!radarState.overview){ctx.strokeStyle='#32e7ff88';ctx.lineWidth=1.8;ctx.beginPath();ctx.arc(0,0,15,0,TAU);ctx.stroke()}ctx.rotate(radarState.overview?Math.PI-heading:0);ctx.shadowColor='#36e9ff';ctx.shadowBlur=6;ctx.fillStyle='#fff';ctx.strokeStyle='#102239';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,-13);ctx.lineTo(8,9);ctx.lineTo(0,5);ctx.lineTo(-8,9);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();ctx.restore();
 $('mapscale').textContent=radarState.overview?'REGION':'VIEW · '+Math.round(w/v.scale/10)*10+' M';
 if(testingMode){radarCanvas.dataset.playerX=x.toFixed(2);radarCanvas.dataset.playerY=y.toFixed(2);radarCanvas.dataset.scale=v.scale.toFixed(4);radarCanvas.dataset.worldX=pos.x.toFixed(2);radarCanvas.dataset.worldZ=pos.y.toFixed(2)}
}
function hud(){const speed=vel.length()*3.6;syncMobileFocus(speed);paintActivityHud();$('hud').classList.toggle('is-drifting',driftChain>0);
 if(race&&!race.finished&&race.count<=0){$('objective').textContent='Checkpoint '+race.idx+' / '+(route.length-1);$('raceinfo').textContent='P'+race.place+' / '+(onlineRun?onlineRaceState?.entries.length||1:4)+' · '+format(race.elapsed)}
 const district=districtAt(pos.x,pos.y),city=cityAt(pos.x,pos.y),bridge=bridgeAt(pos.x,pos.y),location=bridge?bridge.name:city?.name||RIVER.name;
 const mapLocation=bridge?bridge.name:district?.name||location;if(mapLocation!==lastDistrict){lastDistrict=mapLocation;$('districtname').textContent=mapLocation.toUpperCase()}
 if(mode==='free'){
  const found=discoverStreet(pos.x,pos.y,cityVisited);
  if(found){discoveryMessage='DISCOVERED · '+found.name;discoveryUntil=clock+4}
  $('objective').textContent=inSpawnGarage(pos.x,pos.y)?'EDGY SPAWN GARAGE':location;
  $('raceinfo').textContent=onlineRun?'LOBBY '+lobby.view().code+' · '+lobby.view().players.length+'/4 DRIVERS · '+'RELAY':clock<discoveryUntil?discoveryMessage:(bridge?RIVER.name:district.name)+' · '+cityVisited.size+'/'+DISTRICTS.length+' landmarks · E for activities';
 }
 const score=$('driftscore');if(score)score.textContent=driftChain>0?'DRIFT +'+Math.floor(driftChain):'DRIFT SCORE · '+driftTotal;
 const nav=$('nav');if(nav){const target=activitiesAvailable()?activityTarget(activityRun):null,p=race&&!race.finished?route[race.idx]:target?new T.Vector2(...target):null;if(p){const d=p.clone().sub(pos),a=angle(heading,Math.atan2(d.x,d.y));nav.hidden=false;nav.querySelector('svg').style.transform='rotate('+(-a)+'rad)';nav.querySelector('span').textContent=Math.round(d.length())+' M';nav.querySelector('small').textContent=target?(activityRun.phase==='approach'?'ACTIVITY START':activityRun.event.type==='drift'?'DRIFT ZONE':'NEXT GATE'):'NEXT CHECKPOINT'}else nav.hidden=true}
 $('hud').classList.toggle('boosting',boosting);$('hud').classList.toggle('impact',impact>.22);
drawMap()}
// Instruments have their own display clock, independent from radar and render throttling.
let gaugeLast=0,gaugeSpeed=0,gaugeRPM=900,gaugeNitro=100;const gaugeNodes={speed:$('speed'),gear:$('gear'),tach:$('tachlive'),needle:$('tachneedle'),arc:$('nitroarc'),nitro:$('nitro'),nitrotext:$('nitrotext'),rpm:$('rpm'),rpmvalue:$('rpmvalue')};
function gaugeStep(value,target,dt,rate){return value+(target-value)*(1-Math.exp(-Math.max(0,dt)*rate))}
function paintInstruments(now){const targetSpeed=vel.length()*3.6,dt=Math.min(.10,Math.max(0,(now-gaugeLast)/1000));gaugeLast=now;if(!gaugeReady){gaugeSpeed=targetSpeed;gaugeRPM=engineRPM;gaugeNitro=nitro;gaugeReady=true}else{gaugeSpeed=gaugeStep(gaugeSpeed,targetSpeed,dt,22);gaugeRPM=gaugeStep(gaugeRPM,engineRPM,dt,28);gaugeNitro=gaugeStep(gaugeNitro,nitro,dt,22)}if(targetSpeed<.25&&gaugeSpeed<.5)gaugeSpeed=0;const fraction=clamp(gaugeRPM/8000,0,1),n=gaugeNodes;const speedText=String(Math.round(gaugeSpeed)).padStart(3,'0'),gearText=String(gear<0?'R':targetSpeed<1&&!throttleNow?'N':gear),nitroText=Math.round(gaugeNitro)+'%',rpmText=String(Math.round(gaugeRPM/100)*100);if(n.speed.textContent!==speedText)n.speed.textContent=speedText;if(n.gear.textContent!==gearText)n.gear.textContent=gearText;n.tach.style.strokeDasharray=(fraction*100).toFixed(2)+' 100';n.needle.setAttribute('transform','rotate('+(-135+fraction*270).toFixed(2)+' 100 100)');n.arc.style.strokeDasharray=clamp(gaugeNitro,0,100).toFixed(2)+' 100';if(n.nitrotext.textContent!==nitroText)n.nitrotext.textContent=nitroText;if(n.rpmvalue.textContent!==rpmText)n.rpmvalue.textContent=rpmText;n.nitro.style.width=nitroText;n.rpm.style.width=(fraction*100).toFixed(2)+'%';}
function clearDrivePointers(){driveOrbit.drag=null;driveOrbit.pointers.clear();driveOrbit.pinch=0}
function resetDriveOrbit(){driveOrbit.yaw=0;driveOrbit.pitch=0;driveOrbit.zoom=1;driveOrbit.lastMove=-Infinity;clearDrivePointers()}
function selectCamera(n){view=clamp(Math.trunc(Number(n)||0),0,3);resetDriveOrbit();cameraReady=false;updateCameraButton();$('menucamera').value=String(view);try{localStorage.setItem('edgy-camera',String(view))}catch{}}
function updateCameraButton(){const name=['CLOSE','CHASE','HIGH','HOOD'][view];$('cameraname').textContent=name;$('camera').title='Camera: '+name+' · C to cycle';$('camera').setAttribute('aria-label','Camera: '+name+'; cycle view')}
function cycleCamera(){selectCamera((view+1)%4)}
$('menucamera').onchange=e=>selectCamera(e.target.value);try{selectCamera(localStorage.getItem('edgy-camera')||0)}catch{selectCamera(0)}
const canvas=renderer.domElement;
function drivePinchDistance(){const [a,b]=driveOrbit.pointers.values();return a&&b?Math.hypot(a.x-b.x,a.y-b.y):0}
canvas.addEventListener('pointerdown',e=>{
 if(!running||view===3||(e.button!==0&&e.button!==2)||driveOrbit.pointers.size>=2)return;
 e.preventDefault();driveOrbit.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(driveOrbit.pointers.size===2){driveOrbit.drag=null;driveOrbit.pinch=drivePinchDistance()}
 else driveOrbit.drag={id:e.pointerId,x:e.clientX,y:e.clientY};
 canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(!running||!driveOrbit.pointers.has(e.pointerId))return;
 driveOrbit.pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
 if(driveOrbit.pointers.size===2){
  const distance=drivePinchDistance();if(driveOrbit.pinch>4&&distance>4)driveOrbit.zoom=clamp(driveOrbit.zoom*driveOrbit.pinch/distance,.78,1.8);
  driveOrbit.pinch=distance;return;
 }
 const d=driveOrbit.drag;if(!d||d.id!==e.pointerId)return;
 driveOrbit.lastMove=performance.now();driveOrbit.yaw-=(e.clientX-d.x)*.009;
 driveOrbit.yaw=Math.atan2(Math.sin(driveOrbit.yaw),Math.cos(driveOrbit.yaw));
 driveOrbit.pitch=clamp(driveOrbit.pitch+(e.clientY-d.y)*.005,-.12,.75);d.x=e.clientX;d.y=e.clientY;
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
 if(!driveOrbit.pointers.delete(e.pointerId))return;
 driveOrbit.pinch=0;const [remaining]=driveOrbit.pointers.entries();
 driveOrbit.drag=remaining?{id:remaining[0],...remaining[1]}:null;
});
canvas.addEventListener('dblclick',()=>{if(running)resetDriveOrbit()});
canvas.addEventListener('contextmenu',e=>{if(running)e.preventDefault()});
canvas.addEventListener('wheel',e=>{if(!running||view===3)return;e.preventDefault();const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);driveOrbit.zoom=clamp(driveOrbit.zoom*Math.exp(clamp(delta,-400,400)*.001),.78,1.8)},{passive:false});
addEventListener('blur',clearDrivePointers);
function cam(dt){
 recenterOrbit(driveOrbit,performance.now(),dt);
 const p=player.g.position,preset=cameraPreset(view),visualHeading=player.g.rotation.y,f=new T.Vector3(Math.sin(visualHeading),0,Math.cos(visualHeading));
 if(lastCameraView!==view){lastCameraView=view;cameraReady=false;cameraClearance=1}
 if(view===3){const dest=p.clone().addScaledVector(f,-preset.distance);dest.y=p.y+preset.height;camera.position.copy(dest);camera.lookAt(p.clone().addScaledVector(f,preset.look).add(new T.Vector3(0,1.5,0)))}
 else{
  const yaw=visualHeading+driveOrbit.yaw,dist=Math.max(player.dimensions.length*.92,(preset.distance+Math.min(1.7,vel.length()*.019))*driveOrbit.zoom);
  const off=orbitOffset(yaw,driveOrbit.pitch,dist,preset.height);
  const look=cameraLook.copy(p).addScaledVector(f,preset.look*Math.max(0,Math.cos(driveOrbit.yaw)));look.y+=.66;
  // Follow car translation exactly; smooth only relative orbit offset.
  cameraTargetOffset.set(off.x,off.y,off.z);
  if(!cameraReady){cameraOffset.copy(cameraTargetOffset);cameraReady=true}else cameraOffset.lerp(cameraTargetOffset,1-Math.exp(-dt*(driveOrbit.pointers.size?18:12)));
  const dest=camera.position.copy(p).add(cameraOffset);
  // Pull the orbit in if a building lies between the vehicle and camera.
  const delta=cameraDelta.copy(dest).sub(look);let limit=1;
  for(let t=.18;t<=1;t+=.08){const x=look.x+delta.x*t,z=look.z+delta.z*t,y=look.y+delta.y*t;
   if(y<surfaceHeight(x,z)+.4||y<surfaceHeight(x,z)+5&&collisionIndex.near(x,z,0).some(b=>b.kind!=='pole'&&Math.abs(x-b.x)<Math.max(.1,b.w-(b.margin||0))&&Math.abs(z-b.z)<Math.max(.1,b.d-(b.margin||0)))){limit=Math.max(.24,t-.08);break}}
  cameraClearance=limit<cameraClearance?limit:lerp(cameraClearance,limit,1-Math.exp(-dt*8));dest.copy(look).addScaledVector(delta,cameraClearance);dest.y=Math.max(dest.y,surfaceHeight(dest.x,dest.z)+.55);
  // Contract immediately on obstruction; extend smoothly when the road clears.
  camera.position.copy(dest);
  camera.position.y=Math.max(camera.position.y,surfaceHeight(camera.position.x,camera.position.z)+.55);camera.lookAt(look)
 }
 // Avoid high-frequency camera shake during collision recovery.
 const fov=lerp(camera.fov,preset.fov+clamp(vel.length()/70,0,1)*4+(boosting?3:0),1-Math.exp(-dt*5));if(Math.abs(fov-camera.fov)>.015){camera.fov=fov;camera.updateProjectionMatrix()}
 if(testingMode){$('testhud').dataset.cameraYaw=driveOrbit.yaw.toFixed(4);$('testhud').dataset.cameraZoom=driveOrbit.zoom.toFixed(4);$('testhud').dataset.cameraDistance=camera.position.distanceTo(p).toFixed(3)}
}

const previewEl=$('carpreview'),previewPointers=new Map();let pinchDistance=0;const orbit={yaw:.75,pitch:.20,distance:6.7,auto:false},targetOrbit={...orbit};let drag=null;
function resetOrbit(){Object.assign(targetOrbit,{yaw:.75,pitch:.20,distance:6.7,auto:false});$('autoorbit').setAttribute('aria-pressed','false')}
function manualOrbit(){targetOrbit.auto=false;$('autoorbit').setAttribute('aria-pressed','false')}
previewEl.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.button!==0)return;manualOrbit();previewPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(previewPointers.size===2){const [a,b]=[...previewPointers.values()];pinchDistance=Math.hypot(a.x-b.x,a.y-b.y);drag=null}else if(previewPointers.size===1){drag={id:e.pointerId,x:e.clientX,y:e.clientY}}previewEl.setPointerCapture(e.pointerId);previewEl.classList.add('dragging')});
previewEl.addEventListener('pointermove',e=>{if(!previewPointers.has(e.pointerId))return;previewPointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(previewPointers.size===2){const [a,b]=[...previewPointers.values()],d=Math.hypot(a.x-b.x,a.y-b.y);if(pinchDistance>1&&d>1)targetOrbit.distance=clamp(targetOrbit.distance*pinchDistance/d,4,12);pinchDistance=d;return}if(!drag||drag.id!==e.pointerId)return;targetOrbit.yaw-=(e.clientX-drag.x)*.009;targetOrbit.pitch=clamp(targetOrbit.pitch+(e.clientY-drag.y)*.007,.06,1.18);drag.x=e.clientX;drag.y=e.clientY});
for(const event of ['pointerup','pointercancel','lostpointercapture'])previewEl.addEventListener(event,e=>{previewPointers.delete(e.pointerId);pinchDistance=0;if(previewPointers.size===1){const [id,v]=[...previewPointers.entries()][0];drag={id,...v}}else{drag=null;if(!previewPointers.size)previewEl.classList.remove('dragging')}});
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
const importedCars=createExternalCars({capacity:isMobile?1:3,note:(state,meta)=>{
 $('previewmodel').textContent=state==='ready'?'3D VEHICLE':state==='loading'?'LOADING 3D MODEL':'MODEL UNAVAILABLE';
 $('modelload').hidden=state==='ready';$('modelload').classList.toggle('error',state==='error');
 $('loadmessage').textContent=state==='error'?'UNABLE TO LOAD VEHICLE':'LOADING VEHICLE';$('retrymodel').hidden=state!=='error';
 const info=$('modeldetails');info.textContent=state==='ready'&&meta?((meta.bytes/1e6).toFixed(2)+' MB · '+meta.triangles.toLocaleString('en-US')+' TRI · '+meta.meshes+' MESHES · '+meta.loadMs+' MS · NET '+meta.downloadMs+' / PARSE '+meta.parseMs+' / RIG '+meta.rigMs+' · '+(meta.paint?'PAINT READY':'FACTORY PAINT ONLY')+' · '+(meta.wheels===4?'4 WHEELS RIGGED':'STATIC WHEELS · RIG NOT VALIDATED')+(meta.duplicates?' · '+meta.duplicates+' DUPLICATES REMOVED':'')):state==='error'?(meta?.message||'Model unavailable'):'Preparing model…';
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
 enter(){running=false;player.beams.visible=false;garageOpen=true;keys.clear();clearTouch();checkpoint.visible=false;bots.forEach(b=>b.g.visible=false);reset();resetOrbit();syncStudio()},
 exit(){garageOpen=false;camera.clearViewOffset();syncStudio()},
 onModeChange(value){testingMode=value;race=null;checkpoint.visible=false;showBest();$('testhud').hidden=!value;vel.set(0,0)}
});
const carIds=new Set(CARS.map(c=>c.id));let onlineCarId=null;
const onlineSelect=$('lobbycar');for(const c of CARS){const opt=document.createElement('option');opt.value=c.id;opt.textContent=c.name;onlineSelect.append(opt)}
onlineSelect.onchange=()=>{onlineCarId=onlineVehicle(CARS,garage.state,onlineSelect.value).id;renderLobby(lobby.view())};
function onlineState(){const c=onlineVehicle(CARS,garage.state,onlineCarId);return {car:c.id,color:garage.state.owned[c.id]?.color??c.color,x:pos.x,z:pos.y,h:angle(0,heading),driving:running&&onlineRun}}
function renderLobby(v){
 renderMenuSession(v);
 $('lobbystatus').textContent=v.status;$('lobbyphase').textContent=v.connected?(v.role==='host'?'HOST · OPEN':'GUEST · CONNECTED'):v.role?(v.role==='guest'?'JOINING · ':'CREATING · ')+v.phase.toUpperCase():'OFFLINE';$('lobbycodeout').textContent=v.code||'—';$('lobbyplayers').replaceChildren();
 for(const p of v.players){const li=document.createElement('li');li.textContent=p.name+(p.id===v.localId?' · YOU':'')+(p.state?.driving?' · DRIVING':'');$('lobbyplayers').append(li)}
 $('lobbyinvite').disabled=!v.connected;$('connectionmode').textContent=v.connected?'WEBSOCKET RELAY · CONNECTED':v.role?'WEBSOCKET RELAY · CONNECTING':'WEBSOCKET RELAY · READY TO CONNECT';$('lobbycreate').disabled=!!v.role;$('lobbycreate').textContent=v.role==='host'?'HOSTING LOBBY':'CREATE LOBBY';$('lobbyjoin').textContent=v.role==='guest'&&!v.connected?'JOINING…':'JOIN';$('lobbyleave').textContent=v.role&&!v.connected?'CANCEL CONNECTION':'LEAVE LOBBY';$('lobbyjoin').disabled=!!v.role;$('lobbycopy').disabled=!v.connected;$('lobbyleave').disabled=!v.role;$('lobbydrive').disabled=!v.connected||startPending;
 const selected=onlineVehicle(CARS,garage.state,onlineCarId);onlineSelect.value=selected.id;$('lobbycarstatus').textContent=garage.state.owned[selected.id]?'YOUR CAR · OWNED':'FREE LOAN CAR · ONLINE ONLY';
 $('lobbydrive').textContent=v.connected?'ENTER ONLINE FREE ROAM':'CONNECT TO LOBBY FIRST';
 if(!v.connected){onlineRoom='';rosterKey='';previousRoster=[];onlineColors.clear();trackedPlayer=null;if(onlineRun){onlineRun=false;clearRemoteCars();hideOnlineHud();menu()}}
}
const invitation=new URLSearchParams(location.search);const invitedCode=invitation.get('room');if(invitedCode&&/^[A-HJ-NP-Z2-9]{8}$/.test(invitedCode))$('lobbyinput').value=invitedCode;
const chatHistory=[];let chatRoom='',menuRosterKey='',chatNotice='',pendingChat=null,chatTimer=null;
function paintChatFeed(){const el=$('chatfeed');el.replaceChildren();for(const m of chatHistory.slice(-5)){const line=document.createElement('div'),name=document.createElement('b'),body=document.createElement('span');name.textContent=m.name+': ';name.style.color=onlineColors.get(m.sender)||'#69e5ff';body.textContent=m.text;line.append(name,body);el.append(line)}el.hidden=!onlineRun||!running||!$('drivechat').hidden||!chatHistory.length}
function paintChat(){paintChatFeed();for(const id of ['menuchatlog','drivechatlog']){const el=$(id);el.replaceChildren();if(!chatHistory.length){const empty=document.createElement('small');empty.textContent='No messages yet.';el.append(empty)}for(const m of chatHistory){const line=document.createElement('div'),name=document.createElement('b'),body=document.createElement('span');name.textContent=m.name+': ';name.style.color=onlineColors.get(m.sender)||'#69e5ff';body.textContent=m.text;line.append(name,body);el.append(line)}el.scrollTop=el.scrollHeight}}
function receiveChat(m){if(chatHistory.some(x=>x.id===m.id))return;chatHistory.push(m);if(chatHistory.length>CHAT_HISTORY)chatHistory.shift();if(pendingChat&&m.sender===lobby.view().localId&&m.text===pendingChat.text){const input=pendingChat.input;if(input.value.trim()===pendingChat.raw.trim())input.value='';pendingChat=null;clearTimeout(chatTimer)}setChatNotice('');paintChat();syncChatControls(lobby.view());if(running&&onlineRun&&$('drivechat').hidden){$('drivechatbutton').textContent='CHAT · NEW';$('drivechatbutton').dataset.new='true'}}
function setChatNotice(s){chatNotice=s;for(const id of ['menuchatstatus','drivechatstatus'])$(id).textContent=s}
const lobby=createRelayLobby({cars:carIds,getState:onlineState,onChange:renderLobby,onChat:receiveChat,onChatError:m=>{pendingChat=null;clearTimeout(chatTimer);setChatNotice(m);syncChatControls(lobby.view())},onRaceError:m=>{$('racestatus').textContent=m},url:RELAY_URL});
function renderMenuSession(v){
 const room=v.connected?v.code:'';if(chatRoom!==room){chatRoom=room;chatHistory.length=0;chatNotice='';pendingChat=null;clearTimeout(chatTimer);paintChat()}
 const key=JSON.stringify([v.localId,v.players.map(p=>[p.id,p.name,p.state?.car,p.state?.driving])]);if(key!==menuRosterKey){menuRosterKey=key;const colors=playerColors(v.players),list=$('menuplayers');list.replaceChildren();for(const p of v.players){const row=document.createElement('div'),dot=document.createElement('i'),content=document.createElement('span'),name=document.createElement('b'),detail=document.createElement('small');row.className='menu-player';dot.style.background=colors.get(p.id)||'#69e5ff';name.textContent=p.name+(p.id===v.localId?' · YOU':'');detail.textContent=(p.state?.car?CARS.find(c=>c.id===p.state.car)?.name+' · ':'')+(p.state?.driving?'Driving':'In lobby / garage');content.append(name,detail);row.append(dot,content);list.append(row)}}
 $('menusessionstatus').textContent=v.connected?'CONNECTED · '+v.code:v.role?'CONNECTING…':'NOT CONNECTED';$('menuplayercount').textContent=v.players.length+'/4';$('menuempty').hidden=v.players.length>0;
 $('menureturn').hidden=!v.connected;$('menuleave').hidden=!v.connected;syncChatControls(v);
}
function syncChatControls(v){
 for(const id of ['menuchatinput','drivechatinput'])$(id).disabled=!v.connected;
 for(const id of ['menuchatsend','drivechatsend'])$(id).disabled=!v.connected||!!pendingChat;
 for(const id of ['menuchatstatus','drivechatstatus'])$(id).textContent=chatNotice||(!v.connected?'Join a private lobby to chat.':'Private lobby chat · Enter to send');
}
function openDriveChat(){if(!onlineRun)return;if(isMobile){setOnlinePanel(false);setRadarOverview(false)}$('drivechat').hidden=false;paintChatFeed();$('drivechatbutton').textContent='CHAT';delete $('drivechatbutton').dataset.new;keys.clear();clearTouch();$('drivechatinput').disabled=false;$('drivechatinput').focus({preventScroll:true})}
$('drivechatbutton').onclick=()=>{if($('drivechat').hidden)openDriveChat();else{$('drivechat').hidden=true;$('drivechatinput').blur();paintChatFeed()}};
$('drivechatclose').onclick=()=>{$('drivechat').hidden=true;$('drivechatinput').blur();paintChatFeed()};
$('menureturn').onclick=()=>{if(!startPending&&lobby.view().connected)start(false,true)};
$('menuleave').onclick=()=>lobby.leave();
for(const prefix of ['menu','drive']){
 const input=$(prefix+'chatinput'),form=$(prefix+'chatform');
 form.onsubmit=e=>{e.preventDefault();if(pendingChat)return;const raw=input.value,text=raw.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,180);if(!text)return;
  pendingChat={input,raw,text};if(!lobby.sendChat(raw)){pendingChat=null;setChatNotice('Message not sent · check connection or slow down.');syncChatControls(lobby.view());return}
  if(pendingChat){setChatNotice('Sending…');syncChatControls(lobby.view());chatTimer=setTimeout(()=>{pendingChat=null;setChatNotice('No reply from relay · message retained. Check server deployment.');syncChatControls(lobby.view())},5000)}
  input.focus({preventScroll:true});
 };
 input.onfocus=()=>{keys.clear();clearTouch()};input.addEventListener('keydown',e=>{if(e.code!=='Escape')e.stopPropagation()});input.addEventListener('keyup',e=>e.stopPropagation());
}
$('drivechatinput').addEventListener('keydown',e=>{if(e.code==='Escape'){e.preventDefault();$('drivechatclose').click()}});

function connectLobby(kind){if(lobby.view().role)return;if(kind==='host')lobby.host($('lobbynick').value);else lobby.join($('lobbynick').value,$('lobbyinput').value)}
function closeLobbyPanel(){$('lobby').hidden=true;$('menu').hidden=false}
$('lobbyopen').onclick=()=>{$('menu').hidden=true;$('lobby').hidden=false;renderLobby(lobby.view())};if(invitedCode){$('lobbyopen').click()}
$('lobbyback').onclick=closeLobbyPanel;
$('lobbycreate').onclick=()=>connectLobby('host');
$('lobbyjoin').onclick=()=>connectLobby('guest');
$('lobbyleave').onclick=()=>lobby.leave();
$('lobbycopy').onclick=async()=>{try{await navigator.clipboard.writeText(lobby.view().code);$('lobbystatus').textContent='Code copied'}catch{$('lobbystatus').textContent='Select and copy the code above'}};
$('lobbyinvite').onclick=async()=>{if(!lobby.view().connected)return;const u=new URL(location.pathname,location.origin);u.searchParams.set('room',lobby.view().code);try{await navigator.clipboard.writeText(u.href);$('lobbystatus').textContent='Invite link copied'}catch{$('lobbystatus').textContent=u.href}};
$('lobbydrive').onclick=()=>{if(!lobby.view().connected||startPending)return;closeLobbyPanel();start(false,true)};
function makeTag(){const tag=document.createElement('div');tag.className='player-tag';tag.hidden=true;const name=document.createElement('b'),distance=document.createElement('small');tag.append(name,distance);$('playertags').append(tag);return {tag,name,distance}}
function dropRemote(id){const remote=remoteCars.get(id);if(!remote)return;remote.loader.clear();scene.remove(remote.rig.g);remote.label.tag.remove();remoteCars.delete(id)}
function hideOnlineHud(){$('raceinvite').hidden=true;onlineRaceState=null;onlineRaceId='';lastRacePacket=null;race=null;checkpoint.visible=false;$('onlinerace').hidden=true;$('racestatus').textContent='';$('drivechatbutton').hidden=true;$('chatfeed').hidden=true;$('impostorhud').hidden=true;$('drivechat').hidden=true;$('drivechatinput').blur();paintChatFeed();$('drivechatbutton').textContent='CHAT · T';delete $('drivechatbutton').dataset.new;$('onlinepanel').hidden=true;$('playertags').hidden=true;$('onlinetoasts').hidden=true;$('friendnav').hidden=true;for(const row of sessionRows.values())row.el.remove();sessionRows.clear();$('onlinetoasts').replaceChildren();trackedPlayer=null}
function toastPlayer(p){const el=document.createElement('div');el.className='online-toast';el.textContent=p.name+(p.joined?' joined the session':' left the session');$('onlinetoasts').append(el);while($('onlinetoasts').children.length>3)$('onlinetoasts').firstElementChild.remove();setTimeout(()=>el.remove(),4000)}
function refreshOnlineHud(v,force=false){
 const key=JSON.stringify(v.players.map(p=>p.id));
 if(onlineRoom!==v.code){onlineRoom=v.code;rosterKey='';previousRoster=[];trackedPlayer=null}
 if(key!==rosterKey){if(rosterKey&&onlineRun)for(const p of rosterChanges(previousRoster,v.players,v.localId))toastPlayer(p);previousRoster=v.players;rosterKey=key;onlineColors.clear();for(const [id,color] of playerColors(v.players))onlineColors.set(id,color)}
 if(!onlineRun)return;
 const now=performance.now();if(!force&&now-lastSessionPaint<250)return;lastSessionPaint=now;
 $('onlinecount').textContent=v.players.length+'/4';const wanted=new Set();
 for(const p of v.players){if(p.id===v.localId)continue;wanted.add(p.id);let row=sessionRows.get(p.id);
  if(!row){const el=document.createElement('button');el.className='online-player';el.type='button';const dot=document.createElement('i'),content=document.createElement('span'),name=document.createElement('b'),detail=document.createElement('small'),distance=document.createElement('strong');content.append(name,detail);el.append(dot,content,distance);el.onclick=()=>{if(!lobby.view().players.some(q=>q.id===p.id&&q.state?.driving))return;trackedPlayer=trackedPlayer===p.id?null:p.id;refreshOnlineHud(lobby.view(),true)};$('onlineplayers').append(el);row={el,dot,name,detail,distance};sessionRows.set(p.id,row)}
  const s=p.state,driving=!!s?.driving,car=s?CARS.find(c=>c.id===s.car)?.name:'',city=driving?(bridgeAt(s.x,s.z)?.name||cityAt(s.x,s.z)?.name||RIVER.name):'In lobby / garage';
  row.dot.style.background=onlineColors.get(p.id)||'#ffcb73';row.name.textContent=p.name;row.detail.textContent=[car,city].filter(Boolean).join(' · ');row.distance.textContent=driving?distanceLabel(Math.hypot(s.x-pos.x,s.z-pos.y)):'—';row.el.disabled=!driving;row.el.classList.toggle('tracked',trackedPlayer===p.id);row.el.setAttribute('aria-pressed',String(trackedPlayer===p.id));
 }
 for(const [id,row] of sessionRows)if(!wanted.has(id)){row.el.remove();sessionRows.delete(id)}
 if(trackedPlayer&&!v.players.some(p=>p.id===trackedPlayer&&p.state?.driving))trackedPlayer=null;
 $('onlineempty').hidden=wanted.size>0;
}
function updateFriendNav(){const nav=$('friendnav'),p=trackedPlayer&&lobby.view().players.find(p=>p.id===trackedPlayer);if(!onlineRun||onlineRaceState||!p?.state?.driving){nav.hidden=true;return}const dx=p.state.x-pos.x,dz=p.state.z-pos.y;nav.hidden=false;nav.style.setProperty('--player-color',onlineColors.get(p.id)||'#ffcb73');nav.querySelector('svg').style.transform='rotate('+(-angle(heading,Math.atan2(dx,dz)))+'rad)';$('friendname').textContent=p.name;$('frienddistance').textContent=distanceLabel(Math.hypot(dx,dz))}
function updatePlayerTags(){
 if(!onlineRun)return;const w=innerWidth,h=innerHeight;for(const [id,r] of remoteCars){const g=r.rig.g,dist=Math.hypot(r.p.x-pos.x,r.p.y-pos.y);tagPoint.set(g.position.x,g.position.y+(r.rig.dimensions.height||1.5)+.48,g.position.z);tagCameraPoint.copy(tagPoint).applyMatrix4(camera.matrixWorldInverse);tagPoint.project(camera);const visible=tagCameraPoint.z<0&&canShowTag(tagPoint,dist,g.visible);
  r.label.tag.hidden=!visible;if(!visible)continue;r.label.tag.style.transform='translate3d('+Math.round((tagPoint.x*.5+.5)*w)+'px,'+Math.round((.5-tagPoint.y*.5)*h)+'px,0) translate(-50%,-100%)';r.label.tag.style.setProperty('--player-color',activeImpostor(lobby.view())?.it===id?'#ff5365':onlineColors.get(id)||'#ffcb73');const text=(activeImpostor(lobby.view())?.it===id?'IMPOSTOR · ':'')+distanceLabel(dist);if(r.label.distance.textContent!==text)r.label.distance.textContent=text;
 }
}
$('onlinepaneltoggle').onclick=()=>{const open=$('onlinepaneltoggle').getAttribute('aria-expanded')!=='true';setOnlinePanel(open);if(isMobile&&open)setRadarOverview(false)};
if(isMobile){const labels={centre:'SANTA MARTA',cavalum:'CAVALUM SPRINT',impostor:'IMPOSTOR'};for(const opt of $('racecourse').options)opt.textContent=labels[opt.value]||opt.textContent;}
function clearRemoteCars(){for(const id of remoteCars.keys())dropRemote(id);onlineContacts=[]}
function activeImpostor(v){return v.impostor&&v.impostor.phase!=='finished'&&v.impostor.entries.some(e=>e.id===v.localId&&!e.left)?v.impostor:null}
let impostorRound='',impostorTags=-1;
function syncImpostor(v){const g=v.impostor,el=$('impostorhud'),entry=g?.entries.find(e=>e.id===v.localId);el.hidden=!onlineRun||!entry||entry.left;if(el.hidden)return;const own=g.it===v.localId,who=v.players.find(p=>p.id===g.it)?.name||'Driver';const time=Math.ceil(g.remaining/1000);$('impostorrole').textContent=g.phase==='finished'?(g.winners.includes(v.localId)?'YOU WIN':'ROUND OVER'):g.phase==='countdown'?(own?'GET READY · YOU CHASE':'GET READY · ESCAPE'):own?'YOU ARE THE IMPOSTOR':'RUN FROM '+who.toUpperCase();$('impostortime').textContent=g.phase==='finished'?g.winners.map(id=>v.players.find(p=>p.id===id)?.name||'Driver').join(', ')+' · WINNER':Math.floor(time/60)+':'+String(time%60).padStart(2,'0')+' · '+(g.immune>0?'TAG COOLDOWN':'TAG LIVE');$('impostorscore').textContent=g.entries.map(e=>(v.players.find(p=>p.id===e.id)?.name||'Driver')+' '+Math.floor(e.spent/1000)+'s'+(e.left?' DNF':'')).join(' · ');el.classList.toggle('is-it',own&&g.phase!=='finished');if(impostorRound!==g.id){impostorRound=g.id;impostorTags=g.tags;race=null;onlineRaceState=null;checkpoint.visible=false;mode='free';$('mode').textContent='IMPOSTOR · FREE ROAM';$('countdown').textContent=''}else if(impostorTags!==g.tags){impostorTags=g.tags;spawnNotice(own?'You are the Impostor!':'Impostor: '+who)}if(g.phase==='countdown'){$('countdown').textContent=String(Math.max(1,time));$('racestatus').textContent='Impostor starting · '+time+'s'}else if(g.phase==='running'){$('countdown').textContent='';$('racestatus').textContent='IMPOSTOR LIVE · '+who}else{$('countdown').textContent='';$('mode').textContent='ONLINE FREE ROAM';$('racestatus').textContent='Impostor round finished'}}
function requestOnlineRace(){const v=lobby.view();if(!onlineRun)return;setOnlinePanel(true);if(isMobile)setRadarOverview(false);let reason='';if(!v.challenges)reason='Server update required · reconnect after Render deploy';else if($('racecourse').value==='impostor'&&!v.impostorEnabled)reason='Update relay to play Impostor';else if(v.impostor&&v.impostor.phase!=='finished')reason='Finish the Impostor round first';else if(v.invite)reason='A challenge is already pending';else if(v.race&&v.race.phase!=='finished')reason='Finish the current race first';else if(v.players.filter(p=>p.state?.driving).length<2)reason='At least 2 drivers must be inside the map';if(reason){$('racestatus').textContent=reason;return}if(!lobby.startRace($('racecourse').value))$('racestatus').textContent='Unable to send challenge';else $('racestatus').textContent='Sending challenge…'}
$('onlinerace').onclick=requestOnlineRace;$('racecourse').onchange=e=>e.target.blur();
$('raceaccept').onclick=()=>{if(lobby.answerRace(true))$('racestatus').textContent='Accepted · waiting for server…';else $('racestatus').textContent='Could not accept · reconnect and retry'};$('racedecline').onclick=()=>lobby.answerRace(false);$('racecancel').onclick=()=>lobby.cancelRace();
function renderRaceInvite(v){const invite=v.invite,entry=invite?.answers.find(a=>a.id===v.localId),panel=$('raceinvite');panel.hidden=!onlineRun||!entry;if(panel.hidden)return;const initiator=invite.creator===v.localId,who=v.players.find(p=>p.id===invite.creator)?.name||'Driver';if(initiator&&$('racestatus').textContent==='Sending challenge…')$('racestatus').textContent='Challenge sent · waiting for replies';$('raceinvitetitle').textContent=initiator?(invite.course==='impostor'?'YOUR IMPOSTOR CHALLENGE':'YOUR RACE CHALLENGE'):who+' challenges you';$('raceinvite').querySelector('.eyebrow').textContent=invite.course==='impostor'?'IMPOSTOR / INVITATION':'STREET RACE / INVITATION';$('raceinvitedetail').textContent=(invite.course==='impostor'?'IMPOSTOR · tag and escape · 2 min':courseFor(invite.course).name+' · '+(courseFor(invite.course).points.length-1)+' checkpoints')+' · '+Math.ceil(invite.remaining/1000)+'s';$('raceinviteprogress').textContent=invite.answers.map(a=>(v.players.find(p=>p.id===a.id)?.name||'Driver')+' · '+a.status.toUpperCase()).join(' / ');$('raceaccept').hidden=initiator||entry.status!=='pending';$('racedecline').hidden=initiator||entry.status!=='pending';$('racecancel').hidden=!initiator;}
function syncOnlineRace(v){
 syncImpostor(v);$('onlinerace').hidden=!onlineRun;$('onlinerace').disabled=false;$('racecourse').disabled=!!v.invite||!!v.race&&v.race.phase!=='finished'||!!v.impostor&&v.impostor.phase!=='finished'; $('onlinerace').title=!v.challenges?'Server update required':'Challenge players in this session';renderRaceInvite(v);if(activeImpostor(v))return;
 const net=v.race,entry=net?.entries.find(e=>e.id===v.localId);if(!net||!entry||!onlineRun||net===lastRacePacket)return;lastRacePacket=net;
 if(onlineRaceId!==net.id){if(net.phase!=='countdown')return;onlineRaceId=net.id;reset();const selected=courseFor(net.course);route=selected.points.map(([x,z])=>new T.Vector2(x,z));const g=gridPosition(entry.grid,net.course);pos.set(g.x,g.z);heading=g.h;fitCarGround(player,pos,heading);resetPresentation();acc=0;mode='online-race';race={idx:entry.idx,count:5,elapsed:0,finished:false,place:1};$('mode').textContent=selected.name.toUpperCase();$('objective').textContent='GET READY';$('raceinfo').textContent=(route.length-1)+' checkpoints · '+net.entries.length+' drivers';updateCheckpoint()}
 if(!race||onlineRaceId!==net.id)return;onlineRaceState=net;
 const changed=race.idx!==entry.idx;race.idx=entry.idx;race.elapsed=(entry.finish??net.elapsed)/1000;race.count=net.phase==='countdown'?Math.max(.001,net.remaining/1000):0;
 const sorted=[...net.entries].sort((a,b)=>(a.dnf-b.dnf)||((a.finish??Infinity)-(b.finish??Infinity))||b.idx-a.idx);race.place=sorted.findIndex(e=>e.id===v.localId)+1;
 if(net.phase==='countdown')$('countdown').textContent=String(Math.max(1,Math.ceil(race.count)));else $('countdown').textContent='';
 if(entry.finish!==null||entry.dnf||net.phase==='finished'){race.finished=true;checkpoint.visible=false;$('objective').textContent=entry.dnf||entry.finish===null?'RACE ENDED · DNF':'FINISH · P'+race.place;$('raceinfo').textContent=entry.finish!==null?format(entry.finish/1000)+' · ONLINE RESULT':'Return to free roam';$('racestatus').textContent=net.entries.map(e=>{const p=v.players.find(p=>p.id===e.id);return (p?.name||'Driver')+' '+(e.finish!==null?format(e.finish/1000):e.dnf?'DNF':e.idx+'/'+(route.length-1))}).join(' · ');if(net.phase==='finished')onlineRaceState=null}else if(changed)updateCheckpoint();
}
function updateOnline(dt){
 if(!onlineRun)return;const v=lobby.view();if(!v.connected)return;for(const [id] of remoteCars)if(!v.players.some(p=>p.id===id&&p.state?.driving))dropRemote(id);refreshOnlineHud(v);updateFriendNav();
 const wanted=new Set();
 for(const p of v.players){
  const s=p.state;if(p.id===v.localId||!s?.driving)continue;
  const dist=Math.hypot(s.x-pos.x,s.z-pos.y),existing=remoteCars.get(p.id);
  if(dist>(existing?170:130))continue;wanted.add(p.id);
  let remote=existing;
  if(!remote){const g=new T.Group(),body=new T.Group(),flames=new T.Group();g.add(body,flames);g.visible=false;scene.add(g);const rig={g,body,flames,wheels:[],dimensions:{length:4.5,width:1.8}};remote={rig,loader:createExternalCars({capacity:1}),p:new T.Vector2(s.x,s.z),h:s.h,car:null,color:null,label:makeTag()};remoteCars.set(p.id,remote)}
  if(remote.label.name.textContent!==p.name)remote.label.name.textContent=p.name;
  if(remote.car!==s.car){remote.car=s.car;remote.color=s.color;const c=CARS.find(c=>c.id===s.car);remote.loader.select(remote.rig,c,s.color)}
  else if(remote.color!==s.color){remote.color=s.color;remote.loader.recolor(s.color)}
  const oldX=remote.p.x,oldZ=remote.p.y,teleport=Math.hypot(s.x-oldX,s.z-oldZ)>45;if(teleport)remote.p.set(s.x,s.z);else{remote.p.x=lerp(oldX,s.x,1-Math.exp(-dt*12));remote.p.y=lerp(oldZ,s.z,1-Math.exp(-dt*12))}remote.vx=teleport?0:clamp((remote.p.x-oldX)/Math.max(dt,.008),-70,70);remote.vz=teleport?0:clamp((remote.p.y-oldZ)/Math.max(dt,.008),-70,70);
  remote.h+=angle(remote.h,s.h)*(1-Math.exp(-dt*12));fitCarGround(remote.rig,remote.p,remote.h);
  const travel=(remote.p.x-oldX)*Math.sin(remote.h)+(remote.p.y-oldZ)*Math.cos(remote.h);for(const w of remote.rig.wheels)w.spin.rotation.x=advanceSpin(w.spin.rotation.x,travel,w.radius);
 }
 for(const id of remoteCars.keys())if(!wanted.has(id))dropRemote(id);
 onlineContacts=[];for(const remote of remoteCars.values())if(Math.hypot(remote.p.x-pos.x,remote.p.y-pos.y)<20)onlineContacts.push({...carBox(remote.p.x,remote.p.y,remote.h,remote.rig.g.visible?remote.rig.dimensions:{length:5,width:2.3}),vx:remote.vx||0,vz:remote.vz||0});
}
function staticBlocked(x,z,h){const s=footprint(player.dimensions.length,player.dimensions.width);return footprintBlocked(x,z,h,s,worldBlocked,collisionIndex.near(x,z,s.offset+s.radius))}
function spawnOnline(){
 const v=lobby.view(),index=Number.isInteger(v.spawnSlot)?v.spawnSlot:v.players.findIndex(p=>p.id===v.localId);
 if(index<0||index>=SPAWN_SLOTS.length)return null;
 const others=v.players.filter(p=>p.id!==v.localId&&p.state?.driving).map(p=>carBox(p.state.x,p.state.z,p.state.h,{length:5.5,width:2.5}));
 return chooseSpawn([SPAWN_SLOTS[index]],player.dimensions,others,staticBlocked);
}
let spawnNoticeTimer;
function spawnNotice(message){const el=$('spawnnotice');el.textContent=message;el.hidden=false;clearTimeout(spawnNoticeTimer);spawnNoticeTimer=setTimeout(()=>{el.hidden=true},2600)}
function returnToSpawn(){
 if(!running)return;
 if(activeImpostor(lobby.view())){spawnNotice('Finish the Impostor round first.');return}
 if(onlineRaceState&&onlineRaceState.phase!=='finished'){spawnNotice('Finish the online race first.');return}
 if(!stoppedForSpawn(vel.length())||Math.abs(yawRate)>.1||held('KeyW','ArrowUp','KeyS','ArrowDown')){spawnNotice('Stop the car before returning to the garage.');return}
 const spawn=onlineRun?spawnOnline():SPAWN_SLOTS[0];
 if(!spawn){spawnNotice('Your garage bay is occupied. Try again.');return}
 clearActivity();race=null;onlineRaceState=null;checkpoint.visible=false;bots.forEach(b=>b.g.visible=false);mode='free';
 $('mode').textContent=onlineRun?'ONLINE FREE ROAM':'FREE ROAM';$('countdown').textContent='';
 keys.clear();clearTouch();reset(spawn);acc=0;spawnNotice('Returned to EDGY Spawn Garage.');
}
function recoverOnlineContact(){
 if(!onlineRun||!onlineContacts.length)return;
 const own=carBox(pos.x,pos.y,heading,player.dimensions);let impulse=null;for(const other of onlineContacts){const hit=carContact(own,other);if(hit){const kick=contactImpulse(hit,vel.x,vel.y,other.vx,other.vz);if(kick&&(!impulse||kick.strength>impulse.strength))impulse=kick}}const fix=recoverCar(own,onlineContacts,(x,z)=>staticBlocked(x,z,heading));
 if(fix.moved){pos.set(fix.x,fix.z);if(impulse){vel.set(impulse.vx,impulse.vz);impact=Math.max(impact,impulse.strength)}else vel.multiplyScalar(.75);lastSkid.clear();impact=Math.max(impact,.18);fitCarGround(player,pos,heading);poseReady=false}
}
function presentSafePose(t){
 presentPose(t);
 if(onlineRun&&onlineContacts.length&&!clearOfCars(carBox(player.g.position.x,player.g.position.z,player.g.rotation.y,player.dimensions),onlineContacts))applyPose(currentPose);
}
let lastLobbyPaint=0;setInterval(()=>{if(!$('lobby').hidden&&performance.now()-lastLobbyPaint>500){lastLobbyPaint=performance.now();renderLobby(lobby.view())}if(!running)lobby.tick();if(onlineRun)syncChatControls(lobby.view());if(!$('menu').hidden)renderMenuSession(lobby.view())},500);
addEventListener('pagehide',()=>lobby.leave());
reset();bots.forEach(b=>b.g.visible=false);
let prev=performance.now(),acc=0,frameCount=0,frameTime=0,nextDraw=null,lastInterval=0,lastHud=0,perfFrames=0,perfStart=prev,slowWindows=0,fastWindows=0;const fixed=1/120;
function frame(now){requestAnimationFrame(frame);if(document.hidden){prev=now;nextDraw=null;gaugeReady=false;return}if(running)paintInstruments(now);else gaugeReady=false;const loading=startPending||importedCars.loading;const interval=1000/(running?graphics.fps:loading?12:garageOpen?graphics.fps:24);if(interval!==lastInterval){nextDraw=null;lastInterval=interval}const gate=frameGate(now,nextDraw,interval);if(gate===null)return;nextDraw=gate;const realDt=Math.max(0,(now-prev)/1000),dt=clamp(realDt,0,.10);prev=now;clock+=dt;
 if(running){perfFrames++;if(now-perfStart>=2200){const fps=perfFrames*1000/(now-perfStart);slowWindows=fps<graphics.fps*.8?slowWindows+1:0;fastWindows=fps>=graphics.fps*.95?fastWindows+1:0;const ratio=quality==='auto'?(isMobile&&fastWindows>=3?Math.min(graphics.pixelRatio,Math.round((renderRatio+.1)*100)/100):resolutionStep(renderRatio,graphics,fps,slowWindows)):renderRatio;if(ratio!==renderRatio){renderRatio=ratio;renderer.setPixelRatio(ratio);slowWindows=fastWindows=0}if(isMobile&&quality==='auto')cityArt.setLow(slowWindows>=2||renderRatio<graphics.pixelRatio-.15);perfStart=now;perfFrames=0}}else{perfStart=now;perfFrames=0;slowWindows=fastWindows=0}
 if(testingMode){frameCount++;frameTime+=realDt;if(frameTime>=.6){const fps=Math.round(frameCount/frameTime)+' FPS';$('testfps').textContent=fps;$('testhud').textContent='TEST RUN · CAREER NOT SAVED · '+fps;frameCount=0;frameTime=0}}else{frameCount=0;frameTime=0}
 if(running){if(onlineRun){syncOnlineRace(lobby.view());updateOnline(dt);recoverOnlineContact()}if(!poseReady){capturePose(previousPose);capturePose(currentPose);poseReady=true}if(onlineRun&&activeImpostor(lobby.view())?.phase==='countdown'){vel.set(0,0);acc=0}else if(race&&race.count>0){if(!onlineRun){race.count=Math.max(0,race.count-dt);$('countdown').textContent=race.count>0?Math.ceil(race.count):'GO!'}}else{if(race&&race.elapsed>.65)$('countdown').textContent='';acc+=dt;while(acc>=fixed){const swap=previousPose;previousPose=currentPose;currentPose=swap;drive(fixed);advanceRace(fixed);advanceActivity(fixed);capturePose(currentPose);acc-=fixed}}presentSafePose(clamp(acc/fixed,0,1));cam(dt);if(now-lastHud>= (graphics.low?70:50)){hud();lastHud=now;if(testingMode){$('testhud').dataset.surface=surfaceGrip.toFixed(2);$('testhud').dataset.suspension=player.wheels.map(w=>(w.suspension||0).toFixed(4)).join(',');$('testhud').dataset.wheels=String(player.wheels.length);$('testhud').dataset.spin=player.wheels.map(w=>w.spin.rotation.x.toFixed(5)).join(',');$('testhud').dataset.steer=player.wheels.map(w=>w.pivot.rotation.y.toFixed(5)).join(',')}}}else if(garageOpen){showroomCamera(dt)}else{const showcase=!isMobile&&!$('menu').hidden&&innerWidth>=760,mobileShow=isMobile&&!$('menu').hidden&&$('menu').dataset.mobileView==='play',portrait=innerHeight>innerWidth;const a=clock*.12,distance=showcase?8.8:mobileShow?portrait?10.5:9.5:11;camera.fov=showcase?55:mobileShow?60:67;if(showcase){const w=innerWidth,h=innerHeight;const targetX=Math.max(w*.65,Math.min(w*.75,Math.min(460,w*.48)+w*.29));camera.setViewOffset(w,h,w/2-targetX,0,w,h)}else if(mobileShow){const w=innerWidth,h=innerHeight;camera.setViewOffset(w,h,portrait?0:-w*.21,portrait?h*.10:-h*.04,w,h)}else camera.clearViewOffset();camera.updateProjectionMatrix();const ground=surfaceHeight(pos.x,pos.y);camera.position.set(pos.x+Math.cos(a)*distance,ground+(showcase?3.15:4.5),pos.y+Math.sin(a)*distance);camera.lookAt(pos.x,ground+.72,pos.y)}
 if(audio){const t=audio.ctx.currentTime;audio.gain.gain.setTargetAtTime(running&&soundOn?.045:0,t,.08);const rpm=engineRPM;audio.osc.frequency.setTargetAtTime(rpm/60*1.8,t,.055);audio.filter.frequency.setTargetAtTime(150+rpm*.17+(throttleNow?250:0),t,.08)}
 lobby.tick();renderer.render(scene,camera);updatePlayerTags();if(running&&poseReady)applyPose(currentPose)
}
requestAnimationFrame(frame);
let resizePending=false;function resize(){if(resizePending)return;resizePending=true;requestAnimationFrame(()=>{resizePending=false;camera.aspect=innerWidth/Math.max(1,innerHeight);camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)})}addEventListener('resize',resize);window.visualViewport?.addEventListener('resize',resize);
