import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {onRequest} from '../functions/api/inbox.js';
import {published} from '../lib/gift-address.mjs';
import {sendPacket} from '../request/delivery.ts';
const mod={exports:{}};
new Function('module','require',buildSync({entryPoints:['lib/request.ts'],write:false,bundle:true,platform:'node',format:'cjs'}).outputFiles[0].text)(mod,createRequire(import.meta.url));
const url=published.base+'api/inbox';
const sample={name:'Sunny',v:1,reply:'parent@example.org',pilot:'13000',aircraft:'C172',route:2,places:[],photo:'',id:'1234567890abcdef',key:'a'.repeat(43)};
function fixture(){
 const data=new Map();
 const kv={list:async()=>({keys:[...data.keys()]}),put:async(k,v,opts)=>{assert.equal(opts.expirationTtl,14*86400);data.set(k,v)},get:async k=>data.get(k)};
 const send=async(path,options={})=>{
  const h=new Headers(options.headers);
  h.set('origin',new URL(published.base).origin);
  h.set('content-length',String(options.body?.byteLength??0));
  return onRequest({request:new Request(new URL(path,url),{...options,headers:h}),env:{FLIGHT_INBOX:kv}});
 };
 return {data,send};
}
test('only sealed packets get receipts, retries deduplicate, same name stays separate',async()=>{
 const {send,data}=fixture();
 const packet=async()=>new File([await mod.exports.sealRequest(sample)],'file.txt');
 const f=await packet(),ref=await sendPacket(f,send);
 assert.match(ref,/^[0-9A-F]{10}$/);
 assert.equal(await sendPacket(f,send),ref);
 assert.equal(data.size,1);
 assert.notEqual(await sendPacket(await packet(),send),ref);
 assert.equal(data.size,2);
 assert(!JSON.stringify([...data]).includes(sample.reply));
 assert.deepEqual(await (await send(url)).json(),{inbox:1});
 await assert.rejects(sendPacket(f,async()=>Response.json({received:'other'},{status:201})));
 await assert.rejects(sendPacket(f,async()=>new Response('static fallback')));
 await assert.rejects(sendPacket(new File(['plain text'],'bad'),send));
 await assert.rejects(mod.exports.sealRequest({...sample,reply:'not mail'}));
});
test('unavailable, unauthorized and cross-site requests cannot read or remove entries',async()=>{
 const {send}=fixture();
 assert.equal((await onRequest({request:new Request(url),env:{}})).status,503);
 for(const op of ['list','read','remove']){
  const r=await send(url,{method:'POST',headers:{'content-type':'application/json'},body:new TextEncoder().encode(JSON.stringify({op}))});
  assert.equal(r.status,403);
 }
 assert.equal((await send('https://other.example/api/inbox')).status,404);
 assert.equal((await send(url,{method:'DELETE'})).status,405);
 assert.equal((await onRequest({request:new Request(url,{method:'POST',headers:{'content-type':'application/jose',origin:'https://other.example'}}),env:{FLIGHT_INBOX:{}}})).status,403);
});
