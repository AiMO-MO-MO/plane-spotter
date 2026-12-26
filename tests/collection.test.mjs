import {test} from 'node:test';
import assert from 'node:assert/strict';
import {collectPlanes,findCollected,withStarters,favoriteKeys,sightingCrop} from '../lib/collection.ts';
import {starterDeck} from '../catalog.mjs';
const withDevilDog=cards=>withStarters(cards,starterDeck(['N9643C']));
import {skyObject} from '../lib/distant.ts';

test('a tiny saved dot stays centered and visible on portrait and landscape cards',()=>{
 const sky=new Uint8ClampedArray(200*200*4).fill(210);
 for(let y=74;y<76;y++)sky.fill(45,(200*y+138)*4,(200*y+142)*4);
 const dot=skyObject(sky,200,200,1200);
 assert.ok(dot);
 for(const [w,h] of [[900,1200],[1200,900]]){
  const view=300;
  assert.equal(4*view/Math.max(w,h),1);
  for(const tap of [undefined,{x:144,y:163}]){
   const crop=sightingCrop(w,h,view,view,dot,tap);
   assert.equal(crop.x+crop.w/2,w/2+40);
   assert.equal(crop.y+crop.h/2,h/2-25);
   assert.ok(4*view/crop.w>=20);
  }
 }
});
test('a tiny target clears the zoom control on a narrow portrait phone',()=>{
 const dot={right:.05,up:.04,span:4/1200,pixels:8};
 for(const [w,h,viewHeight] of [[1200,540,168],[675,1200,244]]){
  const crop=sightingCrop(w,h,254,viewHeight,dot);
  const center=(h/2-dot.up*1200-crop.y)*viewHeight/crop.h;
  const size=4*254/crop.w;
  assert.ok(size>=18);
  assert.ok(center+size/2<viewHeight-54);
 }
});

test('manual zoom respects letterboxing, edge taps and photos without a clear dot',()=>{
 const dot={right:0,up:0,span:.003,pixels:6};
 const view=(tap,spot)=>sightingCrop(600,1200,300,400,spot,tap);
 assert.deepEqual(view(),{x:210,y:480,w:180,h:240});
 assert.deepEqual(view({x:200,y:300},dot),{x:360,y:780,w:180,h:240});
 assert.deepEqual(view({x:0,y:400}),{x:0,y:960,w:180,h:240});
 const panorama=sightingCrop(1800,200,300,300);
 assert.equal(panorama.w,panorama.h);
});

const row=(id,aircraft,time='2026-11-15T12:00:00Z')=>({id,title:aircraft.name,capturedAt:time,aircraft,track:[],photo:null});
test('same exact plane adds sightings to one card; another of the same type gets its own',()=>{
 const cards=collectPlanes([row('1',{name:'Cessna',type:'C172',registration:'N123AB'}),row('2',{name:'Cessna',type:'C172',registration:'n123ab'},'2026-11-16T12:00:00Z'),row('3',{name:'Cessna',type:'C172',registration:'N456CD'})]);
 assert.equal(cards.length,2);assert.equal(findCollected(cards,{registration:'N123AB'}).count,2);
});
test('hex and registration observations merge when a later record connects them; types stay separate',()=>{
 const cards=collectPlanes([row('1',{name:'Mitchell',registration:'N123AB'}),row('2',{name:'B25',hex:'a123ab'},'2026-11-16T12:00:00Z'),row('3',{name:'Mitchell',registration:'N123AB',hex:'a123ab'},'2026-11-17T12:00:00Z'),row('4',{name:'B25',type:'B25'})]);
 assert.equal(cards.length,2);assert.equal(findCollected(cards,{hex:'a123ab'}).count,3);assert.equal(cards.find(c=>c.identity==='type').count,1);
});
test('separate shots in the same minute survive and retries share one ID',()=>{
 const p={name:'Devil Dog',registration:'N9643C'};
 const a={...row('1',p),photo:'first'},b={...row('2',p,'2026-11-15T12:00:59Z'),photo:'second'};
 const cards=collectPlanes([a,a,b]);
 assert.equal(cards.length,1);assert.equal(cards[0].count,2);assert.deepEqual(cards[0].history,[b,a]);
});
test('a card keeps only the locations attached to deliberately saved sightings',()=>{
 const plane={name:'Cessna',registration:'N123AB'},place={lat:36.16,lon:-86.77,label:'Our spotting place'};
 const card=collectPlanes([{...row('1',plane),place},row('2',plane,'2026-11-16T12:00:00Z')])[0];
 assert.equal(card.count,2);assert.deepEqual(card.history.find(s=>s.id==='1').place,place);
 assert.equal(card.history.find(s=>s.id==='2').place,undefined);
});

