import {normalizeContacts} from './planes.ts';
import {lookupArea} from './location-privacy.mjs';

// Resolve duplicate aircraft before distance sorting or dropping ground rows.
// A landing can have no coordinates and still supersede an airborne fix.
function latestRows(rows){
 const latest=new Map();
 for(const row of rows){
  if(typeof row?.hex!=='string'||!/^[a-f0-9]{6}$/i.test(row.hex))continue;
  const hex=row.hex.toLowerCase(),previous=latest.get(hex);
  const age=Number.isFinite(row.seen_pos)?row.seen_pos:Number.isFinite(row.seen)?row.seen:Infinity;
  if(!previous||age<previous.age||age===previous.age&&row.alt_baro==='ground'){
   latest.set(hex,{age,row});
  }
 }
 return Array.from(latest.values(),entry=>entry.row);
}

// One short-lived sky per foreground session. Only the request timer survives a refresh.
export function createRadarFeed(request=(url,options)=>fetch(url,options),clock=Date.now,storage){
 const marker='plane-spotter-next-radar-request';
 let next=0,last=null,generation=0,pending=null;
 function pause(until){
  next=Math.max(next,until);
  try{storage?.setItem(marker,String(next));}catch{}
 }
 function wait(){
  try{next=Math.max(next,Number(storage?.getItem(marker))||0);}catch{}
  return Math.max(0,Math.ceil((next-clock())/1000));
 }
 function forget(){generation++;last=null;pending=null;}
 // A photo may arrive while a radar refresh is still on the wire.
 // Share only the identical rounded query in this foreground session.
 function shared(path,lat,lon){
  if(pending?.path===path)return pending.promise;
  if(wait())return Promise.resolve(null);
  const promise=load(path,lat,lon).finally(()=>{
   if(pending?.promise===promise)pending=null;
  });
  pending={path,promise};
  return promise;
 }
 async function load(path,lat,lon){
  pause(clock()+11000);
  try{
   const response=await request('https://avioadsb.org/v1/'+path,{
    mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(4000)
   });
   if(!response.ok){
    // RFC 9110 section 10.2.3 allows a delay in seconds or an HTTP date.
    const header=response.headers.get('Retry-After')?.trim()||'';
    const now=clock();
    const retry=/^\d+$/.test(header)?now+Number(header)*1000:Date.parse(header);
    pause(Number.isSafeInteger(retry)&&retry>now?retry:now+(response.status===429?60000:20000));
    return null;
   }
   const data=await response.json();
   const observedAt=data?.now>1e12?data.now/1000:data?.now;
   if(!Number.isFinite(observedAt)||!Array.isArray(data.ac)||clock()/1000-observedAt>25||observedAt>clock()/1000+5)return null;
   const ac=latestRows(data.ac);
   const contacts=normalizeContacts({...data,ac},lat,lon).filter(p=>clock()/1000-p.positionAt<=30);
   if(data.ac.length&&!contacts.length&&(!ac.length||ac.some(p=>p.alt_baro!=='ground')))return null;
   return {contacts,observedAt,source:'AvioADSB'};
  }catch{return null;}
 }
 function recent(place){
  const {lat,lon}=lookupArea(place);
  return last&&last.lat===lat&&last.lon===lon&&clock()<last.until?last.report:null;
 }
 async function scan(place){
  const {lat,lon}=lookupArea(place);
  const path='point/'+lat+'/'+lon+'/25';
  const cached=recent(place);
  if(cached&&pending?.path!==path&&wait()){
   // A photo can still use the original snapshot at shutter time. A live
   // scan must recheck ages, allowing the backup feed if all fixes expired.
   const now=clock()/1000;
   if(now-cached.observedAt>25||cached.observedAt>now+5)return null;
   const contacts=cached.contacts.filter(p=>now-p.positionAt<=30);
   if(contacts.length===cached.contacts.length)return cached;
   return contacts.length?{...cached,contacts}:null;
  }
  const run=generation;
  const report=await shared(path,lat,lon);
  if(!report||generation!==run)return null;
  if(last?.report===report)return report;
  report.contacts=report.contacts.filter(p=>p.distance<=46.3);
  last={lat,lon,report,until:clock()+15000};
  setTimeout(()=>{if(last&&last.report===report)last=null;},15000).unref?.();
  return report;
 }
 async function target(hex){
  if(!/^[a-f0-9]{6}$/i.test(hex))return null;
  const run=generation;
  hex=hex.toLowerCase();
  const report=await shared('hex/'+hex,0,0);
  if(!report||generation!==run)return null;
  return {contact:report.contacts.find(p=>p.hex===hex)??null,observedAt:report.observedAt};
 }
 return {scan,target,recent,wait,forget};
}
function timerStorage(){try{return globalThis.localStorage;}catch{return undefined;}}
export const radarFeed=createRadarFeed(undefined,Date.now,timerStorage());
