"use client";
import {useState} from 'react';
import {ArrowLeft,ArrowRight,ArrowUp,ArrowDown,RotateCcw,MoveHorizontal,MoveVertical,RotateCw,Wind,PlaneTakeoff,ChevronsDown,ArrowLeftRight,ArrowUpDown} from 'lucide-react';
import type {GuidePlane} from '../lib/texas-guide';
import {flightLessons,type Motion} from '../lib/flight-lessons';
import Airframe from './airframe';

const ink='#173e60',blue='#2a82b5',orange='#ee7043',gold='#ffc43d',white='#fffefa';
const symbols={roll:RotateCw,pitch:PlaneTakeoff,yaw:ArrowLeftRight,flaps:ChevronsDown,lift:MoveVertical,slide:MoveHorizontal,turn:RotateCw,tilt:ArrowUpDown};
type Art={model:GuidePlane;mode:Motion;v:number};
const sides=[-1,1];

function Rear({model:p,v}:Art){
 const high=p.shape==='high'||p.shape==='twinHigh',jet=p.power==='Jet',twin=p.shape==='mitchell',vee=p.shape==='vision';
 const y=high?-13:6;
 return <g transform="translate(170 106)"><g className="flight-joint" style={{transform:'rotate('+v*26+'deg)'}}>
  {sides.map(d=><g key={d} transform={'translate(0 '+y+') scale('+d+' 1)'}>
   <path d="M8 -5L143 -18L147 -10L12 10Z" fill={white}/>
   <path d="M135 -17L144 -25L147 -10L138 -9Z" fill={orange}/>
   <g transform="translate(84 -7) rotate(-6)">
    <path className="flight-joint" style={{transform:'skewY('+(-d*v*6)+'deg)'}} d="M0 -2H49V6H0Z" fill={gold}/>
    {v!==0&&<path transform={'translate(24 '+(-d*Math.sign(v)*22)+') scale(1 '+(-d*Math.sign(v))+')'} d="M-7 0L0 8L7 0M0 -9V7" stroke="#894709" strokeWidth="3.5" fill="none"/>}
   </g>
   {high&&p.engines===1&&<path d="M13 27L97 -5" strokeWidth="4"/>}
   {p.engines===2&&<g transform={'translate('+(p.shape==='rear'?32:57)+' '+(p.shape==='rear'?-18:jet?13:2)+')'}>
    <circle r={jet?13:10} fill={orange}/>
    {jet?<circle r="8" fill={ink}/>:twin?<g strokeWidth="4"><path d="M0 -22V0L-19 11M0 0L19 11" fill="none"/><circle r="4" fill={white}/></g>:<circle r="20" fill="#ffffff66" strokeDasharray="4 4" strokeWidth="1.5"/>}
   </g>}
  </g>)}
  <ellipse rx="21" ry="26" fill="#fff"/>
  <path d="M-18 7Q0 15 18 7Q0 41 -18 7Z" fill={blue} stroke="none"/>
  {vee?<path d="M0 3L-40 -40L-33 -45L0 -13L33 -45L40 -40Z" fill={blue}/>:<>
   <path d="M-55 -4L0 -9L55 -4V2L0 5L-55 2Z" fill={blue}/>
   {(twin?[-46,46]:[0]).map(x=><path key={x} transform={'translate('+x+' 0)'} d={twin?'M-6 10L-4 -31Q0 -42 4 -31L6 10Z':'M-6 0L-4 -49Q0 -57 4 -49L6 0Z'} fill={orange}/>)}
  </>}
  {vee&&<circle cy="-20" r="10" fill={ink}/>}
  <circle r="5" fill={white}/>
 </g></g>;
}

