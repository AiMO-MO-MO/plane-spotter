import {Armchair,Box,CircleGauge,DoorOpen,PanelsTopLeft,PackageCheck,UsersRound, type LucideIcon} from 'lucide-react';

// Illustrative cutaways, not seat maps of an individual aircraft.
// https://cessna.txtav.com/en/piston/cessna-skyhawk
// https://www.robinsonheli.com/faq  (Raven example, Cadet has two seats)
// https://www.aopa.org/-/media/files/aopa/home/pilot-resources/asi/safety-highlights/cessna152safetyhighlights.pdf
// https://www.nationalmuseum.af.mil/Upcoming/Photos/igphoto/2000549195/
// https://www.army.mil/article/68143/depot_completes_its_500th_engine
type Detail=[string,string,LucideIcon];
type Cabin={kind:'front'|'rows'|'cargo';parts:Detail[]};
const glass:Detail=['Windows','Look to the sides. Which window would you pick to see the ground?',PanelsTopLeft];
const panel:Detail=['Panel','The pilots look here to check their speed and height.',CircleGauge];
const seats:Detail=['Behind','Two more people can sit behind the front pair. Can you count all four seats?',UsersRound];
const cabins=new Map<string,Cabin>([
 ['C172',{kind:'rows',parts:[['Front seats','A student and a teacher can fly this Skyhawk together. They sit side by side.',Armchair],seats,glass,panel]}],
 ['R44',{kind:'rows',parts:[['Front seats','This is a Raven cabin. Two seats in front have a big curved window to look through.',Armchair],seats,glass,panel]}],
 ['C152',{kind:'front',parts:[['Two seats','Just two seats! One for the student and one for the teacher.',Armchair],['Yokes','Two little steering wheels! The teacher can help the student steer.',UsersRound],glass,panel]}],
 ['B25',{kind:'front',parts:[['Pilots','Peek into the front of the B-25. The pilot and copilot sit next to each other.',Armchair],['Yokes','Find the two handles. Either pilot can tip the wings with a yoke.',UsersRound],glass,panel]}],
 ['H47',{kind:'cargo',parts:[
  ['Ramp','Ramp down! One box is in. Tap the next box to slide it aboard.',DoorOpen],
  ['Cargo','Two boxes aboard! Tap a box to fasten the straps.',Box],
  ['Straps','X marks the spot! The straps keep the boxes still. Tap Cockpit to get ready.',PackageCheck],
  ['Cockpit','Ramp shut. Cargo snug. The pilots up front are ready to go!',PanelsTopLeft]
 ]}]
]);
export const cabinFor=(code:string)=>cabins.get(code);

