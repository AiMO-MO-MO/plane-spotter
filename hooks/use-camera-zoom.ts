'use client';
import {useEffect,useRef,useState,type RefObject} from 'react';
import {clampZoom,lensStep} from '../lib/camera-frame';

export function useCameraZoom(video:RefObject<HTMLVideoElement|null>,ready:boolean,frozen=false){
 const [zoom,setZoom]=useState(1),[lens,setLens]=useState(1);
 const current=useRef(1);
 function change(amount:number){
  if(frozen&&ready)return;
  current.current=clampZoom(amount);setZoom(current.current);
 }
 useEffect(()=>{
  if(!ready){change(1);setLens(1);return;}
  if(frozen)return;
  const node=video.current;
  const surface=node?.closest<HTMLElement>('.camera-surface');
  if(!surface)return;
  let start=0,base=1;
  const gap=(t:TouchList)=>Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY);
  const pinch=(e:TouchEvent)=>{
   if(e.touches.length!==2){start=0;return;}
   if(e.cancelable)e.preventDefault();
   const distance=gap(e.touches);
   if(!start){start=distance;base=current.current;return;}
   change(base*Math.pow(distance/start,.72));
  };
  const prevent=(e:Event)=>{if(e.cancelable)e.preventDefault();};
  const touch=['touchstart','touchmove','touchend','touchcancel'] as const;
  const gestures=['gesturestart','gesturechange'];
  for(const event of touch)surface.addEventListener(event,pinch,{passive:false});
  for(const event of gestures)surface.addEventListener(event,prevent,{passive:false});
  return ()=>{
   for(const event of touch)surface.removeEventListener(event,pinch);
   for(const event of gestures)surface.removeEventListener(event,prevent);
  };
 },[ready,video,frozen]);

 // Pinching responds instantly. Let a supported camera take over after the gesture settles.
 useEffect(()=>{
  if(!ready||frozen)return;
  const track=(video.current?.srcObject as MediaStream|null)?.getVideoTracks()[0];
  if(!track)return;
  let value:number|undefined;
  try{
   const capabilities=track.getCapabilities?.() as {zoom?:{min:number;max:number;step?:number}}|undefined;
   value=lensStep(zoom,capabilities?.zoom);
   if(value==null)return;
   const actual=(track.getSettings?.() as {zoom?:number}|undefined)?.zoom;
   if(actual&&actual>=1&&Number.isFinite(actual))setLens(actual);
  }catch{return;}
  const timer=setTimeout(async()=>{
   try{
    await track.applyConstraints({advanced:[{zoom:value} as MediaTrackConstraintSet]});
    if((video.current?.srcObject as MediaStream|null)?.getVideoTracks()[0]!==track)return;
    const actual=(track.getSettings() as {zoom?:number}).zoom;
    if(actual&&actual>=1&&Number.isFinite(actual))setLens(actual);
   }catch{/* Continue with the centered crop when a camera declines hardware zoom. */}
  },140);
  return()=>clearTimeout(timer);
 },[zoom,ready,video,frozen]);
 // While zooming back out the hardware may still be at 4x. The displayed
 // crop and sightline must agree until the lens actually moves.
 return {zoom:Math.max(zoom,lens),lens,digital:Math.max(1,zoom/lens),change};
}
