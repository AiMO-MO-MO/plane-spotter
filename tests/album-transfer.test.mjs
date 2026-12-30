import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';

const bundle=buildSync({stdin:{contents:"export * from './lib/album-transfer';export * from './lib/device-album';export * from './lib/current-edition'",resolveDir:'.'},bundle:true,format:'cjs',platform:'node',write:false}).outputFiles[0].text;
const id='1122334455667788',other='8877665544332211',hearts='gift-'+id+'-device-hearts';
const one={id:'first',title:'Skyhawk',capturedAt:'2026-10-05T12:30:00Z',aircraft:{type:'C172',name:'Skyhawk'},photo:'data:image/jpeg;base64,/9j/AAAA',track:[{lat:34,lon:-96,time:500,altitude:2500,heading:270}]};
const two={...one,id:'second',place:{lat:32.14265,lon:-99.12345,label:'Park'},key:'not exported',aircraft:{...one.aircraft,image:'not exported'}};

function device(rows=[],album=id,flags=''){
 const books=new Map(rows.map(r=>[r.id,r]));
 const storage=new Map([['plane-spotter-pass-'+album,'do not transfer']]);
 let blocked=false;
 const database={open(name){
  assert.equal(name,'gift-'+album+'-device-album');
  const req={result:{close(){},transaction(){
   const added=[];
   const tx={objectStore:()=>({
    getAll:()=>result([...books.values()]),
    getAllKeys:()=>result([...books.keys()]),
    add:r=>{assert(!books.has(r.id));added.push(r);}
   })};
   function result(value){
    const q={result:value};
    queueMicrotask(()=>{
     q.onsuccess();
     if(blocked){tx.onabort();return;}
     for(const row of added)books.set(row.id,row);
     tx.oncomplete();
    });
    return q;
   }
   return tx;
  }}};
  queueMicrotask(()=>req.onsuccess());return req;
 }};
 function load(base='https://aimo-mo-mo.github.io/plane-spotter/',name='U3Vubnk'){
  const href=base+flags+(album?'#g=1.'+album+'.'+name+'.13000.1.H47':'');
  const mod={exports:{}};
  new Function('module','window','localStorage','indexedDB',bundle)(mod,{location:{href}},
   {getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},database);
  return mod.exports;
 }
 return {books,storage,load,block:v=>blocked=v,...load()};
}

test('PIN-protected transfer works across hosts, handles corrected passes and never overwrites a sighting',async()=>{
 const original=device([one,two]),target=device([{...one,photo:null}]);
 const pin='674932',newPin='326780',code=original.transferCode();
 original.storage.set(hearts,'["type:C172"]');target.storage.set(hearts,'["reg:N9643C"]');
 assert.equal((await original.deviceParent({action:'backup',pin,code})).status,409);
 await original.deviceParent({action:'setup',pin});
 assert.equal((await original.deviceParent({action:'backup',pin:newPin,code})).status,403);
 const response=await original.deviceParent({action:'backup',pin,code});
 assert(response.ok);
 assert.deepEqual(['x-sightings','x-photos','x-favorites'].map(k=>response.headers.get(k)),['2','2','1']);
 const file=await response.blob();
 const contents=await original.unpackAlbum(id,code,file);
 assert.deepEqual(Object.keys(contents).sort(),['hearts','rows']);
 assert(!JSON.stringify(contents).includes('not exported'));
 assert.deepEqual(contents.rows[1].place,{lat:32.14,lon:-99.12,label:'Park'});
 assert.deepEqual(contents.rows[1].track,one.track);
 const restore={action:'restore',file,pin:newPin,code};
 const replacement=target.load('https://example.org/fly/','S2Fp');
 assert.equal(replacement.gift.name,'Kai');
 await replacement.deviceParent({action:'setup',pin:newPin});
 assert.equal((await replacement.deviceParent({...restore,pin})).status,403);
 const sibling=device([],other);
 await sibling.deviceParent({action:'setup',pin:newPin});
 assert.equal((await sibling.deviceParent(restore)).status,422);
 const review={...restore,action:'inspect'};
 assert.equal((await sibling.deviceParent(review)).status,422);
 assert.equal(sibling.books.size,0);
 assert.equal((await replacement.deviceParent({...review,pin})).status,403);
 assert.deepEqual(await (await replacement.deviceParent(review)).json(),{sightings:1,photos:1,favorites:1,skipped:1});
 assert.equal(target.books.size,1);
 assert.equal(target.storage.get(hearts),'["reg:N9643C"]');
 assert.equal((await replacement.deviceParent({...restore,code:target.transferCode()})).status,422);
 assert.equal((await replacement.deviceParent({...restore,file:file.slice(0,-1)})).status,422);
 assert.equal(target.books.size,1);
 target.block(true);
 await assert.rejects(replacement.deviceParent(restore));
 assert.equal(target.books.size,1);
 assert.equal(target.storage.get(hearts),'["reg:N9643C"]');
 target.block(false);
 assert.deepEqual(await (await replacement.deviceParent(restore)).json(),{added:1});
 assert.deepEqual(await (await target.deviceParent(restore)).json(),{added:0});
 assert.deepEqual(await (await replacement.deviceParent(review)).json(),{sightings:0,photos:0,favorites:0,skipped:2});
 assert.equal(target.books.get('first').photo,null);
 assert.equal(target.books.get('second').photo,two.photo);
 assert.equal(target.storage.get(hearts),'["reg:N9643C","type:C172"]');
 assert.equal(target.storage.get('plane-spotter-pass-'+id),'do not transfer');
 assert.equal((await target.deviceSightings()).collection[0].count,2);
});

test('no transfers in demo or previews, no malformed imported content',async()=>{
 for(const s of [device([],id,'?preview'),device([],'')]){
  assert(!s.canTransfer());
  const pin='327437',code=s.transferCode();
  await s.deviceParent({action:'setup',pin});
  assert.equal((await s.deviceParent({action:'backup',pin,code})).status,400);
 }
 const s=device(),code=s.transferCode();
 for(const rows of [[one,one],[{...one,photo:'https://example.org'}],[{...one,track:[{lat:91,lon:-120,time:5}]}]]){
  await assert.rejects(s.packAlbum(id,code,{hearts:[],rows}));
 }
});
