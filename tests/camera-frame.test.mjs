import {test} from 'node:test';
import assert from 'node:assert/strict';
import {frameCrop,clampZoom,lensStep} from '../lib/camera-frame.ts';
import {skyMarker,aimAt,cameraBasis} from '../lib/sky-guide.ts';
test('camera crops what fills the view in either orientation and stays centered',()=>{
 for(const [w,h,vw,vh] of [[1920,1080,390,844],[1080,1920,390,844],[1920,1080,844,390]]){
  const base=frameCrop(w,h,vw,vh,1);
  for(const z of [1,2,3.2,4]){
   const box=frameCrop(w,h,vw,vh,z);
   assert.ok(Math.abs(box.w/box.h-vw/vh)<.001);
   assert.ok(Math.abs(box.w*z-base.w)<.001);
   assert.equal(box.x+box.w/2,w/2);assert.equal(box.y+box.h/2,h/2);
  }
 }
 assert.equal(clampZoom(50),4);assert.equal(clampZoom(.2),1);
});
test('AR lock and arrow adapt as field of view narrows',()=>{
 const basis=cameraBasis(0,90,0),dir=[.16,.987,0];
 const wide=aimAt(dir,basis,true,1),close=aimAt(dir,basis,true,4);
 assert.ok(wide.aligned);assert.equal(close.aligned,false);
 assert.ok(skyMarker(wide).inView);assert.equal(skyMarker(close,4).inView,false);
});

test('coarse hardware steps cannot zoom past the dial or crop out the subject',()=>{
 for(const step of [.1,.6,.8,1,2])for(let n=10;n<=40;n++){
  const request=n/10,lens=lensStep(request,{min:1,max:3.3,step});
  assert.ok(lens>=1&&lens<=Math.min(request,3.3));
  assert.ok(Math.abs((lens-1)/step-Math.round((lens-1)/step))<1e-8);
  assert.ok(lens+step>Math.min(request,3.3)-1e-8);
 }
 assert.equal(lensStep(2,{min:1,max:4,step:.6}),1.6);
 for(const invalid of [undefined,{min:1,max:NaN},{min:1,max:4,step:-1}])
  assert.equal(lensStep(2,invalid),undefined);
});
