"use client";
import {useState} from 'react';
import Airframe from './airframe';
import CabinArt,{cabinFor} from './cabin-art';
import Dashboard from './dashboard';
import {FlightPlay} from './flight-play';
import {cockpitLessons} from '../lib/flight-lessons';
import {partLessons} from '../lib/texas-guide';
import {Helicopter,Mountain,Fan,Gamepad2,Gauge,DoorOpen,ArrowLeftRight,Plane,Armchair,PlaneTakeoff,Eye,PanelsTopLeft,CircleDot,Wind,Flag,Footprints,RectangleVertical,Briefcase,MoveHorizontal,ChevronsDown,ArrowUpDown,MoveVertical} from 'lucide-react';
import type {GuidePlane} from '../lib/texas-guide';
import type {jetTour} from '../lib/jet-tour';

type Props={model:GuidePlane;active:number;pick:(n:number)=>void};
const ink='#173e60',white='#fffefa',blue='#2481bb',red='#ed6748',gold='#ffc43d';
const sides=[-1,1];
const keys=[[PanelsTopLeft,CircleDot,Wind,Flag],[Armchair,Footprints,RectangleVertical,Briefcase],[MoveHorizontal,ChevronsDown,ArrowUpDown,MoveVertical]];
const paint=(active:number)=>(id:number,base=white)=>active===id?gold:base;
function Sky(){
 return <g fill="#fff" stroke="none" opacity=".83">
  <path d="M5 50Q7 36 22 37Q41 4 60 30Q77 23 89 44L99 50Z"/>
  <path d="M232 163Q238 147 255 148Q273 112 298 139Q322 134 333 163Z"/>
 </g>;
}

// Side elevation, with the far engine hidden behind the near one.
export function Outside({model:p,active,pick}:Props){
 const fill=paint(active),rear=p.shape==='rear';
 const x=rear?239:121;
 const windows=rear?13:Math.min(21,Math.round(p.lengthFt/8));
 return <>
  <Sky/>
  <path d="M0 179Q73 173 143 179T340 173V214H0Z" fill="#96cdb6" stroke="none"/>
  <path d="M0 184H340V206H0Z" fill="#7792ac" stroke="none"/>
  <path d="M0 198H340" stroke={white} strokeDasharray="27 18" strokeWidth="4"/>
  <ellipse cx="165" cy="185" rx="142" ry="6" fill={ink} opacity=".21" stroke="none"/>
  <g onClick={()=>pick(1)}>
   {[65,180].map((cx,i)=><g key={cx} transform={'translate('+cx+' 171)'}>
    <path d="M-4 -37V5H4V-37M-4 -23H4M-4 -19L-14 -34" fill={fill(1,'#bbd4e8')} strokeWidth={active===1?3:2}/>
    {(i?[-11,11]:[0]).map(dx=><g key={dx}><circle cx={dx} cy="4" r="10" fill={fill(1,ink)}/><circle cx={dx} cy="4" r="4" fill="#cbdde8"/></g>)}
   </g>)}
  </g>
  <path d="M232 108L281 36Q283 33 301 35L304 108Z" fill={blue}/>
  <path d="M267 64L279 46L292 46L282 64Z" fill={white} stroke="none"/>
  <path d="M291 44H302L305 93H281Z" fill={fill(3,red)} onClick={()=>pick(3)}/>
  <path d="M16 124Q16 117 34 110Q46 91 77 91H247Q274 91 320 107Q299 124 238 139H62Q19 139 16 124Z" fill={white}/>
  <path d="M28 131H230L303 115L239 138H65Q38 137 28 131Z" fill={blue} stroke="none"/>
  <path d="M30 112L44 101L63 100L65 112L52 115Z" fill={fill(0,'#27557d')} strokeWidth="2.6"/>
  <path d="M48 102L49 114M57 102L58 113" stroke={white} strokeWidth="1.6"/>
  <rect x="71" y="99" width="13" height="31" rx="4" fill="#d2eff6" strokeWidth="1.6"/>
  {Array.from({length:windows},(_,i)=><rect key={i} x={93+i*(rear?131:155)/(windows-1)} y="104" width="4.8" height="9" rx="2.4" fill={ink} stroke="none"/>)}
  <path d={rear?'M267 39L320 28L329 31L294 43Z':'M265 110L319 86H328L300 110Z'} fill={red}/>
  <path d="M126 126L243 117L252 120L178 137H139Z" fill="#b6d7ec"/>
  <g transform={'translate('+x+' '+(rear?111:142)+')'} onClick={()=>pick(2)}>
   <path d="M22 -7L39 -5L41 6L22 9Z" fill={ink}/>
   <path d="M-18 -16H9L30 -11L30 11L10 16H-18Z" fill={fill(2,red)}/>
   <ellipse cx="-18" cy="0" rx="8.5" ry="16" fill={fill(2,'#cbe8f7')}/>
   <ellipse cx="-18" cy="0" rx="4" ry="11" fill={ink}/>
   <path d="M-6 -9H13" stroke={white} opacity=".7" strokeWidth="3"/>
   {active===2&&<path className="jet-flow" d="M46 -5H75M47 3H87M45 11H64" fill="none" stroke="#b2520c" strokeWidth="3"/>}
  </g>
  <g stroke="none" fill="transparent">
   <rect x="4" y="73" width="90" height="65" onClick={()=>pick(0)}/>
   <rect x="36" y="145" width="55" height="60" onClick={()=>pick(1)}/>
   <rect x="153" y="142" width="62" height="65" onClick={()=>pick(1)}/>
   <rect x={x-33} y={rear?86:116} width="68" height="56" onClick={()=>pick(2)}/>
   <rect x="257" y="16" width="80" height="72" onClick={()=>pick(3)}/>
  </g>
 </>;
}

