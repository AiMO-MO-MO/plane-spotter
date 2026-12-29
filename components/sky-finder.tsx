'use client';
import BurstProgress from './burst-progress';
import type {Speck} from '../lib/distant';
import {cardProfile} from '../lib/field-guide';
import {useEffect,useRef,useState} from 'react';
import {Camera,Compass,Plane,X,ArrowLeft,ArrowRight,ArrowUp,ArrowDown,Cloud,Radio,Crosshair,LocateFixed} from 'lucide-react';
import {radarFeed} from '../lib/radar-feed.mjs';
import {chime} from '../lib/chime';
import {guideLook,type Direction,type Clues} from '../lib/sightline';
import {useBurstCamera} from '../hooks/use-burst-camera';
import ZoomDial from './zoom-dial';
import {aircraftFix,sightingTrack} from '../lib/sighting';
import type {Contact,Fix} from '../lib/planes';
import {advanceSkyTarget,aimAt,cameraAttitude,skyHint,heightWords,radarGuide,spottingLimitMiles,type CameraBasis,type Observer} from '../lib/sky-guide';
import {trueDirection} from '../lib/true-north';
import {guideCameraStartup,motionPermission} from '../lib/phone-permissions';
import SkyAimOverlay from './sky-aim-overlay';
import SkyDistance from './sky-distance';
import {planeDiscovery} from '../lib/plane-discovery';
import {observerFromPosition,recentGuideFix,rememberGuideFix,usableGuideFix,forgetGuideFix} from '../lib/current-place';
import {sightingPlace} from '../lib/location-privacy.mjs';
export type SkyPhoto=Pick<Clues,'motion'|'conflict'|'late'>&{lost?:boolean;grounded?:boolean;aimed?:boolean;dot?:Speck;aligned:boolean;direction?:Direction;track:Fix[];photo:string;contact:Contact;capturedAt:string;place?:{lat:number;lon:number;label:string}};
export default function SkyFinder({contact,observedAt,permission,onClose,onCollect,preparePhoto}:{permission:Promise<boolean>;contact:Contact;observedAt:number;onClose:(missing?:string)=>void;onCollect:(p:SkyPhoto)=>Promise<void>;preparePhoto:(f:File)=>Promise<string>}){
 const [target,setTarget]=useState({contact,observedAt,missing:false}),[started,setStarted]=useState(false),[cameraReady,setCameraReady]=useState(false),[starting,setStarting]=useState(false),[cameraStarting,setCameraStarting]=useState(false),[cameraFailed,setCameraFailed]=useState(false),[locationPending,setLocationPending]=useState(false),[observer,setObserver]=useState<Observer|null>(null),[basis,setBasis]=useState<CameraBasis|null>(null),[sensorAt,setSensorAt]=useState(0),[needsNorth,setNeedsNorth]=useState(false),[sensorDenied,setSensorDenied]=useState(false),[locationDenied,setLocationDenied]=useState(false),[now,setNow]=useState(Date.now()),[pending,setPending]=useState<SkyPhoto|null>(null),[collecting,setCollecting]=useState(false),[error,setError]=useState('');
 const latestTarget=useRef(target),targetMissing=target.missing;
 const grounded=useRef(false);
 const latestAim=useRef<{time:number;direction:Direction}|null>(null);
 const video=useRef<HTMLVideoElement>(null),stream=useRef<MediaStream|null>(null),watch=useRef<number|null>(null),alive=useRef(true),running=useRef(false),file=useRef<HTMLInputElement>(null),refreshBusy=useRef<number|null>(null),runId=useRef(0);
 const {zoom,shoot,sampling,frameCount,cancel}=useBurstCamera(video,cameraReady);
 const [aspect,setAspect]=useState(1);
 useEffect(()=>{
  const preview=video.current;
  if(!preview)return;
  function measure(){
   if(preview?.clientWidth&&preview.clientHeight)setAspect(preview.clientWidth/preview.clientHeight);
  }
  measure();
  if(typeof ResizeObserver==='undefined')return;
  const size=new ResizeObserver(measure);
  size.observe(preview);
  return()=>size.disconnect();
 },[]);
 const positions=useRef<Fix[]>([aircraftFix(contact,observedAt)]);
 function stop(){cancel();latestAim.current=null;runId.current++;running.current=false;stream.current?.getTracks().forEach(t=>t.stop());stream.current=null;if(video.current)video.current.srcObject=null;if(watch.current!=null)navigator.geolocation.clearWatch(watch.current);watch.current=null;setObserver(null);setBasis(null);setSensorAt(0);}
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;stop();};},[]);
 async function refreshTarget(){
  const id=runId.current;
  if(refreshBusy.current===id)return;
  refreshBusy.current=id;
  const active=()=>alive.current&&running.current&&runId.current===id&&!document.hidden;
  try{
   const report=await radarFeed.target(contact.hex);
   if(!report||!active())return;
   const next=advanceSkyTarget(latestTarget.current,report,Date.now()/1000);
   if(next===latestTarget.current)return;
   latestTarget.current=next;
   grounded.current=next.missing&&(!!report.grounded||grounded.current);
   setTarget(next);
   if(!next.missing){
    const point=aircraftFix(next.contact,next.observedAt);
    if(point.time>positions.current.at(-1)!.time)positions.current=[...positions.current.slice(-59),point];
   }
  }catch{
   // A failed lookup leaves the last observation to expire normally.
  }finally{if(refreshBusy.current===id)refreshBusy.current=null;}
 }
 useEffect(()=>{
  if(!started)return;
  const pollOnce=()=>{if(!document.hidden&&running.current)void refreshTarget();};
  let poll:ReturnType<typeof setInterval>|undefined;
  // Even an aging fix must respect the area scan cooldown. An immediate
  // rejected lookup would otherwise leave the guide waiting 20 seconds.
  const first=setTimeout(()=>{pollOnce();poll=setInterval(pollOnce,20000);},Math.min(60,radarFeed.wait())*1000);
  const clock=setInterval(()=>setNow(Date.now()),350);
  const hidden=()=>{if(document.hidden){stop();setStarted(false);setCameraReady(false);setCameraStarting(false);setStarting(false);setLocationPending(false);}};document.addEventListener('visibilitychange',hidden);
  let last=0;
  const sample=cameraAttitude();
  const orientation=(event:DeviceOrientationEvent)=>{
   if(!running.current||document.hidden)return;
   const time=Date.now();
   const reading=sample(event,window.screen.orientation?.angle??(window as any).orientation??0,time);
   if(!reading)return;
   const direction=trueDirection(reading.direction,recentGuideFix(),time);
   latestAim.current={time,direction};
   if(!reading.basis||!direction.basis||direction.bearing==null||(direction.compassError??0)>12){
    setBasis(null);setNeedsNorth(true);last=0;return;
   }
   if(time-last<90)return;
   last=time;
   setNeedsNorth(false);setBasis(direction.basis);setSensorAt(time);
  };
  window.addEventListener('deviceorientation',orientation);window.addEventListener('deviceorientationabsolute',orientation);
  return()=>{clearTimeout(first);clearInterval(clock);clearInterval(poll);document.removeEventListener('visibilitychange',hidden);window.removeEventListener('deviceorientation',orientation);window.removeEventListener('deviceorientationabsolute',orientation);};
 },[started]);
 function watchLocation() {
  const gps = navigator.geolocation;
  if (!gps) {
   setLocationDenied(true);
   return;
  }
  const id = runId.current;
  if (watch.current != null) gps.clearWatch(watch.current);
  setLocationPending(true);
  setLocationDenied(false);
  watch.current = gps.watchPosition(position => {
   if (!running.current || id !== runId.current || document.hidden) return;
   const fix = observerFromPosition(position);
   setObserver(fix);
   rememberGuideFix(fix);
   setLocationPending(false);
  }, error => {
   if (!running.current || id !== runId.current) return;
   setLocationPending(false);
   setLocationDenied(error.code === 1);
   if (error.code === 1) {setObserver(null);forgetGuideFix();if(watch.current!=null)gps.clearWatch(watch.current);watch.current=null;}
  }, {enableHighAccuracy:true, maximumAge:0, timeout:12000});
 }

 // The Find it tap has already started the Safari motion request.
 useEffect(()=>{void start(permission);},[]);
 async function start(initial?:Promise<boolean>) {
  if (running.current) return;
  // Safari requires the motion request to begin inside the tap.
  const Orientation = window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
   requestPermission?: (absolute?: boolean) => Promise<string>;
  };
  const accessPromise = initial??motionPermission(Orientation);
  stop();
  const id = runId.current;
  running.current = true;
  const recent = recentGuideFix();
  setObserver(recent);
  setNeedsNorth(false);
  setError('');
  setStarted(true);
  setStarting(true);
  setCameraFailed(false);
  setNow(Date.now());
  setLocationDenied(false);
  const granted=await guideCameraStartup(accessPromise,
   async()=> (await navigator.permissions?.query({name:'camera' as PermissionName}))?.state==='granted',
   ()=>void openCamera(),()=>running.current&&id===runId.current&&!document.hidden);
  if (!running.current || id !== runId.current) return;
  setSensorDenied(!granted);
  setStarting(false);
  // If a fix has expired and Safari would ask again, leave the explicit Find me tap available.
  // Reuse the recent search fix first. Only renew it silently if Safari reports an existing grant.
  try {
   const access = await navigator.permissions?.query({name:'geolocation'});
   if (access?.state === 'granted' && running.current && id === runId.current && watch.current == null) watchLocation();
  } catch {
   // The guide offers an explicit update when the fix expires.
  }
 }

 async function openCamera() {
  if (cameraStarting || stream.current) return;
  const id = runId.current;
  setCameraStarting(true);
  let expired=false;
  function unavailable(){
   if(!running.current||id!==runId.current)return;
   expired=true;
   stream.current?.getTracks().forEach(track=>track.stop());
   stream.current=null;
   if(video.current)video.current.srcObject=null;
   setCameraReady(false);setCameraFailed(true);setCameraStarting(false);
  }
  const timer=setTimeout(unavailable,12000);
  setError('');
  try {
   const media = await navigator.mediaDevices.getUserMedia({
    audio:false, video:{facingMode:{exact:'environment'}, width:{ideal:3840}, height:{ideal:2160}},
   });
   if (expired || !running.current || id !== runId.current) {
    media.getTracks().forEach(track => track.stop());
    return;
   }
   stream.current = media;
   media.getVideoTracks()[0]?.addEventListener("ended",unavailable,{once:true});
   const preview = video.current;
   if (!preview) throw Error('Camera preview unavailable');
   preview.srcObject = media;
   await preview.play();
   if (!expired && running.current && id === runId.current) setCameraReady(true);
  } catch {
   unavailable();
  } finally {
   clearTimeout(timer);
   if (running.current && id === runId.current) setCameraStarting(false);
  }
 }
 async function keep(input:Omit<SkyPhoto,'track'>){
  const payload={...input,track:sightingTrack(positions.current,Date.parse(input.capturedAt)/1000)};
  setPending(payload);setCollecting(true);setError('');stop();setStarted(false);setCameraReady(false);try{await onCollect(payload);}catch{if(alive.current)setError('Let’s check your photo again.');}finally{if(alive.current)setCollecting(false);}}
 async function capture(){
  if(sampling||collecting)return;
  if(!cameraReady||!video.current?.videoWidth){file.current?.click();return;}
  const id=runId.current,time=Date.now();
  const reading=latestAim.current,fix=usableGuideFix(observer,time)?observer:null;
  const live=latestTarget.current,at=time/1000,landed=grounded.current;
  const current=fix&&guideLook(fix,live.contact,live.observedAt,at);
  const state=radarGuide(current,!!fix,live.missing,spottingLimitMiles(planeDiscovery(live.contact).label));
  // The phone can still supply a photo and a sightline after a signal drop.
  // A missing or stale target never earns a guided lock.
  const fresh=reading&&time>=reading.time&&time-reading.time<350;
  const direction:Direction={...(fresh?reading.direction:{}),zoom:zoom.zoom};
  // The visible arrow is throttled. Recheck the actual shutter against
  // the newest sensor reading and the track, including climb or descent.
  const projected=current;
  const aimed=!!(state.guide&&projected&&projected.elevation!=null&&fresh&&
   direction.basis&&direction.bearing!=null&&(direction.compassError??0)<=12&&
   aimAt(projected.direction,direction.basis,true,direction.zoom,aspect).aligned);
  // A distant radar selection is still useful for a radar card. It
  // must never receive the normal close-range photo alignment bonus.
  const aligned=aimed&&!state.approximate;
  const shot=await shoot(()=>latestAim.current).catch(()=>undefined);
  if(!shot&&id===runId.current&&running.current&&!document.hidden)setError('Try another picture.');
  if(!shot||id!==runId.current||document.hidden||!running.current)return;
  const {dot,motion,conflict,photo,takenAt}=shot;
  await keep({dot,motion,conflict,late:shot.late,aligned,aimed,direction,photo,contact:{...live.contact,distance:current?.groundKm??live.contact.distance},
   capturedAt:takenAt,lost:live.missing,grounded:landed,place:fix?sightingPlace(fix):undefined});
 }
 async function fromFile(f?:File){if(!f)return;setCollecting(true);try{if(f.size>30_000_000)throw Error('Try a smaller picture.');const photo=await preparePhoto(f);if(!alive.current)return;await keep({aligned:false,photo,contact:target.contact,capturedAt:new Date().toISOString(),place:usableGuideFix(observer)?sightingPlace(observer):undefined});}catch{setError('That picture didn’t open. Try another one.');setCollecting(false);}}
 const look=observer?guideLook(observer,target.contact,target.observedAt,now/1000):null;
 const locationReady=usableGuideFix(observer,now);
 const kind=planeDiscovery(target.contact).label,spotting=radarGuide(look,locationReady,targetMissing,spottingLimitMiles(kind));
 const {high,approximate}=spotting;
 const height=spotting.guide?heightWords(target.contact.altitude,observer?.altitude??null):"";
 const guidance=spotting.guide&&look&&basis&&Date.now()-sensorAt<500?aimAt(look.direction,basis,true,zoom.zoom,aspect):null;
 const lastTone=useRef(0);
 useEffect(()=>{
  if(approximate||!guidance?.aligned||!cameraReady||!started)return;
  const cue=setTimeout(()=>{if(!document.hidden&&Date.now()-lastTone.current>5000){chime();lastTone.current=Date.now();}},260);
  return()=>clearTimeout(cue);
 },[approximate,guidance?.aligned,cameraReady,started]);
 const needsLocation=spotting.code==='location';
 const instruction=!spotting.guide
  ? needsLocation?(locationDenied?'Location is off':locationPending?'Finding your spot…':'Update your spot'):spotting.title
  : guidance?.aligned?(approximate?'Try this way':high?'Way up high!':'Look here!'):guidance?.instruction||(needsNorth?'Lower a little':look&&skyHint(look.bearing,look.elevation)||'Turn the phone slowly');
 const TurnIcon=!spotting.guide?(spotting.code==='far'||spotting.code==='low'?Cloud:spotting.code==='lost'||spotting.code==='stale'?Radio:Compass):instruction==='Turn left'?ArrowLeft:instruction==='Turn right'?ArrowRight:instruction==='Tilt up'?ArrowUp:instruction==='Tilt down'?ArrowDown:guidance?.aligned?Plane:Compass;
 const distanceCurrent=!!look&&look.fresh&&locationReady&&!targetMissing&&Number.isFinite(look.rangeKm);
 const rangeMiles=distanceCurrent?(look.elevation==null?look.groundKm:look.rangeKm)*.621371:null;
 const showAnother=!spotting.guide&&!needsLocation;
 const model=cardProfile({...target.contact,name:''}).name;
 function leave(){stop();onClose(latestTarget.current.missing?contact.hex:undefined);}
 return <section className={`sky-finder camera-surface ${!approximate&&guidance?.aligned?'is-aimed':''}`} aria-label="Find a plane in the sky">
  <video style={{transform:'scale('+zoom.digital+')'}} ref={video} className="sky-camera" aria-hidden={!cameraReady} playsInline muted autoPlay aria-label="Rear camera preview"/>{pending&&<img className="sky-captured" src={pending.photo} alt="The plane picture you took"/>}
  {!started&&!pending&&<div className="sky-camera-placeholder" aria-hidden="true"><Plane size={115}/></div>}
  <header className="sky-hunt-header"><button onClick={leave} aria-label="Close sky guide"><X size={27}/></button><span><strong>{kind}</strong>{model!==kind&&<small>{model}</small>}</span></header>
  {!started&&!pending?<div className="sky-start">
   <span className="sky-explorer-seal"><Crosshair size={70}/></span>
   <h1>Ready to spot?</h1>
   <button className="sky-start-button" disabled={collecting} onClick={()=>start()}><Compass size={28}/>Look again!</button>
   <button className="sky-photo-fallback" disabled={collecting} onClick={()=>file.current?.click()}><Camera size={23}/>Just take a picture</button>
  </div>:<>
   {!pending&&<div className="sky-aim-area">
    <div className={`sky-hud ${spotting.guide?'':'sky-hud-paused'}`}>
     <SkyAimOverlay rotor={planeDiscovery(target.contact).icon==='helicopter'} guidance={guidance} zoom={zoom.zoom} aspect={aspect}/>
     <SkyDistance miles={rangeMiles} groundOnly={distanceCurrent&&look.elevation==null} elevation={spotting.guide&&look?look.elevation:null}/>
     <span className="sky-hud-mode">{spotting.guide?'Feet still':'Waiting'}</span>
    </div>
    <div className="sky-direction" aria-live="polite">
     <TurnIcon size={34} aria-hidden="true"/>
     <h1>{starting?'Starting guide…':instruction==='Turn right'?'Turn phone right':instruction==='Turn left'?'Turn phone left':instruction}</h1>
     {height&&!approximate&&<p className="high-fact">{height}</p>}
     {approximate&&!needsNorth&&<p>{spotting.code==='low'?'Low on the horizon':'Far away • It may look like a dot.'}</p>}
     {!approximate&&guidance?.aligned&&<p>{high?'It might be too tiny to see!':'Can you see the plane?'}</p>}
     {needsNorth&&spotting.guide&&<p>Then tilt the phone up.</p>}
     {!guidance&&spotting.guide&&!needsNorth&&!sensorDenied&&<p>Turn the phone slowly</p>}
     {showAnother&&<p>{cameraReady?'See it? Take a picture!':spotting.message}</p>}
    </div>
   </div>}
   <div className="sky-hunt-controls">
    {cameraReady&&!sampling&&!showAnother&&!pending&&(!needsLocation||locationPending)&&<ZoomDial control={zoom}/>}
    {error&&<p className="sky-save-error"  role="alert">{error}</p>}
    {sampling?<button className="sky-shutter" disabled><BurstProgress count={frameCount}/></button>:pending?<button className="sky-shutter" disabled={collecting} onClick={()=>keep(pending)}><Camera size={29}/>{collecting?'Looking…':'Check photo'}</button>:<>
     {needsLocation&&!locationPending&&!starting&&<button className="sky-choose-plane" onClick={watchLocation}><LocateFixed size={23}/>Find our spot</button>}
     {showAnother&&!cameraReady&&<button className="sky-choose-plane" onClick={leave}><Plane size={23}/>Back to the sky</button>}
     {(!showAnother||cameraReady)&&<button className="sky-shutter" disabled={collecting||cameraStarting||starting&&!cameraReady} onClick={cameraReady?capture:cameraFailed?()=>file.current?.click():openCamera}><Camera size={28}/>{cameraReady?'Take picture!':cameraStarting?'Opening camera…':cameraFailed?'Use phone camera':'Open camera'}</button>}
     {cameraFailed&&!showAnother&&<p className="sky-guide-status">Let’s try the phone camera.</p>}
    </>}
   </div>
  </>}
  <input ref={file} hidden type="file" accept="image/*" capture="environment" onChange={e=>{void fromFile(e.target.files?.[0]);e.target.value='';}}/>
 </section>;
}


