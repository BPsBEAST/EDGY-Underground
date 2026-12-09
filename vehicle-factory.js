import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {VEHICLES} from './vehicle-presets.js';
const cube=new T.BoxGeometry(1,1,1);
const material=(color,extra={})=>new T.MeshStandardMaterial({color,...extra});
const mix=(a,b,t)=>a+(b-a)*t;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function box(parent,mat,w,h,d,x,y,z){const m=new T.Mesh(cube,mat);m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m}
// A closed sculpted shell with independent sections, rounded shoulders and wheel openings.
function shell(rings,mat){
 const p=[],indices=[],n=rings[0].length;
 for(const ring of rings)for(const v of ring)p.push(...v);
 for(let j=0;j<rings.length-1;j++)for(let k=0;k<n;k++){const a=j*n+k,b=j*n+(k+1)%n,c=b+n,d=a+n;indices.push(a,d,b,b,d,c)}
 for(let k=1;k<n-1;k++){indices.push(0,k,k+1);const o=(rings.length-1)*n;indices.push(o,o+k+1,o+k)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(indices);geo.computeVertexNormals();return new T.Mesh(geo,mat)
}
function interpolate(keys,z){for(let i=1;i<keys.length;i++)if(z<=keys[i][0]){const a=keys[i-1],b=keys[i],t=clamp((z-a[0])/(b[0]-a[0]),0,1);return a.slice(1).map((v,j)=>mix(v,b[j+1],t))}return keys.at(-1).slice(1)}
function bodyShell(c,paint){
 const l=c.length/2,w=c.width/2;
 const rounded=c.style==='supra',boxy=c.style==='silvia'||c.style==='r34';
 const keys=[[-l,w*c.ends[0],c.deck-.13],[-l+.18,w*.96,c.deck-.04],[c.axles[0],w,c.deck+.015],[-.65,w*.97,c.deck],[.35,w*.94,c.hood+.065],[c.axles[1],w,c.hood+.015],[l-.2,w*.95,c.hood-.05],[l,w*c.ends[1],c.hood-.14]];
 const zs=new Set(keys.map(k=>k[0]));
 for(const a of c.axles)for(let k=-8;k<=8;k++)zs.add(a+k*(c.wheel+.075)/8);
 for(let z=-l;z<l;z+=.13)zs.add(z);
 const rings=[...zs].filter(z=>z>=-l&&z<=l).sort((a,b)=>a-b).map(z=>{
  const [ww,top]=interpolate(keys,z);
  let edge=.24;for(const a of c.axles){const r=c.wheel+.065,d=Math.abs(z-a);if(d<r)edge=Math.max(edge,c.wheel+Math.sqrt(r*r-d*d))}
  const shoulder=boxy?.10:rounded?.19:.14,topWidth=boxy?.87:rounded?.76:.81;
  // Wheel opening lifts only the outside edge, leaving the central chassis intact.
  return [[-ww*.58,.23,z],[-ww*.88,edge,z],[-ww,Math.max(edge+.015,top-shoulder-.06),z],[-ww*.98,Math.max(edge+.025,top-shoulder),z],[-ww*topWidth,Math.max(edge+.035,top),z],[-ww*.35,Math.max(edge+.04,top+.018),z],[ww*.35,Math.max(edge+.04,top+.018),z],[ww*topWidth,Math.max(edge+.035,top),z],[ww*.98,Math.max(edge+.025,top-shoulder),z],[ww,Math.max(edge+.015,top-shoulder-.06),z],[ww*.88,edge,z],[ww*.58,.23,z]]
 });
 return shell(rings,paint)
}
function cabin(c,glass,paint,body){
 const [back,rb,rf,front]=c.cabin,w=c.width/2;
 const b=c.deck-.02,f=c.hood+.035,r=c.roof;
 const keys=[[back,w*.74,b,b+.035],[rb-.12,w*.80,mix(b,f,.30),r-.09],[rb,w*c.roofWidth,mix(b,f,.35),r],[rf,w*c.roofWidth,mix(b,f,.65),r],[rf+.13,w*.78,mix(b,f,.72),r-.075],[front,w*.76,f,f+.035]];
 const rings=keys.map(([z,width,base,top])=>[[-w*.78,base,z],[-width,top-.045,z],[-width*.90,top,z],[width*.90,top,z],[width,top-.045,z],[w*.78,base,z]]);
 body.add(shell(rings,glass));
 const roofRings=keys.slice(2,4).map(([z,width,base,top])=>[[-width*.91,top-.024,z],[-width*.88,top+.012,z],[width*.88,top+.012,z],[width*.91,top-.024,z]]);
 body.add(shell(roofRings,paint));
 for(const side of [-1,1]){
  const pillar=box(body,paint,.043,r-(b+f)/2,.072,side*w*.73,(r+(b+f)/2)/2,rb+.13);pillar.rotation.x=-.13;
  box(body,paint,.13,.095,.23,side*w*.99,f+.12,front-.08);
  box(body,paint,.10,.08,.14,side*w*.83,f+.08,front-.02);
 }
}
// Flat and convex fascia shapes, layered with separate lenses and dark insets.
function plate(parent,mat,points,z){const sh=new T.Shape();points.forEach(([x,y],i)=>i?sh.lineTo(x,y):sh.moveTo(x,y));sh.closePath();const m=new T.Mesh(new T.ShapeGeometry(sh),mat);m.position.z=z;parent.add(m);return m}
function rect(parent,mat,x,y,w,h,z){return plate(parent,mat,[[x-w/2,y-h/2],[x+w/2,y-h/2],[x+w/2,y+h/2],[x-w/2,y+h/2]],z)}
function oval(parent,mat,x,y,rx,ry,z){const m=new T.Mesh(new T.CircleGeometry(1,24),mat);m.scale.set(rx,ry,1);m.position.set(x,y,z);parent.add(m);return m}
function mirrorPoly(points,s){return points.map(([x,y])=>[x*s,y])}
function fascia(c,body,m){
 const {paint,dark,head,tail,amber,chrome,glass}=m,L=c.length/2,w=c.width/2,front=L+.008,rear=-L-.008,hy=c.hood-.17,ry=c.deck-.19;
 const inlet=(x,y,a,b)=>rect(body,dark,x,y,a,b,front+.011);
 const lamp=(s,points)=>plate(body,head,mirrorPoly(points,s),front+.025);
 const backLamp=(x,y,rx,yy)=>{oval(body,dark,x,y,rx+.017,yy+.017,rear-.018);oval(body,tail,x,y,rx,yy,rear-.025)};
 if(c.style==='silvia'){
  for(const s of [-1,1]){lamp(s,[[.25,hy-.045],[.69,hy-.045],[.73,hy+.075],[.26,hy+.085]]);rect(body,amber,s*.64,.43,.18,.065,front+.027);rect(body,dark,s*.48,ry,.56,.17,rear-.014);rect(body,tail,s*.48,ry+.02,.53,.105,rear-.025);rect(body,amber,s*.65,ry-.055,.17,.045,rear-.028)}
  inlet(0,hy+.014,.42,.09);inlet(0,.42,1.14,.16);rect(body,dark,0,ry,.37,.14,rear-.020);
 }else if(c.style==='e46'){
  for(const s of [-1,1]){
   const poly=[[.24,hy-.06],[.72,hy-.05],[.79,hy+.08],[.65,hy+.13],[.28,hy+.11]];
   plate(body,dark,mirrorPoly(poly,s),front+.018);
   for(const x of [.40,.61]){oval(body,chrome,s*x,hy+.027,.104,.082,front+.023);oval(body,head,s*x,hy+.027,.075,.062,front+.032)}
   oval(body,chrome,s*.116,hy+.035,.105,.106,front+.022);oval(body,dark,s*.116,hy+.035,.082,.084,front+.028);
   for(let i=-2;i<=2;i++)rect(body,chrome,s*.116+i*.025,hy+.035,.009,.125,front+.033);
   oval(body,dark,s*.60,.41,.13,.083,front+.016);oval(body,head,s*.60,.41,.045,.045,front+.026);
   plate(body,tail,mirrorPoly([[.32,ry-.065],[.72,ry-.05],[.76,ry+.08],[.32,ry+.095]],s),rear-.024);rect(body,head,s*.50,ry-.04,.32,.034,rear-.031)
  }
  plate(body,dark,[[-.40,.33],[.40,.33],[.49,.53],[-.49,.53]],front+.015);
 }else if(c.style==='r34'){
  for(const s of [-1,1]){
   lamp(s,[[.27,hy-.065],[.78,hy-.045],[.80,hy+.10],[.27,hy+.105]]);
   oval(body,glass,s*.42,hy+.01,.065,.058,front+.032);oval(body,glass,s*.63,hy+.01,.056,.055,front+.032);
   inlet(s*.65,.43,.29,.19);backLamp(s*.66,ry,.141,.135);backLamp(s*.35,ry,.105,.103);
  }
  inlet(0,hy+.018,.46,.115);inlet(0,.43,.86,.23);
  for(let i=0;i<5;i++)rect(body,chrome,0,.36+i*.035,.75,.008,front+.024);
 }else if(c.style==='supra'){
  for(const s of [-1,1]){
   const pts=[[.25,hy-.02],[.37,hy-.075],[.68,hy-.035],[.73,hy+.035],[.65,hy+.125],[.36,hy+.13]];
   plate(body,glass,mirrorPoly(pts,s),front+.016);
   for(const x of [.39,.53,.64])oval(body,head,s*x,hy+.025,.052,.059,front+.029);
   oval(body,dark,s*.63,.42,.15,.13,front+.012);
   oval(body,dark,s*.48,ry,.35,.133,rear-.017);
   for(let i=0;i<3;i++)oval(body,i===2?amber:tail,s*(.29+i*.18),ry,.071,.081,rear-.031);
  }
  plate(body,dark,[[-.41,.30],[.41,.30],[.49,.44],[.39,.54],[-.39,.54],[-.49,.44]],front+.019)
 }else{
  for(const s of [-1,1]){lamp(s,[[.26,hy-.045],[.71,hy-.035],[.72,hy+.08],[.27,hy+.09]]);rect(body,tail,s*.49,ry,.48,.13,rear-.021)}inlet(0,.42,.97,.19)
 }
 rect(body,chrome,0,.45,.28,.105,rear-.037);rect(body,dark,0,.45,.24,.072,rear-.040);
 box(body,dark,w*1.72,.07,.17,0,.24,L-.04);
 box(body,dark,w*1.65,.075,.18,0,.24,-L+.04);
}
function wheelAssembly(g,c,m,x,z){
 const pivot=new T.Group();pivot.position.set(x,c.wheel,z);g.add(pivot);const spin=new T.Group();pivot.add(spin);
 const cylinder=(r,d,mat,offset=0)=>{const a=new T.Mesh(new T.CylinderGeometry(r,r,d,32),mat);a.rotation.z=Math.PI/2;a.position.x=offset;spin.add(a);return a};
 cylinder(c.wheel,c.tire,m.rubber);const sign=Math.sign(x),outer=sign*(c.tire/2+.006);
 cylinder(c.wheel*.77,.028,m.chrome,outer);cylinder(c.wheel*.64,.033,m.dark,outer+sign*.012);cylinder(c.wheel*.38,.038,m.brake,outer+sign*.018);
 for(let i=0;i<c.spokes;i++){const a=i*Math.PI*2/c.spokes;const spoke=box(spin,m.chrome,.035,c.wheel*.51,c.spokes>6?.035:.065,outer+sign*.031,Math.cos(a)*c.wheel*.38,Math.sin(a)*c.wheel*.38);spoke.rotation.x=a}
 cylinder(c.wheel*.19,.052,m.chrome,outer+sign*.034);
 return {pivot,spin,front:z>0,radius:c.wheel}
}
function rearWing(c,body,paint,dark){
 const z=-c.length/2+.29,w=c.width/2;
 if(c.wing==='lip'){box(body,paint,w*1.65,.075,.23,0,c.deck+.015,z);return}
 const y=c.deck+(c.wing==='high'?.35:.31);
 for(const side of [-1,1]){const strut=box(body,paint,.095,y-c.deck,.21,side*w*.73,(y+c.deck)/2,z);strut.rotation.z=c.wing==='arch'?side*.22:0}
 const blade=box(body,paint,w*1.89,.085,.38,0,y,z);blade.rotation.x=-.09;
 if(c.wing==='high')for(const s of [-1,1])box(body,dark,.05,.17,.40,s*w*.95,y,z);
}
export function createVehicleFactory(scene,groundGlow,glowTex){
 return function makeCar(color,id='generic'){
  const c=VEHICLES[id]||VEHICLES.generic,g=new T.Group(),body=new T.Group();g.add(body);
  const paint=material(color,{metalness:.36,roughness:.27,side:T.DoubleSide}),dark=material(0x12151c,{roughness:.65,side:T.DoubleSide}),glass=material(0x192638,{metalness:.35,roughness:.19,side:T.DoubleSide}),rubber=material(0x141418,{roughness:.89}),chrome=material(0xa6adba,{metalness:.6,roughness:.26,side:T.DoubleSide}),brake=material(0x515866,{metalness:.55}),head=material(0xcfe8ff,{emissive:0x9ec9ff,emissiveIntensity:1.55,side:T.DoubleSide}),tail=material(0xff2441,{emissive:0xf90019,emissiveIntensity:2.4,side:T.DoubleSide}),amber=material(0xffae43,{emissive:0xe67315,emissiveIntensity:.75,side:T.DoubleSide});
  body.add(bodyShell(c,paint));cabin(c,glass,paint,body);
  const mats={paint,dark,glass,rubber,chrome,brake,head,tail,amber};fascia(c,body,mats);rearWing(c,body,paint,dark);
  const wheels=[];for(const s of [-1,1])for(const z of c.axles)wheels.push(wheelAssembly(g,c,mats,s*(c.width/2-.075),z));
  // Panel seams, handles, side skirts and distinctive front fender vent.
  for(const s of [-1,1]){
   const x=s*(c.width/2-.025);box(body,dark,.028,.075,.87,x,.32,-.03);box(body,dark,.025,.038,.13,x,.77,-.32);
   if(c.style==='e46')for(let k=0;k<3;k++)box(body,dark,.035,.025,.18,x,.72+k*.038,.78);
  }
  const exhaustXs=c.exhaust===4?[-.65,-.48,.48,.65]:c.exhaust===2?[-.62,.62]:[-.65];
  for(const x of exhaustXs){const pipe=new T.Mesh(new T.CylinderGeometry(.065,.065,.24,16),chrome);pipe.rotation.x=Math.PI/2;pipe.position.set(x,.31,-c.length/2-.03);body.add(pipe);oval(body,dark,x,.31,.043,.043,-c.length/2-.158)}
  const underglow=groundGlow(g,color,0,0,c.width*2.15,c.length*1.3,.55,.045);
  const shadow=new T.Mesh(new T.PlaneGeometry(c.width*1.27,c.length*1.12),new T.MeshBasicMaterial({color:0x02030a,map:glowTex,transparent:true,opacity:.66,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.035;g.add(shadow);
  for(const x of [-.64,.64])groundGlow(g,0xa9d9ff,x*2,9,7,18,.55,.037);
  const flames=new T.Group(),flameMat=material(0x4bddff,{emissive:0x18aaff,emissiveIntensity:3});for(const x of exhaustXs){const f=new T.Mesh(new T.ConeGeometry(.095,.58,10),flameMat);f.rotation.x=-Math.PI/2;f.position.set(x,.31,-c.length/2-.40);flames.add(f)}g.add(flames);flames.visible=false;
  scene.add(g);return {g,body,wheels,tail,flames,paint,underglow,id};
 }
}
