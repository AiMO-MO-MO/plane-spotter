'use client';
declare const __PHOTO_TOOLS_URL__:string;
import CaptainMark from './captain-mark';
import {inspectSky,type Speck} from '../lib/distant';
import ParentTools from './parent-tools';
import {cardRecord,flightPoint,fillAircraft} from '../lib/card-record';
import {museumPlane} from '../lib/heritage.mjs';
import {guidePlane} from '../lib/texas-guide';
import {useEffect,useRef,useState} from "react";
import {ArrowLeft,Layers} from "lucide-react";
import {motionPermission} from "../lib/phone-permissions";
import {HOME,TYPES,typeName,type Contact,type Aircraft,type Fix} from "../lib/planes";
import {lookupAircraft,recordedTrack} from '../lib/public-flights';
import FlightView from "./flight-view";
import {cardProfile} from '../lib/field-guide';
import AircraftCard from "./aircraft-card";
import type {SpotPlace} from "./spot-location";
import {trueDirection} from '../lib/true-north';
import {evidence,burstModel,assessPhotoDot,guidedRadarPick,radarClue,type SkyKind,type Clues} from '../lib/sightline';
import {armChime} from '../lib/chime';
import CollectionShelf from "./collection-shelf";
import {deviceSightings} from '../lib/device-album';
import CollectorHome from "./collector-home";
import SkyDiscovery from "./sky-discovery";
import PhotoSpotter from "./photo-spotter";
import {useSpotCamera} from "../hooks/use-spot-camera";
import {bestGuess,broadNames,resolveSighting} from "../lib/photo-choices";
import {lookupArea,sightingPlace} from "../lib/location-privacy.mjs";
import {radarFeed} from "../lib/radar-feed.mjs";
import {skyChoices,radarChoices} from "../lib/sky-guide";
import {planeDiscovery} from "../lib/plane-discovery";
import {flightForCard,photoTraffic,radarWindow,shutterTraffic,sightingTrack,snapshotTrack} from "../lib/sighting";
import {currentPlace,radarLocation,recentRadarArea,forgetGuideFix,recentSpotPlace,recentGuideFix} from "../lib/current-place";
import SkyFinder,{type SkyPhoto} from "./sky-finder";
import {collectPlanes,findCollected,withStarters,favoriteKeys,type CollectedPlane,type Sighting} from "../lib/collection";
import {starterDeck} from '../lib/sample-hangar';
import edition from '../lib/current-edition';
const starters=starterDeck(edition.starterCards);
declare const __LICENSED_OPENSKY__:boolean;
type Screen="home"|"identify"|"today"|"card"|"logbook"|"hunt";
type PhotoResult={type:string;quality:number};
type ShutterEvidence={
 note?:Aircraft['matchNote'];snapshots:{contacts:Contact[];observedAt:number}[];
 picture:string;capture:string;contacts:Contact[];alignment:Map<string,number>;tiny:boolean;
 guided?:{hex:string;track:Fix[];pick?:Contact};radar:SkyKind|null;hasDot:boolean;aimed:boolean;
};
type Retry=ShutterEvidence&{id:number;until:number;pending?:Promise<PhotoResult|null>};
declare global {interface Window {PlanePhotoTools:any;}}
let photoToolsPromise:Promise<any>|null=null;

