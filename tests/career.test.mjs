import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../career.js',import.meta.url),'utf8');
const api=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));

const assert=(condition,message)=>{if(!condition)throw Error(message)};
const {CARS,createCareerSession,createTestState,fresh,buy,select,reward,stats,SAVE_KEY}=api;
let writes=0;const backing=new Map();const storage={getItem:k=>backing.get(k)??null,setItem:(k,v)=>{writes++;backing.set(k,v)}};
const initial=fresh();assert(buy(initial,'s13'),'career purchase');storage.setItem(SAVE_KEY,JSON.stringify(initial));
const s=createCareerSession(storage),baseline=backing.get(SAVE_KEY),before=writes;
assert(!s.testing&&s.state.active==='s13','normal start');
s.setTesting(true);assert(s.testing&&Object.keys(s.state.owned).length===CARS.length,'all cars unlocked');assert(select(s.state,'gt3rs'),'test GT3 RS selectable');
assert(s.upgrade('gt3rs','engine')&&s.state.owned.gt3rs.engine===1,'free upgrade');assert(s.state.cash===0,'no payment');assert(s.setTestUpgrades('gt3rs',3)&&stats(CARS.find(x=>x.id==='gt3rs'),s.state.owned.gt3rs).speed>82,'max upgrades');
assert(!s.upgrade('gt3rs','engine'),'max cap');assert(s.setTestUpgrades('gt3rs',0)&&s.state.owned.gt3rs.engine===0,'reset upgrades');
reward(s.state,1);assert(s.persist()&&writes===before&&backing.get(SAVE_KEY)===baseline,'no test writes');
s.setTesting(false);assert(!s.testing&&s.state.active==='s13'&&s.state.cash===4000&&!s.state.owned.gt3rs,'career restored');
assert(!s.setTestUpgrades('s13',3),'no max in career');assert(s.upgrade('s13','engine')&&s.state.cash===2200,'paid normal upgrade');assert(s.persist()&&writes===before+1,'normal save');
s.setTesting(true);assert(s.state.active==='gt3rs'&&s.state.wins===1,'test state retained within session');
const reloaded=createCareerSession(storage);assert(!reloaded.testing&&reloaded.state.active==='s13'&&reloaded.state.owned.s13.engine===1,'reload normal career');
assert(CARS.every(c=>createTestState().owned[c.id]),'catalog coverage');

console.log('Career/test-mode checks passed');