export function Cabin({row,active,pick}:{row:number[];active:number;pick:Props['pick']}){
 const fill=paint(active);
 const seatW=(240-(row.length-1)*32)/row.reduce((a,b)=>a+b,0);
 let left=50;
 return <>
  <Sky/>
  <path d="M39 186C-9 -27 349 -27 301 186Z" fill="#eef8ff" strokeWidth="4"/>
  <path d="M39 182H301L295 196H45Z" fill="#6589a0"/>
  <path d="M154 34H186" stroke="white" strokeWidth="9"/>
  {sides.map(d=><g key={d} transform={'translate(170 0) scale('+d+' 1)'}>
   <g onClick={()=>pick(2)}>
    <rect x="117" y="89" width="26" height="51" rx="14" fill={fill(2,white)} strokeWidth={active===2?3:2}/>
    <rect x="123" y="97" width="14" height="35" rx="7.5" fill="#58bffc" stroke="none"/>
    <path d="M123 121L137 111V119L123 129Z" fill="white" stroke="none"/>
    <rect x="100" y="86" width="51" height="68" fill="transparent" stroke="none"/>
   </g>
   <g onClick={()=>pick(3)}>
    <path d="M19 49L62 40Q94 47 113 75H31Q18 73 19 49Z" fill={fill(3,'#c0ddec')}/>
    {active===3?<g><rect x="38" y="49" width="42" height="23" rx="5" fill={red}/><path d="M46 49V72M70 49V72M53 49V43H64V49" fill="none"/></g>:<path d="M46 65H64" strokeWidth="4"/>}
    <rect x="10" y="18" width="111" height="67" fill="transparent" stroke="none"/>
   </g>
  </g>)}
  {row.map((count,i)=>{
   const x=left;left+=count*seatW+32;
   return <g key={i} transform={'translate('+x+' 0)'}>
    {Array.from({length:count},(_,n)=><g key={n} transform={'translate('+(seatW*n)+' 0)'} onClick={()=>pick(0)}>
     <rect x={seatW*.34} y="151" width={seatW*.32} height="30" fill="#829fba"/>
     <rect x="1" y="95" width={seatW-2} height="63" rx="7" fill={fill(0,blue)}/>
     <rect x="3" y="98" width={seatW-6} height="14" rx="4" fill={white} opacity=".76" stroke="none"/>
     <rect y="144" width={seatW} height="15" rx="5" fill={fill(0,'#3772a0')}/>
    </g>)}
    {i+1<row.length&&<g transform={'translate('+(count*seatW+16)+' 0)'} onClick={()=>pick(1)}>
     <path d="M-7 116L0 103L7 116H4L12 181H-12L-4 116Z" fill={fill(1,'#a8dbd9')} stroke={active===1?ink:'#75a6ae'}/>
     <rect x="-20" y="84" width="40" height="115" fill="transparent" stroke="none"/>
    </g>}
   </g>;
  })}
 </>;
}

