import type {Contact, Fix} from './planes';
import {shutterAltitude,shutterPosition} from './projection.mjs';
export {shutterPosition};

type Snapshot = {contacts:Contact[];observedAt:number;grounded?:string[]};

// Flights only. Do not keep the search center, observer or computed distances.
// The live dial uses only the newest report. A missed transmission can
// remain in the photo comparison for one scan, never a reported landing.
export function radarWindow(previous:Snapshot[],next:Snapshot):Snapshot[]{
 if(!Number.isFinite(next.observedAt))return [];
 if(next.observedAt<(previous.at(-1)?.observedAt??-Infinity))return previous;
 const present=new Map(next.contacts.map(p=>[p.hex,p]));
 const landed=new Set(next.grounded);
 const kept=previous.filter(s=>s.observedAt<next.observedAt&&s.observedAt>=next.observedAt-90)
  .slice(-7).map(s=>({observedAt:s.observedAt,contacts:s.contacts.filter(p=>{
   if(landed.has(p.hex))return false;
   const q=present.get(p.hex);
   if(!q)return Math.abs(next.observedAt-(p.positionAt??NaN))<=30;
   return !p.registration||!q.registration||p.registration===q.registration;
  })}));
 kept.push({observedAt:next.observedAt,contacts:next.contacts.map(p=>({...p,distance:0,passMinutes:null}))});
 return kept;
}

// Missing reports can support a photographed speck but cannot supply
// a registration, flight number, or a radar selection on their own.
export function shutterTraffic(rows:Snapshot[],lat:number,lon:number,at:number,
 lost?:Contact,grounded:string[]=[]){
 const current=new Set(rows.at(-1)?.contacts.map(p=>p.hex));
 const landed=new Set(grounded);
 let snapshots=rows;
 if(lost&&!landed.has(lost.hex)&&Math.abs((lost.positionAt??NaN)-at)<=25){
  const same=rows.flatMap(s=>s.contacts.filter(p=>p.hex===lost.hex));
  if(!same.some(p=>p.registration&&lost.registration&&p.registration!==lost.registration)){
   snapshots=[...rows,{observedAt:lost.positionAt!,contacts:[lost]}];
   if(!same.some(p=>p.positionAt!>lost.positionAt!))current.delete(lost.hex);
  }
 }
 const live:Contact[]=[],missing:Contact[]=[];
 for(const p of photoTraffic(snapshots,lat,lon,at)){
  if(landed.has(p.hex))continue;
  if(current.has(p.hex))live.push(p);
  else if(Math.abs(p.positionAt!-at)<=25)missing.push({...p,registration:'',callsign:''});
 }
 return {live,missing};
}

// Use the change in reported altitude when a feed omits climb rate.
// Extrapolate for at most half an interval and only for a plausible
// straight segment. Do not alter the altitude stored on the card.
function measuredHeight(reports:Contact[],latest:Contact,seconds:number){
 if(latest.verticalRate!=null||latest.altitude==null||!(seconds>0&&seconds<=12))return;
 const past=reports.findLast(p=>latest.positionAt!-p.positionAt!>=6);
 if(!past||past.altitude==null||latest.speed==null||latest.heading==null||
    ![past.lat,past.lon,latest.lat,latest.lon,latest.speed,latest.heading,past.heading].every(Number.isFinite)||
    past.heading==null||Math.abs((past.heading-latest.heading+540)%360-180)>18)return;
 const dt=latest.positionAt!-past.positionAt!;
 if(dt>30||seconds>dt/2||latest.speed<30||latest.speed>800)return;
 const east=((latest.lon-past.lon+540)%360-180)*Math.cos(latest.lat*Math.PI/180);
 const north=latest.lat-past.lat;
 const traveled=111195*Math.hypot(north,east);
 const course=Math.atan2(east,north)*180/Math.PI;
 if(Math.abs((course-latest.heading+540)%360-180)>30)return;
 const expected=latest.speed*.514444*dt;
 const climb=(latest.altitude-past.altitude)/dt;
 if(Math.abs(traveled-expected)>expected*.25+30||!Number.isFinite(climb)||Math.abs(climb)>70)return;
 return latest.altitude+seconds*climb;
}

