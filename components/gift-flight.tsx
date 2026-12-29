import {useEffect,useState} from 'react';
import {Home,PlaneTakeoff,KeyRound,MapPin} from 'lucide-react';
import {starterDeck} from '../lib/sample-hangar';
import {fieldGuide} from '../lib/field-guide';
import {planeDiscovery} from '../lib/plane-discovery';
import {routeNames,colors,type Gift} from '../lib/gifts';
import {markWelcomed,preview} from '../lib/current-edition';
import {destinations} from '../lib/airfields';
import FlightView from './flight-view';
import AircraftCard from './aircraft-card';
import CaptainMark from './captain-mark';
import Pilot from './gift-pilot';
import Postcard from './postcard';
import {makeTour,type Tour,type Stop} from '../lib/family-trip';
import {openRoute,savedRouteKey,rememberRouteKey} from '../lib/pass-route';

function Wings(){
 return <svg className="captain-wing" viewBox="0 0 94 68" aria-hidden="true" stroke="#8e5423" strokeWidth="2.5" strokeLinejoin="round">
  <path fill="#fcb237" d="M89 30v30H60Q41 60 36 42Z"/>
  <path fill="#ffcf58" d="M89 22v25H45Q21 47 16 26Z"/>
  <path fill="#ffe588" d="M89 14v20H35Q8 34 4 6Q36 14 89 14Z"/>
  <path fill="none" stroke="#fff8d3" d="M13 14Q32 19 76 19"/>
 </svg>;
}

// A first flight uses the starter's own flip side and interactive parts.
// It must never read or write a sighting or award a photo.
export function FirstCard({card,finish,replay}:{card:ReturnType<typeof starterDeck>[number];finish:()=>void;replay:()=>void}){
 return <main className="app">
  <header className="first-card-header">
   <button onClick={finish}><Home size={21}/>Home</button>
   <strong>My first card</strong>
   <CaptainMark width={64} height={48}/>
  </header>
  <AircraftCard plane={card.aircraft} collected={card} past saved busy={false}
   onSave={()=>{}} onPast={()=>{}} onFly={replay}/>
 </main>;
}

export default function GiftFlight({gift,home}:{gift:Gift;home:()=>void}){
 const [screen,show]=useState<'boarding'|'flight'|'card'|'replay'>('boarding');
 const [places,setPlaces]=useState<Stop[]>([]);
 const [tour,setTour]=useState<Tour>(),[code,setCode]=useState(''),[error,warn]=useState('');
 const [busy,wait]=useState(!!gift.tour);
 const [temporary,setTemporary]=useState(false);
 async function unlock(value:string){
  if(!gift.tour)return;
  wait(true);warn('');
  try{
   const key=value.trim();
   const stops=await openRoute(gift.tour,gift.id,key);
   setTour(makeTour(stops));setPlaces(stops);
   setTemporary(!preview&&!rememberRouteKey(gift.id,key));
   setCode('');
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
 useEffect(()=>{window.scrollTo(0,0);},[screen]);
 const locked=!!gift.tour&&!tour;
 if(screen==='card')return <FirstCard card={card} finish={finish} replay={()=>show('replay')}/>;
 return <main className="app">
 {screen!=='boarding'?<section className="flight-adventure">
   <FlightView typeCode={card.aircraft.type} kind={kind} name={card.title} fixes={[]} practice initialMode="cockpit" tour={tour}
    initialTrip={trip?.index} guided onComplete={markWelcomed} onHome={finish} onBack={()=>show(screen==='replay'?'card':'boarding')}
    backLabel={screen==='replay'?'Back to card':'Back to boarding'}
    arrival={{captain:gift.name,pilot:gift.name?gift.pilot:undefined,image:photo?.image,open:()=>show('card')}}/>
  </section>:<section className="boarding" style={{'--uniform':colors[Number(gift.pilot[3])]} as React.CSSProperties}>
   {gift.name?<div className="captain-wings"><Wings/><Pilot code={gift.pilot}/><Wings/></div>:<img className="demo-emblem" src="./captain.webp" alt=""/>}
   <h1>{gift.name?'Captain '+gift.name:'Ready, Captain?'}</h1>
   <div className="boarding-flight">
    <div className="destination">
     {trip&&<Postcard scene={tour?'fields':trip.scene}/>}
     <div><span>My first flight</span><h2>{tour?'Family flyover':stop}</h2></div>
    </div>
    {photo&&<img fetchPriority="high" src={photo.image} alt="" style={{background:photo.sky||'#e6f3ff'}}/>}
    <strong>{card.title}</strong>
    {tour&&<div className="first-stops">{places.map((p,i)=><span key={i}><MapPin size={16}/>{p.label}</span>)}</div>}
    <button className="primary" disabled={busy} onClick={()=>show('flight')}><PlaneTakeoff/>{busy?'Opening…':'Fly!'}</button>
    {temporary&&<p className="key-note" role="status">Flight unlocked! This browser couldn’t save the key. Keep it for next time.</p>}
    {locked&&!busy&&<details className="flight-key" open={preview||!!error}>
     <summary><KeyRound size={19}/>Grown-ups · Unlock family flight</summary>
     <div>
      <p className="key-note">{preview?'Preview won’t save the key.':'This browser remembers the key so anyone using this pass here can fly the family route.'}</p>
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
