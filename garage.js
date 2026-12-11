import {activityReward} from './activities.mjs?v=093';
import {CARS,COLORS,UPGRADES,createCareerSession,buy,select,stats,reward} from './career.js?v=093';
const $=id=>document.getElementById(id);
const money=n=>'$'+n.toLocaleString('en-US');
export function setupGarage({apply,enter,exit,onModeChange=()=>{}}){
 const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
 const session=createCareerSession(storage);let state=session.state;
 const car=id=>CARS.find(c=>c.id===id)||CARS[0];
 let preview=state.active||CARS[0].id,ownedOnly=false;
 function sync(){
  $('menuprofile').textContent=(session.testing?'TEST MODE · ∞ CASH · ALL CARS':money(state.cash)+' · '+state.rep+' REP')+' · '+(state.active?car(state.active).name:'BUY YOUR FIRST CAR');
  $('garagewallet').textContent=(session.testing?'TEST MODE / ∞ CASH / ALL CARS':money(state.cash)+' / '+state.rep+' REP')+' · '+state.wins+' WINS';
  for(const id of ['testmode','garagetest']){const b=$(id);b.setAttribute('aria-pressed',String(session.testing));b.textContent=session.testing?'TEST MODE ON · SWITCH TO CAREER':'TEST MODE · UNLOCK ALL'}
  document.body.classList.toggle('testing',session.testing);
 }
 function persist(){const ok=session.persist();sync();return ok}
 function applyVehicle(id){const c=car(id);return apply(c,state.owned[c.id],stats(c,state.owned[c.id]))}
 function applyActive(){return applyVehicle(state.active)}
 function render(message=''){
  const c=car(preview),o=state.owned[c.id],p=stats(c,o);
  apply(c,o,p);sync();
  $('allcars').classList.toggle('active',!ownedOnly);$('ownedcars').classList.toggle('active',ownedOnly);
  const list=$('carlist');list.replaceChildren();
  for(const item of CARS.filter(x=>!ownedOnly||state.owned[x.id])){
   const b=document.createElement('button');b.className='carentry'+(item.id===c.id?' selected':'');
   const title=document.createElement('span');title.textContent=item.name;
   const info=document.createElement('small');info.textContent=state.active===item.id?'ACTIVE VEHICLE':state.owned[item.id]?'OWNED':state.rep<item.rep?item.rep+' REP REQUIRED':money(item.price);
   b.append(title,info);b.onclick=()=>{preview=item.id;render()};list.append(b)
  }
  if(!list.children.length)list.textContent='No vehicles owned. Visit the dealership.';
  $('carclass').textContent=c.type;$('carname').textContent=c.name;$('carprice').textContent=session.testing?'FREE TO TEST':o?'OWNED':money(c.price)+' · '+c.rep+' REP';
  const lines=[['TOP SPEED',Math.round(p.speed*3.6)+' KM/H',p.speed/80],['ACCELERATION',p.accel.toFixed(1),p.accel/22],['GRIP',p.grip.toFixed(1),p.grip/15],['NITRO',p.nitro.toFixed(0),p.nitro/30]];
  $('carstats').innerHTML=lines.map(([label,value,fraction])=>'<div class="statrow"><div class="label">'+label+' <span>'+value+'</span></div><div class="bar"><i style="width:'+Math.min(100,fraction*100)+'%"></i></div></div>').join('');
  const paints=$('carpaint'),ups=$('carupgrades');paints.replaceChildren();ups.replaceChildren();
  if(o){
   const label=document.createElement('div');label.className='label';label.textContent='PAINT / FREE';paints.append(label);
   const sw=document.createElement('div');sw.className='swatches';
   for(const color of [...new Set([c.color,...COLORS])]){
    const b=document.createElement('button');b.style.backgroundColor='#'+color.toString(16).padStart(6,'0');b.className=o.color===color?'active':'';b.setAttribute('aria-label','Paint '+b.style.backgroundColor);
    b.onclick=()=>{o.color=color;render(persist()?'Paint applied.':'Storage unavailable; changes are temporary.')};sw.append(b)
   }
   paints.append(sw);
   for(const u of UPGRADES){
    const row=document.createElement('div');row.className='upgraderow';const label=document.createElement('span');label.textContent=u.name+' · '+o[u.id]+'/3';
    const b=document.createElement('button');const cost=u.price*(o[u.id]+1);b.textContent=o[u.id]>=3?'MAX':session.testing?'FREE':money(cost);b.disabled=o[u.id]>=3||(!session.testing&&state.cash<cost);
    b.onclick=()=>{if(session.upgrade(c.id,u.id))render(persist()?'Upgrade installed.':'Storage unavailable; changes are temporary.')};row.append(label,b);ups.append(row)
   }
   if(session.testing){const tools=document.createElement('div');tools.className='testupgrades';for(const [level,label] of [[3,'MAX ALL'],[0,'RESET UPGRADES']]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>{if(session.setTestUpgrades(c.id,level))render(level?'All test upgrades installed.':'Test upgrades reset.')};tools.append(b)}ups.append(tools)}
  }
  const action=$('caraction');action.disabled=o?state.active===c.id:state.cash<c.price||state.rep<c.rep;
  action.textContent=o?(state.active===c.id?'ACTIVE VEHICLE':'SELECT VEHICLE'):state.rep<c.rep?'LOCKED · '+c.rep+' REP':state.cash<c.price?'INSUFFICIENT FUNDS':'BUY · '+money(c.price);
  action.onclick=()=>{if(o?select(state,c.id):buy(state,c.id))render(persist()?'Vehicle selected.':'Storage unavailable; changes are temporary.')};
  $('garagefeedback').textContent=message;
 }
 function open(message=''){enter();preview=state.active||CARS[0].id;ownedOnly=false;$('menu').hidden=true;$('hud').hidden=true;$('garage').hidden=false;render(message)}
 function close(){$('garage').hidden=true;$('menu').hidden=false;applyActive();exit();sync()}
 $('garageopen').onclick=()=>open();$('garageback').onclick=close;
 $('allcars').onclick=()=>{ownedOnly=false;render()};$('ownedcars').onclick=()=>{ownedOnly=true;if(state.active)preview=state.active;render()};
 function payout(place){const r=reward(state,place);return {...r,saved:persist(),message:session.testing?'TEST RESULT · CAREER UNCHANGED':'+'+money(r.cash)+' · +'+r.rep+' REP'}}
 function activityPayout(run){if(run.phase!=='done')return {cash:0,rep:0,saved:true,message:'NO REWARD'};const e=run.event,records=state.activities??={},old=records[e.id],better=!old||(e.type==='trial'?run.score<old.score:run.score>old.score);const r=activityReward(run.medal,old?.medal||0);if(better)records[e.id]={score:run.score,medal:Math.max(run.medal,old?.medal||0)};state.cash=Math.min(1e9,state.cash+r.cash);state.rep=Math.min(1e9,state.rep+r.rep);return {...r,saved:persist(),message:session.testing?'TEST RESULT · CAREER UNCHANGED':r.cash?'+'+money(r.cash)+' · +'+r.rep+' REP':better?'NEW PERSONAL BEST':'PERSONAL BEST UNCHANGED'}}
 function toggleTesting(){state=session.setTesting(!session.testing);preview=state.active||CARS[0].id;ownedOnly=false;sync();onModeChange(session.testing);if(!$('garage').hidden)render(session.testing?'All cars and upgrades are free in this session.':'Career restored.');else applyActive()}
 $('testmode').onclick=toggleTesting;$('garagetest').onclick=toggleTesting;
 sync();applyActive();return {get state(){return session.state},get testing(){return session.testing},open,close,applyActive,applyVehicle,payout,activityPayout};
}
