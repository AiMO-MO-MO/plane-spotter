import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {shutterPosition,photoTraffic} from '../lib/sighting.ts';
import {skyChoices,signedAngle,aimAt,skyMarker,cameraBasis} from '../lib/sky-guide.ts';
import {createRadarFeed} from '../lib/radar-feed.mjs';

const code=buildSync({entryPoints:['lib/sightline.ts'],bundle:true,write:false,platform:'node',format:'esm'}).outputFiles[0];
const {guideLook}=await import('data:text/javascript;base64,'+Buffer.from(code.contents).toString('base64'));
const observer={lat:30,lon:-97,altitude:100,accuracy:10,timestamp:100000};
const plane={lat:30.02,lon:-97.01,hex:'abcdef',type:'B738',altitude:4000,speed:180,heading:90,verticalRate:1500,positionAt:100};

test('the lock stays inside the centre search patch in portrait, landscape and zoom',()=>{
 const basis=cameraBasis(0,90,0);
 for(const shape of [390/844,844/390,1])for(const zoom of [1,2,4]){
  for(let angle=-36;angle<=36;angle+=.5){
   const a=angle*Math.PI/180;
   const ray=shape<1?[Math.sin(a),Math.cos(a),0]:[0,Math.cos(a),Math.sin(a)];
   const aim=aimAt(ray,basis,true,zoom,shape);
   const marker=skyMarker(aim,zoom,shape);
   const offset=Math.abs(Math.tan(a))*zoom/(2*Math.tan(32*Math.PI/180)*Math.min(shape,1/shape));
   if(offset>.26)assert.equal(aim.aligned,false);
   if(offset<.1)assert.equal(aim.aligned,true);
   assert.equal(marker.inView,offset<=.5);
  }
 }
});
test('behind the viewer never becomes a centred marker at a tangent wrap',()=>{
 const back=aimAt([0,-1,0],cameraBasis(0,90,0),true,4,.46);
 const marker=skyMarker(back,4,.46);
 assert.ok(!marker.inView&&marker.left>80);
});

test('first dot seen late in a burst still uses the shutter bracket, never a stored estimate',()=>{
 const later={...plane,lon:-96.99,heading:72,altitude:4270,positionAt:130};
 const reports=[plane,later].map(p=>({contacts:[p],observedAt:p.positionAt}));
 const [p]=photoTraffic(reports,observer.lat,observer.lon,115);
 const predicted=shutterPosition(p,115.2);
 const look=guideLook(observer,predicted,115.2,115.2);
 // An eastbound airliner moves under 20 metres in 200 ms.
 assert.ok(Math.abs(signedAngle(look.bearing))<.6);
 assert.ok(Math.abs(predicted.altitude-4135)<6);
 assert.equal(p.positionAt,100);
 assert.equal(p.lon,plane.lon);
 assert.equal(shutterPosition(p,131).altitude,plane.altitude);
});
test('a reported climb cannot be inferred from travel opposite the reported course',()=>{
 const before={...plane,lon:-96.991,positionAt:80,altitude:3500,verticalRate:undefined};
 const now={...plane,verticalRate:undefined};
 const [p]=photoTraffic([before,now].map(p=>({contacts:[p],observedAt:p.positionAt})),30,-97,108);
 assert.equal(shutterPosition(p,108).altitude,4000);
});
test('the radar dot and guide point together up to expiry, even for climbing and descending planes',()=>{
 for(const verticalRate of [-1800,0,1800])for(const age of [0,5,20,25,29.9,30,31]){
  const p={...plane,verticalRate};
  const [dot]=skyChoices([p],observer,100,100+age,()=>'Passenger jet');
  const guide=guideLook(observer,p,100,100+age);
  const expected=guideLook(observer,shutterPosition(p,100+age),100+age,100+age);
  assert.ok(Math.abs(guide.bearing-expected.bearing)<.001);
  assert.ok(Math.abs(guide.elevation-expected.elevation)<.001);
  assert.ok(Math.abs(dot.bearing-guide.bearing)<.001);
  assert.ok(Math.abs(dot.elevation-guide.elevation)<.001);
  assert.equal(dot.radar,age<=30);
  assert.equal(p.altitude,4000);
 }
});
test('a photo during refresh shares the pending radar lookup without leaking to another area',async()=>{
 let send,calls=0;
 const feed=createRadarFeed(()=>{calls++;return new Promise(resolve=>send=resolve);});
 const radar=feed.scan(observer),photo=feed.scan({...observer,lat:30.0001});
 assert.equal(await feed.scan({...observer,lat:33}),null);
 send(Response.json({now:Date.now(),ac:[{...plane,alt_baro:4000,seen_pos:1}]}));
 assert.equal((await radar).contacts.length,1);
 assert.equal(await photo,await radar);
 assert.equal(calls,1);
});
test('the foreground boundary clears both consumers of a pending request',async()=>{
 let send;
 const feed=createRadarFeed(()=>new Promise(resolve=>send=resolve));
 const radar=feed.scan(observer),photo=feed.scan(observer);
 feed.forget();
 send(Response.json({now:Date.now(),ac:[]}));
 assert.deepEqual(await Promise.all([radar,photo]),[null,null]);
 assert.equal(feed.recent(observer),null);
});
test('honor a server retry date across reloads without sending another lookup',async()=>{
 let now=Math.floor(Date.now()/1000)*1000,calls=0;
 const stored=new Map(),timer={getItem:k=>stored.get(k),setItem:(k,v)=>stored.set(k,v)};
 const make=()=>createRadarFeed(async()=>{
  calls++;
  return new Response('',{status:429,headers:{'Retry-After':new Date(now+3600000).toUTCString()}});
 },()=>now,timer);
 await make().scan(observer);
 now+=120000;
 assert.equal(await make().target('abcdef'),null);
 assert.equal(calls,1);
 assert.equal(make().wait(),3480);
});
