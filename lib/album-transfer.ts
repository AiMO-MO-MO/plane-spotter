import {base64url} from 'jose';
import {cardRecord,flightPoint} from './card-record';
import {sightingPlace} from './location-privacy.mjs';
import type {Sighting} from './collection';

// One encrypted backup for one issued gift. A correction may change the gift's
// nickname, host, artwork or card list, so bind only to its stable album ID.
export const backupLimit=32*1024*1024;
type Contents={rows:Sighting[];hearts:string[]};
const encoder=new TextEncoder();
function clean({rows,hearts}:Contents):Contents{
 if(!Array.isArray(rows)||rows.length>5000||!Array.isArray(hearts)||hearts.length>10000||
    hearts.some(k=>typeof k!=='string'||!/^(type|hex|reg|unknown|starter):[\w-]{1,64}$/.test(k)))throw Error();
 const ids=new Set<string>();
 return {hearts:[...new Set(hearts)],rows:rows.map(row=>{
  const {id,capturedAt,photo,track}=row;
  if(typeof id!=='string'||!/^[\w-]{1,64}$/.test(id)||ids.has(id)||
     typeof capturedAt!=='string'||capturedAt.length>50||!Number.isFinite(Date.parse(capturedAt))||
     !Array.isArray(track)||track.length>20000||
     photo!==null&&(typeof photo!=='string'||photo.length>4000000||!/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(photo)))throw Error();
  ids.add(id);
  const aircraft=cardRecord(row.aircraft);
  return {id,capturedAt,photo,aircraft,title:aircraft.name,place:sightingPlace(row.place),
   track:track.map(p=>{
    if(!Number.isFinite(p.time)||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)throw Error();
    return flightPoint(p);
   })};
 })};
}

export function transferCode(){return base64url.encode(crypto.getRandomValues(new Uint8Array(16)));}
async function settings(id:string,code:string,iv:Uint8Array<ArrayBuffer>){
 const raw=base64url.decode(code);
 if(!/^[a-f0-9]{16}$/.test(id)||raw.length!==16||base64url.encode(raw)!==code)throw Error();
 const key=await crypto.subtle.importKey('raw',new Uint8Array(raw),'AES-GCM',false,['encrypt','decrypt']);
 return {key,params:{name:'AES-GCM',iv,additionalData:encoder.encode('album-v1/'+id)}};
}
export async function packAlbum(id:string,code:string,contents:Contents){
 const data=clean(contents);
 if(!data.rows.length&&!data.hearts.length)throw Error('Empty');
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const {key,params}=await settings(id,code,iv);
 const bytes=encoder.encode(JSON.stringify(data));
 if(bytes.length+28>backupLimit)throw Error('Size');
 const sealed=await crypto.subtle.encrypt(params,key,bytes);
 return new Blob([iv,sealed],{type:'application/octet-stream'});
}
export async function unpackAlbum(id:string,code:string,file:Blob){
 if(file.size<29||file.size>backupLimit)throw Error();
 const bytes=new Uint8Array(await file.arrayBuffer());
 const {key,params}=await settings(id,code.trim(),bytes.slice(0,12));
 const plain=await crypto.subtle.decrypt(params,key,bytes.subarray(12));
 return clean(JSON.parse(new TextDecoder().decode(plain)));
}
