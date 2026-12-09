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
export function identifyWheels(root,length,width){
 root.updateMatrixWorld(true);
 let hasSkin=false;root.traverse(o=>{if(o.isSkinnedMesh||o.isBone)hasSkin=true});
 if(hasSkin)return [];
 const candidates=[];
 root.traverse(o=>{
  if(o===root||!/(wheel|tyre|tire|rim|jante|pneu|roue)/i.test(o.name||'')||/(steer|spare|caliper|brake|disc|disk|logo|cover|arch|well)/i.test(o.name||''))return;
  const b=new T.Box3().setFromObject(o,true),s=b.getSize(new T.Vector3()),c=b.getCenter(new T.Vector3());
  const slot=classifyWheel({x:c.x,y:c.y,z:c.z,dx:s.x,dy:s.y,dz:s.z},length,width);
  if(!slot)return;
  // Reject shear: Object3D.attach cannot preserve arbitrary non-orthogonal transforms.
  const e=o.matrixWorld.elements,axes=[new T.Vector3(e[0],e[1],e[2]),new T.Vector3(e[4],e[5],e[6]),new T.Vector3(e[8],e[9],e[10])];
  if(axes.some(v=>v.length()<1e-8))return;axes.forEach(v=>v.normalize());
  if(Math.abs(axes[0].dot(axes[1]))>.001||Math.abs(axes[0].dot(axes[2]))>.001||Math.abs(axes[1].dot(axes[2]))>.001)return;
  candidates.push({o,c,s,slot});
 });
 const top=candidates.filter(a=>!candidates.some(b=>{if(a===b||a.slot!==b.slot)return false;for(let p=a.o.parent;p;p=p.parent)if(p===b.o)return true;return false}));
 const groups=['FP','FN','RP','RN'].map(slot=>top.filter(c=>c.slot===slot));
 if(groups.some(g=>g.length!==1))return [];
 const all=groups.map(g=>g[0]);
 // Require mirrored pairs, matching diameters and independent axle positions.
 for(const [a,b] of [[all[0],all[1]],[all[2],all[3]]]){
  if(Math.abs(a.c.z-b.c.z)>.16||Math.abs(a.c.y-b.c.y)>.12||Math.abs(a.c.x+b.c.x)>.22||Math.abs(a.s.y-b.s.y)>.15)return [];
 }
 if(all[0].c.z-all[2].c.z<length*.40)return [];
 return all.map(({o,c,s,slot})=>{
  const pivot=new T.Group(),spin=new T.Group();pivot.position.copy(c);root.add(pivot);pivot.add(spin);root.updateMatrixWorld(true);
  spin.attach(o);
  return {pivot,spin,front:slot[0]==='F',radius:Math.max(.13,(s.y+s.z)/4)};
 });
}
