import {recoverMotion,reviewBurst} from '../lib/burst-recovery';
import {useCallback,useRef,useState,type RefObject} from 'react';
import {captureBurst} from '../lib/burst-camera';
import {changingShape} from '../lib/burst-motion';
import type {Direction} from '../lib/sightline';
import {useCameraZoom} from './use-camera-zoom';

type Reading={time:number;direction:Direction};

// Both cameras have one shutter. Extra frames are reduced to a local
// motion estimate before handing the original photo to the identifier.
export function useBurstCamera(video:RefObject<HTMLVideoElement|null>,ready:boolean){
 const operation=useRef<AbortController|null>(null);
 const [frameCount,setFrameCount]=useState(0);
 const [sampling,setSampling]=useState(false);
 const zoom=useCameraZoom(video,ready,sampling);
 const cancel=useCallback(()=>{
  operation.current?.abort();
  operation.current=null;
  setSampling(false);
 },[]);
 async function shoot(read:()=>Reading|null){
  const frame=video.current;
  if(!ready||!frame||operation.current)return;
  const control=operation.current=new AbortController();
  setFrameCount(0);setSampling(true);
  const sample=()=>{
   const reading=read();
   return reading&&{time:reading.time,direction:{...reading.direction,zoom:zoom.zoom}};
  };
  try{
   const result=await captureBurst(frame,zoom.digital,sample,control.signal,setFrameCount);
   if(!result||control.signal.aborted||document.hidden)return;
   const {photo,takenAt,dot,frames}=result;
   const analysis=reviewBurst(frames,result.samples,result.fleeting);
   if(!dot&&analysis==null&&result.samples){
    const rescue=recoverMotion(result.samples,Date.parse(takenAt)/1000);
    if(rescue)return {photo,takenAt,dot,...rescue,conflict:undefined} as const;
   }
   const motion=typeof analysis==='object'?analysis:undefined;
   const conflict=!motion&&dot&&changingShape(frames)?'unstable':typeof analysis==='string'?analysis:undefined;
   // A late track may support a model only after a motion cross-check.
   // Do not pass a later dot off as a measurement of the saved JPEG.
   const late=!dot&&motion&&frames.length>=3?frames[0]:undefined;
   return {photo,takenAt,dot,motion,conflict,late} as const;
  }finally{
   if(operation.current===control){
    operation.current=null;
    setSampling(false);
   }
  }
 }
 return {cancel,shoot,sampling,zoom,frameCount};
}
