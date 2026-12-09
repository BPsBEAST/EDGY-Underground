import {STREETS,ROUNDABOUT,PLOTS,LANDMARKS,roadClearance,streetDistance,nearestRoad} from './portugal-layout.mjs';
export function buildPortugal({T,scene,mat,asphalt,white,colliders,sign,groundGlow}){
 // Static mesh batches: hundreds of architectural details with a small number of draw calls.
 const root=new T.Group();scene.add(root);
 const batches=new Map(),tmp=new T.Object3D();
 const cube=new T.BoxGeometry(1,1,1),cylinder=new T.CylinderGeometry(.5,.5,1,12),crown=new T.IcosahedronGeometry(.5,1);
 const palette=[0xd9c7a6,0xcdb89a,0xd7d3c4,0xb7c4c6,0xd3a4a0,0xbfc4a9].map(c=>mat(c));
 const tile=[0x9b4835,0xa86442,0x743f34].map(c=>mat(c,{roughness:.9}));
 const stone=mat(0x85857e),granite=mat(0x676c6b),trim=mat(0xdcd6c7),iron=mat(0x303a3e,{metalness:.6}),glass=mat(0x263e50,{metalness:.3,roughness:.3}),lit=mat(0xffcc88,{emissive:0xd9a45a,emissiveIntensity:.75}),door=mat(0x36443c),green=mat(0x3c563f),green2=mat(0x526447),trunk=mat(0x54443b),paving=mat(0xaaa79c),roadSide=mat(0x77766f),red=mat(0xa93d31),blue=mat(0x316393);
 const roofGeo=new T.BufferGeometry();
 roofGeo.setAttribute('position',new T.Float32BufferAttribute([
 -.5,0,-.5,.5,0,-.5,0,1,-.5,  .5,0,.5,-.5,0,.5,0,1,.5,
 -.5,0,.5,-.5,0,-.5,0,1,-.5, -.5,0,.5,0,1,-.5,0,1,.5,
 .5,0,-.5,.5,0,.5,0,1,.5, .5,0,-.5,0,1,.5,0,1,-.5,
 -.5,0,-.5,-.5,0,.5,.5,0,.5, -.5,0,-.5,.5,0,.5,.5,0,-.5
 ],3));roofGeo.computeVertexNormals();
 // Roof winding is outward; double-sided protects the small gable faces at oblique camera angles.
 tile.forEach(m=>{m.side=T.DoubleSide});
 function add(geo,m,x,y,z,w,h,d,ry=0){
  const key=geo.uuid+':'+m.uuid;let b=batches.get(key);if(!b){b={geo,m,matrices:[]};batches.set(key,b)}
  tmp.position.set(x,y,z);tmp.rotation.set(0,ry,0);tmp.scale.set(w,h,d);tmp.updateMatrix();b.matrices.push(tmp.matrix.clone());
 }
 const box=(m,x,y,z,w,h,d,ry=0)=>add(cube,m,x,y,z,w,h,d,ry);
 function ribbon(street,half,y,material){
  const p=street.points,v=[],uv=[],idx=[];
  for(let i=0;i<p.length;i++){
   const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;
   for(const k of [-1,1]){const x=p[i][0]+k*dz/l*half,z=p[i][1]-k*dx/l*half;v.push(x,y,z);uv.push(x/360,z/360)}
   if(i){const n=i*2;idx.push(n-2,n,n-1,n-1,n,n+1)}
  }
  const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();
  // Upward winding independent of path direction; double-sided surfaces keep junctions robust.
  const mesh=new T.Mesh(geo,material);root.add(mesh);
 }
 asphalt.side=T.DoubleSide;roadSide.side=T.DoubleSide;
 function sample(street,step,fn){
  let remaining=step/2;
  for(let i=1;i<street.points.length;i++){
   const a=street.points[i-1],b=street.points[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
   if(l<.001)continue;
   while(remaining<l){const t=remaining/l;fn(a[0]+dx*t,a[1]+dz*t,dx/l,dz/l);remaining+=step}
   remaining-=l;
  }
 }
 for(const s of STREETS){
  // The straight trans-river deck is already built; sidewalk ribbons do not extend beyond its width.
  ribbon(s,s.half+(s.id.startsWith('cross-')?1:1.4),.004,roadSide);
  ribbon(s,s.half,.012,asphalt);
  sample(s,10,(x,z,dx,dz)=>{
   if(STREETS.some(o=>o!==s&&streetDistance(x,z,o)<o.half+2)||Math.hypot(x-ROUNDABOUT.x,z-ROUNDABOUT.z)<ROUNDABOUT.radius+2)return;
   const a=Math.atan2(dx,dz);
   box(white,x,.028,z,.10,.018,s.half>6?4:2.6,a);
   if(s.half>=7)for(const side of [-1,1])box(white,x+dz*(s.half-.5)*side,.028,z-dx*(s.half-.5)*side,.10,.018,8.5,a);
  });
  sample(s,34,(x,z,dx,dz)=>{
   for(const side of [-1,1]){
    const px=x+dz*(s.half+1.1)*side,pz=z-dx*(s.half+1.1)*side;
    if(px>174&&px<226||Math.abs(pz)>171||px<-171||px>531||STREETS.some(o=>o!==s&&streetDistance(px,pz,o)<o.half+2)||Math.hypot(px-360,pz)<17)continue;
    box(iron,px,2.4,pz,.16,4.8,.16);box(lit,px,4.85,pz,.52,.24,.52);
    groundGlow(root,0xffcb87,px,pz,9,10,.23,.033);
   }
  });
 }
 // Actual roundabout island and an open annular road, with an obstacle only at its centre.
 const rr=ROUNDABOUT;add(cylinder,asphalt,rr.x,.02,rr.z,rr.radius*2,.03,rr.radius*2);
 add(cylinder,stone,rr.x,.16,rr.z,rr.island*2,.3,rr.island*2);
 add(cylinder,green,rr.x,.33,rr.z,rr.island*1.7,.12,rr.island*1.7);
 colliders.push({x:rr.x,z:rr.z,w:rr.island+1,d:rr.island+1});
 function tree(x,z,h=5){
  box(trunk,x,h*.25,z,.35,h*.5,.35);add(crown,green,x,h*.72,z,h*.68,h*.8,h*.68);add(crown,green2,x+.7,h*.80,z-.4,h*.45,h*.55,h*.45);
 }
 tree(rr.x,rr.z,6);
 for(let i=0;i<PLOTS.length;i++){
  const p=PLOTS[i],{x,z,w,d,floors,kind}=p,base=.18,h=floors*(kind==='workshop'?4.3:3.05),front=p.facing;
  box(paving,x,.08,z,w+2.2,.16,d+2.2);
  box(kind==='workshop'?stone:palette[p.color],x,base+h/2,z,w,h,d);
  box(granite,x,base+.30,z,w+.14,.60,d+.14);
  colliders.push({x,z,w:w/2+1.5,d:d/2+1.5});
  const roofH=kind==='workshop'?1.5:Math.min(3.1,w*.26);
  if(kind==='apartment'){
   box(trim,x,base+h+.18,z,w+.45,.35,d+.45);box(stone,x,base+h+.64,z,w*.55,.6,d*.48);
  }else{
   add(roofGeo,tile[p.roof],x,base+h,z,w+.7,roofH,d+.65);
   box(tile[p.roof],x,base+h+roofH,z,.18,.18,d+.70);
   if(kind!=='workshop')box(granite,x+w*.25,base+h+roofH*.8,z-d*.22,.8,1.8,.8);
  }
  if(kind==='workshop'){
   for(const k of [-1,1]){box(iron,x+w*.24*k,base+1.8,z+front*(d/2+.07),w*.42,3.55,.16);box(trim,x+w*.24*k,base+3.68,z+front*(d/2+.13),w*.43,.18,.18)}
  }else{
   const count=Math.max(2,Math.floor(w/3.2));
   for(const side of [-1,1])for(let f=0;f<floors;f++)for(let n=0;n<count;n++){
    const wx=x+(n-(count-1)/2)*w/count,wy=base+1.62+f*3.05,wz=z+side*(d/2+.045);
    if(f===0&&n===0&&side===front){box(granite,wx,base+1.17,wz,1.42,2.35,.20);box(door,wx,base+1.06,wz+side*.12,1.10,2.12,.12);continue}
    const ww=kind==='shop'&&f===0?1.95:1.25,wh=f===0&&kind==='shop'?1.85:1.55;
    box(trim,wx,wy,wz,ww+.24,wh+.24,.19);box((i+f+n)%4===0?lit:glass,wx,wy,wz+side*.105,ww,wh,.10);
    box(iron,wx,wy,wz+side*.17,.07,wh,.045);box(trim,wx,wy-wh/2-.08,wz+side*.13,ww+.38,.12,.38);
    if(f>0&&(kind==='apartment'||(n+i)%3===0)){
     box(stone,wx,wy-.88,wz+side*.55,ww+.46,.17,1.0);box(iron,wx,wy-.36,wz+side*1.04,ww+.46,.68,.055);
    }
   }
   for(const side of [-1,1])for(let f=0;f<floors;f++){
    const wy=base+1.6+f*3.05;box(trim,x+side*(w/2+.055),wy,z, .18,1.8,1.35);box(glass,x+side*(w/2+.165),wy,z,.08,1.53,1.1)
   }
   if(kind==='shop'){box(blue,x,base+2.83,z+front*(d/2+.14),w*.77,.43,.22);box(red,x,base+2.62,z+front*(d/2+.56),w*.77,.16,1.1)}
  }
 }
 // Trees and small green spaces between roads and buildings; keep roads and collision margins open.
 let seed=91;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<420;i++){
  const x=-171+rnd()*702,z=-169+rnd()*338;
  if(x>173&&x<227||roadClearance(x,z)<3.5||PLOTS.some(p=>Math.abs(p.x-x)<p.w/2+4&&Math.abs(p.z-z)<p.d/2+4)||Math.hypot(x-360,z)<18)continue;
  tree(x,z,3.3+rnd()*3);
 }
 // Azulejo-style local name signs are mounted outside carriageways, facing the nearest road.
 for(const l of LANDMARKS){
  const r=nearestRoad(l.x,l.z),len=Math.hypot(r.dx,r.dz)||1,nx=r.dz/len,nz=-r.dx/len,px=l.x+nx*(r.street.half+2),pz=l.z+nz*(r.street.half+2);
  const board=sign(l.name.toUpperCase(),'#e8e5ce',8);board.position.set(px,2.55,pz);board.rotation.y=Math.atan2(nx,nz);root.add(board);box(iron,px,1.15,pz,.14,2.3,.14)
 }
 for(const {geo,m,matrices} of batches.values()){
  const mesh=new T.InstancedMesh(geo,m,matrices.length);matrices.forEach((v,i)=>mesh.setMatrixAt(i,v));mesh.instanceMatrix.needsUpdate=true;root.add(mesh)
 }
 return {root,buildingCount:PLOTS.length};
}
