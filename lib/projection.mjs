// Keep one prediction for a radar dot, the camera arrows and the shutter.
// These positions are short-lived comparisons, never recorded route fixes.
/** @typedef {import('./planes').Contact} Contact */

/** @param {Contact} p @param {number} seconds */
export function shutterAltitude(p,seconds){
 const rate=p.verticalRate;
 if(p.altitude==null||rate==null||!Number.isFinite(rate)||Math.abs(rate)>6000||
    !Number.isFinite(seconds)||Math.abs(seconds)>30)return p.altitude;
 return p.altitude+rate*seconds/60;
}

/** @param {Contact} p @param {number} seconds */
export function flyAhead(p,seconds){
 if(seconds===0||!Number.isFinite(seconds)||Math.abs(seconds)>30||p.speed==null||!(p.speed>0&&p.speed<=1000)
    ||p.heading==null||!Number.isFinite(p.heading))return {lat:p.lat,lon:p.lon,estimated:false};
 const rad=Math.PI/180,course=p.heading*rad,d=p.speed*1.852*seconds/(3600*6371);
 const lat=p.lat*rad;
 const next=Math.asin(Math.sin(lat)*Math.cos(d)+Math.cos(lat)*Math.sin(d)*Math.cos(course));
 const delta=Math.atan2(Math.sin(course)*Math.sin(d)*Math.cos(lat),Math.cos(d)-Math.sin(lat)*Math.sin(next));
 return {lat:next/rad,lon:(p.lon+delta/rad+540)%360-180,estimated:seconds!==0};
}

/** @param {Contact} p @param {number} at @returns {Contact} */
export function shutterPosition(p,at){
 // The first usable dot can be up to 360 ms after the shutter. Project
 // from the bracketed position instead of jumping back to a single fix.
 const bracket=p.interpolated;
 const age=at-(p.positionAt??NaN);
 const delta=at-(bracket?.time??NaN);
 if(bracket&&(delta===0||delta>0&&delta<=.36&&delta<Math.abs(age)&&Math.abs(age)<=30)){
  const {lat,lon,altitude}=bracket;
  p={...p,lat,lon,altitude,positionAt:bracket.time};
 }
 const seconds=at-(p.positionAt??NaN);
 const {lat,lon}=flyAhead(p,seconds);
 return {...p,lat,lon,positionAt:at,altitude:shutterAltitude(p,seconds)};
}
