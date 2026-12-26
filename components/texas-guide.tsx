'use client';
import {Fan,MapPin,PlaneLanding,Star,LayoutGrid} from 'lucide-react';
import {fields} from '../lib/central-texas.mjs';
import {heritage} from '../lib/heritage.mjs';
import {sampleCards,museumCards} from '../lib/sample-hangar';
import type {CollectedPlane} from '../lib/collection';
import CollectionShelf from './collection-shelf';

function Tower(){
 return <svg viewBox="0 0 64 64" aria-hidden="true" className="field-tower" stroke="#214569" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
  <rect x="1" y="1" width="62" height="62" rx="16" fill="#ddf3ff" stroke="none"/>
  <path d="M9 53h46M32 6v10" />
  <path d="M21 31h22l2 21H19Z" fill="#fffbed"/>
  <path d="M12 20h40l-6 13H18Z" fill="#74c8eb"/>
  <path d="M18 14h28l6 6H12Z" fill="#fb9362"/>
  <path d="M25 21l1 11m13-11-1 11M28 52v-9h8v9"/>
  <path d="M32 6l12 2-12 3Z" fill="#ffbe56"/>
 </svg>;
}
const homeOf=new Map(heritage.map(h=>[h.registration,h.town]));
const central=new Set(fields.map(f=>f.town));
const townOf=(c:CollectedPlane)=>homeOf.get(c.aircraft.registration||'')||'';
export default function TexasGuide({section,visit,open,engines,select}:{section:string;visit:(id:string)=>void;open:(id:string)=>void;engines:number;select:(n:number)=>void}){
 const field=fields.find(f=>f.id===section);
 const body=(cards:CollectedPlane[])=><CollectionShelf cards={cards} filter="all" hideFilters
   onOpen={card=>open(card.aircraft.registration||card.aircraft.type!)}/>;
 if(section==='stars'){
  const stars=museumCards.filter(c=>!engines||parseInt(c.aircraft.engines||'')===engines);
  return <>
   <div className="aircraft-filters star-filters" role="group" aria-label="How many engines?">
    {[0,1,2,4].map(n=><button key={n} aria-pressed={engines===n} onClick={()=>select(n)}>
     {n?<Fan/>:<LayoutGrid/>}{n?n+(n===1?' engine':' engines'):'All'}
    </button>)}
   </div>
   {[true,false].map(local=>{
    const group=stars.filter(c=>central.has(townOf(c))===local);
    return group.length?<section key={String(local)}><h2 className="region-label">{local?'Central Texas':'Across Texas'}</h2>{body(group)}</section>:null;
   })}
  </>;
 }
 if(field){
  const specials=museumCards.filter(c=>townOf(c)===field.town);
  const examples=sampleCards.filter(c=>field.examples.includes(c.aircraft.type!));
  return <div className="field-page">
   <div className="field-story"><MapPin/><div><strong>{field.airport}</strong><p>{field.story}</p></div></div>
   {specials.length>0&&<><h2 className="region-label">Hangar friends</h2>{body(specials)}</>}
   {examples.length>0&&<><h2 className="region-label">{field.id==='2TX'||field.id==='CNW'?'Meet the family':field.label}</h2>{body(examples)}</>}
  </div>;
 }
 return <>
  <button className="texas-stars" onClick={()=>visit('stars')}>
   <Star fill="#ffcf54"/><span>Texas stars</span>
   <span className="star-photos" aria-hidden="true">
    <img src="./cards/fleet/b25-small.webp" alt=""/><img src="./cards/fleet/n47tb-small.webp" alt=""/>
   </span>
  </button>
  <h2 className="region-label"><PlaneLanding/>Central Texas airports</h2>
  <div className="field-list">{fields.map(f=>
   <button key={f.id} onClick={()=>visit(f.id)}>
    <Tower/><span>{f.airport}<small>{['HLR','TPL'].includes(f.id)?f.town+' · ':''}{f.label}</small></span><b>{f.id}</b>
   </button>)}</div>
 </>;
}
