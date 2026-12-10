// Pure arcade driving helpers. Units: metres, seconds, radians.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function drivetrain(type){
 const key=String(type).split(' ')[0];
 return key==='AWD'?{launch:1.10,turn:.94,driftGrip:2.5,driftTurn:1.13}:key==='FWD'?{launch:.94,turn:1.04,driftGrip:2.7,driftTurn:1.08}:{launch:1,turn:1,driftGrip:1.45,driftTurn:1.40};
}
export function stepLongitudinal(speed,reverseHold,inputs,stats,dt){
 const {throttle,brake,handbrake,boosting}=inputs;
 const profile=drivetrain(stats.type);
 const max=stats.speed+(boosting?stats.nitro:0);
 if(throttle&&!brake){
  reverseHold=0;
  if(speed<0)speed=Math.min(0,speed+24*dt);
  else speed+=(stats.accel*(1-.38*clamp(speed/max,0,1))*(1+(profile.launch-1)*Math.exp(-speed/9))+(boosting?stats.nitro*.82:0))*dt;
 }else if(brake&&!throttle){
  if(speed>.25){speed=Math.max(0,speed-31*dt);reverseHold=0}
  else {if(speed>0)speed=0;reverseHold+=dt;if(reverseHold>=.10)speed-=7*dt}
 }else if(brake&&throttle){speed=Math.sign(speed)*Math.max(0,Math.abs(speed)-31*dt);reverseHold=0}
 else reverseHold=0;
 speed*=Math.exp(-dt*(.075+(throttle||brake?0:.32)+(handbrake?.35:0)));
 if(speed>max)speed=Math.max(max,speed-18*dt);
 if(!throttle&&!brake&&Math.abs(speed)<.12)speed=0;
 return {speed:Math.max(-11,speed),reverseHold};
}
const GEAR_LIMITS=[.19,.33,.49,.65,.82,1];
export function transmission(speed,top,gear,throttle,boosting){
 const kph=Math.abs(speed)*3.6;
 const limit=i=>GEAR_LIMITS[i]*top*3.6;
 if(speed<-.3)return {gear:-1,rpm:clamp(950+kph*105,950,6500)};
 let g=clamp(gear,1,6);
 while(g<6&&kph>limit(g-1)*.96)g++;
 while(g>1&&kph<limit(g-2)*.78)g--;
 const base=g===1?0:limit(g-2)*.70;
 const span=Math.max(1,limit(g-1)-base);
 return {gear:g,rpm:clamp(900+clamp((kph-base)/span,0,1)*6300+(throttle?350:0)+(boosting?180:0),900,7800)};
}
