import {guidePlane} from './texas-guide';
import {planeDiscovery} from './plane-discovery';
import type {Speck} from './distant';
import {cleanNote} from './card-record';
import type {Contact,MatchNote} from './planes';
import {shutterPosition} from './sighting';
import {trueDirection} from './true-north';
import {aimAt,signedAngle,targetLook,type Observer,type CameraBasis} from './sky-guide';
import {nearRunway} from './airfields';
export type Direction={bearing?:number;tilt?:number;zoom?:number;compassError?:number;basis?:CameraBasis;magnetic?:boolean};
export type SkyMotion={east:number;up:number;error:number};
export type Clues={late?:import('./burst-motion').BurstFrame;motionRadiusDeg?:number;motion?:SkyMotion;conflict?:'unstable'|'still';direction?:Direction;origin?:Observer;lock?:string};
export function evidence(contacts:Contact[],at:number,clues:Clues){
 const scores=new Map<string,number>();
 if(!Number.isFinite(at))return scores;
 for(const p of contacts){
  const time=p.positionAt;
  if(time==null||Math.abs(time-at)>45)continue;
  let bonus=nearRunway(p)?2:0;
  const o=clues.origin,d=clues.direction;
  const reliable=d&&Number.isFinite(d.bearing)&&(d.compassError==null||d.compassError>=0&&d.compassError<=12);
  if(o&&d&&o.accuracy<=100&&Math.abs(o.timestamp-at*1000)<15000){
   const look=shutterLook(o,p,at);
   if(look.elevation!=null&&look.elevation < -5){scores.set(p.hex,-100);continue;}
   const allowance=Math.min(35,Math.atan2(o.accuracy+Math.abs(at-time)*7,Math.max(1,look.groundKm*1000))*180/Math.PI);
   const spread=14+24/(d.zoom||1)+allowance;
   if(reliable&&d.bearing!=null&&look.elevation!=null&&look.groundKm>.15&&Math.abs(look.elevation??0)<80){
    const angle=Math.abs(signedAngle(look.bearing-d.bearing));
    if(angle>spread*1.45){scores.set(p.hex,-100);continue;}
    bonus+=Math.max(-10,18-25*angle/spread);
   }
   if(d.tilt!=null&&look.elevation!=null){
    const angle=Math.abs(look.elevation-d.tilt);
    if(angle>spread+10){scores.set(p.hex,-100);continue;}
    bonus+=Math.max(-8,10-16*angle/spread);
   }
   if(reliable&&clues.lock===p.hex&&look.elevation!=null&&Math.abs(time-at)<=30)bonus+=14;
  }
  scores.set(p.hex,bonus);
 }
 return scores;
}

// Keep the original report age for the stale gate, even when aiming ahead.
export const guideLook=targetLook;

function shutterLook(o:Observer,p:Contact,at:number){
 return targetLook(o,shutterPosition(p,at),at,at);
}

// Map the detected point (fractions of the long image dimension) into the
// same east/north/up frame as radar. Roll matters for off-centre dots.
// Relative gyro readings can supply elevation, never magnetic north.
export function dotAngles(dot:Speck,d:Direction,scale:number){
 const b=d.basis;
 if(b&&d.tilt!=null){
  const [x,y,z]=b.forward.map((v,i)=>v+scale*(dot.right*b.right[i]+dot.up*b.up[i]));
  return {az:d.bearing==null?undefined:Math.atan2(x,y)*180/Math.PI,
   el:Math.atan2(z,Math.hypot(x,y))*180/Math.PI};
 }
 const el=d.tilt==null?undefined:d.tilt+Math.atan(dot.up*scale)*180/Math.PI;
 const dx=d.zoom==null&&d.tilt==null?0:Math.atan(dot.right*scale)*180/Math.PI/Math.cos((d.tilt??0)*Math.PI/180);
 return {az:d.bearing==null?undefined:d.bearing+dx,el};
}

