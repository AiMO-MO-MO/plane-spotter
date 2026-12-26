import type {Speck} from './distant';
import {dotAngles,type Direction} from './sightline';
import {signedAngle,dot} from './sky-guide';

export type BurstFrame={recovered?:boolean;at:number;dot:Speck;direction:Direction};
const rad=Math.PI/180;

/** Sensor freshness is checked at capture. All frames must use one north
 * reference. An unknown constant magnetic offset cancels in the differences. */
export function analyzeBurst(frames:BurstFrame[],reference?:'landmarks'){
 const n=frames.length;
 if(n<3||n>5)return;
 const first=frames[0],duration=frames[n-1].at-first.at;
 if(!(duration>=.30&&duration<=1))return;
 const lens=2*Math.tan(32*rad);
 const samples:{time:number;az:number;el:number;x:number}[]=[];
 let pan=0,imageTravel=0,minSpan=Infinity,maxSpan=0,faint=false,duplicates=0,maxOffset=0;
 for(const [i,f] of frames.entries()){
  const d=f.direction,b=d.basis,p=f.dot;
  if(!b||d.zoom==null||d.zoom<.5||d.zoom>12||d.zoom!==first.direction.zoom||
     !!d.magnetic!==!!first.direction.magnetic||d.bearing==null||d.tilt==null||
     d.compassError!=null&&!(d.compassError>=0&&d.compassError<=12)||
     ![f.at,d.bearing,d.tilt,p.right,p.up,p.span,p.pixels].every(Number.isFinite)||
     p.pixels<3||p.span<=0||p.span>.04||Math.hypot(p.right,p.up)>.26)return;
  // A stale bearing paired with another frame's attitude must not look like motion.
  const [east,north,z]=b.forward;
  if(!(Math.abs(signedAngle(Math.atan2(east,north)/rad-d.bearing))<.5&&
       Math.abs(Math.atan2(z,Math.hypot(east,north))/rad-d.tilt)<.5))return;
  const scale=lens/d.zoom;
  const {az,el}=dotAngles(p,d,scale);
  if(az==null||el==null||!Number.isFinite(az)||!(el>=-3&&el<=80))return;
  faint ||= !!p.faint||p.pixels<6;
  minSpan=Math.min(minSpan,p.span);
  maxSpan=Math.max(maxSpan,p.span);
  let x=0;
  if(i){
   const prev=frames[i-1],dt=f.at-prev.at,prior=samples[i-1];
   // Permit one missed frame, never a long gap or a repeated timestamp.
   if(dt<.075||dt>.36)return;
   if(p.right===prev.dot.right&&p.up===prev.dot.up)duplicates++;
   maxOffset=Math.max(maxOffset,Math.hypot(p.right-first.dot.right,p.up-first.dot.up));
   const angle=Math.acos(Math.min(1,dot(b.forward,prev.direction.basis!.forward)))/rad;
   const roll=Math.acos(Math.min(1,dot(b.right,prev.direction.basis!.right)))/rad;
   if(!(angle<=12*dt&&roll<=25*dt))return;
   pan+=angle;
   imageTravel+=Math.hypot(p.right-prev.dot.right,p.up-prev.dot.up)*scale/rad;
   x=prior.x+signedAngle(az-prior.az)*Math.cos((el+prior.el)*rad/2);
  }
  samples.push({time:f.at-first.at,az,el,x});
 }
 // A frozen image plus changing compass readings is not a moving plane.
 const end=frames[n-1].dot;
 const net=Math.hypot(end.right-first.dot.right,end.up-first.dot.up);
 if(maxSpan>minSpan*2.25)return;
 const settled=n>=4&&duration>=.44;
 if(settled&&pan/duration>4&&maxOffset<.0016)return 'unstable';
 const mean=samples.reduce((s,p)=>s+p.time,0)/n;
 let xx=0,xy=0,xz=0;
 for(const p of samples){
  const dt=p.time-mean;
  xx+=dt*dt;xy+=dt*p.x;xz+=dt*p.el;
 }
 const east=xy/xx,up=xz/xx,speed=Math.hypot(east,up);
 // Fit the intercept as well as the slope so one noisy first pixel does
 // not count as a measurement error in every subsequent observation.
 const cx=samples.reduce((s,p)=>s+p.x,0)/n,cy=samples.reduce((s,p)=>s+p.el,0)/n;
 const residuals=samples.map(p=>Math.hypot(p.x-cx-east*(p.time-mean),p.el-cy-up*(p.time-mean)));
 const peak=Math.max(...residuals);
 const rms=Math.hypot(...residuals)/Math.sqrt(n);
 if(settled&&peak>.30&&rms>.19)return 'unstable';
 if(settled&&pan/duration<2.5&&peak<.09&&speed<.14)return 'still';
 // One centroid can repeat when the dot moves less than a pixel.
 // Only independent landmarks and three other distinct steps can rescue it.
 const quantized=reference==='landmarks'&&duplicates===1&&n===5&&net>=.0025&&peak<=.05;
 if(duplicates&&!quantized||net<.0015||imageTravel<.06||peak>(n===3 ? .045 : .14))return;
 // Allow for a few degrees of FOV uncertainty around 64°. Scatter in
 // the phone-compensated observations is converted to a rate using the
 // actual time baseline, including the shorter three-frame case.
 // Stationary landmarks remove pan jitter. Pixel quantization and
 // lens error still matter, particularly on a short burst.
 const precise=reference==='landmarks'&&n>=4&&peak<=.045&&rms<=.025&&pan<2;
 const noise=(precise ? .045 : faint ? .06 : .045)+(n===3 ? .04 : 0);
 const error=(noise+.085*imageTravel)/duration+1.6*rms/Math.sqrt(xx);
 // Stabilized footage supplies independently measured
 // background shifts. A slow approach must still move across the sky,
 // progress consistently and clear the same uncertainty and radar gates.
 const slow=reference==='landmarks'&&n>=4&&(duration>=.58||precise&&duration>=.45)&&peak<=.055&&
  rms<=.032&&speed*duration>=.15&&pan<=2&&minSpan>0&&
  samples.every((p,i)=>!i||(p.x-samples[i-1].x)*east+(p.el-samples[i-1].el)*up>0);
 if(!(speed>=(slow ? .25 : .4)&&speed<=18&&speed>error*(n===3?2:1.65)))return;
 return {east,up,error};
}

export function measureMotion(frames:BurstFrame[]){
 const result=analyzeBurst(frames);
 return typeof result==='object'?result:undefined;
}

// Stillness only conflicts with a predicted crossing, never by itself
// with a slow head-on pass. Inadequate sensor data carries no veto.
export function burstConflict(frames:BurstFrame[]):'unstable'|'still'|undefined{
 const result=analyzeBurst(frames);
 return typeof result==='string'?result:undefined;
}

// Wingbeats can change apparent area rapidly. Blur can too, so this
// signal requires motion corroboration rather than choosing a species.
export function changingShape(frames:BurstFrame[]){
 if(frames.length<4||frames[frames.length-1].at-frames[0].at<.42)return false;
 const widths=frames.map(f=>f.dot.span),areas=frames.map(f=>f.dot.pixels);
 return Math.max(...widths)>=1.4*Math.min(...widths)||Math.max(...areas)>=1.65*Math.min(...areas);
}
