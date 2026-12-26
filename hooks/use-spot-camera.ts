'use client';
import {useCallback,useEffect,useRef,useState} from 'react';

import {useBurstCamera} from './use-burst-camera';
export function useSpotCamera(openPhoneCamera:()=>void) {
 const [state,setState]=useState<'closed'|'opening'|'ready'|'failed'>('closed');
 const preview=useRef<HTMLVideoElement|null>(null);
 const {zoom,cancel,shoot,sampling,frameCount}=useBurstCamera(preview,state==='ready');
 const stream=useRef<MediaStream|null>(null);
 const generation=useRef(0);

 const release=useCallback(()=>{
  cancel();
  ++generation.current;
  stream.current?.getTracks().forEach(track=>track.stop());
  stream.current=null;
  if(preview.current)preview.current.srcObject=null;
 },[cancel]);

 const close=useCallback(()=>{release();setState('closed');},[release]);
 const fail=useCallback(()=>{release();setState('failed');},[release]);

 const startPreview=useCallback((video:HTMLVideoElement,media:MediaStream)=>{
  const turn=generation.current;
  video.srcObject=media;
  void video.play().then(()=>{
   if(turn===generation.current)setState('ready');
  }).catch(()=>{
   if(turn===generation.current)fail();
  });
 },[fail]);

 const attachPreview=useCallback((video:HTMLVideoElement|null)=>{
  preview.current=video;
  if(video&&stream.current)startPreview(video,stream.current);
 },[startPreview]);

 useEffect(()=>{
  const hide=()=>{if(document.hidden)close();};
  document.addEventListener('visibilitychange',hide);
  return()=>{document.removeEventListener('visibilitychange',hide);release();};
 },[close,release]);

 useEffect(()=>{
  if(state!=='opening')return;
  // Releasing advances the generation. Stop a late camera stream on arrival.
  const timer=setTimeout(fail,12000);
  return ()=>clearTimeout(timer);
 },[state,fail]);

 async function open(onStart?:()=>void){
  if(!navigator.mediaDevices?.getUserMedia){openPhoneCamera();return;}
  onStart?.();
  release();
  const turn=generation.current;
  setState('opening');
  try{
   const media=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:'environment',width:{ideal:3840},height:{ideal:2160}}});
   if(turn!==generation.current){media.getTracks().forEach(track=>track.stop());return;}
   stream.current=media;
   media.getVideoTracks()[0]?.addEventListener("ended",()=>{if(turn===generation.current)fail();},{once:true});
   if(preview.current)startPreview(preview.current,media);
  }catch{
   if(turn===generation.current)fail();
  }
 }

 async function take(read:Parameters<typeof shoot>[0]){
  if(sampling||!stream.current)return;
  const id=generation.current;
  const result=await shoot(read).catch(()=>undefined);
  if(generation.current!==id||document.hidden)return;
  if(!result){fail();return;}
  close();
  return result;
 }
 return {state,zoom,sampling,frameCount,open,close,attachPreview,take};
}