function withMuseumType(p:Contact){
 const known=museumPlane(p);
 return known&&p.type!==known.type?{...p,type:known.type}:p;
}
function family(type:string){
 const icon=planeDiscovery({type,engines:TYPES[type]?.engines}).icon;
 return icon==='helicopter'?'HELI':icon==='jet'?'JET':icon==='vintage'?'VINTAGE':icon==='prop'?'PROP':icon==='military'?'MIL':icon==='glider'?'GLID':'';
}
async function within<T>(promise:Promise<T>,ms:number,fallback:T){
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{return await Promise.race([promise.catch(()=>fallback),new Promise<T>(resolve=>{timer=setTimeout(()=>resolve(fallback),ms);})]);}
 finally{clearTimeout(timer);}
}
async function details(p:Partial<Contact>):Promise<Aircraft>{
 const type=p.type||'',id=p.hex||p.registration||type,discovery=planeDiscovery(p);
 const base={...p,name:guidePlane(type)?.name||discovery.model||typeName(type),engines:TYPES[type]?.engines,nickname:discovery.nickname};
 if(!p.hex&&!p.registration&&Object.hasOwn(broadNames,type))return {type,name:broadNames[type]};
 if(!p.hex&&!p.registration||guidePlane(type)&&p.registration&&!/^[A-Z]{3}\d[A-Z0-9]{0,5}$/.test(p.callsign||''))return base;
 const more=await lookupAircraft(id,type,p.callsign);
 return more?fillAircraft(base,cardRecord(more)):base;
}
export default function PlaneApp({onGift}:{onGift:()=>void}){
 const [favorites,setFavorites]=useState<string[]>([]);
 const heartKey=useRef('');
 function loadHearts(key:string){
  if(key===heartKey.current)return;
  heartKey.current=key;
  setFavorites([]);
  try{
   const saved=JSON.parse(localStorage.getItem(key)||'[]');
   if(Array.isArray(saved))setFavorites(saved.filter(k=>typeof k==='string'));
  }catch{}
 }
 function toggleHeart(card:CollectedPlane){
  const keys=favoriteKeys(collection,card);
  const rest=favorites.filter(k=>!keys.includes(k));
  const next=rest.length===favorites.length?[...rest,keys[0]]:rest;
  setFavorites(next);
  try{if(heartKey.current)localStorage.setItem(heartKey.current,JSON.stringify(next));}catch{}
 }
 const [filter,setFilter]=useState('all');
 const shelfScroll=useRef(0);
 const [albumKey,setAlbumKey]=useState('');
 const [skyTarget,setSkyTarget]=useState<{contact:Contact;observedAt:number;permission:Promise<boolean>}|null>(null),[savedNotice,setSavedNotice]=useState("");

 const [screen,setScreen]=useState<Screen>("home"),[back,setBack]=useState<Screen>("home");
 const [clock,setClock]=useState(()=>Date.now());
 const [retake,setRetake]=useState<boolean|SkyKind>(false);
 const [retry,setRetry]=useState<Retry|null>(null);
 const [spotPlace,setSpotPlace]=useState<SpotPlace|null>(null);
 const [place,setPlace]=useState<SpotPlace>({...HOME}),[photo,setPhoto]=useState(""),[capture,setCapture]=useState("");
 const scans=useRef<ReturnType<typeof radarWindow>>([]);
 const scanExpiry=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const forgetScans=()=>{clearTimeout(scanExpiry.current);scans.current=[];};
 function rememberScan(report:Parameters<typeof radarWindow>[1]){
  scans.current=radarWindow(scans.current,report);
  clearTimeout(scanExpiry.current);
  scanExpiry.current=setTimeout(forgetScans,90000);
 }
 const [reports,setReports]=useState<Contact[]>([]);
 useEffect(()=>forgetScans,[]);
 const [focus,setFocus]=useState<string>();
 const focusHex=useRef<string|undefined>(undefined),activeUntil=useRef(0),nextScan=useRef(0);
 const [scanning,setScanning]=useState(false);
 const [radarAltitude,setRadarAltitude]=useState<number|null>(null);
 const photoAsked=useRef(false);
 const pendingCatch=useRef<SkyPhoto|null>(null);
 const [observedAt,setObservedAt]=useState<number|null>(null);
 const [selected,setSelected]=useState<Aircraft|null>(null),[fixes,setFixes]=useState<Fix[]>([]),[replay,setReplay]=useState(false);
 const [olderFlight,setOlderFlight]=useState<Sighting|null>(null);
 const [practiceMode,setPracticeMode]=useState(false);
 const replayRequest=useRef(0);
 const [busy,setBusy]=useState(false),[status,setStatus]=useState(""),[error,setError]=useState("");
 const [skyRetryAt,setSkyRetryAt]=useState(0);

 const [looked,setLooked]=useState(false),[collection,setCollection]=useState<CollectedPlane[]>([]),[saved,setSaved]=useState(false);
 const camera=useRef<HTMLInputElement>(null),upload=useRef<HTMLInputElement>(null),requestId=useRef(0),saveId=useRef(""),nearbyRequestId=useRef(0);
 const spotCamera=useSpotCamera(()=>camera.current?.click());
 const cameraScreen=screen==="identify"&&spotCamera.state!=="closed"&&spotCamera.state!=="failed";
 useEffect(()=>{try{localStorage.removeItem(edition.id+"-place");}catch{}try{sessionStorage.removeItem(edition.id+"-draft");}catch{}},[]);
 useEffect(()=>{const id=new URLSearchParams(window.location.search).get("plane");if(id&&/^[A-Z0-9-]{3,10}$/i.test(id))openPlane({registration:id.toUpperCase()},"home");},[]);
 useEffect(()=>{if(screen!=="today"&&screen!=="identify")return;const tick=setInterval(()=>setClock(Date.now()),screen==="today"?1000:15000);return()=>clearInterval(tick);},[screen]);
 useEffect(()=>{const hidden=()=>{if(!document.hidden)return;radarFeed.forget();forgetScans();forgetGuideFix();activeUntil.current=0;nextScan.current=0;setReports([]);setScanning(false);setObservedAt(null);setSkyRetryAt(0);setLooked(false);setPlace({...HOME});setRadarAltitude(null);if(screen==="today"){++nearbyRequestId.current;setBusy(false);setStatus("");}};document.addEventListener("visibilitychange",hidden);return()=>document.removeEventListener("visibilitychange",hidden);},[screen]);
 useEffect(()=>{window.scrollTo({top:screen==='logbook'?shelfScroll.current:0,behavior:"instant" as ScrollBehavior});},[screen,replay]);
 async function tools(){
  if(window.PlanePhotoTools)return window.PlanePhotoTools;
  if(photoToolsPromise)return photoToolsPromise;
  photoToolsPromise=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.type='module';script.src=__PHOTO_TOOLS_URL__;
   const timer=setTimeout(failed,12000);
   function failed(){
    clearTimeout(timer);script.onload=script.onerror=null;script.remove();
    photoToolsPromise=null;reject(Error('Photo tools unavailable.'));
   }
   script.onload=()=>{
    if(!window.PlanePhotoTools)return failed();
    clearTimeout(timer);resolve(window.PlanePhotoTools);
   };
   script.onerror=failed;
   document.head.appendChild(script);
  });
  return photoToolsPromise;
 }
 // Preserve only the derived scores and flight reports for this draft.
 // A second attempt never uses a later location or a new radar scan.
 useEffect(()=>{
  if(!retry)return;
  const clear=()=>{
   if(retry.id!==requestId.current)return;
   ++requestId.current;
   setRetry(null);pendingCatch.current=null;setBusy(false);setStatus('');setRetake(true);
  };
  const hide=()=>{if(document.hidden)clear();};
  const timer=setTimeout(clear,Math.max(0,retry.until-Date.now()));
  document.addEventListener('visibilitychange',hide);
  return ()=>{clearTimeout(timer);document.removeEventListener('visibilitychange',hide);};
 },[retry]);
 function startSpotting(){pendingCatch.current=null;++requestId.current;setRetry(null);setRetake(false);setPhoto("");setCapture("");setSpotPlace(null);setLooked(false);setBusy(false);setStatus("");navigate("identify");}
 function discardDraft(){setRetry(null);pendingCatch.current=null;setPhoto("");setCapture("");setSpotPlace(null);setSkyTarget(null);setOlderFlight(null);setFixes([]);setSelected(null);setSavedNotice("");}
 function navigate(next:Screen){
  if(next==="today"&&(screen==="hunt"||screen==="card")){
   const now=Date.now();
   activeUntil.current=now+90000;
   nextScan.current=Math.max(nextScan.current,skyRetryAt,now);
   setClock(now);
  }
  if(next==="home"||next==="logbook"){forgetScans();discardDraft();setBusy(false);setStatus("");if(next==="home"){setCollection([]);setReports([]);setPlace({...HOME});setObservedAt(null);setLooked(false);setRadarAltitude(null);setSkyRetryAt(0);}}++requestId.current;++replayRequest.current;if(screen==="card"){setBusy(false);setStatus("");}if(screen==="identify"&&next!=="identify"){pendingCatch.current=null;spotCamera.close();++requestId.current;setBusy(false);setStatus("");}if(screen==="today"&&next!=="today"){++nearbyRequestId.current;setScanning(false);setBusy(false);setStatus("");}setError("");setScreen(next);}
 async function readPicture(file:File,inspect?:typeof inspectSky){
  const d=await within(tools().then(m=>m.prepare(file,inspect)),18000,null);
  if(!d)throw Error('Picture took too long to open.');
  return d;
 }
 async function prepare(file?:File,captured=false){
  pendingCatch.current=null;
  if(!file)return;if(file.size>30_000_000){setError("Try a smaller picture.");return;}
  setRetry(null);const receivedAt=Date.now(),id=++requestId.current;setRetake(false);setBusy(true);setError("");setStatus("Opening your picture…");
  try{
   const d=await readPicture(file,inspectSky);if(id!==requestId.current)return;
   const metadataTime=new Date(d.date??NaN).getTime();
   const takenAt=Number.isFinite(metadataTime)?metadataTime:captured?receivedAt:null;
   const when=takenAt===null?"":new Date(takenAt).toISOString();
   const hasPhotoPlace=Number.isFinite(d.lat)&&Math.abs(d.lat)<=90&&Number.isFinite(d.lon)&&Math.abs(d.lon)<=180;
   let where:SpotPlace|null=hasPhotoPlace?{...lookupArea({lat:d.lat,lon:d.lon}),label:"Photo location"}:null;
   if(!where&&captured&&takenAt!==null&&Math.abs(receivedAt-takenAt)<15000){
    where=recentSpotPlace();
    try{
     if(!where&&!document.hidden&&(await navigator.permissions?.query({name:'geolocation'}))?.state==='granted'&&id===requestId.current){
      where=(await currentPlace(navigator.geolocation,4500)).place??where;
     }
    }catch{}
   }
   if(id!==requestId.current)return;
   setPhoto(d.photo);setCapture(when);setSpotPlace(where);setLooked(false);setScreen("identify");
   await identify({photo:d.photo,capture:when,place:where,dot:d.dot,focus:d.focus},hasPhotoPlace&&takenAt!=null?{
    origin:{lat:d.lat,lon:d.lon,altitude:null,accuracy:65,timestamp:takenAt},
    direction:{bearing:d.bearing,zoom:d.zoom}
   }:captured&&where&&takenAt!=null&&Math.abs(receivedAt-takenAt)<15000?
    {origin:recentGuideFix()??undefined,direction:{bearing:d.bearing,zoom:d.zoom}}:{});
  }catch{if(id===requestId.current)setError("That picture wouldn’t open. Try another one.");}
  finally{if(id===requestId.current){setBusy(false);setStatus("");}}
 }
 async function capturePhoto(picture:string,takenAt:string,dot?:Speck,direction?:Clues['direction'],movement?:Pick<Clues,'motion'|'conflict'|'late'>){
  pendingCatch.current=null;
  const id=++requestId.current;
  setRetake(false);setBusy(true);setError("");setStatus("Looking at your plane…");
  setPhoto(picture);setCapture(takenAt);setSpotPlace(null);setLooked(false);
  let where=recentSpotPlace();
  // The file is already captured. Reuse a recent fix or take a single reading.
  // Never reopen a location prompt for every shot when Safari reports "prompt".
  let access:PermissionStatus|undefined;
  try{access=await navigator.permissions?.query({name:"geolocation"});}catch{/* Older browsers can still take a photo. */}
  if(id!==requestId.current)return;
  const prior=recentGuideFix();
  const stale=!!prior&&(dot||movement?.late)&&(Math.abs(prior.timestamp-Date.parse(takenAt))>5000||prior.accuracy>50);
  if(access?.state==="denied"){forgetGuideFix();where=null;}
  else if((!prior||stale)&&!document.hidden&&
    (access?.state==="granted"||dot&&!photoAsked.current&&!where)){
   photoAsked.current=true;
   const fix=await currentPlace(navigator.geolocation,3500);
   if(fix.error==='denied'){forgetGuideFix();where=null;}
   else where=fix.place??where;
  }
  if(id!==requestId.current)return;
  setSpotPlace(where);
  const origin=recentGuideFix();
  await identify({dot,photo:picture,capture:takenAt,place:where},{
   ...movement,origin:origin??undefined,direction:direction&&trueDirection(direction,origin,Date.parse(takenAt))
  });
 }
 async function lookup(where:SpotPlace,at?:number){
  if(at===undefined){
   const report=await radarFeed.scan(where);
   if(report)return report;
   if(document.hidden)throw Error('Paused');
  }else if(Math.abs(at-Date.now()/1000)<=15){
   const recent=radarFeed.recent(where);
   if(recent&&Math.abs(recent.observedAt-at)<=20&&
      (radarFeed.wait()||Math.abs(recent.observedAt-at)<=5))return recent;
   const fresh=await radarFeed.scan(where).catch(()=>null);
   if(fresh&&Math.abs(fresh.observedAt-at)<=25)return fresh;
   if(recent&&Math.abs(recent.observedAt-at)<=20)return recent;
  }
  if(document.hidden)throw Error('Paused');
  if(at!==undefined)return null;
  throw Error('No live radar');
 }
 async function refresh(mode:'tap'|'auto'|'locate'='tap'){
  const auto=mode==='auto';
  if(document.hidden||auto&&(!recentRadarArea()||Date.now()>activeUntil.current))return;
  if(!auto)activeUntil.current=Date.now()+90000;
  if(mode==="locate"){forgetScans();setReports([]);setObservedAt(null);focusHex.current=undefined;setFocus(undefined);}
  const id=++nearbyRequestId.current;
  nextScan.current=0;
  setScanning(true);setError('');
  try{
   // No reason to prompt for location when a fresh scan is blocked.
   if(radarFeed.wait()>15)throw Error('Radar paused');
   const location=await radarLocation(navigator.geolocation,mode==='locate',auto);
   if(id!==nearbyRequestId.current||document.hidden)return;
   if(!location.place){setError('Ask a grown-up to help find your spot.');return;}
   const where=location.place;
   const d=await lookup(where);
   if(id!==nearbyRequestId.current||document.hidden)return;
   if(!d)throw Error('No live radar');
   setPlace(where);
   const contacts:Contact[]=(d.contacts||[]).map(withMuseumType);
   const altitude=recentGuideFix()?.altitude??(mode!=="locate"&&where.lat===place.lat&&where.lon===place.lon?radarAltitude:null);
   setRadarAltitude(altitude);
   const observer={...lookupArea(where),altitude,accuracy:1000,timestamp:Date.now()};
   const result=radarChoices(skyChoices(contacts,observer,d.observedAt,Date.now()/1000,p=>planeDiscovery(p).label),focusHex.current);
   focusHex.current=result.feature?.plane.hex;
   setFocus(focusHex.current);
   rememberScan({contacts,observedAt:d.observedAt,grounded:d.grounded});
   setReports(contacts);
   const focus=result.feature;
   if(focus&&!focus.plane.type&&focus.plane.hex){
    void details(focus.plane).then(info=>{
     if(id!==nearbyRequestId.current||!info.type)return;
     setReports(old=>old.map(p=>p.hex===focus.plane.hex?{...p,type:info.type!,registration:info.registration||p.registration}:p));
    }).catch(()=>{});
   }
   setClock(Date.now());setObservedAt(d.observedAt);setSkyRetryAt(Date.now()+Math.max(8,Math.min(11,radarFeed.wait()))*1000);setLooked(true);
   nextScan.current=Date.now()+20000;
  }catch{
   if(id!==nearbyRequestId.current)return;
   const seconds=Math.max(12,radarFeed.wait());
   // A transient outage must not cancel the remaining foreground scans.
   nextScan.current=Date.now()+Math.max(20,seconds)*1000;
   setSkyRetryAt(Date.now()+seconds*1000);setClock(Date.now());
   setError(seconds>60?'Radar’s resting. Let’s look at our cards!':'Radar’s taking a break. Try again soon!');
  }finally{
   if(id===nearbyRequestId.current)setScanning(false);
  }
 }
 function choosePlane(hex:string){
  activeUntil.current=Date.now()+90000;
  focusHex.current=hex;setFocus(hex);
 }
 function enterRadar(){
  if(screen==='home'){setBusy(false);setStatus('');}
  navigate('today');setClock(Date.now());
  activeUntil.current=Date.now()+90000;
  if(Date.now()>=skyRetryAt)void refresh();
  else if(recentRadarArea())nextScan.current=Math.max(skyRetryAt,nextScan.current);
 }
 useEffect(()=>{
  if(screen!=='today'||busy||scanning||document.hidden)return;
  if(nextScan.current&&clock>=nextScan.current&&clock>=skyRetryAt&&clock<activeUntil.current&&recentRadarArea())void refresh('auto');
 },[clock,screen,busy,scanning,skyRetryAt]);
 async function identify(input:{photo:string;capture:string;place:SpotPlace|null;dot?:Speck;focus?:unknown},clues:Clues={}){
  const hunt=pendingCatch.current;
  const id=++requestId.current;
  setRetry(null);setRetake(false);setBusy(true);setError('');setStatus('Looking for your plane…');
  const at=Date.parse(input.capture)/1000;
  const traffic=!document.hidden&&input.place&&Number.isFinite(at)?lookup(input.place,at).catch(()=>null):Promise.resolve(null);
  const comparison=compare(input.photo,input.focus);
  const lookupResult=await traffic;
  if(id!==requestId.current)return;
  // Only actual area reports enter the window. A fallback estimate is
  // never reinserted as a fresh observation on the next photo.
  const observer=clues.origin??input.place;
  if(lookupResult&&!document.hidden)rememberScan(lookupResult);
  const windowAtShot=!document.hidden?scans.current:[];
  const landed=[...(lookupResult?.grounded??[]),...(hunt?.grounded?[hunt.contact.hex]:[])];
  const dropped=hunt&&lookupResult&&lookupResult.observedAt>=(hunt.contact.positionAt??Infinity)&&
   !lookupResult.contacts.some((p:Contact)=>p.hex===hunt.contact.hex);
  const {live:contacts,missing}=observer&&Number.isFinite(at)&&!document.hidden?
   shutterTraffic(windowAtShot,observer.lat,observer.lon,at,hunt&&(hunt.lost||dropped)?hunt.contact:undefined,landed):
   {live:[] as Contact[],missing:[] as Contact[]};
  const followed=hunt&&!document.hidden&&!landed.includes(hunt.contact.hex)&&!hunt.lost&&!dropped&&
   !contacts.some(p=>p.hex===hunt.contact.hex&&p.registration&&hunt.contact.registration&&p.registration!==hunt.contact.registration);
  if(followed&&hunt.aligned&&hunt.contact.positionAt!=null&&Math.abs(at-hunt.contact.positionAt)<=30){
   clues.lock=hunt.contact.hex;
   const index=contacts.findIndex(c=>c.hex===hunt.contact.hex);
   if(index<0)contacts.push(hunt.contact);
   else if(contacts[index].interpolated?.time!==at){
    // Combine the two real fixes when they bracket the shutter, even if
    // the radar list still contains the older copy of this aircraft.
    const rows=[contacts[index],hunt.contact].map(p=>({contacts:[p],observedAt:p.positionAt??at}));
    const merged=observer&&photoTraffic(rows,observer.lat,observer.lon,at)[0];
    if(merged)contacts[index]=merged;
   }
  }
  // Keep a slow first model download from delaying an unambiguous distant sighting.
  for(let i=0;i<contacts.length;i++)contacts[i]=withMuseumType(contacts[i]);
  const {guess:distant,note}=assessPhotoDot(input.dot,contacts,at,clues,family,missing.map(withMuseumType));
  const pick=followed?guidedRadarPick(hunt.contact,!!hunt.aimed,at,clues):undefined;
  const shutter:ShutterEvidence={
   note,snapshots:windowAtShot,
   radar:radarClue(contacts,at,clues,family),hasDot:!!input.dot,
   aimed:!!clues.origin&&clues.origin.accuracy<=100&&Math.abs(clues.origin.timestamp-at*1000)<15000&&
    Number.isFinite(clues.direction?.bearing)&&!clues.conflict&&
    (clues.direction?.compassError==null||clues.direction.compassError>=0&&clues.direction.compassError<=12),
   picture:input.photo,capture:input.capture,contacts,alignment:evidence(contacts,at,clues),
   tiny:!!clues.late||!!input.dot&&!!(input.dot.faint||input.dot.pixels<6||clues.motion||clues.conflict),
   guided:followed&&(hunt.aligned||pick)?{hex:hunt.contact.hex,track:hunt.track,pick}:undefined
  };
  pendingCatch.current=null;
  await finishMatch(id,shutter,comparison,distant);
 }
 function compare(picture:string,focus?:unknown):Promise<PhotoResult|null>{
  return tools().then(model=>model.match(picture,family,focus)).catch(()=>null);
 }
 function checkAgain(){
  if(!retry||retry.id!==requestId.current||retry.picture!==photo||retry.capture!==capture||
     Date.now()>=retry.until||document.hidden)return;
  const id=++requestId.current;
  setBusy(true);setStatus('Looking for your plane…');
  // Keep cancellation active throughout the retry. Only restart a failed comparison.
  const another=()=>id===requestId.current&&Date.now()<retry.until&&!document.hidden?compare(photo):null;
  const comparison=retry.pending?retry.pending.then(r=>r??another()):compare(photo);
  setRetry({...retry,id,pending:comparison});
  void finishMatch(id,retry,comparison,undefined,retry.until);
 }
 async function finishMatch(id:number,shutter:ShutterEvidence,comparison:Promise<PhotoResult|null>,
  distant:ReturnType<typeof burstModel>,until=Date.now()+60000){
  const pick=shutter.guided?.pick;
  const result=await within<PhotoResult|null|undefined>(comparison,distant||pick?2500:10000,undefined);
  if(id!==requestId.current)return;
  if(document.hidden||Date.now()>=until){
   setRetry(null);setRetake(true);setBusy(false);setStatus('');return;
  }
  if(!result&&!distant&&!pick){
   setBusy(false);setStatus('');
   setRetry({...shutter,id,until,pending:result===undefined?comparison:undefined});
   return;
  }
  setRetry(null);
  const {contacts,capture,alignment,tiny,guided}=shutter;
  const visuals=result?[{type:result.type,score:result.quality,confirmedShape:result.quality>=.8,needsDirection:result.quality>0&&result.quality<.16}]:[];
  const initial=bestGuess(visuals,contacts,Date.parse(capture)/1000,family,alignment,shutter.hasDot?undefined:shutter.radar,shutter.aimed&&!tiny);
  const guess=resolveSighting(initial,distant,result??null,tiny,family);
  function recorded(hex?:string){
   if(!hex||!capture)return [];
   const at=Date.parse(capture)/1000;
   const extra=guided?.hex===hex?guided.track:[];
   return snapshotTrack(shutter.snapshots,hex,at,extra);
  }
  // Keep the selected aircraft and its own recorded path together.
  // A different supported image match takes priority. Ordinary photos
  // never enter the radar-only path.
  if(guided&&pick&&!guess.contact&&(guess.type==='SKY'||guess.type===pick.type||
      Object.hasOwn(broadNames,guess.type)&&family(pick.type)===guess.type)){
   await openPlane(pick,'identify',capture,recorded(pick.hex),true);
   return;
  }
  if(guess.type==='SKY'){
   setBusy(false);setStatus('');setRetake(shutter.radar??true);return;
  }
  await openPlane(guess.contact??{type:guess.type},'identify',capture,
   recorded(guess.contact?.hex),false,guess===distant?shutter.note:
    !guess.contact&&result&&result.quality>=.8&&result.type===guess.type?{basis:'shape'}:undefined);
 }
 async function openPlane(p:Partial<Contact>,from:Screen=screen,photoTime?:string,guided:Fix[]=[],radarPick=false,matchNote?:Aircraft['matchNote']){
  if(screen==="today"){++nearbyRequestId.current;setScanning(false);}
  const id=++requestId.current;
  setSavedNotice('');setBusy(true);setStatus('Here comes your plane…');setError('');setReplay(false);
  setPracticeMode(false);setFixes([]);setSaved(false);saveId.current=crypto.randomUUID();
  const plane=await details(p);
  if(id!==requestId.current)return;
  const local=from==='today'&&p.hex&&p.positionAt!=null?snapshotTrack(scans.current,p.hex,p.positionAt):guided;
  if(from==='identify')forgetScans();
  setFixes(local);setSelected({...plane,matchNote,radarPick,suggested:!radarPick&&from==='identify',timeUnknown:from==='identify'&&!photoTime});setBack(from);setScreen('card');setBusy(false);setStatus('');
 }
 function replayPast(sighting:Sighting){
  setOlderFlight(sighting);setPracticeMode(false);setReplay(true);
 }
 async function openReplay(){
  if(!selected||busy)return;
  setOlderFlight(null);
  const request=++replayRequest.current;
  const at=back==='today'?selected.positionAt:Date.parse(capture)/1000;
  const lookup=(__LICENSED_OPENSKY__||back==='today')&&!!selected.hex&&!selected.timeUnknown&&Number.isFinite(at)&&!fixes.length;
  if(lookup){setBusy(true);setStatus("Finding your flight…");}
  try{
   const path=await flightForCard(selected,at??NaN,fixes,{
    track:__LICENSED_OPENSKY__?recordedTrack:async()=>[],
    target:back==='today'?async hex=>{
     if(request!==replayRequest.current||document.hidden)return null;
     if(!radarFeed.wait())return (await within(radarFeed.target(hex),1800,null))?.contact??null;
     return null;
    }:undefined
   });
   if(request!==replayRequest.current)return;
   if(path.length)setFixes(path);
   setPracticeMode(!path.length);setReplay(true);
  }finally{
   if(request===replayRequest.current){setBusy(false);setStatus("");}
  }
 }
 async function save(){
 if(!selected||back!=='identify'||!photo||busy||saved)return;
 const id=++requestId.current;
 setBusy(true);setError('');setStatus('Adding to our planes…');
 try{
 const album=await deviceSightings({id:saveId.current,title:selected.name,aircraft:cardRecord(selected),
  track:fixes.map(flightPoint),capturedAt:capture||new Date().toISOString(),photo,place:sightingPlace(spotPlace)});
 if(id!==requestId.current)return;
 setPhoto('');setSpotPlace(null);setCollection(refreshed(album.collection||[]));setSaved(true);
 const savedFlight=(album.collection as CollectedPlane[]).flatMap(c=>c.history).find(s=>s.id===album.id);
 setFixes(savedFlight?.track||[]);
 if(savedFlight)setCapture(savedFlight.capturedAt);
 setSavedNotice("Saved");
 }catch{if(id===requestId.current)setError('Couldn’t save your photo. Try again.');}finally{if(id===requestId.current){setBusy(false);setStatus('');}}}
 function huntPlane(){
  // A radar card can stay open longer than one scan. Reacquire its own
  // aircraft in the guide, never the next nearest blip or an archived path.
  const contact=screen==='card'?cardTarget:feature?.plane;
  if(!contact||!observedAt){enterRadar();return;}
  armChime();
  const permission=motionPermission(window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {requestPermission?:(absolute?:boolean)=>Promise<string>});
  setSkyTarget({contact,observedAt,permission});
  saveId.current=crypto.randomUUID();setError('');setSavedNotice('');navigate('hunt');
 }
 async function collectSkyPhoto(sighting:SkyPhoto){
  ++requestId.current;
  setPhoto(sighting.photo);setCapture(sighting.capturedAt);setSpotPlace(sighting.place??null);
  setRetake(false);
  pendingCatch.current=sighting;
  setSkyTarget(null);setScreen('identify');
  await identify({dot:sighting.dot,photo:sighting.photo,capture:sighting.capturedAt,place:sighting.place??null},
   {direction:sighting.direction,late:sighting.late,motion:sighting.motion,conflict:sighting.conflict,origin:recentGuideFix()??undefined});
 }