/** Rank aircraft for the shutter time. Estimates are used only for ranking,
 * never saved as reported positions or drawn on a flight path. */
export function photoTraffic(snapshots:Snapshot[], lat:number, lon:number, at:number) {
 const byAircraft = new Map<string,Contact[]>();
 for(const snapshot of snapshots){
  for(const plane of snapshot.contacts){
   const time=plane.positionAt ?? snapshot.observedAt-plane.seen;
   if(!Number.isFinite(time)||Math.abs(time-at)>120)continue;
   const reports=byAircraft.get(plane.hex)??[];
   reports.push({...plane,positionAt:time});
   byAircraft.set(plane.hex,reports);
  }
 }
 const kmPerDegree=111.195;
 const longitudeScale=kmPerDegree*Math.cos(lat*Math.PI/180);
 const horizontal=(p:Contact)=>((p.lon-lon+540)%360-180)*longitudeScale;
 const vertical=(p:Contact)=>(p.lat-lat)*kmPerDegree;
 const ranked:{plane:Contact;score:number}[]=[];
 for(const reports of byAircraft.values()){
  reports.sort((a,b)=>a.positionAt!-b.positionAt!);
  const closest=reports.reduce((a,b)=>Math.abs(a.positionAt!-at)<=Math.abs(b.positionAt!-at)?a:b);
  const before=reports.findLast(p=>p.positionAt!<=at);
  const after=reports.find(p=>p.positionAt!>=at);
  const seconds=at-closest.positionAt!;
  let interpolated:Contact['interpolated'];
  let x=horizontal(closest),y=vertical(closest);
  if(before&&after&&after.positionAt!>before.positionAt!&&after.positionAt!-before.positionAt!<=180){
   if(!continuous(aircraftFix(before,at),aircraftFix(after,at),after.positionAt!-before.positionAt!))continue;
   const fraction=(at-before.positionAt!)/(after.positionAt!-before.positionAt!);
   x=horizontal(before)+(horizontal(after)-horizontal(before))*fraction;
   y=vertical(before)+(vertical(after)-vertical(before))*fraction;
   if(after.positionAt!-before.positionAt!<=60&&Math.abs(longitudeScale)>.01){
    const altitude=before.altitude!=null&&after.altitude!=null?
     before.altitude+(after.altitude-before.altitude)*fraction:closest.altitude;
    interpolated={time:at,lat:lat+y/kmPerDegree,lon:((lon+x/longitudeScale+540)%360)-180,altitude};
   }
  }else if(Math.abs(seconds)<=45&&closest.speed!=null&&closest.heading!=null){
   const travel=closest.speed*1.852*seconds/3600;
   const course=closest.heading*Math.PI/180;
   x+=Math.sin(course)*travel;
   y+=Math.cos(course)*travel;
   const height=measuredHeight(reports,closest,seconds);
   if(height!=null){
    const {lat,lon}=shutterPosition(closest,at);
    interpolated={time:at,lat,lon,altitude:height};
   }
  }else if(Math.abs(seconds)>45)continue;
  const distance=Math.hypot(x,y);
  const range=Math.hypot(distance,Math.max(0,interpolated?.altitude??shutterAltitude(closest,seconds)??0)*.0003048);
  if(!Number.isFinite(range)||range>18)continue;
  ranked.push({plane:{...closest,distance,...(interpolated?{interpolated}:{})},score:range+Math.abs(seconds)*.025});
 }
 return ranked.sort((a,b)=>a.score-b.score).map(row=>row.plane);
}

export function snapshotTrack(snapshots:Snapshot[],hex:string,at:number,extra:Fix[]=[]):Fix[] {
 const reports:Fix[]=[...extra];
 for(const snapshot of snapshots){
  const contact=snapshot.contacts.find(p=>p.hex===hex);
  if(contact)reports.push(aircraftFix(contact,snapshot.observedAt));
 }
 return sightingTrack(reports,at);
}

