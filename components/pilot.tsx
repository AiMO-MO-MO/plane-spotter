import {skin,hair,colors} from '../lib/gifts';

// The same vector portrait goes on the pass, the home screen and the cockpit.
export default function Pilot({code}:{code:string}){
 const [s,h,style,c,g]=code.split('').map(Number),face=skin[s],locks=hair[h],uniform=colors[c];
 const ink='#152e4d',gold='#ffca48';
 return <svg width="240" height="190" viewBox="0 0 240 190" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" className="pilot-badge">
  <g stroke={ink} strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
   <circle cx="120" cy="98" r="83" fill="#fff7dd"/>
   <circle cx="120" cy="98" r="75" fill="#9de1fa" stroke="#f8be40"/>
   <path fill="white" stroke="none" d="M40 98q0-13 12-13 11-24 28-2 14 0 14 15zm106-15q0-11 13-13 13-24 28 0 13 0 14 13z"/>
   {[0,1].map(i=><g key={i} transform={i?'translate(240) scale(-1 1)':''}>
    <path fill={gold} d="M88 127H5q8 17 26 17h48-54q7 14 23 14h34-38q9 13 37 13l18-20z"/>
    {style===2&&<path fill={locks} d="M84 105c-30-6-25 29-42 27 24 23 43 10 47-15z"/>}
   </g>)}
   <path d="M66 162Q73 132 120 132T174 162Q120 201 66 162" fill={uniform}/>
   <path d="M96 139l24 37 24-37" fill="white"/><path d="M116 148h8l2 16-6 12-6-12z" fill={gold} strokeWidth="2"/>
   <path d="M68 95Q55 38 118 36T172 95" fill={locks}/>
   <path fill={face} d="M74 86C52 77 51 114 73 113Q80 144 120 144T167 113C189 114 188 77 166 86L161 56H79Z"/>
   {style===0?<path d="M68 97Q69 70 76 59H161L172 95Q150 80 146 66 128 84 98 84L107 73Q92 83 68 97" fill={locks}/>:style===1?
    <path d="M70 97Q49 70 79 55H161Q190 68 170 96L155 80Q143 88 130 76Q115 89 105 77Q92 90 81 83Z" fill={locks}/>:
    <path d={style===2?'M69 96L74 58H164L171 96Q137 85 120 68Q100 88 69 96':'M70 91L74 58H166L170 91L154 71H86Z'} fill={locks}/>}
   <path d="M69 57Q43 32 81 23Q120 1 159 23Q197 32 171 57Z" fill={uniform}/>
   <path d="M67 50Q120 31 173 50V62Q120 49 67 62Z" fill={gold}/>
   <path d="M67 61Q120 45 173 61 162 78 120 69 78 78 67 61Z" fill={ink}/>
   <path d="M120 20l6 10 17-2-9 12-14 6-14-6-9-12 17 2z" fill={gold} strokeWidth="2.5"/>
   {[99,141].map(x=><g key={x}>
    <ellipse cx={x} cy="103" rx="5.5" ry="8" stroke="none" fill={ink}/>
    <circle cx={x+1.5} cy="100" r="2" fill="white" stroke="none"/>
    <ellipse cx={x<120?87:153} cy="116" rx="7" ry="4" stroke="none" fill="#ef7369" opacity=".54"/>
    {g===1&&<circle cx={x} cy="103" r="16" fill="none" strokeWidth="3.5"/>}
   </g>)}
   {!!g&&<path d="M115 102q5-5 10 0" fill="none"/>}
   <path d="M108 120q12 6 24 0-11 21-24 0" fill="white" strokeWidth="3"/>
   <path d="M139 157h16m-12 6h8" stroke={gold} strokeWidth="3"/>
  </g>
 </svg>;
}