// Project the aircraft's ground track onto the sky at the shutter. A flight
// heading towards us mostly changes elevation, one crossing us changes azimuth.
// Compare in degrees/second, using slant distance rather than ground distance.
export function motionFit(p:Contact,look:ReturnType<typeof targetLook>,motion:SkyMotion|null,age:number){
 if(look.elevation==null||look.elevation>75||look.rangeKm<.6||age>20||
    !Number.isFinite(p.heading)||p.speed==null||!(p.speed>=18&&p.speed<=1000))return;
 const rad=Math.PI/180,angle=(p.heading!-look.bearing)*rad,el=look.elevation*rad;
 const speed=p.speed*.514444;
 const climb=p.verticalRate;
 const vertical=climb!=null&&Number.isFinite(climb)&&Math.abs(climb)<=6000?climb*.3048/60:0;
 const scale=1/(look.rangeKm*1000*rad);
 const east=speed*Math.sin(angle)*scale;
 const up=(vertical*Math.cos(el)-speed*Math.cos(angle)*Math.sin(el))*scale;
 // A stationary speck rules out a clear crossing. A plane flying
 // directly towards the camera can appear to stand still.
 if(!motion)return Math.hypot(east,up)>.32?'conflict':undefined;
 const residual=Math.hypot(motion.east-east,motion.up-up);
 // Leave room for airframe turns, missing climb rates, and camera FOV.
 const limit=motion.error+.06+.10*Math.hypot(east,up)+scale*((climb==null?12:6)+age*.45);
 if(residual<=limit&&Math.hypot(east,up)>=.18)return 'match';
 if(residual>2*limit&&residual>.42)return 'conflict';
}

type Pass={contact:Contact;motion?:ReturnType<typeof motionFit>;group:string;type:string;dx:number;dy:number;eligible:boolean;close:boolean};
function sharedKind(passes:Pass[]){
 const group=passes[0]?.group;
 if(['JET','PROP','HELI'].includes(group)&&passes.every(p=>p.group===group))return {type:group,score:18};
}

