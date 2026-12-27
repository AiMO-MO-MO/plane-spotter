import test from 'node:test';
import assert from 'node:assert/strict';
import {isolatedCore} from '../lib/field-detector.ts';
import {rank} from '../static/vision-core.mjs';

test('a faint compact cluster can supply a burst point, but noise and competing clusters cannot',()=>{
 const gray=new Uint8Array(160*160).fill(165);
 const measure=()=>isolatedCore(gray,160,160,640);
 function cluster(x,width){
  for(const y of [79,80])gray.fill(123,160*y+x,160*y+x+width);
 }
 cluster(79,2);
 assert.equal(measure(),undefined);
 cluster(79,3);
 const point=measure();
 assert.equal(point?.isolated,true);
 assert.equal(point?.pixels,6);
 assert.equal(point?.faint,true);
 cluster(111,3);
 assert.equal(measure(),undefined);
 gray.fill(165);
 cluster(79,10);
 assert.equal(measure(),undefined);
});

const family=k=>({H60:'HELI',H64:'HELI',B06:'HELI',C17:'MIL',U2:'MIL',A320:'JET'})[k];
function classify(photos,text){
 // Synthetic unit embeddings with controlled similarity to a single view.
 const vec=x=>[x,Math.sqrt(1-x*x)];
 return rank({
  photos:Object.entries(photos).map(([code,x])=>[code,vec(x),vec(x)]),
  text:Object.entries({NONE:23,...text}).map(([code,x])=>[code,vec(x/100)])
 },[[1,0]],family);
}
test('competing utility and attack helicopter references do not earn a model',()=>{
 const photos={H60:.91,H64:.87,A320:.72};
 const words={H60:29.5,H64:29,B06:28,A320:25};
 assert.equal(classify(photos,words).type,'HELI');
 assert.equal(classify(photos,{...words,H64:27}).type,'H60');
});
test('independent rotorcraft references can recover a category without overriding scenery',()=>{
 const photos={U2:.81,H60:.808,H64:.8};
 const words={H60:29.5,H64:29,U2:27};
 assert.equal(classify(photos,words).type,'HELI');
 assert.equal(classify(photos,{...words,NONE:28.5}).type,'SKY');
 assert.equal(classify({...photos,H64:.7},words).type,'SKY');
});
test('a weak military guess against a competing airliner asks for a retake',()=>{
 assert.equal(classify({U2:.76,A320:.75,C17:.74},{C17:28.2,A320:27.75,U2:26}).type,'SKY');
});
