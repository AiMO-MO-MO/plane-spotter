'use client';
import {useState} from 'react';
import {Armchair,Box,ChevronsDown,CircleDot,DoorOpen,Eye,Fan,Flag,Helicopter,MoveVertical,PanelsTopLeft,Truck,Wind,type LucideIcon} from 'lucide-react';

// Representative arrangements. A rescue role does not identify the operator or the job of a sighting.
// airbus.com/en/products-services/commercial-aircraft/passenger-aircraft/a380
// af.mil/About-Us/Fact-Sheets/Display/Article/1555054/c-130-hercules/
// travis.af.mil/Units/Fact-Sheets/Article/1207790/c-5-abc-galaxy-and-c-5m-super-galaxy/
// airbus.com/en/newsroom/stories/2023-09-celebrating-the-1500th-delivery-of-the-h135
// us.airbus.com/sites/g/files/jlcbta141/files/2024-08/ahi_h145d3_sn_21099_sales_brochure_8-6-24.pdf
// bellflight.com/products/bell-429 and helicopters.leonardo.com/en/products/aw139
type Lesson=[string,LucideIcon,string];
const wheel:Lesson=['Wheels',CircleDot,'Watch the wheels come down. They carry the plane as it rolls along the runway.'];
const engines:Lesson=['Engines',Wind,'Two engines hang under each wing. Can you count all four from the front?'];
const cabin:Lesson=['Cabin',Armchair,'The seats are upstairs and downstairs. A staircase joins the two floors!'];
const jobs:Record<string,Lesson[]>={
 A388:[cabin,engines,['Flaps',ChevronsDown,'The flaps slide out behind the wing. They help the plane fly slowly as it comes in to land.'],wheel],
 C130:[['Ramp',DoorOpen,'The back folds down into a ramp. A little truck can drive right inside!'],
 ['Propellers',Fan,'Four spinning propellers pull the plane forward. Count two on each wing.'],
 ['Cargo',Box,'Boxes ride on flat trays. The crew straps them down so they stay put in the air.'],wheel],
 C5:[['Nose door',Truck,'The nose lifts up like a giant lid. A truck can go in here and out the back!'],engines,
 ['High tail',Flag,'Trace a T at the top. The little wing sits high above the back door.'],wheel]
};
const helis=new Map([
 ['EC35','H135'],['EC45','H145 D3'],['B429','Bell 429'],['A139','AW139']
]);
export function modelLessons(code:string):Lesson[]|undefined{
 if(!helis.has(code))return Object.hasOwn(jobs,code)?jobs[code]:undefined;
 const ring=code==='EC35'||code==='EC45';
 const tasks:Lesson[]=[
  ['Rotor',Fan,'The long blades spin like flying wings. They can lift the helicopter straight up!'],
  ['Cabin',PanelsTopLeft,'A flying ambulance has room for a little bed on wheels. Can you see it?'],
  [ring?'Tail fan':'Tail rotor',Helicopter,ring?'The little fan spins inside a ring. It helps turn the nose left and right.':'The little rotor pushes sideways so the helicopter can point its nose.'],
  code==='A139'?['Hoist',MoveVertical,'A rescue crew can lower a cable while the helicopter hovers over the water.']:
  ['Skids',ChevronsDown,'Two long runners hold the helicopter up on the ground. Can you find both?']
 ];
 return tasks;
}
const ink='#153d5e',white='#fffef5',gold='#ffc843',blue='#3c8aca',glass='#81dafa',red='#ea6345';
type Drawing={code:string;n:number;pick:(i:number)=>void};
function Seat({x,y}:{x:number;y:number}){
 return <g transform={'translate('+x+' '+y+')'} strokeWidth="2"><path d="M0 0V-5H8V-14H14V0Z" fill={blue}/><path d="M7 0V4"/></g>;
}
function Wheels({x,y}:{x:number;y:number}){
 return <g transform={'translate('+x+' '+y+')'} fill={ink}>
  <path d="M0 -20V0" strokeWidth="5"/><circle r="9"/><circle fill={gold} r="4" stroke="none"/>
 </g>;
}
function TruckArt({x}:{x:number}){
 return <g transform={'translate('+x+' 168)'} strokeWidth="2.5">
  <path d="M-27 -9V-23H5V-9" fill="#f99b42"/>
  <path d="M-28 0V-11H6V-21H16L26 -10V0Z" fill={gold}/>
  <path d="M10 -10V-17H15L21 -10Z" fill={glass} strokeWidth="1.6"/>
  {[-16,15].map(a=><circle key={a} cx={a} r="6" fill={ink}/>)}
 </g>;
}
function Giant({code,n,pick}:Drawing){
 const bus=code==='A388',galaxy=code==='C5',herc=code==='C130';
 const color=bus?blue:galaxy?'#6680b0':'#479f91';
 if(n===1)return <g>
  {[-1,1].map(side=><g key={side} transform={'translate(200 124) scale('+side+' 1)'}>
   <path d="M0 -18L71 -37L75 -30L0 -7" fill={color}/>
   <path d={bus?'M0 12L181 -9L175 3L0 34':'M0 -30L178 -34L176 -25L0 -11'} fill={white}/>
   {[72,137].map((a,i)=><g key={a} transform={'translate('+a+' '+(bus?33-i*10:-6-i*3)+')'}>
    <path d="M0 -19V0" strokeWidth="7"/>
    <circle r={herc?12:19} fill={gold}/><circle r={herc?7:14} fill={ink}/>
    <g className="model-spin">
     {Array.from({length:herc?4:8},(_,j)=><path key={j} transform={'rotate('+j*(herc?90:45)+')'}
      d={herc?'M-3 0L-4 -24Q0 -31 4 -24L3 0Z':'M0 0L-3 -12L2 -12Z'} strokeWidth={herc?2:0} fill={herc?gold:glass}/>)}
    </g>
    <circle r="4" fill={white}/>
   </g>)}
  </g>)}
  <path d="M193 100L194 32H206L207 100" fill={color}/>
  {galaxy&&<path d="M144 30H256L247 39H153Z" fill={white}/>}
  <ellipse cx="200" cy="124" rx="39" ry={bus?52:40} fill={white}/>
  <path d="M171 115Q200 94 229 115L224 126Q200 114 176 126Z" fill={glass}/>
  <path d="M200 105V120"/>
 </g>;
 const loading=n===0&&!bus;
 return <g>
  <ellipse cx="198" cy="193" rx="156" ry="7" stroke="none" fill="#315874" opacity=".25"/>
  <g onClick={()=>pick(galaxy?2:1)}>
   <path d="M275 112L323 35L346 34L336 115Z" fill={galaxy&&n===2?gold:color}/>
   <path d={galaxy?'M286 30H370L348 42H299Z':'M276 100L373 79L360 94L292 112Z'} fill={galaxy&&n===2?gold:white}/>
  </g>
  <g onClick={()=>pick(3)} className={n===3?'model-drop':''}>
   {(n===3||loading)&&[99,197,217,...(galaxy?[237]:[])].map(x=><Wheels key={x} x={x} y={181}/>)}
  </g>
  <path d="M68 108Q83 84 121 84H261L343 106L327 124L264 163H85Q36 163 33 134Q31 117 68 108Z" fill={white}/>
  <path d="M39 139Q48 162 87 162H262L305 137L242 144H41Z" fill={color} stroke="none"/>
  <path d="M63 112L78 100H99V112Z" fill={glass}/>
  <path d="M82 101L80 112" strokeWidth="2"/>
  {bus&&<g onClick={()=>pick(0)}>
   {[102,128].map(y=><g key={y}>
    {Array.from({length:14},(_,j)=><rect key={j} x={110+j*11} y={y} width="5" height="8" rx="2" fill={ink} stroke="none"/>)}
   </g>)}
   {n===0&&<g>
    <rect x="104" y="89" width="160" height="63" rx="9" fill="#fff0b9"/>
    <path d="M104 120H212M247 120H264"/>
    {[115,145].map(y=>[115,140,165,190,243].map(x=><Seat key={x+'-'+y} x={x} y={y}/>))}
    <path d="M211 148h6v-6h6v-6h6v-6h6v-6h6v-6" fill="none" stroke="#bf5e26" strokeWidth="4"/>
   </g>}
  </g>}
  {galaxy&&loading&&<g>
   <path d="M30 113L86 106L88 161L26 161Z" stroke="none" fill="#bfeaff"/>
   <path d="M84 111H182V162H84Z" fill="#456587"/>
   <g className="model-nose"><path d="M85 110Q20 119 35 145L85 159Z" fill={gold}/></g>
   <path d="M85 160L10 188H42L114 161Z" fill={gold}/>
   <g className="truck-front"><TruckArt x={54}/></g>
  </g>}
  {herc&&loading&&<g>
   <path d="M243 122H303L303 140L260 162H243Z" fill="#456587"/>
   <path d="M255 161L333 190H368L282 150Z" fill={gold}/>
   <g className="truck-back"><g transform="translate(610 0) scale(-1 1)"><TruckArt x={305}/></g></g>
  </g>}
  {herc&&n===2&&<g onClick={()=>pick(2)}>
   <rect x="105" y="107" width="167" height="48" rx="6" fill="#405c79"/>
   {[119,167,215].map(x=><g key={x} transform={'translate('+x+' 116)'}>
    <rect width="38" height="33" fill={gold}/><path d="M0 0L38 33M38 0L0 33" strokeWidth="2"/>
   </g>)}
  </g>}
  {!(bus&&n===0||herc&&n===2)&&<g onClick={()=>pick(bus?2:1)}>
   <path d={bus?'M144 134L274 164L302 158L213 125Z':'M126 93L210 61L251 67L181 106Z'} fill={white}/>
   {!bus&&[137,177].map(x=><g key={x} transform={'translate('+x+' 100)'}>
    <rect x="-10" width="36" height="19" rx="8" fill={color}/>
    {herc?<path d="M-10 -11V29" strokeWidth="4"/>:<ellipse cx="-6" cy="9" rx="5" ry="8" fill={ink}/>}
   </g>)}
   {bus&&<><path d="M207 124L292 155L283 161L203 138Z" fill={n===2?gold:blue} className={n===2?'model-flap':''}/>
    <rect x="130" y="137" width="43" height="24" rx="9" fill={blue}/></>}
  </g>}
 </g>;
}

