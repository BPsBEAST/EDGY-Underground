import assert from 'node:assert/strict';
import {mobileDevice,renderProfile,adaptiveRatio,TouchKeys} from '../mobile.mjs';
assert.equal(mobileDevice({touch:5,width:390,height:844}),true);
assert.equal(mobileDevice({coarse:true,width:844,height:390}),true);
assert.equal(mobileDevice({width:1920,height:1080}),false);
const low=renderProfile(true,'auto',3);
assert.equal(low.low,true);assert.equal(low.pixelRatio,1);assert.equal(low.fps,30);
assert.equal(renderProfile(false,'auto',2).fps,60);
assert.equal(renderProfile(true,'high',3).pixelRatio,1.65);
assert.equal(adaptiveRatio(.65,low,15),.65);
assert.equal(adaptiveRatio(1,low,15),.9);
assert.equal(adaptiveRatio(1,low,30),1);
const keys=new TouchKeys();keys.press(1,'ArrowUp');keys.press(2,'ArrowLeft');
assert.ok(keys.has('ArrowUp')&&keys.has('ArrowLeft'));keys.press(3,'ArrowUp');keys.release(1);assert.ok(keys.has('ArrowUp'));keys.release(3);assert.ok(!keys.has('ArrowUp')&&keys.has('ArrowLeft'));keys.clear();assert.ok(!keys.has('ArrowLeft'));
console.log('Mobile render profile and multi-touch logic passed.');

const high=renderProfile(false,'auto',2);assert.equal(adaptiveRatio(1.65,high,35),1.55);assert.equal(adaptiveRatio(1,high,35),1);assert.equal(adaptiveRatio(1.2,high,60),1.25);
assert.equal(adaptiveRatio(.8,renderProfile(false,'auto',.8),35),.8);
