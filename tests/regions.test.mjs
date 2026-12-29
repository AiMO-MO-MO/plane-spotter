import test from 'node:test';
import assert from 'node:assert/strict';
import {starterDeck} from '../catalog.mjs';
import {localPacks,localCards} from '../lib/regional.ts';
const tx={lat:30.27,lon:-97.74},ny={lat:40.74,lon:-74.01};
test('a flight can use several regions while keeping its lead aircraft and no fake sightings',()=>{
 const stops=[tx,tx,ny,{lat:47.6,lon:-122.3},{lat:39.7,lon:-105}];
 assert.deepEqual(localPacks(stops),['Central Texas','New York','Seattle','Denver']);
 const cards=localCards(stops,['R44','C172','B789']);
 assert.equal(cards[0],'R44');
 assert.equal(cards.length,12);
 for(const id of ['N9643C','B789','DHC2','EC35'])assert.ok(cards.includes(id));
 for(const c of starterDeck(cards))assert.equal(c.history.length,0);
});
test('no matching region leaves the chosen set alone',()=>{
 const deck=['AS50','P51'];
 for(const stops of [[],[{lat:0,lon:0}],[{lat:NaN,lon:0}]]){
  assert.deepEqual(localPacks(stops),[]);
  assert.deepEqual(localCards(stops,deck),deck);
 }
});
test('regional lessons always have real cards',()=>{
 for(const [lat,lon] of [[30.65,-97.66],[40.73,-73.95],[29.8,-95.35],[39.74,-104.99],[29.42,-98.49],[28.54,-81.38],[35.15,-90.05],[21.38,-157.95],[47.61,-122.33]]){
  const cards=localCards([{lat,lon}],['A388']);
  assert.equal(starterDeck(cards).length,5);
 }
});
