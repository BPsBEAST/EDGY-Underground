// Shared city layout, independent of Three.js and the career save.
export const WORLD={minX:-180,maxX:540,minZ:-540,maxZ:180};
export const RIVER={name:'Rio Cavalum',west:180,east:220,bridgeHalf:12};
export const ROAD_X=[-120,0,120,240,360,480],ROAD_Z=[-120,0,120];
export const CITIES=[{id:'santa',name:'Santa Marta City',x:0,z:0},{id:'penafiel',name:'Penafiel City',x:360,z:0},{id:'comba',name:'Santa Comba City',x:180,z:-350}];
export const BRIDGES=[{z:-120,name:'Ponte de Santa Marta'},{z:0,name:'Ponte do Cavalum'},{z:120,name:'Ponte de Penafiel'}];
export const DISTRICTS = [
  {id:'neon',city:'santa',name:'Centro Histórico',x:-60,z:-60,color:'#ff52ba',material:1,height:[18,35],landmark:{name:'Praça de Santa Marta',x:-36,z:0,dx:24,dz:24,face:1}},
  {id:'skyline',city:'santa',name:'Bairro da Igreja',x:60,z:-60,color:'#65d9ff',material:0,height:[38,76],landmark:{name:'Largo da Igreja',x:36,z:0,dx:-24,dz:24,face:1}},
  {id:'iron',city:'santa',name:'Zona Industrial',x:-60,z:60,color:'#ffb86b',material:2,height:[6,14],landmark:{name:'Oficinas de Santa Marta',x:-36,z:120,dx:24,dz:24,face:1}},
  {id:'after',city:'santa',name:'Bairro da Estação',x:60,z:60,color:'#ad92ff',material:1,height:[12,26],landmark:{name:'Estação de Santa Marta',x:36,z:120,dx:-24,dz:24,face:1}},
  {id:'riverside',city:'penafiel',name:'Marginal do Cavalum',x:300,z:-60,color:'#47e1c0',material:2,height:[8,17],landmark:{name:'Parque do Cavalum',x:276,z:0,dx:-24,dz:24}},
  {id:'centre',city:'penafiel',name:'Centro de Penafiel',x:420,z:-60,color:'#65d9ff',material:0,height:[25,56],landmark:{name:'Praça de Penafiel',x:444,z:0,dx:24,dz:24}},
  {id:'customs',city:'penafiel',name:'Zona das Oficinas',x:300,z:60,color:'#ffb86b',material:2,height:[7,15],landmark:{name:'Oficinas do Cavalum',x:276,z:120,dx:-24,dz:24}},
  {id:'heights',city:'penafiel',name:'Bairro Alto',x:420,z:60,color:'#ad92ff',material:1,height:[17,32],landmark:{name:'Miradouro de Penafiel',x:444,z:120,dx:24,dz:24}},
  {id:'comba-old',city:'comba',name:'Centro de Santa Comba',x:100,z:-410,color:'#65d9ff',material:0,height:[12,26],landmark:{name:'Praça de Santa Comba',x:124,z:-350,dx:24,dz:24}},
  {id:'comba-hills',city:'comba',name:'Alto da Serra',x:260,z:-410,color:'#ad92ff',material:1,height:[10,24],landmark:{name:'Miradouro da Serra',x:284,z:-350,dx:24,dz:24}},
  {id:'comba-market',city:'comba',name:'Bairro do Mercado',x:100,z:-290,color:'#ffb86b',material:2,height:[8,18],landmark:{name:'Mercado de Santa Comba',x:124,z:-230,dx:24,dz:24}},
  {id:'comba-pines',city:'comba',name:'Pinhal de Santa Comba',x:260,z:-290,color:'#47e1c0',material:2,height:[6,15],landmark:{name:'Parque do Pinhal',x:284,z:-230,dx:24,dz:24}}
];
export function cityAt(x,z=0){return z<-180?CITIES[2]:x<180?CITIES[0]:x>220?CITIES[1]:null}
export function bridgeAt(x,z){return z>=-180&&x>=178&&x<=222?BRIDGES.find(b=>Math.abs(z-b.z)<12)||null:null}
export function worldBlocked(x,z){
 return x<-175||x>535||z<-535||z>175||(z<-175&&(x<20||x>380))||(z>=-180&&x>178&&x<222&&!BRIDGES.some(b=>Math.abs(z-b.z)<=9.5));
}
export function districtAt(x,z){
 const c=cityAt(x,z)||CITIES[x<200?0:1];
 return DISTRICTS.find(d=>d.city===c.id&&(d.x<c.x)===(x<c.x)&&(d.z<c.z)===(z<c.z));
}
export function discoverAt(x,z,visited,radius=18) {
  const found=DISTRICTS.find(d=>!visited.has(d.id)&&Math.hypot(x-d.landmark.x,z-d.landmark.z)<=radius);
  if(found)visited.add(found.id);
  return found||null;
}
export function blockHeight(d,random,isLandmark=false) {
  const [lo,hi]=d.height;
  return isLandmark&&['skyline','centre'].includes(d.id)?hi:lo+(hi-lo)*Math.max(0,Math.min(1,random));
}
