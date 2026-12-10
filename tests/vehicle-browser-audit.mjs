import { chromium } from 'playwright';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';

const base = process.env.TEST_URL || 'http://127.0.0.1:8080/';
const folder = resolve('test-results/vehicle-audit');
await mkdir(folder,{recursive:true});
const browser = await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page = await browser.newPage({viewport:{width:1440,height:900},deviceScaleFactor:1});
const errors=[],results=[];
page.on('pageerror',err=>errors.push(String(err)));
const threeRoot=resolve('node_modules/three');
// Same pinned Three.js version, served from npm locally to isolate rendering from CDN outages.
await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',async route=>{
 const name=new URL(route.request().url()).pathname.split('/three@0.170.0/')[1];
 const file=resolve(threeRoot,name);
 if(!file.startsWith(threeRoot+sep))return route.abort();
 try{await route.fulfill({body:await readFile(file),contentType:'text/javascript'})}catch{await route.abort()}
});
const assert=(condition,message)=>{if(!condition)throw Error(message)};
let failure=null;
try{
 await page.goto(base,{waitUntil:'domcontentloaded',timeout:60000});
 await page.locator('#testmode').waitFor();
 await page.waitForFunction(()=>document.querySelector('#menuprofile')?.textContent?.length>0||!document.querySelector('#error').hidden,{},{timeout:60000});
 assert(await page.locator('#error').isHidden(),'Game startup failed: '+await page.locator('#error').textContent());
 const saveBefore=await page.evaluate(()=>localStorage.getItem('edgy-underground-career-v1'));
 await page.locator('#testmode').click();
 await page.locator('#garageopen').click();
 const list=page.locator('#carlist .carentry');const count=await list.count();
 assert(count===11,'Expected 11 active vehicles; got '+count);
 for(let i=0;i<count;i++){
  const name=await list.nth(i).locator('span').textContent();const file=String(i+1).padStart(2,'0')+'-'+name.replace(/[^a-z0-9]+/gi,'-').toLowerCase();
  try{
   await list.nth(i).click();
   await page.waitForFunction(()=>{const el=document.querySelector('#modelload');return el.hidden||el.classList.contains('error')},{},{timeout:90000});
   const diag=await page.locator('#modeldetails').textContent();
   assert(await page.locator('#modelload').isHidden(),'Loader error: '+diag);
   assert(diag.includes('TRI')&&diag.includes('MESHES'),'Missing model metrics: '+diag);
   const preview=await page.locator('#carpreview').boundingBox();
   await page.screenshot({path:resolve(folder,file+'-front.png')});
   if(preview){await page.mouse.move(preview.x+preview.width*.5,preview.y+preview.height*.48);await page.mouse.down();await page.mouse.move(preview.x+preview.width*.5+Math.min(180,preview.width*.3),preview.y+preview.height*.48,{steps:8});await page.mouse.up();await page.waitForTimeout(600)}
   await page.screenshot({path:resolve(folder,file+'-orbit.png')});
   await page.locator('#resetorbit').click();
   const action=page.locator('#caraction');if(await action.isEnabled())await action.click();
   // Drive every model, not just the final selected car.
   await page.locator('#garageback').click();
   await page.locator('#play').click();
   await page.locator('#hud').waitFor({state:'visible',timeout:90000});
   await page.keyboard.down('w');await page.waitForTimeout(1000);
   await page.keyboard.down('a');await page.waitForTimeout(350);await page.keyboard.up('a');await page.keyboard.up('w');
   const speed=Number(await page.locator('#speed').textContent());
   assert(speed>0,'Vehicle did not accelerate: '+name);
   const wheelCount=Number(await page.locator('#testhud').getAttribute('data-wheels'));
   const spins=(await page.locator('#testhud').getAttribute('data-spin')||'').split(',').filter(Boolean).map(Number);
   assert(wheelCount===0||wheelCount===4,'Incomplete wheel set');
   if(wheelCount===4)assert(spins.length===4&&spins.every(Number.isFinite)&&spins.some(v=>Math.abs(v)>.001),'Wheel animation did not advance');
   if(/E46|Turbo \(996\)/.test(name))assert(wheelCount===4&&spins.every(v=>Math.abs(v)>.001),name+' must animate all four original wheels');
   if(/GT3 RS/.test(name)){
    assert(wheelCount===4,'GT3 RS must have four original rigged wheels');
    const before=Number(await page.locator('#testhud').getAttribute('data-camera-yaw'));
    await page.mouse.move(700,460);await page.mouse.down();await page.mouse.move(900,480,{steps:8});await page.mouse.up();await page.waitForTimeout(300);
    const after=Number(await page.locator('#testhud').getAttribute('data-camera-yaw'));assert(Math.abs(after-before)>.5,'Driving orbit did not rotate');
    await page.screenshot({path:resolve(folder,'gt3rs-orbit-driving.png')});
    await page.keyboard.press('v');await page.waitForTimeout(200);
    assert(Math.abs(Number(await page.locator('#testhud').getAttribute('data-camera-yaw')))<.01,'Orbit reset failed');
   }
   await page.screenshot({path:resolve(folder,file+'-driving.png')});
   await page.keyboard.press('Escape');await page.locator('#garageopen').click();
   results.push({name,loaded:true,diagnostics:diag,driven:true,wheelCount,spins});
  }catch(e){results.push({name,loaded:false,error:String(e)});await page.screenshot({path:resolve(folder,file+'-error.png')}).catch(()=>{});await page.keyboard.up('w');await page.keyboard.up('a');if(await page.locator('#hud').isVisible())await page.keyboard.press('Escape');if(await page.locator('#menu').isVisible())await page.locator('#garageopen').click()}
 }
 await page.locator('#garageback').click();
 await page.locator('#play').click();
 await page.locator('#hud').waitFor({state:'visible',timeout:90000});
 await page.keyboard.down('w');await page.waitForTimeout(1200);await page.keyboard.up('w');
 const speed=Number(await page.locator('#speed').textContent());assert(speed>0,'Vehicle did not accelerate');
 await page.screenshot({path:resolve(folder,'driving.png')});
 await page.keyboard.press('Escape');
 await page.locator('#menu').waitFor({state:'visible'});
 assert(await page.evaluate(()=>localStorage.getItem('edgy-underground-career-v1'))===saveBefore,'Test mode changed career storage');
 assert(results.every(x=>x.loaded),'One or more GLB models failed to load');
 assert(errors.length===0,'Browser errors: '+errors.join('; '));
}catch(e){failure=String(e);await page.screenshot({path:resolve(folder,'fatal.png')}).catch(()=>{})}
finally{await writeFile(resolve(folder,'report.json'),JSON.stringify({results,errors,failure},null,2));await browser.close()}
console.log(JSON.stringify({results,errors,failure},null,2));
if(failure)process.exitCode=1;
