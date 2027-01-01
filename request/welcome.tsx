import {useEffect,useRef,useState} from 'react';
import {ArrowRight,Camera,ChevronDown,LockKeyhole,PlaneTakeoff,Radar,Layers,X,ChevronRight} from 'lucide-react';

export function Privacy(){
 return <details className="how"><summary><LockKeyhole/>What stays private?<ChevronDown/></summary>
  <p><b>Before you send.</b> Choosing a photo or typing a stop keeps it in this form. We don’t use your phone’s location to plan the flight. A nickname, cartoon and scenic flight work without a photo or address.</p>
  <p><b>When you send.</b> Your inviter can read the nickname, choices and any stops or reply email you include. The Cloudflare inbox stores the encrypted request for up to 14 days. Ask your inviter to remove it sooner. That timer doesn’t erase saved files, messages or the finished gift.</p>
  <p><b>Photo choices.</b> The cartoon builder keeps the photo on your device. If you request an AI portrait, your inviter can send a resized copy to OpenAI to draw it. A photo for printing goes to your inviter and appears on the boarding pass.</p>
  <p><b>Your boarding pass.</b> Anyone with the link can see the nickname and artwork. A custom route is encrypted and needs its flight key. This browser can remember the key. Your inviter may keep a copy of the finished gift.</p>
  <p><b>During play.</b> Plane photos are analyzed on this device. The collection and approximate places on saved cards stay in this browser unless you export a backup. Clearing site data can erase them. The app doesn’t keep a running location history.</p>
  <p><b>Online services.</b> Your inviter may look up stops with a map provider. Maps request the areas you view. Radar and matching can send a rounded search area or aircraft ID to flight services. Online services also see connection details such as your IP address.</p>
 </details>;
}

const screens=[
 {id:'snap',label:'Spot a plane',icon:Camera,tip:'Snap a photo or choose one you already have. Plane Spotter looks for a likely match using the picture and nearby flights.'},
 {id:'radar',label:'What’s flying?',icon:Radar,tip:'Tap a plane on the radar and follow the arrows on your phone to find it in the sky.'},
 {id:'collect',label:'Collect cards',icon:Layers,tip:'Save a sighting to add a card to your collection. Learn how the plane flies and flip the card to see your photo.'},
 {id:'fly',label:'Take the controls',icon:PlaneTakeoff,tip:'Steer from the cockpit on a simulated flight. Tap Back on path to rejoin the route.'}
] as const;

function Screen({id}:{id:string}){
 const mount=useRef<HTMLDivElement>(null);
 useEffect(()=>{
  const el=mount.current,template=document.getElementById('demo-'+id);
  if(!el||!(template instanceof HTMLTemplateElement))return;
  const root=el.shadowRoot??el.attachShadow({mode:'open'});
  root.replaceChildren(template.content.cloneNode(true));
  const shot=root.querySelector<HTMLElement>('.shot')!;
  const resize=()=>{shot.style.transform='scale('+el.clientWidth/360+')';};
  const watch=new ResizeObserver(resize);
  resize();watch.observe(el);
  return ()=>watch.disconnect();
 },[id]);
 return <div ref={mount} className="screen" aria-hidden="true"/>;
}

export function Welcome({begin}:{begin:()=>void}){
 const [active,select]=useState(0);
 const dialog=useRef<HTMLDialogElement>(null);
 const current=screens[active];
 return <div className="welcome">
  <h1>Turn a flyover into an adventure</h1>
  <p>See a plane, snap a photo and collect its card.</p>
  <div className="tour-grid">
   {screens.map(({id,label,icon:Icon},i)=><button className={'demo '+id} key={id} aria-label={'Preview '+label} onClick={()=>{select(i);dialog.current?.showModal();}}>
    <Screen id={id}/><span><Icon size={18}/>{label}</span>
   </button>)}
  </div>
  <small className="tour-note">Tap a screen to explore the app.</small>
  <button className="go" onClick={begin}>Plan a first flight <ArrowRight/></button>
  <small className="next">Make your child the captain and fly over favorite places. A nickname is enough to start.</small>
  <p className="local-note">Saved plane photos and cards stay in the browser used to play. Setup requests expire from the inbox after 14 days.</p>
  <Privacy/>
  <dialog className="demo-dialog" ref={dialog} aria-labelledby="demo-title" onClick={e=>{if(e.target===dialog.current)dialog.current.close();}}>
   <div>
    <header><h2 id="demo-title">{current.label}</h2><button aria-label="Close preview" onClick={()=>dialog.current?.close()}><X/></button></header>
    <Screen id={current.id}/>
    <p>{current.tip}</p>
    <div className="tour-end"><small>Example {active+1} of 4</small>
     <button onClick={()=>{if(active<3)select(active+1);else dialog.current?.close();}}>{active===3?'Done':'Next'}<ChevronRight size={19}/></button></div>
   </div>
  </dialog>
 </div>;
}
