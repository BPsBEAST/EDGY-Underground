import { chromium } from 'playwright';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
const dir=resolve('test-results/vehicle-audit');await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:390,height:844},deviceScaleFactor:3,isMobile:true,hasTouch:true});
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const threeRoot=resolve('node_modules/three');
await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',async route=>{
 const name=new URL(route.request().url()).pathname.split('/three@0.170.0/')[1],file=resolve(threeRoot,name);
 if(!file.startsWith(threeRoot+sep))return route.abort();
 try{await route.fulfill({body:await readFile(file),contentType:'text/javascript'})}catch{await route.abort()}
});
const assert=(v,m)=>{if(!v)throw Error(m)};
let failure=null;
try{
 await page.goto(process.env.TEST_URL||'http://127.0.0.1:8080/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#menuprofile')?.textContent?.length>0||!document.querySelector('#error').hidden,{},{timeout:90000});
 assert(await page.locator('#error').isHidden(),'startup error');
 assert(await page.locator('html').getAttribute('data-graphics')==='low','expected mobile low quality');
 await page.screenshot({path:resolve(dir,'mobile-menu.png')});
 await page.locator('#testmode').tap();await page.locator('#garageopen').tap();
 await page.locator('#carlist .carentry').first().tap();
 await page.waitForFunction(()=>document.querySelector('#modelload').hidden||document.querySelector('#modelload').classList.contains('error'),{},{timeout:90000});
 assert(await page.locator('#modelload').isHidden(),'car load failed');
 await page.screenshot({path:resolve(dir,'mobile-garage.png')});
 if(await page.locator('#caraction').isEnabled())await page.locator('#caraction').tap();
 await page.locator('#garageback').tap();await page.locator('#play').tap();
 await page.locator('#hud').waitFor({state:'visible',timeout:90000});
 assert(await page.locator('#touch').isVisible(),'missing touch controls');
 await page.waitForFunction(()=>document.querySelector('#map').dataset.playerX==='180.00');
 const initialPosition=await page.locator('#map').getAttribute('data-world-x');const initialZ=await page.locator('#map').getAttribute('data-world-z');
 await page.locator('#maptoggle').tap();
 assert(await page.locator('#maptoggle').getAttribute('aria-pressed')==='true','regional overview did not open');
 await page.screenshot({path:resolve(dir,'mobile-region-map.png')});
 await page.locator('#maptoggle').tap();
 assert(await page.locator('#maptoggle').getAttribute('aria-pressed')==='false','local radar did not return');
 const cdp=await page.context().newCDPSession(page);
 const gas=await page.locator('[data-key="ArrowUp"]').boundingBox(),left=await page.locator('[data-key="ArrowLeft"]').boundingBox();
 const pt=(b,id)=>({x:b.x+b.width/2,y:b.y+b.height/2,id});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt(gas,1),pt(left,2)]});
 await page.waitForTimeout(1400);
 assert(await page.locator('[data-key="ArrowUp"]').evaluate(e=>e.classList.contains('pressed')),'gas touch not held');
 assert(await page.locator('[data-key="ArrowLeft"]').evaluate(e=>e.classList.contains('pressed')),'steering touch not held');
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 assert(Number(await page.locator('#speed').textContent())>0,'no acceleration');
 assert(await page.locator('#map').getAttribute('data-world-x')!==initialPosition||await page.locator('#map').getAttribute('data-world-z')!==initialZ,'radar world position did not move');
 assert(await page.locator('#map').getAttribute('data-player-x')==='180.00'&&await page.locator('#map').getAttribute('data-player-y')==='120.00','local radar lost player centering');

 // Verify a real two-finger gesture on the world, not just the driving buttons.
 const brake=await page.locator('[data-key="Space"]').boundingBox();await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[pt(brake,5)]});await page.waitForFunction(()=>Number(document.querySelector('#speed').textContent)===0,{},{timeout:20000});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await page.waitForTimeout(300);
 await page.locator('#touchreset').tap();
 await page.waitForFunction(()=>Number(document.querySelector('#testhud').dataset.cameraZoom)===1);
 const touch=(x,y,id)=>({x,y,id});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[touch(150,410,3),touch(240,410,4)]});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[touch(110,410,3),touch(280,410,4)]});
 await page.waitForFunction(()=>Number(document.querySelector('#testhud').dataset.cameraZoom)<.95);
 await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
 await page.locator('#touchreset').tap();
 await page.waitForFunction(()=>Number(document.querySelector('#testhud').dataset.cameraZoom)===1);
 await page.screenshot({path:resolve(dir,'mobile-driving-portrait.png')});
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(700);
 await page.screenshot({path:resolve(dir,'mobile-driving-landscape.png')});
 for(const b of await page.locator('#touch button').all()){const r=await b.boundingBox();assert(r&&r.x>=0&&r.y>=0&&r.x+r.width<=845&&r.y+r.height<=391,'touch button clipped')}
 await page.locator('#touchreset').tap();
 await page.locator('#pause').tap();await page.locator('#menu').waitFor({state:'visible'});
 assert(errors.length===0,'Browser errors '+errors.join('; '));
}catch(e){failure=String(e);await page.screenshot({path:resolve(dir,'mobile-error.png')}).catch(()=>{})}
finally{await writeFile(resolve(dir,'mobile-report.json'),JSON.stringify({errors,failure},null,2));await browser.close()}
if(failure)throw Error(failure);
console.log('Mobile portrait, landscape and multi-touch browser smoke checks passed.');
