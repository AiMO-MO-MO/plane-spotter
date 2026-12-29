import test from 'node:test';
import assert from 'node:assert/strict';
import {guideCameraStartup} from '../lib/phone-permissions.ts';
const tick=()=>new Promise(r=>setImmediate(r));
test('an already permitted camera starts once without waiting for the motion sheet',async()=>{
 let resolve,opened=0;
 const pending=guideCameraStartup(new Promise(r=>resolve=r),async()=>true,()=>opened++,()=>true);
 await tick();assert.equal(opened,1);
 resolve(true);assert.equal(await pending,true);assert.equal(opened,1);
});
test('permission sheets stay sequential on first use and unsupported queries',async()=>{
 for(const query of [async()=>false,async()=>{throw Error('unsupported');}]){
  let resolve,opened=0;
  const pending=guideCameraStartup(new Promise(r=>resolve=r),query,()=>opened++,()=>true);
  await tick();assert.equal(opened,0);
  resolve(false);assert.equal(await pending,false);assert.equal(opened,1);
 }
});
test('exiting during prompts prevents late camera opens and a hung sensor never blocks a photo',async()=>{
 let open=0;
 await guideCameraStartup(Promise.resolve(false),async()=>true,()=>open++,()=>false);
 assert.equal(open,0);
 assert.equal(await guideCameraStartup(new Promise(()=>{}),async()=>false,()=>open++,()=>true,2),false);
 assert.equal(open,1);
});
