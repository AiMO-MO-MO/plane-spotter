import {analyzeBurst,type BurstFrame} from './burst-motion';
import {distantModel,radarClue,skyKind,type SkyKind,type Direction} from './sightline';
import {cameraBasis,dot as product,signedAngle,type Observer} from './sky-guide';
import {trueDirection} from './true-north';
import {TYPES,type Contact} from './planes';
import {planeDiscovery,radarModelCodes} from './plane-discovery';
import type {FieldDot} from './field-detector';
import type {Speck} from './distant';

export type Sample={
 ms:number; direction?:Direction; current?:Speck; trial?:FieldDot;
 offset?:{dx:number;dy:number}; // Fraction of the visible long side, positive down.
};
export type Truth='Plane'|'Helicopter'|'Bird'|'Empty'|'Unsure';
// Compile the adult test picker and accepted predictions from the same
// curated catalogs. No names or identification strings come from a feed.
export const fieldCodes=[...new Set([...Object.keys(TYPES),...radarModelCodes])]
 .filter(code=>/^[A-Z0-9]{2,5}$/.test(code)&&!['SST','MIL','JET','PROP','GLID','HELI'].includes(code));
const codes=new Set(fieldCodes);
export function model(code?:string|null){
 return code&&codes.has(code)?code:null;
}
export function fieldName(code:string){
 if(!model(code))return 'Unknown aircraft';
 return TYPES[code]?.name||planeDiscovery({type:code}).model||code;
}
function family(type:string){
 const icon=planeDiscovery({type,engines:TYPES[type]?.engines}).icon;
 return ({helicopter:'HELI',jet:'JET',vintage:'VINTAGE',prop:'PROP',military:'MIL',glider:'GLID'} as Record<string,string>)[icon]||'';
}
const rad=Math.PI/180;
// Keep the shutter heading. Only replace later relative pan when stationary
// background landmarks agree, with a measured attitude on every frame.
export function stabilize(samples:Sample[]){
 const first=samples[0]?.direction;
 if(!first?.basis||first.bearing==null||first.tilt==null||!first.zoom||samples.length<4)return;
 const result=[first];
 let bearing=first.bearing,tilt=first.tilt;
 const scale=2*Math.tan(32*rad)/first.zoom/rad;
 for(let i=1;i<samples.length;i++){
  const {direction:d,offset}=samples[i],prev=result[i-1];
  if(!offset||!d?.basis||d.tilt==null||d.bearing==null||d.zoom!==first.zoom||
     d.magnetic!==first.magnetic||Math.abs(tilt)>76||
     product(first.basis.right,d.basis.right)<.996)return;
  const roll=Math.atan2(prev.basis!.right[2],prev.basis!.up[2]);
  const {dx,dy}=offset;
  bearing+=(-dx*Math.cos(roll)-dy*Math.sin(roll))*scale/Math.cos(tilt*rad);
  tilt+=(-dx*Math.sin(roll)+dy*Math.cos(roll))*scale;
  if(!(Math.abs(signedAngle(bearing-d.bearing))<=3&&Math.abs(tilt-d.tilt)<=2))return;
  const r=Math.atan2(d.basis.right[2],d.basis.up[2]);
  result.push({...d,bearing,tilt,basis:cameraBasis(-bearing,90+tilt,0,-r/rad)});
 }
 return result;
}
export function assess(samples:Sample[],at:number,origin:Observer|null,traffic:Contact[]|null){
 const shutter=samples[0];
 const direction=shutter.direction&&trueDirection(shutter.direction,origin,at);
 const compass=direction?.bearing==null?'missing':(direction.compassError??0)>6?'weak':'ready';
 const gps=!origin?'missing':origin.inTransit?'moving':Math.abs(at-origin.timestamp)>=15000?'stale':
  origin.accuracy>60||origin.altitude==null?'weak':'ready';
 const fixed=stabilize(samples);
 function run(key:'current'|'trial',adjusted=false){
  const hits=samples.filter(s=>s[key]).length;
  const start=shutter[key];
  const frames:BurstFrame[]=[];
  for(const [i,s] of samples.entries()){
   const d=adjusted?fixed?.[i]:s.direction;
   if(s[key]&&d?.basis&&d.bearing!=null)frames.push({at:s.ms/1000,direction:d,dot:s[key]});
  }
  const motion=start&&frames.length>=4&&frames[0].at===0?analyzeBurst(frames,adjusted?'landmarks':undefined):undefined;
  const state=adjusted&&!fixed?'no landmarks':!start?'no first dot':compass==='missing'?'no heading':frames.length<4?'too few readings':
   typeof motion==='object'?'moving':motion||'unclear';
  const hit=origin&&gps==='ready'&&compass==='ready'&&traffic&&typeof motion==='object'?
   distantModel(start,traffic,at/1000,{direction,origin,motion,
    // Allow two degrees for elevation uncertainty. Cap the combined
    // offset even if a compass reports a large error.
    motionRadiusDeg:Math.min(4,Math.hypot(direction?.compassError??3,2))
   },family):undefined;
  return {hits:adjusted&&!fixed?0:hits,state,type:hit?.score===42?model(hit.type):null};
 }
 const current=run('current'),trial=run('trial'),corrected=run('trial',true);
 const conflict=!!(trial.type&&corrected.type&&trial.type!==corrected.type);
 // A late dot or short burst can support a kind, never a model.
 // Recompute the viewing ray and traffic time for the first usable frame.
 const estimate=conflict?null:trial.type||corrected.type;
 const radar=!estimate&&!conflict&&origin&&traffic?radarClue(traffic,at/1000,{origin,direction},family):null;
 let possible:SkyKind|null=null;
 if(radar&&origin&&traffic&&trial.state!=='unstable'&&corrected.state!=='unstable'){
  const frames:BurstFrame[]=[];
  for(const s of samples){
   if(s.trial&&s.direction?.basis&&s.direction.bearing!=null)
    frames.push({at:s.ms/1000,dot:s.trial,direction:s.direction});
  }
  const first=frames[0],motion=analyzeBurst(frames);
  if(typeof motion==='object'&&first.at>=0&&first.at<=.35){
   const aim=trueDirection(first.direction,origin,at+first.at*1000);
   const hit=distantModel(first.dot,traffic,at/1000+first.at,{origin,direction:aim,motion,motionRadiusDeg:3},family);
   if(hit?.score===42&&family(hit.type)===radar)possible=radar;
  }
 }
 return {current,trial,corrected,conflict,reflections:samples.filter(s=>s.trial?.reflection).length,estimate,
  possible,radar:possible?null:radar,compass,gps,traffic:traffic?.length??null,aligned:!!fixed};
}

export type Result=ReturnType<typeof assess>&{
 frames:number; spanMs:number; firstMs:number; sampleMs:number; zoom:number; lens:number|null;
 width:number; height:number; dotPx:number|null; label:Truth; known:string|null;
};
// Clipboard boundary. Never serialize a frame, observer, original reading, or contact.
export function report(rows:Result[]){
 return JSON.stringify({test:'sky-4',shots:rows.map(r=>{
  const stage=(s:Result['trial'])=>[s.hits,s.state,model(s.type)];
  return {frames:r.frames,reflections:r.reflections,spanMs:r.spanMs,firstMs:r.firstMs,sampleMs:r.sampleMs,
   zoom:r.zoom,lens:r.lens,view:[r.width,r.height],dotPx:r.dotPx,
   gps:r.gps,compass:r.compass,traffic:r.traffic,aligned:r.aligned,
   current:stage(r.current),trial:stage(r.trial),corrected:stage(r.corrected),
   estimate:model(r.estimate),possible:skyKind(r.possible??""),radar:skyKind(r.radar??""),conflict:r.conflict,label:r.label,known:(r.label==='Plane'||r.label==='Helicopter')?model(r.known??''):null};
 })});
}
