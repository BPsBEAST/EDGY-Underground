import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {identifyWheels} from './vehicle-rig.js?v=068';
const manifestUrl=new URL('./assets/cars/manifest.json?v=052',import.meta.url);
let manifestPromise,loaderPromise;
function manifest(){return manifestPromise??=fetch(manifestUrl,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('Manifest unavailable');return r.json()}).catch(e=>{manifestPromise=null;throw e})}
export function warmVehicleLoader(){return Promise.all([manifest(),loader()]).catch(()=>null)}
function loader(){return loaderPromise??=import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js').then(m=>new m.GLTFLoader()).catch(e=>{loaderPromise=null;throw e})}
// Imported models are small relative to the city; avoid stale animated/skinned
// mesh bounds causing pieces to pop in and out at the camera edge.
function stabilizeMeshes(root){
 root.updateMatrixWorld(true);const seen=new Set(),duplicates=[];let count=0;
 root.traverse(o=>{
  if(!o.isMesh)return;o.frustumCulled=false;count++;
  // Only remove truly identical shared geometry/material at identical world
  // transforms. Never touch skinned meshes, morphs, or different materials.
  if(o.isSkinnedMesh||o.morphTargetInfluences?.length||!o.geometry||o.children.length)return;
  const materials=(Array.isArray(o.material)?o.material:[o.material]).map(m=>m?.uuid).join(',');
  const key=o.geometry.uuid+':'+materials+':'+o.matrixWorld.elements.map(x=>Math.round(x*1e7)).join(',');
  if(seen.has(key))duplicates.push(o);else seen.add(key);
 });
 for(const o of duplicates)o.removeFromParent();
 return {meshesStabilized:count,duplicates:duplicates.length};
}
function assetMetrics(root,bytes,paint,loadMs){
 let meshes=0,triangles=0;root.traverseVisible(n=>{if(n.isMesh&&n.geometry){meshes++;const count=n.geometry.index?.count??n.geometry.attributes.position?.count??0;triangles+=Math.floor(count/3)}});
 return {meshes,triangles,bytes,paint:paint.size,loadMs:Math.round(loadMs)};
}
function dispose(root){
 const geometries=new Set(),materials=new Set(),textures=new Set();
 root.traverse(n=>{if(n.geometry)geometries.add(n.geometry);for(const m of Array.isArray(n.material)?n.material:n.material?[n.material]:[]){materials.add(m);for(const v of Object.values(m))if(v?.isTexture)textures.add(v)}});
 for(const t of textures)t.dispose();for(const m of materials)m.dispose();for(const g of geometries)g.dispose();
}
export function createExternalCars({note=()=>{},capacity=3}={}){
 let generation=0,current=null,pending=null;
 const cache=new Map();
 function detach(){if(current){current.vehicle.body.remove(current.asset.root);current.vehicle.wheels=[];current.vehicle.g.visible=false;current=null}}
 function recolor(color){if(current)for(const m of current.asset.paint)m.color.setHex(color)}
 function attach(vehicle,id,asset,color){
  detach();cache.delete(id);cache.set(id,asset);
  while(cache.size>capacity){const [key,old]=cache.entries().next().value;cache.delete(key);dispose(old.root)}
  vehicle.g.scale.set(1,1,1);vehicle.body.add(asset.root);vehicle.wheels=asset.wheels;for(const w of vehicle.wheels){w.pivot.rotation.y=0;w.spin.rotation.x=0;if(w.restY===undefined)w.restY=w.pivot.position.y;w.pivot.position.y=w.restY;w.suspension=0}vehicle.dimensions=asset.dimensions;vehicle.fitEffects?.(asset.dimensions);vehicle.body.visible=true;vehicle.g.visible=true;
  current={id,vehicle,asset};recolor(color);note('ready',asset.metrics);return true;
 }
 function select(vehicle,car,color){
  if(current?.id===car.id&&current.vehicle===vehicle){vehicle.g.scale.set(1,1,1);vehicle.g.visible=true;recolor(color);note('ready',current.asset.metrics);return Promise.resolve(true)}
  if(pending?.id===car.id&&pending.vehicle===vehicle){pending.color=color;return pending.promise}
  generation++;pending?.controller.abort();pending=null;detach();vehicle.g.visible=false;vehicle.flames.visible=false;
  if(cache.has(car.id))return Promise.resolve(attach(vehicle,car.id,cache.get(car.id),color));
  const task={id:car.id,vehicle,color,token:generation,controller:new AbortController()};pending=task;note('loading');
  task.promise=(async()=>{
   let root=null;const started=performance.now();const timeout=setTimeout(()=>task.controller.abort(),45000);
   try{
    const entry=(await manifest())[car.id];if(task.token!==generation)return false;
    if(!entry||!/^[-a-z0-9]+\.glb$/i.test(entry.file))throw Error('Model not registered');
    const url=new URL(entry.file,manifestUrl);if(entry.revision)url.searchParams.set('v',entry.revision);
    const [response,gl]=await Promise.all([fetch(url,{signal:task.controller.signal,cache:entry.revision?'force-cache':'no-cache'}),loader()]);
    if(!response.ok)throw Error('Model download failed: '+response.status);
    const data=await response.arrayBuffer(),downloadMs=performance.now()-started;if(task.token!==generation)return false;if(task.controller.signal.aborted)throw Error('Model load timed out');
    const parseStart=performance.now();const gltf=await gl.parseAsync(data,new URL('.',url).href);root=gltf.scene;const parseMs=performance.now()-parseStart;
    if(task.token!==generation){dispose(root);return false}if(task.controller.signal.aborted)throw Error('Model load timed out');
    const unwanted=[];root.traverse(o=>{if(o.isCamera||o.isLight)unwanted.push(o)});for(const o of unwanted)o.removeFromParent();
    const orient=new T.Group();orient.add(root);orient.rotation.x=Number(entry.pitch)||0;
    const aligned=new T.Group();aligned.add(orient);aligned.rotation.y=Number(entry.yaw)||0;
    aligned.updateMatrixWorld(true);const bounds=new T.Box3().setFromObject(aligned,true),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3());
    if(!Number.isFinite(size.z)||size.z<=0||size.y<=0)throw Error('Invalid vehicle bounds');
    const scale=(Number(entry.length)||4.5)/size.z;
    const wrapper=new T.Group();wrapper.add(aligned);aligned.scale.setScalar(scale);aligned.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
    // Explicit, untextured paint materials found in the current GLB metadata.
    const extraPaint={gt3rs:['Paint11Mtl','Paint1Mtl','Paint21Mtl','Paint2Mtl'],gc8:['Body1Mtl']}[car.id]||[];
    const paint=new Set();root.traverse(o=>{if(!o.isMesh)return;for(const m of Array.isArray(o.material)?o.material:[o.material]){if(m?.color&&!m.map&&(extraPaint.includes(m.name)||/^(car[_ .-]?body[_ .-]?paint|body[_ .-]?paint|paint|carosserie|carpaint)(?:[_. -].*|[0-9]+)?$/i.test(m.name||'')))paint.add(m)}});
    wrapper.updateMatrixWorld(true);const stability=stabilizeMeshes(wrapper);const dimensions={length:size.z*scale,width:size.x*scale,height:size.y*scale};
    const rigStart=performance.now();const wheels=identifyWheels(wrapper,dimensions.length,dimensions.width,car.id);
    const metrics={...assetMetrics(wrapper,data.byteLength,paint,performance.now()-started),wheels:wheels.length,downloadMs:Math.round(downloadMs),parseMs:Math.round(parseMs),rigMs:Math.round(performance.now()-rigStart),...stability};const result=attach(vehicle,car.id,{root:wrapper,paint,metrics,wheels,dimensions},task.color);root=null;return result;
   }catch(e){if(root)dispose(root);if(task.token===generation){vehicle.g.visible=false;note('error',{message:task.controller.signal.aborted?'Download timed out. Retry.':String(e.message||e)});console.warn('Vehicle import',car.id,e)}return false}
   finally{clearTimeout(timeout);if(pending===task)pending=null}
  })();return task.promise;
 }
 return {select,recolor,get loading(){return pending!==null},clear(){generation++;pending?.controller.abort();pending=null;detach();for(const asset of cache.values())dispose(asset.root);cache.clear()}};
}
