'use client';
import {guidePlane} from '../lib/texas-guide';
import {Camera,ChevronLeft,ChevronRight,Helicopter,LocateFixed,Plane,RefreshCw,Star,Wind,Send,PlaneTakeoff,Fan,Cloud} from 'lucide-react';

import {flightLabel} from '../lib/display-words';
import {TYPES} from '../lib/planes';
import {planeDiscovery} from '../lib/plane-discovery';
import {skyHint,type skyChoices} from '../lib/sky-guide';
type Choice=ReturnType<typeof skyChoices>[number];

// North up. A fixed, square-root range scale spreads out nearby traffic.
function point(c:Choice){
 const km=c.plane.distance*Math.cos((c.elevation??0)*Math.PI/180);
 const radius=42*Math.sqrt(Math.min(1,km/46.3));
 const a=c.bearing*Math.PI/180;
 return {left:(50+radius*Math.sin(a))+'%',top:(50-radius*Math.cos(a))+'%'};
}
const kinds={
 jet:['Jets',Plane],prop:['Props',Fan],helicopter:['Helis',Helicopter],vintage:['Vintage',PlaneTakeoff],
 military:['Military',Send],glider:['Gliders',Wind],unknown:['Other',Cloud]
} as const;
function planeName(c:Choice){
 const info=planeDiscovery(c.plane),code=c.plane.type;
 return info.nickname||guidePlane(code)?.name||info.model||(Object.hasOwn(TYPES,code)?TYPES[code].name:'')||info.label;
}
function highlight(c:Choice){
 const rating=planeDiscovery(c.plane).rarity;
 return c.ready&&rating&&rating.tier!=='everyday'?(rating.tier==='special'?'Special':'Rare'):'';
}
type Props={
 feature:Choice|null;dots:Choice[];busy:boolean;scanning:boolean;message:string;wait:number;
 onCards:()=>void;onChoose:(hex:string)=>void;onFind:()=>void;onMeet:()=>void;onRefresh:()=>void;onLocate:()=>void;
};
export default function SkyDiscovery({feature,dots,onCards,onChoose,onFind,onMeet,onRefresh,onLocate,busy,scanning,message,wait}:Props){
 const plane=feature?.plane;
 const info=planeDiscovery(plane??{});
 const flight=flightLabel(plane?.callsign);
 const name=feature?planeName(feature):'';
 const special=dots.filter(highlight).sort((a,b)=>a.plane.distance-b.plane.distance);
 const groups=(Object.keys(kinds) as (keyof typeof kinds)[]).map(key=>({
  key,items:dots.filter(c=>planeDiscovery(c.plane).icon===key).sort((a,b)=>a.plane.distance-b.plane.distance)
 })).filter(g=>g.items.length);
 function visit(items:Choice[]){
  const i=items.findIndex(c=>c.plane.hex===plane?.hex);
  onChoose(items[(i+1)%items.length].plane.hex);
 }
 const hint=feature&&skyHint(feature.bearing,feature.elevation);
 const distant=feature&&!feature.ready&&!feature.high;
 const prompt=feature&&feature.elevation!=null&&feature.elevation<=3?'Low down':distant?'Far away':feature?.high?'Way up high!':'Nearby';
 const sorted=[...dots].sort((a,b)=>a.plane.hex.localeCompare(b.plane.hex));
 function step(by:number){
  const i=sorted.findIndex(c=>c.plane.hex===plane?.hex);
  onChoose(sorted[(i+by+sorted.length)%sorted.length].plane.hex);
 }
 return <section className="tower">
  <div className="tower-glass">
   <div className="tower-count"><i/>{scanning?'Scanning…':dots.length?dots.length+(dots.length===1?' plane':' planes'):'Radar'}</div>
   {special.length>0&&<button className="tower-special" disabled={busy} onClick={()=>visit(special)} aria-label="Show a special plane nearby"><Star size={19} fill="currentColor"/>Special nearby!</button>}
   <div className="tower-dial" role="group" aria-label="Planes around you">
    <div className="tower-rings" aria-hidden="true"><i/><b>N</b><b>E</b><b>S</b><b>W</b><span/></div>
    {sorted.map((c,index)=>{
     const selected=c.plane.hex===plane?.hex;
     const kind=planeDiscovery(c.plane).icon,heli=kind==='helicopter',badge=highlight(c);
     const Icon=heli?Helicopter:Plane;
     return <button key={c.plane.hex} className={'tower-blip frame-'+kind+(c.ready?' is-near':'')} aria-pressed={selected} aria-label={'Plane '+(index+1)+', '+planeName(c)+(badge?', '+badge+' nearby':'')}
       style={point(c)} disabled={busy} onClick={e=>{
        // Resolve overlapping touch targets by nearest symbol. Repeat taps cycle a stack.
        if(!e.detail){onChoose(c.plane.hex);return;}
        const targets=Array.from(e.currentTarget.parentElement!.querySelectorAll('button')).map((node,i)=>{
         const r=node.getBoundingClientRect();
         return {hex:sorted[i].plane.hex,d:Math.hypot(r.x+r.width/2-e.clientX,r.y+r.height/2-e.clientY)};
        });
        const closest=Math.min(...targets.map(t=>t.d));
        const cluster=targets.filter(t=>t.d<=Math.max(closest,12));
        const current=cluster.findIndex(t=>t.hex===plane?.hex);
        const pick=current===-1?targets.find(t=>t.d===closest)!:cluster[(current+1)%cluster.length];
        onChoose(pick.hex);
       }}>
      <span style={{transform:'rotate('+(c.plane.heading??0)+'deg)'}}>
       <Icon size={selected?28:c.ready?26:22} strokeWidth={1.6} style={{transform:'rotate('+(heli?-(c.plane.heading??0):-45)+'deg)'}}/>
      </span>
      {badge&&<Star className="tower-star" size={16} aria-hidden="true"/>}
     </button>;
    })}
   </div>
   <button className="tower-locate" disabled={scanning||busy||wait>0} aria-label="Recenter on my location" onClick={onLocate}><LocateFixed/></button>
   <button className="tower-refresh" disabled={scanning||busy||wait>0} aria-label="Refresh radar" onClick={onRefresh}><RefreshCw/></button>
  </div>
  {groups.length>0&&<div className="tower-key" role="group" aria-label="Find by kind">
   {groups.map(({key,items})=>{
    const [label,Icon]=kinds[key];
    return <button key={key} className={'frame-'+key} aria-pressed={info.icon===key} disabled={busy}
     onClick={()=>visit(items)}><Icon size={20} strokeWidth={2.5}/>{label}</button>;
   })}
  </div>}
  {feature&&plane?<div className={'tower-panel frame-'+info.icon}>
   <div className="tower-pick">
    <button disabled={busy||dots.length<2} aria-label="Previous plane" onClick={()=>step(-1)}><ChevronLeft/></button>
    <div><span>{highlight(feature)&&<><Star size={16} fill="currentColor"/>{highlight(feature)} · </>}{prompt}{hint&&' · '+hint}</span><h2>{name}</h2></div>
    <button disabled={busy||dots.length<2} aria-label="Next plane" onClick={()=>step(1)}><ChevronRight/></button>
   </div>
   <div className="tower-facts"><div>
    {(name!==info.label||flight)&&<p><i/>{name!==info.label?info.label:''}{flight&&<small>{name!==info.label?' · ':''}{flight}</small>}</p>}
    <strong>{feature.height||'Low in the sky'}</strong>
   </div></div>
   <div className="tower-actions">
    <button onClick={onFind} disabled={busy}><Camera size={25}/>Find in sky</button>
    <button aria-label="Meet the plane" onClick={onMeet} disabled={busy}><Plane size={23}/>{busy?'Opening…':'Meet it!'}</button>
   </div>
  </div>:<div className="tower-panel tower-empty" role="status"><h2>{message}</h2>
   {!scanning&&!busy&&wait>60&&<button className="secondary check-sky" onClick={onCards}><Plane/>Our cards</button>}
   {!scanning&&!busy&&wait<=60&&<button className="secondary check-sky" disabled={wait>0} onClick={onRefresh}><RefreshCw/>{wait?'One moment…':'Look again!'}</button>}
  </div>}
 </section>;
}
