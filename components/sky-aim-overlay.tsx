import {ArrowUp,Crosshair,Plane,Helicopter} from 'lucide-react';
import {skyMarker,type aimAt} from '../lib/sky-guide';
export default function SkyAimOverlay({guidance,zoom,rotor,aspect}:{rotor:boolean;zoom:number;aspect:number;guidance:ReturnType<typeof aimAt>|null}) {
 const m=guidance?skyMarker(guidance,zoom,aspect):null,Icon=rotor?Helicopter:Plane;
 // Leave space for the turn hint and shutter below the crosshair.
 const top=m?(m.inView?50+(m.top-50)*.52:m.top):50;
 const arrowTop=top>50?'min('+top+'%, max(60%, calc(100% - 288px)))':top+'%';
 const diameter=guidance?Math.min(132,64+Math.hypot(guidance.horizontal,guidance.vertical)*zoom*1.65):130;
 return <div className="sky-marker-layer" aria-hidden="true">
  <div className="sky-boresight"><Crosshair size={108} strokeWidth={1}/></div>
  {m&&m.inView&&<div className="sky-target-bracket" style={{left:m.left+'%',top:m.top+'%',width:diameter,height:diameter}}>
   <i/><i/><i/><i/><Icon className="aim-silhouette" size={32} strokeWidth={2}/>
  </div>}
  {m&&!guidance?.aligned&&<div className="sky-hud-arrow" style={{left:(m.inView?50+(m.left-50)*.52:m.left)+'%',top:arrowTop,transform:'translate(-50%,-50%) rotate('+m.rotation+'deg)'}}>
   <ArrowUp size={44} strokeWidth={3.4}/>
  </div>}
 </div>;
}
