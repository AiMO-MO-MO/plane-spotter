import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {buildSync} from 'esbuild';
import {allCards,starterDeck,fieldGuide,photoTour,planeDiscovery} from '../catalog.mjs';

test('every guide card has a working local close-up with three labeled parts',()=>{
 for(const card of allCards){
  const {image,example}=fieldGuide(card.aircraft);
  assert.ok(!example&&image&&existsSync('static/'+image.image),card.key);
  const tour=photoTour(image.image);
  assert.equal(tour?.spots.length,3,card.key);
  assert.ok(tour.spots.every(p=>p.label&&p.words&&p.x>0&&p.y>0&&p.x<100&&p.y<100),card.key);
 }
 assert.equal(photoTour('https://example.org/cards/fleet/b25.webp'),undefined);
});

test('the public deck shows five kinds with no invented sightings',()=>{
 const deck=starterDeck(JSON.parse(readFileSync('edition.json','utf8')).starterCards);
 assert.equal(deck.length,12);
 assert.equal(new Set(deck.map(c=>planeDiscovery(c.aircraft).icon)).size,5);
 for(const card of deck)assert.deepEqual([card.count,card.photo,card.firstSeen,card.lastSeen,card.history],[0,null,'','',[]]);
 assert.throws(()=>starterDeck(['B738','B738']),/Duplicate/);
 assert.throws(()=>starterDeck(['UNKNOWN_CARD']),/Unknown/);
});

test('every aircraft picture has a full size file, thumbnail and credit',()=>{
 const catalog=readFileSync('lib/aircraft-reference.ts','utf8');
 const entries=[...catalog.matchAll(/\{"image":"\.\/cards\/fleet\/[^}]+\}/g)].map(x=>JSON.parse(x[0]));
 assert.ok(entries.length>=100);
 for(const item of entries){
  assert.ok(item.imageSource.startsWith('https://commons.wikimedia.org/'));
  assert.ok(item.imageCredit&&item.imageLicense);
  assert.ok(existsSync('static/'+item.image),item.image);
  assert.ok(existsSync('static/'+item.image.replace('.webp','-small.webp')),item.image);
 }
});

test('a static subdirectory can serve the site without a first-party API',()=>{
 const files=buildSync({entryPoints:['main.tsx'],define:{__LICENSED_OPENSKY__:'false'},bundle:true,write:false,platform:'browser',format:'esm',jsx:'automatic',minify:true}).outputFiles;
 const bundle=files[0].text;
 assert.doesNotMatch(bundle,/opensky-network\.org\/api/);
 assert.doesNotMatch(bundle,/["']\/(?:api|cards|explore|photo-tools|fonts)\b/);
 assert.doesNotMatch(bundle,/\.chatgpt\.site|\/signin-with-chatgpt|x-family-pass/i);
 assert.match(bundle,/indexedDB\.open/);
 assert.equal(JSON.parse(readFileSync('static/manifest.webmanifest','utf8')).start_url,'./');
});

