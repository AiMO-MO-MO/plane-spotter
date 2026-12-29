import {ChevronUp,Route} from 'lucide-react';
import {useEffect,useRef,useState,type PointerEvent} from 'react';
import type {Stick} from '../lib/steering';
import type {ControlKind} from '../lib/control-kind';

const neutral={x:0,y:0};
// Tapping the central emblem isn't steering. Once the stick has moved,
// send a neutral command when it returns so the last turn doesn't stick.
export function padInput(x:number,y:number,engaged:boolean):Stick|null{
 const radius=Math.hypot(x,y);
 if(radius<=.12)return engaged?neutral:null;
 const gain=Math.min(1,(radius-.12)/.88)/radius;
 return {x:x*gain,y:y*gain};
}
const directions=[
 {name:'Up',x:0,y:1},{name:'Right',x:1,y:0},
 {name:'Down',x:0,y:-1},{name:'Left',x:-1,y:0}
];

function Handle({kind,position:{x,y}}:{kind:ControlKind;position:Stick}){
 const yoke=kind==='Yoke',side=kind==='Side yoke',cyclic=kind==='Cyclic';
 const angle=x*(yoke?36:side?42:27);
 return <svg aria-hidden="true" className="control-handle" viewBox="0 0 200 120">
  <defs>
   <linearGradient id="grip" x2="1" y2=".4">
    <stop stopColor="#658ca8"/><stop offset=".36" stopColor="#284b6e"/><stop offset="1" stopColor="#102941"/>
   </linearGradient>
   <linearGradient id="alloy">
    <stop stopColor="#7298b2"/><stop offset=".3" stopColor="#e6f6ff"/><stop offset="1" stopColor="#6888a9"/>
   </linearGradient>
  </defs>
  <g stroke="#0c243e" strokeWidth="3" strokeLinejoin="round">
   <ellipse cx="100" cy={yoke?64:96} rx={yoke?30:39} ry={yoke?29:11} fill="url(#alloy)"/>
   <ellipse cx="100" cy={yoke?64:94} rx="24" ry={yoke?23:9} fill="#152e48"/>
   {yoke?<g transform={'translate(0 '+(-y*17)+') rotate('+angle+' 100 64)'}>
    <path d="M35 51 Q42 81 100 64 Q158 81 165 51" strokeWidth="21" fill="none"/>
    <path d="M35 51 Q42 81 100 64 Q158 81 165 51" stroke="url(#alloy)" strokeWidth="14" fill="none"/>
    {[0,1].map(i=><g key={i} transform={i?'translate(200 0) scale(-1 1)':undefined}>
     <path d="M48 56 Q43 49 45 37 Q59 38 58 27 Q58 18 33 20 Q20 21 22 37 L25 61 Q27 74 41 76 L53 74 Q61 68 48 56Z" fill="url(#grip)"/>
     <path d="M28 44L30 60Q31 67 38 69" stroke="#759ab7" strokeLinecap="round" fill="none"/>
     <rect x="33" y="23" width="18" height="9" rx="4" fill={i?'#f66a48':'#ffc656'}/>
    </g>)}
    <circle cx="100" cy="64" r="24" fill="url(#grip)"/>
    <circle cx="100" cy="64" r="18" stroke="#ffeab0" fill="#ffc74d"/>
    <path d="M98 58 Q100 48 102 58L103 61L113 65V68L102 66V71L106 74H94L98 71V66L87 68V65L97 61Z" stroke="none" fill="#13304b"/>
   </g>:<g transform={'translate(0 '+(-y*12)+') rotate('+angle+' 100 94)'}>
    <path d="M90 96 L90 49 H110V96 Q100 102 90 96Z" fill="url(#alloy)"/>
    <g transform={side?'translate(15 0) rotate(18 100 85)':undefined}>
     {side&&<path d="M85 87H107V97H85Z" fill="url(#alloy)"/>}
     <path d="M88 74 L85 46 Q71 45 77 28 Q80 16 98 17 H113 Q124 17 124 30V38 L115 46 L111 75 Q122 79 116 85H81 Q76 79 88 74Z" fill="url(#grip)"/>
     <path d="M91 49L93 72M83 31Q84 22 98 22" stroke="#84a7bf" fill="none" strokeLinecap="round"/>
     <path d="M99 54L113 52M99 62L112 60M99 70L110 68" strokeLinecap="round"/>
     <circle cx="94" cy="33" r="9" fill={cyclic?'#54dcbc':'#ffcc54'}/>
     <rect x="108" y="23" width="11" height="13" rx="4" fill="#ff6955"/>
     {cyclic&&<path d="M72 37V48H88V38Z" fill="#ffc74d"/>}
    </g>
   </g>}
  </g>
 </svg>;
}

