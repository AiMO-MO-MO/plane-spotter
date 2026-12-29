import {useEffect,useState} from 'react';
import {Home,PlaneTakeoff,KeyRound,MapPin} from 'lucide-react';
import {starterDeck} from '../lib/sample-hangar';
import {fieldGuide} from '../lib/field-guide';
import {planeDiscovery} from '../lib/plane-discovery';
import {routeNames,colors,type Gift} from '../lib/gifts';
import {markWelcomed,preview} from '../lib/current-edition';
import {destinations} from '../lib/airfields';
import FlightView from './flight-view';
import Pilot from './gift-pilot';
import Postcard from './postcard';
import {makeTour,type Tour,type Stop} from '../lib/family-trip';
import {openRoute,savedRouteKey,rememberRouteKey} from '../lib/pass-route';

export default function GiftFlight({gift,home}:{gift:Gift;home:()=>void}){
 const [fly,setFly]=useState(false);
 const [places,setPlaces]=useState<Stop[]>([]);
 const [tour,setTour]=useState<Tour>(),[code,setCode]=useState(''),[error,warn]=useState('');
 const [busy,wait]=useState(!!gift.tour);
 async function unlock(value:string){
  if(!gift.tour)return;
  wait(true);warn('');
  try{
   const key=value.trim();
   const stops=await openRoute(gift.tour,gift.id,key);
   setTour(makeTour(stops));setPlaces(stops);if(!preview)rememberRouteKey(gift.id,key);setCode('');
  }catch{warn('That key didn’t open the flight. Try copying it again.');}
  finally{wait(false);}
 }
 useEffect(()=>{
  if(!gift.tour)return;
  const key=preview?'':savedRouteKey(gift.id);
  if(key)void unlock(key);else wait(false);
 },[gift]);
 const [card]=starterDeck([gift.cards[0]]);
 const kind=planeDiscovery(card.aircraft).icon;
 const stop=routeNames[gift.route];
 const trip=destinations(kind).find(d=>d.name===stop);
 const photo=fieldGuide(card.aircraft).image;
 function finish(){markWelcomed();home();}
 useEffect(()=>{window.scrollTo(0,0);},[fly]);
 const locked=!!gift.tour&&!tour;
 return <main className="app">
 {fly?<section className="flight-adventure">
   <FlightView typeCode={card.aircraft.type} kind={kind} name={card.title} fixes={[]} practice initialMode="cockpit" tour={tour}
    initialTrip={trip?.index} guided onComplete={markWelcomed} onHome={finish} onBack={()=>setFly(false)}/>
  </section>:<section className="boarding" style={{'--uniform':colors[Number(gift.pilot[3])]} as React.CSSProperties}>
   {gift.name?<Pilot code={gift.pilot}/>:<img className="demo-emblem" src="./captain.webp" alt=""/>}
   <h1>{gift.name?'Captain '+gift.name:'Ready, Captain?'}</h1>
   <div className="boarding-flight">
    <div className="destination">
     {trip&&<Postcard scene={tour?'fields':trip.scene}/>}
     <div><span>My first flight</span><h2>{tour?'Family flyover':stop}</h2></div>
    </div>
    {photo&&<img src={photo.image} alt={card.title} style={{background:photo.sky||'#e6f3ff'}}/>}
    <strong>{card.title}</strong>
    {tour&&<div className="first-stops">{places.map((p,i)=><span key={i}><MapPin size={16}/>{p.label}</span>)}</div>}
    <button className="primary" disabled={busy} onClick={()=>setFly(true)}><PlaneTakeoff/>{busy?'Opening…':'Fly!'}</button>
    {locked&&!busy&&<details className="flight-key" open={preview||!!error}>
     <summary><KeyRound size={19}/>Grown-ups · Unlock family flight</summary>
     <div>
      <label>Paste the separate flight key<input value={code} type="password" autoComplete="off" placeholder="Flight key" onChange={e=>setCode(e.target.value)}/></label>
      {error&&<span role="alert">{error}</span>}
      <button className="primary" onClick={()=>unlock(code)} disabled={!code.trim()}>Unlock</button>
     </div>
    </details>}
   </div>
   <button className="boarding-home" onClick={finish}><Home size={20}/>Home</button>
  </section>}
 </main>;
}
