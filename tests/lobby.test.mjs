import assert from 'node:assert/strict';
import {MAX_PLAYERS,makeCode,normalizeCode,validCode,cleanName,cleanState} from '../lobby.mjs';
assert.equal(MAX_PLAYERS,4);assert.equal(makeCode({getRandomValues:a=>a.fill(0)}),'AAAAAAAA');
assert.equal(normalizeCode('ab cd-2345'),'ABCD2345');assert.ok(validCode('ABCD2345'));assert.ok(!validCode('IO123456'));
assert.equal(cleanName('  Driver  '),'Driver');assert.equal(cleanName('x'.repeat(50)).length,20);
const cars=new Set(['s13','gt3rs']),state={car:'s13',x:0,z:120,h:0,color:0xffffff,driving:true};
assert.deepEqual(cleanState(state,cars),state);for(const bad of [{x:9999},{z:NaN},{h:Infinity},{color:-1},{car:'unknown'},{driving:'yes'}])assert.equal(cleanState({...state,...bad},cars),null);
console.log('Lobby code and state validation passed');