const ink='#183d5c',gold='#ffc549',glaze='#64caf5',cream='#fffef1',blue='#3f88bd';
type Props={code:string;cabin:Cabin;active:number;pick:(n:number)=>void};
export default function CabinArt({code,cabin,active,pick}:Props){
 const rows=cabin.kind==='rows',cargo=cabin.kind==='cargo';
 const tint=(n:number,base=blue)=>active===n?gold:base;
 return <svg viewBox="0 0 340 212" role="img" aria-label={(cargo?'Cargo hold':'Cabin from above')+' · '+cabin.parts[active][0]} className="airframe cabin-art" stroke={ink} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
  <path d="M0 74Q9 56 25 59Q42 30 59 56L70 74ZM274 116Q285 88 302 96Q323 60 340 88V116Z" fill="white" stroke="none"/>
  {cargo?<g>
   <path d="M0 176H340V212H0Z" fill="#91bf93" stroke="none"/>
   <ellipse cx="155" cy="184" rx="128" ry="8" fill="#6ba089" stroke="none"/>
   {[78,229].map((x,i)=><g key={x} transform={'translate('+x+' '+(i?26:48)+')'}>
    <path d="M0 0V45" strokeWidth="8"/><path d="M-73 0H73" strokeWidth="6"/>
    <circle r="5" fill={gold}/><circle cy={i?144:122} r="12" fill={ink}/><circle cy={i?144:122} r="5" fill={cream}/>
   </g>)}
   <path d="M17 136Q18 116 57 90L67 59H84L101 82H181L209 37H243L271 119L249 154H57Q17 152 17 136Z" fill="#528d81"/>
   <g onClick={()=>pick(3)}>
    <path d="M27 123L58 94H92V123Z" fill={tint(3,glaze)}/><path d="M60 94L52 122"/>
    <rect x="12" y="85" width="84" height="66" stroke="none" fill="transparent"/>
   </g>
   <rect x="101" y="93" width="148" height="60" rx="6" fill={ink}/>
   <g onClick={()=>pick(0)}>{active===3?<path d="M248 154L260 100L251 96L240 154Z" fill={cream}/>:<path className={active===0?'ramp-drop':''} d="M248 154L322 178H336L252 146Z" fill={tint(0,cream)}/>}
    <rect x="249" y="122" width="90" height="81" stroke="none" fill="transparent"/></g>
   {active===0&&<path d="M316 105H266L280 91M266 105L280 119" stroke={ink} strokeWidth="6" fill="none"/>}
   {[116,185].map((x,i)=><g key={x} transform={i&&active===0?'translate(95 22)':undefined} className={i&&active===1?'cargo-slide':''} onClick={()=>pick(active===0?1:active===1?2:3)}>
    <rect x={x} y="104" width="52" height="46" rx="4" fill={active===0&&i?gold:tint(1,'#ed9562')}/>
    <path d={'M'+(x+17)+' 104v15h18v-15'} fill={cream}/>
    {active>=2&&<path d={'M'+x+' 104l52 46m0 -46l-52 46'} stroke={tint(2,cream)} strokeWidth="6"/>}
   </g>)}
  </g>:<g>
   <path d="M62 201V70Q62 6 170 6T278 70V201Z" fill={code==='B25'?'#344f69':cream}/>
   <path d="M84 51Q103 16 170 16T256 51L170 42Z" fill={glaze}/>
   <path d="M170 16V43"/>
   <rect x="91" y="58" width="158" height="137" rx="13" fill="#d7e8ef"/>
   <g onClick={()=>pick(3)}>
    <rect x="90" y="50" width="160" height="28" rx="8" fill={tint(3,ink)}/>
    {[116,142,169,196,222].map(x=><g key={x}><circle cx={x} cy="64" r="10" fill={cream}/><path d={'M'+x+' 67l4 -8'}/></g>)}
    <rect x="89" y="26" width="162" height="57" fill="transparent" stroke="none"/>
   </g>
   {[65,252].map(x=><g key={x} onClick={()=>pick(2)}>
    <rect x={x} y="78" width="23" height="105" rx="10" fill={tint(2,glaze)}/>
    <path d={'M'+x+' 134h23'}/>
    <rect x={x-18} y="71" width="52" height="124" fill="transparent" stroke="none"/>
   </g>)}
   {[132,208].map(x=><g key={x}>
    {!rows&&<g onClick={()=>pick(1)}>
     <path d={'M'+x+' 76v34m-21 -17v10q0 7 9 7h24q9 0 9 -7V93'} strokeWidth="11" fill="none"/>
     <path d={'M'+x+' 76v34m-21 -17v10q0 7 9 7h24q9 0 9 -7V93'} stroke={tint(1,glaze)} strokeWidth="5" fill="none"/>
     <rect x={x-34} y="80" width="68" height="40" fill="transparent" stroke="none"/>
    </g>}
    {(rows?[85,140]:[124]).map((y,i)=><g key={y} transform={'translate('+x+' '+y+')'} onClick={()=>pick(i)}>
     <rect x="-27" width="54" height="47" rx="11" fill={tint(i)}/>
     <rect x="-30" y="32" width="60" height="16" rx="6" fill={tint(i,'#6ca4cd')}/>
     <path d="M-21 8L18 26" strokeWidth="5"/><rect x="0" y="11" width="10" height="12" rx="2" transform="rotate(24 5 17)" fill={cream}/>
    </g>)}
   </g>)}
  </g>}
 </svg>;
}
