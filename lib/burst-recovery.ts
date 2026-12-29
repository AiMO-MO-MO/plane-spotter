import {candidate,isolatedCore,hazeCore} from './field-detector';
import {shift} from './field-landmarks';
import {stabilize,type Sample} from './field-analysis';
import {analyzeBurst,type BurstFrame} from './burst-motion';
import type {Direction} from './sightline';
import type {Speck} from './distant';

// A second detector gets no vote on a single image. Retain just one
// luminance patch while the camera is open, then discard it.
export function burstSampler(){
 const samples:Sample[]=[];
 const gaps=new Map<number,Speck>();
 let prev:Uint8Array|undefined;
 function measure(ms:number,direction:Direction){
  return (data:Uint8ClampedArray,w:number,h:number,side:number,current?:Speck)=>{
   // Preserve native pixel spacing on a 4K camera. Bound the work by
   // cropping symmetrically around the aiming ring, never downsampling.
   if(w*h>900000){
    const x=Math.max(0,Math.ceil((w-940)/2)),y=Math.max(0,Math.ceil((h-940)/2));
    const width=w-2*x,height=h-2*y;
    const crop=new Uint8ClampedArray(width*height*4);
    for(let row=0;row<height;row++){
     const i=((row+y)*w+x)*4;
     crop.set(data.subarray(i,i+width*4),row*width*4);
    }
    data=crop;w=width;h=height;
   }
   const trial=current??candidate(data,w,h,side)??undefined;
   const gray=new Uint8Array(w*h);
   for(let i=0,j=0;i<gray.length;i++,j+=4)gray[i]=(data[j]+2*data[j+1]+data[j+2])>>2;
   const move=prev&&shift(prev,gray,w,h);
   prev=gray;
   const point=trial??isolatedCore(gray,w,h,side);
   const anchor=samples[0]?.trial;
   if(!point&&anchor&&samples.length<4){
    const weak=hazeCore(gray,w,h,side,anchor);
    if(weak)gaps.set(samples.length,weak);
   }
   samples.push({ms,direction,current,trial:point,offset:move?{dx:move.dx/side,dy:move.dy/side}:undefined});
  };
 }
 return {measure,finish(){prev=undefined;bridgeHaze(samples,gaps);gaps.clear();return samples;}};
}

// Permit a weak measurement only between independent sightings, never as
// a guessed point, a new target, or a substitute for the saved shutter.
export function bridgeHaze(samples:Sample[],gaps:Map<number,Speck>){
 if(!gaps.size)return;
 const anchors=samples.filter(s=>s.trial);
 if(anchors.length<3)return;
 for(const [i,dot] of gaps){
  const s=samples[i];
  if(!s||s.trial)continue;
  const a=anchors.findLast(other=>other.ms<s.ms);
  const b=anchors.find(other=>other.ms>s.ms);
  if(!a?.trial||!b?.trial)continue;
  const f=(s.ms-a.ms)/(b.ms-a.ms);
  const dx=dot.right-a.trial.right-f*(b.trial.right-a.trial.right);
  const dy=dot.up-a.trial.up-f*(b.trial.up-a.trial.up);
  if(f>0&&f<1&&Math.hypot(dx,dy)<=.004)s.trial=dot;
 }
}

export function recoverMotion(samples:Sample[],start:number){
 if(samples.length<4||samples[0].ms!==0||samples.filter(s=>s.trial).length<4)return;
 // A local contrast patch can also be a passing bird. Require it to
 // be visible in the saved frame before considering its movement.
 if(!samples[0].trial&&samples.some(s=>s.trial?.isolated))return;
 const adjusted=stabilize(samples);
 function fit(fixed:boolean){
  const frames:BurstFrame[]=[];
  for(const [i,s] of samples.entries()){
   const direction=fixed?adjusted?.[i]:s.direction;
   if(s.trial&&direction)frames.push({at:s.ms/1000,dot:s.trial,direction});
  }
  if(frames.length<4||frames[0].at>.35)return;
  const value=analyzeBurst(frames,fixed?'landmarks':undefined);
  if(typeof value!=='object')return value;
  return {motion:value,late:{...frames[0],at:start+frames[0].at,recovered:true}};
 }
 const raw=fit(false),fixed=adjusted&&fit(true);
 // A stationary background or a different track must not become a plane
 // because of inconsistent phone movement.
 if(fixed==='still'||fixed==='unstable'||raw==='still')return;
 if(typeof fixed==='object'){
  if(typeof raw==='object'&&Math.hypot(raw.motion.east-fixed.motion.east,raw.motion.up-fixed.motion.up)>
    raw.motion.error+fixed.motion.error+.15)return;
  return fixed;
 }
 return typeof raw==='object'?raw:undefined;
}

// A reliable background can correct the phone even if the original photo
// already had a dot. Compare the same detections, never swap in another dot.
export function reviewBurst(frames:BurstFrame[],samples:Sample[]|undefined,fleeting?:boolean){
 if(fleeting)return 'unstable' as const;
 const raw=analyzeBurst(frames);
 if(samples?.length===5&&frames.length===3&&samples[0].current&&typeof raw!=='object')return 'unstable' as const;
 if(!samples?.[0]?.current||frames.length<4||raw==='still')return raw;
 const adjusted=stabilize(samples);
 if(!adjusted)return raw;
 const corrected=samples.flatMap((s,i)=>s.current?[{dot:s.current,direction:adjusted[i],at:s.ms/1000}]:[]);
 const fixed=analyzeBurst(corrected,'landmarks');
 if(fixed==='still'||fixed==='unstable')return fixed;
 if(!fixed)return raw;
 if(typeof raw==='object'&&Math.hypot(fixed.east-raw.east,fixed.up-raw.up)>fixed.error+raw.error+.15)
  return 'unstable' as const;
 return fixed;
}
