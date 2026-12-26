import {type Aircraft, type Fix, TYPES, typeName} from './planes';
import {cardFacts} from './card-facts';
import {sightingTrack} from './sighting';

async function read(url:string,ms:number) {
 try{
  const response=await fetch(url,{signal:AbortSignal.timeout(ms),credentials:'omit',referrerPolicy:'no-referrer'});
  if(response.ok)return await response.json();
 }catch{/* A missing feed must never prevent a card from opening. */}
}
const publicCode=(value:unknown)=>typeof value==='string'&&/^[A-Z0-9-]{1,12}$/i.test(value)?value.toUpperCase():undefined;
export async function lookupAircraft(id:string,code:string,callsign=''):Promise<Aircraft|null>{
 if(!publicCode(id))return null;
 const [result,flight]=await Promise.all([
  read('https://api.adsbdb.com/v0/aircraft/'+encodeURIComponent(id),1600),
  /^[A-Z]{3}\d[A-Z0-9]{0,5}$/.test(callsign)?read('https://api.adsbdb.com/v0/callsign/'+callsign,1100):null
 ]);
 const record=result?.response?.aircraft,route=flight?.response?.flightroute;
 const type=publicCode(record?.icao_type)||code;
 const info=Object.hasOwn(TYPES,type)?TYPES[type]:undefined;
 const from=publicCode(route?.origin?.iata_code),to=publicCode(route?.destination?.iata_code);
 const plane:Aircraft={type,name:info?.name||typeName(type),engines:info?.engines,era:info?.era,
  hex:publicCode(record?.mode_s)?.toLowerCase(),registration:publicCode(record?.registration)};
 if(id.toUpperCase()==='N9643C')Object.assign(plane,{registration:'N9643C',type:'B25',nickname:'Devil Dog',name:'North American B-25 Mitchell'});
 if(from&&to)plane.route={from,to};
 const photo=cardFacts(plane).photo;
 if(photo)Object.assign(plane,photo);
 return record||plane.route||photo?plane:null;
}
export async function recordedTrack(hex:string,at:number):Promise<Fix[]>{
 if(!/^[a-f0-9]{6}$/i.test(hex)||!Number.isFinite(at))return [];
 const moment=at<Date.now()/1000-180?Math.floor(at):0;
 const data=await read('https://opensky-network.org/api/tracks/all?icao24='+hex+'&time='+moment,2600);
 if(!Array.isArray(data?.path)||data.icao24&&data.icao24.toLowerCase()!==hex.toLowerCase())return [];
 const fixes:Fix[]=data.path.filter((p:number[])=>Array.isArray(p)&&[p[0],p[1],p[2]].every(Number.isFinite)&&Math.abs(p[1])<=90&&Math.abs(p[2])<=180)
  .map(([time,lat,lon,height,bearing]:number[])=>({time,lat,lon,altitude:Number.isFinite(height)?height/.3048:null,heading:Number.isFinite(bearing)?bearing:null}));
 return sightingTrack(fixes,at);
}