// No registration or flight number follows from a speck. Keep unidentified
// and less recent neighbours as alternatives even when they can't win.
type RecordPass=(note:MatchNote)=>void;
export function distantModel(dot:Speck|undefined,traffic:Contact[],at:number,clues:Clues,family:(type:string)=>string,record?:RecordPass){
 const o=clues.origin,d=clues.direction;
 if(!dot||!o||!d||!Number.isFinite(at)||!Number.isFinite(o.lat)||!Number.isFinite(o.lon)||
    !Number.isFinite(o.timestamp)||Math.abs(o.timestamp-at*1000)>=15000||!(o.accuracy>=0&&o.accuracy<=100)||
    ![dot.right,dot.up,dot.span,dot.pixels].every(Number.isFinite)||dot.span<=0||dot.pixels<3)return;
 const faint=dot.faint||dot.pixels<6;
 const tilt=d.tilt;
 const lensKnown=d.zoom!=null&&Number.isFinite(d.zoom)&&d.zoom>=.5&&d.zoom<=12;
 if(d.zoom!=null&&!lensKnown||tilt!=null&&(!Number.isFinite(tilt)||tilt< -10||tilt>90))return;
 const scale=2*Math.tan(32*Math.PI/180)/(d.zoom??1);
 const {az,el}=dotAngles(dot,d,scale);
 if(az==null)return faint?undefined:bySize(dot,traffic,at,o,d,family);
 if(!Number.isFinite(az)||d.compassError!=null&&!(d.compassError>=0&&d.compassError<=(faint?6:12)))return;
 if(el!=null&&(!Number.isFinite(el)||el< -5||el>90))return;
 if(el==null&&(faint||dot.pixels<(lensKnown?6:18)||Math.abs(dot.right)>.055))return;
 const motion=clues.motion;
 const reliableMotion=motion&&el!=null&&o.altitude!=null&&o.accuracy<=60&&!o.inTransit&&
  [motion.east,motion.up,motion.error].every(Number.isFinite)&&motion.error>=0&&motion.error<=2&&
  Math.hypot(motion.east,motion.up)>=Math.max(.25,1.65*motion.error);
 const conflict=!reliableMotion&&!o.inTransit&&el!=null&&o.altitude!=null&&o.accuracy<=60?clues.conflict:undefined;
 if(conflict==='unstable')return;
 const passes:Pass[]=[];
 for(const p of traffic){
  const age=Math.abs((p.positionAt??NaN)-at);
  if(!Number.isFinite(age)||age>30)continue;
  const look=shutterLook(o,p,at);
  if(!Number.isFinite(look.rangeKm)||look.rangeKm>18||look.elevation!=null&&look.elevation< -1)continue;
  // A degree of heading near overhead spans less sky than at the horizon.
  const dx=Math.abs(signedAngle(look.bearing-az))*Math.max(.25,Math.cos((el??0)*Math.PI/180));
  const dy=el==null||look.elevation==null?0:Math.abs(look.elevation-el);
  if(dx>12||dy>7)continue;
  const meters=dot.span*scale*look.rangeKm*1000;
  const group=p.type?family(p.type):'';
  const moving=Number.isFinite(p.speed)&&p.speed!>=18&&Number.isFinite(p.heading);
  const usable=!!group&&moving&&look.elevation!=null&&look.elevation>=0&&look.groundKm>=.35&&
    age<=25&&meters>=3&&meters<=90;
  const model=guidePlane(p.type);
  const width=model?Math.max(model.spanFt,model.lengthFt)*.3048:0;
  // Blurring and glare can hide either wingtip. Size is only a cross-check.
  const fit=width?meters/width:null;
  // A faint spot often contains just one dark part of the fuselage.
  // It is a lower bound on angular size, unlike a resolved silhouette.
  const consistent=fit==null||fit>=(faint ? .18:.4)&&fit<=1.9;
  // Extreme mismatches are still competitors, never positive evidence.
  const plausible=fit==null||fit>=(faint ? .13:.23)&&fit<=2.5;
  const close=usable&&consistent&&age<=18&&dx<=2.5&&dy<=1.6&&o.accuracy<=50&&o.altitude!=null&&el!=null;
  // Beyond the usual radius only accept a fresh, tightly aligned pass.
  const rangeOK=look.rangeKm<=12||close&&lensKnown&&look.rangeKm<=17&&meters>=6;
  const tight=faint&&(!consistent||(d.compassError??0)>4);
  const eligible=usable&&plausible&&rangeOK&&dx<=(el==null?3:tight?2.8:faint?3.5:6)&&dy<=(tight?2.5:faint?3:4);
  // At the outer edge of radar coverage both axes must be plausible.
  if(look.rangeKm>16&&dx>7&&dy>5&&o.altitude!=null)continue;
  passes.push({contact:p,group,type:p.type,dx,dy,eligible,close,
   motion:reliableMotion?motionFit(p,look,motion,age):
    conflict==='still'?motionFit(p,look,null,age):undefined});
 }
 // Break a tie only if one position-qualified aircraft moves the right
 // way and *all* other tracks clearly disagree. Unknown motion cannot lose.
 // Model agreement alone cannot identify a flight. Only keep reported
 // stats for an isolated, precisely aimed, recent target.
 function remember(hit:Pass,basis:'motion'|'direction'){
  const p=hit.contact;
  if(!record||passes.length!==1||!hit.close||!lensKnown||!d?.basis||d.magnetic||
    (d.compassError??4)>6||!o||o.inTransit||Math.abs(o.timestamp-at*1000)>10000||
    !(Math.abs((p.positionAt??NaN)-at)<=15)||p.speed==null||p.altitude==null||p.heading==null)return;
  const note=cleanNote({basis,flight:{speed:p.speed,altitude:p.altitude,heading:p.heading,callsign:p.callsign}});
  if(note?.flight)record(note);
 }
 const hits=passes.filter(p=>(conflict!=='still'||p.close)&&p.eligible&&p.motion!=='conflict');
 if(hits.length===1&&hits[0].motion==='match'&&passes.every(p=>p===hits[0]||p.motion==='conflict')){
  // When similar aircraft overlap, keep the family if the position
  // itself is less convincing. Motion never supplies a registration.
  const kind=passes.length>1&&!hits[0].close&&sharedKind(passes);
  // Motion recovery can veto a weak positional fit. Check the winner only
  // after considering every competitor so this cannot manufacture a winner.
  if(clues.motionRadiusDeg!=null&&!(Math.hypot(hits[0].dx,hits[0].dy)<=clues.motionRadiusDeg))return;
  if(!kind)remember(hits[0],'motion');
  return kind||{type:hits[0].type,score:42};
 }
 if(!hits.length)return;
 if(passes.length===1){
  remember(hits[0],'direction');
  return {type:hits[0].type,score:32};
 }
 if(el==null)return;
 // A second aircraft at another elevation can share the same compass
 // bearing. Only separate them when the gap survives pointing uncertainty.
 const best=hits[0];
 if(hits.length===1&&best.close&&passes.every(p=>p===best||
    p.group&&(p.dy>best.dy+4.5&&p.dy>5||
      d.compassError!=null&&d.compassError<=4&&p.dx>best.dx+7&&p.dx>9)))
  return {type:best.type,score:30};
 // Two fresh, tightly aligned reports may agree on the model even
 // though they cannot distinguish the individual flight.
 if(hits.length>=2&&hits.length===passes.length&&hits.every(p=>p.close&&p.type===best.type))
  return {type:best.type,score:29};
 if(hits.length>=2||best.close)return sharedKind(passes);
}

