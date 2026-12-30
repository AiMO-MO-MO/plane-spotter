import test from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {readFileSync} from 'node:fs';
import {allCards} from '../catalog.mjs';
import {giftBase,routeNames,skin,hair,colors,styles,readPass} from '../lib/gifts.ts';

// These represent already printed v1 passes. Never regenerate from current constants.
// The dummy route uses a zero test key and two public landmarks.
const url='https://aimo-mo-mo.github.io/plane-spotter/#g=1.1122334455667788.U3Vubnk.13000.1.H47-C172~eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..y6FtBmn1nho1mldh.6n13N8Sb4nTASx4ZM6aNoKyI7IdIQHUebYXKdHFaBtPNX3CdavkeT8fzTRHPmOAYClsFMVkl9E7RCI7gx7TWgg.eQcVgnG7_OiA-S7MPjI9-A';
const original='N9643C B738 R44 C172 C25B H60 A320 SR22 AS50 B06 P28A H47 B38M B737 E75L A319 A321 A21N B739 A20N B39M BCS3 CRJ9 CRJ2 CRJ7 B763 B789 SR20 C182 P28R PA44 C152 C208 DA42 PA38 C72R S22T P06T C56X PC12 C25A SF50 E55P C68A CL35 BE20 B350 H64 A169 B407 B29 P39 P40 C47 BE18 T6 BT13 NAVI PT19 A26 SB2C C310 ST75 P51 B17 J3 R22 R66 B505 EC35 EC45 B429 A139 S76 DHC6 DHC2 DA40 DA20 DA62 C150 C206 C210 PC24 HDJT FA7X FA50 C510 C750 E50P B748 A359 E190 F18 T38 C5 PA18 C560 C414 A109 B212 C700 C680 U2 A388 SR71 B744 B24 C130 C17 F16 N25YR N47TB N6968 N375VU N61BT N3646G N5435A N346AB N7024C N444AC N6072C N24927 N529B N6253C N151ZE N240P N70GA N92879 N9790Z N211RF';

test('existing QR codes retain their address, starter options, pilots and scenic destinations',()=>{
 assert.equal(url.split('#')[0],'https://aimo-mo-mo.github.io/plane-spotter/');
 assert.equal(JSON.parse(readFileSync('edition.json')).id,'plane-spotter');
 const allowed=new Set(allCards.map(c=>c.key.slice(6)));
 const legacy=readPass(url,allowed);
 assert.equal(legacy?.name,'Sunny');
 assert.deepEqual(readPass(giftBase+new URL(url).hash,allowed),legacy);
 for(const id of original.split(' '))assert.ok(readPass(url.split('~')[0].replace('H47-C172',id),allowed),id);
 assert.deepEqual(routeNames.slice(0,7),['Lake Travis','Golden Gate','Grand Canyon','Austin skyline','Oʻahu','Lake Georgetown','Galveston']);
 assert.deepEqual(styles.slice(0,4),['Sweep','Curls','Pigtails','Short']);
 assert.deepEqual(skin.slice(0,5),['#ffe0c0','#f6bb8a','#cf8651','#985334','#603327']);
 assert.deepEqual(hair.slice(0,5),['#463029','#201f2c','#d8753b','#f3c050','#946038']);
 assert.deepEqual(colors.slice(0,4),['#245ba7','#00847a','#b24457','#7450b6']);
});

test('a returning v1 family still finds its flight, saved welcome and album after updating',async()=>{
 const code=buildSync({stdin:{contents:"export * from './lib/current-edition'; export * from './lib/pass-route';export * from './lib/device-album'",resolveDir:'.'},bundle:true,platform:'node',format:'cjs',write:false}).outputFiles[0].text;
 const store=new Map([['gift-1122334455667788-welcomed','1'],['plane-spotter-pass-1122334455667788','A'.repeat(43)]]);
 const mod={exports:{}};
 const opened=[];
 const db={open:(name,v)=>{opened.push([name,v]);throw Error('stop after checking DB name');}};
 new Function('module','window','localStorage','indexedDB',code)(mod,{location:{href:url}},{getItem:key=>store.get(key)},db);
 const app=mod.exports;
 assert.equal(app.gift.name,'Sunny');
 assert.equal(app.shouldWelcome(),false);
 assert.equal(new URL(app.homeURL,url).href,url);
 assert.deepEqual(await app.openRoute(app.gift.tour,app.gift.id,app.savedRouteKey(app.gift.id)),[
  {label:'Airport',lat:30.1945,lon:-97.6699},{label:'Park',lat:30.265,lon:-97.77}
 ]);
 await assert.rejects(app.deviceSightings(),/stop after checking/);
 assert.deepEqual(opened,[['gift-1122334455667788-device-album',1]]);
});