export function aircraftFix(plane:Contact, observedAt:number):Fix {
 return {time:plane.positionAt??observedAt-plane.seen,lat:plane.lat,lon:plane.lon,altitude:plane.altitude,heading:plane.heading};
}

function continuous(a:Fix,b:Fix,seconds:number){
 const rad=Math.PI/180;
 const h=Math.sin((a.lat-b.lat)*rad/2)**2+
  Math.cos(a.lat*rad)*Math.cos(b.lat*rad)*Math.sin((a.lon-b.lon)*rad/2)**2;
 // Generous margin for fast aircraft and rounded reception times.
 return 12742*Math.asin(Math.sqrt(Math.min(1,h)))<=.25+.75*seconds;
}

/** Keep one continuous segment near this sighting, even for a tail flying several legs a day. */
export function sightingTrack(points:Fix[],at:number):Fix[] {
 const sorted=points.filter(p=>p&&Number.isFinite(p.time)&&Math.abs(p.time-at)<=600
  &&Number.isFinite(p.lat)&&Math.abs(p.lat)<=90&&Number.isFinite(p.lon)&&Math.abs(p.lon)<=180)
  .sort((a,b)=>a.time-b.time);
 const segments:Fix[][]=[];
 for(const [i,point] of sorted.entries()){
  const previous=segments.at(-1)?.at(-1);
  if(previous?.time===point.time)continue;
  // A bad receiver fix can jump to a different city and back.
  // Never animate that jump, including across the date line.
  const elapsed=previous?point.time-previous.time:0;
  const next=sorted[i+1];
  // Isolated impossible fix between two consistent real observations.
  if(previous&&next&&next.time>point.time&&next.time-previous.time<=180&&
     !continuous(previous,point,elapsed)&&!continuous(point,next,next.time-point.time)&&
     continuous(previous,next,next.time-previous.time))continue;
  if(!previous||elapsed>180||!continuous(previous,point,elapsed))segments.push([]);
  segments.at(-1)!.push(point);
 }
 const separation=(s:Fix[])=>Math.max(0,s[0].time-at,at-s.at(-1)!.time);
 const best=segments.filter(s=>s.length>=2&&separation(s)<=120
  &&s.some(p=>p.lat!==s[0].lat||p.lon!==s[0].lon))
  .sort((a,b)=>separation(a)-separation(b))[0];
 return best??[];
}

// Ask for one aircraft and the time of this particular sighting. The returned
// points are always observations. Practice routes live in the player only.
type FlightIdentity=Partial<Contact>&{timeUnknown?:boolean};
type FlightSources={
 track:(hex:string,at:number)=>Promise<Fix[]>;
 target?:(hex:string)=>Promise<Contact|null>;
};
export async function flightForCard(plane:FlightIdentity,at:number,saved:Fix[],sources:FlightSources,now=Date.now()/1000){
 if(plane.timeUnknown||!Number.isFinite(at)||at<=0)return [];
 const local=sightingTrack(saved,at);
 const hex=plane.hex?.toLowerCase();
 if(!hex||!/^[0-9a-f]{6}$/.test(hex)||local.length)return local;
 const remote=await sources.track(hex,at).catch(()=>[]);
 const recorded=sightingTrack(Array.isArray(remote)?remote:[],at);
 if(recorded.length)return recorded;
 // A recent radar tap may have only one sample. Try once to get a second,
 // without looking up a different plane, an old photo, or the observer.
 if(!sources.target||plane.positionAt==null||Math.abs(plane.positionAt-at)>30||
    Math.abs(now-at)>90||!Number.isFinite(plane.lat)||!Number.isFinite(plane.lon))return [];
 const next=await sources.target(hex).catch(()=>null);
 if(!next||next.hex.toLowerCase()!==hex||next.positionAt==null||next.positionAt-plane.positionAt<3||
    next.positionAt>now+10||now-next.positionAt>40||
    (plane.registration&&next.registration&&plane.registration!==next.registration))return [];
 const first={time:plane.positionAt,lat:plane.lat!,lon:plane.lon!,altitude:plane.altitude??null,heading:plane.heading??null};
 return sightingTrack([first,aircraftFix(next,next.positionAt)],at);
}
