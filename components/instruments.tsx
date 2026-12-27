import type {Scenery} from '../lib/airfields';
import {Plane,Helicopter} from 'lucide-react';
import {sampleTrack,type Fix} from '../lib/planes';

const rad=Math.PI/180;
const arc=(a:number,b:number)=>(b-a+540)%360-180;
const clamp=(x:number,limit:number)=>Math.max(-limit,Math.min(limit,x));
export function course(a:Fix,b:Fix){
 const x=arc(a.lon,b.lon)*Math.cos(a.lat*rad);
 return (Math.atan2(x,b.lat-a.lat)/rad+360)%360;
}

// A small moving window damps jitter at report boundaries. Bank is an
// illustration of the turn, never measured attitude or a stored observation.
export function instruments(fixes:Fix[],p:Fix){
 const a=sampleTrack(fixes,p.time-2)!,b=sampleTrack(fixes,p.time+2)!;
 const dx=arc(a.lon,b.lon)*Math.cos(a.lat*rad);
 const miles=Math.hypot(dx,b.lat-a.lat)*69.09,seconds=b.time-a.time;
 const mph=seconds>0&&seconds<=4.01?Math.round(miles*3600/seconds):null;
 const bearing=course(a,b);
 const heading=p.heading!=null&&Number.isFinite(p.heading)?p.heading:bearing;
 const rate=a.heading!=null&&b.heading!=null&&seconds>0?arc(a.heading,b.heading)*rad/seconds:0;
 const bank=mph&&mph>35&&Number.isFinite(rate)?clamp(Math.atan(mph*.44704*rate/9.81)/rad,14):0;
 const slope=a.altitude!=null&&b.altitude!=null&&miles>.003?
  clamp(Math.atan2(b.altitude-a.altitude,miles*5280)/rad,12):0;
 return {bearing:heading,mph,slope,bank};
}

export function PilotPanel({stats,p,kind}:{stats:ReturnType<typeof instruments>;p:Fix;kind:string}){
 const {bearing,mph,bank,slope}=stats;
 const rose=['N','NE','E','SE','S','SW','W','NW'];
 const jet=kind==='jet'||kind==='military';
 const Icon=kind==='helicopter'?Helicopter:Plane;
 return <div className={'pilot-panel '+(jet?'digital':'round')+' panel-'+kind}>
  <div className="windscreen"/>
  <div className="flight-readings">
   <span><b>{mph??'—'}</b>mph</span>
   <div className="art-horizon"><i style={{transform:'rotate('+(-bank)+'deg) translateY('+(slope*.45)+'px)'}}/><Icon size={18}/></div>
   <strong>{rose[Math.round(bearing/45)%8]} {Math.round(bearing)%360}°</strong>
   <span><b>{p.altitude==null?'—':Math.round(p.altitude).toLocaleString('en-US')}</b>ft</span>
  </div>
 </div>;
}

export function bounds(fixes:Fix[]){
 const origin=fixes[0].lon;
 const lon=fixes.map(q=>origin+arc(origin,q.lon)),lat=fixes.map(q=>q.lat);
 return {west:Math.min(...lon),east:Math.max(...lon),south:Math.min(...lat),north:Math.max(...lat)};
}

// Light scenery when the 3D map is offline or still loading.
function Landscape({scene,t,turn}:{scene:Scenery;t:number;turn:number}){
 const coast=scene==='beach'||scene==='island'||scene==='bridge';
 const canyon=scene==='ridge',water=scene==='lake'||coast;
 const dark=canyon?'#a54e35':'#568d61';
 const drift=Math.sin(t*Math.PI*2)*42+turn;
 return <>
  <path fill={water?'#439cc7':canyon?'#e69859':'#9ac775'} d="M-400 143H760V610H-400Z"/>
  <g transform={'translate('+drift+' 0)'}>
   {scene==='city'&&[32,50,76,64,83,110,67,32,43,52,24,23,59,41,35].map((height,i)=>
    <g key={i} transform={'translate('+(20*i+25)+' 154) scale(1 '+(.45+t*.63)+')'}>
     <rect y={-height} width="19" height={height} fill={i%2?'#51769d':'#355f86'}/>
     <path d={'M6 -6V-'+(height-3)+'M13 -6V-'+(height-3)} strokeDasharray="4 6" stroke="#b6e8f2" strokeWidth="4"/>
    </g>)}
   {scene==='fields'&&<path d="M-240 318L162 144H180L85 318M340 180L232 144H251L440 180" fill="#d3cf73"/>}
   {(scene==='city'||scene==='fields'||canyon)&&<path d="M170 144Q220 153 149 170T234 223T72 380H325Q438 265 258 211T166 170Q222 152 170 144" fill={canyon?'#4c9090':'#52abc8'}/>}
   {scene==='lake'&&<path d="M-180 151Q218 154 43 193T67 260L-152 470ZM520 150Q178 160 302 176T266 218L586 443Z" fill={dark}/>}
   {(scene==='beach'||scene==='island')&&<>
    <path d="M149 150Q332 183 80 242T-30 488H-230V150" fill="#ffe5a1"/>
    <path d="M131 150Q288 183 46 238T-55 488H-230V150" fill={dark}/>
    {scene==='island'&&<path d="M-80 156L35 111L80 100L128 121L203 164Z" fill="#487d59"/>}
   </>}
   {canyon&&<path d="M-200 280L88 190L124 150V122H82L74 96H-200ZM500 270L281 180L261 134L321 122L357 100H500Z" fill={dark}/>}
   {scene==='bridge'&&<g transform={'translate(180 154) scale('+(.6+t*1.2)+')'} stroke="#ca4d36" strokeWidth="5" fill="none">
    <path d="M-460 -4H460M-86 14V-86M86 14V-86"/>
    <path d="M-226 -4Q-150 -15 -86 -80Q0 44 86 -80Q152 -15 226 -4" strokeWidth="3"/>
   </g>}
  </g>
  {[0,1,2,3,4,5].map(i=>{
   const z=((t*8+i)%6)/6;
   return <path key={i} d={'M-220 '+(150+z*z*265)+'h820'} stroke="white" opacity={.06+z*.16} strokeDasharray={water?'22 65':'95 35'} strokeWidth={1+z*3}/>;
  })}
 </>;
}

