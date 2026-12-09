import {CARS,COLORS,UPGRADES,load,save,buy,select,upgrade,stats,reward} from './career.js?v=051';
const $=id=>document.getElementById(id);
const money=n=>'$'+n.toLocaleString('en-US');
export function setupGarage({apply,enter,exit}){
 const storage={getItem:k=>localStorage.getItem(k),setItem:(k,v)=>localStorage.setItem(k,v)};
 const state=load(storage);
 const car=id=>CARS.find(c=>c.id===id)||CARS[0];
 let preview=state.active||CARS[0].id,ownedOnly=false;
 function sync(){
  $('menuprofile').textContent=money(state.cash)+' · '+state.rep+' REP · '+(state.active?car(state.active).name:'BUY YOUR FIRST CAR');
  $('garagewallet').textContent=money(state.cash)+' / '+state.rep+' REP · '+state.wins+' WINS';
 }
 function persist(){const ok=save(state,storage);sync();return ok}
 function applyActive(){const c=car(state.active);return apply(c,state.owned[c.id],stats(c,state.owned[c.id]))}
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
  $('carclass').textContent=c.type;$('carname').textContent=c.name;$('carprice').textContent=o?'OWNED':money(c.price)+' · '+c.rep+' REP';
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
    const b=document.createElement('button');const cost=u.price*(o[u.id]+1);b.textContent=o[u.id]>=3?'MAX':money(cost);b.disabled=o[u.id]>=3||state.cash<cost;
    b.onclick=()=>{if(upgrade(state,c.id,u.id))render(persist()?'Upgrade installed.':'Storage unavailable; changes are temporary.')};row.append(label,b);ups.append(row)
   }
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
 function payout(place){const r=reward(state,place);return {...r,saved:persist(),message:'+'+money(r.cash)+' · +'+r.rep+' REP'}}
 sync();applyActive();return {state,open,close,applyActive,payout};
}
