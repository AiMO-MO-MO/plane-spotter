import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {readFileSync} from 'node:fs';
import {makeTour,tourTime,viewAt,checkStops,tourCamera} from '../lib/family-trip.ts';
import {encodeGift,parseGift,readPass,giftLink} from '../lib/gifts.ts';
const controls=buildSync({stdin:{contents:"export * from './lib/pass-route';export * from './lib/request'",resolveDir:'.'},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text;
const mod={exports:{}};
new Function('module',controls)(mod);
const {newRouteKey,openRoute,sealRoute,checkRequest,sealRequest}=mod.exports;
const places=[
 {label:'Airport',lat:30.1945,lon:-97.6699},
 {label:'Park',lat:30.265,lon:-97.77},
 {label:'Favorite place',lat:30.28,lon:-97.73},
 {label:'Headquarters',lat:30.39,lon:-97.80}
];
test('family flight keeps the side window centered on each stop and ends by the final pin',()=>{
 for(const stops of [places,places.slice(1),places.slice(1,2),places.slice(0,2)]){
  const t=makeTour(stops);
  assert.ok(t.duration>15&&t.duration<180);
  assert.equal(t.marks.length,stops.length-(t.airport?1:0));
  assert.ok(t.clock.every((s,i)=>Number.isFinite(s)&&(!i||s>t.clock[i-1])));
  assert.ok(t.fixes.every((p,i)=>Number.isFinite(p.heading)&&Number.isFinite(p.altitude)&&(!i||p.time>t.fixes[i-1].time)));
  for(const m of t.marks){
   const p=t.fixes[m.index];
   assert.equal(tourTime(t,m.at),p.time);
   assert.equal(viewAt(t,m.at).label,m.label);
   assert.equal(viewAt(t,m.at).blend,1);
   const bearing=Math.atan2((m.pin.lon-p.lon)*Math.cos(p.lat*Math.PI/180),m.pin.lat-p.lat)*180/Math.PI;
   assert.ok(Math.abs(Math.abs((bearing-p.heading+540)%360-180)-90)<2);
  }
  assert.ok(Math.abs(t.fixes.at(-1).lat-stops.at(-1).lat)<1e-6);
  assert.equal(t.fixes.at(-1).altitude,10);
 }
});
test('unusable pins are rejected before making a pass',()=>{
 for(const rows of [[],[places[0],places[0]],[{...places[0],lat:100}],[places[0],{...places[1],lon:-25}],[{...places[0],label:'street address'}]])
  assert.throws(()=>checkStops(rows));
});
test('close and distant stops keep the camera on one side without whip turns',()=>{
 for(const step of [.004,.1,.8]){
  const t=makeTour(['Park','Home','Old house'].map((label,i)=>({lat:30+step*i,lon:-97,label})));
  let previous;
  t.fixes.forEach((p,i)=>{
   const camera=tourCamera(t,t.clock[i],p,p.heading,-7);
   assert.ok(camera.pitch>=-34&&camera.pitch<=0);
   if(i)assert.ok(Math.abs((camera.bearing-previous+540)%360-180)/(t.clock[i]-t.clock[i-1])<65);
   previous=camera.bearing;
  });
 }
});
test('the link excludes addresses and the key. A different key or gift cannot open a route',async()=>{
 const key=newRouteKey(),id='aa12bb34cc56dd78';
 const tour=await sealRoute(places,id,key);
 const g={id,route:1,pilot:'13000',name:'Sunny',cards:['H47'],tour};
 const link=giftLink(g);
 assert.ok(!link.includes(key)&&!link.includes('30.1945')&&!link.includes('Airport'));
 const cards=new Set(g.cards);
 assert.deepEqual(readPass(link,cards),g);
 assert.deepEqual(await openRoute(tour,id,key),places);
 await assert.rejects(openRoute(tour,id,newRouteKey()));
 await assert.rejects(openRoute(tour,'0000000000000000',key));
 assert.equal(parseGift(encodeGift(g)+'~bad',cards),null);
});
test('requests use only a public encryption key and reject unapproved images or free-form labels',async()=>{
 const data={v:1,name:'Sunny',id:'aabbccddee112233',pilot:'13000',route:2,key:newRouteKey(),aircraft:'C172',places:[{label:'Park',address:'Local park'}],photo:''};
 assert.equal(Object.keys(JSON.parse(readFileSync('lib/request-public.json','utf8'))).sort().join(','),'e,kty,n');
 const file=await sealRequest(data);
 assert.ok(!file.includes(data.name)&&!file.includes(data.key)&&!file.includes('Local park'));
 assert.throws(()=>checkRequest({...data,photo:'https://example.org/img.jpg'}));
 assert.throws(()=>checkRequest({...data,places:[{label:'other',address:'123'}]}));
});