// Without north, use the angular size and (when available) tilt. A second
// plausible flight gets a vote too, even if its type isn't in our guide.
function bySize(dot:Speck,traffic:Contact[],at:number,o:Observer,d:Direction,family:(type:string)=>string){
 if(d.zoom==null||!Number.isFinite(d.zoom)||d.zoom<.5||d.zoom>12||dot.faint||dot.pixels<6||
    Math.hypot(dot.right,dot.up)>.15||!Number.isFinite(dot.span)||dot.span<=0)return;
 const scale=2*Math.tan(32*Math.PI/180)/d.zoom;
 const tilt=dotAngles(dot,d,scale).el;
 if(tilt!=null&&(!Number.isFinite(tilt)||tilt< -3||tilt>90))return;
 const possible:{group:string;type:string;strong:boolean;model:boolean}[]=[];
 for(const p of traffic){
  const age=Math.abs(at-(p.positionAt??NaN));
  if(!Number.isFinite(age)||age>40)continue;
  const look=shutterLook(o,p,at);
  if(!Number.isFinite(look.rangeKm)||look.rangeKm>18||look.elevation!=null&&look.elevation< -1)continue;
  const dy=tilt==null||look.elevation==null?0:Math.abs(look.elevation-tilt);
  if(dy>(o.altitude==null?9:6))continue;
  const size=dot.span*scale*look.rangeKm*1000;
  const model=guidePlane(p.type);
  const kind=planeDiscovery(p).label;
  // Approximate projected width. Nose-on we see the wings, side-on the
  // fuselage. At steep angles both are visible. Allow for blur and roll.
  const angle=((p.heading??look.bearing)-look.bearing)*Math.PI/180;
  const sinEl=Math.sin((look.elevation??0)*Math.PI/180);
  const width=model?.rotors?model.spanFt:model?Math.max(
   model.spanFt*Math.hypot(Math.cos(angle),Math.sin(angle)*sinEl),
   model.lengthFt*Math.hypot(Math.sin(angle),Math.cos(angle)*sinEl)):0;
  const span=width*.3048;
  // Unknown models can rule out a guess, never create an exact match.
  const [low,high]=span?[span*.45,span*1.7]:
   kind==='Passenger jet'?[12,70]:kind==='Business jet'?[5,50]:
   kind==='Prop plane'||kind==='Helicopter'?[3,42]:[3,110];
  if(size<low||size>high)continue;
  const group=family(p.type);
  const moving=p.speed!=null&&p.speed>=18&&p.heading!=null&&Number.isFinite(p.heading);
  const close=age<=25&&look.rangeKm<=14&&look.elevation!=null&&look.elevation>0&&dy<=3.5;
  const fit=span?size/span:0;
  const strong=!!group&&moving&&close&&fit>=.62&&fit<=1.35;
  possible.push({group,type:p.type,strong,model:strong&&fit>=.72&&fit<=1.25&&
   (tilt!=null&&dy<=2.5||fit>=.85&&fit<=1.15&&age<=25&&look.rangeKm<=11)});
 }
 const best=possible.find(p=>p.strong);
 if(!best||possible.some(p=>p.group!==best.group))return;
 if(possible.length===1&&best.model)return {type:best.type,score:26};
 // A lone weak size match in busy traffic is too easy to get by chance.
 if(!best.model&&possible.length===1&&traffic.length>1)return;
 if(['JET','PROP','HELI'].includes(best.group))return {type:best.group,score:18};
}

// A direction-only observation can teach what was in that part of the sky.
// Never return a contact, model, or a photo match from this path.
export const radarWords={JET:'a jet',PROP:'a prop plane',HELI:'a helicopter'} as const;
export type SkyKind=keyof typeof radarWords;
export function skyKind(group:string):SkyKind|null{
 return group==='JET'||group==='PROP'||group==='HELI'?group:null;
}
export function radarClue(traffic:Contact[],at:number,clues:Clues,family:(type:string)=>string):SkyKind|null{
 const o=clues.origin,d=clues.direction;
 if(!o||o.inTransit||!d?.basis||d.magnetic||d.bearing==null||d.tilt==null||
    !Number.isFinite(at)||!Number.isFinite(d.bearing)||!(d.tilt>=0&&d.tilt<80)||
    !(o.accuracy>=0&&o.accuracy<=60)||!Number.isFinite(o.altitude)||
    !(Math.abs(o.timestamp-at*1000)<10000)||!((d.compassError??4)>=0&&(d.compassError??4)<=6)||
    !(d.zoom&&d.zoom>=.5&&d.zoom<=12)||clues.conflict==='unstable')return null;
 const limit=Math.min(3.5,12/d.zoom);
 let close=false,kind:SkyKind|null=null;
 for(const p of traffic){
  const age=Math.abs((p.positionAt??NaN)-at);
  if(!(age<=30))continue;
  const look=shutterLook(o,p,at);
  if(!(look.rangeKm<=18)||look.elevation!=null&&look.elevation< -1)continue;
  const dx=Math.abs(signedAngle(look.bearing-d.bearing))*Math.max(.25,Math.cos(d.tilt*Math.PI/180));
  const dy=look.elevation==null?0:Math.abs(look.elevation-d.tilt);
  if(dx>Math.max(6,(d.compassError??4)+2)||dy>4)continue;
  // Include uncertain and older tracks as competitors even if they
  // could not supply a clue themselves. The selected radar pin gets no vote.
  const group=skyKind(family(p.type));
  if(!group||kind&&group!==kind)return null;
  kind=group;
  if(age<=15&&look.elevation!=null&&look.elevation>0&&look.groundKm>=.35&&
     p.speed!=null&&p.speed>=18&&p.speed<=1000&&Number.isFinite(p.heading)&&
     Math.hypot(dx,dy)<=limit&&dy<=2)close=true;
 }
 return close?kind:null;
}

