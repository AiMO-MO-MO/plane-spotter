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


const {Airframe,skyStory,StoryScene,SkyStory,spanPair,WidthQuiz}=load(`
 export {default as Airframe} from './components/airframe';
 export {skyStory} from './lib/sky-stories';
 export {StoryScene,default as SkyStory} from './components/sky-story';
 export {spanPair,WidthQuiz} from './components/compare-span';
`);
test('only interactive views spin blades, with a separate counter-rotating shaft on the Chinook',()=>{
 for(const [code,front,rear] of [['H47',1,1],['R44',1,0],['C172',1,0],['B25',2,0]]){
  const model=guidePlane(code);
  const art=draw(Airframe,{model,active:0,pick:()=>{}});
  assert.equal(art.match(/spin-front/g)?.length,front);
  assert.equal(art.match(/spin-back/g)?.length||0,rear);
  assert.doesNotMatch(draw(Airframe,{model,active:1,pick:()=>{}}),/spin-/);
  assert.doesNotMatch(draw(Airframe,{model}),/spin-/);
 }
 const model=guidePlane('H47'),story=skyStory('H47',model);
 const frames=story.scenes.map((_,page)=>draw(StoryScene,{model,code:'H47',story,page}));
 assert.match(frames[0],/ramp-drop/);
 assert.ok(frames[0].includes('translate(95 22)'));
 assert.match(frames[1],/cargo-slide/);
 assert.equal(frames[2].match(/l52 46m0 -46l-52 46/g).length,2);
 assert.doesNotMatch(frames[3],/L322 178/);
 assert.match(frames[4],/spin-back/);
});

test('every guide and special model has a fully illustrated, finite, replayable story',()=>{
 const codes=[...guide.map(m=>m.code),'A388','C5','C130','EC35','EC45','B429','A139'];
 for(const code of codes){
  const model=guidePlane(code),story=skyStory(code,model);
  const html=draw(SkyStory,{model,story,code});
  assert.ok(html.includes(story.title));
  assert.match(html,/Next picture/);
  assert.ok(story.scenes.length>=3);
  const images=story.scenes.map(([,caption],page)=>{
   assert.ok(caption.length<112,caption);
   const frame=draw(StoryScene,{model,story,page,code});
   assert.match(frame,/role="img"/);
   assert.doesNotMatch(frame,/undefined|NaN|Infinity/);
   return frame;
  });
  assert.equal(new Set(images).size,images.length,code);
 }
 assert.equal(skyStory('HELI'),undefined);
});

test('width quiz has an unambiguous winner and one shared ruler',()=>{
 const winners=new Set();
 for(const model of guide){
  const {example,width,other,winner}=spanPair(model.spanFt);
  winners.add(winner);
  assert.equal(winner,width>other?0:1);
  assert.ok(Math.abs(width/model.spanFt-other/example.spanFt)<1e-8);
  assert.ok(Math.max(width,other)<301&&Math.abs(width-other)>100);
 }
 assert.equal(winners.size,2);
 const html=draw(WidthQuiz,{feet:60,heli:true});
 assert.match(html,/One rotor/);
 assert.match(html,/737 wings/);
 assert.equal(html.match(/aria-pressed="false"/g).length,2);
});
