// Fictional northern Portuguese street plan. Coordinates are shared by rendering, minimap and plot validation.
import {ROAD_X,ROAD_Z,WORLD,DISTRICTS,worldBlocked} from './city-layout.mjs?v=086';
import {SPAWN_GARAGE,inSpawnGarage} from './spawn-garage.mjs?v=086';
function smooth(points){
 let p=points;
 for(let k=0;k<3;k++){
  const out=[p[0]];
  for(let i=1;i<p.length;i++){
   const a=p[i-1],b=p[i];
   out.push([a[0]*.75+b[0]*.25,a[1]*.75+b[1]*.25],[a[0]*.25+b[0]*.75,a[1]*.25+b[1]*.75]);
  }out.push(p.at(-1));p=out.filter((v,i)=>!i||Math.hypot(v[0]-out[i-1][0],v[1]-out[i-1][1])>.001);
 }
 return p;
}
const road=(id,half,points,curved=false)=>({id,half,points:curved?smooth(points):points});
const eastNodes=[
 [[240,-120],[350,-103],[475,-135],[512,-117]],
 [[240,0],[360,0],[470,24],[512,10]],
 [[240,120],[345,137],[465,108],[512,132]]
];
const combaNodes=[
 [[43,-465],[122,-485],[239,-480],[352,-460]],
 [[48,-350],[121,-351],[241,-345],[350,-350]],
 [[46,-235],[120,-230],[244,-230],[350,-237]]
];
export const STREETS=[
 ...[-120,0,120].map(x=>road('santa-ns-'+x,10,[[x,-153],[x,153]])),
 ...ROAD_Z.map(z=>road('cross-'+z,10,[[-153,z],[240,z]])),
 ...eastNodes.flatMap((row,i)=>row.slice(1).map((b,j)=>{
  const a=row[j],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2+([1,-1,1][(i+j)%3])*(j===0?12:19)];
  return road('penafiel-ew-'+i+'-'+j,8,[a,mid,b],true);
 })),
 ...[0,1,2].flatMap(j=>[
  road('penafiel-north-'+j,7,[ [eastNodes[0][j][0]+(j===0?4:12),-153],eastNodes[0][j]],false),
  ...[0,1].map(i=>{
   const a=eastNodes[i][j],b=eastNodes[i+1][j];
   return road('penafiel-ns-'+j+'-'+i,7,[a,[(a[0]+b[0])/2+(j%2?25:-12),(a[1]+b[1])/2],b],true);
  }),
  road('penafiel-south-'+j,7,[eastNodes[2][j],[eastNodes[2][j][0]+(j%2?-15:8),153]])
 ]),
 // Closed perimeter loops, inset from the playable boundary.
 ...[-153,153].flatMap(z=>[
  road('santa-outer-west-'+z,6.5,[[-153,z<0?-120:120],[-148,z],[-120,z]],true),
  road('santa-outer-mid-a-'+z,7,[[-120,z],[-64,z+(z<0?-5:5)],[0,z]],true),
  road('santa-outer-mid-b-'+z,7,[[0,z],[64,z+(z<0?5:-5)],[120,z]],true),
  road('santa-outer-east-'+z,6.5,[[120,z],[152,z<0?-143:143],[153,z<0?-120:120],[120,z<0?-120:120]],true)
 ]),
 ...[[-120,0],[0,120]].map(([a,b])=>road('santa-west-ring-'+a,6.5,[[-153,a],[-160,(a+b)/2],[-153,b]],true)),
 // North/south ring links join the existing eastern connectors at their exact endpoints.
 ...[-153,153].flatMap(z=>{
  const i=z<0?0:2,ends=[0,1,2].map(j=>[eastNodes[i][j][0]+(z<0?(j===0?4:12):(j%2?-15:8)),z]);
  return [
   ...ends.slice(1).map((b,j)=>road('penafiel-ring-'+z+'-'+j,6.5,[ends[j],[(ends[j][0]+b[0])/2,z+(z<0?-5:5)],b],true)),
   road('penafiel-ring-corner-'+z,6.5,[ends[2],[512,z],[512,eastNodes[i][3][1]]],true),
   road('penafiel-ring-west-'+z,6, [ends[0],[233,z<0?-141:141],eastNodes[i][0]],true)
  ];
 }),
 ...[[0,1],[1,2]].map(([a,b])=>road('penafiel-ring-east-'+a,7,[eastNodes[a][3],[519,(eastNodes[a][3][1]+eastNodes[b][3][1])/2],eastNodes[b][3]],true)),
 road('via-regional-leste',7,[[350,-103],[385,-118],[425,-106],[475,-135]],true),
 road('rua-da-igreja',4.5,[[-120,-65],[-89,-78],[-65,-52],[-32,-40],[0,-55]],true),
 road('rua-das-flores',4.5,[[0,-88],[34,-70],[48,-35],[83,-29],[120,-46]],true),
 road('rua-da-estacao',4.5,[[-120,52],[-85,44],[-61,70],[-30,84],[0,62]],true),
 road('rua-do-moinho',4.5,[[0,38],[31,55],[64,47],[86,76],[120,82]],true),
 road('marginal-santa-n',5,[[120,-120],[156,-98],[164,-48],[158,-18],[150,0]],true),
 road('marginal-santa-s',5,[[150,0],[164,36],[158,79],[158,104],[120,120]],true),
 road('rua-do-parque',4.5,[[350,-103],[390,-75],[411,-40],[452,-8],[470,24]],true),
 road('rua-dos-castanheiros',4.5,[[360,0],[395,32],[420,60],[465,108]],true),
 ...combaNodes.flatMap((row,i)=>row.slice(1).map((b,j)=>{const a=row[j];return road('comba-ew-'+i+'-'+j,8,[a,[(a[0]+b[0])/2,(a[1]+b[1])/2+(i===1?-12:14)*(j%2?1:-1)],b],true)})),
 ...[0,1,2,3].flatMap(j=>[0,1].map(i=>{const a=combaNodes[i][j],b=combaNodes[i+1][j];return road('comba-ns-'+j+'-'+i,7,[a,[(a[0]+b[0])/2+(j%2?18:-16),(a[1]+b[1])/2],b],true)})),
 ...[0,2].flatMap(i=>[1,2].map(j=>{const a=combaNodes[i][j],b=combaNodes[i][j+1];return road('comba-ring-'+i+'-'+j,6,[a,[(a[0]+b[0])/2,i===0?-512:-205],b],true)})),
 road('comba-rua-mercado',5,[[121,-351],[152,-310],[190,-270],[244,-230]],true),
 road('comba-rua-serra',5,[[239,-480],[275,-429],[310,-385],[350,-350]],true),
 road('comba-rua-pinhal',5,[[241,-345],[280,-307],[320,-278],[350,-237]],true),
 // New local roads connect existing junctions rather than ending in empty terrain.
 road('comba-rua-das-vinhas',5.5,[[43,-465],[78,-426],[100,-384],[121,-351]],true),
 road('comba-estrada-do-miradouro',5.5,[[122,-485],[158,-441],[194,-402],[241,-345]],true),
 road('comba-rua-da-feira',5,[[48,-350],[79,-317],[91,-274],[120,-230]],true),
 road('comba-estrada-florestal',5.5,[[239,-480],[203,-440],[191,-396],[121,-351]],true),
 road('comba-link-santa',9,[[120,-153],[116,-190],[120,-230]],true),
 road('comba-link-penafiel',9,[[244,-153],[250,-190],[244,-230]],true)
];
export const ROUNDABOUT={x:360,z:0,radius:14,island:4.2};
export function segmentDistance(x,z,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));
 return Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t);
}
export function streetDistance(x,z,street){
 let d=Infinity;for(let i=1;i<street.points.length;i++)d=Math.min(d,segmentDistance(x,z,street.points[i-1],street.points[i]));return d;
}
export function roadClearance(x,z){
 let d=Infinity;for(const s of STREETS)d=Math.min(d,streetDistance(x,z,s)-s.half);
 return Math.min(d,Math.hypot(x-ROUNDABOUT.x,z-ROUNDABOUT.z)-ROUNDABOUT.radius);
}
export function nearestRoad(x,z){
 let best=null,dist=Infinity;
 for(const s of STREETS)for(let i=1;i<s.points.length;i++){
  const a=s.points[i-1],b=s.points[i],dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1))),px=a[0]+dx*t,pz=a[1]+dz*t,d=Math.hypot(x-px,z-pz);
  if(d<dist){dist=d;best={x:px,z:pz,dx,dz,street:s}}
 }return best;
}
export function makePlots(){
 let seed=903;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
 const plots=[];
 for(const [lo,hi,zlo,zhi] of [[-159,519,-159,159],[38,362,-519,-197]])for(let z=zlo;z<=zhi;z+=19)for(let x=lo;x<=hi;x+=19){
  const px=x+(rnd()-.5)*8,pz=z+(rnd()-.5)*8,w=8+rnd()*8,d=8+rnd()*7;
  const radius=Math.hypot(w/2,d/2)+2.4;
  if(worldBlocked(px,pz)||pz+radius>174||pz-radius<-534||px-radius<-174||px+radius>534)continue;
  if(pz>=-180&&(px<180&&px+radius>173||px>220&&px-radius<227||px>=180&&px<=220))continue;
  if(pz<-180&&(px-radius<22||px+radius>378||pz+radius>-181))continue;
  if(inSpawnGarage(px,pz,radius))continue;
  if(roadClearance(px,pz)<radius||roadClearance(px,pz)>27)continue;
  if(plots.some(p=>Math.abs(p.x-px)<(p.w+w)/2+4&&Math.abs(p.z-pz)<(p.d+d)/2+4))continue;
  const east=px>220,nearRiver=(px>125&&px<180)||(px>220&&px<280);
  const industrial=!nearRiver&&pz>65&&(px<0||px>390),kind=industrial?'workshop':east&&rnd()<.30?'apartment':rnd()<.17?'shop':'house';
  plots.push({x:px,z:pz,w,d,kind,floors:kind==='workshop'?1:kind==='apartment'?3+Math.floor(rnd()*3):1+Math.floor(rnd()*3),color:Math.floor(rnd()*6),roof:Math.floor(rnd()*3),facing:nearestRoad(px,pz).z<pz?-1:1});
 }
 return plots;
}
export const PLOTS=makePlots();
function choosePlot(tx,tz,excluded=[]){
 return PLOTS.filter(p=>!excluded.includes(p)&&p.w>=10&&p.d>=9).sort((a,b)=>Math.hypot(a.x-tx,a.z-tz)-Math.hypot(b.x-tx,b.z-tz))[0];
}
export const MEET=choosePlot(265,45);
export const CHAPEL=choosePlot(-55,-35,[MEET]);
if(MEET)MEET.kind='meet';
if(CHAPEL)CHAPEL.kind='chapel';
export const FUEL=choosePlot(-95,63,[MEET,CHAPEL]),MARKET=choosePlot(417,38,[MEET,CHAPEL,FUEL]);
if(FUEL)FUEL.kind='fuel';if(MARKET)MARKET.kind='market';
const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
const flatSites=[{x:360,z:0,w:28,d:28},MEET,FUEL,MARKET,SPAWN_GARAGE].filter(Boolean);
export function surfaceHeight(x,z){
 const bank=z<-180?Math.max(ease((-z-180)/55),ease((Math.abs(x-200)-48)/60)):ease((Math.abs(x-200)-48)/60),spawn=ease((Math.hypot(x,z-120)-32)/50);
 const hill=(cx,cz,a,sx,sz)=>a*Math.exp(-(((x-cx)/sx)**2+((z-cz)/sz)**2));
 const h=hill(-100,-95,8,90,75)+hill(-85,95,5,85,80)+hill(425,-85,11,100,100)+hill(460,105,7,90,95)+hill(100,-430,9,100,85)+hill(300,-365,8,105,90);
 let k=1;for(const p of flatSites){const radius=Math.hypot(p.w/2,p.d/2)+3;k*=ease((Math.hypot(x-p.x,z-p.z)-radius)/43)}
 return .76*h*bank*spawn*k;
}
export function gradeAt(x,z,dx,dz){return surfaceHeight(x+dx*.5,z+dz*.5)-surfaceHeight(x-dx*.5,z-dz*.5)}
export function regionalRoad(id){return id==='cross--120'||id.startsWith('penafiel-ew-0-')||id==='via-regional-leste'||id.startsWith('comba-ew-')||id.startsWith('comba-link-')}

export function scenicHeight(x,z){
 const outside=Math.max(0,-180-x,x-540,z-180,-540-z,z<-180?Math.max(0,20-x,x-380):0),t=Math.min(1,outside/95),fade=t*t*(3-2*t);
 const waves=22+17*Math.sin(x*.014+z*.011)+12*Math.cos(x*.023-z*.016)+9*Math.sin(z*.036);
 const bank=z<-180?1:Math.min(1,Math.max(0,(Math.abs(x-200)-20)/52));
 return -.24+fade*bank*Math.max(4,waves);
}
export const LANDMARKS=DISTRICTS.map(d=>{const p=nearestRoad(d.landmark.x,d.landmark.z);return {...d.landmark,id:d.id,x:p.x,z:p.z}});
export function discoverStreet(x,z,visited,radius=18){
 const p=LANDMARKS.find(l=>!visited.has(l.id)&&Math.hypot(x-l.x,z-l.z)<=radius);
 if(p)visited.add(p.id);return p||null;
}
