import test from 'node:test';
import assert from 'node:assert/strict';
import {addresses,published} from '../lib/gift-address.mjs';
import {giftBase,giftLink,readPass} from '../lib/gifts.ts';
import {buildSync} from 'esbuild';

test('only explicit HTTPS hosts and paths are recognized for old and new gifts',()=>{
 const issued='https://aimo-mo-mo.github.io/plane-spotter/';
 assert.equal(giftBase,'https://little-pilot-spotter.pages.dev/');
 const next=addresses('https://fly.example.org/',[issued]);
 assert.equal(next.request,'https://fly.example.org/request/');
 assert.equal(published.request,giftBase+'request/');
 const pass={name:'Bee',id:'1122334455667788',route:1,pilot:'13000',cards:['C172']};
 const link=giftLink(pass),allowed=new Set(pass.cards);
 assert(link.startsWith(giftBase+'#g='));
 for(const root of [issued,giftBase]){
  assert.deepEqual(readPass(link.replace(giftBase,root),allowed),pass);
  assert.deepEqual(readPass(giftLink(pass,true).replace(giftBase,root),allowed),pass);
 }
 for(const root of [issued,next.base]){
  assert(next.accepts(new URL(link.replace(giftBase,root))));
  assert(next.accepts(new URL(giftLink(pass,true).replace(giftBase,root))));
 }
 assert(!published.accepts(new URL(next.base)));
 for(const host of ['https://fly.example.org.evil.com/','https://fly.example.org:9443/','https://fake@fly.example.org/','http://fly.example.org/','https://fly.example.org/not-listed/','https://fly.example.org/?redirect=1'])assert(!next.accepts(new URL(host)));
 for(const bad of ['http://fly.example.org/','https://me@fly.example.org/','https://fly.example.org/path','https://fly.example.org/?test','https://fly.example.org/#new'])assert.throws(()=>addresses(bad));
 assert.equal(readPass(link.replace('https://','https://user:secret@'),allowed),null);
 const bundle=buildSync({entryPoints:['lib/request.ts'],bundle:true,write:false,format:'cjs',platform:'node'}).outputFiles[0].text;
 const m={exports:{}};new Function('module',bundle)(m);assert.equal(m.exports.requestURL,published.request);
});
