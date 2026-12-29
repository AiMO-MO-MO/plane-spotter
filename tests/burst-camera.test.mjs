import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
const code=buildSync({entryPoints:['lib/burst-camera.ts'],bundle:true,platform:'node',format:'esm',write:false}).outputFiles[0];
const {captureBurst}=await import('data:text/javascript;base64,'+Buffer.from(code.contents).toString('base64'));

function camera(t){
 const start=1700000000000;
 t.mock.timers.enable({apis:['Date','setTimeout'],now:start});
 const doc=globalThis.document=Object.assign(new EventTarget(),{hidden:false});
 t.after(()=>{delete globalThis.document;});
 const controller=new AbortController();
 const stats={jpeg:0,read:0,zoom:1,lens:1,delay:8,fail:false,dot:true};
 doc.createElement=()=>({
  getContext:()=>({
   drawImage(){},
   getImageData(_,__,w,h){
    stats.read++;
    if(stats.fail)throw Error('camera stopped');
    const data=new Uint8ClampedArray(w*h*4).fill(200);
    if(stats.dot)for(let y=0;y<2;y++){
     const i=4*((Math.floor(h/2)+y)*w+Math.floor(w/2)+stats.read);
     data.fill(74,i,i+4*5);
    }
    return {data};
   }
  }),
  toDataURL(){return 'photo'+(++stats.jpeg);}
 });
 let pending;
 const video={
  videoWidth:480,videoHeight:480,clientWidth:400,clientHeight:400,readyState:4,currentTime:1,
  srcObject:{getVideoTracks:()=>[{getSettings:()=>({zoom:stats.lens})}]},
  requestVideoFrameCallback(fn){pending=fn;return 17;},
  cancelVideoFrameCallback(id){assert.equal(id,17);pending=undefined;}
 };
 const basis={right:[1,0,0],up:[0,0,1],forward:[0,1,0]};
 const sample=()=>({time:Date.now()-stats.delay,direction:{bearing:stats.bearing??0,tilt:0,zoom:stats.zoom,basis}});
 function take(read=sample,onFrame){return captureBurst(video,1,read,controller.signal,onFrame);}
 function tick(frame,time=1+frame*.16){
  t.mock.timers.tick(160);
  const next=pending;pending=undefined;
  next?.(Date.now(),{presentedFrames:frame,mediaTime:time});
 }
 return {video,basis,doc,stats,start,controller,take,tick,pending:()=>!!pending};
}

test('one immediate JPEG and four independently timed video measurements',async t=>{
 const c=camera(t),shot=c.take();
 assert.equal(c.stats.jpeg,1);
 for(let n=1;n<=4;n++)c.tick(n);
 const result=await shot;
 assert.equal(result.photo,'photo1');
 assert.equal(result.samples.length,5);
 assert.ok(result.samples.every(x=>x.current));
 assert.equal(result.takenAt,new Date(c.start).toISOString());
 assert.equal(c.stats.jpeg,1);
 assert.equal(c.stats.read,5);
 assert.deepEqual(result.dot,result.frames[0].dot);
 assert.deepEqual(result.frames.map(f=>f.at),[0,160,320,480,640].map(ms=>(c.start+ms)/1000));
 assert.equal(new Set(result.frames.map(f=>f.dot.right)).size,5);
 for(const f of result.frames)assert.deepEqual(Object.keys(f).sort(),['at','direction','dot']);
 assert.equal(c.pending(),false);
});

test('missing heading or stale sensor skips waiting',async t=>{
 const c=camera(t);
 for(const sample of [()=>null,()=>({time:Date.now(),direction:{tilt:25,zoom:1}}),
  ()=>({time:Date.now(),direction:{bearing:0,tilt:0,zoom:1}}),
  ()=>({time:Date.now()-100,direction:{bearing:0,tilt:0,zoom:1,basis:c.basis}})]){
  assert.deepEqual((await c.take(sample)).frames,[]);
  assert.equal(c.pending(),false);
 }
});

test('a missed first dot does not interrupt sampling or move the original shutter',async t=>{
 const c=camera(t),counts=[];
 c.stats.dot=false;
 const shot=c.take(undefined,n=>counts.push(n));
 c.stats.dot=true;
 for(let i=1;i<=4;i++)c.tick(i);
 const result=await shot;
 assert.equal(result.dot,undefined);
 assert.equal(result.frames.length,4);
 assert.equal(result.frames[0].at,(c.start+160)/1000);
 assert.equal(result.takenAt,new Date(c.start).toISOString());
 assert.deepEqual(counts,[1,2,3,4,5]);
 assert.equal(c.stats.jpeg,1);
});

test('empty sky measures five frames but provides no dot or movement',async t=>{
 const c=camera(t),counts=[];
 c.stats.dot=false;
 const shot=c.take(undefined,n=>counts.push(n));
 for(let i=1;i<=4;i++)c.tick(i);
 const result=await shot;
 assert.deepEqual(result.frames,[]);
 assert.equal(result.dot,undefined);
 assert.deepEqual(counts,[1,2,3,4,5]);
 assert.equal(c.stats.jpeg,1);
});