function Rescue({code,n,pick}:Drawing){
 const ring=code==='EC35'||code==='EC45',winch=code==='A139';
 const accent=code==='EC35'?'#edb336':code==='B429'?blue:red;
 const skids=n===3&&!winch;
 return <g transform={n===3&&winch?'translate(0 -13)':undefined}>
  <path d="M192 123L315 109L343 73H365L356 121L335 133L198 152Z" fill={accent}/>
  <g onClick={()=>pick(2)} transform="translate(342 112)">
   {ring&&<circle r="25" fill={n===2?gold:white}/>}
   <g className={n===2?'model-spin':''}>
    {Array.from({length:ring?10:4},(_,i)=><path key={i} transform={'rotate('+i*(ring?36:90)+')'} d={ring?'M-1 0L-3 -19H3L2 0Z':'M-3 0L-5 -31H3L3 0Z'} strokeWidth="1.7" fill={n===2?gold:ink}/>)}
   </g><circle r="5" fill={white}/>
  </g>
  <g onClick={()=>pick(0)}>
   <path d="M153 86V48H166V86Z" fill="#6591a3"/>
   <path className={n===0?'rotor-sweep':''} d="M13 47L155 42L303 49L163 54Z" fill={n===0?gold:ink}/>
   <ellipse cx="160" cy="48" rx="9" ry="6" fill={accent}/>
  </g>
  <g onClick={()=>pick(3)}>
   {winch?<><Wheels x={91} y={185}/><Wheels x={175} y={185}/></>:
    [0,15].map((dx,i)=><path key={dx} d="M82 158L99 190M184 155L198 190M56 181Q65 193 81 191H224" fill="none" strokeWidth="7" stroke={skids?i?'#fbcb46':'#bc6e20':i?ink:'#547b8e'} transform={'translate('+dx+' '+(i?1:-10)+')'}/>)}
  </g>
  <path d="M97 99L118 68H196L229 88L241 131Q235 166 202 172H87Q13 171 41 127Q64 93 97 99Z" fill={white}/>
  <path d="M45 144Q28 157 90 166H197Q226 164 231 136L190 151Z" fill={accent} stroke="none"/>
  <path d="M41 138Q54 105 96 103L80 138ZM105 102H128V138H89Z" fill={glass}/>
  <path d="M131 81H187M118 89H212" strokeWidth="4"/>
  <g onClick={()=>pick(1)}>
   <rect x="138" y="100" width="77" height="57" rx="8" fill={n===1?'#325375':white}/>
   {n===1?<g>
    <path d="M145 137H208M149 140L155 147H199L206 139" fill={gold}/>
    <circle cx="154" cy="127" r="7" fill="#f9c58f"/><path d="M161 134V123L200 127L205 134Z" fill="#8bd8bc"/>
    <circle cx="158" cy="150" r="3" fill="white"/><circle cx="198" cy="150" r="3" fill="white"/>
   </g>:<><rect x="144" y="106" width="29" height="25" rx="5" fill={glass}/><rect x="180" y="106" width="29" height="25" rx="5" fill={glass}/><path d="M149 142H160"/></>}
  </g>
  {winch&&n===3&&<g>
   <rect x="184" y="91" width="32" height="14" rx="6" fill={gold}/>
   <g className="model-lower"><path d="M200 105V209"/><path d="M200 209q14 10 0 17q-8 3-9 -6" stroke="#a75529" strokeWidth="5" fill="none"/></g>
  </g>}
 </g>;
}
export default function SpecialModel({code}:{code:string}){
 const [n,select]=useState(0);
 const [turn,restart]=useState(0);
 function pick(i:number){select(i);restart(t=>t+1);}
 const lessons=modelLessons(code)!;
 return <section className="special-model jet-explorer">
  <SpecialDrawing key={turn} code={code} n={n} pick={pick}/>
  <div className="parts-tabs" role="group" aria-label="Explore the parts">
   {lessons.map(([name,Icon],i)=><button key={name} aria-pressed={n===i} onClick={()=>pick(i)}><Icon size={22}/>{name}</button>)}
  </div>
  <p aria-live="polite" aria-atomic="true"><Eye size={22}/><span>{lessons[n][2]}</span></p>
 </section>;
}

export function SpecialDrawing({code,n,pick}:Drawing){
 const heli=helis.get(code),lessons=modelLessons(code)!;
 const props={code,n,pick};
 return <svg viewBox="0 0 400 235" className="airframe" role="img" aria-label={(heli||code)+' · '+lessons[n][0]} stroke={ink} strokeLinejoin="round" strokeLinecap="round" strokeWidth="3">
   <g stroke="none">
    <path d="M8 68Q10 55 25 55Q37 28 60 49Q83 45 89 68ZM276 93Q280 74 301 77Q319 44 341 70Q374 66 375 93Z" fill="white"/>
    <path d="M0 178Q57 134 118 174T251 170T400 164V235H0" fill="#72bea1"/>
    <path d="M0 187H400V235H0" fill={code==='A139'?'#58b2df':'#7897ae'}/>
    <path d="M0 211H400" stroke="white" strokeDasharray={code==='A139'?'19 43':'37 28'} strokeWidth="5"/>
   </g>
   {heli?<Rescue {...props}/>:<Giant {...props}/>}
  </svg>;
}
