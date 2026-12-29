"use client";
import {tailLabel,flightLabel,tripLabel,placeLabel} from '../lib/display-words';
import {fields} from '../lib/central-texas.mjs';
import {heritage,museumPlane} from '../lib/heritage.mjs';
import {spotlights} from '../lib/spotlights.mjs';
import {referenceSize} from '../lib/reference-size';
import ParentTools from './parent-tools';
import {useRef,useState,type MouseEvent} from 'react';
import {ZoomIn,ZoomOut} from 'lucide-react';
import {inspectSky} from '../lib/distant';
import {sightingCrop} from '../lib/collection';
import {Plane,Helicopter,Gauge,Cloud,Cake,Fan,Ruler,BookOpen,ArrowRight,Camera,RotateCw,ChevronRight,ChevronLeft,MapPin,CalendarDays,Compass,Ticket,Eye,Lightbulb} from 'lucide-react';
import type {Aircraft} from '../lib/planes';
import {cardFacts} from '../lib/card-facts';
import {planeDiscovery} from '../lib/plane-discovery';
import RarityMark from './rarity-mark';
import Airframe from './airframe';
import {photoTour} from '../lib/photo-tour';
import {guidePlane,partLessons} from '../lib/texas-guide';
import PartsBoard,{PhotoExplorer} from './parts-board';
import {fieldGuide,cardProfile} from '../lib/field-guide';
import {lessonFor} from '../lib/plane-lessons';
import {sightingTrack} from '../lib/sighting';
import type {CollectedPlane,Sighting} from '../lib/collection';

