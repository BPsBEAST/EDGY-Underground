import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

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
  return {pivot,spin,front:slot[0]==='F',radius:Math.max(.13,s.y/2),x:c.x,z:c.z,wheelbase,track,baseYaw:yaw};
 });
}
