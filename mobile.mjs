// Device-independent render policy and multi-pointer state.
export function mobileDevice({coarse=false,touch=0,width=1280,height=800}={}){
 return coarse||touch>0&&Math.min(width,height)<=820;
}
export function renderProfile(mobile,quality='auto',dpr=1){
 const low=quality==='low'||quality==='auto'&&mobile;
 return {low,pixelRatio:Math.min(dpr,low?1:1.65),minRatio:Math.min(dpr,low?.65:1),fps:low?30:60,far:low?340:520,antialias:!low};
}
export function adaptiveRatio(current,profile,fps){
 if(fps<profile.fps*.8)return Math.max(profile.minRatio,Math.round((current-.1)*100)/100);
 if(fps>profile.fps*.94)return Math.min(profile.pixelRatio,Math.round((current+.05)*100)/100);
 return current;
}
export class TouchKeys{
 constructor(){this.pointers=new Map()}
 press(id,key){this.pointers.set(id,key)}
 release(id){this.pointers.delete(id)}
 clear(){this.pointers.clear()}
 has(key){for(const value of this.pointers.values())if(value===key)return true;return false}
}