// Later detections have a different viewing ray from the saved picture.
// Use only a moving, direction-matched track. No late single-dot guesses.
export function burstModel(dot:Speck|undefined,traffic:Contact[],at:number,clues:Clues,family:(type:string)=>string,record?:RecordPass){
 if(clues.conflict==='unstable')return;
 const f=clues.late;
 if(dot||!f){
  const guess=distantModel(dot,traffic,at,clues,family,record);
  // Once a stationary observer has measured movement, a nearby dot
  // alone cannot earn a model. The track must explain that motion.
  const o=clues.origin;
  if(clues.motion&&o&&!o.inTransit&&o.altitude!=null&&o.accuracy<=60&&
     clues.direction?.basis&&guess?.score!==42&&guess?.score!==18)return;
  return guess;
 }
 if(!clues.motion||!clues.origin||!((f.at>at||f.recovered&&f.at===at)&&f.at-at<=.36))return;
 if(f.recovered&&(clues.origin.inTransit||clues.origin.accuracy>60||
    Math.abs(clues.origin.timestamp-at*1000)>=10000||!f.direction.basis||
    (f.direction.compassError??4)>6))return;
 const direction=trueDirection(f.direction,clues.origin,f.at*1000);
 const hit=distantModel(f.dot,traffic,f.at,{...clues,direction,motionRadiusDeg:3},family,record);
 return hit?.score===42?hit:undefined;
}

// This is a record of the plane the child followed on radar. It does not
// identify the subject of a photograph. A tap on the map cannot create one.
export function guidedRadarPick(p:Contact,aimed:boolean,at:number,clues:Clues){
 const o=clues.origin,d=clues.direction;
 if(!aimed||!o||!d?.basis||d.magnetic||!Number.isFinite(d.bearing)||!Number.isFinite(d.tilt)||
    !((d.compassError??0)>=0&&(d.compassError??0)<=12)||!d.zoom||!(d.zoom>=.5&&d.zoom<=12)||
    !(Math.abs(o.timestamp-at*1000)<15000&&o.accuracy>=0&&o.accuracy<=100)||
    !p.hex||!p.type||p.positionAt==null||!(at-p.positionAt>=-5&&at-p.positionAt<=30))return;
 const look=shutterLook(o,p,at);
 if(look.elevation==null||look.elevation<=0||!aimAt(look.direction,d.basis,true,d.zoom).aligned)return;
 return p;
}

// Keep the decision separate from the aircraft identity. A broad agreement
// or an imprecise sightline never gets flight-specific stats.
export function assessPhotoDot(dot:Speck|undefined,traffic:Contact[],at:number,clues:Clues,family:(type:string)=>string,missing:Contact[]=[]){
 let note:MatchNote|undefined;
 const d=clues.direction,o=clues.origin;
 // Never use a dropped report for size-only identification or flight
 // details. Keep all competing flights in the direction and motion checks.
 const compare=missing.length&&o&&!o.inTransit&&o.accuracy<=60&&o.altitude!=null&&
  d?.basis&&!d.magnetic&&Number.isFinite(d.bearing)&&Number.isFinite(d.tilt)&&
  (d.compassError??4)>=0&&(d.compassError??4)<=6&&!clues.conflict;
 const guess=burstModel(dot,compare?[...traffic,...missing]:traffic,at,clues,family,compare?undefined:value=>{note=value;});
 if(guess){
  const basis=guess.score===42?'motion':guess.score===26?'size':
   guess.score===29||guess.score===18?'shared':'direction';
  note??={basis};
 }
 return {guess,note:guess?note:undefined};
}
