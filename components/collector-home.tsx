"use client";
import Pilot from './gift-pilot';
import {PlaneTakeoff} from 'lucide-react';
import {colors} from '../lib/gifts';
import edition,{gift,guideURL,introduction} from '../lib/current-edition';
import PhotoArt from './photo-art';

function SkyArt({book=false}:{book?:boolean}){
 return <svg className="photo-art" viewBox="0 0 158 138" aria-hidden="true" fill="none" stroke="#203c5d" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round">
  <circle cx="79" cy="70" r="61" fill="#fff9e8" stroke="#fff2bb" strokeWidth="6"/>
  {book?<g transform="rotate(5 79 70)">
   <path d="M12 35Q42 23 79 38Q110 23 146 35V113Q114 102 88 115Q79 124 70 115Q46 104 12 113Z" fill="#4599d7"/>
   <path d="M18 25Q53 14 79 32Q105 14 140 25V103Q106 91 79 109Q48 92 18 103Z" fill="#fffdf3"/>
   <path d="M79 32V108M92 43H126M92 55H116M31 84H59" stroke="#88b2ce" strokeWidth="4"/>
   <path d="M108 97V119L116 113L124 119V97" fill="#fb7764" strokeWidth="3"/>
   <path d="M91 84Q92 67 106 73T128 66" strokeDasharray="3 7" strokeWidth="3"/>
   <g transform="translate(48 56) rotate(39)" fill="#ffb34e" strokeWidth="3">
    <path d="M-5 -14Q0 -32 5 -14L6 -5L25 4V10L5 6L4 17L11 22V25L0 23L-11 25V22L-4 17L-5 6L-25 10V4L-6 -5Z"/>
    <path d="M-3 -10H3"/>
   </g>
  </g>:<g>
   <circle cx="79" cy="69" r="58" fill="#6b99bc"/>
   <circle cx="79" cy="69" r="49" fill="#154a5d"/>
   <path d="M79 69V21A48 48 0 0 1 123 50Z" fill="#5de79d" stroke="none"/>
   <g stroke="#a4e6c1" strokeWidth="2">
    <circle cx="79" cy="69" r="31"/><circle cx="79" cy="69" r="14"/>
    <path d="M30 69H128M79 21V117"/>
   </g>
   <path d="M79 69L118 39" stroke="#e8ffbf" strokeWidth="5"/>
   <circle cx="53" cy="52" r="6" fill="#ffdc64" strokeWidth="2"/>
   <circle cx="105" cy="87" r="5" fill="#ffdc64" strokeWidth="2"/>
   <g transform="translate(72 83) rotate(40)" strokeWidth="3"><path d="M-5 -13Q0 -34 5 -13L6 -5L25 4V10L5 6L4 17L11 22V25L0 23L-11 25V22L-4 17L-5 6L-25 10V4L-6 -5Z" fill="white"/></g>
  </g>}
  <path d="m136 9 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z M15 96l3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#ffdc64" strokeWidth="3"/>
 </svg>;
}

export default function CollectorHome({onSpot,onCards,onSky,opening,message,onGift}:{onGift:()=>void;opening?:boolean;message?:string;onSpot:()=>void;onCards:()=>void;onSky:()=>void}){
 return <div className="captain-home">
  <header className={'captain-welcome'+(introduction?' with-replay':'')} style={{'--uniform':colors[Number(gift?.pilot[3]??0)]} as React.CSSProperties}>
   {gift?<button className="gift-replay" aria-label="Replay with my pilot" onClick={onGift}><Pilot code={gift.pilot}/></button>:<img fetchPriority="high" className="captain-emblem" src="./captain.webp" alt="" width="1080" height="720"/>}
   <h1>{edition.brand&&<span>{edition.brand}</span>}{edition.title}</h1>
   {introduction&&<button className="flight-again" onClick={onGift}><PlaneTakeoff aria-hidden="true" size={24}/>My first flight</button>}
  </header>
  <nav className="captain-menu" aria-label="Choose an adventure">
   <button className="home-tile catch-tile" onClick={onSpot}><PhotoArt/><strong>Spot a plane</strong></button>
   <button className="home-tile radar-tile" onClick={onSky}><SkyArt/><strong>What's flying?</strong></button>
   <button className="home-tile album-tile" onClick={onCards} disabled={opening} aria-busy={opening}><PhotoArt album/><strong aria-live="polite">{opening?'Opening…':message?'Try cards again':'Our cards'}</strong></button>
   <a className="home-tile guide-tile" href={guideURL}><SkyArt book/><strong>Explore planes</strong></a>
  </nav>
 </div>;
}
