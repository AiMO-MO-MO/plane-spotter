import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {makeTour,tourCamera} from '../lib/family-trip.ts';
import {scenicDip,scenicTime,passRate} from '../lib/flight-scenery.ts';

const code=buildSync({stdin:{contents:`
 export {default as GiftFlight,FirstCard} from './components/gift-flight';
 export {starterDeck} from './lib/sample-hangar';
 export {practiceTrip} from './lib/airfields';
 export {routeNames} from './lib/gifts';
 export {FlightArrival,default as FlightView} from './components/flight-view';
 export {padInput} from './components/flight-controls';
 export {default as CollectorHome} from './components/collector-home';
 `,resolveDir:'.'},bundle:true,format:'cjs',platform:'node',jsx:'automatic',
 external:['react','react-dom','lucide-react'],write:false}).outputFiles[0].text;
const mod={exports:{}};
new Function('module','require',code)(mod,createRequire(import.meta.url));
const {GiftFlight,CollectorHome,FlightArrival,FirstCard,starterDeck}=mod.exports;
const gift={name:'Mia',id:'1122334455667788',pilot:'13000',cards:['N9643C','H47'],route:1};
const render=(component,props)=>renderToStaticMarkup(createElement(component,props));

test('an idle emblem tap is silent and moving back to center clears an active turn',()=>{
 const {padInput}=mod.exports;
 assert.equal(padInput(0,0,false),null);
 assert.equal(padInput(0,-.081,false),null);
 assert.ok(padInput(.5,0,false).x>0);
 assert.deepEqual(padInput(0,0,true),{x:0,y:0});
 assert.deepEqual(padInput(2,0,false),{x:1,y:0});
});

test('the cockpit can return to boarding on first launch and the card on replay',()=>{
 const props={fixes:[],practice:true,initialTrip:1,initialMode:'cockpit',guided:true,name:'Devil Dog',kind:'vintage',onBack(){},onHome(){}};
 assert.match(render(mod.exports.FlightView,{...props,backLabel:'Back to boarding'}),/aria-label="Back to boarding"/);
 assert.match(render(mod.exports.FlightView,props),/aria-label="Back to card"/);
});

test('first open presents a personalized boarding card before any online scenery',()=>{
 const html=render(GiftFlight,{gift,home(){}});
 for(const name of ['Captain Mia','My first flight','Golden Gate','Devil Dog','Fly!','Home'])assert.ok(html.includes(name),name);
 assert.match(html,/pilot-badge/);
 assert.doesNotMatch(html,/https:\/\/|flight-window|flight-key/);
 const locked=render(GiftFlight,{gift:{...gift,tour:'secret-route'},home(){}});
 assert.doesNotMatch(locked,/secret-route|flight-window/);
 assert.match(locked,/Opening…/);
});

test('returning pilots can replay and reach all four adventures',()=>{
 const html=render(CollectorHome,{});
 for(const name of ['My first flight','Spot a plane','What&#x27;s flying?','Our cards','Explore planes'])assert.ok(html.includes(name),name);
});

test('only the last chapter offers the personalized card, Home and replay',()=>{
 const props={name:'Devil Dog',arrival:{captain:gift.name,pilot:gift.pilot,image:'./cards/devil-dog.jpg',open(){}},onHome(){},restart(){}};
 const before=render(FlightArrival,{...props,advance:{label:'Grandparents',go(){}}});
 assert.match(before,/Next stop · Grandparents/);
 assert.doesNotMatch(before,/My first card|Nice flying|Fly again/);
 const final=render(FlightArrival,props);
 assert.match(final,/pilot-badge/);
 const demo=render(FlightArrival,{...props,arrival:{captain:'',open(){}}});
 assert.match(demo,/Nice flying, Captain!/);
 assert.doesNotMatch(demo,/pilot-badge|Mia/);
 for(const word of ['Captain Mia','My first card','Devil Dog','Home','Fly again'])assert.ok(final.includes(word),word);
});

test('the arrival card opens the real starter with its flip and flight options and no invented photo',()=>{
 for(const card of starterDeck(['N9643C','H47','A388','C172'])){
  const html=render(FirstCard,{card,finish(){},replay(){}});
  for(const word of [card.title,'Home','Flip card','Fly!'])assert.ok(html.includes(word),card.title+' '+word);
  assert.doesNotMatch(html,/My sighting|Save photo|Save radar card/);
  assert.deepEqual(card.history,[]);
 }
});

test('guided scenic windows move gradually and return to the horizon',()=>{
 const values=Array.from({length:551},(_,i)=>scenicDip(i/550));
 assert.equal(values[0],0);assert.equal(values.at(-1),0);
 assert.equal(Math.max(...values),12);
 assert.equal(values[275],12);
 assert.ok(values.every((v,i)=>!i||Math.abs(v-values[i-1])<.16));
 assert.equal(passRate(undefined,20,20,100),1);
 assert.equal(passRate(undefined,60,20,100),.62);
});

test('the scenic clock eases past each destination without skipping, changing duration or moving the midpoint',()=>{
 const {routeNames,practiceTrip}=mod.exports;
 for(const [index,name] of routeNames.entries()){
  for(const kind of ['prop','jet','helicopter']){
   const {fixes}=practiceTrip(index,kind);
   const start=fixes[0].time,end=fixes.at(-1).time;
   const step=(end-start)/1000;
   const at=i=>scenicTime(start+i*step,start,end);
   assert.equal(at(0),start);
   assert.ok(Math.abs(at(500)-(start+end)/2)<1e-10);
   assert.equal(scenicTime(end,start,end),end);
   assert.ok(at(501)-at(500)<.66*step,name);
   for(let i=1;i<=1000;i++){
    const rate=(at(i)-at(i-1))/step;
    assert.ok(rate>=.64&&rate<=1.36,name+' '+rate);
   }
  }
 }
});

test('a slow map only stretches the pass briefly and camera and pin agree on the side',()=>{
 const t=makeTour(['Lake','Park','Home'].map((label,i)=>({lat:30+i*.09,lon:i===1?-96.8:-97,label})));
 let extra=0;
 for(let s=0;s<t.duration;s+=.05){
  const rate=passRate(t,s,0,t.duration);
  assert.ok(rate>=.62&&rate<=1);
  extra+=.05*(1/rate-1);
 }
 assert.ok(extra>0&&extra<2*t.marks.length,extra);
 assert.equal(new Set(t.marks.map(m=>m.side)).size,2);
 for(const m of t.marks){
  const p=t.fixes[m.index];
  const cam=tourCamera(t,m.at,p,p.heading,-7);
  assert.equal(Math.sign(cam.bearing-p.heading),m.side);
  assert.equal(passRate(t,m.at,0,t.duration),.62);
 }
});
