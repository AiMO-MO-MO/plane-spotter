import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {detailError,sceneryStart,pocketMap,flightTime} from '../lib/flight-scenery.ts';
import {centered,handling,steer,flyBeside} from '../lib/steering.ts';
import {makeTour} from '../lib/family-trip.ts';

test('scrubbing to the browser-rounded end of Lake Georgetown completes the flight',()=>{
 const end=152.4669861780183;
 assert.equal(flightTime(0,end,152.466986178018),end);
 assert.equal(flightTime(1,1+end,152.466986178018),1+end);
 assert.equal(flightTime(0,end,152),152);
 assert.equal(flightTime(5,60,0),5);
});

function runScene(t){
 t.mock.timers.enable({apis:['setTimeout']});
 const events=[];
 const scene=sceneryStart(()=>events.push('streets'),()=>events.push('show'));
 return {events,scene,attach:()=>scene.attach(()=>events.push('satellite'))};
}
test('satellite starts once without requesting streets or exposing a stale ready frame',t=>{
 const {scene,events,attach}=runScene(t);
 scene.rendered(true);
 attach();
 scene.rendered(true);scene.rendered(false);
 assert.deepEqual(events,['satellite']);
 scene.rendered(true);
 t.mock.timers.tick(9000);
 scene.rendered(true);
 assert.deepEqual(events,['satellite','show']);
 scene.dispose();
});
test('slow metadata yields a single street layer and delayed metadata cannot replace it',t=>{
 const {scene,events,attach}=runScene(t);
 t.mock.timers.tick(1600);
 attach();scene.fallback();
 assert.deepEqual(events,['streets']);
 t.mock.timers.tick(1250);
 assert.deepEqual(events,['streets','show']);
 scene.dispose();
});
test('leaving a flight prevents delayed imagery and visibility changes',t=>{
 const {scene,events,attach}=runScene(t);
 scene.dispose();attach();
 t.mock.timers.tick(4000);
 assert.deepEqual(events,[]);
 const other=sceneryStart(()=>events.push('street'),()=>events.push('show'));
 other.fallback();other.dispose();
 t.mock.timers.tick(4000);
 assert.deepEqual(events,['street']);
});
test('a guided flight keeps the sketch past the timer if there is no new map frame',t=>{
 t.mock.timers.enable({apis:['setTimeout']});
 let revealed=0;
 const scene=sceneryStart(()=>{},()=>revealed++,true);
 scene.attach(()=>{});
 scene.rendered(true);
 t.mock.timers.tick(3000);
 assert.equal(revealed,0);
 scene.rendered(false);
 scene.rendered(true);
 assert.equal(revealed,1);
 scene.dispose();
});
test('detail is restored before each destination, on pause and on the map',()=>{
 const t=makeTour([{lat:30.1945,lon:-97.6699,label:'Airport'},{lat:30.266,lon:-97.77,label:'Park'},{lat:30.69,lon:-97.75,label:'Lake'}]);
 const cruise=(t.marks[0].at+t.marks[1].at)/2;
 assert.equal(detailError(t,cruise,true,'cockpit'),2.25);
 assert.equal(detailError(t,cruise,false,'cockpit'),1.05);
 assert.equal(detailError(t,cruise,true,'map'),1.05);
 for(const at of [0,...t.marks.map(m=>m.at),t.duration]){
  for(const dt of [-4,0,4])assert.equal(detailError(t,at+dt,true,'cockpit'),1.05);
 }
});
test('a long simulated route keeps all visits in the inset and leaves recorded data full size',()=>{
 const tour=makeTour(['Airport','Park','Home','Lake'].map((label,i)=>({lat:30+i,lon:-97,label})));
 const fixes=tour.fixes;
 const compact=pocketMap(fixes,tour);
 assert.equal(pocketMap(fixes),fixes);
 assert.ok(compact.length<fixes.length/8);
 assert.equal(compact[0],fixes[0]);
 assert.equal(compact.at(-1),fixes.at(-1));
 for(const mark of tour.marks)assert.ok(compact.includes(fixes[mark.index]));
});
const flight=Object.freeze({lat:30.2,lon:-97.7,time:20,heading:0,altitude:900});
const profiles=[handling('jet','A388'),handling('jet','A320'),handling('prop','C172'),handling('vintage','P51'),handling('helicopter','R44')];
test('airliners build bank gently, sport planes respond faster and helicopters bank less',()=>{
 const response=profiles.map(profile=>flyBeside(flight,0,steer(centered,{x:1,y:0},.4,profile),.3,100,0,120,profile));
 const [heavy,jet,prop,sport,heli]=response;
 assert.ok(heavy.roll<jet.roll&&jet.roll<prop.roll&&prop.roll<sport.roll);
 assert.ok(heli.roll<prop.roll&&heli.lateral>prop.lateral);
 assert.ok(response.every(r=>r.point.lon>flight.lon&&r.point.heading>0&&r.point.heading<=45));
});
test('every profile stays bounded, returns to center and leaves the original route unchanged',()=>{
 for(const profile of profiles){
  const input={x:1,y:-1};
  let state=centered;
  for(let i=0;i<90;i++)state=steer(state,input,1/30,profile);
  const single=steer(centered,input,3,profile);
  assert.ok(Math.abs(single.x-state.x)<.0001);
  state=steer(state,input,12,profile);
  const result=flyBeside(flight,0,state,.2,400,820,120,profile);
  assert.ok(result.point.altitude>=820&&Math.abs(result.lateral)<=840);
  assert.equal(flyBeside(flight,0,state,1,400,820,120,profile).point,flight);
  assert.equal(steer(state,centered,32,profile),centered);
 }
});
