"use client";
import {useRef,useState} from 'react';
import {ScanSearch,X,Camera,Plane,Helicopter} from 'lucide-react';
import {type GuidePlane} from '../lib/texas-guide';
import {jetTour} from '../lib/jet-tour';
import {type PhotoTour} from '../lib/photo-tour';
import SpecialModel,{modelLessons} from './special-model';
import {AircraftExplorer} from './jet-explorer';

export function PhotoExplorer({photo,name}:{photo:PhotoTour;name:string}){
 const [choice,pick]=useState(0);
 const point=photo.spots[choice];
 return <section className="photo-tour">
  <div className="part-scene">
   <img src={photo.src} alt={name}/>
   {photo.spots.map(({x,y,label,part},i)=>
    <button key={part} style={{left:x+'%',top:y+'%'}} tabIndex={-1}
     aria-label={'Zoom in on '+label.toLowerCase()} aria-pressed={choice===i} onClick={()=>pick(i)}>
     <span>{i+1}</span>
    </button>)}
  </div>
  <div className="parts-tabs" role="group" aria-label="Choose a close-up">
   {photo.spots.map(({label,part},i)=><button key={part} aria-pressed={choice===i}
    onClick={()=>pick(i)}><b>{i+1}</b>{label}</button>)}
  </div>
  <div className="part-detail" aria-live="polite" aria-atomic="true">
   <span className="part-lens" aria-hidden="true">
    <img src={photo.src} alt="" style={{transform:`translate(clamp(-93.8%,-${point.x}%,-6.2%),clamp(calc(-100% + 50cqw),-${point.y}%,-50cqw))`}}/>
   </span>
   <p><strong>{point.label}</strong>{point.words}</p>
  </div>
 </section>;
}

type Props={type?:string;model?:GuidePlane;photo?:PhotoTour;name:string;heli:boolean};
export default function PartsBoard({type,model,photo,name,heli}:Props){
 const dialog=useRef<HTMLDialogElement>(null);
 const [opened,show]=useState(false);
 const [diagram,change]=useState(false);
 const Icon=heli?Helicopter:Plane;
 const special=type&&modelLessons(type)?type:undefined;
 if(!model&&!photo&&!special)return null;
 return <>
  <button className="parts-launch" onClick={()=>{change(!!special);show(true);dialog.current?.showModal();}}><ScanSearch size={25}/>Explore parts</button>
  <dialog onClose={()=>show(false)} ref={dialog} className="parts-sheet" aria-label={name+' parts'}>
   <div className="parts-board">
    <header><div><small>{diagram&&special==='EC45'?'H145 D3':heli?'Helicopter parts':'Plane parts'}</small><h2>{name}</h2></div>
     <button aria-label="Back to card" onClick={()=>dialog.current?.close()}><X size={28}/></button>
    </header>
    {opened&&!!(model||special)&&photo&&<div className="part-switch" role="group" aria-label="Explore a photo or model">
     <button aria-pressed={!diagram} onClick={()=>change(false)}><Camera size={21}/>Photo</button>
     <button aria-pressed={diagram} onClick={()=>change(true)}><Icon size={22}/>Model</button>
    </div>}
    {opened&&(photo&&!diagram?<PhotoExplorer photo={photo} name={name}/>:special?<SpecialModel code={special}/>:model?<AircraftExplorer model={model} tour={jetTour(model)}/>:null)}
   </div>
  </dialog>
 </>;
}
