import {burstSampler} from './burst-recovery';
import type {Sample} from './field-analysis';
import {frameCrop,snapshot} from './camera-frame';
import {inspectSky,type Speck} from './distant';
import type {Direction} from './sightline';
import type {BurstFrame} from './burst-motion';

type Reading={time:number;direction:Direction};
type Shot={fleeting?:boolean;photo:string;takenAt:string;dot?:Speck;frames:BurstFrame[];samples?:Sample[]};

function usable(reading:Reading|null,now:number):reading is Reading{
 if(!reading||!(now>=reading.time&&now-reading.time<100))return false;
 const {bearing,tilt,zoom,basis,compassError}=reading.direction;
 return !!basis&&Number.isFinite(bearing)&&Number.isFinite(tilt)&&zoom!=null&&zoom>=1&&zoom<=12&&
  (compassError==null||compassError>=0&&compassError<=12);
}

// The saved photo and its timestamp always belong to the original shutter.
// Extra frames supply only transient sky positions, never another encoded photo.
export async function captureBurst(video:HTMLVideoElement,digital:number,sample:()=>Reading|null,
 signal:AbortSignal,onFrame?:(count:number)=>void):Promise<Shot|undefined>{
 if(signal.aborted||document.hidden||video.readyState<2)return;
 const {videoWidth,videoHeight,clientWidth,clientHeight,srcObject}=video;
 const track=(srcObject as MediaStream|null)?.getVideoTracks?.()[0];
 const lens=()=>{try{return (track?.getSettings?.() as {zoom?:number}|undefined)?.zoom;}catch{return undefined;}};
 const frameCount=()=>{
  try{
   const stats=video.getVideoPlaybackQuality?.();
   return stats&&stats.totalVideoFrames-(stats.droppedVideoFrames||0);
  }catch{return undefined;}
 };
 const initialLens=lens();
 const read=()=>{try{return sample();}catch{return null;}};
 const started=Date.now(),first=read();
 let sampler=usable(first,started)?burstSampler():undefined;
 let playback=video.currentTime,sequence=frameCount();
 let dot:Speck|undefined,photo:string|undefined;
 try{photo=snapshot(video,digital,box=>{dot=inspectSky(video,box,first?sampler?.measure(0,first.direction):undefined);});}
 catch{return;}
 if(!photo||signal.aborted||document.hidden)return;
 // Keep transient offsets even when the shutter already saw the dot.
 // The last gray patch is released by finish(), never saved to the card.
 const frames:BurstFrame[]=[];
 const shot:Shot={photo,takenAt:new Date(started).toISOString(),dot,frames};
 onFrame?.(1);
 const remaining=900-(Date.now()-started);
 if(!usable(first,started)||video.paused||video.ended||remaining<=0)return shot;
 const zoom=first.direction.zoom;
 // Keep looking after an empty first frame. Late detections retain their own time and direction.
 if(dot)frames.push({at:started/1000,dot,direction:{...first.direction}});
 const crop=frameCrop(videoWidth,videoHeight,clientWidth,clientHeight,digital);

 return new Promise(resolve=>{
  let invalid=false;
  let last=started,sensorTime=first.time,attempts=0,ended=false;
  let useCallbacks=typeof video.requestVideoFrameCallback==='function';
  let presented=0,mediaTime=-Infinity;
  let callback:number|undefined,poll:ReturnType<typeof setTimeout>|undefined;
  const timeout=setTimeout(()=>finish(),remaining);
  function finish(cancel=false){
   if(ended)return;
   ended=true;
   clearTimeout(timeout);clearTimeout(poll);
   cancelFrame();
   signal.removeEventListener('abort',cancelShot);
   document.removeEventListener('visibilitychange',visibility);
   const samples=sampler?.finish();
   if(!invalid&&!cancel&&samples?.length)shot.samples=samples;
   // Four or five fresh views but only one or two detections are
   // weaker evidence than a single photo with no usable burst at all.
   if(!invalid&&dot&&attempts>=3&&frames.length<3)shot.fleeting=true;
   if(frames.length<3)frames.length=0;
   resolve(cancel||signal.aborted||document.hidden?undefined:shot);
  }
  function cancelShot(){finish(true);}
  function visibility(){if(document.hidden)cancelShot();}
  function cancelFrame(){
   if(callback==null)return;
   try{video.cancelVideoFrameCallback?.(callback);}catch{/* detached video */}
   callback=undefined;
  }
  function schedule(){
   if(useCallbacks){
    try{
     callback=video.requestVideoFrameCallback((time,info)=>{
      if(!useCallbacks||ended)return;
      clearTimeout(poll);
      callback=undefined;
      if(time-info.presentationTime>100)return schedule();
      // A few camera drivers expose callbacks but omit the counters.
      // Require independently measured playback progress in that case.
      if(!Number.isFinite(info.mediaTime)||!Number.isFinite(info.presentedFrames)){
       useCallbacks=false;return tick();
      }
      tick(info);
     });
     // A live stream can expose the callback API but stop sending events.
     poll=setTimeout(()=>{
      useCallbacks=false;
      cancelFrame();
      tick();
     },210);
     return;
    }catch{useCallbacks=false;}
   }
   poll=setTimeout(()=>tick(),160);
  }
  function tick(info?:VideoFrameCallbackMetadata){
   if(ended)return;
   if(signal.aborted||document.hidden)return cancelShot();
   const now=Date.now();
   if(now-started>=900||now<last||video.paused||video.ended)return finish();
   try{
    // MediaStream timestamps and the element's playback clock need not
    // have the same origin. Never compare one directly with the other.
    if(info){
     if(!(info.mediaTime>mediaTime&&info.presentedFrames>presented))return schedule();
     mediaTime=info.mediaTime;presented=info.presentedFrames;
    }
    if(now-last<150||video.readyState<2)return schedule();
    const count=frameCount();
    if(!info){
     const advanced=count!=null&&sequence!=null&&(count>0||sequence>0)?
      count>sequence:video.currentTime>playback;
     if(!advanced)return schedule();
    }
    playback=video.currentTime;sequence=count;
    const reading=read();
    // A queued hardware zoom change can alter the crop even while the
    // requested total zoom stays constant.
    if(video.srcObject!==srcObject||video.videoWidth!==videoWidth||video.videoHeight!==videoHeight||
       video.clientWidth!==clientWidth||video.clientHeight!==clientHeight||lens()!==initialLens||
       reading&&reading.direction.zoom!==zoom){
     invalid=true;frames.length=0;return finish();
    }
    if(!usable(reading,now)||reading.time<=sensorTime)return schedule();
    sensorTime=reading.time;last=now;
    const point=inspectSky(video,crop,sampler?.measure(now-started,reading.direction));
    if(point)frames.push({at:now/1000,dot:point,direction:{...reading.direction}});
    attempts++;onFrame?.(1+attempts);
    if(attempts>=4||now-started>=750)return finish();
    schedule();
   }catch{finish();}
  }
  signal.addEventListener('abort',cancelShot);
  document.addEventListener('visibilitychange',visibility);
  try{schedule();}catch{finish();}
 });
}
