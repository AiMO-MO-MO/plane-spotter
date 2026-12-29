import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {splitStops} from '../lib/family-trip.ts';
test('old passes on the separation threshold remain valid',()=>{
 assert.equal(splitStops([{lat:30.0002,lon:-90,label:'Lake'},{lat:30.0018,lon:-89.99687,label:'Park'}]).length,1);
});
test('PIN actions isolate the album and route key, and preview never forgets a real key',async()=>{
 const code=buildSync({entryPoints:['lib/device-album.ts'],bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
 const id='1122334455667788',key='plane-spotter-pass-'+id;
 const map=new Map([[key,'secret'],['gift-'+id+'-device-hearts','fav'],['gift-other-device-hearts','stay']]);
 const cleared=[];
 const storage={getItem:k=>map.get(k)||null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const db={open(name){
  const req={result:{close(){},transaction(){
   const tx={objectStore:()=>({clear(){cleared.push(name);queueMicrotask(()=>tx.oncomplete());}})};
   return tx;
  }}};
  queueMicrotask(()=>req.onsuccess());return req;
 }};
 function load(query){
  const m={exports:{}},href='https://aimo-mo-mo.github.io/plane-spotter/'+query+'#g=1.'+id+'.U3Vubnk.13000.1.H47~AA..AA.AA.AA';
  new Function('module','window','localStorage','indexedDB',code)(m,{location:{href}},storage,db);
  return m.exports;
 }
 const {deviceParent:parent,canForgetRoute}=load('');
 assert(canForgetRoute());assert(!load('?preview').canForgetRoute());
 const pin='358471';
 assert.equal((await parent({action:'clear',pin})).status,409);
 assert.ok((await parent({action:'setup',pin})).ok);
 for(const action of ['clear','forget'])assert.equal((await parent({action,pin:'000000'})).status,403);
 assert.deepEqual(cleared,[]);assert(map.has(key));
 assert.ok((await parent({action:'clear',pin})).ok);
 assert.deepEqual(cleared,['gift-'+id+'-device-album']);
 assert(!map.has('gift-'+id+'-device-hearts')&&map.has('gift-other-device-hearts')&&map.has(key));
 assert.ok((await parent({action:'forget',pin})).ok);
 assert(!map.has(key));assert(!canForgetRoute());
});
