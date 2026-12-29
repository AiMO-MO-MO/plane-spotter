import type {GuidePlane} from '../lib/texas-guide';
import {Fragment} from 'react';

type Props={model:GuidePlane;active?:number;course?:number;pick?:(part:number)=>void};
const sides=[-1,1];
const liveries=['#ea6843','#2883b9','#1b998d','#825eba','#d55165','#27729d'];
// Top-down teaching drawings. Only span:length, layout and counts encode specifications.
// Cockpit, windows, control surfaces and touch areas are oversized for a small screen.
export default function Airframe({model:p,active,pick,course}:Props){
 if(pick&&(p.code==='B25'||p.code==='C172'))return <PropView model={p} active={active} pick={pick}/>;
 const livery=p.code==='B25'?'#254f6e':liveries[Array.from(p.code).reduce((s,c)=>s+c.charCodeAt(0),0)%liveries.length];
 const gold='#ffc13d',ink='#163c59',glass='#28628a',white='#fcfeff';
 const paint=(i:number,base=white)=>active===i?gold:base;
 const isJet=p.power==='Jet',rear=p.shape==='rear',twin=p.shape==='mitchell';
 const high=p.shape==='high'||p.shape==='twinHigh';
 const body=p.shape==='liner'?14:rear?13:twin?15:16;
 const half=108;
 const len=216*p.lengthFt/p.spanFt;
 const nose=-len/2,tail=len/2;
 const wing=nose+len*(rear?.5:twin?.43:isJet?.39:.4);
 const sweep=p.shape==='liner'?48:rear&&!['C25A','C25B','C56X'].includes(p.code)?32:12;
 const mount=p.engines===1?0:rear?26:twin?50:44;
 const engineY=rear?tail-51:p.shape==='vision'?tail-54:p.engines===1?nose+10:wing+(isJet?9:1);
 const wingParts=<g fill={paint(1)}>
  {sides.map(d=><g key={d} transform={'translate(0 '+wing+') scale('+d+' 1)'}>
   <path d={'M0 -15L102 '+(sweep-11)+'Q109 '+(sweep-9)+' 108 '+sweep+'L105 '+(sweep+5)+'L31 22L0 24Z'}/>
   <path d={'M94 '+(sweep-12)+'L105 '+(sweep-10)+'L106 '+(sweep+3)+'L94 '+(sweep+5)+'Z'} fill={paint(1,livery)} stroke="none"/>
   <path d={'M31 16L89 '+(sweep-1)+'M74 '+(sweep*.6+4)+'l-1 6'} stroke={ink} strokeWidth="1.1" opacity=".65" fill="none"/>
  </g>)}
 </g>;
 const plane=<g>
  {!high&&wingParts}
  {rear&&<path d={'M-28 '+(engineY-7)+'h56v14h-56z'} fill={white}/>}
  <path d={'M0 '+nose+'q'+body+' 6 '+body+' 30V'+(tail-57)+'Q'+body+' '+(tail-40)+' 4 '+(tail-4)+'Q0 '+(tail+3)+' -4 '+(tail-4)+'Q-'+body+' '+(tail-40)+' -'+body+' '+(tail-57)+'V'+(nose+30)+'Q-'+body+' '+(nose+6)+' 0 '+nose+'Z'} fill={white}/>
  {sides.map(d=><g key={d} transform={'scale('+d+' 1)'}>
   <path d={'M2 '+(nose+18)+'q10 2 10 10l-10 -4Z'} fill={paint(3,glass)} strokeWidth="1.3"/>
   <path d={'M'+(body-3)+' '+(nose+34)+'V'+(tail-59)} stroke={livery} strokeWidth="3.6" strokeDasharray={isJet?'4 5':'12 8'}/>
  </g>)}
  {high&&wingParts}
  <g transform={'translate(0 '+(tail-16)+')'}>
   {sides.map(d=><g key={d} transform={'scale('+d+' 1)'}>
    <path d={twin?'M0 -9L44 -8V5L0 8Z':p.shape==='vision'?'M1 -7L31 5L36 21L2 7Z':'M0 -15L38 1L39 10L0 7Z'} fill={paint(2,livery)}/>
    {twin&&<rect x="39" y="-15" width="7" height="28" rx="3" fill={paint(2,white)}/>}
   </g>)}
   {!twin&&p.shape!=='vision'&&<path d="M0 -26L4 11L0 16L-4 11Z" fill={paint(2,white)}/>}
  </g>
  {(p.engines===1?[0]:sides).map(d=><g key={d} transform={'translate('+d*mount+' '+engineY+')'}>
   {isJet?<><path d="M-9 -15Q0 -20 9 -15L8 9L5 16H-5L-8 9Z" fill={paint(0,livery)}/><path d="M-8 -12Q0 -16 8 -12" stroke={white} strokeWidth="3"/><path d="M-6 11H6L4 19H-4Z" fill={ink}/></>:<>
    <path d="M-10 -14Q0 -22 10 -14L9 15Q0 35 -9 15Z" fill={paint(0,livery)}/>
    <path d="M-19 -16H19" stroke={ink} strokeWidth="7"/><path d="M-18 -16H18" stroke={paint(0,white)} strokeWidth="3.5"/>
    <circle cy="-16" r="4" fill={paint(0,livery)}/>
   </>}
  </g>)}
  {pick&&<g fill="transparent" stroke="none">
   <path d={'M-105 '+(wing+sweep)+'L0 '+wing+'L105 '+(wing+sweep)} fill="none" stroke="transparent" strokeWidth="52" onClick={()=>pick(1)}/>
   <rect x="-52" y={tail-42} width="104" height="58" onClick={()=>pick(2)}/>
   {(p.engines===1?[0]:sides).map(d=><circle key={d} cx={mount*d} cy={engineY} r="27" onClick={()=>pick(0)}/>)}
   <rect x="-24" y={nose+14} width="48" height="34" onClick={()=>pick(3)}/>
  </g>}
 </g>;
 const tandem=p.rotors===2,r=tandem?65:96;
 const centers=tandem?[-47,47]:[-17];
 const moving=!!pick&&active===0;
 // Top view. https://www.chinook-helicopter.com/standards/areas/aft_xmsn.html
 const heli=<g className={tandem?'tandem-rotors':undefined}>
  {centers.map(y=><circle key={y} cy={y} r={r} stroke={active===1?'#af6712':'#5d94ad'} strokeDasharray="5 5" strokeWidth={active===1?3:1.4} fill={active===1?'#ffcf6666':'#ffffff55'}/>)}
  {!tandem&&<><path d="M-12 5L-4 107H4L12 5Z" fill={paint(3,livery)}/><path d="M-29 78H29L28 87L0 84L-28 87Z" fill={white}/><path d="M-5 94L6 111" strokeWidth="5"/></>}
  <rect x="-25" y={tandem?-75:-70} width="50" height={tandem?150:103} rx="24" fill={paint(tandem?2:-1,white)}/>
  <path d="M-20 -46Q-17 -68 0 -67Q17 -68 20 -46L0 -52Z" fill={paint(2,glass)}/><path d="M0 -66V-51"/>
  {sides.map(d=><Fragment key={d}><rect x={d*19-4} y="-37" width="8" height="44" rx="4" fill={livery}/><path d={'M'+d*19+' -31v32'} stroke={white} strokeDasharray="4 7" strokeWidth="2"/></Fragment>)}
  {centers.map((y,j)=><g key={y} transform={'translate(0 '+y+') rotate('+(24+j*60)+')'}>
   <g className={moving?(j?'spin-back':'spin-front'):undefined}>
   {Array.from({length:p.blades},(_,i)=><g key={i} transform={'rotate('+(360*i/p.blades)+')'}>
    <path d={'M-3 0L-7 -'+r+'H6L3 0Z'} fill={paint(0,'#416887')}/>
    <path d={'M-5 '+(7-r)+'h9'} stroke={white} strokeWidth="4"/>
   </g>)}
   </g><circle r="9" fill={paint(0,livery)}/>
  </g>)}
  {moving&&tandem&&centers.map((y,j)=><g key={j} transform={'translate(0 '+y+') scale(1 '+(j?-1:1)+')'}>
   <path d="M35 -64Q0 -83 -35 -64L-25 -79M-35 -64L-18 -59" stroke="#145371" strokeWidth="5" fill="none"/>
  </g>)}
  {tandem&&<path d="M-16 60H16L19 82H-19Z" fill={paint(3,livery)}/>}
  {active===1&&<path d={'M-'+r+' '+centers[0]+'h'+2*r} stroke="#ac5a08" strokeWidth="4"/>}
  {pick&&<g fill="transparent" stroke="none"><rect x="-120" y="-120" width="240" height="240" onClick={()=>pick(0)}/>
   {centers.map(y=><circle key={y} r={r} cy={y} fill="none" stroke="transparent" strokeWidth="21" onClick={()=>pick(1)}/>)}
   <rect x="-27" y={tandem?48:34} width="54" height="65" onClick={()=>pick(3)}/>
   <rect x="-27" y={tandem?-28:-82} width="54" height="53" onClick={()=>pick(2)}/>
   {centers.map(y=><circle key={y} cy={y} r="18" onClick={()=>pick(0)}/>)}
  </g>}
 </g>;
 const angle=course??(p.rotors?62:len>232?66:39);
 const scale=course!==undefined?(p.rotors ? .89 : Math.min(.93,203/len)):p.rotors ? .94 : Math.min(1.02,287/(len+15),p.shape==='liner' ? .94 : 1.02);
 return <svg className="airframe" viewBox="0 0 340 230" role="img" aria-label={p.name+' from above'} stroke={ink} strokeWidth="2.3" strokeLinejoin="round" strokeLinecap="round">
  <g fill="#fff" stroke="none" opacity=".76">
   <path d="M4 60Q5 44 21 45Q32 15 56 36Q75 30 82 48Q95 46 101 60Z"/>
   <path d="M221 201Q228 182 245 185Q255 151 287 175Q309 171 315 190Q332 188 338 201Z"/>
  </g>
  <g transform="translate(170 115)"><g className={course===undefined?'':'flight-joint'} style={{transform:'rotate('+angle+'deg) scale('+scale+')'}}>{p.rotors?heli:plane}</g></g>
 </svg>;
}

