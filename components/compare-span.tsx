import {useState} from 'react';
import {BusFront,CarFront,Eye,Plane,Star} from 'lucide-react';
import {guidePlane} from '../lib/texas-guide';

// Illustrative vehicles of fixed lengths. Both rows use the same pixels per foot.
// Rotor span means one disk's diameter, not helicopter length or both disks combined.
export function compareSpan(feet:number,bus:boolean){
 const length=bus?30:15;
 const count=Math.max(1,Math.round(feet/length));
 const scale=300/Math.max(feet,count*length);
 const noun=bus?count===1?'bus':'buses':count===1?'car':'cars';
 return {count,width:feet*scale,vehicle:length*scale,noun,length};
}

function Vehicle({bus}:{bus:boolean}){
 return <g strokeWidth="1.7" strokeLinejoin="round">
  {bus?<g>
   <path d="M1 27V9Q1 4 6 4H65Q72 4 73 17H78V27Z" fill="#ffbf37"/>
   {[6,16,26,36,46,59].map(x=><rect key={x} x={x} y="9" width="7" height="8" rx="1.5" fill="white" strokeWidth="1.2"/>)}
   <path d="M4 21H55" strokeWidth="2.5"/>
  </g>:<g>
   <path d="M1 27L4 15L13 13L22 3H47L61 13L75 16L79 27Z" fill="#ed7846"/>
   <path d="M18 14L24 6H46L55 14ZM36 6V14" fill="white"/>
  </g>}
  {[16,63].map(x=><circle key={x} cx={x} cy="27" r="5" fill="#263f62"/>)}
 </g>;
}

// Use the same scale for both rows. Keep the rotor comparison to a single disk.
export function spanPair(feet:number){
 const example=guidePlane(feet<70?'B738':'C172')!;
 const scale=300/Math.max(feet,example.spanFt);
 return {example,width:feet*scale,other:example.spanFt*scale,winner:feet>example.spanFt?0:1};
}
export function WidthQuiz({feet,heli}:{feet:number;heli:boolean}){
 const [guess,pick]=useState<number>();
 const {example,width,other,winner}=spanPair(feet);
 const name=example.code==='C172'?'Skyhawk':'737';
 const labels=[heli?'One rotor':'My wings',name+' wings'];
 const correct=guess===winner;
 return <div className="width-quiz">
  <strong>Which is wider?</strong>
  {[width,other].map((size,i)=>{
   const rotor=heli&&i===0;
   return <button key={i} aria-pressed={guess===i} onClick={()=>pick(i)}>
    <span>{labels[i]}{guess!==undefined&&' · '+Math.round(i?example.spanFt:feet)+' ft'}{correct&&winner===i&&<Star size={21} fill="#ffbe3f"/>}</span>
    <svg viewBox="0 0 320 68" aria-hidden="true" stroke="#183d5c" strokeWidth="2.2" strokeLinejoin="round" fill={i?'#ffac48':'#3c91d3'}>
     <path d="M10 35H310" stroke="#82b4cf" strokeDasharray="2 8"/>
     <g transform={'translate(160 35) scale('+size/300+' '+Math.min(1,size/130)+')'}>
      {rotor?<g>
       <path d="M-150 -26H150M0 -26V-9" strokeWidth="7"/>
       <path d="M-147 -26H147" stroke="orange" strokeWidth="3"/>
       <rect x="-25" y="-13" width="50" height="40" rx="19"/>
       <path d="M-18 7Q-16 -17 0 -4Q16 -17 18 7Z" fill="white"/>
      </g>:<g>
       <path d="M-5 -7L-4 -27H4L5 -7M-46 -17L0 -14L46 -17L41 -11H-41Z"/>
       <path d="M-150 -11L0 2L150 -11L146 -2L0 16L-146 -2Z" fill="#fffcf6"/>
       <circle r="24"/>
       <path d="M-17 -8Q0 -20 17 -8L14 0Q0 -9 -14 0Z" fill="white"/>
      </g>}
     </g>
    </svg>
   </button>;
  })}
  <p aria-live="polite"><Eye size={22}/>{correct?(winner?'The '+name+' wins!':'You found the wider one!')+' Trace it from end to end.':guess===undefined?'Tap the longer picture.':'Look at the ends. Try the one that reaches farther!'}</p>
 </div>;
}

