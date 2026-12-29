import type {Tour} from './family-trip';
import type {Fix} from './planes';

// A range control can stringify its maximum a few decimals short. Snap
// the last millisecond to the endpoint so a completed seek shows arrival.
export function flightTime(start:number,end:number,offset:number){
 const target=start+Math.max(0,offset);
 return target>=end-.001?end:target;
}

// The pocket map is at most 82 pixels wide. Preserve turns and every pass,
// but avoid projecting thousands of nearly collinear fixes every frame.
// Never decimate recorded sightings, camera positions or the actual 3D path.
export function pocketMap(fixes:Fix[],tour?:Tour){
 if(!tour||fixes.length<=320)return fixes;
 const stops=new Set(tour.marks.map(m=>m.index)),stride=Math.ceil(fixes.length/240);
 let last=0;
 return fixes.filter((p,i)=>{
  const turn=Math.abs(((p.heading??0)-(fixes[last].heading??0)+540)%360-180);
  if(i>0&&i<fixes.length-1&&i-last<stride&&turn<5&&!stops.has(i))return false;
  last=i;return true;
 });
}

// Start only one base map. Slow metadata can fall back to streets once;
// a late response must not replace a working map mid-flight.
export function sceneryStart(streets:()=>void,show:()=>void){
 let active=true,layer=false,visible=false;
 const reveal=()=>{
  if(!active||visible)return;
  clearTimeout(revealTimer);
  visible=true;
  show();
 };
 function attach(add:()=>void){
  if(!active||layer)return;
  clearTimeout(layerTimer);
  add();
  layer=true;
  // On a busy connection keep the sketch for only a short time.
  revealTimer=setTimeout(reveal,1250);
 }
 const fallback=()=>attach(streets);
 const layerTimer=setTimeout(fallback,1600);
 // Wait for the first useful frame, but never indefinitely.
 let revealTimer:ReturnType<typeof setTimeout>|undefined;
 // The frame that installed the layer can still describe the previous globe.
 let frames=0;
 return {
  attach,fallback,
  rendered:(ready:boolean)=>{if(layer&&++frames>=2&&ready)reveal();},
  dispose:()=>{
   active=false;
   clearTimeout(layerTimer);
   clearTimeout(revealTimer);
  }
 };
}

// Don't spend scarce tile requests chasing fine details on accelerated
// transitions. Refine before approaching any stop, departure or arrival.
export function detailError(tour:Tour|undefined,time:number,moving:boolean,mode:string){
 if(!moving||mode==='map')return 1.05;
 if(!tour)return 1.25;
 if(time<5||tour.duration-time<7||tour.marks.some(m=>Math.abs(m.at-time)<11))return 1.05;
 return 2.25;
}
