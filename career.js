// Game balancing values are fictional; not manufacturer specifications.
export const CARS=[
 {id:'s13',name:'Nissan Silvia S13',type:'RWD · Coupe',price:8000,rep:0,speed:48,accel:12,grip:9.1,color:0x29bddd,shape:[.96,.97,1]},
 {id:'ek9',name:'Honda Civic Type R EK9',type:'FWD · Hatchback',price:10000,rep:0,speed:46,accel:12.8,grip:10.8,color:0xe8e8ed,shape:[.94,1.12,.87]},
 {id:'e46',name:'BMW M3 E46',type:'RWD · Coupe',price:22000,rep:200,speed:55,accel:14.4,grip:10.2,color:0x3877ea,shape:[1.04,1.08,1.03]},
 {id:'gc8',name:'Subaru Impreza WRX STI GC8',type:'AWD · Sedan',price:32000,rep:400,speed:56,accel:16,grip:11.8,color:0x345edb,shape:[1,1.14,1.07]},
 {id:'evo9',name:'Mitsubishi Lancer Evolution IX',type:'AWD · Sedan',price:36000,rep:500,speed:59,accel:16.5,grip:12,color:0xeeeeee,shape:[1.04,1.16,1.08]},
 {id:'r34',name:'Nissan Skyline GT-R R34',type:'AWD · Coupe',price:42000,rep:600,speed:62,accel:17,grip:11.5,color:0x227bd4,shape:[1.08,1.04,1.09]},
 {id:'a80',name:'Toyota Supra Mk4 (A80)',type:'RWD · Coupe',price:48000,rep:750,speed:65,accel:17.2,grip:10.4,color:0xf58a30,shape:[1.09,.94,1.1]},
 {id:'996',name:'Porsche 911 Turbo (996)',type:'AWD · Sports car',price:72000,rep:1000,speed:69,accel:18.4,grip:12.5,color:0xb8c4cf,shape:[1.11,.88,.96]},
 {id:'gt3rs',name:'Porsche 911 GT3 RS (992)',type:'RWD · Track',price:140000,rep:1700,speed:82,accel:23,grip:15.5,color:0xe8e8ed,shape:[1.15,.88,1.04]},
 {id:'e92',name:'BMW M3 E92',type:'RWD · Coupe',price:68000,rep:900,speed:74,accel:19.5,grip:13,color:0x3877ea,shape:[1.06,1.03,1.09]},
 {id:'clio19',name:'Renault Clio 1.9 TDI — Autista Edition',type:'FWD · SPECIAL',price:76000,rep:1050,speed:71,accel:18.8,grip:12.7,nitroBonus:20,color:0xb8c4cf,shape:[.89,1.14,.86]},
];
// Reserved until the original Fiesta replacement is uploaded; keep existing ownership and upgrades.
const PARKED_CARS=[{id:'fiesta2',name:'Ford Fiesta Mk2 — Pinto Edition',type:'FWD · LEGENDARY',price:200000,rep:2200,speed:105,accel:34,grip:22,nitroBonus:38,color:0x3877ea,shape:[.88,1.1,.84]}];
export const COLORS=[0x29bddd,0xef497b,0xf6a744,0xe8e8ed,0x292d38,0x8463d9,0x8bc441,0x3877ea];
export const UPGRADES=[{id:'engine',name:'Engine',price:1800},{id:'tires',name:'Tires',price:1200},{id:'nitro',name:'Nitrous',price:1500}];
export const SAVE_KEY='edgy-underground-career-v1';
export function fresh(){return {cash:12000,rep:0,races:0,wins:0,active:null,owned:{},activities:{}}}
const bounded=(n,max)=>Number.isFinite(n)?Math.max(0,Math.min(max,Math.floor(n))):0;
export function load(storage){const state=fresh();try{const p=JSON.parse(storage.getItem(SAVE_KEY));if(!p||typeof p!=='object')return state;state.cash=bounded(p.cash,1e9);state.rep=bounded(p.rep,1e9);state.races=bounded(p.races,1e9);state.wins=Math.min(state.races,bounded(p.wins,1e9));for(const id of ['marta-speed','penafiel-speed','marta-drift','comba-drift','marta-trial','comba-trial']){const r=p.activities?.[id];if(r&&Number.isFinite(r.score)&&r.score>=0)state.activities[id]={score:Math.min(1e6,r.score),medal:bounded(r.medal,3)}}for(const car of [...CARS,...PARKED_CARS]){const o=p.owned?.[car.id];if(o&&typeof o==='object'){state.owned[car.id]={color:COLORS.includes(o.color)?o.color:car.color,engine:bounded(o.engine,3),tires:bounded(o.tires,3),nitro:bounded(o.nitro,3)}}}// Refund retired cars once, and migrate the legendary Mk3's ownership to the available Mk2.
const retired={eclipse:15000,escort:31000,fd:28000,e60:65000,g80:105000};
const upgradeValue=o=>UPGRADES.reduce((sum,u)=>{const n=bounded(o[u.id],3);return sum+u.price*n*(n+1)/2},0);
for(const [id,price] of Object.entries(retired)){const old=p.owned?.[id];if(old&&typeof old==='object')state.cash=Math.min(1e9,state.cash+price+upgradeValue(old))}
const mk3=p.owned?.fiesta93;
if(mk3&&typeof mk3==='object'){
 const prior=state.owned.fiesta2;
 if(prior)state.cash=Math.min(1e9,state.cash+13500+upgradeValue(prior));
 state.owned.fiesta2={color:COLORS.includes(mk3.color)?mk3.color:0x3877ea,engine:bounded(mk3.engine,3),tires:bounded(mk3.tires,3),nitro:bounded(mk3.nitro,3)};
}
const active=p.active==='fiesta93'?'fiesta2':p.active;state.active=state.owned[active]&&CARS.some(c=>c.id===active)?active:CARS.find(c=>state.owned[c.id])?.id||null;
if(Object.keys(retired).some(id=>p.owned?.[id])||mk3||p.active!==state.active)save(state,storage);return state}catch{return fresh()}}
export function save(state,storage){try{storage.setItem(SAVE_KEY,JSON.stringify(state));return true}catch{return false}}
export function buy(state,id){const c=CARS.find(x=>x.id===id);if(!c||state.owned[id]||state.cash<c.price||state.rep<c.rep)return false;state.cash-=c.price;state.owned[id]={color:c.color,engine:0,tires:0,nitro:0};state.active=id;return true}
export function select(state,id){if(!Object.hasOwn(state.owned,id)||!CARS.some(c=>c.id===id))return false;state.active=id;return true}
export function upgrade(state,id,key,{free=false}={}){const o=state.owned[id],u=UPGRADES.find(x=>x.id===key);if(!CARS.some(c=>c.id===id)||!o||!u||o[key]>=3)return false;const cost=u.price*(o[key]+1);if(!free&&state.cash<cost)return false;if(!free)state.cash-=cost;o[key]++;return true}
export function stats(car,owned={}){return {speed:car.speed+(owned.engine||0)*2.5,accel:car.accel+(owned.engine||0)*.9,grip:car.grip+(owned.tires||0)*.85,nitro:(car.nitroBonus||16)+(owned.nitro||0)*4,nitroDrain:24-(owned.nitro||0)*3}}
export function reward(state,place){if(!Number.isInteger(place)||place<1||place>4)return {cash:0,rep:0};const cash=[5000,3500,2300,1400][place-1],rep=[100,70,50,30][place-1];state.cash+=cash;state.rep+=rep;state.races++;if(place===1)state.wins++;return {cash,rep}}

// Test sessions never write to the real career.
export function createTestState(preferred=null){
 const state=fresh();
 for(const car of CARS)state.owned[car.id]={color:car.color,engine:0,tires:0,nitro:0};
 state.cash=0;state.active=CARS.some(c=>c.id===preferred)?preferred:CARS[0].id;
 return state;
}
export function createCareerSession(storage){
 const career=load(storage);let sandbox=null,testing=false;
 return {
  get state(){return testing?sandbox:career},
  get testing(){return testing},
  setTesting(value){testing=!!value;if(testing&&!sandbox)sandbox=createTestState(career.active);return this.state},
  persist(){return testing||save(career,storage)},
  upgrade(id,key){return upgrade(this.state,id,key,{free:testing})},
  setTestUpgrades(id,level){if(!testing||!CARS.some(c=>c.id===id)||!sandbox.owned[id]||![0,3].includes(level))return false;for(const u of UPGRADES)sandbox.owned[id][u.id]=level;return true}
 };
}
