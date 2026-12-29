import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {hazeCore} from '../lib/field-detector.ts';
import {cameraBasis} from '../lib/sky-guide.ts';
const code=buildSync({entryPoints:['lib/burst-recovery.ts'],bundle:true,platform:'node',format:'esm',write:false}).outputFiles[0];
const {bridgeHaze,recoverMotion}=await import('data:text/javascript;base64,'+Buffer.from(code.contents).toString('base64'));
const anchor={right:0,up:0,pixels:6,span:.003};
test('a weak return must be compact, unique and close to the first burst point',()=>{
 const light=new Uint8Array(240*240).fill(150);
 const find=()=>hazeCore(light,240,240,1200,anchor);
 const draw=(x,v)=>{for(const y of [119,120])light.fill(v,y*240+x,y*240+x+3);};
 for(const v of [129,171]){
  light.fill(150);
  draw(198,v);assert.equal(find(),undefined);
  draw(128,v);const found=find();
  assert.ok(found?.faint&&found.isolated&&found.pixels===6);
  assert.ok(Math.abs(found.right-9.5/1200)<.00001);
  draw(96,v);assert.equal(find(),undefined);
 }
 light.fill(150);light[120*240+120]=0;assert.equal(find(),undefined);
});
const direction={zoom:1,bearing:0,tilt:20,basis:cameraBasis(0,110,0)};
const point=i=>({...anchor,right:i*.002,isolated:true,faint:true});
const samples=(hits)=>Array.from({length:5},(_,i)=>({ms:180*i,direction,trial:hits.includes(i)?point(i):undefined}));
test('a measured fading point can complete a track, but cannot create one or overwrite the shutter',()=>{
 const weak=new Map([[0,point(0)],[1,point(1)],[3,point(3)]]);
 const s=samples([0,2,4]);assert.equal(recoverMotion(s,0),undefined);
 const untouched=s[0].trial;
 bridgeHaze(s,weak);
 assert.equal(s[0].trial,untouched);
 assert.ok(recoverMotion(s,0)?.motion.east>0);
 const still=samples([0,2,4]);
 bridgeHaze(still,new Map([[1,point(-5)],[3,point(12)]]));
 assert.equal(still.filter(f=>f.trial).length,3);
 const short=samples([0,4]);
 bridgeHaze(short,weak);
 assert.equal(short.filter(f=>f.trial).length,2);
 const late=samples([1,2,4]);bridgeHaze(late,weak);
 assert.equal(late[0].trial,undefined);assert.equal(recoverMotion(late,0),undefined);
});
