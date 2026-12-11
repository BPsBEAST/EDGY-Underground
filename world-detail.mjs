// Pure style and placement policies for the existing Cavalum street network.
export function roadStyle(street){
 const id=street.id,half=street.half;
 const rural=id.startsWith('comba-')&&!id.startsWith('comba-ew-')&&!id.startsWith('comba-ns-');
 const boulevard=half>=9.5;
 return {kind:rural?'rural':boulevard?'boulevard':half>=7?'avenue':'local',sidewalk:rural?0:half>=7?1.8:1.15,edge:half>=6.5,lanes:boulevard?4:2,centerDash:half>=7?4.5:2.7,dashPeriod:half>=7?10:7};
}
export function buildingStyle(plot,index){
 const region=plot.z<-180?'comba':plot.x>220?'penafiel':'marta';
 const modern=region==='penafiel'&&plot.kind==='apartment';
 const rural=region==='comba'&&plot.kind==='house';
 const heritage=region==='marta'&&(plot.kind==='house'||plot.kind==='shop');
 const tone=(index*13+plot.color*7)%4;
 return {region,modern,rural,heritage,tone,shutters:heritage||rural,stoneBase:rural||heritage,flatRoof:modern||plot.kind==='apartment'||plot.kind==='workshop',warmWindows:region!=='penafiel',floors:modern?plot.floors+((index%5===0)?2:0):rural?Math.min(plot.floors,2):plot.floors};
}
export function roadPoint(street,x,z,dx,dz,offset){
 return [x+dz*offset,z-dx*offset];
}
// A strip can only be used if every sampled corner remains outside another carriageway.
export function stripAllowed(points,{clearance,blocked,driveway=()=>false,minimum=.05,maximum=4.5}){
 return points.every(([x,z])=>{const c=clearance(x,z);return c>=minimum&&c<=maximum&&!blocked(x,z)&&!driveway(x,z)});
}
