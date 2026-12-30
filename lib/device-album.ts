import edition,{gift,preview} from './current-edition';
import {routeKey,savedRouteKey} from './pass-route';
import {collectPlanes,type Sighting} from './collection';
import {packAlbum,unpackAlbum} from './album-transfer';

// One album in this browser's storage. Wait for commit (including quota checks)
// before showing Saved. Never fall through to a network save on error.
async function open(){
 return new Promise<IDBDatabase>((resolve,reject)=>{
  const request=indexedDB.open(edition.id+'-device-album',1);
  request.onupgradeneeded=()=>{request.result.createObjectStore('cards',{keyPath:'id'});};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error);
 });
}
async function cards(change?:Sighting|string|true|Sighting[]){
 const db=await open();
 try{
  return await new Promise<Sighting[]>((resolve,reject)=>{
   const tx=db.transaction('cards',change?'readwrite':'readonly'),store=tx.objectStore('cards');
   let rows:Sighting[]=[];
   tx.oncomplete=()=>resolve(rows);
   tx.onabort=()=>reject(tx.error||Error('Could not update cards'));
   function list(){const all=store.getAll();all.onsuccess=()=>{rows=all.result;};}
   if(!change){list();return;}
   if(change===true){store.clear();return;}
   if(Array.isArray(change)){
    // One transaction. Never overwrite an existing record, including one
    // whose photo a parent removed after this backup was made.
    const keys=store.getAllKeys();
    keys.onsuccess=()=>{
     const existing=new Set(keys.result);
     for(const row of change)if(!existing.has(row.id)){store.add(row);rows.push(row);}
    };
    return;
   }
   const get=store.get(typeof change==='string'?change:change.id);
   get.onsuccess=()=>{
    if(typeof change==='string'){
     if(!get.result){tx.abort();return;}
     store.put({...get.result,photo:null});
    }else if(!get.result)store.add(change);
    list();
   };
  });
 }finally{db.close();}
}
export async function deviceSightings(row?:Sighting){
 return {id:row?.id,collection:collectPlanes(await cards(row)),favorites:edition.id+'-device-hearts'};
}
async function verifier(pin:string,salt:string){
 const encode=new TextEncoder();
 const material=await crypto.subtle.importKey('raw',encode.encode(pin),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encode.encode(salt),iterations:100000},material,256);
 return btoa(String.fromCharCode(...new Uint8Array(bits)));
}

export function canForgetRoute(){return !!(!preview&&gift?.tour&&savedRouteKey(gift.id));}
export function canTransfer(){return !!gift&&!preview;}
export async function deviceParent(options?:{action:'setup'|'remove'|'clear'|'forget'|'backup'|'inspect'|'restore';id?:string;pin:string;code?:string;file?:Blob}){
 const key=edition.id+'-device-parent';
 const record=JSON.parse(localStorage.getItem(key)||'null');
 const reply=(status:number,value:object={})=>Response.json(value,{status});
 if(!options)return reply(200,{ready:!!record});
 const {action,pin,id}=options;
 if(!/^[0-9]{6}$/.test(pin))return reply(400);
 if(action==='setup'){
  if(record)return reply(409);
  const salt=crypto.randomUUID();
  localStorage.setItem(key,JSON.stringify({salt,check:await verifier(pin,salt)}));
  return reply(200);
 }
 if(!record)return reply(409);
 if(record.until>Date.now())return reply(429);
 if(await verifier(pin,record.salt)!==record.check){
  const tries=(record.tries||0)+1;
  localStorage.setItem(key,JSON.stringify({...record,tries:tries%5,until:tries>=5?Date.now()+300000:0}));
  return reply(403);
 }
 if(action==='backup'||action==='inspect'||action==='restore'){
  if(!canTransfer()||!gift||!options.code)return reply(400);
  const favorites=edition.id+'-device-hearts';
  const hearts=JSON.parse(localStorage.getItem(favorites)||'[]') as string[];
  localStorage.setItem(key,JSON.stringify({salt:record.salt,check:record.check}));
  if(action==='backup'){
   const rows=await cards();
   if(!rows.length&&!hearts.length)return reply(404);
   try{return new Response(await packAlbum(gift.id,options.code,{rows,hearts}),{headers:{
    'x-sightings':String(rows.length),'x-photos':String(rows.filter(r=>r.photo).length),'x-favorites':String(hearts.length)
   }});}
   catch(e){if(e instanceof Error&&e.message==='Size')return reply(413);throw e;}
  }
  if(!options.file)return reply(400);
  const incoming=await unpackAlbum(gift.id,options.code,options.file).catch(()=>null);
  if(!incoming)return reply(422);
  if(action==='inspect'){
   const existing=new Set((await cards()).map(r=>r.id));
   const missing=incoming.rows.filter(r=>!existing.has(r.id));
   return reply(200,{sightings:missing.length,photos:missing.filter(r=>r.photo).length,
    favorites:incoming.hearts.filter(k=>!hearts.includes(k)).length,skipped:incoming.rows.length-missing.length});
  }
  const added=await cards(incoming.rows);
  const merged=[...new Set([...hearts,...incoming.hearts])];
  try{localStorage.setItem(favorites,JSON.stringify(merged));}
  catch{return reply(200,{added:added.length,retryHearts:true});}
  return reply(200,{added:added.length});
 }
 if(action==='clear'){
  await cards(true);
  localStorage.removeItem(edition.id+'-device-hearts');
 }else if(action==='forget'&&gift&&canForgetRoute()){
  localStorage.removeItem(routeKey(gift.id));
 }else if(action==='remove'&&id)await cards(id);
 else return reply(400);
 localStorage.setItem(key,JSON.stringify({salt:record.salt,check:record.check}));
 return reply(200,{removed:id});
}
