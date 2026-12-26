import type {GuidePlane} from '../lib/texas-guide';
const ink='#163c59',gold='#ffc440';
export default function Dashboard({model,active,pick}:{model:GuidePlane;active:number;pick:(n:number)=>void}){
 const heli=model.rotors>0;
 return <svg viewBox="0 0 340 212" className="airframe" role="img" aria-label={heli?'Helicopter pilot’s view':'Pilot’s view'} stroke={ink} strokeWidth="2.25" strokeLinejoin="round" strokeLinecap="round">
  <g stroke="none">
   <path fill="#fff" d="M13 39Q17 25 33 28Q48 3 66 21Q85 15 94 39ZM242 25Q252 8 263 13Q283 -4 300 12Q314 8 320 25Z"/>
   <path fill="#7cb8b2" d="M0 67L53 40L90 60L121 41L176 69L221 49L243 59L291 36L340 64V90H0Z"/>
   <path fill="#97ca87" d="M0 60Q105 53 170 65Q252 53 340 67V102H0Z"/>
   {heli?<><ellipse cx="170" cy="71" rx="52" ry="10" fill="#698ca2" stroke="#fff" strokeWidth="3"/><path d="M158 66L154 76M182 66L186 76M156 71H184" stroke="white" strokeWidth="4"/></>:
    <><path d="M160 53H180L245 89H95Z" fill="#698ca2" stroke="white"/><path d="M170 56V83" stroke="white" strokeDasharray="3 5" strokeWidth="3"/></>}
   <path d="M-200 0H23L55 94H-200ZM540 0H317L285 94H540Z" fill="#315475"/>
  </g>
  <path d="M-200 101H0Q13 80 78 81H262Q324 80 340 101H540V212H-200Z" fill="#355c7c" strokeWidth="4"/>
  <path d="M-200 174H540V212H-200Z" fill={ink} stroke="none"/>
  {[68,170,272].map((x,i)=><g key={i} transform={'translate('+x+' 128)'} onClick={()=>pick(i)}>
   <circle r="44" fill={active===i?gold:'#839fb4'}/><circle r="36" fill="#12354f"/>
   {i===1?<><path d="M-34 0A34 34 0 0 1 34 0Z" fill="#60cfff" stroke="none"/><path d="M-34 0A34 34 0 0 0 34 0Z" fill="#bf7954" stroke="none"/>
    <path d="M-33 0H33M-8 -10H8M-4 10H4" stroke="white" strokeWidth="2"/>
    <path d="M-26 0H-10L0 7L10 0H26" fill="none" stroke={ink} strokeWidth="7"/>
    <path d="M-26 0H-10L0 7L10 0H26" fill="none" stroke={gold} strokeWidth="3"/>
   </>:<>
    {Array.from({length:13},(_,j)=><path key={j} transform={'rotate('+(j*24-144)+')'} d={j%2?'M0 -30V-27':'M0 -30V-24'} stroke="#f5fbff" strokeWidth="2"/> )}
    <path d={i?'M0 -22L4 3H-4Z':'M21 -11L2 4L-3 -3Z'} fill={gold} stroke="none"/>
    {i===2&&<path d="M0 0L-11 7" stroke="white" strokeWidth="4"/>}
    <circle r="4" fill="#ff815e" strokeWidth="1"/>
    <text textAnchor="middle" y="20" fontSize="12" fill="white" stroke="none" fontWeight="bold">{i?'ALT':'AIR'}</text>
   </>}
   <circle r="49" fill="transparent" stroke="none"/>
  </g>)}
  <g onClick={()=>pick(3)}>
   {[110,230].map(x=><g key={x} transform={'translate('+x+' 191)'}>
    <path d="M0 6V24" stroke="#b7d4e7" strokeWidth="10"/>
    <rect x="-30" y="-13" width="60" height="25" rx="6" fill={active===3?gold:'#a9c5d8'}/>
    <path d="M-19 -4H19M-19 3H19" strokeWidth="3"/>
   </g>)}
   <rect y="166" width="340" height="46" stroke="none" fill="transparent"/>
  </g>
 </svg>;
}
