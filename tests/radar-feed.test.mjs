import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createRadarFeed} from '../lib/radar-feed.mjs';
test('100 simulated phones on a rate-limited network stagger retries and honor server pauses',async()=>{
 let now=Date.now(),calls=0;
 const readers=Array.from({length:100},(_,i)=>createRadarFeed(async()=>{
  calls++;
  return new Response('',{status:429,headers:{'Retry-After':'30'}});
 },()=>now,undefined,()=>i/100));
 await Promise.all(readers.map(f=>f.scan(area)));
 assert.equal(calls,100);
 const waits=readers.map(f=>f.wait());
 assert.ok(Math.min(...waits)>=30&&Math.max(...waits)<=50);
 assert.ok(new Set(waits).size>=20);
 now+=29000;
 await Promise.all(readers.map(f=>f.target(plane.hex)));
 assert.equal(calls,100);
 now+=1000;
 await Promise.all(readers.map(f=>f.scan(area)));
 assert.equal(calls,101);
});
test('a slower tab cannot erase the browser cooldown or keep location in storage',async()=>{
 let now=Date.now(),resolve;
 const map=new Map(),storage={setItem:(k,v)=>map.set(k,v),getItem:k=>map.get(k)};
 const a=createRadarFeed(()=>new Promise(r=>resolve=r),()=>now,storage);
 const pending=a.scan(area);
 const key=[...map.keys()][0];
 map.set(key,String(now+3600000));
 resolve(new Response('',{status:429}));
 await pending;
 assert.equal(map.size,1);
 assert.equal(map.get(key),String(now+3600000));
 const b=createRadarFeed(()=>assert.fail('should not request'),()=>now,storage);
 assert.equal(b.wait(),3600);
 assert.equal(await b.scan(area),null);
 assert.equal(await b.target(plane.hex),null);
});
const area={lat:36.1337,lon:-86.6824};
const plane={hex:'a34567',lat:36.14,lon:-86.68,alt_baro:5300,seen_pos:.3,t:'C172'};
test('partial radio messages do not hide a valid position or become a new fix',async()=>{
 const now=Date.now();
 const feed=ac=>createRadarFeed(async()=>Response.json({now,ac}),()=>now);
 for(const bad of [{seen_pos:0,lat:null},{seen_pos:0,lon:-182},{seen_pos:-3},{seen_pos:null},{seen_pos:'0'}]){
  const row={...plane,...bad};
  assert.equal(await feed([row]).scan(area),null);
  assert.equal((await feed([row,plane]).scan(area)).contacts[0].positionAt,now/1000-.3);
 }
 assert.equal((await feed([{...plane,seen_pos:undefined,seen:4}]).scan(area)).contacts[0].positionAt,now/1000-4);
});
test('no query for invalid GPS and a backgrounded tab cancels the actual fetch',async()=>{
 let signal,done;
 const reader=createRadarFeed((url,opts)=>{signal=opts.signal;return new Promise(resolve=>done=resolve);});
 for(const bad of [null,{lat:0,lon:181},{lat:NaN,lon:0}])assert.equal(await reader.scan(bad),null);
 assert.equal(signal,undefined);
 const pending=reader.scan(area);
 reader.forget();assert.equal(signal.aborted,true);
 done(new Response('',{status:429,headers:{'Retry-After':'86400'}}));
 assert.equal(await pending,null);
 assert.ok(reader.wait()<=11);
});
test('a lagging response cannot bring a landed aircraft back to radar',async()=>{
 let now=Date.now(),server=now,ac=[{...plane,alt_baro:'ground'}];
 const feed=createRadarFeed(async()=>Response.json({now:server,ac}),()=>now);
 const report=await feed.scan(area);
 assert.deepEqual(report.contacts,[]);
 assert.deepEqual(report.grounded,[plane.hex]);
 now+=11000;server-=1000;ac=[plane];
 assert.equal(await feed.scan(area),null);
 assert.deepEqual(feed.recent(area).contacts,[]);
});
test('one rounded area request serves radar and a quick photo, no coordinates in storage or guided requests',async()=>{
 const calls=[],storage=new Map();
 const timer={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)};
 let now=Date.now();
 const reader=createRadarFeed(async (url,opts)=>{
  assert.equal(opts.credentials,'omit');assert.equal(opts.referrerPolicy,'no-referrer');
  calls.push(url);return Response.json({now,ac:[plane]});
 },()=>now,timer);
 const scan=await reader.scan(area);
 assert.equal(scan.contacts[0].type,'C172');
 assert.equal(calls[0],'https://avioadsb.org/v1/point/36.13/-86.68/25');
 assert.equal(reader.recent(area),scan);
 assert.equal(await reader.scan(area),scan);
 assert.equal(reader.recent({...area,lat:35}),null);
 assert.equal(await reader.target(plane.hex),null);
 assert.equal(calls.length,1);
 now+=11000;
 assert.equal((await reader.target(plane.hex)).contact.type,'C172');
 assert.equal(calls[1],'https://avioadsb.org/v1/hex/a34567');
 assert.deepEqual([...storage.values()],[String(now+11000)]);
 reader.forget();assert.equal(reader.recent(area),null);
});
test('daily limit, stale response, malformed result and blocked browser all allow backup',async()=>{
 let count=0;
 const reader=createRadarFeed(async()=>{count++;return new Response('',{status:429,headers:{'Retry-After':'3600'}})});
 assert.equal(await reader.scan(area),null);assert.equal(await reader.scan(area),null);
 assert.equal(count,1);assert.ok(reader.wait()>3500);
 for(const load of [async()=>Response.json({now:Date.now()-99000,ac:[plane]}),async()=>Response.json({}),async()=>{throw Error('Blocked')}]){
  assert.equal(await createRadarFeed(load).scan(area),null);
 }
});