export default function FlightControls({kind,push,release,reset}:{kind:ControlKind;push:(s:Stick)=>void;release:()=>void;reset:()=>void}){
 const pointer=useRef<number|null>(null);
 const engaged=useRef(false);
 const keys=useRef(new Set<string>());
 const [position,setPosition]=useState(neutral);
 const pulse=useRef<ReturnType<typeof setTimeout>|undefined>(undefined);
 const latest=useRef({push,release});latest.current={push,release};
 function command(s:Stick){
  engaged.current=!!(s.x||s.y);
  setPosition(s);
  latest.current.push(s);
 }
 function stop(){
  clearTimeout(pulse.current);pointer.current=null;keys.current.clear();
  engaged.current=false;setPosition(neutral);latest.current.release();
 }
 function move(e:PointerEvent<HTMLDivElement>){
  if(e.pointerId!==pointer.current)return;
  const box=e.currentTarget.getBoundingClientRect();
  const x=(e.clientX-box.left-box.width/2)/Math.min(83,box.width*.38);
  const y=(box.top+box.height/2-e.clientY)/(box.height*.39);
  const input=padInput(x,y,engaged.current);
  if(input)command(input);
 }
 useEffect(()=>{
  function key(e:KeyboardEvent){
   const held=keys.current;
   if(e.type==='keyup'){
    if(!held.delete(e.key))return;
   }else{
    if(pointer.current!=null||e.altKey||e.ctrlKey||e.metaKey||e.target instanceof HTMLInputElement)return;
    if(!directions.some(d=>'Arrow'+d.name===e.key))return;
    e.preventDefault();
    if(e.repeat)return;
    clearTimeout(pulse.current);held.add(e.key);
   }
   if(!held.size)return stop();
   const x=Number(held.has('ArrowRight'))-Number(held.has('ArrowLeft'));
   const y=Number(held.has('ArrowUp'))-Number(held.has('ArrowDown'));
   const n=Math.max(1,Math.hypot(x,y));command({x:x/n,y:y/n});
  }
  window.addEventListener('keydown',key);window.addEventListener('keyup',key);
  window.addEventListener('blur',stop);document.addEventListener('visibilitychange',stop);
  return ()=>{
   clearTimeout(pulse.current);
   window.removeEventListener('keydown',key);window.removeEventListener('keyup',key);
   window.removeEventListener('blur',stop);document.removeEventListener('visibilitychange',stop);
  };
 },[]);
 return <div className="flight-controls" role="group" aria-label="Steer the plane">
  <div className="flight-pad" role="group" aria-label={kind}
   onPointerDown={e=>{
    if(pointer.current!=null||e.button!==0)return;
    clearTimeout(pulse.current);keys.current.clear();pointer.current=e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);move(e);
   }}
   onPointerMove={move}
   onPointerUp={e=>{if(pointer.current===e.pointerId)stop();}}
   onPointerCancel={e=>{if(pointer.current===e.pointerId)stop();}}
   onLostPointerCapture={e=>{if(pointer.current===e.pointerId)stop();}}
   onContextMenu={e=>e.preventDefault()}>
   {directions.map(({name,x,y},i)=><button key={name} aria-label={'Fly '+name.toLowerCase()}
    data-lit={position.x*x+position.y*y>.2}
    onClick={e=>{if(!e.detail){stop();command({x,y});pulse.current=setTimeout(stop,360);}}}>
     <ChevronUp style={{transform:'rotate('+i*90+'deg)'}} size={24} strokeWidth={4}/>
   </button>)}
   <Handle kind={kind} position={position}/>
  </div>
  <div className="flight-rescue"><span>{kind}</span>
   <button className="center-flight" onClick={()=>{stop();reset();}}><Route size={24} strokeWidth={2.5}/>Back on path</button>
  </div>
 </div>;
}
