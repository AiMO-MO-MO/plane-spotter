import {ArrowRight,Camera,ChevronDown,LockKeyhole,PlaneTakeoff,Radar,Layers} from 'lucide-react';

export function Privacy(){
 return <details className="how"><summary><LockKeyhole/>What stays private?<ChevronDown/></summary>
  <p><b>On this device.</b> Spotting photos are analyzed here. Each collection, including saved photos and approximate sighting locations, lives in this browser. Clearing site data can erase it. You can make an encrypted backup in Grown-ups.</p>
  <p><b>While exploring.</b> Radar and plane matching can send a rounded area or aircraft ID to flight services. Map providers receive the areas you view. Hosting and other online services see normal connection details, including your IP address. The app doesn’t keep a running location history.</p>
  <p><b>Making the gift.</b> The person who invited you can read what you send. The Cloudflare inbox holds the encrypted request for up to 14 days. Ask your inviter to remove it sooner. Files you send separately and saved copies need separate cleanup.</p>
  <p>A photo stays on your phone unless you choose a printed portrait or an AI illustration. With AI permission, the maker can send that photo to OpenAI. A custom stop may be looked up with a map service.</p>
  <p>Keep the pass private. Anyone with the link can see the nickname and artwork. A custom route also needs its flight key. A printed portrait appears on the pass itself.</p>
 </details>;
}
export function Welcome({begin}:{begin:()=>void}){
 return <div className="welcome">
  <div className="fan" aria-label="Example aircraft cards">
   {[['c172','Skyhawk'],['b25','Devil Dog'],['h47','Chinook']].map(([image,name])=><div key={name}><img alt="" src={'../cards/fleet/'+image+'-small.webp'}/>{name}</div>)}
  </div>
  <h1>What just flew over?</h1>
  <p>Turn a plane overhead into a family adventure, starting with a flight made for your child.</p>
  <section className="highlights">
   <div><Camera/><span><b>Spot a plane</b>Take a photo and see what it might be.</span></div>
   <div><Layers/><span><b>Build a personal collection</b>Keep the photo and discover facts on each card.</span></div>
   <div><Radar/><span><b>Look up together</b>Use live radar and arrows to find planes in the sky.</span></div>
   <div><PlaneTakeoff/><span><b>Take the controls</b>Fly a simulated route over a favorite place.</span></div>
  </section>
  <button className="go" onClick={begin}>Plan a first flight <ArrowRight/></button>
  <small className="next">A nickname is enough. Photos and places are optional.</small>
  <p className="local-note">Your collection stays in this browser. Only the setup details you choose go to the person making your gift.</p>
  <Privacy/>
 </div>;
}
