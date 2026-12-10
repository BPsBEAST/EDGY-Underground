import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {mkdir,readFile} from 'node:fs/promises';
import {resolve,sep} from 'node:path';
const dir=resolve('test-results/online-hud');await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const page=await browser.newPage({viewport:{width:1280,height:800}});
const errors=[];page.on('pageerror',e=>errors.push(String(e)));
const threeRoot=resolve('node_modules/three');
await page.route('https://cdn.jsdelivr.net/npm/three@0.170.0/**',async route=>{
 const name=new URL(route.request().url()).pathname.split('/three@0.170.0/')[1],file=resolve(threeRoot,name);
 if(!file.startsWith(threeRoot+sep))return route.abort();
 try{await route.fulfill({body:await readFile(file),contentType:'text/javascript'})}catch{await route.abort()}
});
let channel,localState=null,invite=null,impostor=null,lastAnswer=null,requestedCourse=null,friend={id:'remote-driver',name:'GG',state:{car:'s13',x:31,z:117,h:0,color:0x3877ea,driving:true}};
function send(m){channel.send(JSON.stringify({v:1,...m}))}
function roster(){send({type:'roster',code:'ABCD2345',host:'local-driver',players:[{id:'local-driver',name:'Pinto',state:localState},...(friend?[friend]:[])],invite,impostor,impostorEnabled:true,chat:true,challenges:true})}
await page.routeWebSocket('wss://edgy-underground-relay.onrender.com/ws',ws=>{channel=ws;ws.onMessage(raw=>{const m=JSON.parse(String(raw));if(m.type==='host'){send({type:'welcome',id:'local-driver',code:'ABCD2345',role:'host',chat:true,racing:true,challenges:true,impostorEnabled:true});roster()}else if(m.type==='despawn'){if(localState)localState={...localState,driving:false};roster()}else if(m.type==='state'){localState=m.state;roster()}else if(m.type==='chat'){send({type:'chat',id:'chat-test',sender:'local-driver',name:'Pinto',text:m.text})}else if(m.type==='race-invite'){requestedCourse=m.course}else if(m.type==='race-answer'){lastAnswer=m.accept;invite=null;roster()}})});
try{
 await page.goto('http://127.0.0.1:8080/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#menuprofile')?.textContent?.length>0,{},{timeout:90000});
 await page.locator('#lobbyopen').click();await page.locator('#lobbynick').fill('Pinto');await page.locator('#lobbycreate').click();
 await page.locator('#lobbydrive').click();await page.locator('#onlinepanel').waitFor({state:'visible',timeout:90000});await page.keyboard.press('t');await page.locator('#drivechatinput').click();await page.keyboard.type('Hello crew');assert.equal(await page.locator('#drivechatinput').inputValue(),'Hello crew');await page.keyboard.press('Enter');await page.locator('#drivechatlog').getByText('Hello crew').waitFor();await page.locator('#drivechatclose').click();await page.locator('#chatfeed').getByText('Hello crew').waitFor();
 await page.waitForFunction(()=>document.querySelector('#onlinecount').textContent==='2/4');
 const row=page.locator('.online-player').filter({hasText:'GG'});await row.waitFor();assert.match(await row.textContent(),/Santa Marta City|Penafiel City/);
 await page.locator('.player-tag').filter({hasText:'GG'}).waitFor({state:'visible',timeout:90000});
 await row.click();await page.locator('#friendnav').waitFor();assert.equal(await page.locator('#friendname').textContent(),'GG');
 await page.locator('#racecourse').selectOption('cavalum');await page.keyboard.press('r');await page.waitForFunction(()=>document.querySelector('#racestatus').textContent==='Sending challenge…');assert.equal(requestedCourse,'cavalum');
 invite={id:'invite-1',creator:'remote-driver',remaining:18000,answers:[{id:'remote-driver',status:'accepted'},{id:'local-driver',status:'pending'}]};roster();await page.locator('#raceinvite').waitFor({state:'visible'});await page.locator('#racedecline').click();await page.locator('#raceinvite').waitFor({state:'hidden'});assert.equal(lastAnswer,false);
 invite={id:'invite-2',creator:'remote-driver',remaining:18000,answers:[{id:'remote-driver',status:'accepted'},{id:'local-driver',status:'pending'}]};roster();await page.locator('#raceaccept').click();await page.locator('#raceinvite').waitFor({state:'hidden'});assert.equal(lastAnswer,true);
 await page.locator('#racecourse').selectOption('impostor');await page.keyboard.press('r');await page.waitForFunction(()=>document.querySelector('#racestatus').textContent==='Sending challenge…');assert.equal(requestedCourse,'impostor');
 impostor={id:'tag-round',it:'local-driver',phase:'countdown',remaining:5000,immune:8000,tags:0,entries:[{id:'local-driver',spent:0,left:false},{id:'remote-driver',spent:0,left:false}],winners:[]};roster();await page.locator('#impostorhud').waitFor({state:'visible'});await page.waitForFunction(()=>document.querySelector('#countdown').textContent==='5');impostor={...impostor,phase:'running',remaining:120000};roster();await page.waitForFunction(()=>document.querySelector('#impostorrole').textContent==='YOU ARE THE IMPOSTOR');impostor={...impostor,phase:'finished',remaining:0,winners:['remote-driver']};roster();await page.waitForFunction(()=>document.querySelector('#impostorrole').textContent==='ROUND OVER');impostor=null;roster();
 await page.locator('#maptoggle').click();await page.screenshot({path:resolve(dir,'online-map.png')});
 await page.locator('#maptoggle').click();await page.screenshot({path:resolve(dir,'online-driving.png')});
 // Simulate a delayed packet placing another car directly inside the local car.
 const original={...localState};friend.state={...friend.state,x:original.x,z:original.z,h:original.h};roster();
 const deadline=Date.now()+12000;while(Date.now()<deadline&&Math.hypot(localState.x-original.x,localState.z-original.z)<1.5)await page.waitForTimeout(100);
 assert.ok(Math.hypot(localState.x-original.x,localState.z-original.z)>=1.5,'stationary overlap was not separated');
 await page.screenshot({path:resolve(dir,'online-contact-recovery.png')});
 friend.state={...friend.state,driving:false};roster();await page.locator('.player-tag').waitFor({state:'detached'});friend=null;roster();await page.waitForFunction(()=>document.querySelector('#onlinecount').textContent==='1/4');
 await page.locator('.player-tag').waitFor({state:'detached'});await page.locator('#friendnav').waitFor({state:'hidden'});assert.match(await page.locator('#onlinetoasts').textContent(),/GG left/);
 await page.locator('#pause').click();assert.equal(localState.driving,false);await page.locator('#onlinepanel').waitFor({state:'hidden'});await page.locator('#menuchatlog').getByText('Hello crew').waitFor();await page.locator('#menuplayers').getByText('Pinto · YOU').waitFor();assert.deepEqual(errors,[]);
 console.log('Online HUD browser smoke passed with mocked relay.');
}finally{await browser.close()}
