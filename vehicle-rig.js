import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';
import {SLOTS,partitionCorners} from './gt3-motion.mjs?v=068';

// Conservative detection: never split a combined mesh or reparent a skinned model.
// All four independently named, plausible wheel assemblies must be present.
export function classifyWheel(box,length,width){
 const {x,y,z,dx,dy,dz}=box;
 if(![x,y,z,dx,dy,dz,length,width].every(Number.isFinite)||length<=0||width<=0)return null;
 if(Math.abs(x)<width*.24||Math.abs(z)<length*.19||y<.09||y>.65)return null;
 if(dy<.22||dy>1.05||dz<.22||dz>1.05||dx>.8||dx<.035||Math.abs(dy-dz)>Math.max(dy,dz)*.35)return null;
 return (z>0?'F':'R')+(x>0?'P':'N');
}
// Named wheel layouts derived from actual GLB node trees. No automatic reparenting
// of unverified cars. Names are normalized because GLTFLoader sanitizes punctuation.
export const WHEEL_LAYOUTS={
 s13:['FL_15','FR_29','RL_22','RR_36'].map(parent=>({parent,primary:/^tyre/i,spin:/^(rim|tyre|disc)/i,steer:/^cal/i})),
 ek9:['FLWHEEL_2','FRWHEEL_5','RLWHEEL_4','RRWHEEL_6'].map(name=>({primary:name,spin:[name]})),
 clio19:['Cylinder','Cylinder.002','Cylinder.001','Cylinder.003'].map(name=>({primary:name,spin:[name]})),
 evo9:['fl','fr','bl','br'].map(s=>({primary:'x0_tyre_'+s,spin:['x0_tyre_'+s,'x0_wheel_'+s,'x0_disc_'+s],steer:['x0_hub_caliper_'+s]}))
};
const canonical=s=>String(s||'').toLowerCase().replace(/[^a-z0-9]/g,'');
function findNamed(root,name){const hits=[];root.traverse(o=>{if(canonical(o.name)===canonical(name))hits.push(o)});return hits.length===1?hits[0]:null}
function matchChildren(parent,pattern){return parent.children.filter(o=>pattern.test(o.name||''))}
function orthogonal(o){
 const e=o.matrixWorld.elements,axes=[new T.Vector3(e[0],e[1],e[2]),new T.Vector3(e[4],e[5],e[6]),new T.Vector3(e[8],e[9],e[10])];
 if(axes.some(v=>v.length()<1e-8))return false;axes.forEach(v=>v.normalize());
 return Math.abs(axes[0].dot(axes[1]))<.001&&Math.abs(axes[0].dot(axes[2]))<.001&&Math.abs(axes[1].dot(axes[2]))<.001;
}
// Infer a pre-turned wheel's horizontal axle from tire vertex covariance.
// The narrow horizontal principal axis is the axle, not the rolling direction.
function axleYaw(o){
 let n=0,sx=0,sz=0,sxx=0,szz=0,sxz=0;const v=new T.Vector3();
 o.traverse(mesh=>{const p=mesh.geometry?.attributes?.position;if(!mesh.isMesh||!p)return;
  const stride=Math.max(1,Math.floor(p.count/2500));for(let i=0;i<p.count;i+=stride){v.fromBufferAttribute(p,i).applyMatrix4(mesh.matrixWorld);n++;sx+=v.x;sz+=v.z;sxx+=v.x*v.x;szz+=v.z*v.z;sxz+=v.x*v.z}
 });
 if(n<12)return 0;const a=sxx/n-(sx/n)**2,b=sxz/n-sx*sz/n**2,d=szz/n-(sz/n)**2;
 if(![a,b,d].every(Number.isFinite))return 0;
 const major=.5*Math.atan2(2*b,a-d);let x=-Math.sin(major),z=Math.cos(major);if(x<0){x=-x;z=-z}
 const yaw=Math.atan2(-z,x);return Math.abs(yaw)<.75?yaw:0;
}
export function identifyWheels(root,length,width,id){
 const layout=WHEEL_LAYOUTS[id];
 root.updateMatrixWorld(true);
 let hasSkin=false;root.traverse(o=>{if(o.isSkinnedMesh||o.isBone)hasSkin=true});if(hasSkin)return [];
 if(id==='gt3rs'||id==='e46'||id==='996')return rigMergedWheels(root,length,width,id);
 const plan=[];
 if(!layout)return identifyNamedWheels(root,length,width);
 for(const spec of layout){
  let primary,spin,steer;
  if(spec.parent){const parent=findNamed(root,spec.parent);if(!parent)return [];const p=matchChildren(parent,spec.primary);if(p.length!==1)return [];primary=p[0];spin=matchChildren(parent,spec.spin);steer=matchChildren(parent,spec.steer)}
  else{primary=findNamed(root,spec.primary);spin=spec.spin.map(n=>findNamed(root,n));steer=(spec.steer||[]).map(n=>findNamed(root,n))}
  if(!primary||!spin.length||[...spin,...steer].some(o=>!o||!orthogonal(o)))return [];
  const b=new T.Box3().setFromObject(primary,true),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
  const slot=classifyWheel({x:c.x,y:c.y,z:c.z,dx:s.x,dy:s.y,dz:s.z},length,width);
  if(!slot)return [];
  // Validate all selected geometry remains local to this wheel.
  for(const o of [...spin,...steer]){const ob=new T.Box3().setFromObject(o,true),oc=ob.getCenter(new T.Vector3()),os=ob.getSize(new T.Vector3());if(![oc.x,oc.y,oc.z,os.x,os.y,os.z].every(Number.isFinite)||oc.distanceTo(c)>.45||Math.max(os.x,os.y,os.z)>1.15)return []}
  plan.push({spin,steer,c,s,slot,yaw:axleYaw(primary)});
 }
 if(new Set(plan.map(p=>p.slot)).size!==4)return [];
 const unique=new Set(plan.flatMap(p=>[...p.spin,...p.steer]));if(unique.size!==plan.reduce((n,p)=>n+p.spin.length+p.steer.length,0))return [];
 const all=['FP','FN','RP','RN'].map(slot=>plan.find(p=>p.slot===slot));
 for(const [a,b] of [[all[0],all[1]],[all[2],all[3]]])if(Math.abs(a.c.z-b.c.z)>.16||Math.abs(a.c.y-b.c.y)>.12||Math.abs(a.c.x+b.c.x)>.22||Math.abs(a.s.y-b.s.y)>.15)return [];
 if(all[0].c.z-all[2].c.z<length*.40)return [];
 return mountWheels(root,all);
}
// For additional imported cars, accept only complete, separately named and
// geometrically verified assemblies. Never cut body geometry or skin hierarchies.
function identifyNamedWheels(root,length,width){
 const slots=new Map();
 root.traverse(o=>{
  if(!/wheel|tyre|tire|rim|jante|pneu/i.test(o.name||'')||/steering|spare|cover|arch|well|house|caliper|brake|disc|hub/i.test(o.name||'')||!orthogonal(o))return;
  const b=new T.Box3().setFromObject(o,true),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
  const slot=classifyWheel({x:c.x,y:c.y,z:c.z,dx:s.x,dy:s.y,dz:s.z},length,width);
  if(!slot)return;
  const primary=/tyre|tire|pneu/i.test(o.name||''),score=(primary?3:1)+(o.isMesh?0:1);
  if(!slots.has(slot))slots.set(slot,[]);
  slots.get(slot).push({o,c,s,score,primary});
 });
 const all=[];
 for(const slot of ['FP','FN','RP','RN']){
  const candidates=slots.get(slot)||[];
  const outer=candidates.filter(a=>!candidates.some(b=>a!==b&&isAncestor(b.o,a.o)));
  if(!outer.length)return [];
  // Prefer a complete wheel group or a tire as anchor. Sibling rim pieces can
  // be included only if their bounds and centres match that same corner.
  outer.sort((a,b)=>b.score-a.score||b.s.y-a.s.y);
  const a=outer[0];if(!a.primary&&a.o.isMesh&&!/wheel/i.test(a.o.name))return [];
  if(a.s.y<.35||a.s.z<.35)return [];
  const spin=outer.filter(b=>b.c.distanceTo(a.c)<.12&&b.s.y<=a.s.y*1.12&&b.s.z<=a.s.z*1.12).map(b=>b.o);
  if(spin.length!==outer.length)return [];
  // Reject suspicious geometry that contains fixed brake calipers inside a
  // proposed rotating assembly, rather than spinning the brake hardware.
  let unsafe=false;for(const o of spin)o.traverse(n=>{if(/caliper|brake[_ -]?cal/i.test(n.name||''))unsafe=true});
  if(unsafe)return [];
  all.push({spin,steer:[],c:a.c,s:a.s,slot,yaw:axleYaw(a.o)});
 }
 for(const [a,b] of [[all[0],all[1]],[all[2],all[3]]])if(Math.abs(a.c.z-b.c.z)>.12||Math.abs(a.c.y-b.c.y)>.10||Math.abs(a.c.x+b.c.x)>.17||Math.abs(a.s.y-b.s.y)>.12)return [];
 if(all[0].c.z-all[2].c.z<length*.40)return [];
 return mountWheels(root,all);
}
function isAncestor(a,b){for(let p=b.parent;p;p=p.parent)if(p===a)return true;return false}
function mountWheels(root,all){
 const wheelbase=(all[0].c.z+all[1].c.z-all[2].c.z-all[3].c.z)/2;
 const track=(Math.abs(all[0].c.x-all[1].c.x)+Math.abs(all[2].c.x-all[3].c.x))/2;
 return all.map(({spin:parts,steer,c,s,slot,yaw})=>{
  const pivot=new T.Group(),axis=new T.Group(),spin=new T.Group();pivot.position.copy(c);axis.rotation.y=yaw;root.add(pivot);pivot.add(axis);axis.add(spin);root.updateMatrixWorld(true);
  for(const o of parts)spin.attach(o);for(const o of steer)pivot.attach(o);
  return {pivot,spin,front:slot[0]==='F',radius:Math.max(.13,s.y/2),treadWidth:Math.min(.38,Math.max(.15,s.x)),x:c.x,z:c.z,wheelbase,track,baseYaw:yaw};
 });
}

