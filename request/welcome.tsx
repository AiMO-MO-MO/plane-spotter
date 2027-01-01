import {ArrowRight,Camera,ChevronDown,LockKeyhole,PlaneTakeoff,Radar,Layers} from 'lucide-react';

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
export function Welcome({begin}:{begin:()=>void}){
 return <div className="welcome">
  <h1>Make them the captain</h1>
  <p>Turn a photo into a captain illustration and plan a first flight over places your child knows.</p>
  <figure className="example">
   <div><img src="../captain-example.webp" width="960" height="480" alt="A smiling girl in a yellow shirt and her matching illustrated captain in a navy flight jacket"/><ArrowRight aria-hidden="true"/></div>
   <figcaption>Fictional example · Created with AI</figcaption>
  </figure>
  <button className="go" onClick={begin}>Plan a first flight <ArrowRight/></button>
  <small className="next">Or use a nickname, a cartoon and a scenic flight.<br/>No photo or address required.</small>
  <section className="highlights">
   <div><PlaneTakeoff/><span><b>Take the controls</b>Fly a simulated route over a favorite park or town.</span></div>
   <div><Radar/><span><b>Look up together</b>Follow radar arrows to find planes in the sky.</span></div>
   <div><Camera/><span><b>Spot a plane</b>Take a photo and see what it might be.</span></div>
   <div><Layers/><span><b>Build a personal collection</b>Flip each card for a photo and aircraft facts.</span></div>
  </section>
  <p className="local-note">Plane photos and cards stay in this browser. Your inviter receives the setup details you send. Encrypted inbox requests expire after 14 days.</p>
  <Privacy/>
 </div>;
}
