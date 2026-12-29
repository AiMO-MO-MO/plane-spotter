import {createRoot} from 'react-dom/client';
import PlaneApp from './components/plane-app';
import SampleHangar from './components/sample-hangar';
import PhotoSources from './components/photo-sources';
import {useEffect,useState} from 'react';
import {gift,introduction,invalidGift,prepareBadge,startEdition,shouldWelcome,usePilotIcon} from './lib/current-edition';
import GiftFlight from './components/gift-flight';

startEdition();
function Adventure(){
 const [welcome,show]=useState(shouldWelcome);
 useEffect(()=>{if(gift)usePilotIcon();},[]);
 if(introduction&&welcome)return <GiftFlight gift={introduction} home={()=>show(false)}/>;
 return <PlaneApp onGift={()=>show(true)}/>;
}
const params=new URLSearchParams(location.search);
const render=()=>createRoot(document.getElementById('root')!).render(
 invalidGift?<main className="boarding"><h1>Let’s scan your pass again.</h1><a href="./">Open Plane Spotter</a></main>:
 params.has('explore')?<SampleHangar/>:params.has('credits')?<PhotoSources/>:<Adventure/>
);
if(gift?.badge)void prepareBadge().then(render,render);
else render();