function Side({model:p,v}:Art){
 const jet=p.power==='Jet',rear=p.shape==='rear',vee=p.shape==='vision',twin=p.shape==='mitchell';
 const high=p.shape==='high'||p.shape==='twinHigh';
 const tTail=rear||['PA44','DA42','PA38','PC12','B350','BE20'].includes(p.code);
 const engineX=rear?-66:vee?-40:p.engines===1?106:23;
 const engineY=rear?-4:vee?-25:jet?21:high?-10:5;
 return <g transform="translate(170 108)"><g className="flight-joint" style={{transform:'rotate('+(-v*17)+'deg)'}}>
  <path d={twin?'M-115 10V-33Q-111 -49 -99 -32L-90 10Z':'M-113 0L-116 -47H-102L-65 0Z'} fill={blue}/>
  <path d="M-118 -3L-8 -19H62Q81 -18 94 -6Q118 0 116 9Q109 20 53 20H8Q-52 18 -118 -3Z" fill={white}/>
  <path d="M64 -15H74L90 -4H63Z" fill="#4f99bb"/>
  <path d="M-51 -4H55" stroke={blue} strokeDasharray={jet?'4 7':'11 6'} strokeWidth="7"/>
  <path d="M-9 14H100L80 19H7Z" fill={orange} stroke="none"/>
  <path transform={'translate(0 '+(high?-15:7)+')'} d="M-41 -1Q-28 -4 36 -5L43 4H-38Z" fill="#accfe4"/>
  <g transform={'translate('+engineX+' '+engineY+')'}>
   <path d="M-22 -7L15 -11L15 11L-22 7Z" fill={orange}/>
   {jet?<ellipse cx="15" rx="4" ry="11" fill={ink}/>:<><path d="M18 -32V32" strokeWidth="5"/><circle cx="18" r="4" fill={white}/></>}
  </g>
  <g transform={'translate(-98 '+(tTail?-43:vee?-21:-5)+')'}>
   <path d="M-3 -5H20L26 2L-3 4Z" fill={white}/>
   <g className="flight-joint" style={{transform:'rotate('+v*27+'deg)'}}><path d="M0 -5L-32 -4V3L0 4Z" fill={gold}/></g>
  </g>
 </g></g>;
}

function Rotorcraft({model:p,mode,v}:Art){
 const tandem=p.rotors===2,skids=['AS50','R44','B06','B407'].includes(p.code);
 const slide=mode==='slide',height=mode==='lift'?v*38:0;
 const tilt=mode==='tilt'?v*11:slide?v*6:0;
 const hubs=tandem?[-55,48]:[0];
 return <>
  <path d="M-250 186L0 177Q31 164 73 177Q136 162 219 181Q280 162 340 177L590 186V212H-250Z" fill="#7cbe97" stroke="none"/>
  <ellipse cx="170" cy="190" rx="103" ry="15" stroke="white" strokeWidth="4" fill="#6390a6"/>
  <path d="M150 183L145 196M190 183L195 196M147 190H193" stroke="white" strokeWidth="4"/>
  <ellipse cx={170+(slide?v*29:0)} cy="190" rx={65-height*.36} ry="6" fill={ink} opacity=".22" stroke="none"/>
  <g transform="translate(170 103)"><g className="flight-joint" style={{transform:'translate('+(slide?v*29:mode==='tilt'?v*20:0)+'px,'+(-height)+'px) rotate('+tilt+'deg)'}}>

   {slide?<g>
    <path d="M0 14V-34M-27 18V37M27 18V37" strokeWidth="6"/>
    <g className="flight-joint" style={{transform:'rotate('+v*6+'deg)'}}>
     {tandem&&<path d="M-91 -47H91" strokeWidth="5"/>}
     <path d="M-110 -32H110" strokeWidth="5"/>
     <circle cy="-32" r="6" fill={gold}/>
    </g>
    <ellipse rx="33" ry="26" cy="6" fill={white}/>
    <path d="M-28 15Q0 -2 28 15Q0 43 -28 15Z" fill={blue}/>
    {tandem?<rect x="-16" y="-11" width="32" height="33" rx="5" fill="#e1f1f6"/>:<path d="M-39 1H39M0 4V-24" stroke={orange} strokeWidth="6"/>}
   </g>:<>
   {!tandem&&<g>
    <path d="M-24 9L-108 -6L-120 -30H-104L-90 -14L-20 -8Z" fill={orange}/>
    <g transform="translate(-106 -10)"><circle r="19" strokeDasharray="3 4" strokeWidth="1" fill="#ffffff61"/><path d="M-12 -13L12 13" strokeWidth="4"/><circle r="4" fill={gold}/></g>
   </g>}
   {hubs.map((x,i)=><g key={x} transform={'translate('+x+' '+(tandem&&!i?-42:-30)+')'}>
    <path d="M-6 25V4H6V25" fill="#698aa7"/>
    <g className="flight-joint" style={{transform:'rotate('+(mode==='tilt'||slide?v*5:0)+'deg)'}}>
     <ellipse rx={tandem?76:111} ry="7" fill="#ffffff9c" strokeDasharray="3 4" strokeWidth="1.5"/>
     <path d={tandem?'M-73 0H73':'M-108 0H108'} strokeWidth="4"/>
     <circle r="5" fill={gold}/>
    </g>
   </g>)}
   {skids?<path d="M-25 20L-32 36M29 20L36 36M-54 36H45Q59 36 62 29" strokeWidth="4.5" fill="none"/>:
    (tandem?[-49,53]:p.code==='A169'?[-19,44]:[-87,25]).map(x=><g key={x}><path d={'M'+x+' '+(x===-87?-3:20)+'V31'} strokeWidth="4"/><circle cx={x} cy="32" r="6" fill={ink}/></g>)}
   <path d={tandem?'M-76 14L-67 -33H-47L-33 -17H37Q64 -20 79 10Q80 27 49 27H-51Z':'M-50 -3Q-33 -18 -13 -18H24Q48 -18 64 5Q72 26 37 26H-10Q-41 21 -50 -3Z'} fill={white}/>
   <path d={tandem?'M44 -12Q61 -12 73 7H43Z':'M22 -12Q41 -13 56 6H22Z'} fill="#6dc2ed"/>
   <path d={tandem?'M-54 0H33':'M-26 0H14'} stroke={blue} strokeWidth="10" strokeDasharray="9 6"/>
   <path d={tandem?'M-62 15H70':'M-27 15H54'} stroke={orange} strokeWidth="6"/>
   </>}
  </g></g>
 </>;
}

