// North is -Z. Heading is measured from +Z towards +X.
export function radarScale(speed){return 2.45-1.10*Math.max(0,Math.min(1,speed/55))}
export function radarView({x,z,heading,scale,width,height,world,overview=false}){
 if(overview)return {x:(world.minX+world.maxX)/2,z:(world.minZ+world.maxZ)/2,angle:0,scale:Math.min((width-20)/(world.maxX-world.minX),(height-20)/(world.maxZ-world.minZ)),cx:width/2,cy:height/2};
 return {x,z,angle:heading-Math.PI,scale,cx:width/2,cy:height/2};
}
export function radarProject(view,x,z){
 const dx=(x-view.x)*view.scale,dz=(z-view.z)*view.scale,c=Math.cos(view.angle),s=Math.sin(view.angle);
 return [view.cx+dx*c-dz*s,view.cy+dx*s+dz*c];
}
export function radarEdge(x,y,width,height,pad=14){
 const dx=x-width/2,dy=y-height/2;
 const factor=Math.min(1,(width/2-pad)/Math.max(Math.abs(dx),1e-9),(height/2-pad)/Math.max(Math.abs(dy),1e-9));
 return {x:width/2+dx*factor,y:height/2+dy*factor,offscreen:factor<1,angle:Math.atan2(dy,dx)};
}

// Circular local radar, rectangular regional overview. The pad reserves space for icons.
export function radarCircleEdge(x,y,width,height,pad=14){
 const dx=x-width/2,dy=y-height/2,r=Math.max(0,Math.min(width,height)/2-pad),d=Math.hypot(dx,dy),factor=d>0?Math.min(1,r/d):1;
 return {x:width/2+dx*factor,y:height/2+dy*factor,offscreen:factor<1,angle:Math.atan2(dy,dx)};
}
