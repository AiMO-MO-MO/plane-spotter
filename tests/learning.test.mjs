import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {allCards,planeDiscovery} from '../catalog.mjs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

// Exercise the same React components as the public app, with no browser, photos or sound.
function load(source){
 const code=buildSync({stdin:{contents:source,resolveDir:'.'},jsx:'automatic',platform:'node',packages:'external',format:'cjs',bundle:true,write:false}).outputFiles[0].text;
 const m={exports:{}};
 new Function('module','require',code)(m,createRequire(import.meta.url));
 return m.exports;
}
const {cabinFor,CabinArt,AircraftExplorer,guide,guidePlane,jetTour}=load(`
 export {cabinFor,default as CabinArt} from './components/cabin-art';
 export {AircraftExplorer} from './components/jet-explorer';
 export {guide,guidePlane} from './lib/texas-guide';
 export {jetTour} from './lib/jet-tour';
`);
const draw=(view,props)=>renderToStaticMarkup(createElement(view,props));
test('models preserve the dials or wing lesson and flight while adding interactive cabins',()=>{
 const featured=guide.filter(p=>cabinFor(p.code));
 assert.deepEqual(featured.map(p=>p.code).sort(),['B25','C152','C172','H47','R44']);
 for(const model of guide){
  const tour=jetTour(model),markup=draw(AircraftExplorer,{model,tour});
  assert.match(markup,tour?/>Wings</:/>Dials</);
  assert.match(markup,/>Fly</);
  assert.ok(markup.includes('>Outside<'));
  if(cabinFor(model.code))assert.match(markup,/>Cabin</);
  assert.doesNotMatch(markup,/NaN|undefined/);
 }
});

const {motorFor,motorEffect,MotorButton}=load(`
 export {motorFor,motorEffect,default as MotorButton} from './components/motor-button';
`);
test('aircraft select representative effects only for known motors',()=>{
 for(const model of guide)assert.ok(motorFor(model));
 for(const {aircraft} of allCards){
  const model=guidePlane(aircraft.type);
  assert.ok(model?.spanFt||referenceSize(aircraft.type)?.[0],aircraft.type);
  assert.ok(motorFor(model,planeDiscovery(aircraft).icon==='helicopter',aircraft.engines),aircraft.type);
 }
 for(const [code,expected] of [['B25','propeller'],['R44','rotor'],['H47','rotor'],['C130','turboprop'],['A388','jet'],['B738','jet'],['MYSTERY',undefined]]){
  const plane=allCards.find(c=>c.aircraft.type===code)?.aircraft;
  assert.equal(motorFor(guidePlane(code),plane&&planeDiscovery(plane).icon==='helicopter',plane?.engines),expected);
 }
 const button=draw(MotorButton,{kind:'rotor'});
 assert.match(button,/Play a rotor sound effect/);
 assert.doesNotMatch(button,/<audio|autoplay|Stop sound/i);
});
test('two-second audio effects are distinct, mono, bounded and fade at both ends',()=>{
 const prints=new Set();
 for(const kind of ['propeller','rotor','turboprop','jet']){
  const samples=motorEffect(kind);
  assert.equal(samples.length,44100);
  assert.ok(samples[0]===0&&samples.at(-1)===0);
  const rms=Math.sqrt(samples.reduce((n,v)=>n+v*v,0)/samples.length);
  assert.ok(rms>.012&&rms<.09);
  assert.ok(samples.every(v=>Math.abs(v)<=.17));
  prints.add(samples[16254]);
 }
 assert.equal(prints.size,4);
});
test('each cabin has four distinct interactive views and only depicts the stated layout',()=>{
 for(const code of ['C172','R44','C152','B25','H47']){
  const cabin=cabinFor(code),frames=cabin.parts.map(([part],active)=>{
   const html=draw(CabinArt,{code,cabin,active,pick:()=>{}});
   assert.ok(html.includes('· '+part+'"'));
   if(code!=='H47')assert.equal(html.match(/width="54" height="47"/g)?.length,['C172','R44'].includes(code)?4:2);
   return html.replace(/aria-label="[^"]+"/,'');
  });
  assert.equal(new Set(frames).size,4);
  if(code==='H47'){
   assert.match(frames[0],/ramp-drop/);
   assert.match(frames[1],/cargo-slide/);
   assert.doesNotMatch(frames[2],/cargo-slide/);
  }
 }
 assert.equal(cabinFor('HELI'),undefined);
});

const {compareSpan,CompareSpan,referenceSize}=load(`
 export {compareSpan,default as CompareSpan} from './components/compare-span';
 export {referenceSize} from './lib/reference-size';
`);
test('every comparison uses one scale for all vehicles and fits the phone view',()=>{
 const widths=[...guide.map(p=>p.spanFt),...['A388','C130','SR71','R22','P51','B29'].map(type=>referenceSize(type)[0])];
 for(const feet of widths)for(const bus of [true,false]){
  const {count,width,vehicle,length}=compareSpan(feet,bus);
  assert.ok(count>=1&&width<=300.01&&vehicle*count<=300.01);
  assert.ok(Math.abs(width/feet-vehicle/length)<1e-8);
 }
 const chinook=draw(CompareSpan,{feet:guidePlane('H47').spanFt,heli:true});
 assert.match(chinook,/One spinning rotor is about as wide as 2 buses/);
 assert.doesNotMatch(chinook,/wing/);
 const jumbo=draw(CompareSpan,{feet:referenceSize('A388')[0],heli:false});
 assert.match(jumbo,/9 buses end to end/);
 assert.equal(referenceSize('MYSTERY'),undefined);
});
