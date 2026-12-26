/** A roughly kilometre-sized area is enough for nearby aircraft queries.
 * @param {{lat:number,lon:number}} place */
export function lookupArea(place){return {lat:Number(place.lat.toFixed(2)),lon:Number(place.lon.toFixed(2))};}

/** Only attach this to an intentionally saved sighting, never a location watch.
 * @param {unknown} value */
export function sightingPlace(value){
 if(!value||typeof value!=='object')return undefined;
 const p=/** @type {{lat?:unknown,lon?:unknown,label?:unknown}} */(value);
 if(typeof p.lat!=='number'||typeof p.lon!=='number'||!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||Math.abs(p.lat)>90||Math.abs(p.lon)>180)return undefined;
 let label=typeof p.label==='string'?p.label.trim().slice(0,160):'';
 if(!label||['Current location','Last location','Photo location','Sighting location'].includes(label))label='Our spotting place';
 return {...lookupArea({lat:p.lat,lon:p.lon}),label};
}
/** @param {{lat:number,lon:number}} place */
export function spotMapLink(place){const p=lookupArea(place);return `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=12/${p.lat}/${p.lon}`;}