// Revisit older photo-only guesses without altering the saved evidence or its flight.
 const reviewed=useRef(new Map<string,string>());
 function refreshed(cards:CollectedPlane[]){
  return withStarters(collectPlanes(cards.flatMap(c=>c.history).map(s=>{
   const code=s.photo&&reviewed.current.get(s.id);
   if(!code||code===s.aircraft.type)return s;
   const aircraft=cardProfile({...s.aircraft,type:code});
   return {...s,title:aircraft.name,aircraft};
  })),starters);
 }
 async function reviewPhotos(cards:CollectedPlane[],id:number){
  const rows=cards.flatMap(c=>c.history).filter(s=>s.photo&&s.aircraft.suggested&&s.aircraft.timeUnknown&&!s.aircraft.hex&&!s.aircraft.registration&&!s.track.length&&Object.hasOwn(broadNames,s.aircraft.type??'')&&!reviewed.current.has(s.id));
  for(const s of rows.slice(0,8)){
   if(id!==requestId.current)return;
   try{
    const result=await within<any>(tools().then(m=>m.match(s.photo,family)),12000,null);
    if(!result)return;
    if(id!==requestId.current)return;
    const old=s.aircraft.type!;
    reviewed.current.set(s.id,result.quality>=.8?result.type:old);
    if(result.quality>=.8)setCollection(refreshed(cards));
   }catch{return;}
  }
 }
 async function openLog(){
  if(busy)return;
  forgetScans();
  const id=++requestId.current;++nearbyRequestId.current;++replayRequest.current;
  setScanning(false);setReplay(false);setBusy(true);setStatus('Opening our cards…');setError('');
  if(screen==='identify')spotCamera.close();
  try{
   const d=await deviceSightings();
   if(id!==requestId.current)return;
   loadHearts(d.favorites||edition.id+'-hearts');discardDraft();shelfScroll.current=0;setFilter("all");setCollection(refreshed(d.collection||[]));setScreen('logbook');void reviewPhotos(d.collection||[],id);
  }catch{if(id===requestId.current)setError('Couldn’t open our cards. Try again.');}
  finally{if(id===requestId.current){setBusy(false);setStatus('');}}
 }
 function removePhoto(id:string){
  setCollection(old=>old.map(card=>{
   if(!card.history.some(entry=>entry.id===id))return card;
   const history=card.history.map(entry=>entry.id===id?{...entry,photo:null}:entry);
   return {...card,history,photo:history.find(entry=>entry.photo)?.photo??null};
  }));
  setPhoto('');setOlderFlight(null);setSavedNotice('Photo removed');
 }
 function openCollected(p:CollectedPlane){
  shelfScroll.current=window.scrollY;++requestId.current;setAlbumKey(p.key);setSavedNotice("");
  const latest=p.history[0];
  setSelected(latest?{...p.aircraft,hex:latest.aircraft.hex,timeUnknown:latest.aircraft.timeUnknown,radarPick:latest.aircraft.radarPick,suggested:latest.aircraft.suggested,speed:latest.aircraft.speed,altitude:latest.aircraft.altitude,
   matchNote:latest.aircraft.matchNote,callsign:latest.aircraft.callsign,heading:latest.aircraft.heading,positionAt:latest.aircraft.positionAt,route:latest.aircraft.route}:p.aircraft);
  setFixes(latest?sightingTrack(latest.track,Date.parse(latest.capturedAt)/1000):[]);
  setPhoto("");setCapture(latest?.capturedAt??"");setSaved(true);saveId.current=crypto.randomUUID();
  setBack("logbook");setReplay(false);setPracticeMode(false);setError("");setScreen("card");
 }
 const savedId=back==="identify"&&saved?saveId.current:undefined;
 const collected=back==="logbook"?collection.find(c=>c.key===albumKey)
  :savedId?collection.find(c=>c.history.some(s=>s.id===savedId))
  :selected?findCollected(collection,selected):undefined;
 const radarTime=screen==="today"?Math.max(clock,Date.now()):Date.now();
 const {feature,dots:skyList}=radarChoices(skyChoices(screen==="today"||screen==="card"?reports:[],{...lookupArea(place),altitude:radarAltitude,accuracy:1000,timestamp:radarTime},observedAt??0,radarTime/1000,p=>planeDiscovery(p).label),focus);
 const cardTarget=screen==='card'&&back==='today'&&!savedNotice&&selected?.hex?
  reports.find(p=>p.hex===selected.hex):undefined;
 const heading=screen==="home"?"Look! A plane!":screen==="identify"?"Spot a plane!":screen==="today"?"What’s flying?":screen==="logbook"?"Our cards":selected?cardProfile(selected).nickname||cardProfile(selected).name:"Your aircraft";
 const skyWait=Math.max(0,Math.ceil((skyRetryAt-Math.max(clock,Date.now()))/1000));
 return <div className={`app ${screen==="home"?"collector-app":screen==="hunt"?"hunt-app":cameraScreen?"quick-camera-app":""}`}>{!cameraScreen&&!replay&&screen!=="home"&&screen!=="hunt"&&screen!=="today"&&(
 screen==="identify"?<header className="flight-nav photo-nav">
  <button aria-label="Home" onClick={()=>navigate("home")}><ArrowLeft size={27}/></button>
  <h1>{heading}</h1>
  <CaptainMark width={62} height={42}/>
 </header>:<header className="flight-nav">
  <button onClick={()=>navigate(screen==="card"&&back!=="identify"?back:"home")}><ArrowLeft size={22}/>{screen==="card"&&back!=="identify"&&back!=="home"?"Back":"Home"}</button>
  {screen==="logbook"?<h1>Our cards</h1>:<button className="captain-home-link" onClick={()=>navigate("home")} aria-label={edition.title+" home"}><CaptainMark width={70} height={47}/></button>}
  {screen==="logbook"?<CaptainMark width={66} height={44}/>:<button disabled={busy&&screen==="card"} onClick={openLog}><Layers size={19}/>Our cards</button>}
 </header>)}<main>
 {!cameraScreen&&screen!=="home"&&screen!=="today"&&error&&<div className="message error" role="alert">{error}</div>}

 {!cameraScreen&&screen!=="home"&&screen!=="today"&&busy&&<div className="busy" role="status"><span className="spinner"/>{status||"One moment…"}</div>}
 {screen==="home"&&(<CollectorHome onGift={onGift} opening={busy} message={error} onSpot={startSpotting} onCards={openLog} onSky={enterRadar}/>)}
 <input ref={camera} hidden type="file" accept="image/*" capture="environment" onChange={e=>{void prepare(e.target.files?.[0],true);e.target.value='';}}/><input ref={upload} hidden type="file" accept="image/*,.heic,.heif" onChange={e=>{void prepare(e.target.files?.[0]);e.target.value='';}}/>
 {screen==="identify"&&<div className="kid-spot-page"><PhotoSpotter onCheck={retry&&!busy?checkAgain:undefined} retake={retake} camera={spotCamera} photo={photo} busy={busy} onCamera={()=>camera.current?.click()} onCapture={capturePhoto} onUpload={()=>upload.current?.click()} onRetake={startSpotting}/>
 </div>}
 {screen==="today"&&<div className="kid-sky-page"><header className="tower-title"><button aria-label="Home" onClick={()=>navigate("home")}><ArrowLeft size={25}/></button><h1>{heading}</h1><button aria-label="Our cards" disabled={busy} onClick={openLog}>{busy?<span className="spinner"/>:<Layers size={24}/>}</button></header>
  {feature&&error&&<div className="message" role="status">{error}</div>}
  <SkyDiscovery onCards={openLog} feature={feature} dots={skyList}
   onChoose={choosePlane} onFind={huntPlane} onMeet={()=>feature&&openPlane(feature.plane)} onRefresh={()=>refresh()} onLocate={()=>refresh('locate')}
   busy={busy} scanning={scanning} wait={skyWait} message={busy?status:error||(scanning?'Searching…':!looked?'Ready to look?':reports.length?'Let’s scan again!':'Quiet sky!')}/>
 </div>}
 {screen==="hunt"&&skyTarget&&<SkyFinder {...skyTarget} onClose={missing=>{if(missing)setReports(rows=>rows.filter(p=>p.hex!==missing));setSkyTarget(null);navigate("today");}} onCollect={collectSkyPhoto} preparePhoto={async f=>(await readPicture(f)).photo}/>}
 {screen==="card"&&selected&&<>{savedNotice&&!replay&&<div className="saved-notice" role="status">{savedNotice}</div>}{!replay?<AircraftCard savedId={savedId} onRemove={removePhoto} plane={selected} collected={collected} past={!!savedNotice||back==="logbook"||back==="identify"&&Date.parse(capture)<Date.now()-180000} busy={busy} saved={saved} onSave={save} onFindSky={cardTarget?huntPlane:undefined} onFly={openReplay} onPast={replayPast} photo={back==="identify"&&!saved?photo:undefined} capturedAt={back==="identify"||savedNotice?capture:undefined} place={back==="identify"?sightingPlace(spotPlace)?.label:undefined}/>:<section className="flight-adventure"><FlightView onBack={()=>{setReplay(false);}} onHome={()=>{setReplay(false);navigate("home");}} typeCode={cardProfile(selected).type} fixes={olderFlight?.track??fixes} kind={planeDiscovery(selected).icon} name={cardProfile(selected).nickname||cardProfile(selected).name} initialMode={olderFlight?"map":"cockpit"} practice={practiceMode} sightingTime={olderFlight?Date.parse(olderFlight.capturedAt)/1000:capture&&(back==="identify"||back==="logbook"||savedNotice)?Date.parse(capture)/1000:undefined}/></section>}</>}
 {screen==="logbook"&&<CollectionShelf favorites={favorites} onFavorite={toggleHeart} filter={filter} onFilter={setFilter} cards={collection} onSpot={startSpotting} onOpen={openCollected}/>}
 {screen==="logbook"&&<ParentTools/>}
 </main></div>;
}
