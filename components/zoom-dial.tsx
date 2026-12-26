'use client';
import type {useCameraZoom} from '../hooks/use-camera-zoom';

export default function ZoomDial({control}:{control:ReturnType<typeof useCameraZoom>}){
 const {zoom,change}=control;
 const active=zoom<1.5?1:zoom<3?2:4;
 return <div className="zoom-dial" role="group" aria-label="Camera zoom">
  {[1,2,4].map(n=><button type="button" key={n} aria-label={'Zoom '+n+' times'} aria-pressed={active===n}
   onClick={()=>change(n)}>{active===n?Number(zoom.toFixed(1)):n}×</button>)}
 </div>;
}
