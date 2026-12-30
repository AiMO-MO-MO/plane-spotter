import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {allCards,starterDeck} from '../catalog.mjs';
import {encodeGift,parseGift,giftState,giftLink,readPass,giftBase,freshId,routeNames} from '../lib/gifts.ts';

const allowed=new Set(allCards.map(c=>c.key.slice(6)));
const gift={id:'f1f2f3f4f5f6f7f8',name:'Zoë',pilot:'32221',route:1,cards:['H47','C172','N9643C']};
const url=giftLink(gift);

test('a pass encodes a nickname, avatar and curated choices only in the fragment',()=>{
 assert.equal(url,giftBase+'#g=1.f1f2f3f4f5f6f7f8.Wm_Dqw.32221.1.H47-C172-N9643C');
 assert.equal(url.split('#')[0],giftBase);
 assert.deepEqual(readPass(url,allowed),gift);
 assert.equal(giftLink({...gift,photo:'hidden',address:'private',location:{lat:12,lon:12}}),url);
 assert.equal(readPass(url.replace(giftBase,'https://example.com/'),allowed),null);
 assert.deepEqual(readPass(giftLink(gift,true),allowed),gift);
});

test('bad or incomplete links cannot load unknown cards or free-form fields',()=>{
 for(const bad of [{id:'plane-spotter'},{name:''},{name:'123 Road'},{name:'<script>'},{name:'Hi\nthere'},{name:'a'.repeat(17)},{pilot:'99999'},{route:7},{cards:[]},{cards:['R44','R44']},{cards:['NOPE']},{cards:[...allowed].slice(0,13)}]){
  assert.equal(parseGift(encodeGift({...gift,...bad}),allowed),null);
 }
 for(const s of ['','1.','1.x.....',encodeGift(gift)+'.more','.'.repeat(600),'1.f1f2f3f4f5f6f7f8._.32221.1.H47'])assert.equal(parseGift(s,allowed),null);
});
test('previews, new gifts and public albums keep separate storage keys',()=>{
 const real=giftState(gift,false),preview=giftState(gift,true);
 assert.notEqual(preview.id,real.id);
 assert.notEqual(preview.seenKey,real.seenKey);
 assert.notEqual(real.id,'plane-spotter');
 assert.notEqual(giftState({...gift,id:freshId()},false).id,real.id);
 assert.equal(giftState({...gift,route:3},false).id,real.id);
});
test('every aircraft can lead a starter deck and no flight becomes a sighting',()=>{
 for(const id of allowed){
  const token=encodeGift({...gift,cards:[id]});
  const decoded=parseGift(token,allowed);
  const [card]=starterDeck(decoded.cards);
  assert.equal(card.key,'starter:'+id);
  assert.deepEqual(card.history,[]);
 }
});

const bundled=buildSync({stdin:{contents:`export * from './lib/current-edition';export {default} from './lib/current-edition';export {destinations,practiceTrip} from './lib/airfields';`,resolveDir:'.'},
 bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
function open(href,storage){
 const mod={exports:{}};
 const localStorage={setItem:(k,v)=>storage.set(k,v),getItem:k=>storage.get(k)};
 new Function('module','window','localStorage',bundled)(mod,{location:{href}},localStorage);
 return mod.exports;
}
test('first visit, replay, preview and guide navigation keep the intended pilot',()=>{
 const store=new Map();
 const preview=open(giftLink(gift,true),store);
 preview.markWelcomed();
 assert.equal(store.size,0);
 const app=open(url,store);
 assert.equal(app.shouldWelcome(),true);
 app.markWelcomed();
 assert.equal(open(url,store).shouldWelcome(),false);
 assert.equal(open(giftLink(gift,true),store).shouldWelcome(),true);
 const guide=open(new URL(app.guideURL,url).href,store);
 const hash='#'+guide.guideHash('texas/stars/N9643C');
 assert.equal(guide.guideView(hash),'texas/stars/N9643C');
 assert.equal(new URL(guide.homeURL,url).href,url);
 assert.equal(open(giftBase,store).gift,null);
 assert.equal(open(giftBase+'#g=bad',store).invalidGift,true);
});
test('demo, family and preview open independently and Home persists only for its own pass',()=>{
 const store=new Map(),demo=open(giftBase,store);
 assert.equal(demo.introduction.cards[0],'N9643C');
 assert.equal(routeNames[demo.introduction.route],'Lake Georgetown');
 assert.equal(demo.shouldWelcome(),false);
 demo.markWelcomed();
 assert.equal(store.size,0);
 assert.equal(open(giftBase,store).shouldWelcome(),false);
 const family=open(url,store);
 assert.equal(family.shouldWelcome(),true);
 assert.equal(open(url,store).shouldWelcome(),true);
 family.markWelcomed();
 assert.equal(open(url,store).shouldWelcome(),false);
 assert.equal(open(url,store).introduction.name,'Zoë');
 assert.equal(open(giftLink({...gift,id:freshId()}),store).shouldWelcome(),true);
 const preview=open(giftLink(gift,true),store);
 preview.markWelcomed();
 assert.equal(open(giftLink(gift,true),store).shouldWelcome(),true);
 assert.equal(store.size,1);
});
test('the generic link always opens Home without touching welcome storage',()=>{
 const blocked={get(){throw Error('unavailable')},set(){throw Error('unavailable')}};
 for(const store of [blocked,new Map([['plane-spotter-welcomed','1']])]){
  const demo=open(giftBase,store);
  assert.equal(demo.shouldWelcome(),false);
  assert.equal(demo.introduction.cards[0],'N9643C');
  assert.equal(open(giftBase+'?preview',store).shouldWelcome(),false);
 }
});
test('100 same-name gifts keep separate welcome, preview, guide and album scopes',()=>{
 const store=new Map(),scope=new Set(),links=[];
 for(let i=0;i<100;i++){
  const g={...gift,id:freshId(),route:i%7};
  const link=giftLink(g);
  links.push(link);
  const app=open(link,store);
  assert.equal(app.shouldWelcome(),true);
  const preview=open(giftLink(g,true),store);
  preview.markWelcomed();
  assert.equal(store.size,i);
  for(const item of [app,preview]){
   scope.add(item.default.id);
   const guide=open(new URL(item.guideURL,link).href,store);
   assert.equal(guide.default.id,item.default.id);
   assert.equal(guide.gift.id,g.id);
  }
  app.markWelcomed();
 }
 assert.equal(scope.size,200);
 for(const link of links)assert.equal(open(link,store).shouldWelcome(),false);
 assert.equal(store.size,100);
});

test('storage blocked still permits Home for this page',()=>{
 const app=open(url,{get(){throw Error('unavailable')},set(){throw Error('unavailable')}});
 assert.equal(app.shouldWelcome(),true);
 app.markWelcomed();
 assert.equal(app.shouldWelcome(),false);
});
test('each route has the right label and a finite path for all starter categories',()=>{
 const app=open(url,new Map());
 assert.equal(routeNames.length,7);
 for(const kind of ['jet','prop','vintage','military','helicopter']){
  for(const name of routeNames){
   const target=app.destinations(kind).find(t=>t.name===name);
   const route=app.practiceTrip(target.index,kind);
   assert.equal(route.name,name);
   assert.ok(route.fixes.length>20&&route.fixes.every(p=>[p.lat,p.lon,p.altitude,p.time].every(Number.isFinite)));
  }
 }
});
