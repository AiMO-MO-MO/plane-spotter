"use client";
import CaptainMark from './captain-mark';
import edition from '../lib/current-edition';
import {useEffect,useRef,useState,useMemo} from 'react';
import {centered,flyBeside,handling,steer,type Stick,type Drift} from '../lib/steering';
import {ArrowLeft,Camera,Home,Info,Pause,Play,RotateCcw,Shuffle,X,Hand,MoveHorizontal,PlaneTakeoff,MapPin,PlaneLanding,ArrowRight} from 'lucide-react';
import Postcard from './postcard';
import {dealTrips,lastChoices,practiceTrip,rememberChoices} from '../lib/airfields';
import {controlKind} from '../lib/control-kind';
import {sceneryStart,detailError,pocketMap,flightTime,scenicTime,scenicDip,passRate} from '../lib/flight-scenery';
import Pilot from './gift-pilot';
import FlightControls from './flight-controls';
import {PilotPanel,RouteSketch,instruments,bounds} from './instruments';
import {sampleTrack,type Fix} from '../lib/planes';
import {tourTime,viewAt,tourCamera,type Tour} from '../lib/family-trip';
declare global {interface Window {Cesium:any;CESIUM_BASE_URL:string;}}
let cesiumPromise:Promise<any>|null=null;
function engine(){
 if(window.Cesium)return Promise.resolve(window.Cesium);if(cesiumPromise)return cesiumPromise;
 window.CESIUM_BASE_URL='https://cdn.jsdelivr.net/npm/cesium@1.124.0/Build/Cesium/';
 cesiumPromise=new Promise((resolve,reject)=>{const css=document.createElement('link');css.rel='stylesheet';css.href=window.CESIUM_BASE_URL+'Widgets/widgets.css';document.head.appendChild(css);const s=document.createElement('script');s.src=window.CESIUM_BASE_URL+'Cesium.js';s.onload=()=>resolve(window.Cesium);s.onerror=()=>{cesiumPromise=null;reject(Error("The 3D viewer couldn’t load. Please try again."));};document.head.appendChild(s);});return cesiumPromise;
}
const satellite=(C:any)=>C.ArcGisMapServerImageryProvider.fromUrl('https://services.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer',{enablePickFeatures:false});
// This disclosure stays inside the app. Only render provider names as text.
function MapInfo({imagery,terrain}:{imagery:string;terrain:boolean}){
 const root=useRef<HTMLDivElement>(null);
 const trigger=useRef<HTMLButtonElement>(null);
 const [open,setOpen]=useState(false);
 useEffect(()=>{
  if(!open)return;
  function outside(e:Event){if(!root.current?.contains(e.target as Node))setOpen(false);}
  function escape(e:KeyboardEvent){
   if(e.key==='Escape'){setOpen(false);trigger.current?.focus();}
  }
  document.addEventListener('pointerdown',outside,true);
  document.addEventListener('focusin',outside);
  document.addEventListener('keydown',escape);
  return ()=>{
   document.removeEventListener('pointerdown',outside,true);
   document.removeEventListener('focusin',outside);
   document.removeEventListener('keydown',escape);
  };
 },[open]);
 return <div className="flight-map-info" ref={root}>
  <button type="button" ref={trigger} aria-label={open?'Close map credits':'Map credits'} aria-expanded={open} onClick={()=>setOpen(v=>!v)}>
   {open?<X size={18}/>:<Info size={18}/>}
  </button>
  {open&&<div className="flight-map-sources" role="region" aria-label="Map sources">
   <span>3D view · CesiumJS</span>
   {imagery&&<><strong>Powered by Esri</strong><span>{imagery}</span></>}
   {terrain&&<span>Re:Earth Terrain · Mapterhorn (CC BY 4.0) · EGM2008 (NGA) · Protomaps</span>}
   {(terrain||!imagery)&&<span>© OpenStreetMap contributors (ODbL) · openstreetmap.org/copyright</span>}
  </div>}
 </div>;
}
type Arrival={captain:string;pilot?:string;image?:string;open:()=>void};
type FlightProps={fixes:Fix[];name:string;kind:string;typeCode?:string;onBack:()=>void;backLabel?:string;onHome:()=>void;initialMode?:string;practice?:boolean;initialTrip?:number;sightingTime?:number;tour?:Tour;guided?:boolean;onComplete?:()=>void;arrival?:Arrival};
function Chapters(props:FlightProps&{tour:Tour}){
 const [page,turn]=useState(0);
 const pages=props.tour.chapters??[props.tour];
 const tour=pages[page],next=pages[page+1];
 const advance=next?{label:next.airport?'Airport':next.marks[0].label,go:()=>turn(page+1)}:undefined;
 return <FlightPlayer key={page} {...props} fixes={tour.fixes} route={tour} tour={tour}
  advance={advance} fromStart={page>0?()=>turn(0):undefined}/>;
}
export default function FlightView(props:FlightProps){
 if(props.tour)return <Chapters {...props} tour={props.tour}/>;
 if(!props.practice)return <FlightPlayer {...props}/>;
 return <Practice key={props.typeCode||props.kind} {...props}/>;
}
function Practice(props:FlightProps){
 const {kind,typeCode,onBack,onHome}=props;
 const [choices,setChoices]=useState(()=>dealTrips(kind,lastChoices()));
 const [index,setIndex]=useState<number|null>(props.initialTrip??null);
 const route=useMemo(()=>index===null?null:practiceTrip(index,kind,typeCode),[index,kind,typeCode]);
 useEffect(()=>{rememberChoices(choices);},[choices]);
 function shuffle(){
  setChoices(dealTrips(kind,choices.map(c=>c.index)));
  setIndex(null);
 }
 if(route)return <FlightPlayer key={index} {...props} fixes={route.fixes} route={route} onNext={props.guided||props.onComplete?undefined:shuffle}/>;
 return <section className="trip-menu">
  <header>
   <button className="flight-back" aria-label={props.backLabel??'Back to card'} onClick={onBack}><ArrowLeft size={25}/></button>
   <div><small>Practice flight</small><h1>Where to?</h1></div>
   <button className="flight-home" aria-label={edition.title+" home"} onClick={onHome}>
    <CaptainMark width={64} height={44}/>
   </button>
  </header>
  <div className="trip-tickets" aria-live="polite" aria-atomic="true">
   {choices.map(({index:id,name,scene,state})=>
    <button className="trip-ticket" key={id} onClick={()=>setIndex(id)}>
     <Postcard scene={scene}/>
     <span><small>{state}</small><strong>{name}</strong></span>
    </button>)}
  </div>
  <button className="new-places" onClick={shuffle}><Shuffle size={23}/>New places</button>
 </section>;
}
type ChapterActions={advance?:{label:string;go:()=>void};fromStart?:()=>void};
export function FlightArrival({name,arrival,advance,onHome,restart}:Pick<FlightProps,'name'|'arrival'|'onHome'>&Pick<ChapterActions,'advance'>&{restart:()=>void}){
 const captain=arrival?.captain?'Captain '+arrival.captain:'Captain';
 return <div className="flight-arrival">
  <strong role="status">
   {arrival?.pilot&&<Pilot code={arrival.pilot}/>}
   <span>{advance?'Next stop · '+advance.label:'Nice flying, '+captain+'!'}</span>
  </strong>
  {!advance&&arrival&&<button className="landing-card" onClick={arrival.open}>
   {arrival.image&&<img src={arrival.image} alt=""/>}
   <span><small>My first card</small>{name}</span><ArrowRight/>
  </button>}
  <div>
   {advance?<button onClick={advance.go}><PlaneTakeoff/>Fly on<ArrowRight/></button>:
    <button onClick={onHome}><Home/>Home</button>}
   {advance?<button onClick={onHome}><Home/>Home</button>:
    <button onClick={restart}><RotateCcw/>Fly again</button>}
  </div>
 </div>;
}
function FlightPlayer({fixes,name,kind,typeCode,onBack,backLabel='Back to card',onHome,initialMode='map',practice=false,sightingTime,route,onNext,tour,guided,onComplete,advance,fromStart,arrival}:FlightProps&ChapterActions&{route?:ReturnType<typeof practiceTrip>;onNext?:()=>void}){
 const isGift=!!(tour||guided||onComplete);
 const point=!practice&&sightingTime?sampleTrack(fixes,sightingTime):null;
 const delay=point&&sightingTime?Math.min(...fixes.map(q=>Math.abs(q.time-sightingTime))):Infinity;
 const marker=delay<=120?point:null;
 const host=useRef<HTMLDivElement>(null),viewer=useRef<any>(null),modeRef=useRef(initialMode),timeRef=useRef(fixes[0]?.time||0);
 const [globe,setGlobe]=useState(false);
 const [fadeSketch,setFadeSketch]=useState(false);
 const [sketchOnly,setSketchOnly]=useState(false);
 const autoStart=useRef(initialMode==='cockpit');
 const [preparing,setPreparing]=useState(autoStart.current);
 const [reduced,setReduced]=useState(()=>typeof window!=='undefined'&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 const running=useRef(false);
 const [imagery,setImagery]=useState('');
 const [terrain,setTerrain]=useState(false);
 const [mode,setMode]=useState(initialMode),[time,setTime]=useState(fixes[0]?.time||0),[playing,setPlaying]=useState(false),[speed,setSpeed]=useState(isGift?1:!practice&&fixes.at(-1)!.time-fixes[0].time<15 ? .25 : .5);
 const start=fixes[0]?.time||0,end=tour?.duration??(fixes.at(-1)?.time||start);
 // The scenic templates model several minutes of flight. In a gift, use
 // a short movie clock but keep instruments tied to the original fixes.
 const pace=isGift&&!tour?Math.max(1,(end-start)/55):1;
 const elapsed=(time-start)/pace;
 const view=tour?viewAt(tour,time):null;
 const arrived=isGift&&time>=end;
 const notified=useRef(false);
 useEffect(()=>{
  if(arrived&&!advance&&!notified.current){
   notified.current=true;
   onComplete?.();
  }
 },[arrived,advance,onComplete]);
 const touched=useRef(false);
 const [resetId,setResetId]=useState(0);
 const corridorSpeed=useMemo(()=>instruments(fixes,fixes[Math.floor(fixes.length/2)]).mph,[fixes]);
 const floor=route?.floor??0;
 const profile=handling(kind,typeCode);
 const insetFixes=useMemo(()=>pocketMap(fixes,tour),[tour,fixes]);
 const visits=useMemo(()=>tour?.marks.map(m=>({fix:fixes[m.index]})),[tour,fixes]);
 const [drift,setDrift]=useState(centered);
 const stick=useRef<Stick>({x:0,y:0}),until=useRef(0);
 function center(){
  stick.current={x:0,y:0};until.current=0;setDrift(centered);setResetId(id=>id+1);
 }
 function push(input:Stick){
  if(!input.x&&!input.y){stick.current=input;return;}
  touched.current=true;
  autoStart.current=false;stick.current=input;until.current=Infinity;
  if(timeRef.current>=end){timeRef.current=start;setTime(start);}
  setPlaying(true);
 }
 function release(){
  if(until.current===Infinity)until.current=performance.now()+130;
 }
 function choose(view:string){center();setMode(view);}
 function fly(t:number,offset:Drift){
  const sample=tour?tourTime(tour,t):guided?scenicTime(t,start,end):t;
  const base=sampleTrack(fixes,sample)!;
  const stats=instruments(fixes,base);
  const amount=tour?(.12-.08*viewAt(tour,t).blend)*Math.min(1,t/5):1;
  const control=tour&&offset!==centered?{...offset,x:offset.x*amount,y:offset.y*amount,vx:offset.vx*amount,vy:offset.vy*amount}:offset;
  const sim=flyBeside(base,stats.bearing,control,(t-start)/(end-start||1),corridorSpeed,floor,end-start,profile);
  const point=offset===centered?base:sim.point;
  return {point,stats:{...stats,bearing:point.heading??stats.bearing,
   slope:stats.slope+sim.pitch,bank:Math.max(-30,Math.min(30,stats.bank+sim.roll))},sim};
 }
 const {point:current,stats,sim}=fly(time,drift);
 const offsetRef=useRef(centered);
 offsetRef.current=drift;
 function mapView(v:any,C:any){
  v.camera.lookAtTransform(C.Matrix4.IDENTITY);
  const {west,east,north,south}=bounds(fixes);
  const pad=Math.max(.002,Math.max(east-west,north-south)*.15);
  const wrap=(lon:number)=>(lon+540)%360-180;
  v.camera.setView({destination:C.Rectangle.fromDegrees(wrap(west-pad),Math.max(-90,south-pad),wrap(east+pad),Math.min(90,north+pad))});
 }
 function place(t:number,m:string){
  const v=viewer.current,C=window.Cesium;if(!v)return;
  const {point:p,stats}=fly(t,m==='cockpit'?offsetRef.current:centered);
  v.scene.globe.maximumScreenSpaceError=detailError(tour,t,running.current,m);
  const ground=v.scene.globe.getHeight(C.Cartographic.fromDegrees(p.lon,p.lat));
  let {bearing,slope,bank}=stats;
  let pitch=Math.max(-26,Math.min(9,slope-7));
  if(tour){
   const camera=tourCamera(tour,t,p,bearing,pitch);
   bearing=camera.bearing;pitch=camera.pitch;bank*=1-.82*camera.blend;
  }else if(guided&&!reduced&&m==='cockpit'){
   const manual=Math.min(1,Math.hypot(offsetRef.current.vx,offsetRef.current.vy)/.12);
   pitch-=scenicDip((t-start)/(end-start||1))*(1-manual);
  }
  const altitude=tour?(Number.isFinite(ground)?ground:0)+Math.max(4,(p.altitude??640)*.3048):Math.max(25,(p.altitude??1500)*.3048,Number.isFinite(ground)?ground+25:0),target=C.Cartesian3.fromDegrees(p.lon,p.lat,altitude);
  const entity=v.entities.getById('plane');if(entity){entity.position=target;entity.show=m!=='cockpit';}
  // The pin belongs to the place itself, not to the aircraft's offset track.
  const visit=tour&&m==='cockpit'?viewAt(tour,t):null;
  const pin=visit&&visit.blend>.65?'tour-'+visit.mark.index:'';
  v.entities.values.forEach((e:any)=>{
   if(e.polyline||e.id==='spotted'||e.id.startsWith('tour-'))e.show=m!=='cockpit'||e.id===pin;
  });
  if(m==='cockpit'){v.camera.lookAtTransform(C.Matrix4.IDENTITY);v.camera.setView({destination:target,orientation:{heading:C.Math.toRadians(bearing),pitch:C.Math.toRadians(pitch),roll:C.Math.toRadians(bank)}});}
  else if(m==='follow')v.camera.lookAt(target,new C.HeadingPitchRange(C.Math.toRadians(bearing),C.Math.toRadians(-19),Math.max(280,Math.min(1300,altitude*.75))));
  v.scene.requestRender();
 }
 useEffect(()=>{
  let cancelled=false,instance:any,scenery:ReturnType<typeof sceneryStart>|undefined;
  setImagery('');setTerrain(false);
  // Launch on the first ready scene or continue in the playable sketch.
  function launch(){
   if(cancelled||!autoStart.current)return;
   autoStart.current=false;
   setPreparing(false);
   if(!document.hidden&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)setPlaying(true);
  }
  const deadline=window.setTimeout(launch,tour?3400:2200);
  const fallback=()=>{
   if(cancelled)return;
   scenery?.dispose();viewer.current=null;setGlobe(false);setSketchOnly(true);launch();
  };
  if(!navigator.onLine)fallback();
  else engine().then(C=>{
   if(cancelled||!host.current)return;
   // CesiumJS is the renderer only. No ion layers, geocoder or terrain.
   const osm=()=>new C.OpenStreetMapImageryProvider({url:'https://tile.openstreetmap.org/'});
   // Use MapInfo for the credits. Cesium's default toolbar creates external
   // anchors even with the geocoder disabled and no ion imagery requested.
   const credits=document.createElement('div');
   credits.inert=true;
   const v=new C.Viewer(host.current,{creditContainer:credits,creditViewport:credits,baseLayer:false,baseLayerPicker:false,geocoder:false,animation:false,timeline:false,sceneModePicker:false,homeButton:false,fullscreenButton:false,navigationHelpButton:false,selectionIndicator:false,infoBox:false,requestRenderMode:true});viewer.current=v;instance=v;
   // Every flight tick requests a frame. Paused flights need only tile
   // arrivals and actual camera changes to redraw.
   v.scene.maximumRenderTimeChange=Infinity;
   v.scene.globe.tileCacheSize=160;
   v.scene.globe.preloadAncestors=true;
   v.scene.globe.preloadSiblings=false;
   v.scene.skyAtmosphere.show=true;
   v.scene.globe.showGroundAtmosphere=true;
   v.scene.globe.baseColor=C.Color.fromCssColorString('#9cc89e');
   v.scene.globe.depthTestAgainstTerrain=false;
   v.scene.renderError.addEventListener(fallback);
   v.resolutionScale=Math.min(2,window.devicePixelRatio||1,1500/Math.max(1,host.current.clientWidth));
   v.scene.globe.enableLighting=false;
   let failedTiles=0,removeImageryListener:(()=>void)|undefined;
   const streets=()=>{
    if(cancelled||!viewer.current)return;
    removeImageryListener?.();setImagery('');
    v.imageryLayers.removeAll();v.imageryLayers.addImageryProvider(osm());v.scene.requestRender();
   };
   let stopWatching:()=>void;
   scenery=sceneryStart(streets,()=>{
    stopWatching();
    if(guided&&!window.matchMedia('(prefers-reduced-motion: reduce)').matches)setFadeSketch(true);
    setGlobe(true);place(timeRef.current,modeRef.current);launch();
   },!!guided);
   stopWatching=v.scene.postRender.addEventListener(()=>scenery?.rendered(v.scene.globe.tilesLoaded));
   satellite(C).then((provider:any)=>scenery?.attach(()=>{
    // Without a custom credit, ArcGIS supplies its current copyrightText here.
    setImagery(provider.credit?.element?.textContent?.trim()||'Esri, Vantor, Earthstar Geographics, and the GIS User Community');
    const layer=v.imageryLayers.addImageryProvider(provider);layer.contrast=1.08;layer.saturation=1.16;v.scene.requestRender();
    removeImageryListener=provider.errorEvent.addEventListener(()=>{if(++failedTiles>=12)streets();});
   })).catch(()=>scenery?.fallback());
   C.CesiumTerrainProvider.fromUrl('https://terrain.reearth.land/cesium-mesh/ellipsoid',{requestVertexNormals:true,requestWaterMask:false}).then((provider:any)=>{if(cancelled||!viewer.current)return;v.terrainProvider=provider;setTerrain(true);place(timeRef.current,modeRef.current);v.scene.requestRender();}).catch(()=>{});
   let section:any[]=[];
   const line=()=>{if(section.length>1)v.entities.add({show:modeRef.current!=='cockpit',polyline:{positions:section,width:6,material:new C.PolylineOutlineMaterialProperty({color:C.Color.fromCssColorString('#ffdc52'),outlineColor:C.Color.fromCssColorString('#143251'),outlineWidth:2})}});section=[];};
   for(let i=0;i<fixes.length;i++){if(i>0&&fixes[i].time-fixes[i-1].time>180)line();section.push(C.Cartesian3.fromDegrees(fixes[i].lon,fixes[i].lat,Math.max(100,(fixes[i].altitude??1500)*.3048)));}line();
   if(tour)for(const s of tour.marks){
    const anchor={heightReference:C.HeightReference.CLAMP_TO_GROUND,disableDepthTestDistance:Number.POSITIVE_INFINITY};
    v.entities.add({id:'tour-'+s.index,position:C.Cartesian3.fromDegrees(s.pin.lon,s.pin.lat,0),
     point:{...anchor,pixelSize:10,color:C.Color.GOLD,outlineColor:C.Color.WHITE,outlineWidth:2},
     label:{...anchor,text:s.label,font:'bold 15px sans-serif',pixelOffset:new C.Cartesian2(0,-23),showBackground:true,
      backgroundColor:C.Color.fromCssColorString('#173554')},show:modeRef.current!=='cockpit'});
   }
   const p=sampleTrack(fixes,start)!;v.entities.add({id:'plane',position:C.Cartesian3.fromDegrees(p.lon,p.lat,Math.max(100,(p.altitude??1500)*.3048)),point:{pixelSize:12,color:C.Color.WHITE,outlineColor:C.Color.fromCssColorString('#254b43'),outlineWidth:3},label:{text:name,font:'13px sans-serif',pixelOffset:new C.Cartesian2(0,-24),showBackground:true}});
   if(marker){
    v.entities.add({id:'spotted',position:C.Cartesian3.fromDegrees(marker.lon,marker.lat,Math.max(100,(marker.altitude??1500)*.3048)),
     point:{pixelSize:15,color:C.Color.GOLD,outlineColor:C.Color.BLACK,outlineWidth:2,disableDepthTestDistance:Number.POSITIVE_INFINITY},
     label:{text:delay<=10?'Spotted here!':'Near your sighting',font:'bold 15px sans-serif',pixelOffset:new C.Cartesian2(0,25),showBackground:true,disableDepthTestDistance:Number.POSITIVE_INFINITY}});
   }
   place(timeRef.current,modeRef.current);if(modeRef.current==='map')mapView(v,C);
  }).catch(fallback);
  return()=>{cancelled=true;clearTimeout(deadline);scenery?.dispose();if(instance&&!instance.isDestroyed())instance.destroy();viewer.current=null;};
 },[fixes]);
 useEffect(()=>{
  if(!fadeSketch)return;
  const id=window.setTimeout(()=>setFadeSketch(false),480);
  return ()=>clearTimeout(id);
 },[fadeSketch]);
 useEffect(()=>{
  const media=window.matchMedia('(prefers-reduced-motion: reduce)');
  const change=()=>{setReduced(media.matches);if(media.matches){center();setPlaying(false);}};
  media.addEventListener('change',change);
  return ()=>media.removeEventListener('change',change);
 },[]);
 useEffect(()=>{
  running.current=playing;
  if(!playing)place(timeRef.current,modeRef.current);
 },[playing]);
 useEffect(()=>{modeRef.current=mode;timeRef.current=time;const v=viewer.current;if(!v)return;place(time,mode);if(mode==='map')mapView(v,window.Cesium);},[mode]);
 useEffect(()=>{timeRef.current=time;place(time,modeRef.current);},[time,drift]);
 useEffect(()=>{
  if(!playing)return;
  let id:number,last=performance.now();
  const tick=(now:number)=>{
   if(now-last<30){id=requestAnimationFrame(tick);return;}
   const dt=Math.min((now-last)/1000,.2);
   const slow=guided&&speed===1&&modeRef.current==='cockpit'&&
    viewer.current?.scene.globe.tilesLoaded===false&&until.current!==Infinity;
   const rate=slow?passRate(tour,timeRef.current,start,end):1;
   const next=Math.min(end,timeRef.current+dt*speed*pace*rate);
   last=now;timeRef.current=next;setTime(next);
   const input=now<=until.current?stick.current:centered;
   if(modeRef.current==='cockpit')setDrift(d=>steer(d,input,dt,profile));
   if(next>=end){center();setPlaying(false);}else id=requestAnimationFrame(tick);
  };
  id=requestAnimationFrame(tick);
  const hide=()=>{if(document.hidden){center();setPlaying(false);}};
  document.addEventListener('visibilitychange',hide);
  return()=>{cancelAnimationFrame(id);document.removeEventListener('visibilitychange',hide);};
 },[playing,start,end,speed,profile,pace,guided,tour]);
 const fmt=(t:number)=>new Date(t*1000).toLocaleTimeString([],{hour:'numeric',minute:'2-digit',second:'2-digit'});
 const rates=[.25,.5,1,2];
 const toggleLabel=playing?'Pause':time>=end?'Fly again!':'Fly!';
 const cue=!guided||mode!=='cockpit'||arrived?null:
  !playing?(preparing&&autoStart.current&&!reduced?<><PlaneTakeoff/>Getting ready…</>:<><Play/>Tap play</>):
  view&&globe&&view.blend>.65?null:
  view&&globe&&view.blend>.05&&time<view.mark.at?(view.mark.side>0?<><ArrowRight/>Look right!</>:<><ArrowLeft/>Look left!</>):
  view&&globe&&view.blend>.05?null:
  view&&view.blend>.05?<><Hand/>{view.label}</>:
  elapsed<3?<><PlaneTakeoff/>{tour?view!.label:'Let’s fly!'}</>:
  elapsed<9&&!touched.current?<><MoveHorizontal/>Slide to steer</>:
  tour&&end-time<4?<><PlaneLanding/>Landing!</>:
  !tour&&elapsed>=21&&elapsed<27?<><MapPin/>{route?.name}</>:null;
 function restart(){
  if(fromStart){fromStart();return;}
  touched.current=false;
  choose('cockpit');timeRef.current=start;setTime(start);setPlaying(true);
 }
 return <section className="replay" aria-label={(isGift?'First flight':practice?'Practice flight':'Recorded flight')+' · '+name}>
  <header className="flight-top">
   <button className="flight-back" aria-label={backLabel} onClick={onBack}><ArrowLeft size={24}/></button>
   <div className="segmented" role="group" aria-label="Flight view">
    {[['map','Map'],['follow','Follow'],['cockpit','Pilot']].map(([id,label])=>
     <button key={id} aria-label={id==='cockpit'?'Pilot view':label} aria-pressed={mode===id} onClick={()=>choose(id)}>{label}</button>)}
   </div>
   <button className="flight-home" aria-label={edition.title+" home"} onClick={onHome}>
    <CaptainMark width={64} height={44}/>
   </button>
  </header>
  <div className={'flight-window'+(mode==='cockpit'?' piloting':'')}>
   <div className="globe" ref={host} hidden={sketchOnly} aria-label="Interactive 3D flight replay"/>
   {(!globe||fadeSketch)&&<div className={globe?'sketch-out':undefined} aria-hidden={globe}>
    <RouteSketch fixes={fixes} p={current} practice={practice} mode={mode} marker={marker} sim={sim} scenery={route?.scene}
     visits={visits} airport={tour?.airport} neighborhood={view?.blend} street={tour?Math.max(0,1-(end-time)/5):undefined} kind={kind}/>
   </div>}
   {mode==='cockpit'&&<>
    <PilotPanel stats={stats} p={current} kind={kind}/>
    {(globe||practice)&&<RouteSketch fixes={insetFixes} p={current} practice={practice} mode={mode} marker={marker} visits={visits} kind={kind} inset/>}
   </>}
   {globe?<MapInfo key={mode} imagery={imagery} terrain={terrain}/>:<span className="sketch-label">Flight sketch</span>}
   {cue?<span className="tour-stop guide-cue" role="status">{cue}</span>:
    !arrived&&view&&(!guided||mode!=='cockpit')?<span className="tour-stop">{view.label}</span>:null}
  </div>
  {arrived?<FlightArrival name={name} arrival={arrival} advance={advance} onHome={onHome} restart={restart}/>:<>
  {mode==='cockpit'&&<FlightControls key={resetId} kind={controlKind(typeCode,kind)} push={push} release={release} reset={center}/>}
  <div className="replay-bar">
   <button className="round-action" aria-label={toggleLabel} title={toggleLabel} onClick={()=>{
    autoStart.current=false;
    if(time>=end){timeRef.current=start;setTime(start);}
    if(playing)center();
    setPlaying(!playing);
   }}>{playing?<Pause fill="currentColor"/>:time>=end?<RotateCcw/>:<Play fill="currentColor"/>}</button>
   <label className="timeline">{view?view.label:route?(isGift?'':'Practice · ')+route.name:'Replay · '+fmt(time)}
    <input aria-label="Flight time" type="range" min={0} max={end-start} step="any" value={time-start}
     aria-valuetext={practice?Math.round(elapsed)+' seconds':fmt(time)}
     onChange={e=>{autoStart.current=false;center();setPlaying(false);setTime(flightTime(start,end,Number(e.target.value)));}}/>
   </label>
   {onNext&&<button className="next-trip" title="New places" aria-label="Choose a new place" onClick={onNext}><Shuffle size={23}/></button>}
   {marker&&<button className="flight-photo" title={delay<=10?'My photo':'Near my photo'} aria-label={delay<=10?'My photo · Pilot view':'Pilot view nearby'}
    onClick={()=>{autoStart.current=false;setTime(marker.time);choose("cockpit");setPlaying(false);}}><Camera/></button>}
   <button className="flight-rate" aria-label={'Change playback speed, now '+speed+'×'} title="Change speed"
    onClick={()=>setSpeed(rates[(rates.indexOf(speed)+1)%rates.length])}>
    {speed===.25?'¼':speed===.5?'½':speed}×
   </button>
  </div>
  </>}
 </section>;
}
