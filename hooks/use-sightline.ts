import {useEffect,useRef,useCallback} from 'react';
import {cameraAttitude} from '../lib/sky-guide';
import type {Direction} from '../lib/sightline';
import {photoMotionPermission} from '../lib/phone-permissions';

export function useSightline(active:boolean){
 const last=useRef<{time:number;direction:Direction}|null>(null);
 const detach=useRef<(()=>void)|null>(null);
 const stop=useCallback(()=>{
  detach.current?.();detach.current=null;last.current=null;
 },[]);
 useEffect(()=>{if(!active)stop();},[active,stop]);
 useEffect(()=>stop,[stop]);
 function start(){
  stop();
  if(!window.DeviceOrientationEvent||document.hidden)return;
  const sample=cameraAttitude();
  function read(event:Event){
   if(document.hidden)return;
   const time=Date.now();
   const result=sample(event as DeviceOrientationEvent,window.screen.orientation?.angle??window.orientation??0,time);
   if(result)last.current={time,direction:result.direction};
  }
  function remove(){
   window.removeEventListener('deviceorientation',read);
   window.removeEventListener('deviceorientationabsolute',read);
  }
  // Listen during camera startup to get the natural lifting motion.
  detach.current=remove;
  window.addEventListener('deviceorientation',read);
  window.addEventListener('deviceorientationabsolute',read);
  void photoMotionPermission(window.DeviceOrientationEvent as typeof DeviceOrientationEvent & {
   requestPermission?:(absolute?:boolean)=>Promise<string>
  }).then(ok=>{if(!ok&&detach.current===remove)stop();});
 }
 function direction(zoom:number):Direction{
  const shot=last.current;
  const age=shot?Date.now()-shot.time:Infinity;
  return shot&&age>=0&&age<1200&&!document.hidden?{...shot.direction,zoom}:{zoom};
 }
 return {direction,start,reading:()=>last.current};
}
