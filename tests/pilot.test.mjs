import {test} from 'node:test';
import assert from 'node:assert/strict';
import {closestSwatch,passPhoto,pickColor} from '../request/palette.ts';
import {skin,hair} from '../lib/gifts.ts';

test('a local photo stays out of the request without explicit inclusion',()=>{
 const ref='data:image/jpeg;base64,dGVzdA==';
 assert.equal(passPhoto(ref),'');
 assert.equal(passPhoto(ref,false),'');
 assert.equal(passPhoto(ref,true),ref);
 assert.equal(passPhoto('',true),'');
});

test('the eyedropper offers each real swatch and ignores a bright outlier',()=>{
 for(const palette of [hair,skin])palette.forEach((hex,i)=>{
  const pixel=[...hex.slice(1).match(/../g).map(c=>parseInt(c,16)),255];
  assert.equal(closestSwatch(new Uint8ClampedArray([...pixel,255,255,255,255,...pixel]),palette),i);
 });
 assert.equal(closestSwatch(new Uint8ClampedArray(),hair),null);
 const img={naturalWidth:800,naturalHeight:400,getBoundingClientRect:()=>({left:40,top:50,width:200,height:100})};
 assert.equal(pickColor(img,239,150,hair),null);
 assert.equal(pickColor(img,39,52,skin),null);
});
