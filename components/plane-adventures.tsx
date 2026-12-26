'use client';
import {HeartPulse,CloudSun} from 'lucide-react';
import {adventures,type Adventure} from '../lib/adventures';
import {sampleCards} from '../lib/sample-hangar';
import {fieldGuide} from '../lib/field-guide';

export function AdventureChoices({open}:{open:(id:string)=>void}){
 return <div className="guide-adventures" role="group" aria-label="Plane adventures">
  {adventures.map(a=>{
   const Icon=a.id==='heroes'?HeartPulse:CloudSun;
   return <button key={a.id} onClick={()=>open('sets/'+a.id)} className={'adventure-'+a.id}>
    <img alt="" src={'./cards/fleet/'+a.cover+'-small.webp'}/>
    <span><Icon size={21}/>{a.name}</span>
   </button>;
  })}
 </div>;
}

export function AdventureShelf({group,open}:{group:Adventure;open:(id:string)=>void}){
 return <section className={'trip-shelf adventure-'+group.id} aria-label={group.name}>
  {group.cards.map(([id,clue,story])=>{
   const card=sampleCards.find(c=>c.aircraft.type===id);
   if(!card)return null;
   const picture=fieldGuide(card.aircraft).image;
   return <button key={id} onClick={()=>open('sets/'+group.id+'/'+id)}>
    <img src={picture?.image.replace('.webp','-small.webp')} alt="" style={{background:picture?.sky}}/>
    <span><strong>{clue}</strong><small>{card.title}</small>{story}</span>
   </button>;
  })}
 </section>;
}