// Use a front view where the lesson asks a child to count individual propeller blades.
function PropView({model:p,active,pick}:Props){
 const twin=p.code==='B25',count=twin?3:2;
 const fill=(i:number,base='#f7fcff')=>active===i?'#ffbf37':base;
 const y=twin?96:68;
 const nacelles=twin?[98,242]:[170];
 return <svg className="airframe" viewBox="0 0 340 230" role="img" aria-label={p.name+' from the front'} stroke="#174361" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round">
  <g stroke="none" fill="white" opacity=".83"><path d="M8 51q7-15 21-13q15-29 36-4q15-4 26 17Z"/><path d="M238 181q5-14 20-12q19-34 40-6q15-4 27 18Z"/></g>
  <ellipse cx="170" cy="205" rx="78" ry="6" fill="#517d9c" opacity=".18" stroke="none"/>
  <path d="M99 58L171 51L241 58V67L170 62L99 67Z" fill={fill(2,'#6295b0')}/>
  {(twin?[108,232]:[170]).map(x=><path key={x} transform={'translate('+x+' 56)'} d="M-10 15L-8 -25Q0 -48 9 -25L12 15Z" fill={fill(2,'#3e799a')}/>)}
  {sides.map(d=><g key={d} transform={'translate(170 '+y+') scale('+d+' 1)'}>
   <path d={twin?'M10 -2L72 -10L156 -8L154 3L70 8L13 20Z':'M0 -8L155 -12L152 0L0 10Z'} fill={fill(1)}/>
   {!twin&&<path d="M110 3L19 80" strokeWidth="4"/>}
  </g>)}
  <ellipse cx="170" cy="114" rx="37" ry="51" fill={twin?'#346589':'white'}/>
  <path d="M140 100L149 77L167 73V96L142 104ZM200 100L191 77L173 73V96L198 104Z" fill={fill(3,"#8cd0ec")}/>
  <path d="M139 130Q170 147 201 130Q167 187 139 130Z" fill={twin?'#7ab0cb':'#de6b52'} stroke="none"/>
  {nacelles.map(x=><g key={x} transform={'translate('+x+' '+(twin?107:123)+')'}>
   {twin&&<circle r="22" fill="#285378"/>}
   <g className={active===0?"spin-front":undefined}>
   {Array.from({length:count},(_,i)=><path key={i} d={twin?'M-4 0Q-11 -44 -1 -44Q9 -44 4 0Z':'M-4 0Q-10 -59 0 -59Q10 -59 4 0Z'} transform={'rotate('+(i*360/count+(twin?17:63))+')'} fill={fill(0)}/>)}
   </g><circle r="9" fill="#183e5e"/>
  </g>)}
  <g stroke="none" fill="transparent">
   <rect x="5" y={y-20} width="330" height="48" onClick={()=>pick?.(1)}/>
   <rect x="75" y="8" width="190" height={twin?62:48} onClick={()=>pick?.(2)}/>
   <rect x="129" y="67" width="82" height="46" onClick={()=>pick?.(3)}/>
   {nacelles.map(x=><circle key={x} cx={x} cy={twin?107:123} r={twin?41:62} onClick={()=>pick?.(0)}/>)}
   {!twin&&<rect x="129" y="67" width="82" height="34" onClick={()=>pick?.(3)}/>}
  </g>
 </svg>;
}
