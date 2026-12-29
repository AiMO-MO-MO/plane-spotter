"use client";
import {useRef,useState} from 'react';
import SkyStory from './sky-story';
import {skyStory} from '../lib/sky-stories';
import {BookOpen,ScanSearch,X,Camera,Plane,Helicopter,Ruler} from 'lucide-react';
import {type GuidePlane} from '../lib/texas-guide';
import {referenceSize} from '../lib/reference-size';
import MotorButton,{motorFor} from './motor-button';
import CompareSpan from './compare-span';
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

type Props={engines?:string;type?:string;model?:GuidePlane;photo?:PhotoTour;name:string;heli:boolean};
export default function PartsBoard({engines,type,model,photo,name,heli}:Props){
 const dialog=useRef<HTMLDialogElement>(null);
 const [opened,show]=useState(false);
 const [view,change]=useState<'photo'|'model'|'size'|'story'>('photo');
 const span=model?.spanFt??referenceSize(type)?.[0];
 const motor=motorFor(model,heli,engines);
 const Icon=heli?Helicopter:Plane;
 const special=type&&modelLessons(type)?type:undefined;
 const code=model?.code||special||'';
 const story=opened?skyStory(code,model):undefined;
 if(!model&&!photo&&!special)return null;
 return <>
  <button className="parts-launch" onClick={()=>{change(special||!photo?'model':'photo');show(true);dialog.current?.showModal();}}><ScanSearch size={25}/>Explore parts</button>
  <dialog onClose={()=>show(false)} ref={dialog} className="parts-sheet" aria-label={name+' parts'}>
   <div className="parts-board">
    <header><div><small>{view==='model'&&special==='EC45'?'H145 D3':heli?'Helicopter parts':'Plane parts'}</small><h2>{name}</h2></div>
     {opened&&motor&&<MotorButton key={motor} kind={motor}/>}
     <button aria-label="Back to card" onClick={()=>dialog.current?.close()}><X size={28}/></button>
    </header>
    {opened&&(story||!!span||!!photo&&!!(model||special))&&<div className="part-switch" role="group" aria-label="Choose an activity">
     {photo&&<button aria-pressed={view==='photo'} onClick={()=>change('photo')}><Camera size={21}/>Photo</button>}
     {(model||special)&&<button aria-pressed={view==='model'} onClick={()=>change('model')}><Icon size={22}/>Model</button>}
     {!!span&&<button aria-pressed={view==='size'} onClick={()=>change('size')}><Ruler size={21}/>Size</button>}
     {story&&<button aria-pressed={view==='story'} onClick={()=>change('story')}><BookOpen size={21}/>Story</button>}
    </div>}
    {opened&&(story&&view==='story'?<SkyStory code={code} model={model} story={story}/>:span&&view==='size'?<CompareSpan feet={span} heli={heli}/>:photo&&view==='photo'?<PhotoExplorer photo={photo} name={name}/>:special?<SpecialModel code={special}/>:model?<AircraftExplorer model={model} tour={jetTour(model)}/>:null)}
   </div>
  </dialog>
 </>;
}