type Props={
 plane:Aircraft;busy:boolean;saved:boolean;onSave:()=>void;onFly:()=>void;onPast:(s:Sighting)=>void;
 onFindSky?:()=>void;photo?:string;
 savedId?:string;onRemove?:(id:string)=>void;collected?:CollectedPlane;past?:boolean;capturedAt?:string;place?:string;
};
const mph=(knots:number)=>Math.round(knots*1.15078);
const points=['North','Northeast','East','Southeast','South','Southwest','West','Northwest'];
function Mitchells(){
 const [rose,setRose]=useState(false);
 const guide=fieldGuide(cardProfile({registration:rose?'N25YR':'N9643C',name:''})).image!;
 return <details className="spot-trick"><summary><Eye/>Two Texas B-25s</summary>
  <div className="mitchells">
   <img loading="lazy" alt={rose?'Yellow Rose':'Devil Dog'} src={guide.image} data-author={guide.imageCredit} data-source={guide.imageSource} data-license={guide.imageLicense}/>
   <div><button aria-pressed={!rose} onClick={()=>setRose(false)}>Devil Dog</button>
   <button aria-pressed={rose} onClick={()=>setRose(true)}>Yellow Rose</button></div>
   <p>{rose?'San Marcos • Count two propellers and two tail fins. Can you find them on Devil Dog too?':'Georgetown • Find the dark blue body and the white star.'}</p>
  </div>
 </details>;
}
function SightingPhoto({src}:{src:string}){
 const image=useRef<HTMLImageElement>(null);
 const canvas=useRef<HTMLCanvasElement>(null);
 const [zoomed,setZoomed]=useState(false);
 const [failed,setFailed]=useState(false);
 function zoom(event:MouseEvent<HTMLButtonElement>){
  if(zoomed){setZoomed(false);return;}
  const img=image.current,lens=canvas.current;
  if(!img?.naturalWidth||!lens)return;
  const {naturalWidth:w,naturalHeight:h}=img;
  const rect=img.getBoundingClientRect();
  if(!rect.width||!rect.height)return;
  // The magnifier button and keyboard choose the dot. Else zoom where tapped.
  const tap=event.detail&&event.target===img?{x:event.clientX-rect.left,y:event.clientY-rect.top}:undefined;
  const dot=inspectSky(img,{x:0,y:0,w,h});
  const crop=sightingCrop(w,h,rect.width,rect.height,dot,tap);
  lens.width=Math.round(rect.width*2);lens.height=Math.round(rect.height*2);
  const ctx=lens.getContext('2d');
  if(!ctx)return;
  ctx.drawImage(img,crop.x,crop.y,crop.w,crop.h,0,0,lens.width,lens.height);
  setZoomed(true);
 }
 if(failed)return <p className="missing-photo"><Camera/>Couldn’t open the photo</p>;
 return <button className="snapshot" onClick={zoom} aria-label={zoomed?'Zoom out of my photo':'Zoom in on my photo'}>
  <img ref={image} src={src} alt="My sighting photo" onError={()=>setFailed(true)}/>
  <canvas ref={canvas} hidden={!zoomed} aria-hidden="true"/>
  <span>{zoomed?<><ZoomOut/>Zoom out</>:<><ZoomIn/>Zoom in</>}</span>
 </button>;
}
function PhotoBack({sighting,photo,plane,capturedAt,place,busy,onPast}:Pick<Props,'photo'|'plane'|'capturedAt'|'place'|'busy'|'onPast'>&{sighting?:Sighting}){
 // Always use the individual report here. The album's merged model may span several flights.
 const report=sighting?.aircraft??plane;
 const src=sighting?sighting.photo:photo;
 const label=placeLabel(sighting?sighting.place?.label:place);
 const trip=tripLabel(report.route);
 const time=Date.parse(sighting?.capturedAt??capturedAt??'')/1000;
 const date=new Date(time*1000);
 const track=sighting&&!report.timeUnknown?sightingTrack(sighting.track,time):[];
 const nearest=track.filter(p=>Math.abs(p.time-time)<=30).sort((a,b)=>Math.abs(a.time-time)-Math.abs(b.time-time))[0];
 const fresh=!report.timeUnknown&&report.positionAt!=null&&Math.abs(report.positionAt-time)<=30;
 const note=report.matchNote;
 const possible=note?.flight;
 const why=note&&({motion:'The dot moved like a plane on radar.',direction:possible?'One plane lined up with your photo.':'A plane was flying that way.',
  size:'Its size fits a plane nearby.',shared:'More than one plane fits.',shape:'We used the shape in your photo.'})[note.basis];
 const altitude=possible?.altitude??nearest?.altitude??(fresh?report.altitude:null);
 const speed=possible?.speed??(fresh?report.speed:null);
 const heading=possible?.heading??nearest?.heading??(fresh?report.heading:null);
 const call=flightLabel(possible?possible.callsign:report.callsign);
 const flight=call||(!possible&&tailLabel(report.registration));
 const observations=[
  {icon:Gauge,label:'Speed',value:speed!=null?mph(speed)+' mph':null},
  {icon:Cloud,label:'Altitude',value:altitude!=null?Math.round(altitude).toLocaleString()+' ft':null},
  {icon:Compass,label:'Heading',value:heading!=null?points[Math.round(heading/45)%8]:null},
  {icon:Ticket,label:possible?'Possible flight':call?'Flight':'Tail number',value:flight}
 ].filter(item=>item.value);
 return <>
  {src&&<SightingPhoto src={src}/>}
  <div className="when-where">
   {Number.isFinite(time)&&<div><CalendarDays size={19}/>{report.timeUnknown?'Saved ':''}{date.toLocaleDateString([],{month:'short',day:'numeric',year:'numeric'})} · {date.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})}</div>}
   {label&&<div><MapPin size={19}/>{label}</div>}
  </div>
  {why&&<div className="photo-match"><Eye size={20}/><span>{possible&&<strong>Possible flight</strong>}{why}</span></div>}
  {observations.length>0&&<dl className="report-stats">{observations.map(({icon:Icon,label,value})=><div key={label}><dt><Icon size={16}/>{label}</dt><dd>{value}</dd></div>)}</dl>}
  {trip&&<div className="card-trip">{trip.from}<ArrowRight/>{trip.to}</div>}
  {sighting&&track.length>1&&<button className="jump-sighting" disabled={busy} onClick={()=>onPast({...sighting,track})}>Replay this flight</button>}
 </>;
}