// Inspected merged GLBs: GT3 RS 3bd58c680a20 and E46 5223aaaba823.
// E46: 4 rubber tires, 4 metal rims (3+1 meshes), rotating discs and inner tire faces; fixed brake_disc1.
// Tire1Mtl contains 4 tires; Paint1Mtl contains 4 individual rims;
// Wheel01lf0161Mtl and Trim1Mtl are merged rotating rim details.
// Caliper and hub materials follow steering/suspension but never spin.
// 996 GLB fc12b8229238: seven rotating merged materials, four corners each; brake supports stay fixed to steering pivots.
const TURBO_SPIN=new Set(['brakedisk','rim1','rim2','rim_bolts','rim_emblem','tire','tire_side']),TURBO_STEER=new Set(['suport']);
const GT3_SPIN=new Set(['Tire1Mtl','Paint1Mtl','Wheel01lf0161Mtl','Trim1Mtl']);
const GT3_STEER=new Set(['Caliperlf0011Mtl','Caliperlf0021Mtl','Paint2Mtl','Hub1Mtl']);
function compactGeometry(geometry,indices){
 const map=new Map(),vertices=[],remap=[];
 for(const index of indices){if(!map.has(index)){map.set(index,vertices.length);vertices.push(index)}remap.push(map.get(index))}
 const g=new T.BufferGeometry();
 for(const [name,attr] of Object.entries(geometry.attributes)){
  const source=attr.isInterleavedBufferAttribute?attr.data.array:attr.array;
  const stride=attr.isInterleavedBufferAttribute?attr.data.stride:attr.itemSize,offset=attr.isInterleavedBufferAttribute?attr.offset:0;
  const array=new source.constructor(vertices.length*attr.itemSize);
  for(let i=0;i<vertices.length;i++)for(let k=0;k<attr.itemSize;k++)array[i*attr.itemSize+k]=source[vertices[i]*stride+offset+k];
  g.setAttribute(name,new T.BufferAttribute(array,attr.itemSize,attr.normalized))
 }
 g.setIndex(remap);g.computeBoundingBox();g.computeBoundingSphere();return g;
}
function rigMergedWheels(root,length,width,id){
 const e46=id==='e46',turbo=id==='996',spinMaterials=turbo?TURBO_SPIN:e46?new Set(['rubber.001','wheel_metal.002','brake_disc','nothing.']):GT3_SPIN,steerMaterials=turbo?TURBO_STEER:e46?new Set(['brake_disc1']):GT3_STEER,tireMaterial=turbo?'tire':e46?'rubber.001':'Tire1Mtl';
 const selected=[];root.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material)&&(spinMaterials.has(o.material?.name)||steerMaterials.has(o.material?.name)))selected.push(o)});
 if(turbo){if(selected.length!==8||![...spinMaterials,...steerMaterials].every(n=>selected.filter(o=>o.material.name===n).length===1))return []}else if(e46){if(selected.length!==6||selected.filter(o=>o.material.name==='wheel_metal.002').length!==2||![...spinMaterials,...steerMaterials].every(n=>selected.some(o=>o.material.name===n)))return []}else if(selected.filter(o=>o.material.name==='Tire1Mtl').length!==1||selected.filter(o=>o.material.name==='Paint1Mtl').length!==4||!['Wheel01lf0161Mtl','Trim1Mtl','Caliperlf0011Mtl','Caliperlf0021Mtl','Paint2Mtl','Hub1Mtl'].every(n=>selected.some(o=>o.material.name===n)))return [];
 const plans=Object.fromEntries(SLOTS.map(slot=>[slot,{slot,spin:[],steer:[],tire:null}]));
 const staged=[],vector=new T.Vector3();
 function reject(){for(const part of staged)part.mesh.geometry.dispose();return []}
 for(const o of selected){
  if(o.isSkinnedMesh||o.morphTargetInfluences?.length||!orthogonal(o)||!o.geometry?.attributes.position)return reject();
  const g=o.geometry,position=g.attributes.position,indices=g.index?Array.from(g.index.array):Array.from({length:position.count},(_,i)=>i);
  const coords=Array.from({length:position.count},(_,i)=>{vector.fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld);return [vector.x,vector.z]});
  const groups=partitionCorners(indices,i=>coords[i]);if(!groups)return reject();
  for(const slot of SLOTS){
   if(!groups[slot].length)continue;
   const part=new T.Mesh(compactGeometry(g,groups[slot]),o.material);part.name=o.name+'_'+slot;part.frustumCulled=false;part.castShadow=o.castShadow;part.receiveShadow=o.receiveShadow;
   part.position.copy(o.position);part.quaternion.copy(o.quaternion);part.scale.copy(o.scale);
   // Obtain exact wrapper-space bounds before touching the original hierarchy.
   const b=new T.Box3(),pp=part.geometry.attributes.position;
   for(let i=0;i<pp.count;i++)b.expandByPoint(vector.fromBufferAttribute(pp,i).applyMatrix4(o.matrixWorld));
   const c=b.getCenter(new T.Vector3()),s=b.getSize(new T.Vector3());
   staged.push({source:o,mesh:part,c,s,slot,material:o.material.name});
   const plan=plans[slot];(spinMaterials.has(o.material.name)?plan.spin:plan.steer).push(part);
   if(o.material.name===tireMaterial){if(plan.tire)return reject();plan.tire={c,s}}
  }
 }
 const all=SLOTS.map(slot=>plans[slot]);
 for(const plan of all){
  if(!plan.tire||plan.spin.length!==(turbo?7:4)||plan.steer.length!==(e46||turbo?1:4))return reject();
  const {c,s}=plan.tire;if(classifyWheel({x:c.x,y:c.y,z:c.z,dx:s.x,dy:s.y,dz:s.z},length,width)!==plan.slot)return reject();
  plan.c=c;plan.s=s;plan.yaw=0;
  for(const part of staged.filter(p=>p.slot===plan.slot)){if(part.c.distanceTo(c)>.40||Math.max(part.s.x,part.s.y,part.s.z)>.90)return reject()}
 }
 for(const [a,b] of [[all[0],all[1]],[all[2],all[3]]])if(Math.abs(a.c.z-b.c.z)>.03||Math.abs(a.c.y-b.c.y)>.03||Math.abs(a.c.x+b.c.x)>.04)return reject();
 if(all[0].c.z-all[2].c.z<length*.40)return reject();
 // Commit only after every corner and component is validated. Preserve materials
 // and all per-vertex attributes; originals are removed, not hidden/duplicated.
 for(const {source,mesh} of staged)source.parent.add(mesh);
 for(const o of selected){o.removeFromParent();let shared=false;root.traverse(n=>{if(n.geometry===o.geometry)shared=true});if(!shared)o.geometry.dispose()}
 root.updateMatrixWorld(true);
 return mountWheels(root,all);
}