test('stale samples and repeated video metadata cannot count as motion',async t=>{
 const c=camera(t),shot=c.take();
 c.tick(1);
 c.tick(1,1.24);
 c.tick(2,1.16);
 c.stats.delay=110;
 c.tick(4);
 t.mock.timers.tick(300);
 const result=await shot;
 assert.equal(result.photo,'photo1');
 assert.equal(c.stats.read,2);
 assert.deepEqual(result.frames,[]);
 assert.equal(c.pending(),false);
});

test('changing either lens or zoom discards burst and keeps shutter',async t=>{
 const c=camera(t);
 for(const property of ['zoom','lens']){
  const shot=c.take();c.tick(1);c.tick(2);c.stats[property]++;c.tick(3);
  const result=await shot;
  assert.deepEqual(result.frames,[]);
  assert.ok(result.dot);
 }
});

test('abort or hidden view cancels sampling and delivery',async t=>{
 const c=camera(t),first=c.take();
 c.doc.hidden=true;c.doc.dispatchEvent(new Event('visibilitychange'));
 assert.equal(await first,undefined);
 assert.equal(c.pending(),false);
 c.doc.hidden=false;
 const second=c.take();c.controller.abort();
 assert.equal(await second,undefined);
 assert.equal(c.pending(),false);
 assert.equal(await c.take(),undefined);
 assert.equal(c.stats.jpeg,2);
});

test('legacy timer fallback checks media progress and tolerates camera failure',async t=>{
 const c=camera(t);
 delete c.video.requestVideoFrameCallback;
 const first=c.take();t.mock.timers.tick(910);
 assert.deepEqual((await first).frames,[]);
 assert.equal(c.stats.read,1);
 const shot=c.take();
 for(let i=0;i<4;i++){
  if(i===2)c.stats.fail=true;
  c.video.currentTime+=.16;
  t.mock.timers.tick(160);
 }
 const result=await shot;
 assert.equal(result.photo,'photo2');
 assert.equal(result.frames.length,3);
});

test('callback timestamps can start far below the media element clock',async t=>{
 const c=camera(t);
 c.video.currentTime=86370;
 const shot=c.take();
 for(let i=1;i<=4;i++)c.tick(i,i*.16);
 assert.equal((await shot).frames.length,5);
});

test('incomplete callback metadata can recover with advancing playback, never by timer alone',async t=>{
 for(const advances of [true,false]){
  const c=camera(t);
  const shot=c.take();
  if(advances)c.video.currentTime+=.16;
  c.tick(1,NaN);
  for(let i=0;i<5;i++){
   if(advances)c.video.currentTime+=.16;
   t.mock.timers.tick(160);
  }
  const result=await shot;
  assert.equal(result.frames.length,advances?5:0);
  assert.equal(result.photo,'photo1');
  t.mock.timers.reset();
 }
});

test('stalled callbacks switch once to measured playback with a bounded wait',async t=>{
 const c=camera(t);
 let count=100;
 c.video.getVideoPlaybackQuality=()=>({totalVideoFrames:count,droppedVideoFrames:2});
 const shot=c.take();
 for(const ms of [210,160,160,160]){
  count+=4;
  t.mock.timers.tick(ms);
 }
 assert.equal((await shot).frames.length,5);
 assert.equal(c.stats.jpeg,1);
 assert.equal(c.pending(),false);
 const frozen=c.take();
 t.mock.timers.tick(910);
 assert.deepEqual((await frozen).frames,[]);
 assert.equal(c.pending(),false);
});

test('unsupported callbacks and quality statistics still allow timed captures',async t=>{
 const c=camera(t);
 c.video.requestVideoFrameCallback=()=>{throw Error('unavailable');};
 c.video.getVideoPlaybackQuality=()=>{throw Error('unavailable');};
 const shot=c.take();
 for(let n=0;n<4;n++){c.video.currentTime+=.16;t.mock.timers.tick(160);}
 assert.equal((await shot).frames.length,5);
});

test('secondary camera analysis releases pixels, excludes changing zoom and uses one JPEG',async t=>{
 const c=camera(t);
 c.stats.dot=false;
 const shot=c.take();
 for(let i=1;i<=4;i++)c.tick(i);
 const r=await shot;
 assert.equal(r.samples.length,5);
 assert.equal(c.stats.jpeg,1);
 for(const sample of r.samples)assert.deepEqual(Object.keys(sample).sort(),['current','direction','ms','offset','trial']);
 const retry=c.take();
 for(let i=1;i<=3;i++)c.tick(i);
 c.stats.lens=2;c.tick(4);
 assert.equal((await retry).samples,undefined);
});

test('a disappearing first dot needs real follow-up frames to be treated as fleeting',async t=>{
 const c=camera(t),shot=c.take();
 c.stats.dot=false;
 for(let n=1;n<=4;n++)c.tick(n);
 const fleeting=await shot;
 assert.ok(fleeting.dot);
 assert.equal(fleeting.fleeting,true);
 assert.equal(fleeting.photo,'photo1');
 c.stats.dot=true;
 const stalled=c.take();t.mock.timers.tick(910);
 assert.equal((await stalled).fleeting,undefined);
 assert.equal((await c.take(()=>null)).fleeting,undefined);
});