type Chart={airport?:boolean;kind?:string;visits?:{fix:Fix}[];neighborhood?:number;street?:number;scenery?:Scenery;fixes:Fix[];p:Fix;marker?:Fix|null;mode:string;practice:boolean;inset?:boolean;sim?:{lateral:number;shift:number;pitch:number;roll:number}};
export function RouteSketch({fixes,p,marker,mode,practice,inset,sim,scenery,visits,neighborhood,street,airport,kind}:Chart){
 const {west,east,south,north}=bounds(inset?[...fixes,p]:fixes);
 const follow=mode!=='map'&&!inset;
 const pilot=mode==='cockpit'&&!inset;
 const cx=follow?p.lon:(west+east)/2,cy=follow?p.lat:(north+south)/2;
 const fx=Math.cos(cy*rad),scale=(follow?355:245)/Math.max(pilot||inset ? .003 : .0001,(east-west)*fx,north-south);
 const x=(q:Fix)=>180+arc(cx,q.lon)*scale*fx,y=(q:Fix)=>180-(q.lat-cy)*scale;
 const xy=(q:Fix)=>x(q)+','+y(q);
 const {bearing,bank}=instruments(fixes,p);
 const passed=[...fixes.filter(q=>q.time<p.time),sampleTrack(fixes,p.time)!];
 const finish=fixes.at(-1)!;
 const progress=(p.time-fixes[0].time)/(finish.time-fixes[0].time||1);
 const runway=1/(1.05-progress+Math.abs(sim?.lateral??0)/2500);
 const aim=progress<.999?arc(bearing,course(p,finish))*3:0;
 const offset=clamp((sim?.lateral??0)*.18,90);
 const rise=clamp((sim?.pitch??0)*2.5+(sim?.shift??0)*.045,55);
 const roll=clamp(bank+(sim?.roll??0),30);
 const label=inset?'Route':pilot&&practice?'Practice scenery':follow?'Flight path facing ahead':'Flight path from above';
 return <svg className={'route-sketch'+(inset?' route-inset':'')} viewBox="0 0 360 360" preserveAspectRatio={practice&&pilot?"xMidYMid slice":undefined} role="img" aria-label={label}>
 {practice&&pilot?<g transform={'translate('+(-offset)+' '+rise+') rotate('+(-roll)+' 180 146)'}>
  <path fill="#b7e6ff" d="M-400 -340H760V143H-400Z"/>
  <path fill="#84bf83" d="M-400 143H760V600H-400Z"/>
  <path fill="#66a576" d="M-220 143l170-12 75 7 44-12 73 17 40-4 29 3 80-18 85 11 140-5 75 13Z"/>
  {airport&&progress<.065?<g transform={'translate(180 143) scale('+(1+progress*16)+')'}>
   <path d="M-8 0H8L128 220H-128Z" fill="#40596e" stroke="white" strokeWidth="2"/>
   <path d="M0 3V220" stroke="white" strokeWidth="3" strokeDasharray="10 9"/>
  </g>:scenery&&scenery!=='runway'?<Landscape scene={scenery} t={progress} turn={clamp(aim,40)}/>:<>
  <path d="M-180 180L145 148L-150 360M540 188L217 148L460 339" fill="#b5d881"/>
  <path d="M-40 283L162 148M400 283L198 148" stroke="#f9db91" strokeWidth="3"/>
  <g transform={'translate('+(180+aim+offset)+' 143) scale('+runway+')'}>
   <path d="M-2 0H2L8 9H-8Z" fill="#324661" stroke="#fff" strokeWidth=".35"/>
   <path d="M0 0V9" stroke="white" strokeWidth=".3" strokeDasharray="1.3 .8"/>
  </g></>}
  {!!street&&<g opacity={street}>
   <path d="M172 143H188L319 360H41Z" fill="#89939a" stroke="#ede7c5" strokeWidth="4"/>
   {[-1,1].map(side=>[0,1,2,3].map(i=>{
    const f=((progress*28+i)%4)/4;
    return <g key={side+':'+i} transform={'translate('+(180+side*(29+187*f*f))+' '+(148+171*f*f)+') scale('+(.24+f*f*2.4)+')'}>
     <rect x="-24" y="-25" width="48" height="25" fill={i%2?'#fce6ba':'#e0ebfa'}/>
     <path d="M-28 -25L0 -44L28 -25Z" fill={i%2?'#b55b37':'#3a5a73'}/>
     <path d="M-5 0V-18H5V0M-20 -8V-17H-10V-8M10 -8V-17H20V-8" fill="#386282"/>
    </g>;
   }))}
  </g>}
  {!!neighborhood&&<g opacity={neighborhood} transform={'translate(180 154) scale('+(.35+.9*neighborhood)+')'}>
   <path d="M-240 66H240" stroke="#ffe6ab" strokeWidth="15"/>
   {[-90,-26,44,105].map((x,i)=><g key={x} transform={'translate('+x+' '+(i%2?105:47)+')'}>
    <rect x="-16" y="-23" width="32" height="23" fill="#fff4d9"/>
    <path d="M-21 -22L0 -40L21 -22Z" fill={i%2?'#dd6a42':'#326888'}/>
    <path d="M-4 0V-13H5V0" fill="#805742"/>
    <circle cx="27" cy="-13" r="9" fill="#327657"/>
   </g>)}
  </g>}</g>:
 <g transform={follow?'translate(0 '+(pilot?20:45)+') rotate('+(-bearing)+' 180 180)':undefined}>
  <g stroke="#b1d9e8" strokeWidth="1" opacity=".18">{Array.from({length:17},(_,i)=>i*45-180).map(v=>
   <path key={v} d={'M-180 '+v+'H540M'+v+' -180V540'}/>)}</g>
  <polyline points={fixes.map(xy).join(' ')} stroke="#10293f" strokeWidth="12" fill="none" strokeLinejoin="round"/>
  <polyline points={fixes.map(xy).join(' ')} stroke="#98cde1" strokeWidth="5" strokeDasharray="5 7" fill="none"/>
  <polyline points={passed.map(xy).join(' ')} stroke="#ffd25c" strokeWidth={inset?10:6} fill="none" strokeLinecap="round" strokeLinejoin="round"/>
  <circle cx={x(fixes[0])} cy={y(fixes[0])} r={6} fill="#ffd25c"/>
  <circle cx={x(finish)} cy={y(finish)} r={7} stroke="white" strokeWidth={3} fill="#38b388"/>
  {visits?.map(({fix},i)=><g key={i} transform={'translate('+xy(fix)+')'}>
   <circle r={inset?11:12} fill="#ffda75" stroke="#193c59" strokeWidth="3"/>
   {!inset&&!follow&&<text y="5" textAnchor="middle" fontSize="16" fontWeight="bold" fill="#153858">{i+1}</text>}
  </g>)}
  {marker&&<g transform={'translate('+xy(marker)+') scale('+(inset?2:1)+')'}>
   <path d="M0-13L4-4 13-4 6 3 8 12 0 7-8 12-6 3-13-4-4-4Z" fill="#ffd25c" stroke="#132f4b" strokeWidth="2"/></g>}
  <g transform={'translate('+xy(p)+') rotate('+bearing+') scale('+(inset?2:1.2)+')'}>
   {kind==='helicopter'?<g stroke="#163452" fill="white" strokeWidth="1.5">
    <path d="M-3 1L-2 13H-7V16H7V13H2L3 1Z"/><ellipse cy="-4" rx="7" ry="11"/>
    <path d="M-15 -9L15 3M-6 12L6 -18" strokeWidth="5" strokeLinecap="round"/>
    <path d="M-15 -9L15 3M-6 12L6 -18" stroke="white" strokeWidth="3" strokeLinecap="round"/>
    <circle cy="-3" r="3" fill="#ffdc52"/>
   </g>:<path d="M0 -18L4 -6L16 3V6L3 3L2 10L7 15L-7 15L-2 10L-3 3L-16 6V3L-4 -6Z" fill="white" stroke="#163452" strokeWidth="2"/>}</g>
 </g>}
 </svg>;
}
