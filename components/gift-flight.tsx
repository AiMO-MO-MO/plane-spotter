import {useState} from 'react';
import {Home,PlaneTakeoff} from 'lucide-react';
import {starterDeck} from '../lib/sample-hangar';
import {fieldGuide} from '../lib/field-guide';
import {planeDiscovery} from '../lib/plane-discovery';
import {routeNames,type Gift} from '../lib/gifts';
import {markWelcomed} from '../lib/current-edition';
import {destinations} from '../lib/airfields';
import FlightView from './flight-view';
import Pilot from './pilot';

export default function GiftFlight({gift,home}:{gift:Gift;home:()=>void}){
 const [fly,setFly]=useState(false);
 const [card]=starterDeck([gift.cards[0]]);
 const kind=planeDiscovery(card.aircraft).icon;
 const stop=routeNames[gift.route];
 const trip=destinations(kind).find(d=>d.name===stop);
 const photo=fieldGuide(card.aircraft).image;
 function finish(){markWelcomed();home();}
 return <main className="app">
 {fly?<section className="flight-adventure">
   <FlightView typeCode={card.aircraft.type} kind={kind} name={card.title} fixes={[]} practice initialMode="cockpit"
    initialTrip={trip?.index} onHome={finish} onBack={()=>setFly(false)}/>
  </section>:<section className="boarding">
   <Pilot code={gift.pilot}/>
   <h1>Captain {gift.name}</h1>
   <div className="boarding-flight">
    <span>Your first flight</span>
    <h2>{stop}</h2>
    {photo&&<img src={photo.image} alt={card.title} style={{background:photo.sky||'#e6f3ff'}}/>}
    <strong>{card.title}</strong>
    <button className="primary" onClick={()=>{markWelcomed();setFly(true);}}><PlaneTakeoff/>Fly!</button>
   </div>
   <button className="boarding-home" onClick={finish}><Home size={20}/>Home</button>
  </section>}
 </main>;
}
