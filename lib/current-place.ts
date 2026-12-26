import type {Observer} from './sky-guide';
import type {SpotPlace} from '../components/spot-location';
import {lookupArea} from './location-privacy.mjs';
export type LocationResult={place:SpotPlace;error?:never}|{place:null;error:'denied'|'timeout'|'unavailable'|'unsupported'};
export const guideFixLifetime = 15_000;
// A rounded area is enough for a short burst of photos. Never use this for AR aim.
let area:{place:SpotPlace;until:number}|null=null;
let generation=0;
function expired(id:number){return id!==generation||(typeof document!=='undefined'&&document.hidden);}
let lastFix: Observer | null = null;
let forgetTimer: ReturnType<typeof setTimeout> | undefined;

export function forgetGuideFix() {
 generation++;radarArea=null;area=null;
 clearTimeout(forgetTimer);
 lastFix = null;
}

export function usableGuideFix(fix: Observer | null, now = Date.now()): fix is Observer {
 if (!fix) return false;
 const age = now - fix.timestamp;
 return Number.isFinite(fix.lat) && Math.abs(fix.lat) <= 90
  && Number.isFinite(fix.lon) && Math.abs(fix.lon) <= 180
  && fix.accuracy >= 0 && fix.accuracy <= 150
  && age >= -5000 && age < guideFixLifetime;
}

export function observerFromPosition(position: GeolocationPosition): Observer {
 const {latitude, longitude, altitude, accuracy} = position.coords;
 // Ignore burst parallax from a moving car. Keep no speed or travel heading.
 return {lat: latitude, lon: longitude, altitude, accuracy, timestamp: position.timestamp,
  ...((position.coords.speed??0)>4?{inTransit:true}:{})};
}

export function rememberGuideFix(fix: Observer) {
 if (!usableGuideFix(fix)) return;
 clearTimeout(forgetTimer);
 lastFix = fix;
 area={place:{...lookupArea(fix),label:'Current location'},until:fix.timestamp+(fix.inTransit?guideFixLifetime:45000)};
 radarArea={place:area.place,until:fix.timestamp+(fix.inTransit?30000:radarLifetime)};
 forgetTimer = setTimeout(()=>{lastFix=null;}, Math.min(guideFixLifetime, fix.timestamp + guideFixLifetime - Date.now()));
}

export function recentGuideFix(): Observer | null {
 return usableGuideFix(lastFix) ? lastFix : null;
}

export function recentSpotPlace(): SpotPlace | null {
 if(area&&Date.now()<area.until)return area.place;
 area=null;return null;
}

/** Called by the big button, so the browser can ask for location immediately. */
export function currentPlace(gps:Pick<Geolocation,'getCurrentPosition'>|undefined,timeout=15000):Promise<LocationResult>{
 if(!gps)return Promise.resolve({place:null,error:'unsupported'});
 const id=generation;
 return new Promise(resolve=>{
  try{gps.getCurrentPosition(p=>{
   if(expired(id)){resolve({place:null,error:"unavailable"});return;}
   const {latitude:lat,longitude:lon}=p.coords;
   if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180){resolve({place:null,error:'unavailable'});return;}
   if(typeof document!=='undefined'){
    const fix=observerFromPosition(p);
    if(usableGuideFix(fix)){
     rememberGuideFix(fix);
     if(area){resolve({place:area.place});return;}
    }
   }
   resolve({place:{...lookupArea({lat,lon}),label:'Current location'}});
  },error=>resolve({place:null,error:error.code===1?'denied':error.code===3?'timeout':'unavailable'}),{enableHighAccuracy:true,timeout,maximumAge:0});}
  catch{resolve({place:null,error:'unavailable'});}
 });
}

export const radarLifetime=5*60_000;
let radarArea:{place:SpotPlace;until:number}|null=null;
export function recentRadarArea():SpotPlace|null{
 if(radarArea&&Date.now()<radarArea.until)return radarArea.place;
 radarArea=null;return null;
}

// Never ask for GPS from a timer. Only reuse a rounded foreground search area.
export async function radarLocation(gps:Pick<Geolocation,'getCurrentPosition'>|undefined,force=false,automatic=false):Promise<LocationResult>{
 const id=generation,prior=recentRadarArea();
 if(prior&&!force)return {place:prior};
 if(automatic)return {place:null,error:'unavailable'};
 const recent=force?null:recentSpotPlace();
 const result=recent?{place:recent}:await currentPlace(gps);
 if(expired(id))return {place:null,error:'unavailable'};
 // Keep the shorter expiry set by a moving observer’s fresh fix.
 if(result.place&&result.place!==area?.place){
  radarArea={place:result.place,until:Date.now()+radarLifetime};
 }else if(!result.place&&result.error==='denied')forgetGuideFix();
 return result;
}