export function Wings({model:p,active,pick}:Props){
 const fill=paint(active),rear=p.shape==='rear',half=94*p.spanFt/p.lengthFt;
 const strut=rear?147:78;
 return <>
  <Sky/>
  <g transform="translate(170 7)">
   {sides.map(d=><g key={d} transform={'scale('+d+' 1)'}>
    <g transform={'translate(0 '+(rear?14:0)+') scale('+(half/100)+' 1)'}>
     <path d="M5 58L100 110V122L48 111L7 104Z" fill={fill(0)} onClick={()=>pick(0)}/>
     <path d="M98 110L106 101L104 119L99 122Z" fill={blue} strokeWidth="1.5"/>
     <path d="M14 92L55 102L54 113L14 106Z" fill={fill(1,'#9dccdf')} onClick={()=>pick(1)}/>
     <path d="M61 103L94 112L94 121L60 114Z" fill={fill(2,red)} onClick={()=>pick(2)}/>
     {active===1&&<path className="jet-flow" d="M36 120V138M28 130L36 138L44 130" fill="none" stroke="#a0500a" strokeWidth="4"/>}
     {active===2&&<path d={d===1?'M79 128V147M70 138L79 147L88 138':'M79 99V80M70 88L79 80L88 88'} fill="none" stroke="#a0500a" strokeWidth="4"/>}
     <g fill="transparent" stroke="none">
      <path d="M9 45L114 92V114L9 89Z" onClick={()=>pick(0)}/>
      <rect x="11" y="92" width="46" height="48" onClick={()=>pick(1)}/>
      <rect x="57" y="102" width="56" height="50" onClick={()=>pick(2)}/>
     </g>
    </g>
    <g transform={'translate('+(rear?21:half*.4)+' '+strut+')'} pointerEvents="none">
     <rect x="-8" y="-17" width="16" height="32" rx="6" fill={blue}/>
     <path d="M-8 -11H8" stroke={white}/>
    </g>
    <path d="M0 148L39 175L39 184L0 175Z" fill="#b9d9ef"/>
    <path d="M6 166L39 177L39 185L6 177Z" fill={fill(3,blue)}/>
    <rect x="0" y="153" width="56" height="48" fill="transparent" stroke="none" onClick={()=>pick(3)}/>
   </g>)}
   <path d="M0 0Q12 4 12 29V133Q12 155 0 192Q-12 155 -12 133V29Q-12 4 0 0Z" fill={white}/>
   <path d="M-8 22Q0 14 8 22L8 28Q0 22 -8 28Z" fill={ink}/>
   <path d="M0 143V188" stroke={red} strokeWidth="5"/>
   <path d="M-9 37V128M9 37V128" stroke={blue} strokeDasharray="3 6"/>
  </g>
 </>;
}

export function AircraftExplorer({model,tour}:{model:GuidePlane;tour?:ReturnType<typeof jetTour>}){
 const [view,change]=useState(0),[active,select]=useState(0),[turn,replay]=useState(0);
 function pick(i:number){
  // The outside ramp opens directly into the loading scene.
  if(model.code==='H47'&&view===0&&i===3){change(1);select(0);}
  else select(i);
  replay(t=>t+1);
 }
 const cabin=cabinFor(model.code),showCabin=cabin&&view===1;
 const views=tour?['Outside','Inside','Wings','Fly']:cabin?['Outside','Cabin','Dials','Fly']:['Outside','Dials','Fly'];
 const flying=view===views.length-1;
 const icons=tour?[PlaneTakeoff,Armchair,Plane,Gamepad2]:[model.rotors?Helicopter:PlaneTakeoff,...(cabin?[cabin.kind==='cargo'?Briefcase:Armchair]:[]),Gauge,Gamepad2];
 const parts=tour?tour.views[view]:showCabin?cabin.parts:view===0?partLessons(model):cockpitLessons(model);
 const symbols=tour?keys[view]:showCabin?cabin.parts.map(p=>p[2]):view===0?
  (model.rotors?[Fan,MoveHorizontal,PanelsTopLeft,model.rotors===2?DoorOpen:ArrowLeftRight]:[model.power==='Jet'?Wind:Fan,MoveHorizontal,Flag,PanelsTopLeft]):
  [Gauge,Mountain,MoveVertical,Footprints];
 const props={model,active,pick};
 return <section className="jet-explorer">
  <div className={'jet-views'+(views.length===4?' four-views':'')} role="group" aria-label="Choose a view">
   {views.map((name,i)=>{const Icon=icons[i];return <button key={name} aria-pressed={i===view} onClick={()=>{change(i);pick(0);}}><Icon size={23}/>{name}</button>;})}
  </div>
  {flying?<FlightPlay model={model}/>:<>
   {tour?<svg viewBox="0 0 340 212" className="airframe" role="img" aria-label={model.name+' · '+views[view]+' · '+parts[active][0]} stroke={ink} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    {view===0?<Outside {...props}/>:view===1?<Cabin row={tour.row} active={active} pick={pick}/>:<Wings {...props}/>}
   </svg>:showCabin?<CabinArt key={turn} code={model.code} cabin={cabin} active={active} pick={pick}/>:view===0?<Airframe key={turn} {...props}/>:<Dashboard {...props}/>}
   <div className="parts-tabs" role="group" aria-label="Explore the parts">
    {parts.map(([name],i)=>{const Icon=symbols[i];return <button key={name} aria-pressed={active===i} onClick={()=>pick(i)}><Icon size={21}/>{view===0&&i===0&&(model.rotors||model.code==='C172'||model.code==='B25')?'Spin '+name.toLowerCase():name}</button>;})}
   </div>
   <p aria-live="polite" aria-atomic="true"><Eye size={23}/>{parts[active][1]}</p>
  </>}
 </section>;
}
