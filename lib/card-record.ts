import type {Aircraft,Fix,MatchNote} from './planes';

// Only a small, labelled snapshot of a possible flight. Do not copy an
// aircraft ID, raw feed fields, phone readings or a confidence score.
export function cleanNote(note?:MatchNote):MatchNote|undefined{
 if(!note||!['motion','direction','size','shared','shape'].includes(note.basis))return;
 const result:MatchNote={basis:note.basis};
 const f=note.flight;
 if((note.basis==='motion'||note.basis==='direction')&&f&&
    [f.speed,f.altitude,f.heading].every(Number.isFinite)&&f.speed>=18&&f.speed<=1000&&
    f.altitude>=-1500&&f.altitude<=70000&&f.heading>=0&&f.heading<=360){
  const flight:NonNullable<MatchNote['flight']>={speed:Math.round(f.speed),altitude:Math.round(f.altitude),heading:Math.round(f.heading)%360};
  if(typeof f.callsign==='string'&&/^[A-Z]{3}[0-9]{1,4}[A-Z]?$/.test(f.callsign))flight.callsign=f.callsign;
  result.flight=flight;
 }
 return result;
}

// Shared by both ends of the save request. Keep the sighting separate from
// the aircraft route. No raw feed objects, photo metadata or owner details.
export function cardRecord(p:Aircraft):Aircraft{
 const a:Aircraft={name:typeof p.name==='string'?p.name.slice(0,88):'Aircraft'};
 for(const key of ['registration','callsign','type','hex'] as const){
  const value=p[key];
  if(typeof value==='string'&&/^[a-z0-9-]{1,12}$/i.test(value.trim()))a[key]=value.trim();
 }
 for(const key of ['altitude','speed','heading','positionAt'] as const){
  const v=p[key];if(typeof v==='number'&&Number.isFinite(v))a[key]=v;
 }
 if(p.radarPick===true)a.radarPick=true;
 if(p.suggested===true)a.suggested=true;
 if(p.timeUnknown===true)a.timeUnknown=true;
 const note=a.suggested&&!a.timeUnknown&&!a.radarPick&&!a.hex&&!a.registration&&cleanNote(p.matchNote);
 if(note)a.matchNote=note;
 if(typeof p.route?.from==='string'&&typeof p.route.to==='string'){
  a.route={from:p.route.from.slice(0,84),to:p.route.to.slice(0,84)};
 }
 return a;
}
export function flightPoint({time,lat,lon,altitude,heading}:Fix):Fix{
 return {time,lat,lon,altitude:Number.isFinite(altitude)?altitude:null,heading:Number.isFinite(heading)?heading:null};
}

// A registry may lag the live feed. It can fill gaps, never swap the selected aircraft.
export function fillAircraft(p:Aircraft,detail:Aircraft):Aircraft{
 const broad=!p.type||['JET','HELI','PROP','VINTAGE'].includes(p.type);
 if((p.hex&&detail.hex&&p.hex.toLowerCase()!==detail.hex.toLowerCase())||
    (p.registration&&detail.registration&&p.registration.toUpperCase()!==detail.registration.toUpperCase())||
    (!broad&&detail.type&&p.type!==detail.type))return p;
 const result={...p};
 if(broad&&detail.type){result.type=detail.type;result.name=detail.name;}
 if(!p.hex&&detail.hex)result.hex=detail.hex;
 if(!p.registration&&detail.registration)result.registration=detail.registration;
 if(detail.route)result.route=detail.route;
 return result;
}
