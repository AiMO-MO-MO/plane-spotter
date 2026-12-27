'use client';
import CaptainMark from './captain-mark';
import edition,{guideHash,guideView,homeURL} from '../lib/current-edition';
import {useEffect,useRef,useState} from 'react';
import {ArrowLeft,BookOpen,Home,MapPin} from 'lucide-react';
import {sampleCards,museumCards,allCards} from '../lib/sample-hangar';
import {planeDiscovery} from '../lib/plane-discovery';
import AircraftCard from './aircraft-card';
import CollectionShelf from './collection-shelf';
import FlightView from './flight-view';
import {AdventureChoices,AdventureShelf} from './plane-adventures';
import {adventures} from '../lib/adventures';
import TexasGuide from './texas-guide';

import GuideTop from './guide-top';
export default function SampleHangar(){
 const [filter,setFilter]=useState('all');
 const [engines,setEngines]=useState(0);
 const scroll=useRef(new Map<string,number>());
 const [view,setView]=useState('');
 useEffect(()=>{
  function sync(){const key=guideView(window.location.hash);setView(key==='texas/days'?'texas':key||'cards');}
  sync();
  window.addEventListener('hashchange',sync);
  return ()=>window.removeEventListener('hashchange',sync);
 },[]);
 const texas=view==='texas'||view.startsWith('texas/');
 const parts=view.split('/');
 const section=texas?parts[1]||'':'';
 const group=parts[0]==='sets'?adventures.find(a=>a.id===parts[1]):undefined;
 const type=parts[texas||group?2:0];
 const card=type&&(museumCards.find(c=>c.aircraft.registration===type)||sampleCards.find(c=>c.aircraft.type===type));
 const kind=planeDiscovery(card?card.aircraft:{}).icon;
 const flying=!!card&&parts.at(-1)==='fly';
 const go=(to:string)=>{scroll.current.set(view,window.scrollY);window.location.hash=guideHash(to);};
 const fly=()=>go(view+'/fly');
 useEffect(()=>{window.scrollTo({top:scroll.current.get(view)||0,behavior:'instant'});},[view]);
 const back=flying||card&&(texas||group)||section?parts.slice(0,-1).join('/'):card||group?'cards':'';
 const label=group?group.name:section==='stars'?'Texas stars':section?'Airport guide':'Explore planes';
 return <div className="app sample-hangar">
  <main>
   {!flying&&<header className="sample-header">
    <button aria-label={back?'Back to guide':'Home'} onClick={()=>back?go(back):window.location.assign(homeURL)}>
     {back?<ArrowLeft/>:<Home/>}</button>
    <h1>{card?'Plane card':label}</h1>
    <button className="guide-home" aria-label={edition.title+" home"} onClick={()=>window.location.assign(homeURL)}><CaptainMark width={74} height={50}/></button>
   </header>}
   {!card&&!section&&!group&&<div className="guide-switch" role="group" aria-label="Plane guides">
    <button aria-pressed={!texas} onClick={()=>go('cards')}><BookOpen/>All planes</button>
    <button aria-pressed={texas} onClick={()=>go('texas')}><MapPin/>Texas skies</button>
   </div>}
   {!card&&!texas&&!group&&filter==='all'&&<AdventureChoices open={go}/>}
   {!card?group?<AdventureShelf group={group} open={go}/>:texas?<TexasGuide key={section} section={section} engines={engines} select={setEngines} visit={id=>go('texas/'+id)} open={id=>go('texas/'+section+'/'+id)}/>:
    <CollectionShelf filter={filter} onFilter={setFilter} cards={allCards} onOpen={c=>go(c.aircraft.registration||c.aircraft.type!)}/>:
    flying?<section className="flight-adventure"><FlightView onBack={()=>go(back)} onHome={()=>window.location.assign(homeURL)} typeCode={card.aircraft.type} fixes={[]} kind={kind} name={card.title} initialMode="cockpit" practice/></section>:
    <AircraftCard key={card.key} plane={card.aircraft} collected={card} past busy={false} saved
     onFly={fly} onSave={()=>{}} onPast={()=>{}}/>}
   {!card&&<GuideTop/>}
  </main>
 </div>;
}
