import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {readFileSync} from 'node:fs';
import {makeTour,tourTime,viewAt,checkStops,tourCamera,splitStops} from '../lib/family-trip.ts';
import {encodeGift,parseGift,readPass,giftLink} from '../lib/gifts.ts';
const controls=buildSync({stdin:{contents:"export * from './lib/pass-route';export * from './lib/request'",resolveDir:'.'},platform:'node',bundle:true,format:'cjs',write:false}).outputFiles[0].text;
const mod={exports:{}};
new Function('module',controls)(mod);
const {newRouteKey,openRoute,sealRoute,checkRequest,sealRequest}=mod.exports;
test('remote farm flybys use a short cruise with a precise clock on either side of a pin',()=>{
 const t=makeTour([0,1.19,2.38,3.57].map((x,i)=>({label:i?'Park':'Airport',lat:36+x,lon:-97})));
 assert.ok(t.fixes.length>4000&&t.duration<95);
 assert.equal(t.marks.length,3);
 assert.equal(tourTime(t,-1),0);
 assert.equal(tourTime(t,t.duration+1),t.fixes.at(-1).time);
 for(let i=1;i<t.clock.length;i+=13){
  const mid=(t.clock[i-1]+t.clock[i])/2;
  assert.ok(Math.abs(tourTime(t,mid)-(t.fixes[i-1].time+t.fixes[i].time)/2)<1e-7);
 }
 for(const mark of t.marks)assert.ok(viewAt(t,mark.at+1).blend>.95);
});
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
 for(const rows of [[],[places[0],places[0]],[{...places[0],lat:100}],[places[0],{...places[1],lon:-182}],[{...places[0],label:'street address'}]])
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
test('cross-country passes retain every pin in order, with no fixes along the gap',async()=>{
 const distant=[...places.slice(0,2),{label:'Grandparents',lat:40.7812,lon:-73.9665},{label:'Lake',lat:21.28,lon:-157.85}];
 const id='ff90bb34cc56dd78',key=newRouteKey();
 const token=await sealRoute(distant,id,key);
 const opened=await openRoute(token,id,key);
 const parts=splitStops(opened);
 assert.deepEqual(parts.map(a=>a.length),[2,1,1]);
 assert.deepEqual(parts.flat(),distant);
 const t=makeTour(opened);
 assert.equal(t.chapters.length,3);
 for(const [index,chapter] of t.chapters.entries()){
  assert.ok(chapter.duration>20&&chapter.duration<100);
  const here=parts[index][0];
  assert.ok(chapter.fixes.every(p=>Math.abs(p.lat-here.lat)<.3&&Math.abs(p.lon-here.lon)<.3));
  assert.equal(chapter.fixes[0].time,0);
  assert.equal(chapter.fixes.at(-1).altitude,10);
  assert.equal(tourTime(chapter,chapter.duration),chapter.fixes.at(-1).time);
 }
});
test('nearby places crossing state lines stay together, even when the last stop is far away',()=>{
 const border=[{label:'Park',lat:33.42,lon:-94.06},{label:'Family',lat:33.42,lon:-94.02}];
 assert.equal(makeTour(border).chapters.length,1);
 assert.equal(makeTour([...border,places[1]]).chapters.length,2);
});
test('short turns keep pins within 34 degrees below the horizon',()=>{
 const t=makeTour(['Park','Home','School'].map((label,i)=>({label,lat:30+.0033*i,lon:-97})));
 for(const m of t.marks){
  const p=t.fixes[m.index];
  const look=tourCamera(t,m.at,p,p.heading,-7);
  assert.ok(look.pitch>-34&&look.pitch<0);
  assert.ok(Math.abs(Math.tan(-look.pitch*Math.PI/180)*m.radius-p.altitude*.3048)<1);
 }
});
test('an unusable after-rounding pin pair is caught before issuing a route',async()=>{
 const near=[{label:'Home',lat:30.0000055,lon:-97},{label:'Park',lat:30.0031545,lon:-97}];
 checkStops(near);
 await assert.rejects(sealRoute(near,'aa12bb34cc56dd78',newRouteKey()),/350 m/);
});
test('requests use only a public encryption key and reject unapproved images or free-form labels',async()=>{
 const data={v:1,name:'Sunny',id:'aabbccddee112233',pilot:'13000',route:2,key:newRouteKey(),aircraft:'C172',places:[{label:'Park',address:'Local park'}],photo:''};
 assert.equal(Object.keys(JSON.parse(readFileSync('lib/request-public.json','utf8'))).sort().join(','),'e,kty,n');
 const file=await sealRequest(data);
 assert.ok(!file.includes(data.name)&&!file.includes(data.key)&&!file.includes('Local park'));
 assert.throws(()=>checkRequest({...data,photo:'https://example.org/img.jpg'}));
 assert.throws(()=>checkRequest({...data,places:[{label:'other',address:'123'}]}));
});