export default function AircraftCard({savedId,plane:rawPlane,onRemove,busy,saved,onSave,onFly,onPast,onFindSky,photo,collected,past=false,capturedAt,place}:Props){
 const plane=cardProfile(rawPlane);
 const trip=tripLabel(plane.route),tail=tailLabel(plane.registration);
 const [back,setBack]=useState(false);
 const [failed,setFailed]=useState('');
 const [index,setIndex]=useState<number|null>(null);
 const paper=useRef<HTMLElement>(null);
 const facts=cardFacts(plane),name=plane.nickname||plane.name;
 const {image:picture,info,example,detail}=fieldGuide(plane,failed);
 const discovery=planeDiscovery(plane);
 const AircraftIcon=discovery.icon==='helicopter'?Helicopter:Plane;
 const history=photo?[]:collected?.history??[];
 const start=history.findIndex(s=>savedId?s.id===savedId:capturedAt?s.capturedAt===capturedAt:!!s.photo);
 const current=index??Math.max(0,start);
 const moment=history[current];
 const radarPick=(moment?.aircraft??plane).radarPick;
 const personal=!!photo||!!moment;
 const tour=example?undefined:photoTour(picture?.image);
 const starterTour=!personal&&collected?.key.startsWith('starter:')?tour:undefined;
 const model=guidePlane(plane.type);
 const h=museumPlane(plane);
 const spotlight=spotlights.get(plane.type||'');
 const friends=heritage.filter(a=>a.type===plane.type);
 const nearby=fields.filter(f=>f.examples.includes(plane.type||'')&&f.id!=='2TX');
 const places=(nearby[0]?.fleet.includes(plane.type||'')?nearby.filter(f=>f.fleet.includes(plane.type||'')):nearby).map(f=>f.town).slice(0,2).join(' and ');
 const local=h?h.story:plane.type==='B25'?'Devil Dog lives in Georgetown. Yellow Rose lives in San Marcos. Both are B-25s!':
  friends.length?'Meet '+friends[0].nickname+' in the '+friends[0].town+' collection.':
  places?(nearby.some(f=>f.id==='HLR')?'Army crews have flown this kind of helicopter at Fort Hood.':
   nearby[0].fleet.includes(plane.type||'')&&nearby[0].id!=='ILE'?'Pilots learn to fly this kind of '+(discovery.icon==='helicopter'?'helicopter':'plane')+' at '+places+'.':
   nearby[0].id==='ILE'?'Skydivers at Skylark Field in Killeen use Skylanes.':
   'This kind of aircraft has flown at '+places+'.'):'';
 const typePhoto=h&&h.registration!=='N9643C'&&!picture?.image.includes('/'+h.registration.toLowerCase()+'.webp');
 const [job,spot,science]=lessonFor(plane,discovery.icon);
 const age=facts.birthYear?new Date().getFullYear()-facts.birthYear:null;
 const engines=plane.engines?.match(/^\d+/)?.[0]||info?.engines;
 const live=!past&&!photo;
 const speed=live&&plane.speed!=null?mph(plane.speed):undefined;
 const altitude=live&&plane.altitude!=null?Math.round(plane.altitude):undefined;
 const dimensions=referenceSize(plane.type);
 const stats=[
  {icon:Gauge,label:speed!=null?'Speed now':info?'Cruise speed':'Top speed',value:speed??info?.mph??facts.topSpeedMph,unit:'mph',tone:'coral'},
  {icon:Cloud,label:altitude!=null?'Altitude now':'Flies up to',value:altitude??info?.feet??facts.ceilingFt,unit:'feet',tone:'sky'},
  {icon:Cake,label:age?'Age':'Seats up to',value:age??info?.seats,unit:age?'years':'',tone:'lavender'},
  {icon:Fan,label:'Engines',value:engines,unit:'',tone:'mint'},
  {icon:Ruler,label:discovery.icon==='helicopter'?'Rotor width':'Wingspan',value:model?Math.round(model.spanFt):dimensions?.[0],unit:'ft',tone:'sky'},
  {icon:Gauge,label:model?.rotors?'Blades per rotor':'Length',value:model?.blades||(model?.lengthFt?Math.round(model.lengthFt):dimensions?.[1]),unit:model?.rotors?'':'ft',tone:'coral'}
 ].filter(s=>s.value!=null).slice(0,4);
 function flip(){
  const el=paper.current;
  if(!el?.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches){setBack(!back);return;}
  if(el.getAnimations().length)return;
  const turn=(deg:number)=>'perspective(950px) rotateY('+deg+'deg)';
  const direction=back?-1:1;
  const out=el.animate({transform:[turn(0),turn(90*direction)]},{duration:145,easing:'ease-in'});
  out.onfinish=()=>{
   setBack(!back);
   el.animate({transform:[turn(-90*direction),turn(0)]},{duration:170,easing:'ease-out'});
  };
 }
 const frontImage=picture?.image?<img src={picture.image} style={picture.sky?{objectFit:'contain',background:picture.sky}:undefined} onError={()=>setFailed(picture.image||'')} alt={example?plane.type==="SST"?"Concorde, a supersonic jet":"Example of this kind of aircraft":name} data-source={picture.imageSource} data-author={picture.imageCredit} data-license={picture.imageLicense}/>:model?<Airframe model={model}/>:<div className="card-plane-shape"><AircraftIcon size={100}/></div>;
 return <div className="card-stage">
  <article ref={paper} className={'sky-card frame-'+discovery.icon+(back?' turned':'')} aria-label={name+' aircraft card'}>
   <div className="sky-card-inner">
    <header className="sky-card-title">
     <div>
      <span className="card-set">{back?name:radarPick?"On my radar":plane.suggested?"Looks like…":discovery.label}</span>
      {!back&&<RarityMark rating={discovery.rarity}/>}
      <h1>{back?(starterTour?"Up close":radarPick?"My radar photo":photo||moment?.photo?"My photo":"My sighting"):name}</h1>
      {!back&&plane.nickname&&<span className="card-set">{plane.name}</span>}
     </div>
     {(personal||starterTour)&&<button className="turn-button" onClick={flip} aria-label={back?'Flip to front':'Flip card'}><RotateCw size={23}/>{back?'Front':photo||moment?.photo?'Photo':'Flip'}</button>}
    </header>
    {back&&starterTour?<PhotoExplorer photo={starterTour} name={name}/>:back&&personal?<>
      {history.length>1&&<div className="sighting-switch">
       <button onClick={()=>setIndex((current+history.length-1)%history.length)} aria-label="Previous sighting"><ChevronLeft/></button>
       <span aria-live="polite">{current+1} of {history.length}</span>
       <button onClick={()=>setIndex((current+1)%history.length)} aria-label="Next sighting"><ChevronRight/></button>
      </div>}
      <PhotoBack key={moment?.id||'draft'} sighting={moment} {...{photo,plane,capturedAt,place,busy,onPast}}/>
    </>:<>
     {personal||starterTour?<button className="card-picture" aria-label={personal?"See my sighting":"See up close"} onClick={flip}>{frontImage}</button>:<div className="card-picture">{frontImage}</div>}
     {typePhoto&&<span className="photo-kind">Photo of this type</span>}
     {onFindSky&&<button className="card-find-sky" onClick={onFindSky} disabled={busy}><Camera size={24}/>Find in sky</button>}
     {stats.length>0&&<div className="card-power-stats">{stats.map(({icon:Icon,label,value,unit,tone})=><div className={'power-stat '+tone} key={label}><Icon size={22}/><span className="stat-words"><small>{label}</small><strong>{value?.toLocaleString()}<span> {unit}</span></strong></span></div>)}</div>}
     {spotlight?<details className="spot-trick"><summary><Eye size={21}/>{spotlight.question}</summary><p>{spotlight.answer}</p></details>:detail&&picture?<div className="find-the-part">
      <span aria-hidden="true"><img src={picture.image} alt="" style={{transform:`translate(-${detail.x}%,-${detail.y}%)`}}/></span>
      <p><strong>{detail.find}</strong> {detail.fact}</p>
     </div>:<p className="card-wow">{model?.clue||facts.fun}</p>}
     {local&&<div className="local-story"><MapPin size={21}/><div><strong>{h?h.town+', Texas':'Texas skies'}</strong><p>{local}</p></div></div>}
     {plane.type==='B25'&&<Mitchells/>}
     {!personal&&trip&&<div className="card-trip"><span>{trip.from}</span><ArrowRight size={19}/><span>{trip.to}</span></div>}
    </>}
    {!saved&&photo&&<button className="collect-card-button" onClick={onSave} disabled={busy}><Camera size={24}/>{radarPick?"Save radar card":"Save photo"}</button>}
    <PartsBoard engines={plane.engines} type={plane.type} name={typePhoto?plane.name:name} heli={discovery.icon==='helicopter'} model={model} photo={starterTour&&model?undefined:tour}/>
    {!back&&<button className="fly-card-button" onClick={onFly} disabled={busy}><span className="pilot-icon"><AircraftIcon size={23}/></span>Fly!<ArrowRight size={23}/></button>}
   </div>
  </article>
  <details className="card-more">
   <summary><BookOpen size={19}/>More about this plane<span>+</span></summary>
   <div className="card-more-body plane-lesson">
    <h2><AircraftIcon/>What does it do?</h2><p>{job}</p>
    <h2><Eye/>How to spot it</h2><p>{model&&model.clue===spot?partLessons(model)[0][1]:spot}</p>
    <h2><Lightbulb/>How it flies</h2><p>{science}</p>
    <dl>
     {model&&<div><dt>{model.rotors?"Rotor width":"Wingspan"}</dt><dd>About {Math.round(model.spanFt)} ft</dd></div>}
     {model&&model.lengthFt>0&&<div><dt>Length</dt><dd>About {Math.round(model.lengthFt)} ft</dd></div>}
     {model&&model.rotors>0&&<div><dt>Main rotors</dt><dd>{model.rotors} · {model.blades} blades each</dd></div>}
     {info&&info.name!==name&&<div><dt>Model</dt><dd>{info.name}</dd></div>}
      {plane.era&&<div><dt>Design</dt><dd>{plane.era}</dd></div>}
     {plane.engines&&<div><dt>Engines</dt><dd>{plane.engines}</dd></div>}
     {tail&&<div><dt>Tail number</dt><dd>{tail}</dd></div>}
    </dl>
   </div>
  </details>
  {back&&moment?.photo&&onRemove&&<ParentTools key={moment.id} sighting={moment} onRemove={onRemove}/>}
 </div>;
}