export default function CompareSpan({feet,heli}:{feet:number;heli:boolean}){
 const [quiz,play]=useState(false);
 const [bus,choose]=useState(feet>=30);
 const {count,width,vehicle,noun,length}=compareSpan(feet,bus);
 const feature=heli?'One spinning rotor':'These wings';
 const gap=feet-count*length;
 const fit=Math.abs(gap)<1?'about as wide as':gap>0?'wider than':'a bit shorter than';
 const label=feature+' '+(heli?'is':'are')+' '+fit+' '+count+' '+noun+(count>1?' end to end':'')+'!';
 return <section className="span-game">
  {quiz?<WidthQuiz feet={feet} heli={heli}/>:<svg viewBox="0 0 340 247" role="img" aria-label={feature+' · about '+Math.round(feet)+' feet across'} stroke="#143e63" strokeWidth="2.6" strokeLinecap="round">
   <path d="M0 151H340V247H0Z" fill="#d1e5cb" stroke="none"/>
   <path d="M0 221H340V247H0Z" fill="#7398aa" stroke="none"/>
   <path d="M0 236H340" stroke="white" strokeDasharray="22 16" strokeWidth="4"/>
   <path d="M15 103Q22 87 36 89Q52 65 66 86Q83 85 88 103ZM265 117Q279 96 292 98Q314 68 336 117Z" fill="white" stroke="none"/>
   <g transform="translate(20 0)">
    <path d={'M0 36V222M'+width+' 36V222'} strokeDasharray="5 6" strokeWidth="1.5" opacity=".72"/>
    <path d={'M0 26H'+width+'m-9 -7l9 7-9 7M9 19L0 26L9 33'}/>
    <g transform={'translate('+width/2+' 26)'}>
     <rect x="-49" y="-18" width="98" height="36" rx="18" fill="#153e62" stroke="none"/>
     <text y="7" fill="white" stroke="none" textAnchor="middle" fontSize="21" fontWeight="600">{Math.round(feet)} ft</text>
    </g>
    <g transform={'scale('+width/300+' 1)'}>
     {heli?<g>
      <path d="M150 64V94M0 64H300" strokeWidth="7" strokeLinecap="butt"/>
      <path d="M2 64H298" stroke="#ffba3e" strokeWidth="3"/>
      <circle cx="150" cy="64" r="8" fill="#fe9b48"/>
      <path d="M131 108L124 140M169 108L176 140M113 140H186" strokeWidth="5"/>
      <rect x="116" y="79" width="68" height="51" rx="24" fill="#fa8555"/>
      <path d="M124 108Q124 84 150 84T176 108ZM150 86V108" fill="white"/>
     </g>:<g>
      <path d="M150 101V57" strokeWidth="9"/>
      <path d="M99 77L150 87L201 77L188 90H112Z" fill="#3681bc"/>
      <path d="M0 84L150 104L300 84L294 94L150 120L6 94Z" fill="#fff" strokeLinejoin="round"/>
      <circle cx="150" cy="101" r="31" fill="#fff"/>
      <path d="M128 97Q150 77 172 97V105Q150 92 128 105ZM150 88V98" fill="#68cdf7"/>
      <path d="M124 114Q150 126 176 114Q150 149 124 114" fill="#3b8ec3" stroke="none"/>
     </g>}
    </g>
    {Array.from({length:count},(_,i)=><g key={i} transform={'translate('+i*vehicle+' 221) scale('+vehicle/80+' '+Math.min(vehicle/80,1.9)+') translate(0 -32)'}>
     <Vehicle bus={bus}/>
    </g>)}
   </g>
  </svg>}
  <div className="parts-tabs" role="group" aria-label="Compare with">
   <button aria-pressed={!quiz&&bus} onClick={()=>{play(false);choose(true);}}><BusFront size={24}/>Bus</button>
   <button aria-pressed={!quiz&&!bus} onClick={()=>{play(false);choose(false);}}><CarFront size={24}/>Car</button>
   <button aria-pressed={quiz} onClick={()=>play(true)}><Plane size={24}/>Quiz</button>
  </div>
  {!quiz&&<p aria-live="polite" aria-atomic="true"><Eye size={22}/><span>{label} Each {bus?'bus':'car'} is {length} feet long.</span></p>}
 </section>;
}