test('radar and guide agree on one newest fix even if an old duplicate is nearer',async()=>{
 const now=Date.now(),near={...plane,lat:36.131,lon:-86.68,seen_pos:18};
 const latest={...plane,hex:plane.hex.toUpperCase(),lat:36.2,seen_pos:1,track:270};
 for(const ac of [[near,latest],[latest,near]]){
  const reader=()=>createRadarFeed(async()=>Response.json({now,ac}),()=>now);
  const scan=await reader().scan(area);
  assert.equal(scan.contacts.length,1);
  assert.equal(scan.contacts[0].heading,270);
  assert.deepEqual((await reader().target(plane.hex)).contact.lat,latest.lat);
 }
});

test('a fresh landing beats an earlier airborne row, but a takeoff beats old ground data',async()=>{
 const now=Date.now();
 const target=(groundAge,airAge)=>createRadarFeed(async()=>Response.json({now,ac:[
  {...plane,seen_pos:airAge},{hex:plane.hex,alt_baro:'ground',seen:groundAge}
 ]}),()=>now).target(plane.hex);
 const landed=await target(0,4);
 assert.equal(landed.contact,null);
 assert.equal(landed.grounded,true);
 assert.equal((await target(1,1)).contact,null);
 assert.equal((await target(4,0)).contact.hex,plane.hex);
});

test('a cached radar scan ages out even during cooldown, without another direct request',async()=>{
 let now=Date.now(),calls=0;
 const reader=createRadarFeed(async()=>{calls++;return Response.json({now,ac:[{...plane,seen_pos:25}]})},()=>now);
 assert.equal((await reader.scan(area)).contacts.length,1);
 now+=6000;
 assert.equal(await reader.scan(area),null);
 assert.equal(calls,1);
});

test('leaving the foreground discards a pending guide response',async()=>{
 let finish;
 const reader=createRadarFeed(()=>new Promise(resolve=>{finish=resolve}));
 const pending=reader.target(plane.hex);
 reader.forget();
 finish(Response.json({now:Date.now(),ac:[plane]}));
 assert.equal(await pending,null);
});
