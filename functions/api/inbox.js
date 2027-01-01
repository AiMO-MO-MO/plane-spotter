import verification from '../../lib/inbox-public.json' with {type:'json'};
import {published} from '../../lib/gift-address.mjs';

const origin=new URL(published.base).origin;
const prefix='sealed/';
const ttl=14*86400;
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'};
const reply=(status,value={})=>Response.json(value,{status,headers});
const encoder=new TextEncoder();
export async function receipt(text){
 const bytes=await crypto.subtle.digest('SHA-256',encoder.encode(text));
 return Array.from(new Uint8Array(bytes).slice(0,16),b=>b.toString(16).padStart(2,'0')).join('');
}
async function authorize(command,proof){
 if(!/^[\w-]{86}$/.test(proof))return false;
 const key=await crypto.subtle.importKey('jwk',verification,{name:'ECDSA',namedCurve:'P-256'},false,['verify']);
 const sig=Uint8Array.from(atob(proof.replaceAll('-','+').replaceAll('_','/')+'=='),c=>c.charCodeAt(0));
 return crypto.subtle.verify({name:'ECDSA',hash:'SHA-256'},key,sig,encoder.encode('plane-inbox-v1/'+command));
}
function sealed(text){
 const parts=text.split('.');
 return parts.length===5&&parts[0]===btoa('{"alg":"RSA-OAEP-256","enc":"A256GCM"}').replace(/=+$/,'')&&
  parts[1].length===512&&parts[2].length===16&&parts[3].length>100&&parts[4].length===22&&
  parts.every(p=>/^[\w-]+$/.test(p));
}
export async function onRequest({request,env}){
 try{
  const kv=env.FLIGHT_INBOX,url=new URL(request.url);
  if(url.origin!==origin||url.pathname!=='/api/inbox'||url.search)return reply(404);
  if(!kv)return reply(503);
  if(request.method==='GET')return reply(200,{inbox:1});
  if(request.method!=='POST')return reply(405);
  const size=Number(request.headers.get('content-length'));
  const type=request.headers.get('content-type');
  if(type==='application/jose'){
   if(request.headers.get('origin')!==origin||request.headers.get('x-flight-request')!=='1')return reply(403);
   if(!size||size>1400000)return reply(413);
   const text=await request.text();
   if(text.length!==size||!sealed(text))return reply(400);
   const id=await receipt(text);
   // Retry the same sealed packet without extending its lifetime or adding a second row.
   if(!await kv.get(prefix+id)){
    const list=await kv.list({prefix,limit:150});
    if(list.keys.length>=150)return reply(429);
    await kv.put(prefix+id,text,{expirationTtl:ttl});
   }
   return reply(201,{received:id});
  }
  if(type!=='application/json'||!size||size>256)return reply(403);
  const command=await request.text();
  if(!await authorize(command,request.headers.get('x-workshop')||''))return reply(403);
  const {at,op,id}=JSON.parse(command);
  if(!Number.isSafeInteger(at)||Math.abs(at-Date.now())>60000)return reply(403);
  if(op==='list'){
   const entries=await kv.list({prefix,limit:1000});
   return reply(200,{items:entries.keys.map(k=>({id:k.name.slice(prefix.length),expires:k.expiration}))});
  }
  if(!/^[0-9a-f]{32}$/.test(id))return reply(400);
  if(op==='read'){
   const packet=await kv.get(prefix+id);
   return packet?reply(200,{packet}):reply(404);
  }
  if(op==='remove'){await kv.delete(prefix+id);return reply(200,{removed:id});}
  return reply(400);
 }catch{return reply(503);}
}
