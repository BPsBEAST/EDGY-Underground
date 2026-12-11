import {roadStyle,buildingStyle,stripAllowed} from './world-detail.mjs?v=095';
import {safeShoulder,approachSignal} from './street-furniture.mjs?v=094';
import {worldBlocked} from './city-layout.mjs?v=086';
import {STREETS,ROUNDABOUT,PLOTS,LANDMARKS,roadClearance,streetDistance,nearestRoad,scenicHeight,surfaceHeight,gradeAt,regionalRoad} from './portugal-layout.mjs?v=093';
import {SPAWN_SLOTS,inSpawnGarage} from './spawn-garage.mjs?v=086';
export function buildPortugal({T,scene,mat,asphalt,white,colliders,sign,groundGlow,lowDetail=false}){
 // Static mesh batches: hundreds of architectural details with a small number of draw calls.
 const root=new T.Group();scene.add(root);const extraGlows=[],furniture=[],lightSources=[];
 const services=PLOTS.filter(p=>['fuel','meet','market'].includes(p.kind)).map(p=>({p,r:nearestRoad(p.x,p.z)}));
 const nearDriveway=(x,z)=>services.some(({p,r})=>{const dx=r.x-p.x,dz=r.z-p.z,t=Math.max(0,Math.min(1,((x-p.x)*dx+(z-p.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-p.x-t*dx,z-p.z-t*dz)<3.8});
 const shoulder=(x,z,spacing=4)=>safeShoulder(x,z,{roadClearance,worldBlocked,plots:PLOTS,reserved:furniture,spawnBlocked:(x,z)=>inSpawnGarage(x,z,3)||nearDriveway(x,z)||Math.hypot(x-ROUNDABOUT.x,z-ROUNDABOUT.z)<ROUNDABOUT.radius+1||z>=-180&&x>173&&x<227,spacing});
 const reserve=(x,z,r=.14,kind='pole')=>{furniture.push({x,z,kind});colliders.push({x,z,w:r,d:r,kind})};
 const batches=new Map(),tmp=new T.Object3D();
 const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(.5,.5,1,12),crown=new T.IcosahedronGeometry(.5,1);
 // Shared procedural materials: no external textures or additional network requests.
 function surfaceTexture(kind){
  const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');let seed=kind==='tile'?78:kind==='stone'?39:91;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
  ctx.fillStyle='#d5d5d5';ctx.fillRect(0,0,256,256);
  if(kind==='tile'){for(let y=0;y<256;y+=16){ctx.fillStyle='#828282';ctx.fillRect(0,y,256,2);for(let x=-8;x<256;x+=16){const xx=x+(y%32?8:0);ctx.fillStyle='rgb('+Array(3).fill(170+Math.floor(rnd()*65)).join(',')+')';ctx.fillRect(xx+1,y+2,14,13);ctx.fillStyle='#f0f0f0';ctx.fillRect(xx+2,y+2,2,12)}}}
  if(kind==='stone'){for(let y=0;y<256;y+=32){for(let x=-32;x<256;x+=48){const xx=x+(y%64?24:0),v=130+Math.floor(rnd()*75);ctx.fillStyle='rgb('+[v,v,v].join(',')+')';ctx.fillRect(xx+1,y+1,46,30)}ctx.strokeStyle='#777';ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(256,y);ctx.stroke()}}
  const pixels=ctx.getImageData(0,0,256,256);for(let i=0;i<pixels.data.length;i+=4){const n=(rnd()-.5)*(kind==='plaster'?29:18);for(let j=0;j<3;j++)pixels.data[i+j]+=n}ctx.putImageData(pixels,0,0);
  const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;
 }
 const plasterTex=surfaceTexture('plaster'),roofTex=surfaceTexture('tile'),stoneTex=surfaceTexture('stone');
 const palette=[0xd9c7a6,0xcdb89a,0xd7d3c4,0xb7c4c6,0xd3a4a0,0xbfc4a9].map(c=>mat(c,{map:plasterTex,roughness:.89}));
 const oldWalls=[0xd5c0a3,0xb3a99b,0xd2d0bb,0xbba09a].map(c=>mat(c,{map:plasterTex,roughness:.93}));
 const ruralWalls=[0xa9a397,0xb9b5a6,0xc3b89e,0xd2c6af].map(c=>mat(c,{map:plasterTex,roughness:1}));
 const modernWalls=[0x697d8b,0x9aaab0,0x566976,0xb4b9bd].map(c=>mat(c,{map:plasterTex,roughness:.63}));
 const modernGlass=mat(0x263e53,{metalness:.4,roughness:.24}),coolWindow=mat(0xc8e5ff,{emissive:0x84b9dd,emissiveIntensity:.75}),shutters=[0x33584b,0x435f78,0x684039,0x52654e].map(c=>mat(c,{roughness:.86})),gutter=mat(0x4c5052,{metalness:.45,roughness:.48});
 const tile=[0x9b4835,0xa86442,0x743f34].map(c=>mat(c,{roughness:.9,map:roofTex}));
 const stone=mat(0x85857e),granite=mat(0x676c6b,{map:stoneTex,roughness:.94}),trim=mat(0xdcd6c7),iron=mat(0x303a3e,{metalness:.6}),glass=mat(0x263e50,{metalness:.3,roughness:.3}),lit=mat(0xffcc88,{emissive:0xd9a45a,emissiveIntensity:.75}),door=mat(0x36443c),green=mat(0x3c563f),green2=mat(0x526447),trunk=mat(0x54443b),paving=mat(0xaaa79c),roadSide=mat(0x77766f,{map:plasterTex,roughness:.95}),red=mat(0xa93d31),blue=mat(0x316393);
 const neonPink=mat(0xff3f98,{emissive:0xff1477,emissiveIntensity:2.1}),neonBlue=mat(0x4bddff,{emissive:0x159de7,emissiveIntensity:2}),neonWarm=mat(0xffcb80,{emissive:0xffa143,emissiveIntensity:1.75}),lampCool=mat(0xd0eeff,{emissive:0x89caff,emissiveIntensity:2.2}),lampWarm=mat(0xffdcad,{emissive:0xffad59,emissiveIntensity:2.2});
 const roofGeo=new T.BufferGeometry();
 roofGeo.setAttribute('position',new T.Float32BufferAttribute([
 -.5,0,-.5,.5,0,-.5,0,1,-.5,  .5,0,.5,-.5,0,.5,0,1,.5,
 -.5,0,.5,-.5,0,-.5,0,1,-.5, -.5,0,.5,0,1,-.5,0,1,.5,
 .5,0,-.5,.5,0,.5,0,1,.5, .5,0,-.5,0,1,.5,0,1,-.5,
 -.5,0,-.5,-.5,0,.5,.5,0,.5, -.5,0,-.5,.5,0,.5,.5,0,-.5
 ],3));roofGeo.computeVertexNormals();
 const roofUV=[],rp=roofGeo.attributes.position;for(let i=0;i<rp.count;i++)roofUV.push((rp.getX(i)+.5)*2,(rp.getZ(i)+.5)*2+rp.getY(i));roofGeo.setAttribute('uv',new T.Float32BufferAttribute(roofUV,2));
 // Roof winding is outward; double-sided protects the small gable faces at oblique camera angles.
 tile.forEach(m=>{m.side=T.DoubleSide});
 function add(geo,m,x,y,z,w,h,d,ry=0){
  const key=geo.uuid+':'+m.uuid;let b=batches.get(key);if(!b){b={geo,m,matrices:[]};batches.set(key,b)}
  tmp.position.set(x,y,z);tmp.rotation.set(0,ry,0,'YXZ');tmp.scale.set(w,h,d);tmp.updateMatrix();b.matrices.push(tmp.matrix.clone());
 }
 let plotY=null;
 const box=(m,x,y,z,w,h,d,ry=0)=>add(cube,m,x,y+(plotY??surfaceHeight(x,z)),z,w,h,d,ry);
 const rawBox=(m,x,y,z,w,h,d,ry=0)=>add(cube,m,x,y,z,w,h,d,ry);
 const groundRoof=(geo,m,x,y,z,w,h,d)=>add(geo,m,x,y+(plotY??surfaceHeight(x,z)),z,w,h,d);
 // Extend the visual world past the driveable region with rolling northern hills.
 const hillMat=mat(0x344c43,{roughness:1,vertexColors:true});
 for(const [lo,hi,zlo,zhi] of [[-480,180,-180,480],[220,840,-180,480],[-480,840,-840,-180]]){
  const geo=new T.PlaneGeometry(hi-lo,zhi-zlo,Math.ceil((hi-lo)/(lowDetail?6:4)),Math.ceil((zhi-zlo)/(lowDetail?6:4)));geo.rotateX(-Math.PI/2);geo.translate((lo+hi)/2,0,(zlo+zhi)/2);
  const pos=geo.attributes.position,colors=[],c=new T.Color();
  for(let i=0;i<pos.count;i++){
   const x=pos.getX(i),z=pos.getZ(i),h=scenicHeight(x,z)+surfaceHeight(x,z)+.08;pos.setY(i,h);
   const v=.82+.13*Math.sin(x*.055+z*.039)+.05*Math.cos(z*.13);
   c.setRGB(v,v*(.94+.06*Math.sin(z*.023)),v*.86);colors.push(c.r,c.g,c.b);
  }
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.computeVertexNormals();root.add(new T.Mesh(geo,hillMat));
 }
 function ribbon(street,half,y,material){
  const p=[],v=[],uv=[],idx=[];
  for(let i=1;i<street.points.length;i++){const a=street.points[i-1],b=street.points[i],n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2));for(let j=0;j<n;j++){const f=j/n;p.push([a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f])}}
  p.push(street.points.at(-1));
  for(let i=0;i<p.length;i++){
   const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
   // Subdivide across the carriageway as well as along it. A two-edge
   // strip could intersect the convex terrain in the middle on slopes.
   const cols=8;
   for(let j=0;j<=cols;j++){const k=j/cols*2-1,x=p[i][0]+k*dz/l*half,z=p[i][1]-k*dx/l*half;v.push(x,surfaceHeight(x,z)+y,z);uv.push(x/360,z/360)}
   if(i)for(let j=0;j<cols;j++){const n=i*(cols+1)+j,prev=n-cols-1;idx.push(prev,n,prev+1,prev+1,n,n+1)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  // Upward winding independent of path direction; double-sided surfaces keep junctions robust.
  const mesh=new T.Mesh(geo,material);root.add(mesh);
 }
 asphalt.side=T.DoubleSide;roadSide.side=T.DoubleSide;roadSide.polygonOffset=true;roadSide.polygonOffsetFactor=-1;roadSide.polygonOffsetUnits=-1;
 function sample(street,step,fn){
  let remaining=step/2;
  for(let i=1;i<street.points.length;i++){
   const a=street.points[i-1],b=street.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
   if(l<.001)continue;
   while(remaining<l){const t=remaining/l;fn(a[0]+dx*t,a[1]+dz*t,dx/l,dz/l);remaining+=step}
   remaining-=l;
  }
 }
 // Terrain-following street details are merged by material to limit draw calls.
 const detailBuffers=new Map(),curb=mat(0xb4b1a3,{roughness:.9}),walk=mat(0x85888a,{map:stoneTex,roughness:.94}),gravel=mat(0x66685f,{map:plasterTex,roughness:1}),paint=mat(0xc2c9cc,{roughness:.72}),drain=mat(0x303940,{metalness:.6,roughness:.62});
 function strip(m,points,height){
  let b=detailBuffers.get(m);if(!b){b={p:[],uv:[]};detailBuffers.set(m,b)}
  for(const i of [0,2,1,0,3,2]){const [x,z]=points[i];b.p.push(x,surfaceHeight(x,z)+height,z);b.uv.push(x*.25,z*.25)}
 }
 function rect(x,z,dx,dz,offset,width,length){return [[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>[x+dz*(offset+u*width/2)+dx*v*length/2,z-dx*(offset+u*width/2)+dz*v*length/2])}
 const roadBounds=STREETS.map(o=>({o,minX:Math.min(...o.points.map(p=>p[0]))-o.half-5,maxX:Math.max(...o.points.map(p=>p[0]))+o.half+5,minZ:Math.min(...o.points.map(p=>p[1]))-o.half-5,maxZ:Math.max(...o.points.map(p=>p[1]))+o.half+5}));
 function nearbyRoads(x,z){return roadBounds.filter(b=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ)}
 function localClearance(x,z){let d=Math.hypot(x-ROUNDABOUT.x,z-ROUNDABOUT.z)-ROUNDABOUT.radius;for(const {o} of nearbyRoads(x,z))d=Math.min(d,streetDistance(x,z,o)-o.half);return d}
 function safePaint(points,s){return points.every(([x,z])=>!worldBlocked(x,z)&&Math.hypot(x-ROUNDABOUT.x,z-ROUNDABOUT.z)>ROUNDABOUT.radius+1&&!nearbyRoads(x,z).some(({o})=>o!==s&&streetDistance(x,z,o)<o.half+.5))}
 for(const s of STREETS){
  const style=roadStyle(s);
  ribbon(s,s.half+.75,.025,style.kind==='rural'?gravel:roadSide);
  ribbon(s,s.half,.066,asphalt);
  sample(s,style.dashPeriod,(x,z,dx,dz)=>{
   const offsets=style.lanes===4?[-s.half*.5,s.half*.5]:[0];
   for(const offset of offsets){const p=rect(x,z,dx,dz,offset,.14,style.centerDash);if(safePaint(p,s))strip(paint,p,.106)}
  });
  sample(s,3,(x,z,dx,dz)=>{
   if(style.lanes===4)for(const offset of [-.16,.16]){const p=rect(x,z,dx,dz,offset,.11,3.04);if(safePaint(p,s))strip(paint,p,.106)}
   if(style.edge)for(const side of [-1,1]){const p=rect(x,z,dx,dz,(s.half-.45)*side,.13,3.04);if(safePaint(p,s))strip(paint,p,.106)}
  });
  sample(s,3.5,(x,z,dx,dz)=>{
   for(const side of [-1,1]){
    const width=style.sidewalk||.8,offset=(s.half+.20+width/2)*side,p=rect(x,z,dx,dz,offset,width,3.55);
    if(!stripAllowed(p,{clearance:localClearance,blocked:worldBlocked,driveway:(x,z)=>nearDriveway(x,z)||inSpawnGarage(x,z,1)||z>=-180&&x>173&&x<227,minimum:.04,maximum:4.5}))continue;
    strip(style.sidewalk?walk:gravel,p,style.sidewalk?.15:.07);
    if(style.sidewalk){const edge=rect(x,z,dx,dz,(s.half+.16)*side,.20,3.55);if(stripAllowed(edge,{clearance:localClearance,blocked:worldBlocked,driveway:nearDriveway,minimum:.025}))strip(curb,edge,.185)}
   }
  });
  sample(s,28,(x,z,dx,dz)=>{if(!style.sidewalk)return;for(const side of [-1,1]){const p=rect(x,z,dx,dz,(s.half-.34)*side,.42,.55);if(safePaint(p,s))strip(drain,p,.108)}});
  sample(s,36,(x,z,dx,dz)=>{
   for(const side of [-1,1]){
    const px=x+dz*(s.half+1.65)*side,pz=z-dx*(s.half+1.65)*side;
    if(!shoulder(px,pz,10)||pz>171||pz<-531||px<-171||px>531||pz<-180&&(px<24||px>376))continue;
    const nx=-dz*side,nz=dx*side,heading=Math.atan2(nx,nz),lx=px+nx*1.35,lz=pz+nz*1.35,cool=px>220&&pz>-180,color=cool?0x9bdcff:0xffbd76;
    box(iron,px,2.85,pz,.18,5.7,.18);box(iron,px+nx*.65,5.72,pz+nz*.65,.14,.13,1.5,heading);box(iron,lx,5.67,lz,.48,.20,.88,heading);box(cool?lampCool:lampWarm,lx,5.54,lz,.36,.065,.63,heading);reserve(px,pz,.12);
    const gx=px+nx*4,gz=pz+nz*4;if(roadClearance(gx,gz)<0){const glow=groundGlow(root,color,gx,gz,10,15,.39,surfaceHeight(gx,gz)+.15);glow.rotateZ(Math.atan2(dx,dz));extraGlows.push(glow);lightSources.push({x:gx,z:gz,color,y:surfaceHeight(gx,gz)+4.8})}
   }
  });
 }
 // Actual roundabout island and an open annular road, with an obstacle only at its centre.
 const rr=ROUNDABOUT;add(cylinder,asphalt,rr.x,.066,rr.z,rr.radius*2,.025,rr.radius*2);
 add(cylinder,stone,rr.x,.16,rr.z,rr.island*2,.3,rr.island*2);
 add(cylinder,green,rr.x,.33,rr.z,rr.island*1.7,.12,rr.island*1.7);
 colliders.push({x:rr.x,z:rr.z,w:rr.island,d:rr.island,radius:rr.island,margin:0,kind:'roundabout'});
 function tree(x,z,h=5,y=surfaceHeight(x,z)){
  rawBox(trunk,x,y+h*.25,z,.35,h*.5,.35);add(crown,green,x,y+h*.72,z,h*.68,h*.8,h*.68);add(crown,green2,x+.7,y+h*.80,z-.4,h*.45,h*.55,h*.45);
 }
 // A small granite monument replaces the generic central tree.
 box(granite,rr.x,.78,rr.z,2.4,.8,2.4);box(trim,rr.x,2.05,rr.z,.85,1.8,.85);box(trim,rr.x,2.8,rr.z,1.65,.28,.35);
 // Low stone boundaries (no road reaches them), with vegetation softening the horizon.
 for(const x of [-176,536])for(let z=-173;z<=173;z+=8){
  box(granite,x,.49,z,.75,.98,8.05);box(stone,x,1.01,z,.95,.18,8.05);
 }
 for(const z of [-176,176])for(const [lo,hi] of (z<0?[[-176,20],[380,536]]:[[-176,178],[222,536]]))for(let x=lo;x<hi;x+=8){
  const w=Math.min(8,hi-x);box(granite,x+w/2,.49,z,w,.98,.75);box(stone,x+w/2,1.01,z,w,.18,.95);
 }
 for(const x of [19,381])for(let z=-533;z<-179;z+=8){box(granite,x,.49,z,.75,.98,8);box(stone,x,1.01,z,.95,.18,8)}
 for(let x=20;x<380;x+=8)box(granite,x,.55,-536,8,.99,.75);
 for(let i=0;i<PLOTS.length;i++){
  const p=PLOTS[i],{x,z,w,d,kind}=p,design=buildingStyle(p,i),floors=design.floors,base=.18,h=floors*(kind==='workshop'?4.3:3.05),front=p.facing;plotY=surfaceHeight(x,z);
  if(kind==='meet'||kind==='fuel'||kind==='market'){
   const nr=nearestRoad(x,z),dx=nr.x-x,dz=nr.z-z,dist=Math.hypot(dx,dz),ang=Math.atan2(dx,dz);
   // Flush apron and driveway; no building collider on the parking lot.
   box(roadSide,x,.006,z,w+2,.04,d+2);box(asphalt,x,.033,z,w,.025,d);
   ribbon({points:[[x,z],[nr.x,nr.z]]},2.5,.065,asphalt);
   for(let k=-2;k<=2;k++)box(white,x+k*w/5,.052,z-d*.25,.09,.014,d*.38);
   const name=kind==='fuel'?'CAVALUM COMBUSTÍVEIS':kind==='market'?'MERCADO DE PENAFIEL':'ENCONTRO CAVALUM';
   if(kind==='fuel'){
    box(blue,x,4.35,z,w*.92,.28,d*.62);box(trim,x,4.12,z,w*.92,.12,d*.62);
    for(const k of [-1,1]){box(iron,x+k*w*.34,2,z,.24,4,.24);box(trim,x+k*w*.23,.85,z,1.05,1.7,.65);box(blue,x+k*w*.23,1.15,z+.35,.65,.42,.08);colliders.push({x:x+k*w*.23,z,w:.9,d:.8},{x:x+k*w*.34,z,w:.45,d:.45})}
   }else if(kind==='market'){
    box(palette[2],x,2.1,z-d*.27,w,4.2,d*.46);box(red,x,4.25,z-d*.27,w+.35,.25,d*.50);box(glass,x,1.65,z-d*.035,w*.67,2.9,.12);colliders.push({x,z:z-d*.27,w:w/2,d:d*.23,margin:0,kind:'building'})
   }
   const board=sign(name,kind==='market'?'#ffb86b':'#72def4',Math.min(10,w));board.position.set(x,plotY+2.8,z+d/2);root.add(board);box(iron,x,1.25,z+d/2,.15,2.5,.15);colliders.push({x,z:z+d/2,w:.12,d:.12,kind:'pole'});continue;
  }
  if(kind==='chapel'){
   box(granite,x,-.65,z,w+1.2,1.6,d+1.2);box(paving,x,.08,z,w+2.2,.16,d+2.2);
   box(trim,x,2.7,z,w,5.4,d);box(granite,x,.45,z,w+.15,.9,d+.15);groundRoof(roofGeo,tile[p.roof],x,5.4,z,w+.7,2.8,d+.6);
   const tx=x-w*.27,tz=z+d*.25;
   box(granite,tx,4.7,tz,2.8,9.4,2.8);box(iron,tx,7.9,tz+1.43,1.05,1.4,.07);groundRoof(roofGeo,tile[2],tx,9.4,tz,3.2,1.8,3.2);
   box(iron,tx,11.65,tz,.15,.9,.15);box(iron,tx,11.76,tz,.70,.13,.15);
   box(granite,x,1.65,z+d/2+.1,2,3.3,.22);box(door,x,1.36,z+d/2+.24,1.5,2.72,.1);
   for(const s of [-1,1]){box(trim,x+s*w*.32,3.1,z+d/2+.07,1.1,1.85,.16);box(lit,x+s*w*.32,3.1,z+d/2+.18,.78,1.45,.08)}
   colliders.push({x,z,w:w/2,d:d/2,margin:0,kind:'building'});continue;
  }
  box(granite,x,-.65,z,w+1.2,1.6,d+1.2);box(paving,x,.08,z,w+2.2,.16,d+2.2);
  box(kind==='workshop'?stone:design.modern?modernWalls[design.tone]:design.rural?ruralWalls[design.tone]:design.heritage?oldWalls[design.tone]:palette[p.color],x,base+h/2,z,w,h,d);
  box(design.stoneBase?granite:stone,x,base+.36,z,w+.10,.72,d+.10);
  colliders.push({x,z,w:w/2,d:d/2,margin:0,kind:'building'});
  const roofH=kind==='workshop'?1.5:Math.min(3.1,w*.26);
  if(design.flatRoof){
   box(trim,x,base+h+.18,z,w+.32,.35,d+.32);box(stone,x,base+h+.64,z,w*.45,.6,d*.38);
   for(const k of [-1,1])box(gutter,x+k*w*.35,base+h+.6,z-d*.27,.85,.85,.7);
   if(design.modern){for(const k of [-1,1])box(modernGlass,x+k*w*.31,base+h*.51,z+front*(d/2+.065),w*.12,h*.88,.12);for(let floor=1;floor<floors;floor++)box(trim,x,base+floor*3.05,z+front*(d/2+.11),w,.12,.19);}
  }else{
   groundRoof(roofGeo,tile[p.roof],x,base+h,z,w+.7,roofH,d+.65);
   box(tile[p.roof],x,base+h+roofH,z,.18,.18,d+.70);
   if(kind!=='workshop')box(granite,x+w*.25,base+h+roofH*.8,z-d*.22,.8,1.8,.8);
   for(const k of [-1,1]){box(gutter,x+k*(w/2+.18),base+h+.05,z,.12,.13,d+.45);box(gutter,x+k*(w/2-.16),base+h*.48,z+front*(d/2+.09),.10,h*.94,.10)}
  }
  if(kind==='workshop'){
   for(const k of [-1,1]){const xx=x+w*.24*k,zz=z+front*(d/2+.07);box(iron,xx,base+1.8,zz,w*.42,3.55,.16);box(trim,xx,base+3.68,zz+front*.06,w*.43,.18,.18);for(let n=0;n<9;n++)box(gutter,xx,base+.30+n*.36,zz+front*.09,w*.40,.035,.025);box(lit,xx,base+3.82,zz+front*.12,1.05,.08,.10)}
   box(granite,x,base+.32,z,w+.08,.62,d+.08);const board=sign(['OFICINA AUTO','CAVALUM MOTORS','PNEUS & SERVIÇO','MECÂNICA'][design.tone],'#b9dfff',w*.62);board.position.set(x,plotY+base+h-.35,z+front*(d/2+.12));board.scale.y=.35;root.add(board);
  }else{
   const count=Math.max(2,Math.floor(w/3.2));
   for(const side of [-1,1])for(let f=0;f<floors;f++)for(let n=0;n<count;n++){
    const wx=x+(n-(count-1)/2)*w/count,wy=base+1.62+f*3.05,wz=z+side*(d/2+.045);
    if(f===0&&n===0&&side===front){box(granite,wx,base+1.17,wz,1.42,2.35,.20);box(door,wx,base+1.06,wz+side*.12,1.10,2.12,.12);box(trim,wx+.38,base+1.08,wz+side*.20,.09,.04,.05);box(lit,wx,base+2.49,wz+side*.20,.24,.14,.12);if(design.heritage||design.rural){box(granite,wx,base+.045,wz+side*.18,1.48,.10,.55);box(blue,wx+.89,base+1.76,wz+side*.12,.25,.18,.04)}continue}
    const ww=kind==='shop'&&f===0?1.95:1.25,wh=f===0&&kind==='shop'?1.85:1.55;
    box(trim,wx,wy,wz,ww+.24,wh+.24,.19);box((i*3+f*7+n*11+(side===front?1:0))%5<2?(design.warmWindows?lit:coolWindow):design.modern?modernGlass:glass,wx,wy,wz+side*.105,ww,wh,.10);
    box(iron,wx,wy,wz+side*.17,.055,wh,.045);box(trim,wx,wy-wh/2-.08,wz+side*.13,ww+.26,.12,.25);
    if(design.shutters&&kind!=='shop'&&((i+n+f)%3!==0)){for(const k of [-1,1]){const sx=wx+k*(ww/2+.21);box(shutters[design.tone],sx,wy,wz+side*.13,.32,wh,.07);for(let j=0;j<3;j++)box(gutter,sx,wy-wh*.32+j*wh*.32,wz+side*.18,.28,.027,.02)}}
    if(f>0&&(kind==='apartment'||(n+i)%3===0)){
     box(stone,wx,wy-.88,wz+side*.49,ww+.42,.17,.86);box(design.modern?modernGlass:iron,wx,wy-.39,wz+side*.85,ww+.38,.66,.055);box(iron,wx,wy-.06,wz+side*.85,ww+.42,.055,.07);if(!design.modern)for(const k of [-1,1])box(iron,wx+k*ww*.35,wy-.39,wz+side*.86,.045,.66,.055);
    }
   }
   for(const side of [-1,1])for(let f=0;f<floors;f++){
    const wy=base+1.6+f*3.05;for(const shift of [-.23,.23]){const zz=z+d*shift;box(trim,x+side*(w/2+.055),wy,zz,.12,1.8,1.25);box((i+f)%4===0?(design.warmWindows?lit:coolWindow):glass,x+side*(w/2+.13),wy,zz,.055,1.53,1.05)}
   }
   if(kind==='shop'){
    const accent=[neonPink,neonBlue,neonWarm][i%3],color=[0xff388e,0x39cfff,0xffb76a][i%3],zface=z+front*(d/2+.16);
    box(iron,x,base+2.94,zface,w*.80,.60,.25);box(accent,x,base+3.16,zface+front*.15,w*.78,.075,.10);box(accent,x,base+2.73,zface+front*.15,w*.78,.065,.10);
    box(red,x,base+2.55,z+front*(d/2+.56),w*.77,.16,1.1);
    const names=['CAFÉ CAVALUM','AUTO SPORT','BAR NEON','PIZZA EXPRESS','GARAGE 24H','LOJA CENTRAL'];
    const board=sign(names[i%names.length],'#'+color.toString(16).padStart(6,'0'),w*.62);board.position.set(x,plotY+base+2.93,zface+front*.21);board.scale.y=.39;root.add(board);
    const nr=nearestRoad(x,z);if(Math.hypot(nr.x-x,nr.z-z)<22){const glow=groundGlow(root,color,nr.x,nr.z,9,17,.32,surfaceHeight(nr.x,nr.z)+.15);extraGlows.push(glow);const reflection=groundGlow(root,color,nr.x,nr.z,3.8,13,.24,surfaceHeight(nr.x,nr.z)+.17);reflection.rotateZ(Math.atan2(nr.dx,nr.dz));extraGlows.push(reflection);lightSources.push({x:nr.x,z:nr.z,y:surfaceHeight(nr.x,nr.z)+3,color})}
   }
   if(design.modern&&i%3===0){const accent=i%2?neonBlue:neonPink;box(accent,x-w*.42,base+h*.55,z+front*(d/2+.16),.075,h*.76,.12);box(accent,x,base+h+.18,z+front*(d/2+.25),w*.88,.06,.10)}
  }
 }
 plotY=null;
 // Trees and small green spaces between roads and buildings; keep roads and collision margins open.
 let seed=91;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 // Exterior pine/oak woodland and terraced-looking rows on the surrounding hills.
 for(let i=0;i<580;i++){
  const x=-420+rnd()*1200,z=-820+rnd()*1240;
  if(z>=-180&&x>174&&x<226||x>-185&&x<545&&Math.abs(z)<185||x>15&&x<385&&z>-545&&z<-175)continue;
  const h=4.2+rnd()*5;if(!lowDetail||i<220)tree(x,z,h,scenicHeight(x,z)+surfaceHeight(x,z)+.12);
 }
 const crop=mat(0x68774a,{roughness:1}),soil=mat(0x5a4b39);
 for(const [cx,cz] of [[-240,-90],[-255,120],[80,-255],[365,255],[610,-100],[610,130]]){
  for(let j=0;j<7;j++)for(let k=0;k<8;k++){
   const x=cx+j*5-15,z=cz+k*5-18;const y=scenicHeight(x,z);
   box(soil,x,y+.22,z,3.8,.20,4.7);box(crop,x,y+.55,z,1.5,.55,4.4);
  }
 }
 for(let i=0;i<630;i++){
  const north=i>=420,x=north?25+rnd()*350:-171+rnd()*702,z=north?-530+rnd()*345:-169+rnd()*338;
  if(inSpawnGarage(x,z,2)||z>=-180&&x>173&&x<227||roadClearance(x,z)<3.5||PLOTS.some(p=>Math.abs(p.x-x)<p.w/2+4&&Math.abs(p.z-z)<p.d/2+4)||Math.hypot(x-360,z)<18)continue;
  tree(x,z,3.3+rnd()*3);colliders.push({x,z,w:.175,d:.175,kind:'tree'});
 }
 // Dedicated four-bay, drive-through spawn hub facing the main road.
 const garageDark=mat(0x252f3b,{metalness:.45,roughness:.7}),garageNeon=mat(0x32e7ff,{emissive:0x19bddd,emissiveIntensity:2});
 box(garageDark,40,.035,102,44,.07,32);
 const concrete=mat(0x46525c,{roughness:.88}),metal=mat(0x1d2730,{metalness:.65});
 box(concrete,40,1.8,86,44,3.6,.6);colliders.push({x:40,z:86,w:22,d:.3,kind:'wall'});
 box(metal,40,4.3,92,44,.32,13);
 for(const x of [18,62]){box(concrete,x,2.1,98,.5,4.2,.5);colliders.push({x,z:98,w:.26,d:.26,kind:'pole'})}
 box(garageNeon,40,4.1,98.5,44,.11,.15);
 const garageBoard=sign('EDGY SPAWN GARAGE','#32e7ff',15);garageBoard.position.set(40,5.7,87);root.add(garageBoard);
 for(const x of [25,35,45,55]){box(lit,x,4.05,93,3,.12,.25);groundGlow(root,0xbcecff,x,100,9,13,.4,.085)}
 for(const x of [20,30,40,50,60])box(white,x,.085,99,.13,.025,11);
 for(const x of [30,50]){box(white,x,.085,111,.17,.025,4);box(white,x-.62,.085,112.5,.15,.025,1.8,Math.PI/4);box(white,x+.62,.085,112.5,.15,.025,1.8,-Math.PI/4)}
 for(let i=0;i<SPAWN_SLOTS.length;i++){const {x,z}=SPAWN_SLOTS[i];
  box(white,x,.085,z-5,9.8,.025,.13);
  const bay=sign('0'+(i+1),'#a2edff',2.4);bay.position.set(x,2.55,86.4);root.add(bay);
  box(garageNeon,x,.09,z-4.8,2.2,.035,.15);
 }
 // Azulejo-style local name signs are mounted outside carriageways, facing the nearest road.
 for(const l of LANDMARKS){
  if(inSpawnGarage(l.x,l.z,20))continue;
  const r=nearestRoad(l.x,l.z),len=Math.hypot(r.dx,r.dz)||1,nx=r.dz/len,nz=-r.dx/len,px=l.x+nx*(r.street.half+2),pz=l.z+nz*(r.street.half+2);
  if(!shoulder(px,pz,3))continue;reserve(px,pz,.08,'sign');
  const board=sign(l.name.toUpperCase(),'#e8e5ce',7);board.position.set(px,surfaceHeight(px,pz)+2.55,pz);board.rotation.y=Math.atan2(nx,nz);root.add(board);box(iron,px,1.15,pz,.14,2.3,.14)
 }
 // Direction signs: snap to actual road shoulders and face approaching traffic.
 for(const [x,z,name] of [[-60,-120,'N106 · PENAFIEL'],[282,-111,'N106 · SANTA MARTA'],[414,-119,'VIA REGIONAL'],[120,-210,'SANTA COMBA CITY'],[244,-345,'SANTA COMBA CENTRO'],[148,120,'SANTA MARTA CITY'],[248,120,'PENAFIEL CITY'],[120,-230,'SANTA COMBA CITY']]){
  const r=nearestRoad(x,z),len=Math.hypot(r.dx,r.dz)||1;let placed=false;
  for(const shift of [0,5,-5,10,-10])for(const side of [1,-1]){if(placed)continue;const nx=r.dz/len*side,nz=-r.dx/len*side,px=r.x+r.dx/len*shift+nx*(r.street.half+2.3),pz=r.z+r.dz/len*shift+nz*(r.street.half+2.3);if(!shoulder(px,pz,3))continue;
   const board=sign(name,'#b5e8ff',6);board.position.set(px,surfaceHeight(px,pz)+3.3,pz);board.rotation.y=Math.atan2(r.dx,r.dz);root.add(board);box(iron,px,1.65,pz,.18,3.3,.18);reserve(px,pz,.10,'sign');placed=true;
  }
 }
 // Signals at major four-way Santa Marta junctions, never on a roundabout island.
 const signalRed=mat(0xff3345,{emissive:0xff1828,emissiveIntensity:2.6}),signalGreen=mat(0x40f28d,{emissive:0x0dcb60,emissiveIntensity:2.4}),signalDark=mat(0x182228);
 for(const junction of [[-120,0],[0,0],[120,0],[0,-120]])for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
  const q=approachSignal(junction,dx,dz,10,(x,z)=>shoulder(x,z,3));if(!q)continue;const {x,z,heading}=q,nx=Math.sin(heading),nz=Math.cos(heading);reserve(x,z,.11,'signal');
  box(iron,x,1.85,z,.18,3.7,.18);box(iron,x,3.60,z,.43,.98,.30,heading);
  const go=dx!==0;for(const [yy,m] of [[3.92,go?signalDark:signalRed],[3.60,signalDark],[3.28,go?signalGreen:signalDark]])box(m,x+nx*.17,yy,z+nz*.17,.21,.21,.055,heading);
  const stopX=junction[0]-dx*15,stopZ=junction[1]-dz*15;
  // Stop line before zebra crossing, each piece follows the terrain.
  strip(paint,rect(stopX,stopZ,dx,dz,4.7,8.5,.24),.108);
  for(let k=0;k<11;k++)strip(paint,rect(junction[0]-dx*12.7,junction[1]-dz*12.7,dx,dz,-8.5+k*1.7,.70,2.1),.109);
 }
 // Small pools of local light use a fixed number of point lights, relocated near the player.
 const lightPool=Array.from({length:3},()=>{const l=new T.PointLight(0xffbb77,0,18,2);scene.add(l);return l});
 let lastLightX=Infinity,lastLightZ=Infinity,lowLights=false;
 function updateLights(x,z){if(Math.hypot(x-lastLightX,z-lastLightZ)<4)return;lastLightX=x;lastLightZ=z;const nearest=lightSources.map(p=>({p,d:(p.x-x)**2+(p.z-z)**2})).filter(q=>q.d<38**2).sort((a,b)=>a.d-b.d);for(let i=0;i<lightPool.length;i++){const l=lightPool[i],p=nearest[i]?.p;if(p&&(!lowLights||i===0)){l.position.set(p.x,p.y,p.z);l.color.setHex(p.color);l.intensity=55;l.matrixWorldAutoUpdate=true;l.updateMatrix();l.updateMatrixWorld(true)}else l.intensity=0}}
 for(const [m,b] of detailBuffers){if(!b.p.length)continue;const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new T.Float32BufferAttribute(b.uv,2));geo.computeVertexNormals();m.side=T.DoubleSide;root.add(new T.Mesh(geo,m))}
 for(const {geo,m,matrices} of batches.values()){
  const mesh=new T.InstancedMesh(geo,m,matrices.length);matrices.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.instanceMatrix.needsUpdate=true;root.add(mesh)
 }
 return {root,buildingCount:PLOTS.length,furnitureCount:furniture.length,updateLights,setLow(low){if(lowLights!==low){lowLights=low;lastLightX=Infinity}for(let i=0;i<extraGlows.length;i++)extraGlows[i].visible=!low||i%3===0}};
}
