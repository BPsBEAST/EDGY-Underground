import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
const manifestUrl=new URL('./assets/cars/manifest.json',import.meta.url);
let manifestPromise,loaderPromise;
function manifest(){return manifestPromise??=fetch(manifestUrl).then(r=>r.ok?r.json():{}).catch(()=>({}))}
function loader(){return loaderPromise??=import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js').then(m=>new m.GLTFLoader())}
function dispose(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(n=>{if(n.geometry)geometries.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:n.material?[n.material]:[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}});
 for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();
}
function fallback(vehicle,visible){vehicle.body.visible=visible;for(const w of vehicle.wheels)w.pivot.visible=visible}
export function createExternalCars({note=()=>{}}={}){
 let generation=0,current=null,pendingId=null,pendingVehicle=null,pendingColor=0xffffff;
 function release(){if(current){current.vehicle.g.remove(current.root);fallback(current.vehicle,true);dispose(current.root);current=null}}
 function recolor(color){
  if(!current)return;for(const m of current.paint)m.color.setHex(color);
 }
 async function select(vehicle,car,color){
  if(current?.id===car.id&&current.vehicle===vehicle){vehicle.g.scale.set(1,1,1);recolor(color);note('IMPORTED 3D MODEL');return}
  if(pendingId===car.id&&pendingVehicle===vehicle){pendingColor=color;return}
  const token=++generation;pendingId=car.id;pendingVehicle=vehicle;pendingColor=color;release();fallback(vehicle,true);
  try{
   const entry=(await manifest())[car.id];if(token!==generation)return;
   if(!entry||!/^[-a-z0-9]+\.glb$/i.test(entry.file))return;
   note('LOADING 3D MODEL…');
   const gltf=await (await loader()).loadAsync(new URL(entry.file,manifestUrl).href);
   const root=gltf.scene;if(token!==generation){dispose(root);return}
   const unwanted=[];root.traverse(o=>{if(o.isCamera||o.isLight)unwanted.push(o)});for(const o of unwanted)o.removeFromParent();
   const orient=new T.Group();orient.add(root);orient.rotation.x=Number(entry.pitch)||0;
   const aligned=new T.Group();aligned.add(orient);aligned.rotation.y=Number(entry.yaw)||0;
   aligned.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(aligned,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
   if(!Number.isFinite(size.z)||size.z<=0||size.y<=0){dispose(aligned);throw new Error('Invalid vehicle bounds')}
   const length=Number(entry.length)||4.5,scale=length/size.z;
   const wrapper=new T.Group();wrapper.add(aligned);aligned.scale.setScalar(scale);aligned.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
   const paint=new Set();root.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m?.color&&!m.map&&/^(car[_ .-]?body[_ .-]?paint|body[_ .-]?paint|paint|carosserie|carpaint)(?:[_. -].*)?$/i.test(m.name||''))paint.add(m)}});
   current={id:car.id,vehicle,root:wrapper,paint};vehicle.g.scale.set(1,1,1);vehicle.g.add(wrapper);fallback(vehicle,false);recolor(pendingColor);note('IMPORTED 3D MODEL');
  }catch(e){if(token===generation){fallback(vehicle,true);note('CONCEPT MODEL · IMPORT FAILED');console.warn('Vehicle import',car.id,e)}}
  finally{if(token===generation){pendingId=null;pendingVehicle=null}}
 }
 return {select,recolor,clear(){generation++;pendingId=null;pendingVehicle=null;release()}};
}
