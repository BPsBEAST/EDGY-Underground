import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../driving.js',import.meta.url),'utf8');
const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const assert=(x,m)=>{if(!x)throw Error(m)};
const {drivetrain,stepLongitudinal,transmission}=api;
const s={type:'RWD · Coupe',speed:48,accel:12,nitro:16};
const dt=1/120;
let v=18,hold=0;
for(let i=0;i<70;i++){const r=stepLongitudinal(v,hold,{brake:true},s,dt);v=r.speed;hold=r.reverseHold}
assert(v>=-.01&&v<.3,'braking stops before reverse');
for(let i=0;i<20;i++){const r=stepLongitudinal(v,hold,{brake:true},s,dt);v=r.speed;hold=r.reverseHold}
assert(v<0,'reverse after delay');
assert(stepLongitudinal(62,0,{throttle:true},s,dt).speed>48,'no instant nitro speed drop');
assert(stepLongitudinal(0,0,{throttle:true},{...s,type:'AWD'},dt).speed>stepLongitudinal(0,0,{throttle:true},{...s,type:'FWD'},dt).speed,'AWD launch distinction');
assert(drivetrain('RWD').driftGrip<drivetrain('FWD').driftGrip,'RWD drift distinction');
assert(transmission(0,48,1,false,false).gear===1,'first gear');assert(transmission(45,48,1,true,false).gear===6,'upshift');assert(transmission(5,48,6,false,false).gear===1,'downshift');assert(transmission(-4,48,1,false,false).gear===-1,'reverse gear');
for(const top of [46,82,110])for(let n=-11;n<=top+30;n++){const r=transmission(n,top,3,true,false);assert(Number.isFinite(r.rpm)&&r.rpm>=900&&r.rpm<=7800,'bounded RPM')}

console.log('Driving checks passed');