test('two untimed uploads in the same minute keep both photos, retries still share one id',()=>{
 const plane={type:'JET',name:'Jet plane',timeUnknown:true};
 const a={...row('1',plane),photo:'a'},b={...row('2',plane),photo:'b'};
 const cards=collectPlanes([a,b,a]);
 assert.equal(cards.length,2);assert.deepEqual(cards.map(c=>c.photo),['a','b']);
 assert.equal(findCollected(cards,plane),undefined);
 const exact={type:'B738',name:'Boeing 737-800'};
 assert.equal(collectPlanes([{...a,aircraft:exact},{...b,aircraft:exact}])[0].count,2);
});

test('Devil Dog stays on one card when separate sightings report only a tail or only a hex',()=>{
 const tail={...row('tail',{name:'Mitchell',registration:'n9643c'}),photo:'first'};
 const hex={...row('hex',{name:'Mitchell',hex:'AD6DC6'},'2026-11-16T12:00:00Z'),photo:'second'};
 const other=row('other',{name:'Mitchell',registration:'N123AB',type:'B25'});
 const cards=withDevilDog(collectPlanes([tail,other,hex]));
 assert.equal(cards.length,2);
 const card=findCollected(cards,hex.aircraft);
 assert.equal(card,findCollected(cards,tail.aircraft));
 assert.equal(card.count,2);
 assert.deepEqual(card.history,[hex,tail]);
 assert.equal(card.history[0].aircraft.registration,undefined);
 assert.equal(card.history[1].aircraft.hex,undefined);
 assert.equal(findCollected(collectPlanes([tail]),hex.aircraft).photo,'first');
});

test('Devil Dog is in the hangar without creating a sighting and yields to an identified photo',()=>{
 const [gift]=withDevilDog([]);
 assert.equal(gift.title,'Devil Dog');
 assert.deepEqual([gift.count,gift.photo,gift.firstSeen,gift.lastSeen,gift.history],[0,null,'','',[]]);
 assert.equal(withDevilDog([gift]).length,1);
 for(const id of [{registration:'N9643C'},{hex:'ad6dc6'}]){
  const real=collectPlanes([{...row('photo',{...id,name:'Mitchell',type:'B25'}),photo:'my-photo'}]);
  assert.equal(withDevilDog(real),real);
  assert.equal(real[0].photo,'my-photo');
 }
 const other=collectPlanes([row('other',{type:'B25',name:'Mitchell'})]);
 assert.equal(withDevilDog(other).length,2);
 assert.equal(other.length,1);
});

test('two registered planes replace one model starter without sharing photos or a heart',()=>{
 const deck=starterDeck(['C172','B738','N9643C']);
 const real=collectPlanes(['N123AB','N456CD'].map((registration,i)=>({
  ...row(String(i),{registration,type:'C172',name:'Skyhawk'},'2026-11-15T12:0'+i+':00Z'),photo:'photo'+i
 })));
 const shelf=withStarters(real,deck);
 assert.deepEqual(shelf.map(c=>c.key),['reg:N456CD','reg:N123AB','starter:B738','starter:N9643C']);
 assert.deepEqual(shelf.map(c=>c.photo),['photo1','photo0',null,null]);
 assert.deepEqual(shelf.filter(c=>favoriteKeys(shelf,c).includes('type:C172')),[real[1]]);
 assert.equal(findCollected(shelf,{type:'C172'}),undefined);
 assert.deepEqual(withStarters(shelf,deck),shelf);
 assert.equal(withStarters(collectPlanes([row('type',{type:'B738',name:'737'})]),deck).length,3);
});
