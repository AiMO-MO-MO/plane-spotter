import {normalizeContacts} from './planes.ts';
import {lookupArea} from './location-privacy.mjs';

// Resolve duplicate aircraft before distance sorting or dropping ground rows.
// A landing can have no coordinates and still supersede an airborne fix.
function latestRows(rows){
 const latest=new Map();
 for(const row of rows){
  if(typeof row?.hex!=='string'||!/^[a-f0-9]{6}$/i.test(row.hex))continue;
  const hex=row.hex.toLowerCase(),previous=latest.get(hex);
  // A receiver may send a fresh callsign or squawk with no position.
  // Do not let that row displace a useful fix or make an old fix "live".
  const grounded=row.alt_baro==='ground';
  if(!grounded&&(!Number.isFinite(row.lat)||Math.abs(row.lat)>90||!Number.isFinite(row.lon)||Math.abs(row.lon)>180))continue;
  const age=row.seen_pos??row.seen;
  if(!Number.isFinite(age)||age<0)continue;
  if(!previous||age<previous.age||age===previous.age&&row.alt_baro==='ground'){
   latest.set(hex,{age,row});
  }
 }
 return Array.from(latest.values(),entry=>entry.row);
}

// One short-lived sky per foreground session. Only the request timer survives a refresh.
export function createRadarFeed(request=(url,options)=>fetch(url,options),clock=Date.now,storage,random=Math.random){
 const marker='plane-spotter-next-radar-request';
 let next=0,last=null,generation=0,pending=null,limited=0;
 function pause(until){
  next=Math.max(next,until);
  try{
   // Another tab may have received a longer pause while this fetch ran.
   const shared=Number(storage?.getItem(marker));
   if(Number.isSafeInteger(shared))next=Math.max(next,shared);
   storage?.setItem(marker,String(next));
  }catch{}
 }
 function wait(){
  try{
   const shared=Number(storage?.getItem(marker));
   if(Number.isSafeInteger(shared))next=Math.max(next,shared);
  }catch{}
  return Math.max(0,Math.ceil((next-clock())/1000));
 }
 function forget(){generation++;last=null;pending?.controller.abort();pending=null;}
 // A photo may arrive while a radar refresh is still on the wire.
 // Share only the identical rounded query in this foreground session.
 function shared(path,lat,lon){
  if(pending?.path===path)return pending.promise;
  if(wait())return Promise.resolve(null);
  const controller=new AbortController();
  const timer=setTimeout(()=>controller.abort(),4000);
  const promise=load(path,lat,lon,controller.signal).finally(()=>{
   clearTimeout(timer);
   if(pending?.promise===promise)pending=null;
  });
  pending={path,promise,controller};
  return promise;
 }
 async function load(path,lat,lon,signal){
  pause(clock()+11000);
  try{
   const response=await request('https://avioadsb.org/v1/'+path,{
    mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',cache:'no-store',signal
   });
   if(signal.aborted)return null;
   if(!response.ok){
    // RFC 9110 section 10.2.3 allows a delay in seconds or an HTTP date.
    const header=response.headers.get('Retry-After')?.trim()||'';
    const now=clock();
    const retry=/^\d+$/.test(header)?now+Number(header)*1000:Date.parse(header);
    const allowedAt=Number.isSafeInteger(retry)&&retry>now?retry:0;
    if(response.status===429){
     // Stagger retries on shared airport Wi-Fi. Never shorten a server pause.
     const floor=allowedAt||now+60000;
     const backoff=11000*2**Math.min(limited++,4);
     // No automatic retry after the 90-second foreground window.
     const stagger=floor-now>=90000?0:Math.floor(random()*20000);
     pause(Math.max(floor,now+backoff)+stagger);
    }else pause(allowedAt||now+20000);
    return null;
   }
   const data=await response.json();
   if(signal.aborted||!Number.isFinite(data?.now))return null;
   const observedAt=data.now>1e12?data.now/1000:data.now;
   if(!Number.isFinite(observedAt)||!Array.isArray(data.ac)||clock()/1000-observedAt>25||observedAt>clock()/1000+5)return null;
   limited=0;
   const ac=latestRows(data.ac);
   const contacts=normalizeContacts({...data,ac},lat,lon).filter(p=>clock()/1000-p.positionAt<=30);
   if(data.ac.length&&!contacts.length&&(!ac.length||ac.some(p=>p.alt_baro!=='ground')))return null;
   const grounded=ac.filter(p=>p.alt_baro==='ground').map(p=>p.hex.toLowerCase());
   return {contacts,observedAt,source:'AvioADSB',grounded};
  }catch{return null;}
 }
 function recent(place){
  const {lat,lon}=lookupArea(place);
  return last&&last.lat===lat&&last.lon===lon&&clock()<last.until?last.report:null;
 }
 async function scan(place){
  if(!Number.isFinite(place?.lat)||Math.abs(place.lat)>90||!Number.isFinite(place?.lon)||Math.abs(place.lon)>180)return null;
  const {lat,lon}=lookupArea(place);
  const path='point/'+lat+'/'+lon+'/25';
  const cached=recent(place);
  if(cached&&pending?.path!==path&&wait()){
   // A photo can still use the original snapshot at shutter time. A live
   // scan must recheck ages even when it shares the same response.
   const now=clock()/1000;
   if(now-cached.observedAt>25||cached.observedAt>now+5)return null;
   const contacts=cached.contacts.filter(p=>now-p.positionAt<=30);
   if(contacts.length===cached.contacts.length)return cached;
   return contacts.length?{...cached,contacts}:null;
  }
  const run=generation;
  const report=await shared(path,lat,lon);
  if(!report||generation!==run)return null;
  // A lagging replica must not rewind a previously observed landing.
  if(cached&&report.observedAt<cached.observedAt)return null;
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
  return {contact:report.contacts.find(p=>p.hex===hex)??null,observedAt:report.observedAt,grounded:report.grounded.includes(hex)};
 }
 return {scan,target,recent,wait,forget};
}
function timerStorage(){try{return globalThis.localStorage;}catch{return undefined;}}
export const radarFeed=createRadarFeed(undefined,Date.now,timerStorage());
