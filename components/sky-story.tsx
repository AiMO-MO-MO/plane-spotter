import {useState} from 'react';
import {ArrowLeft,ArrowRight,RotateCcw,BookOpen} from 'lucide-react';
import type {GuidePlane} from '../lib/texas-guide';
import type {Story} from '../lib/sky-stories';
import {jetTour} from '../lib/jet-tour';
import {Cabin,Outside,Wings} from './jet-explorer';
import Airframe from './airframe';
import CabinArt,{cabinFor} from './cabin-art';
import {SpecialDrawing} from './special-model';

type Props={story:Story;model?:GuidePlane;code:string};
const ignore=()=>{};
export function StoryScene({story,model,code,page}:Props&{page:number}){
 const [active,,view]=story.scenes[page];
 if(!model)return <SpecialDrawing code={code} n={active} pick={ignore}/>;
 const props={model,active,pick:ignore};
 if(view==='cabin')return <CabinArt code={code} cabin={cabinFor(code)!} active={active} pick={ignore}/>;
 if(!view)return <Airframe {...props}/>;
 return <svg viewBox="0 0 340 212" className="airframe" role="img" aria-label={model.name+' · '+view} stroke="#173e60" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
  {view==='side'?<Outside {...props}/>:view==='row'?<Cabin active={active} row={jetTour(model)!.row} pick={ignore}/>:<Wings {...props}/>}
 </svg>;
}
export default function SkyStory(props:Props){
 const [page,turn]=useState(0);
 const {title,scenes}=props.story;
 const last=page===scenes.length-1;
 const next=()=>turn(last?0:page+1);
 const label=last?'Again':'Next';
 return <section className="sky-story">
  <h3><BookOpen size={22}/>{title}</h3>
  <button className="story-picture" aria-label={last?'Read again':'Next picture'} onClick={next}>
   <StoryScene key={page} {...props} page={page}/>
  </button>
  <p aria-live="polite" aria-atomic="true">{scenes[page][1]}</p>
  <div className="story-controls">
   <button disabled={!page} onClick={()=>turn(page-1)} aria-label="Previous picture"><ArrowLeft/></button>
   <span role="img" aria-label={'Page '+(page+1)+' of '+scenes.length}>
    {scenes.map((_,i)=><i key={i} className={i===page?'here':''}/>)}
   </span>
   <button onClick={next}>{label}{last?<RotateCcw/>:<ArrowRight/>}</button>
  </div>
 </section>;
}