function Flap({v}:{v:number}){
 const f=(v+1)/2;
 return <g transform="translate(213 110)">
  <path d="M0 -9Q-163 -70 -181 -4Q-187 25 0 8Z" fill={white}/>
  <path d="M-136 1H-18" stroke="#96bbd1" strokeWidth="4"/>
  <g className="flight-joint" style={{transform:'rotate('+f*34+'deg)'}}>
   <path d="M0 -8Q59 -5 90 7L1 9Q-9 1 0 -8Z" fill={gold}/>
   <circle r="4" fill={ink}/>
   <path d="M11 -22L90 -11M83 -18L92 -11L82 -5" stroke={blue} fill="none" strokeWidth="3"/>
  </g>
  <path d="M-204 -43Q-129 -83 -5 -25M-205 18Q-149 31 -3 23" stroke={blue} strokeWidth="3" fill="none" strokeDasharray="10 6"/>
 </g>;
}

export function DemoArt({model,mode,v}:Art){
 if(mode==='turn'||mode==='yaw')return <Airframe model={model} course={v*39}/>;
 return <svg viewBox="0 0 340 212" className="airframe" role="img" aria-label={model.name+' · '+mode} stroke={ink} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
  <g fill={white} opacity=".8" stroke="none"><path d="M4 49Q6 37 22 37Q36 3 59 28Q77 22 88 49Z"/><path d="M245 49Q254 33 268 34Q285 5 307 29Q323 26 333 49Z"/></g>
  {!model.rotors&&mode!=='flaps'&&<path d="M-250 181L0 175L43 156L78 179L105 171L176 200L255 155L276 170L312 150L340 168L590 181V212H-250Z" fill="#84b7ae" stroke="none"/>}
  {mode==='flaps'?<Flap v={v}/>:model.rotors?<Rotorcraft {...{model,mode,v}}/>:mode==='roll'?<Rear {...{model,mode,v}}/>:<Side {...{model,mode,v}}/>}
 </svg>;
}

export function FlightPlay({model}:Pick<Art,'model'>){
 const options=flightLessons(model);
 const [index,select]=useState(0),[value,move]=useState(0);
 const {mode,hint,effect,word,ends}=options[index];
 const vertical=mode==='pitch'||mode==='lift';
 const Less=vertical?ArrowDown:ArrowLeft,More=vertical?ArrowUp:ArrowRight;
 const home=mode==='flaps'?-1:0;
 return <div className="flight-play">
  <DemoArt {...{model,mode,v:value}}/>
  <div className="parts-tabs" role="group" aria-label="Choose a control">
   {options.map((item,i)=>{const Icon=symbols[item.mode];return <button key={item.mode} aria-pressed={index===i} onClick={()=>{select(i);move(item.mode==='flaps'?-1:0);}}><Icon size={21}/>{item.word}</button>;})}
  </div>
  <div className="stick-row">
   <button onClick={()=>move(-1)}><Less size={21}/>{ends[0]}</button>
   <div><input type="range" aria-label={word} aria-valuetext={value===home?'Start':value<0?ends[0]:ends[1]} min={-1} max={1} step={.05} value={value} onChange={e=>move(Number(e.currentTarget.value))}/>
    <button className="level" onClick={()=>move(home)}><RotateCcw size={16}/>Reset</button>
   </div>
   <button onClick={()=>move(1)}><More size={21}/>{ends[1]}</button>
  </div>
  <p aria-live="polite"><Wind size={22}/>{value===home?hint:effect}</p>
 </div>;
}
